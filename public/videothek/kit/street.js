/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* street.js — Medium „Straße bei Nacht“ (Unknowns Medium, Figuren-Reihe) für den Seez-Baukasten.
 * Braucht seez-core.js + medium-core.js (MX). Träger und besondere Momente liegen in street-parts.js (danach laden).
 *
 * Bühne (diese Datei):
 *   Street.theme(C, over)      Farbschema aus einer Seez-Palette: Neon = C.col/C.acc (aufgehellt), Signalfarbe der Plakate aus der
 *                              gesättigteren Palettenfarbe; Nachtlicht, Natriumlampen, Papier, Druckschwarz bleiben medientypisch.
 *   Street.load(base) / prep({ziegel: img, …}) / material(name, {img, tw, f, mirror})
 *                              Fototexturen (Standard: assets/street/, CC0); fehlt ein Foto → prozedurale Textur (Ziegel, Putz, Beton,
 *                              Rollladen, Asphalt). Kacheln werden einmal gebaut (MX.memo), nie pro Bild.
 *   Street.view(c, t, o)       die Straßenansicht (Pipeline aus mv5 K.street): Fototextur-Wand → Gehweg/Bordstein/Fahrbahn → beleuchtete
 *                              Träger (o.lit) → Lichtkarte (Multiply, halbe Auflösung, Lampenkegel) → Leuchtträger (o.emis) →
 *                              Vordergrund (o.front) → nasse Spiegelung → Regen, Vignette, Korn. Wichtig: cam (Kamera-x, Weltkoordinaten),
 *                              wall ('ziegel' | 'putz' | 'beton' | 'rollladen' | … ) oder segs [{x0,x1,m,tint}], lamps, wet, rain, zoom.
 *   Street.lamp(x, o) / camPath(keys, t, mv) / drift(t, a) / rain(c, t, a)
 *   Möbel (Weltkoordinaten): pipe cable wallLamp wallLampGlow box window windowGlow curtain shopFrame glass person glow; postFG (Bildschirm)
 *   Figur (jede, aus p.hero / Seez.sprite oder Bild): cutout (freistellen; Alpha oder heller Grund), silhouette, figure (stehend/gehend,
 *                              mit Wandschatten), pasteup (Papierschnitt mit weißem Rand, Duoton, Raster, Falten) + drawPaste (Kleister nass).
 * Figur tauschen: Palette (theme), Sprite (pasteup/figure), Liedzeilen und Wortzeiten (alle Träger), Fotos (prep/material), Lampenfarben.
 * Quelle: mv5/unknown/video/scenes/00_lib.js (K.street, Licht, Boden, Regen), 01_carriers.js (Paste-up), 02_props.js (Möbel).
 * Song-Beispiel (Weltmeister, nicht im Modul): Tag gesprüht → Fahrt zum Schaufenster-TV → Hook-Plakatwand → Fassadenfahrt mit
 *   Prismenwender → Neon fällt aus → harter Schnitt Laterne → Fallblatt-Tafel → Abgang mit Abspann-Plakat.
 */
