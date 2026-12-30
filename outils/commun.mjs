/** Ce que partagent les outils : l'OpenAPI, les pages et leurs ancres. */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const read = (file) => readFileSync(join(ROOT, file), 'utf8');

const METHODS = ['get', 'post', 'patch', 'put', 'delete', 'head'];

/** Une entrée par opération de l'OpenAPI, dans l'ordre du fichier. */
export function operations() {
  const spec = parse(read('cyclocity.openapi.yaml'));
  const named = (p) => (p.$ref ? spec.components.parameters[p.$ref.split('/').at(-1)] : p);
  return Object.entries(spec.paths).flatMap(([path, item]) =>
    METHODS.filter((m) => item[m]).map((m) => {
      const op = item[m];
      const content = Object.values(op.responses ?? {}).flatMap((r) =>
        Object.keys(r.content ?? {}),
      );
      return {
        method: m.toUpperCase(),
        path,
        tag: op.tags[0],
        summary: op.summary,
        description: op.description?.trim() ?? '',
        status: op['x-status'],
        also: op['x-also'] ?? [],
        serverName: [op['x-server-name'] ?? []].flat(),
        notServed: op['x-not-served'] ?? null,
        security: op.security ?? spec.security,
        query: [...(item.parameters ?? []), ...(op.parameters ?? [])]
          .map(named)
          .filter((p) => p.in === 'query')
          .map((p) => p.name),
        mediaTypes: [...new Set([...Object.keys(op.requestBody?.content ?? {}), ...content])],
      };
    }),
  );
}

export const pages = () =>
  readdirSync(ROOT, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith('.md') && !/^(node_modules|releves|\.git)\//.test(f));

/** Au bas de chaque page de docs/, pour que l'attribution suive une page lue ou copiée seule. */
export const footer = (page) =>
  `---\n\n© 2026 Yann Lombard, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Réutilisation libre en citant l'auteur, la licence et [la source](https://github.com/yannlombard/cyclocity-api-doc) ; ce que la licence couvre : [Licence](${'../'.repeat(page.split('/').length - 1)}README.md#licence).\n`;

/** Le texte d'une page sans ses blocs de code, où un `#` n'est pas un titre. */
export const prose = (text) => text.replace(/^ *```[\s\S]*?^ *```/gm, '');

/** L'ancre que GitHub donne à un titre. */
export const slug = (title) =>
  title
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replace(/ /g, '-');

/** Les titres d'une page, avec leur ancre ; un doublon reçoit `-1`, `-2`… */
export function headings(text) {
  const seen = new Map();
  return [...prose(text).matchAll(/^#{1,6} (.+)$/gm)].map(([, title]) => {
    const base = slug(title);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return { title, anchor: n ? `${base}-${n}` : base };
  });
}
