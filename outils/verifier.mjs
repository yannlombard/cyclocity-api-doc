#!/usr/bin/env node
/**
 * Contrôle la documentation, sans rien envoyer : liens et ancres, tableaux de
 * docs/routes.md à jour, routes de la collection Postman présentes dans
 * l'OpenAPI. Code 1 au moindre écart. `npm run verifier`.
 */
import { existsSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { footer, headings, operations, pages, prose, read, ROOT } from './commun.mjs';
import { page } from './generer-routes.mjs';

const problems = [];

const anchors = new Map(
  pages().map((f) => {
    const text = read(f);
    const ids = [...text.matchAll(/<a id="([^"]+)"/g)].map((m) => m[1]);
    return [f, new Set([...ids, ...headings(text).map((h) => h.anchor)])];
  }),
);
for (const file of pages()) {
  for (const [, url] of prose(read(file)).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^[a-z]+:/i.test(url)) continue;
    const [path, anchor] = url.split('#');
    const target = path ? normalize(join(dirname(file), path)) : file;
    if (!existsSync(join(ROOT, target))) problems.push(`${file} : ${url}, fichier absent`);
    else if (anchor && anchors.has(target) && !anchors.get(target).has(decodeURIComponent(anchor)))
      problems.push(`${file} : ${url}, ancre absente`);
  }
}

for (const file of pages().filter((f) => f.startsWith('docs/')))
  if (!read(file).endsWith(`\n${footer(file)}`))
    problems.push(`${file} : mention de licence absente, voir footer() dans outils/commun.mjs`);

if (page() !== read('docs/routes.md'))
  problems.push('docs/routes.md : en retard sur l’OpenAPI, lancer `npm run generer`');

const known = operations().map(({ method, path }) => ({
  method,
  pattern: new RegExp(`^${path.replace(/[.]/g, '\\.').replace(/\{[^}]+\}/g, '[^/]+')}$`),
}));
const requests = (items) => items.flatMap((i) => (i.item ? requests(i.item) : [i]));
const collection = requests(JSON.parse(read('cyclocity.postman_collection.json')).item);
for (const { name, request } of collection) {
  const path = `/${request.url.path.join('/')}`.replace(/\/$/, '');
  if (!known.some((k) => k.method === request.method && k.pattern.test(path)))
    problems.push(`Postman, « ${name} » : ${request.method} ${path} absente de l’OpenAPI`);
}

for (const p of problems) console.log(`- ${p}`);
console.log(
  `${anchors.size} pages, ${known.length} opérations, ${collection.length} requêtes Postman : ${problems.length} problème(s)`,
);
process.exit(problems.length ? 1 : 0);