(() => {
'use strict';
const MX = window.MX; if (!MX) throw new Error('street.js braucht medium-core.js');
const { W, H } = MX, U = MX.U, { clamp, lerp, ease, eout, h2, rng, noise1, strHash } = U;
const S = window.Street = { GY: 830, CURB: 958, TEX: {}, ver: 0 };
const GY = S.GY, CB = S.CURB;
S.U = U;

// ---------- Farben ----------
const hx = s => { s = String(s).replace('#', ''); if (s.length === 3) s = [...s].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16) || 0); };
const toHex = a => '#' + a.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const hsl = h => { const [r, g, b] = hx(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let hh = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = (mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6; } return [hh, s, l]; };
const fromHsl = (h, s, l) => { const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return toHex([f(0), f(8), f(4)]); };
S.rgb = h => hx(h).join(',');
S.hsl = hsl; S.fromHsl = fromHsl;

const FONTS = { poster: 'Impact, Haettenschweiler, "Arial Narrow", sans-serif', stencil: '"DIN Condensed", "Arial Narrow", sans-serif', hand: '"Marker Felt", "Comic Sans MS", cursive',
  neon: '"Avenir Next", "Helvetica Neue", sans-serif', type: '"American Typewriter", "Courier New", monospace', sans: 'Futura, "Avenir Next", sans-serif', mono: 'Menlo, Consolas, monospace',
  chalk: 'Chalkduster, "Chalkboard SE", "Marker Felt", cursive', ui: '"Helvetica Neue", Arial, sans-serif', serif: 'Georgia, serif' };
S.FONTS = FONTS;
const DEF_C = { name: 'Unknown', col: '#9aa3c0', hi: '#eef0f7', bg: '#07080c', ink: '#101218', acc: '#e7c36a' };
S.theme = (C, over = {}) => {
  C = C || (window.Seez && Seez.CHAR && Seez.CHAR.unknown) || DEF_C;
  const a = hsl(C.col), b = hsl(C.acc || C.col), m = b[1] > a[1] + .05 ? b : a;
  const neon = q => S.rgb(fromHsl(q[0], Math.max(.75, q[1]), clamp(q[2], .62, .72)));
  return { name: C.name || '', C, col: C.col, hi: C.hi || '#eef0f7', acc: C.acc || C.col,
    amb: MX.mix('#1e2436', C.bg || '#07080c', .3),                    // Nachtgrundlicht (Multiply)
    sig: fromHsl(m[0], Math.max(.55, m[1]), .42),                     // Signalfarbe auf Papier (Plakat-Akzent, Aufkleber, Stempel)
    neon: neon(a), neon2: neon(b),                                    // Neonfarben als 'r,g,b'
    lamp: '255,184,116', cool: '220,226,240', led: '255,170,60', tv: '120,200,140',
    paper: ['#ebe6d8', '#e3dccb', '#ece7da', '#f1ede3'], ink: '#141414', spray: '#efece4',
    font: FONTS, imprint: String(C.name || '').toUpperCase(), ...over };
};
// Schrift: Street.font(th, 'poster', 84, 400) → '400 84px Impact, …'
S.font = (th, k, px, wt = 400) => `${wt} ${Math.round(px)}px ${(th && th.font && th.font[k]) || FONTS[k] || k}`;
S.size = font => parseFloat(/(\d+(\.\d+)?)px/.exec(font)[1]);
// Liedzeile oder Wortliste → Wortliste; Text → Wörter, die immer sichtbar sind
S.words = (x, s = -1e9) => !x ? [] : Array.isArray(x) ? x : x.words ? x.words : String(x).split(/\s+/).filter(Boolean).map(w => ({ w, s, e: s + 1e9 }));
S.text = x => S.words(x).map(w => w.w).join(' ');
const MC = document.createElement('canvas').getContext('2d');
// größte Schrift (px), bei der die Wörter in maxW×maxH passen
S.fit = (words, fontOf, maxW, maxH, big, small = 40, lhK = 1.08) => { words = S.words(words);
  for (let px = big; px > small; px -= 4) { MC.font = fontOf(px); const L = MX.layout(MC, words, maxW, px * lhK); let wm = 0; for (const it of L.items) wm = Math.max(wm, it.x + it.width); if (L.height <= maxH && wm <= maxW) return px; }
  return small; };

// ---------- Texturen ----------
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext('2d')]; };
S.canvas = cnv;
const MATS = S.MATS = {
  ziegel:    { file: 'ziegel.jpg',    tw: 806,  mirror: true, f: 'saturate(.62) brightness(.92) contrast(1.08)', proc: 'brick' },
  ziegel2:   { file: 'ziegel2.jpg',   tw: 960,  mirror: true, f: 'saturate(.55) brightness(.85) contrast(1.1)', proc: 'brick', seed: 7 },
  putz:      { file: 'putz.jpg',      tw: 1056, f: 'saturate(.5) brightness(.95) contrast(1.05)', proc: 'plaster' },
  beton:     { file: 'beton.jpg',     tw: 948,  f: 'saturate(.4) brightness(.9) contrast(1.15)', proc: 'concrete' },
  rollladen: { file: 'rollladen.jpg', tw: 768,  f: 'saturate(.7) brightness(.95) contrast(1.05)', proc: 'shutter' },
  asphalt:   { file: 'asphalt.jpg',   tw: 1056, mirror: true, f: 'saturate(.35) brightness(.55) contrast(1.25) hue-rotate(-8deg)', proc: 'asphalt' }
};
MATS.roll = MATS.rollladen; MATS.asph = MATS.asphalt;
S.material = (name, m) => { MATS[name] = { ...(MATS[name] || {}), ...m }; S.ver++; return S; };
S.prep = (assets = {}) => { for (const k in assets) if (assets[k]) S.TEX[k] = assets[k]; S.ver++; return S; };
// Standardfotos laden (fehlende werden still durch prozedurale Texturen ersetzt)
S.load = async (base = 'assets/street/', names = ['ziegel', 'ziegel2', 'putz', 'beton', 'rollladen', 'asphalt', 'flutlicht']) => {
  const ld = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const got = await Promise.all(names.map(n => ld(base + (MATS[n] ? MATS[n].file : n + '.jpg'))));
  names.forEach((n, i) => { if (got[i]) S.TEX[n] = got[i]; }); S.ver++; return S.TEX; };

// prozedurale Ersatztexturen (kachelbar)
const wrapDo = (w, h, x, y, r, f) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const X = x + dx, Y = y + dy; if (X > -r && X < w + r && Y > -r && Y < h + r) f(X, Y); } };
const blobs = (c, w, h, r, n, cols, rad, a) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, rr = rad[0] + r() * rad[1], col = cols[r() * cols.length | 0], al = a * (.3 + r() * .7);
  wrapDo(w, h, x, y, rr, (X, Y) => { const g = c.createRadialGradient(X, Y, 0, X, Y, rr); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(X - rr, Y - rr, rr * 2, rr * 2); }); } };
