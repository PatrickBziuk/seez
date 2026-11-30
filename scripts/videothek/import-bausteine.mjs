#!/usr/bin/env node
/**
 * Imports the animation sets ("Vorlagen-Bibliothek") from the local Videothek and the
 * seez-kit from the video-production skill into the repo.
 *
 *   node scripts/videothek/import-bausteine.mjs [--no-media]
 *
 * Writes
 *   src/data/videothek/bausteine.json          sets, templates, recipes (texts only, no local paths)
 *   public/videothek/bausteine/<id>.mp4|.jpg   preview clips, only for templates taken from released films
 *   public/videothek/kit/…                     the kit's code (MIT), start example, readme, zip
 * Figure art and songs are never copied: they are not free to reuse.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { localVideothekDir, readReleases } from '../../src/utils/videothek-media.mjs';

const root = process.cwd();
const noMedia = process.argv.includes('--no-media');
const vt = localVideothekDir();
const skill = process.env.SEEZ_SKILL_DIR || path.join(os.homedir(), '.claude/skills/video-production');
const html = fs.readFileSync(path.join(vt, 'index.html'), 'utf8');

function literal(name) {
  const start = html.indexOf(`const ${name} =`);
  if (start < 0) throw new Error(`const ${name} not found`);
  let i = html.indexOf('=', start) + 1;
  while (/\s/.test(html[i])) i++;
  const open = html[i];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let str = null;
  for (let j = i; j < html.length; j++) {
    const c = html[j];
    if (str) {
      if (c === '\\') j++;
      else if (c === str) str = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') str = c;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return html.slice(i, j + 1);
  }
  throw new Error(`unterminated literal for ${name}`);
}
const ctx = { H: '', SK: 'SKILL/', MV5: 'MV5/', KIT: 'SKILL/seez-kit/' };
const grab = (name) => vm.runInNewContext(`(${literal(name)})`, ctx);

const TPL = grab('TPL');
const MOVED = grab('MOVED');
const FAM = grab('FAM');
const RECIPES = grab('RECIPES');
// later corrections in the page: RECIPES.<figure>.steps / .gap = …;
for (const m of html.matchAll(/^RECIPES\.(\w+)\.(steps|gap) = (.*);$/gm)) {
  RECIPES[m[1]][m[2]] = vm.runInNewContext(`(${m[3]})`, ctx);
}

const released = new Set(Object.keys(readReleases(root).films || {}));
const FIG = { G: 'gl1tch', D: 'drift', S: 'shift', L: 'lume', U: 'unknown', P: 'splinter' };
const setOf = {};
for (const f of FAM) for (const id of f[5]) setOf[id] = f[0];

const templates = TPL.map((r) => {
  const [id, name, type, film, at, state, src, desc, needs, fit] = r;
  // Where the animation lives now: a kit function, a skill library, or only inside its film.
  let ref = null;
  if (MOVED[id]) ref = MOVED[id];
  else if (state === 'skill')
    ref = String(src)
      .replace(/^SKILL\//, '')
      .trim();
  const fits = {};
  for (const x of String(fit || '').split(' ')) if (FIG[x[0]]) fits[FIG[x[0]]] = Number(x[1]);
  const clip = released.has(film) && fs.existsSync(path.join(vt, 'tpl', `${id}.mp4`));
  return {
    id,
    name,
    type,
    film: released.has(film) ? film : null,
    at,
    ready: Boolean(ref),
    ref,
    desc,
    needs: needs === '–' ? '' : needs,
    fits,
    set: setOf[id] || 'einzel',
    clip,
  };
});

const sets = FAM.map(([id, name, state, modules, desc, ids]) => ({
  id,
  name,
  state,
  modules: modules === '–' ? '' : modules,
  desc,
  templates: ids.filter((x) => templates.some((t) => t.id === x)),
}));
const loose = templates.filter((t) => !sets.some((s) => s.templates.includes(t.id)));
if (loose.length) {
  const single = sets.find((s) => s.id === 'selbst');
  for (const t of loose) {
    t.set = 'selbst';
    single.templates.push(t.id);
  }
}

// ---------- kit: code only ----------
const kitOut = path.join(root, 'public/videothek/kit');
const KIT_FILES = [
  ...fs
    .readdirSync(path.join(skill, 'templates/seez-kit'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => [`templates/seez-kit/${f}`, f]),
  ['templates/anim-lib/anim-lib.js', 'anim-lib.js'],
  ['templates/code-lyrics/code-lyrics.js', 'code-lyrics.js'],
  ['templates/code-lyrics/ascii-figure.js', 'ascii-figure.js'],
  ['scripts/capture_video.mjs', 'tools/capture_video.mjs'],
  ['scripts/analyze_audio.py', 'tools/analyze_audio.py'],
];
const kit = [];

fs.rmSync(kitOut, { recursive: true, force: true });
fs.mkdirSync(path.join(kitOut, 'tools'), { recursive: true });
const MIT = '/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */\n';
for (const [from, to] of KIT_FILES) {
  let src = fs.readFileSync(path.join(skill, from), 'utf8');
  if (to.endsWith('.js')) src = MIT + src;
  fs.writeFileSync(path.join(kitOut, to), src);
  const head = /\/\*\s*([\s\S]*?)\*\//.exec(src.replace(MIT, ''));
  const first = head
    ? head[1]
        .split('\n')[0]
        .replace(/^\s*\*?\s*/, '')
        .trim()
    : '';
  const about = first
    .replace(/^[\w.-]+\s+(?:·\s+\w+\s+)?[—–-]\s+/, '')
    .replace(/\s+[—]\s+/g, ': ')
    .replace(/,?\s*mv5\/[^\s)]+/g, '');
  const TOOLS = {
    'tools/capture_video.mjs':
      'Seite Bild für Bild aufnehmen und mit Ton zu einem MP4 verbinden (Node, Playwright, ffmpeg).',
    'tools/analyze_audio.py': 'Song in eine Karte aus Hüllkurven und Einsätzen umrechnen (Python 3, ffmpeg).',
  };
  kit.push({ file: to, bytes: Buffer.byteLength(src), about: TOOLS[to] || about.replace(/^[\w.-]+ · [\w, ]+: /, '') });
}
for (const f of ['LIESMICH.md', 'README.md', 'LICENSE.txt', 'beispiel.html']) {
  fs.copyFileSync(path.join(root, 'scripts/videothek/kit', f), path.join(kitOut, f));
}
const zip = path.join(kitOut, 'seez-kit.zip');
execFileSync('zip', ['-q', '-r', '-X', 'seez-kit.zip', '.', '-x', 'seez-kit.zip'], { cwd: kitOut });

