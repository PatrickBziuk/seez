/**
 * /humans.txt: who and what is behind the site, for people who look for such files.
 * Everything comes from the data (figures.json, songs.ts); the notes on the site itself
 * repeat the rules in AGENTS.md (no CDN fonts or scripts, no cookies, no tracking).
 */
import type { APIRoute } from 'astro';
import { FIGURES } from '~/data/figures';
import { EP, EP_TRACKS } from '~/data/songs';

export const GET: APIRoute = () => {
  const released = new Date(EP.released).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const w = Math.max(...FIGURES.map((f) => f.name.length));
  const lines = [
    '/* TEAM */',
    'Seez: Musik, Texte, Figuren, Code',
    'Kontakt: info [at] seez.eu',
    'Ort: seez.eu',
    '',
    '/* SECHS SPLITTER / SIX SPLINTERS */',
    ...FIGURES.map((f) => `${f.sz}  ${f.name.padEnd(w)}  ${f.alias.de} / ${f.alias.en}  (${f.medium.de})`),
    '',
    '/* EP */',
    `${EP.title}, ${released}, ${EP_TRACKS.length} Tracks, ${EP.length}`,
    ...EP_TRACKS.map((t) => `${String(t.no).padStart(2, '0')}  ${t.title}  ${t.length}`),
    '',
    '/* SITE */',
    'Statisch gebaut mit Astro, ausgeliefert über GitHub Pages.',
    'Keine Cookies, kein Tracking, keine Skripte oder Schriften von fremden Servern.',
    'Static build with Astro, served by GitHub Pages.',
    'No cookies, no tracking, no scripts or fonts from other servers.',
    '',
    '/* PSST */',
    'Auf jeder Seite: die Taste ` drücken (auf deutschen Tastaturen ^).',
    'On any page: press the ` key.',
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
