/**
 * Slim data for the lazy easter eggs (src/scripts/eggs/data.ts): the six figures (SZ number,
 * name, alias, medium, quote, accent) and the EP track list for the terminal. Served as a
 * static file so the eggs don't bundle figures.json or songs.ts (source links) into client JS.
 */
import type { APIRoute } from 'astro';
import { FIGURES } from '~/data/figures';
import { EP, EP_TRACKS } from '~/data/songs';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      figures: FIGURES.map((f) => ({
        id: f.id,
        slug: f.slug,
        sz: f.sz,
        name: f.name,
        alias: f.alias,
        medium: f.medium,
        quote: f.quote,
        accent: f.accent.dark,
      })),
      ep: {
        title: EP.title,
        released: EP.released,
        length: EP.length,
        claim: EP.claim,
        tracks: EP_TRACKS.map((t) => ({ no: t.no, title: t.title, length: t.length, figures: t.figures })),
      },
    }),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } }
  );