// ---------- preview clips ----------
const clipOut = path.join(root, 'public/videothek/bausteine');
if (!noMedia) {
  fs.rmSync(clipOut, { recursive: true, force: true });
  fs.mkdirSync(clipOut, { recursive: true });
  for (const t of templates.filter((x) => x.clip)) {
    for (const ext of ['mp4', 'jpg']) {
      const from = path.join(vt, 'tpl', `${t.id}.${ext}`);
      if (fs.existsSync(from)) fs.copyFileSync(from, path.join(clipOut, `${t.id}.${ext}`));
    }
  }
}

const data = {
  $comment:
    'Generated by scripts/videothek/import-bausteine.mjs from the local Videothek and the seez-kit. Texts only. Clips exist only for templates from released films.',
  importedAt: new Date().toISOString().slice(0, 10),
  sets,
  templates,
  recipes: RECIPES,
  kit,
  zipBytes: fs.statSync(zip).size,
};
const scrub = (s) =>
  s.replace(/\s*\((?:~\/|\/Users\/|SKILL\/|MV5\/)[^)]*\)/g, '').replace(/(?:~\/|\/Users\/|MV5\/)\S+/g, '');
const json = JSON.stringify(data, (_k, v) => (typeof v === 'string' ? scrub(v).replace(/SKILL\//g, '') : v), 2) + '\n';
const leaks = json.split('\n').filter((l) => /\/Users\/|~\/|Application Support|MV5\//.test(l));
if (leaks.length) throw new Error('local path leaked:\n' + leaks.join('\n'));
fs.writeFileSync(path.join(root, 'src/data/videothek/bausteine.json'), json);
console.log(
  `bausteine: ${sets.length} sets, ${templates.length} templates (${templates.filter((t) => t.ready).length} ready, ${templates.filter((t) => t.clip).length} clips), kit ${kit.length} files, zip ${(data.zipBytes / 1024).toFixed(0)} KiB`
);
