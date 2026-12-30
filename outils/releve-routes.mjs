#!/usr/bin/env node
/**
 * Étape 1 du protocole (PROTOCOLE.md) : demander au serveur quelles routes il
 * sert, et comparer sa réponse à cyclocity.openapi.yaml.
 *
 * N'envoie que des requêtes OPTIONS, avec un client token et des identifiants
 * inventés. Aucun compte réel, aucune écriture. Seule exception : le POST qui
 * obtient le client token. Le token n'est ni affiché ni enregistré.
 *
 *   node outils/releve-routes.mjs --essai       3 routes, pour vérifier la méthode
 *   node outils/releve-routes.mjs               relevé complet
 *   node outils/releve-routes.mjs --reprendre   reprend un relevé interrompu le jour même
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { operations } from './commun.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.RELEVE_DIR ?? join(HERE, '..', 'releves');
const API = process.env.RELEVE_API ?? 'https://api.cyclocity.fr';
const CONTRACT = process.env.RELEVE_CONTRAT ?? 'lyon';
const PAUSE_MS = Number(process.env.RELEVE_PAUSE_MS ?? 1000);
const WAF_WAIT_MS = Number(process.env.RELEVE_ATTENTE_MS ?? 60_000);
const MAX_REQUESTS = 900;
// Le couple public du site web, déjà donné au § 3.1.
const CODE = process.env.CYCLOCITY_CODE ?? 'vls.web.lyon:PRD';
const KEY =
  process.env.CYCLOCITY_KEY ?? 'c3d9f5c22a9157a7cc7fe0e38269573bdd2f13ec48f867360ecdcbd35b196f87';
const UA = 'api-doc-check/1.0';

const ZERO = '00000000-0000-0000-0000-000000000000';
const VALUES = {
  contract: CONTRACT,
  contractName: CONTRACT,
  environment: 'PRD',
  env: 'PRD',
  type: 'VLS',
  platform: 'MOBILE',
  locale: 'fr',
  version: 'v3',
  file: 'station_status.json',
};

/**
 * Routes d'exploitant : relevées, jamais appelées ni publiées (PROTOCOLE.md,
 * règle 3). Gestion du parc, et listes qui portent sur tous les comptes. Ce qui
 * est sous `/accounts/{accountId}/` n'en fait pas partie.
 */
const OPERATIONS =
  /\/(block|unblock|locks|firmwares?|diagnostics|maintenance|checks?|reset|resetBikeControl|startBikeControl|pallet|schedule|metrics|transactionStates|lastChecksByDefectSkill|send_report|report|sensor-integrations|page)(\/|$)/;
/** Gestion des contenus du contrat : ni lecture, ni recherche, hors d'un compte. */
const MANAGEMENT = /^(create|update|updateRanks|patch|delete|upload|archive)$/;
const onlyManages = (key, methods) =>
  !/^\/contracts\/\{\}\/accounts\//.test(key) &&
  methods.length > 0 &&
  methods.every((m) => m.method !== 'GET' && MANAGEMENT.test(m.name ?? ''));
const ALL_ACCOUNTS =
  /^\/contracts\/\{\}\/(accounts|bookings|sales|transactions|subscriptions|trips|defects|rewards\/(search|journals)|stationbookmarks)(\/|$)|^\/contracts\/\{\}\/rewards$/;
export const isOperator = (key) =>
  !/^\/contracts\/\{\}\/accounts\/\{\}\//.test(key) &&
  (OPERATIONS.test(key) || ALL_ACCOUNTS.test(key));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class Stop extends Error {}

/** `{id: [0-9]{4}}` → `{id}` : les accolades de la regex comptent. */
export function normalise(path) {
  let out = '';
  for (let i = 0; i < path.length;) {
    if (path[i] !== '{') {
      out += path[i++];
      continue;
    }
    let depth = 1;
    let j = i + 1;
    for (; j < path.length && depth > 0; j++)
      depth += path[j] === '{' ? 1 : path[j] === '}' ? -1 : 0;
    out += `{${path
      .slice(i + 1, j - 1)
      .split(':')[0]
      .trim()}}`;
    i = j;
  }
  return out.replace(/\/+/g, '/').replace(/(.)\/$/, '$1');
}

export const keyOf = (t) => normalise(t).replace(/\{[^}]*\}/g, '{}');