const specks = (c, w, h, r, n, cols, sz, a) => { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${cols[r() * cols.length | 0]},${a * (.3 + r() * .7)})`; c.fillRect(r() * w, r() * h, sz[0] + r() * sz[1], sz[0] + r() * sz[1]); } };
const PROC = {
  brick: seed => { const w = 800, h = 456, [cv, c] = cnv(w, h), r = rng(seed); c.fillStyle = '#4a423c'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 12; row++) for (let k = -1; k < 8; k++) { const x = k * 100 + (row % 2) * 50 + 3, y = row * 38 + 3, v = r();
      const base = v < .08 ? [52, 34, 30] : [lerp(112, 150, r()), lerp(52, 72, r()), lerp(40, 52, r())];
      c.fillStyle = `rgb(${base.map(q => q | 0)})`; wrapDo(w, h, x, y, 100, (X, Y) => c.fillRect(X, Y, 94, 32)); }
    blobs(c, w, h, r, 60, ['0,0,0', '200,190,170'], [30, 120], .18); specks(c, w, h, r, 2500, ['0,0,0', '230,220,200'], [.6, 2], .25); return cv; },
  plaster: seed => { const w = 1024, h = 1024, [cv, c] = cnv(w, h), r = rng(seed); c.fillStyle = '#958f84'; c.fillRect(0, 0, w, h);
    blobs(c, w, h, r, 260, ['70,64,56', '200,196,186', '120,104,86'], [30, 160], .22);
    for (let i = 0; i < 7; i++) { const x = r() * w, y = r() * h, pw = 60 + r() * 160, ph = 40 + r() * 90; wrapDo(w, h, x, y, 260, (X, Y) => { c.fillStyle = 'rgba(120,62,46,.55)'; c.fillRect(X, Y, pw, ph); c.strokeStyle = 'rgba(40,30,24,.5)'; c.lineWidth = 2; c.strokeRect(X, Y, pw, ph); }); }
    c.strokeStyle = 'rgba(40,36,32,.45)'; c.lineWidth = 1.4; for (let i = 0; i < 14; i++) { let x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (r() - .5) * 40; y += r() * 26; c.lineTo(x, y); } c.stroke(); }
    specks(c, w, h, r, 3000, ['0,0,0', '240,236,226'], [.6, 1.6], .2); return cv; },
  concrete: seed => { const w = 948, h = 948, [cv, c] = cnv(w, h), r = rng(seed); c.fillStyle = '#7c7e80'; c.fillRect(0, 0, w, h);
    blobs(c, w, h, r, 220, ['40,42,46', '190,190,186'], [30, 140], .2); specks(c, w, h, r, 5000, ['20,20,22'], [.8, 2.2], .35);
    c.strokeStyle = 'rgba(30,30,34,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
    for (const x of [w / 4, w * .75]) for (const y of [h / 4, h * .75]) { c.fillStyle = 'rgba(20,20,24,.6)'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); }
    return cv; },
  shutter: seed => { const w = 768, h = 768, [cv, c] = cnv(w, h), r = rng(seed); for (let y = 0; y < h; y += 24) { const g = c.createLinearGradient(0, y, 0, y + 24);
      g.addColorStop(0, '#6f8aa2'); g.addColorStop(.5, '#4d6880'); g.addColorStop(.85, '#2c3e50'); g.addColorStop(1, '#151d26'); c.fillStyle = g; c.fillRect(0, y, w, 24); }
    blobs(c, w, h, r, 90, ['120,70,40', '90,50,30'], [20, 90], .45);
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, l = 40 + r() * 200; c.fillStyle = `rgba(110,60,30,${.15 + r() * .2})`; wrapDo(w, h, x, y, l, (X, Y) => c.fillRect(X, Y, 2 + r() * 4, l)); }
    specks(c, w, h, r, 2000, ['0,0,0', '200,210,220'], [.6, 1.6], .25); return cv; },
  asphalt: seed => { const w = 1024, h = 576, [cv, c] = cnv(w, h), r = rng(seed); c.fillStyle = '#23262c'; c.fillRect(0, 0, w, h);
    blobs(c, w, h, r, 120, ['10,12,16', '70,78,92'], [30, 160], .3); specks(c, w, h, r, 9000, ['0,0,0', '120,124,132'], [.6, 1.8], .4); return cv; }
};
S.tile = name => MX.memo(`street:tile:${name}:${S.ver}`, () => {
  const m = MATS[name] || MATS.beton, im = m.img || S.TEX[name] || (m.file && S.TEX[m.file.replace('.jpg', '')]);
  if (!im) return PROC[m.proc || 'concrete'](m.seed || strHash(name));
  const iw = im.width, ih = im.height, w = Math.round(m.tw || iw), h = Math.round(w * ih / iw);
  const [cv, c] = cnv(m.mirror ? w * 2 : w, m.mirror ? h * 2 : h); c.filter = m.f || 'none';
  const put = (sx, sy, ox, oy) => { c.save(); c.translate(ox + (sx < 0 ? w : 0), oy + (sy < 0 ? h : 0)); c.scale(sx, sy); c.drawImage(im, 0, 0, w, h); c.restore(); };
  put(1, 1, 0, 0); if (m.mirror) { put(-1, 1, w, 0); put(1, -1, 0, h); put(-1, -1, w, h); }
  return cv; });
S.pat = (c, name) => MX.memo(`street:pat:${name}:${S.ver}`, () => c.createPattern(S.tile(name), 'repeat'));
// Fläche mit Material füllen; ox/oy verschieben die Kachel (Welt), sy staucht (Bodenperspektive)
S.fillMat = (c, name, x, y, w, h, ox = 0, oy = 0, sy = 1) => { const p = S.pat(c, name); p.setTransform(new DOMMatrix().translate(ox, oy).scale(1, sy)); c.fillStyle = p; c.fillRect(x, y, w, h); };

S.grime = () => MX.memo('street:grime', () => { const [cv, c] = cnv(1200, GY), r = rng(41);
  for (let i = 0; i < 70; i++) { const x = r() * 1200, w = 2 + r() * 10, y0 = r() * 300, l = 120 + r() * 500, g = c.createLinearGradient(0, y0, 0, y0 + l);
    g.addColorStop(0, 'rgba(10,10,12,0)'); g.addColorStop(.3, `rgba(10,10,12,${.08 + r() * .14})`); g.addColorStop(1, 'rgba(10,10,12,0)'); c.fillStyle = g; c.fillRect(x, y0, w, l); }
  const g = c.createLinearGradient(0, GY - 170, 0, GY); g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(1, 'rgba(8,8,10,.55)'); c.fillStyle = g; c.fillRect(0, GY - 170, 1200, 170);
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '220,220,210'},${.04 + r() * .08})`; c.beginPath(); c.arc(r() * 1200, r() * GY, .6 + r() * 2.2, 0, 7); c.fill(); }
  return cv; });
