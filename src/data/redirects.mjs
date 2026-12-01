/**
 * Old URLs that must keep working after the relaunch (KONZEPT B11-5).
 * GitHub Pages cannot send real 301s, so Astro writes a small HTML page per
 * entry (meta refresh + canonical + noindex). Sitemap skips redirect routes.
 * Rule: every URL that existed in the previous build either still exists or is listed here.
 */
const MUSIC_DE = [
  'als-sie-kamen',
  'aufstiegstraum',
  'fck-suno',
  'genaeht',
  'glueck-am-ende',
  'herz-klopft-kopf-platzt',
  'kiffen-kippen-alk',
  'questlog',
  'scherbenprotokoll',
  'schmetterlingsmoment',
  'spiegelkrise',
];
const FIGURE_SLUGS = { drift: 'drift', gl1tch: 'gl1tch', lume: 'lume', shift: 'shift', splinter: 'splinter', 'sz-006-unknown': 'unknown' };

const r = {};

// Music: one overview per language, songs below it (/de/musik/<slug>, /en/music/<slug>)
r['/de/music'] = '/de/musik';
// Lyrics merged into the music page (24.11.2026)
r['/de/lyrics'] = '/de/musik#lyrics';
r['/en/lyrics'] = '/en/music#lyrics';
r['/en/musik'] = '/en/music';
// Renamed songs (old slug -> new slug); old URLs point straight to the new page, no chains.
const RENAMED = { 'als-sie-kamen': 'als-sie' };
const current = (s) => RENAMED[s] || s;
for (const s of MUSIC_DE) {
  r[`/de/music/${s}`] = `/de/musik/${current(s)}`;
  if (s !== 'kiffen-kippen-alk') r[`/de/music/de/${s}`] = `/de/musik/${current(s)}`;
}
for (const [old, now] of Object.entries(RENAMED)) {
  r[`/de/musik/${old}`] = `/de/musik/${now}`;
  r[`/en/music/${old}`] = `/en/music/${now}`;
}
// No redirects for the old overview "Musik"/"Music" (meine-musik, my-music: archived 01.12.2026) and for
// time-to-leave (draft): the publish guard allows no page, not even a redirect, at the slug of an
// entry that is not released. Their old addresses end at 404 until the entries are released again.

// Figures: the section stays "Fragmente" (/de/fragmente, /en/fragments)
r['/de/figuren'] = '/de/fragmente';
r['/en/figuren'] = '/en/fragments';
r['/en/fragmente'] = '/en/fragments';
for (const [old, slug] of Object.entries(FIGURE_SLUGS)) {
  r[`/de/figuren/${old}`] = `/de/fragmente/${slug}`;
  r[`/en/figuren/${old}`] = `/en/fragments/${slug}`;
  r[`/en/fragmente/${old}`] = `/en/fragments/${slug}`;
}
r['/de/fragmente/sz-006-unknown'] = '/de/fragmente/unknown';

// Workshop replaces System Logs, Creative Core and Tech Stack
r['/de/system-logs'] = '/de/werkstatt';
r['/en/system-logs'] = '/en/workshop';
r['/de/kreatives'] = '/de/werkstatt#prozess';
r['/en/kreatives'] = '/en/workshop#process';
r['/de/tech-stack'] = '/de/werkstatt#werkzeuge';
r['/en/tech-stack'] = '/en/workshop#tools';

// Locked placeholder areas (no content) – removed
for (const l of ['de', 'en']) {
  const home = `/${l}`;
  const shop = l === 'de' ? '/de/werkstatt' : '/en/workshop';
  r[`/${l}/books`] = home;
  r[`/${l}/life`] = home;
  r[`/${l}/lab`] = shop;
  r[`/${l}/projects`] = shop;
}
for (const s of ['circles', 'cosensai', 'portique', 'seelenstrip']) {
  r[`/de/projects/${s}`] = '/de/werkstatt';
  r[`/projects/de/${s}`] = '/de/werkstatt';
}
r['/projects'] = '/de/werkstatt';

// Performer license moves into the site
r['/perform'] = '/en/license';

// Former root shortcuts and AstroWind demo pages
r['/about'] = '/de/about';
r['/contact'] = '/de/contact';
r['/privacy'] = '/de/legal/privacy';
r['/terms'] = '/de/lizenz';
r['/pricing'] = '/de/contact';
r['/services'] = '/de/werkstatt';
r['/tech-stack'] = '/de/werkstatt#werkzeuge';
for (const s of ['mobile-app', 'personal', 'saas', 'startup']) r[`/homes/${s}`] = '/de';
r['/landing/click-through'] = '/de';
r['/landing/lead-generation'] = '/de/contact';
r['/landing/pre-launch'] = '/de/werkstatt';
r['/landing/product'] = '/de/contact';
r['/landing/sales'] = '/de/contact';
r['/landing/subscription'] = '/de/contact';

// Pages folded into others (KONZEPT B8): Welcome -> About, Inventory (link list) -> Contact
for (const l of ['de', 'en']) {
  r[`/${l}/welcome`] = `/${l}/about`;
  r[`/${l}/inventory`] = `/${l}/contact`;
}

// Author pages removed (01.12.2026): template profiles, replaced by the about page
for (const l of ['de', 'en']) {
  r[`/${l}/authors/seez`] = `/${l}/about`;
  r[`/${l}/authors/echo`] = `/${l}/about`;
}

// Tag pages that lost their last entry when the old overview "Musik"/"Music" was archived and
// time-to-leave went back to draft (01.12.2026). Remove a line when its tag is in use again.
for (const t of ['creative', 'liebe', 'persönlich', 'portfolio', 'selbstfindung']) r[`/de/tags/${t}`] = '/de/tags';
for (const t of ['creative', 'love', 'personal', 'portfolio', 'self-discovery', 'song'])
  r[`/en/tags/${t}`] = '/en/tags';

// The secret cheat sheet: /cheat is the address people guess
r['/cheat'] = '/de/cheat';

// No CMS: content is edited in the repo (AGENTS.md). /admin and /decapcms are gone (404).

export const REDIRECTS = r;
