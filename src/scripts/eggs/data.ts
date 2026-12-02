/**
 * Data for the eggs, fetched once from /sz-eggs.json (src/pages/sz-eggs.json.ts), which is
 * built from src/data/figures.json and src/data/songs.ts. Colours, spelling, track titles
 * and dates are never typed here.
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
export type EggEp = {
  title: string;
  /** ISO date of the release */
  released: string;
  length: string;
  claim: Text;
  tracks: { no: number; title: string; length: string; figures: string[] }[];
};
export type EggData = { figures: EggFigure[]; ep: EggEp | null };

const EMPTY: EggData = { figures: [], ep: null };
let cache: Promise<EggData> | null = null;

export function loadEggData(): Promise<EggData> {
  cache ??= fetch('/sz-eggs.json')
    .then((r) => (r.ok ? r.json() : EMPTY))
    .catch(() => {
      cache = null;
      return EMPTY;
    });
  return cache;
}

export const loadFigures = (): Promise<EggFigure[]> => loadEggData().then((d) => d.figures ?? []);

/** By id, slug, name or SZ number, case-insensitive ("glitch" works too). */
export function findFigure(list: EggFigure[], key: string): EggFigure | undefined {
  const k = key
    .trim()
    .toLowerCase()
    .replace(/^glitch$/, 'gl1tch');
  return list.find((f) => [f.id, f.slug, f.name.toLowerCase(), f.sz.toLowerCase()].includes(k));
}
