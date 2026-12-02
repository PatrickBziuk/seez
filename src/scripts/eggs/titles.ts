/**
 * Away tab: while the tab is hidden, one of the six figures speaks in the title.
 * One line per figure, in its voice; the order rotates with every hide, starting at a
 * random figure per page load. Playful lines only, no biography.
 */
import type { EggLang } from './shared';

const LINES: Record<EggLang, string[]> = {
  de: [
    'Splinter notiert: Du bist weg.',
    'Speicherpunkt erreicht. Komm zurück.',
    'Noch wach? Ich auch. – Drift',
    'Pause? Wird nicht bezahlt. – Shift',
    '404: Mensch nicht gefunden. – Gl1tch',
    'Unknown war hier. Du nicht.',
  ],
  en: [
    'Splinter notes: you left.',
    'Save point reached. Come back.',
    'Still awake? Me too. – Drift',
    'Break? That’s unpaid. – Shift',
    '404: human not found. – Gl1tch',
    'Unknown was here. You weren’t.',
  ],
};

let next = Math.floor(Math.random() * 6);

export function awayLine(lang: EggLang): string {
  const line = LINES[lang][next];
  next = (next + 1) % 6;
  return line;
}