S.paperTex = () => MX.memo('street:ptex', () => { const [cv, c] = cnv(512, 512), r = rng(9); c.fillStyle = '#808080'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { const v = 100 + r() * 60 | 0; c.strokeStyle = `rgba(${v},${v},${v - 6},.35)`; c.lineWidth = .6; const x = r() * 512, y = r() * 512, a = r() * 7, l = 3 + r() * 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  for (let i = 0; i < 40; i++) { const x = r() * 512, y = r() * 512, rr = 20 + r() * 80, g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(${r() < .5 ? 60 : 170},${r() < .5 ? 60 : 160},90,.10)`); g.addColorStop(1, 'rgba(128,128,128,0)'); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  return cv; });
S.halftone = (c, col, step = 7, rad = 2.2) => MX.memo(`street:ht:${col}:${step}:${rad}`, () => { const [cv, x] = cnv(step * 2, step * 2); x.fillStyle = col;
  for (const [a, b] of [[0, 0], [1, 1]]) { x.beginPath(); x.arc(step * a + step / 2, step * b + step / 2, rad, 0, 7); x.fill(); } return c.createPattern(cv, 'repeat'); });

// ---------- Licht ----------
// Lampe: { x (Welt), y, r, col 'r,g,b', a, cone (Kegel nach unten), fl (Flackern 0..1), id, fixture (Wandleuchte zeichnen; Standard: y > 0) }
S.lamp = (x, o = {}) => ({ x, y: -40, r: 1050, col: '255,184,116', a: .9, cone: 1, id: x | 0, fl: 0, ...o });
S.flick = (t, id, amt) => amt ? 1 - amt * (noise1(t * 9, id * 13) > .82 ? .7 : .08 * noise1(t * 30, id)) : 1;
S.glow = (c, x, y, r, col, a) => { if (a <= 0 || r <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
S.lightmap = (lamps, cam, amb, t, extra) => {
  const [lc, l] = MX.off('street:lm', 960, 540); l.fillStyle = amb; l.fillRect(0, 0, 960, 540); l.globalCompositeOperation = 'lighter';
  for (const L of lamps) { const x = (L.x - cam) / 2, y = L.y / 2, r = L.r / 2; if (x < -r * 1.5 || x > 960 + r * 1.5) continue;
    const a = L.a * S.flick(t, L.id || 0, L.fl || 0); if (a <= 0) continue;
    let g = l.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${L.col},${a})`); g.addColorStop(.35, `rgba(${L.col},${a * .45})`); g.addColorStop(1, `rgba(${L.col},0)`);
    l.fillStyle = g; l.fillRect(x - r, y - r, r * 2, r * 2);
    if (L.cone) { l.save(); l.filter = 'blur(16px)'; l.translate(x, y); l.scale(.7, 1.5); g = l.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${L.col},${a * .55})`); g.addColorStop(1, `rgba(${L.col},0)`);
      l.fillStyle = g; l.beginPath(); l.moveTo(0, 0); l.lineTo(-r, r); l.lineTo(r, r); l.closePath(); l.fill(); l.restore();
      const gy = GY / 2 + 40, gr = r * .9; l.save(); l.translate(x, gy); l.scale(1, .22); g = l.createRadialGradient(0, 0, 0, 0, 0, gr); g.addColorStop(0, `rgba(${L.col},${a * .5})`); g.addColorStop(1, `rgba(${L.col},0)`);
      l.fillStyle = g; l.fillRect(-gr, -gr, gr * 2, gr * 2); l.restore(); } }
  l.globalCompositeOperation = 'lighter'; if (extra) extra(l, cam); l.globalCompositeOperation = 'source-over';
  return lc; };
// Licht auf die Lichtkarte (in extraLight): x, y, r in Bildschirm-Pixeln
S.light = (l, x, y, r, col, a) => S.glow(l, x / 2, y / 2, r / 2, col, a);

// ---------- Boden ----------
S.ground = (s, cam, t, o = {}) => { const wet = o.wet ?? 1;
  S.fillMat(s, o.pave || 'beton', 0, GY, W, CB - GY, -cam, GY, .45);
  s.fillStyle = 'rgba(14,16,22,.58)'; s.fillRect(0, GY, W, CB - GY);
  s.strokeStyle = 'rgba(10,10,14,.55)'; s.lineWidth = 2; s.beginPath();
  for (const y of [GY + 22, GY + 56, GY + 104]) { s.moveTo(0, y); s.lineTo(W, y); }
  const sp = 220; for (let k = Math.floor((cam - 600) / sp); k < (cam + W + 600) / sp; k++) { const x = k * sp - cam, vx = W / 2; s.moveTo(x, GY); s.lineTo(x + (x - vx) * .32, CB); }
  s.stroke();
  let g = s.createLinearGradient(0, CB, 0, CB + 26); g.addColorStop(0, '#8a8c90'); g.addColorStop(.25, '#5d6066'); g.addColorStop(1, '#2a2c31');
  s.fillStyle = g; s.fillRect(0, CB, W, 26); s.globalAlpha = .6; S.fillMat(s, o.pave || 'beton', 0, CB, W, 26, -cam * 1.1, 0, .3); s.globalAlpha = 1;
  s.fillStyle = 'rgba(0,0,0,.25)'; s.fillRect(0, CB, W, 26);
  S.fillMat(s, o.road || 'asphalt', 0, CB + 26, W, H - CB - 26, -cam * 1.15, CB, .5);
  g = s.createLinearGradient(0, CB + 26, 0, H); g.addColorStop(0, 'rgba(5,6,10,.55)'); g.addColorStop(1, 'rgba(5,6,10,.15)'); s.fillStyle = g; s.fillRect(0, CB + 26, W, H - CB - 26);
  s.fillStyle = `rgba(120,140,170,${.10 * wet})`; s.fillRect(0, CB + 26, W, 10);
  if (wet > .05) { const r = rng(5); for (let i = 0; i < 40; i++) { const px = i * 640 + r() * 400 - cam * 1.12, py = CB + 50 + r() * 60, pw = 160 + r() * 260; if (px < -pw || px > W + pw) continue;
    s.save(); s.translate(px, py); s.scale(1, .16); s.fillStyle = `rgba(8,10,16,${.55 * wet})`; s.beginPath(); s.arc(0, 0, pw / 2, 0, 7); s.fill(); s.restore(); } } };

// ---------- Straßenansicht ----------
/* o = { cam, wall | segs:[{x0,x1,m,y0?,tint?,clean?,plinth?}], lamps, amb, th, sky(s,t), back(s,t) (Welt, unbeleuchtet hinten),
         lit(s,t) (Welt, beleuchtet), emis(s,t) (Welt, leuchtend), front(s,t)/frontEmis(s,t) (Vordergrund-Ebene), fg(c,t) (Bildschirm, ganz vorn),
         extraLight(l, cam) (Lichtkarte, halbe Auflösung), refl .75, wet 1, rain .15, vignette .55, grain .03, zoom {z,x,y}, noGround, fixtures true } */
S.view = (c, t, o = {}) => {
  const cam = Math.round(o.cam || 0), th = o.th || S.theme(), wet = o.wet ?? 1;
  const segs = o.segs || [{ x0: cam - 400, x1: cam + W + 400, m: o.wall || 'ziegel' }];
  const lamps = (o.lamps || []).map(L => ({ col: th.lamp, ...L }));
  const [sc, s] = MX.off('street:st');
  s.fillStyle = '#0b0e16'; s.fillRect(0, 0, W, H);
  if (o.sky) o.sky(s, t);
  s.save(); s.translate(-cam, 0);
  for (const g of segs) { if (g.x1 < cam - 50 || g.x0 > cam + W + 50) continue; const y0 = g.y0 || 0, x0 = Math.max(g.x0, cam - 60), x1 = Math.min(g.x1, cam + W + 60);
    S.fillMat(s, g.m, x0, y0, x1 - x0, GY - y0, g.ox || 0, g.oy || 0);
    if (g.tint) { s.fillStyle = g.tint; s.fillRect(x0, y0, x1 - x0, GY - y0); }
    if (!g.clean) { const gr = S.grime(); for (let x = Math.floor(x0 / 1200) * 1200; x < x1; x += 1200) s.drawImage(gr, 0, y0, 1200, GY - y0, x, y0, 1200, GY - y0); }
    if (g.x0 > cam - 50) { s.fillStyle = 'rgba(0,0,0,.35)'; s.fillRect(g.x0 - 3, y0, 6, GY - y0); }
    if (g.plinth !== false) { s.fillStyle = 'rgba(16,17,20,.55)'; s.fillRect(x0, GY - 46, x1 - x0, 46); s.fillStyle = 'rgba(200,200,200,.08)'; s.fillRect(x0, GY - 46, x1 - x0, 2); } }
  if (o.fixtures !== false) for (const L of lamps) if (L.fixture ?? L.y > 0) S.wallLamp(s, L.x, L.y);
  if (o.back) o.back(s, t);
  s.restore();
  if (!o.noGround) S.ground(s, cam, t, { ...o, wet });
  if (o.lit) { s.save(); s.translate(-cam, 0); o.lit(s, t); s.restore(); }
  const lm = S.lightmap(lamps, cam, o.amb || th.amb, t, o.extraLight);
  s.save(); s.globalCompositeOperation = 'multiply'; s.drawImage(lm, 0, 0, W, H); s.restore();
  s.save(); s.globalCompositeOperation = 'screen'; s.globalAlpha = .18; s.drawImage(lm, 0, 0, W, H); s.restore();
  s.save(); s.translate(-cam, 0);
  if (o.fixtures !== false) for (const L of lamps) if (L.fixture ?? L.y > 0) S.wallLampGlow(s, L.x, L.y, t, S.flick(t, L.id || 0, L.fl || 0), L.col);
  if (o.emis) o.emis(s, t);
  s.restore();
  if (o.front) { const [fc, f] = MX.off('street:fr'), [mc, m] = MX.off('street:frm'); f.save(); f.translate(-cam, 0); o.front(f, t); f.restore(); m.drawImage(fc, 0, 0);
    f.globalCompositeOperation = 'multiply'; f.drawImage(lm, 0, 0, W, H); f.globalCompositeOperation = 'destination-in'; f.drawImage(mc, 0, 0);
    f.globalCompositeOperation = 'source-over'; if (o.frontEmis) { f.save(); f.translate(-cam, 0); o.frontEmis(f, t); f.restore(); } s.drawImage(fc, 0, 0); }
  if (!o.noGround && wet > 0) { const RH = H - GY, [rc, r] = MX.off('street:rf', W, RH);
    r.save(); r.filter = 'blur(2.5px)'; r.scale(1, -1); r.drawImage(sc, 0, GY - RH, W, RH, 0, -RH, W, RH); r.restore();
    s.save(); s.globalCompositeOperation = 'screen'; const refl = (o.refl ?? .75) * wet;
    for (let k = 0; k < RH; k += 6) { const dx = Math.sin(k * .21 + t * 2.3) * (1 + k * .05) + Math.sin(k * .07 - t * 1.1) * 3; s.globalAlpha = refl * (1 - k / RH * .75) * (k + GY > CB && k + GY < CB + 26 ? .3 : 1); s.drawImage(rc, 0, k, W, 6, dx, GY + k, W, 6); }
    s.restore(); }
  const rain = o.rain ?? .15; if (rain > 0) S.rain(s, t, rain);
  if (o.zoom && o.zoom.z > 1.001) { const z = o.zoom.z, fx = o.zoom.x ?? W / 2, fy = o.zoom.y ?? H / 2, sw = W / z, sh = H / z; c.drawImage(sc, clamp(fx - sw / 2, 0, W - sw), clamp(fy - sh / 2, 0, H - sh), sw, sh, 0, 0, W, H); }
  else c.drawImage(sc, 0, 0);
  if (o.fg) { c.save(); o.fg(c, t); c.restore(); }
  if ((o.vignette ?? .55) > 0) MX.vignette(c, o.vignette ?? .55, '2,3,8');
  if ((o.grain ?? .03) > 0) MX.grain(c, t, o.grain ?? .03);
};

// ---------- Kamera ----------
// keys [[t, x], …] → x(t): weiche Fahrt in den letzten mv Sekunden vor jeder Station
S.camPath = (keys, t, mv = .55) => { if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [ta, xa] = keys[i - 1], [tb, xb] = keys[i]; if (t < tb) { const d = Math.min(mv, tb - ta); return lerp(xa, xb, ease((t - (tb - d)) / d)); } }
  return keys[keys.length - 1][1]; };
S.drift = (t, a = 14) => Math.sin(t * .37) * a + Math.sin(t * .13 + 1) * a * .6;

// ---------- Regen (Bildschirm) ----------
S.rain = (c, t, a = .16, n = 170) => { c.save(); c.strokeStyle = `rgba(190,205,230,${a})`; c.lineWidth = 1.2; c.beginPath();
  for (let i = 0; i < n; i++) { const x0 = h2(i, 3) * (W + 200) - 100, sp = 1300 + h2(i, 4) * 700, y = ((h2(i, 5) * H + t * sp) % (H + 120)) - 60, l = 16 + h2(i, 6) * 22, x = x0 - y * .12;
    c.moveTo(x, y); c.lineTo(x - l * .12, y + l); }
  c.stroke(); c.restore(); };

// ---------- Straßenmöbel (Weltkoordinaten) ----------
S.pipe = (s, x, y0 = -10, y1 = GY, w = 22) => { const g = s.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, '#2c2f33'); g.addColorStop(.35, '#7d8187'); g.addColorStop(.55, '#5b5f65'); g.addColorStop(1, '#1d1f22'); s.fillStyle = g; s.fillRect(x - w / 2, y0, w, y1 - y0 - 10);
  s.fillStyle = 'rgba(0,0,0,.35)'; s.fillRect(x + w / 2, y0, 6, y1 - y0 - 10);
  for (let y = y0 + 120; y < y1 - 60; y += 210) { s.fillStyle = '#3b3e43'; s.fillRect(x - w / 2 - 4, y, w + 8, 9); s.fillStyle = 'rgba(255,255,255,.15)'; s.fillRect(x - w / 2 - 4, y, w + 8, 2); }
  s.fillStyle = '#2a2c30'; s.beginPath(); s.moveTo(x - w / 2, y1 - 40); s.lineTo(x + w / 2, y1 - 40); s.lineTo(x + w / 2 + 14, y1 - 6); s.lineTo(x - w / 2 + 8, y1 - 6); s.closePath(); s.fill(); };
S.cable = (s, x0, x1, y, sag = 30, col = '#0d0e10', lw = 3) => { s.strokeStyle = col; s.lineWidth = lw; s.beginPath(); s.moveTo(x0, y); s.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); s.stroke(); };
S.wallLamp = (s, x, y) => { s.fillStyle = '#16181b'; s.fillRect(x - 4, y - 46, 8, 46); s.fillRect(x - 4, y - 46, 40, 7); s.fillRect(x - 30, y - 10, 60, 14); };
S.wallLampGlow = (s, x, y, t, a = 1, col = '255,190,120') => { s.save(); s.globalCompositeOperation = 'lighter'; S.glow(s, x, y + 8, 90, col, .35 * a); S.glow(s, x, y + 8, 26, '255,236,205', .9 * a);
  s.fillStyle = `rgba(255,240,215,${a})`; s.beginPath(); s.ellipse(x, y + 6, 24, 5, 0, 0, 7); s.fill(); s.restore(); };
// Laternenmast im Vordergrund (Bildschirm-x), Kopf oben aus dem Bild
S.postFG = (c, sx, w = 34) => { const g = c.createLinearGradient(sx - w / 2, 0, sx + w / 2, 0); g.addColorStop(0, '#050608'); g.addColorStop(.3, '#2a2d33'); g.addColorStop(.42, '#4b5058'); g.addColorStop(1, '#040506');
  c.fillStyle = g; c.fillRect(sx - w / 2, 0, w, H); c.fillStyle = '#08090b'; c.fillRect(sx - w / 2 - 8, H - 230, w + 16, 230); c.fillStyle = 'rgba(255,190,120,.14)'; c.fillRect(sx - w / 2 + 3, 0, 3, H - 230); };
// Strom-/Verteilerkasten
S.box = (s, x, y, w = 150, h = 210, col = '#5f6a63', warn = true) => { s.fillStyle = col; s.fillRect(x, y, w, h); s.fillStyle = 'rgba(255,255,255,.12)'; s.fillRect(x, y, w, 4); s.fillStyle = 'rgba(0,0,0,.35)'; s.fillRect(x + w - 6, y, 6, h);
  s.strokeStyle = 'rgba(0,0,0,.45)'; s.lineWidth = 2; s.strokeRect(x + 8, y + 12, w / 2 - 12, h - 24); s.strokeRect(x + w / 2 + 4, y + 12, w / 2 - 12, h - 24);
  for (let i = 0; i < 5; i++) { s.fillStyle = 'rgba(0,0,0,.4)'; s.fillRect(x + 18, y + 26 + i * 9, w / 2 - 32, 3); }
  if (warn) { s.fillStyle = '#d8c447'; s.beginPath(); s.moveTo(x + w * .75, y + 30); s.lineTo(x + w * .75 + 16, y + 58); s.lineTo(x + w * .75 - 16, y + 58); s.closePath(); s.fill(); MX.text(s, '!', x + w * .75, y + 55, '800 20px Futura, sans-serif', '#111', 'center'); }
  s.fillStyle = 'rgba(0,0,0,.4)'; s.fillRect(x - 6, y + h, w + 12, Math.max(0, GY - y - h)); };
S.glass = (s, x, y, w, h, a = .14) => { s.save(); s.globalCompositeOperation = 'screen'; const g = s.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, `rgba(160,180,220,${a})`); g.addColorStop(.35, 'rgba(160,180,220,0)'); g.addColorStop(.55, `rgba(160,180,220,${a * .7})`); g.addColorStop(.6, 'rgba(160,180,220,0)'); s.fillStyle = g; s.fillRect(x, y, w, h);
  s.restore(); s.strokeStyle = 'rgba(255,255,255,.08)'; s.lineWidth = 1; s.strokeRect(x + .5, y + .5, w - 1, h - 1); };
S.window = (s, x, y, w, h) => { s.fillStyle = '#0e1015'; s.fillRect(x - 10, y - 10, w + 20, h + 20); s.fillStyle = '#20232a'; s.fillRect(x - 4, y - 4, w + 8, h + 8);
  s.fillStyle = '#0a0c11'; s.fillRect(x, y, w, h); S.glass(s, x, y, w, h, .22); s.fillStyle = '#1b1d22'; s.fillRect(x + w / 2 - 4, y, 8, h); s.fillRect(x, y + h * .38 - 4, w, 8);
  s.fillStyle = '#9aa0a6'; s.fillRect(x - 22, y + h + 10, w + 44, 16); s.fillStyle = 'rgba(0,0,0,.45)'; s.fillRect(x - 22, y + h + 26, w + 44, 10); };
S.windowGlow = (s, x, y, w, h, a = .8, col = '255,196,130') => { s.save(); s.globalCompositeOperation = 'lighter'; const g = s.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, `rgba(${col},${.35 * a})`); g.addColorStop(1, `rgba(${col},${.6 * a})`); s.fillStyle = g; s.fillRect(x, y, w, h); s.restore();
  s.fillStyle = '#1b1d22'; s.fillRect(x + w / 2 - 4, y, 8, h); s.fillRect(x, y + h * .38 - 4, w, 8); };
S.curtain = (s, x, y, w, h, t, open = .45) => { const cw = w * (1 - open) / 2; for (const side of [0, 1]) { const x0 = side ? x + w - cw : x;
  for (let i = 0; i < cw; i += 6) { const v = .5 + .5 * Math.sin(i * .35 + t * .4 + side); s.fillStyle = `rgba(${230 - v * 50 | 0},${215 - v * 50 | 0},${190 - v * 50 | 0},.82)`; s.fillRect(x0 + i, y, 6, h); } } };
S.shopFrame = (s, x, y, w, h) => { s.fillStyle = '#0b0c0f'; s.fillRect(x - 16, y - 16, w + 32, h + 32); s.fillStyle = '#3a3d44'; s.fillRect(x - 8, y - 8, w + 16, h + 16); s.fillStyle = '#07080b'; s.fillRect(x, y, w, h); };
// Silhouette eines Menschen (Kopf/Schultern), ohne Gesicht
S.person = (s, x, y, sc = 1, col = '#06070a', v = 0) => { s.save(); s.translate(x, y); s.scale(sc, sc); s.fillStyle = col; s.beginPath(); s.ellipse(0, -62, 15 + v * 3, 19, 0, 0, 7); s.fill();
  s.beginPath(); s.moveTo(-40, 0); s.quadraticCurveTo(-38, -36, -12, -40); s.lineTo(12, -40); s.quadraticCurveTo(38, -36, 40, 0); s.closePath(); s.fill(); s.fillRect(-7, -48, 14, 10); s.restore(); };

// ---------- Figur (beliebig: Seez.sprite, Bild oder Canvas) ----------
const FIG = new WeakMap();
const figMemo = (spr, key, fn) => { const src = (spr && spr.src) || spr; let m = FIG.get(src); if (!m) FIG.set(src, m = {}); return m[key] || (m[key] = fn()); };
S.figMemo = figMemo;
const trim = cv => { const c = cv.getContext('2d', { willReadFrequently: true }), w = cv.width, h = cv.height, d = c.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return cv; const [o, oc] = cnv(x1 - x0 + 1, y1 - y0 + 1); oc.drawImage(cv, -x0, -y0); return o; };
// freistellen: Bild n (frame) eines Sprites, optional Ausschnitt rect als Bruchteile [x, y, w, h]; ohne Alpha → Flutfüllung vom hellen Rand (MX.cut)
S.cutout = (spr, o = {}) => figMemo(spr, 'cut' + [o.frame || 0, o.rect || ''], () => {
  const src = spr.src || spr, fw = spr.fw || src.width, fh = spr.fh || src.height, fr = o.frame || 0, nf = spr.frames || 1;
  const fx = (fr % nf) * fw, fy = Math.floor(fr / nf) * fh, R = o.rect || [0, 0, 1, 1], rect = [fx + R[0] * fw, fy + R[1] * fh, R[2] * fw, R[3] * fh].map(Math.round);
  const cv = MX.crop(src, rect), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let opaque = true;
  for (let i = 3; i < d.length; i += 4 * 97) if (d[i] < 250) { opaque = false; break; }
  return opaque ? MX.cut(cv, null, { thr: o.thr || 34 }) : trim(cv); });
S.silhouette = (spr, col = '#020203', o = {}) => figMemo(spr, 'sil' + col + [o.frame || 0, o.rect || ''], () => MX.tint(S.cutout(spr, o), col));
// Figur stehend/gehend auf dem Gehweg: x, y = Fußpunkt (Welt), h = Höhe; o: { sil: Farbe (Silhouette), shadow: Wandschatten 0..1, walk (Wippen), flip, alpha }
S.figure = (s, spr, x, y, h, t, o = {}) => { const cv = o.sil ? S.silhouette(spr, o.sil, o) : S.cutout(spr, o), w = h * cv.width / cv.height, bob = o.walk ? Math.abs(Math.sin(t * 4.2)) * 6 : 0;
  if (o.shadow) { const sh = figMemo(spr, 'shb' + [o.frame || 0, o.rect || ''], () => { const si = S.silhouette(spr, '#000000', o), p = 30, [b, bc] = cnv(si.width + p * 2, si.height + p * 2); bc.filter = 'blur(9px)'; bc.drawImage(si, p, p); return b; });
    const k = 1.18, sw = w * k * sh.width / cv.width, shh = h * k * sh.height / cv.height; s.save(); s.globalAlpha = .55 * o.shadow; s.globalCompositeOperation = 'multiply';
    s.drawImage(sh, x - sw / 2 + (o.shadowDx ?? h * .16), y - shh + h * .04 - (o.shadowDy ?? h * .1), sw, shh); s.restore(); }
  s.save(); s.globalAlpha *= o.alpha ?? 1; s.translate(x, y - bob); if (o.flip) s.scale(-1, 1); s.drawImage(cv, -w / 2, -h, w, h); s.restore(); };
// Paste-up: Papierschnitt mit weißem Rand. o: { h (Höhe), rect, frame, margin, duo: [dunkel, hell] | false (Farbdruck), contrast, gamma, folds }
S.pasteup = (spr, o = {}) => figMemo(spr, 'pu' + JSON.stringify([o.h, o.rect, o.frame, o.margin, o.duo, o.contrast, o.gamma, o.folds]), () => {
  const fc0 = S.cutout(spr, o), hh = Math.round(o.h || 560), sc = hh / fc0.height, fw = Math.round(fc0.width * sc), m = o.margin || 14;
  const [fc, f] = cnv(fw, hh); f.drawImage(fc0, 0, 0, fw, hh);
  const duo = o.duo === false ? null : o.duo || ['#12151c', '#e9e3d4'];
  const art = duo ? MX.duo(fc, duo[0], duo[1], { contrast: o.contrast || 1.9, gamma: o.gamma || .8 }) : fc;
  const [cv, c] = cnv(fw + m * 2 + 4, hh + m * 2 + 4), sil = MX.tint(fc, '#f1ece0');
  for (let a = 0; a < 24; a++) c.drawImage(sil, m + 2 + Math.cos(a / 24 * 6.283) * m, m + 2 + Math.sin(a / 24 * 6.283) * m);
  c.drawImage(sil, m + 2, m + 2);
  c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .5; c.drawImage(S.paperTex(), 0, 0, cv.width, cv.height); c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over'; c.drawImage(art, m + 2, m + 2);
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = S.halftone(c, 'rgba(10,12,18,.28)', 5, 1.3); c.fillRect(m + 2, m + 2, fw, hh);
  const r = rng(strHash('pu' + fw + 'x' + hh));                                        // Falten, Blasen
  for (let i = 0; i < (o.folds ?? 4); i++) { const vert = r() < .5, p = (vert ? cv.width : cv.height) * (.2 + r() * .6), sk = (r() - .5) * 30;
    for (const [d, col] of [[0, 'rgba(0,0,0,.22)'], [2.5, 'rgba(255,255,255,.18)']]) { c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath();
      if (vert) { c.moveTo(p + d, 0); c.bezierCurveTo(p + d + sk, cv.height * .3, p + d - sk, cv.height * .7, p + d + sk * .3, cv.height); } else { c.moveTo(0, p + d); c.bezierCurveTo(cv.width * .3, p + d + sk, cv.width * .7, p + d - sk, cv.width, p + d + sk * .3); } c.stroke(); } }
  c.globalCompositeOperation = 'source-over'; return cv; });
// Paste-up an die Wand: x, y = Mitte unten (Welt); o: { t0 (Anklatschen), rot, scale }; Kleister ist 2,4 s lang nass
S.drawPaste = (s, cv, x, y, t, o = {}) => { const t0 = o.t0 ?? -1e9; if (t < t0) return; const u = clamp((t - t0) / .18), sc = (o.scale || 1) * (1 + .06 * (1 - eout(u)));
  s.save(); s.translate(x, y); s.rotate(o.rot || 0); s.scale(sc, sc); s.globalAlpha = Math.min(1, u * 4); s.shadowColor = 'rgba(0,0,0,.5)'; s.shadowBlur = 8; s.shadowOffsetY = 3;
  s.drawImage(cv, -cv.width / 2, -cv.height); s.shadowColor = 'transparent'; const wet = 1 - clamp((t - t0) / 2.4);
  if (wet > 0) { s.globalAlpha = .25 * wet; s.globalCompositeOperation = 'multiply'; s.drawImage(cv._dk || (cv._dk = MX.tint(cv, '#3a3020')), -cv.width / 2, -cv.height); }
  s.restore(); };
})();
