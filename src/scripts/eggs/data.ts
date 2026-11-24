/**
 * Figure data for the eggs, fetched once from /sz-eggs.json (src/pages/sz-eggs.json.ts),
 * which is built from src/data/figures.json. Colours and spelling are never typed here.
 */
type Text = { de: string; en: string };
export type EggFigure = {
  id: string;
  slug: string;
  sz: string;
  name: string;
  alias: Text;
  medium: Text;
  quote: Text;
  accent: string;
};

let cache: Promise<EggFigure[]> | null = null;

export function loadFigures(): Promise<EggFigure[]> {
  cache ??= fetch('/sz-eggs.json')
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => {
      cache = null;
      return [];
    });
  return cache;
}

/** By id, slug, name or SZ number, case-insensitive ("glitch" works too). */
export function findFigure(list: EggFigure[], key: string): EggFigure | undefined {
  const k = key
    .trim()
    .toLowerCase()
    .replace(/^glitch$/, 'gl1tch');
  return list.find((f) => [f.id, f.slug, f.name.toLowerCase(), f.sz.toLowerCase()].includes(k));
}
