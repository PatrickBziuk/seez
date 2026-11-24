/**
 * Slim figure data for the lazy easter eggs (src/scripts/eggs/data.ts): only what they
 * show (SZ number, name, alias, medium, quote, accent). Served as a static file so the
 * eggs don't bundle all of figures.json (portrait notes, source links) into client JS.
 */
import type { APIRoute } from 'astro';
import { FIGURES } from '~/data/figures';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      FIGURES.map((f) => ({
        id: f.id,
        slug: f.slug,
        sz: f.sz,
        name: f.name,
        alias: f.alias,
        medium: f.medium,
        quote: f.quote,
        accent: f.accent.dark,
      }))
    ),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } }
  );
