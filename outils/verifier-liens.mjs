#!/usr/bin/env node
// Vérifie que chaque lien relatif et chaque ancre de la documentation mènent
// quelque part. `node outils/verifier-liens.mjs` ; code 1 au premier lien mort.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const pages = readdirSync(ROOT, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith('.md') && !/^(node_modules|releves|\.git)\//.test(f));

/** Le texte sans ses blocs de code, où un `#` n'est pas un titre. */
const prose = (file) =>
  readFileSync(join(ROOT, file), 'utf8').replace(/^ *```[\s\S]*?^ *```/gm, '');

/** L'ancre que GitHub donne à un titre ; un doublon reçoit `-1`, `-2`… */
function anchors(text) {
  const seen = new Map();
  const out = new Set([...text.matchAll(/<a id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, title] of text.matchAll(/^#{1,6} (.+)$/gm)) {
    const slug = title
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
      .replace(/ /g, '-');
    const n = seen.get(slug) ?? 0;
    seen.set(slug, n + 1);
    out.add(n ? `${slug}-${n}` : slug);
  }
  return out;
}

const known = new Map(pages.map((f) => [f, anchors(prose(f))]));
const dead = [];
for (const page of pages) {
  for (const [, url] of prose(page).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^[a-z]+:/i.test(url)) continue;
    const [path, anchor] = url.split('#');
    const target = path ? normalize(join(dirname(page), path)) : page;
    if (!existsSync(join(ROOT, target))) dead.push(`${page} : ${url} (fichier absent)`);
    else if (anchor && known.has(target) && !known.get(target).has(decodeURIComponent(anchor)))
      dead.push(`${page} : ${url} (ancre absente)`);
  }
}
console.log(`${pages.length} pages, ${dead.length} lien(s) mort(s)`);
for (const d of dead) console.log(`- ${d}`);
process.exit(dead.length ? 1 : 0);
