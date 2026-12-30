#!/usr/bin/env node
/**
 * Écrit les tableaux de docs/routes.md à partir de cyclocity.openapi.yaml, la
 * seule source des routes. L'introduction, au-dessus du repère, reste écrite à
 * la main. `npm run generer`.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { footer, headings, operations, pages, read, ROOT } from './commun.mjs';

const PAGE = 'docs/routes.md';
const MARK = '<!-- Généré par outils/generer-routes.mjs : ne rien modifier sous cette ligne. -->';

const SYMBOLS = {
  observed: '✅',
  live: '✅ live',
  'warn-live': '⚠️ live',
  declared: '🌐',
  decompiled: '📱',
  pikari0: '📚',
  vlskit: '🧩',
  described: '🧾',
};

/** Tag de l'OpenAPI, titre de la section, guide du sujet. */
const SECTIONS = [
  ['Auth', 'Client token', '3.1'],
  ['Contrat', 'Contrat, configuration, contenus', '5.1'],
  ['Stations et vélos', 'Stations et vélos', '5.2'],
  ['Compte', 'Compte', '5.3'],
  ['Offres et badges', 'Offres et badges', '5.4'],
  ['Abonnements', 'Abonnements', '5.5'],
  ['Trajets et statistiques', 'Trajets et statistiques', '5.6'],
  ['Paiement', 'Paiement', '5.7'],
  ['Récompenses', 'Récompenses', '5.8'],
  ['Process', 'Process', '6'],
  ['Open data (GBFS)', 'Open data (GBFS)', '10.1'],
];

const PREFIX = '/contracts/{contract}';
const cell = (s) => s.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|');
const table = (head, rows) =>
  [head, head.map(() => '---'), ...rows].map((r) => `| ${r.map(cell).join(' | ')} |`).join('\n');

const route = (op) => {
  const short = op.path.startsWith(`${PREFIX}/`) ? op.path.slice(PREFIX.length) : op.path;
  return `\`${short}${op.query.length ? `?${op.query.map((q) => `${q}=`).join('&')}` : ''}\``;
};
const auth = (op) => {
  if (!op.security.length) return 'aucune';
  const account = op.security.filter((s) => s.Identity).length;
  if (!account) return op.security.some((s) => !Object.keys(s).length) ? 'aucune' : 'C';
  return account === op.security.length ? 'C+I' : 'C (+I)';
};
const proof = (op) => {
  const symbols = [op.status, ...op.also].map((s) => {
    if (!SYMBOLS[s]) throw new Error(`${op.method} ${op.path} : x-status inconnu, « ${s} »`);
    return SYMBOLS[s];
  });
  return symbols.join(' ') + (op.notServed ? ' · **404**' : '');
};

/** « § 5.6 » → lien vers la page et le titre qui portent ce numéro. */
function linker() {
  const targets = new Map();
  for (const page of pages().filter((p) => p.startsWith('docs/'))) {
    headings(read(page)).forEach(({ title, anchor }, i) => {
      const number = title.match(/^(\d+(?:\.\d+)?)[. ]/)?.[1];
      const file = page.slice('docs/'.length);
      if (number)
        targets.set(number, page === PAGE ? `#${anchor}` : file + (i ? `#${anchor}` : ''));
    });
  }
  return (text) =>
    text
      .split(/(`[^`]*`)/)
      .map((part, i) =>
        i % 2
          ? part
          : part.replace(/(?:doc )?§ (\d+(?:\.\d+)?)(?![\d.]*\d)/g, (all, n) =>
              targets.has(n) ? `[§ ${n}](${targets.get(n)})` : all,
            ),
      )
      .join('');
}

const ORDER = ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'HEAD'];
const byPath = (a, b) =>
  a.path.localeCompare(b.path, 'en') || ORDER.indexOf(a.method) - ORDER.indexOf(b.method);

export function render() {
  const link = linker();
  const ops = operations().sort(byPath);
  const unknown = ops.find((op) => !SECTIONS.some(([tag]) => tag === op.tag));
  if (unknown) throw new Error(`${unknown.path} : tag sans section, « ${unknown.tag} »`);

  const sections = SECTIONS.map(([tag, title, guide]) => {
    const mine = ops.filter((op) => op.tag === tag && op.status !== 'described');
    const details = mine
      .filter((op) => op.description)
      .map(
        (op) =>
          `- **\`${op.method}\` ${route({ ...op, query: [] })}** : ${link(cell(op.description))}`,
      );
    return [
      `## ${title}`,
      `Guide : ${link(`§ ${guide}`)}.`,
      table(
        ['Méthode', 'Route', 'Auth', 'Résumé', 'Preuve'],
        mine.map((op) => [`\`${op.method}\``, route(op), auth(op), link(op.summary), proof(op)]),
      ),
      ...(details.length
        ? [
            `<details>\n<summary>Précisions, route par route</summary>\n\n${details.join('\n')}\n\n</details>`,
          ]
        : []),
    ].join('\n\n');
  });

  const described = SECTIONS.map(([tag, title]) => {
    const mine = ops.filter((op) => op.tag === tag && op.status === 'described');
    if (!mine.length) return null;
    const rows = mine.map((op) => [
      `\`${op.method}\``,
      route(op),
      auth(op),
      op.serverName.map((n) => `\`${n}\``).join(', '),
      op.mediaTypes.map((t) => `\`${t.replace(/^application\/(vnd\.)/, '$1')}\``).join(', ') || '-',
      link(op.description || op.summary),
    ]);
    return `**${title}**\n\n${table(['Méthode', 'Route', 'Auth', 'Nom côté serveur', 'Media-types', "Ce qu'on en sait"], rows)}`;
  }).filter(Boolean);

  return `${[
    ...sections,
    `## 5.11 Routes décrites par le serveur, jamais exercées (🧾)`,
    "Le serveur décrit ces routes en réponse à `OPTIONS`, sans dire leur corps, leurs droits ni leur effet. **N'envoyez pas une écriture de cette liste pour voir** : certaines touchent au paiement, au trajet ou à la connexion d'un compte. Le nom côté serveur est un indice, pas une preuve. Les routes de gestion réservées à l'exploitant ne sont pas listées.",
    ...described,
  ].join('\n\n')}\n`;
}

/** La page entière : l'introduction écrite à la main, puis les tableaux. */
export function page() {
  const current = read(PAGE);
  const at = current.indexOf(MARK);
  if (at < 0) throw new Error(`${PAGE} : repère absent`);
  return `${current.slice(0, at)}${MARK}\n\n${render()}\n${footer(PAGE)}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(join(ROOT, PAGE), page());
  console.log(`${PAGE} : ${operations().length} opérations`);
}
