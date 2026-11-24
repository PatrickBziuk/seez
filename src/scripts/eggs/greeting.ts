/**
 * Console greeting for people who open DevTools: a small ASCII "SEEZ", the six figure
 * accents as a strip and a vague hint at the hidden doors.
 * The production build drops `console.*` calls (astro.config.ts, esbuild.drop), so the
 * console is reached through globalThis on purpose.
 */
import { loadFigures } from './data';
import type { EggLang } from './shared';

const ART = [' ___  ___  ___  ____', '/ __|| __|| __||_  /', '\\__ \\| _| | _|  / / ', '|___/|___||___|/___|'];

const TEXT: Record<EggLang, string[]> = {
  de: ['Schön, dass du unter die Haube schaust.', 'Es gibt hier mehr als eine Tür. Tipp: ` drücken (oder ^).'],
  en: ['Nice of you to look under the hood.', 'There is more than one door here. Hint: press ` (or ^).'],
};

export async function greet(lang: EggLang): Promise<void> {
  const out = globalThis.console;
  if (!out) return;
  const accents = (await loadFigures()).map((f) => f.accent);
  if (accents.length < 6) return;
  const mono = 'font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:700;line-height:1.15;';
  // Each letter in its own figure colour (S, E, E, Z: Splinter, Lume, Drift, Gl1tch)
  const cols = [0, 5, 10, 15, 20];
  const letterColours = [accents[0], accents[1], accents[2], accents[4]];
  const fmt: string[] = [];
  const styles: string[] = [];
  for (const row of ART) {
    for (let i = 0; i < 4; i++) {
      fmt.push('%c' + row.slice(cols[i], cols[i + 1]).replace(/%/g, '%%'));
      styles.push(mono + 'color:' + letterColours[i]);
    }
    fmt.push('\n');
  }
  out.log(fmt.join(''), ...styles);
  out.log(accents.map(() => '%c   ').join(''), ...accents.map((c) => `background:${c};font-size:6px;line-height:6px;`));
  const [hello, hint] = TEXT[lang];
  out.log(`%c${hello}\n%c${hint}`, 'font-weight:700;font-size:13px;', 'color:#3FD8F0;font-size:12px;');
}
