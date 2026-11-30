#!/usr/bin/env node
/**
 * Frame-exact MP4 export of an HTML/Three.js video page. The page is stepped, not played:
 * for every frame i this script calls window.__video.renderAt(i / fps), waits for the browser to present it,
 * takes a screenshot and pipes it straight into ffmpeg (no frames on disk, so no disk-space surprise).
 * Because every pixel is a function of t, the result is reproducible and independent of machine speed.
 *
 * Page contract (see references/three-and-assets.md):
 *   window.__video = { duration (seconds), fps?, ready: Promise, async renderAt(t) }
 *
 * Usage:
 *   node capture_video.mjs --dir ./video --page index.html --out out.mp4 \
 *        [--width 1920 --height 1080] [--fps 30] [--audio song.mp3] [--start 0] [--duration 95] \
 *        [--crf 18] [--frame-format png|jpeg] [--query "mode=trailer"] [--url http://127.0.0.1:8080/x.html]
 *
 *   --dir/--page   serve this folder on 127.0.0.1 (random free port) and open the page (fetch() of local assets works)
 *   --url          open an already served page instead (then --dir is not needed)
 *   --audio        file muxed as the soundtrack (AAC 192 kbps); the video is cut to the shorter of both
 *   --start        first second to export (default 0); the audio is cut from the same point
 *   --duration     seconds to export from --start (default: until the end of the page's duration)
 *   --browser      path to a Chromium/Chrome executable (default: installed Google Chrome, else Playwright's Chromium)
 *
 * Needs: node >= 18, ffmpeg on PATH, and `playwright` or `playwright-core` resolvable from the current directory
 * (npm i -D playwright-core). WebGL in headless Chrome works through the GPU (ANGLE/Metal on macOS); on machines without
 * a GPU it falls back to the software renderer, which is correct but slow.
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
  return acc;
}, []));
if (!args.out || (!args.dir && !args.url)) {
  console.error('usage: node capture_video.mjs --dir <folder> --page index.html --out out.mp4 [--audio song.mp3] [--fps 30] [--width 1920 --height 1080]');
  process.exit(2);
}

const require = createRequire(resolve(process.cwd(), 'noop.js'));
let chromium;
for (const name of ['playwright', 'playwright-core']) {
  try { ({ chromium } = require(name)); break; } catch { /* try next */ }
}
if (!chromium) { console.error('playwright or playwright-core not found from ' + process.cwd()); process.exit(2); }

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.ktx2': 'image/ktx2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.hdr': 'application/octet-stream' };

async function serve(dir) {
  const root = resolve(dir);
  const server = createServer(async (req, res) => {
    try {
      const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
      const file = join(root, p === '/' ? '/index.html' : p);
      if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
      await stat(file);
      res.writeHead(200, { 'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream' });
      res.end(await readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, port: server.address().port };
}

const width = +(args.width || 1920), height = +(args.height || 1080);
const served = args.url ? null : await serve(args.dir);
const base = args.url || `http://127.0.0.1:${served.port}/${args.page || 'index.html'}`;
const sep = base.includes('?') ? '&' : '?';
const url = `${base}${sep}capture=1&w=${width}&h=${height}${args.query ? '&' + args.query : ''}`;

const launch = { headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--autoplay-policy=no-user-gesture-required'] };
if (args.browser) launch.executablePath = args.browser; else launch.channel = 'chrome';
let browser;
try { browser = await chromium.launch(launch); }
catch (e) { if (!args.browser) { delete launch.channel; browser = await chromium.launch(launch); } else throw e; }

const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const problems = [];
page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/favicon\.ico/.test(m.location()?.url || '')) problems.push('console.error: ' + m.text()); });
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.__video, null, { timeout: 60_000 });
await page.evaluate(() => window.__video.ready);

const info = await page.evaluate(() => ({ duration: window.__video.duration, fps: window.__video.fps }));
const fps = +(args.fps || info.fps || 30);
const start = +(args.start || 0);
const duration = args.duration ? +args.duration : info.duration - start; // --duration = seconds to export from --start
const frames = Math.round(duration * fps);
if (!(frames > 0)) { console.error('nothing to render (duration ' + duration + ')'); process.exit(2); }

const fmt = args['frame-format'] === 'jpeg' ? 'jpeg' : 'png';
const ff = ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', fmt === 'jpeg' ? 'mjpeg' : 'png', '-i', '-'];
if (args.audio) ff.push('-ss', String(start), '-i', String(args.audio));
ff.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', String(args.crf || 18), '-preset', 'medium', '-movflags', '+faststart');
if (args.audio) ff.push('-c:a', 'aac', '-b:a', '192k', '-map', '0:v:0', '-map', '1:a:0', '-shortest'); else ff.push('-an');
ff.push(String(args.out));
const enc = spawn('ffmpeg', ff, { stdio: ['pipe', 'inherit', 'inherit'] });
const encDone = new Promise((res, rej) => { enc.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg exited ' + c)))); enc.on('error', rej); });
enc.stdin.on('error', () => { /* surfaced through the close handler */ });

const t0 = Date.now();
for (let i = 0; i < frames; i++) {
  const t = start + i / fps;
  await page.evaluate((tt) => window.__video.renderAt(tt), t);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const buf = await page.screenshot({ type: fmt, ...(fmt === 'jpeg' ? { quality: 95 } : {}) });
  if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
  if (i % Math.max(1, Math.floor(frames / 10)) === 0) console.error(`frame ${i}/${frames} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
enc.stdin.end();
await encDone;
await browser.close();
served?.server.close();
console.error(`done: ${frames} frames, ${(frames / fps).toFixed(1)} s, ${((Date.now() - t0) / 1000).toFixed(0)} s wall -> ${args.out}`);
if (problems.length) { console.error('PAGE PROBLEMS:\n' + [...new Set(problems)].join('\n')); process.exitCode = 1; }