/** Les routes de l'OpenAPI, une par chemin, et ce qu'il sait déjà de leur retrait. */
function documentedRoutes() {
  const routes = new Map();
  for (const { method, path: written, notServed } of operations()) {
    const path = written.replace('/environments/PRD/', '/environments/{environment}/');
    const route = routes.get(path) ?? { template: path, methods: [], notServed: null };
    route.methods.push(method);
    route.notServed ??= notServed;
    routes.set(path, route);
  }
  return [...routes.values()];
}

/** Les chemins vus ailleurs, un par ligne, que le serveur doit confirmer. */
const candidates = () => {
  const file = join(HERE, 'candidates.txt');
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((template) => ({ template, methods: [], candidate: true }));
};

/** Deux jeux d'identifiants inventés : des UUID, puis des nombres. */
const fill = (template, numeric) =>
  template.replace(/\{([^}]+)\}/g, (_, name) =>
    /mail/i.test(name)
      ? encodeURIComponent('nobody@example.invalid')
      : (VALUES[name] ?? (numeric ? '1' : ZERO)),
  );

/** Deux gabarits qui donnent les mêmes chemins ne se demandent qu'une fois. */
const asked = (template) => `${fill(template, true)} ${fill(template, false)}`;

const unescapeXml = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');

/** L'arbre WADL : ressources, méthodes, paramètres de requête, media-types. */
export function parseWadl(xml) {
  const roots = [];
  const stack = [];
  let method = null;
  let side = null;
  for (const m of xml.matchAll(
    /<(\/?)(?:[\w-]+:)?(\w+)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g,
  )) {
    const [, closing, tag, rawAttrs, selfClosing] = m;
    if (closing) {
      if (tag === 'resource') stack.pop();
      else if (tag === 'method') method = null;
      else if (tag === side) side = null;
      continue;
    }
    const a = Object.fromEntries(
      [...rawAttrs.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((x) => [
        x[1],
        unescapeXml(x[2] ?? x[3]),
      ]),
    );
    if (tag === 'resource') {
      const r = { path: a.path ?? '', methods: [], children: [] };
      (stack.at(-1)?.children ?? roots).push(r);
      if (!selfClosing) stack.push(r);
    } else if (tag === 'method' && stack.length) {
      const added = { method: a.name, name: a.id ?? null, query: [], accepts: [], returns: [] };
      stack.at(-1).methods.push(added);
      if (!selfClosing) method = added;
    } else if ((tag === 'request' || tag === 'response') && !selfClosing) side = tag;
    else if (tag === 'param' && a.style === 'query' && method)
      method.query.push(`${a.name}${a.type ? `:${a.type.replace(/^xs:/, '')}` : ''}`);
    else if (tag === 'representation' && a.mediaType && method)
      method[side === 'request' ? 'accepts' : 'returns'].push(a.mediaType);
  }
  return roots;
}

/** Une requête ; un refus de débit ou du WAF arrête tout plutôt que d'insister. */
async function options(path, token) {
  let failures = 0;
  let blocked = false;
  for (;;) {
    await sleep(PAUSE_MS);
    let res;
    let body;
    try {
      res = await fetch(API + path, {
        method: 'OPTIONS',
        headers: { Authorization: `Taknv1 ${token}`, 'User-Agent': UA },
        redirect: 'manual',
        signal: AbortSignal.timeout(20_000),
      });
      body = await res.text();
    } catch (e) {
      if (++failures > 1) throw new Stop(`connexion perdue deux fois (${e.name})`);
      await sleep(PAUSE_MS * 5);
      continue;
    }
    let code = null;
    try {
      code = JSON.parse(body)?.code ?? null;
    } catch {
      // Pas du JSON : une page du frontal, ou du WADL.
    }
    if (res.status === 429) throw new Stop('429 : limite de débit atteinte');
    // Un 403 porteur d'un code vient de l'API (rôle) ; sans code, c'est le WAF.
    if (res.status === 403 && !code) {
      if (blocked) throw new Stop('403 du WAF, deux fois de suite');
      blocked = true;
      await sleep(WAF_WAIT_MS);
      continue;
    }
    const wadl = res.status === 200 && /<(?:[\w-]+:)?application[\s>]/.test(body);
    return { status: res.status, code, allow: res.headers.get('allow'), wadl: wadl ? body : null };
  }
}

async function clientToken() {
  const res = await fetch(`${API}/auth/environments/PRD/client_tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
    body: JSON.stringify({ code: CODE, key: KEY }),
  });
  const token = res.ok ? (await res.json()).accessToken : null;
  if (!token) throw new Stop(`client token refusé (HTTP ${res.status})`);
  return token;
}

/** Range une ressource décrite et ses enfants ; rend les chemins à demander ensuite. */
function record(served, template, node) {
  const key = keyOf(template);
  const entry = (served[key] ??= { template: normalise(template), methods: [] });
  for (const m of node.methods) {
    if (m.method === 'OPTIONS') continue;
    if (!entry.methods.some((x) => JSON.stringify(x) === JSON.stringify(m))) entry.methods.push(m);
  }
  return node.children.flatMap((c) => {
    const child = normalise(`${template}/${c.path}`);
    return [child, ...record(served, child, c)];
  });
}

/**
 * `/news/feed`, demandé comme parent, tombe sur `/news/{newsId}` : même
 * description, un segment écrit au lieu du paramètre. Seul le gabarit compte.
 */
function withoutInstances(served) {
  const names = (s) =>
    s.methods
      .map((m) => `${m.method} ${m.name}`)
      .sort()
      .join();
  return Object.fromEntries(
    Object.entries(served).filter(([key, s]) => {
      const pattern = served[key.replace(/\/[^/{}]+$/, '/{}')];
      return !pattern || pattern === s || names(pattern) !== names(s);
    }),
  );
}

export function compare(routes, state) {
  const { answers } = state;
  const served = withoutInstances(state.served);
  // `/accounts/{email}` et `/accounts/{accountId}` sont la même route pour le serveur.
  const documented = new Map();
  for (const r of routes.filter((x) => !x.candidate)) {
    const same = documented.get(keyOf(r.template));
    documented.set(keyOf(r.template), {
      ...r,
      methods: [...new Set([...(same?.methods ?? []), ...r.methods])],
    });
  }
  const report = {
    conformes: [],
    revenues: [],
    ecarts: [],
    nonServies: [],
    dejaSignalees: [],
    sansDescription: [],
    absentes: [],
    exploitation: 0,
  };
  // `/gbfs/v3/{file}` dans la doc, `/gbfs/v3/station_status.json` côté serveur.
  const instances = (key) => {
    const pattern = new RegExp(`^${key.replace(/[.]/g, '\\.').replace(/\{\}/g, '[^/{}]+')}$`);
    return Object.keys(served).filter((k) =>
      pattern.test(k.replace(/^\/contracts\/\{\}/, '/contracts/_')),
    );
  };
  const covered = new Set();
  for (const [key, r] of documented) {
    const found = served[key] ? [key] : instances(key);
    found.forEach((k) => covered.add(k));
    const s = found.length ? { methods: found.flatMap((k) => served[k].methods) } : null;
    if (s?.methods.length) {
      const methods = [...new Set(s.methods.map((m) => m.method))];
      const extra = methods.filter((m) => m !== 'HEAD' && !r.methods.includes(m));
      const missing = r.methods.filter((m) => !methods.includes(m));
      if (missing.length)
        report.ecarts.push({ route: r.template, documentees: r.methods, servies: methods });
      else report.conformes.push({ route: r.template, enPlus: extra });
      if (r.notServed) report.revenues.push(r.template);
    } else if (answers[key]?.status === 404 && !answers[key].code)
      report[r.notServed ? 'dejaSignalees' : 'nonServies'].push(r.template);
    else report.sansDescription.push({ route: r.template, ...(answers[key] ?? { status: null }) });
  }
  for (const [key, s] of Object.entries(served)) {
    if (covered.has(key) || !s.methods.length) continue;
    if (isOperator(key) || onlyManages(key, s.methods)) report.exploitation++;
    else report.absentes.push(s);
  }
  return report;
}

function markdown(report, state) {
  const short = (t) => t.replace(/^\/contracts\/\{contract(Name)?\}/, '') || '/';
  const list = (a, f) => (a.length ? a.map((x) => `- ${f(x)}`).join('\n') : '_aucune_');
  const line = (s) =>
    `\`${short(s.template)}\` : ${[...new Set(s.methods.map((m) => `${m.method} (${m.name ?? '?'})`))].join(', ')}`;
  const isRead = (s) => s.methods.some((m) => m.method === 'GET');
  const reads = report.absentes.filter(isRead);
  const writes = report.absentes.filter((s) => !isRead(s));
  return `# Relevé du ${state.date} (contrat ${CONTRACT})

${state.complete ? 'Relevé complet' : `**Relevé incomplet** : ${state.stopped ?? 'essai'}`}, ${state.sent} requêtes OPTIONS.

| Résultat | Routes |
| --- | --- |
| Servies, méthodes conformes | ${report.conformes.length} |
| Servies, méthode différente | ${report.ecarts.length} |
| Non servies (404 de routage) | ${report.nonServies.length} |
| Non servies, déjà signalées (\`x-not-served\`) | ${report.dejaSignalees.length} |
| Sans description, à vérifier par lecture | ${report.sansDescription.length} |
| Servies, absentes de la doc | ${report.absentes.length} |
| Routes d'exploitant, écartées | ${report.exploitation} |

## Méthode différente

${list(report.ecarts, (e) => `\`${short(e.route)}\` : documentée ${e.documentees.join(', ')}, servie ${e.servies.join(', ')}`)}

## Non servies

${list(report.nonServies, (r) => `\`${short(r)}\``)}

## De nouveau servies, malgré \`x-not-served\`

${list(report.revenues, (r) => `\`${short(r)}\``)}

## Non servies, déjà signalées

${list(report.dejaSignalees, (r) => `\`${short(r)}\``)}

## Sans description

${list(report.sansDescription, (r) => `\`${short(r.route)}\` : ${r.status ?? 'non demandée'}${r.code ? `, \`${r.code}\`` : ''}`)}

## Absentes de la doc, avec une lecture

${list(reads, line)}

## Absentes de la doc, écriture seule

${list(writes, line)}
`;
}

async function main(args) {
  const trial = args.includes('--essai');
  const date = new Date().toISOString().slice(0, 10);
  const file = join(OUT, `${date}${trial ? '-essai' : ''}.json`);
  const all = [...documentedRoutes(), ...candidates()];
  const routes = trial
    ? all.filter((r) => /\{contract\}\/(stations|stations\/\{number\}|parks)$/.test(r.template))
    : all;

  let state = {
    date,
    sent: 0,
    complete: false,
    stopped: null,
    queue: [],
    asked: [],
    answers: {},
    served: {},
  };
  if (args.includes('--reprendre')) state = JSON.parse(readFileSync(file, 'utf8'));
  // À la reprise, seules les routes ajoutées depuis au fichier s'ajoutent à la file.
  {
    const seen = new Set([...state.asked, ...state.queue.map(asked)]);
    for (const { template } of routes) {
      // Les parents aussi : c'est leur description qui nomme les routes voisines.
      const parts = template.split('/').slice(1);
      for (let n = trial ? parts.length : 1; n <= parts.length; n++) {
        const t = `/${parts.slice(0, n).join('/')}`;
        if (!seen.has(asked(t)) && seen.add(asked(t))) state.queue.push(t);
      }
    }
  }
  state.stopped = null;
  mkdirSync(OUT, { recursive: true });
  const save = () => writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`);

  try {
    const token = await clientToken();
    while (state.queue.length) {
      if (state.sent >= MAX_REQUESTS) throw new Stop(`plafond de ${MAX_REQUESTS} requêtes`);
      const template = state.queue[0];
      const key = keyOf(template);
      if (!state.asked.includes(asked(template))) {
        let r;
        for (const numeric of template.includes('{') ? [true, false] : [true]) {
          state.sent++;
          r = await options(fill(template, numeric), token);
          if (r.status !== 404 || r.code) break;
        }
        state.asked.push(asked(template));
        // `/accounts/{email}` et `/accounts/{accountId}` partagent leur clé : un 404
        // de l'un n'efface pas la réponse de l'autre.
        const before = state.answers[key];
        if (!before || (before.status === 404 && !before.code))
          state.answers[key] = { status: r.status, code: r.code, allow: r.allow };
        for (const root of r.wadl ? parseWadl(r.wadl) : [])
          for (const child of record(state.served, template, root))
            if (!trial && !state.asked.includes(asked(child))) state.queue.push(child);
        console.error(`[${state.sent}] ${r.status} ${template}`);
      }
      state.queue.shift();
      if (state.sent % 20 === 0) save();
    }
    state.complete = !trial;
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    state.stopped = e.message;
    process.exitCode = 1;
    console.error(`Arrêt : ${e.message}. Ne pas relancer avant une heure, puis --reprendre.`);
  } finally {
    save();
  }
  const md = file.replace(/json$/, 'md');
  writeFileSync(md, markdown(compare(routes, state), state));
  console.error(`Rapport : ${md}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
