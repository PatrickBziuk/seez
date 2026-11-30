/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* street-parts.js — Träger und besondere Momente für street.js (nach street.js laden).
 *
 * Träger (Weltkoordinaten, in o.lit bzw. o.emis einer Street.view; Liedzeilen als { words:[{w,s,e}] } oder Wortliste):
 *   paper / tornPath / creases / poster(s, {k,x,y,w,h,col,t0,draw,age,rot}, t)   Plakat: gerissene Kanten, klatscht an, Kleister nass, Falten
 *   remnants(key, w, h, th)    alte Plakatreste (prozedural, Farben teils aus der Palette)
 *   print   gesetzte Wörter (Druck, pop)       spray   Schablone/Sprühschrift mit Nebel und Läufern     chalk   Kreide (tippt)
 *   neon    Neon-Schriftzug, Buchstaben springen je Wort an; fail:{at, step, keep} lässt sie ausfallen (Glühen in Viertelauflösung)
 *   sticker Aufkleber/Störer   stamp   Stempel   arrow   Pfeil   lightbox   Leuchtkasten (Inhalt als Funktion, on 0..1)
 *   flap / flapRows   Fallblatt-Tafel (Zeichen rattern bis zum Wort)   prism   Prismenwender (Lamellen klappen Text A → Text B)
 * Besondere Momente (ganze Ansicht, (c, t, o), o.th = Street.theme(C), o.line = Liedzeile, o.hero = Sprite):
 *   shopTV       Schaufenster-Fernseher mit Bauchbinde (Fahrt + Zoom), Bild als Parameter (Standard: Flutlicht-Foto)  ← mv5 10_intro
 *   posterSlap   Plakatwand: Plakate klatschen je Wortgruppe an, Schablonen-Ruf darüber, Paste-up der Figur, Aufkleber  ← 20_hook1/60_hook3
 *   prismFlip    Prismenwender zwischen zwei Wandleuchten: Text A → Liedzeile                                         ← 30_verse1
 *   neonFail     Neon-Zeile springt an und fällt Buchstabe für Buchstabe aus, Rest als Sprühschrift darunter          ← 50_verse2a
 *   lanternCut   harter Schnitt: Dunkel, eine Laterne flackert an, Schatten der Figur, ein kleines Wort               ← 56_verse2c
 *   flapBoard    Fallblatt-Abflugtafel mit Status-Spalte                                                               ← 70_verse3
 *   outro        Figur geht als Schatten aus dem Bild, Paste-up Kopf, Abspann als Plakat am Verteilerkasten, Abblende   ← 80_outro
 * Quelle: mv5/unknown/video/scenes/01_carriers.js (Papier, Spray, Neon, Stempel, Fallblatt, Leuchtkasten) und die Szenendateien oben.
 */
(() => {
'use strict';
const S = window.Street, MX = window.MX; if (!S) throw new Error('street-parts.js braucht street.js');
const { W, H } = MX, U = MX.U, { clamp, lerp, ease, eout, eob, h2, rng, noise1, strHash: hs } = U, GY = S.GY;
const memo = (k, f) => MX.memo('street:' + k, f), F = S.font, MC = document.createElement('canvas').getContext('2d');

// ---------- Papier ----------
S.tornPath = (key, w, h, rough = 1.4, bites = 2) => memo(`tp:${key}:${w}x${h}:${rough}:${bites}`, () => {
  const r = rng(hs(key)), p = new Path2D(), pts = [];
  const edge = (x0, y0, x1, y1, nx, ny) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / 7)), bite = r() < bites / 4 ? [r() * .8 + .1, 6 + r() * 22, r() * .08 + .03] : null;
    for (let i = 0; i < n; i++) { const u = i / n; let d = (r() - .5) * rough * 2; if (bite) { const q = Math.abs(u - bite[0]) / bite[2]; if (q < 1) d -= bite[1] * (1 - q * q); } pts.push([x0 + (x1 - x0) * u + nx * d, y0 + (y1 - y0) * u + ny * d]); } };
  edge(0, 0, w, 0, 0, -1); edge(w, 0, w, h, 1, 0); edge(w, h, 0, h, 0, 1); edge(0, h, 0, 0, -1, 0);
  pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; });
S.paper = (key, w, h, col = '#ece6d6', o = {}) => memo(`pp:${key}:${w}x${h}:${col}`, () => {
  const [cv, c] = S.canvas(w + 2, h + 2); c.translate(1, 1); c.save(); c.clip(S.tornPath(key, w, h, o.rough ?? 1.4, o.bites ?? 2));
  c.fillStyle = col; c.fillRect(-2, -2, w + 4, h + 4);
  c.globalCompositeOperation = 'overlay'; c.globalAlpha = .55; for (let y = 0; y < h; y += 512) for (let x = 0; x < w; x += 512) c.drawImage(S.paperTex(), x, y);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75); g.addColorStop(0, 'rgba(60,50,30,0)'); g.addColorStop(1, 'rgba(60,50,30,.22)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.restore(); return cv; });
S.creases = (key, w, h, n = 5, o = {}) => memo(`cr:${key}:${w}x${h}`, () => {
  const [cv, c] = S.canvas(w, h), r = rng(hs(key) + 11); c.clip(S.tornPath(key, w, h, o.rough ?? 1.4, o.bites ?? 2));
  for (let i = 0; i < n; i++) { const vert = r() < .5, p = (vert ? w : h) * (.15 + r() * .7), sk = (r() - .5) * 40;
    for (const [d, col] of [[0, 'rgba(0,0,0,.20)'], [2.5, 'rgba(255,255,255,.16)']]) { c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath();
      if (vert) { c.moveTo(p + d, 0); c.bezierCurveTo(p + d + sk, h * .3, p + d - sk, h * .7, p + d + sk * .3, h); } else { c.moveTo(0, p + d); c.bezierCurveTo(w * .3, p + d + sk, w * .7, p + d - sk, w, p + d + sk * .3); } c.stroke(); } }
  for (let i = 0; i < 4; i++) { const x = r() * w, y = r() * h, rr = 14 + r() * 40, g = c.createRadialGradient(x - rr * .3, y - rr * .3, 0, x, y, rr); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(.7, 'rgba(0,0,0,.06)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  c.strokeStyle = 'rgba(255,250,230,.12)'; c.lineWidth = 6; c.stroke(S.tornPath(key, w, h, o.rough ?? 1.4, o.bites ?? 2));
  return cv; });
/* Plakat: o = { k (Schlüssel), x, y, w, h, rot, col, t0 (klatscht an), slap (Dauer), draw(c,w,h,t), age 0..1, peel(c,w,h,t), rough, bites } */
S.poster = (s, o, t) => {
  const t0 = o.t0 ?? -1e9; if (t < t0) return; const u = clamp((t - t0) / (o.slap || .16)), sc = 1 + .07 * (1 - eout(u)), { w, h } = o;
  s.save(); s.translate(o.x + w / 2, o.y + h / 2); s.rotate((o.rot || 0) + (1 - eout(u)) * .03); s.scale(sc, sc); s.translate(-w / 2, -h / 2); s.globalAlpha = Math.min(1, u * 4);
  if (o.peel) o.peel(s, w, h, t);
  s.shadowColor = 'rgba(0,0,0,.5)'; s.shadowBlur = 9; s.shadowOffsetY = 3; s.drawImage(S.paper(o.k, w, h, o.col, o), -1, -1); s.shadowColor = 'transparent';
  s.save(); s.clip(S.tornPath(o.k, w, h, o.rough ?? 1.4, o.bites ?? 2)); if (o.draw) o.draw(s, w, h, t);
  if (o.age) { s.fillStyle = `rgba(150,120,60,${o.age * .25})`; s.globalCompositeOperation = 'multiply'; s.fillRect(0, 0, w, h); s.globalCompositeOperation = 'source-over'; }
  const wet = 1 - clamp((t - t0) / 2.4); if (wet > 0) { s.fillStyle = `rgba(40,34,20,${.28 * wet})`; s.globalCompositeOperation = 'multiply'; s.fillRect(0, 0, w, h); s.globalCompositeOperation = 'source-over'; }
  s.restore(); s.drawImage(S.creases(o.k, w, h, 5, o), 0, 0); s.restore(); };
// alte Plakatreste ohne lesbare Schrift; th färbt einige Fetzen mit Signal- und Figurenfarbe
S.remnants = (key, w, h, th) => memo(`rem:${key}:${w}x${h}:${th ? th.sig + th.col : ''}`, () => {
  const [cv, c] = S.canvas(w, h), r = rng(hs(key)), cols = ['#d9d2bf', '#cfc6ad', '#b9b39f', '#7d8a96', '#a8574a', '#2f3b55', '#e5e0d2', '#8fa3a0', '#5c6b5a'];
  if (th) cols.push(MX.mix(th.sig, '#d9d2bf', .35), MX.mix(th.col, '#7d8a96', .5));
  for (let i = 0; i < 46; i++) { const pw = 120 + r() * 340, ph = 160 + r() * 420, x = r() * (w + 100) - 100, y = r() * (h + 80) - 80, k = key + i;
    c.save(); c.translate(x, y); c.rotate((r() - .5) * .05); c.globalAlpha = .55 + r() * .4;
    c.save(); c.clip(S.tornPath(k, pw | 0, ph | 0, 3, 4)); c.fillStyle = cols[r() * cols.length | 0]; c.fillRect(0, 0, pw, ph);
    if (r() < .5) { c.fillStyle = S.halftone(c, 'rgba(20,20,30,.45)', 6 + (r() * 4 | 0), 1.4 + r() * 1.4); c.fillRect(0, ph * r() * .5, pw, ph * .5); }
    if (r() < .5) { c.fillStyle = cols[r() * cols.length | 0]; c.fillRect(0, ph * r(), pw, 20 + r() * 50); }
    c.globalCompositeOperation = 'overlay'; c.drawImage(S.paperTex(), 0, 0); c.restore();
    c.strokeStyle = 'rgba(240,235,220,.5)'; c.lineWidth = 2; c.stroke(S.tornPath(k, pw | 0, ph | 0, 3, 4)); c.restore(); }
  c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 16; i++) { const pw = 60 + r() * 220, ph = 40 + r() * 200; c.save(); c.translate(r() * w, r() * h); c.fill(S.tornPath(key + 'x' + i, pw | 0, ph | 0, 6, 4)); c.restore(); }
  c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,20,10,.3)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  return cv; });

// ---------- Text auf Trägern ----------
S.print = (s, words, x, y, t, o = {}) => MX.flow(s, S.words(words), x, y, t, { mode: 'pop', lead: .05, ...o });
S.chalk = (s, words, x, y, t, o = {}) => { s.save(); s.globalAlpha *= .92; s.shadowColor = 'rgba(255,255,255,.35)'; s.shadowBlur = 3;
  const L = MX.flow(s, S.words(words), x, y, t, { font: F(o.th, 'chalk', 72), col: '#f3f0ea', mode: 'type', lead: .05, ...o }); s.restore(); return L; };
// Sprühschablone: Wort erscheint bei .s mit Nebel, danach Läufer
S.spray = (s, words, x, y, t, o = {}) => { words = S.words(words);
  const font = o.font || F(o.th, 'stencil', 80, 700), size = S.size(font), lh = o.lh || size * 1.05, col = o.col || '#f2efe6';
  s.save(); s.font = font; s.textBaseline = 'alphabetic'; s.textAlign = 'left'; const L = MX.layout(s, words, o.maxW || 1400, lh), lw = []; for (const it of L.items) lw[it.line] = it.x + it.width;
  for (const it of L.items) { const ts = it.s - .04; if (t < ts) continue; const k = clamp((t - ts) / .09), ox = o.align === 'center' ? -lw[it.line] / 2 : 0, px = x + ox + it.x, py = y + it.y;
    s.globalAlpha = k * (o.alpha ?? 1); s.fillStyle = col; s.shadowColor = col; s.shadowBlur = o.mist ?? 9; s.fillText(it.w, px, py); s.shadowBlur = 0; s.fillText(it.w, px, py);
    const r = rng(hs(it.w) + (it.s * 100 | 0)); s.strokeStyle = col; s.lineWidth = Math.max(1.5, size * .03);
    for (let d = 0; d < (o.drips ?? 2); d++) { const dx = px + r() * it.width, len = (10 + r() * size * .7) * eout((t - ts) / 1.6); s.globalAlpha = k * .8; s.beginPath(); s.moveTo(dx, py - 4); s.lineTo(dx, py + len); s.stroke(); s.beginPath(); s.arc(dx, py + len, s.lineWidth * .9, 0, 7); s.fill(); } }
  s.restore(); return L; };
// Neon: src = Text (Buchstaben ab o.t0 nacheinander) oder Wörter (Buchstaben ab Wortbeginn). o: { font, col 'r,g,b', per, tube, align, maxW, lh,
//   fail: { at, step .07, keep 2, seed } (Ausfall in zufälliger Reihenfolge), dead: { index: Zeit }, fl (Flackern), glow }. s = null → nur Zustand.
S.neon = (s, src, x, y, t, o = {}) => {
  const cx = s || MC, font = o.font || F(o.th, 'neon', 100, 500), col = o.col || '255,80,150', per = o.per ?? .045, tube = o.tube || Math.max(3, S.size(font) * .06), str = typeof src === 'string';
  cx.save(); cx.font = font; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
  const words = str ? src.split(/\s+/).filter(Boolean).map(w => ({ w, s: o.t0 ?? 0 })) : S.words(src);
  const L = MX.layout(cx, words, o.maxW || 1e9, o.lh || S.size(font) * 1.15), lw = []; for (const it of L.items) lw[it.line] = it.x + it.width;
  const ch = []; for (const it of L.items) { const ox = o.align === 'center' ? -lw[it.line] / 2 : 0;
    for (let i = 0; i < it.w.length; i++) ch.push({ c: it.w[i], x: x + ox + it.x + cx.measureText(it.w.slice(0, i)).width, y: y + it.y, on0: str ? (o.t0 ?? 0) + ch.length * per : it.s - .05 + i * per }); }
  const n = ch.length, dead = { ...(o.dead || {}) };
  if (o.fail) { const f = o.fail, ord = ch.map((_, k) => k).sort((a, b) => h2(a, f.seed || 3) - h2(b, f.seed || 3)); ord.slice(0, Math.max(0, n - (f.keep ?? 2))).forEach((k, r) => dead[k] = f.at + r * (f.step ?? .07)); }
  let lit = 0; const on = ch.map((q, k) => { let v = t >= q.on0 && !(t < q.on0 + .35 && h2(k, Math.floor(t * 24)) < .45); const dt = dead[k];
    if (dt != null && t >= dt) v = t < dt + .25 && h2(k + 9, Math.floor(t * 28)) < .5; if (v) lit++; return v; });
  if (!s) { cx.restore(); return { lit: n ? lit / n : 0, n, h: L.height }; }
  s.lineJoin = 'round'; s.lineCap = 'round'; s.strokeStyle = 'rgba(150,150,160,.35)'; s.lineWidth = tube;          // Glasröhren (aus)
  for (const q of ch) s.strokeText(q.c, q.x, q.y);
  const fl = k => o.fl ? 1 - o.fl * (noise1(t * 7, k) > .9 ? .6 : 0) : 1;
  if (lit) { const m = s.getTransform(), G = 4, cw = Math.ceil(s.canvas.width / G), chh = Math.ceil(s.canvas.height / G);   // Glühen in Viertelauflösung
    const [gc, g] = MX.off('street:ng', cw, chh), [bc, b] = MX.off('street:ngb', cw, chh); g.setTransform(m.a / G, m.b / G, m.c / G, m.d / G, m.e / G, m.f / G);
    g.font = font; g.lineJoin = 'round'; g.lineWidth = tube * 1.4; ch.forEach((q, k) => { if (on[k]) { g.strokeStyle = `rgba(${col},${fl(k)})`; g.strokeText(q.c, q.x, q.y); } });
    b.filter = 'blur(9px)'; b.globalAlpha = .7; b.drawImage(gc, 0, 0); b.filter = 'blur(2.5px)'; b.globalAlpha = .45; b.drawImage(gc, 0, 0);
    s.save(); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'lighter'; s.globalAlpha = o.glow ?? .85; s.drawImage(bc, 0, 0, cw * G, chh * G); s.restore();
    s.globalCompositeOperation = 'lighter'; ch.forEach((q, k) => { if (!on[k]) return; const a = fl(k);
      s.strokeStyle = `rgba(${col},${.8 * a})`; s.lineWidth = tube + 1; s.strokeText(q.c, q.x, q.y);
      s.strokeStyle = `rgba(255,248,252,${.95 * a})`; s.lineWidth = Math.max(1.5, tube * .45); s.strokeText(q.c, q.x, q.y); }); s.globalCompositeOperation = 'source-over'; }
  cx.restore(); return { lit: n ? lit / n : 0, n, h: L.height }; };

// ---------- Aufkleber, Stempel, Pfeil ----------
S.sticker = (s, text, x, y, w, h, t, o = {}) => { const t0 = o.t0 ?? -1e9; if (t < t0) return; const u = eout((t - t0) / .12);
  s.save(); s.translate(x, y); s.rotate(o.rot || 0); s.scale(1.25 - .25 * u, 1.25 - .25 * u); s.globalAlpha = Math.min(1, u * 3);
  s.shadowColor = 'rgba(0,0,0,.45)'; s.shadowBlur = 6; s.shadowOffsetY = 2; MX.box(s, -w / 2, -h / 2, w, h, o.r ?? 6, o.bg || '#c8231e'); s.shadowColor = 'transparent';
  s.strokeStyle = 'rgba(255,255,255,.85)'; s.lineWidth = 3; MX.rr(s, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 4); s.stroke();
  const px = Math.min(h * .52, S.fit(text, p => F(o.th, 'sans', p, 800), w - 36, h * .8, h * .52, 20, 1)); MX.text(s, text, 0, 2, F(o.th, 'sans', px, 800), o.fg || '#fff', 'center', 'middle');
  s.globalCompositeOperation = 'overlay'; s.globalAlpha = .35; s.drawImage(S.paperTex(), -w / 2, -h / 2, w, h); s.restore(); };
S.stampImg = (text, size, col, font) => memo(`st:${text}:${size}:${col}`, () => {
  const fnt = `700 ${size}px ${font || S.FONTS.type}`; MC.font = fnt; const tw = MC.measureText(text).width, w = tw + size * .9, h = size * 1.5;
  const [o, x] = S.canvas(Math.ceil(w), Math.ceil(h)); x.strokeStyle = col; x.lineWidth = size * .07; MX.rr(x, size * .1, size * .1, w - size * .2, h - size * .2, size * .12); x.stroke();
  x.lineWidth = size * .025; MX.rr(x, size * .2, size * .2, w - size * .4, h - size * .4, size * .08); x.stroke(); MX.text(x, text, w / 2, h / 2 + size * .05, fnt, col, 'center', 'middle');
  const r = rng(hs(text)); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < w * h / 70; i++) { x.globalAlpha = .3 + r() * .7; x.beginPath(); x.arc(r() * w, r() * h, .5 + r() * 2.2, 0, 7); x.fill(); }
  return o; });
S.stamp = (s, text, x, y, t, o = {}) => { const t0 = o.t0 ?? -1e9; if (t < t0) return; const im = S.stampImg(text, o.size || 60, o.col || '#b3261e', o.font), u = clamp((t - t0) / .09);
  s.save(); s.translate(x, y); s.rotate(o.rot ?? -.12); const sc = 1.6 - .6 * u; s.scale(sc, sc); s.globalAlpha = u * (o.alpha ?? .88); s.globalCompositeOperation = o.op || 'multiply'; s.drawImage(im, -im.width / 2, -im.height / 2); s.restore(); };
S.arrow = (s, x, y, len, dir, col = '#141414', th = 34) => { s.save(); s.translate(x, y); s.scale(dir, 1); s.fillStyle = col; s.beginPath();
  s.moveTo(-len / 2, -th / 2); s.lineTo(len / 2 - th * 1.3, -th / 2); s.lineTo(len / 2 - th * 1.3, -th * 1.3); s.lineTo(len / 2, 0); s.lineTo(len / 2 - th * 1.3, th * 1.3); s.lineTo(len / 2 - th * 1.3, th / 2); s.lineTo(-len / 2, th / 2); s.closePath(); s.fill(); s.restore(); };

// ---------- Leuchtkasten ----------
S.lightbox = (s, x, y, w, h, t, draw, o = {}) => { s.fillStyle = '#121418'; s.fillRect(x - 10, y - 10, w + 20, h + 20); const on = o.on ?? 1;
  s.save(); s.beginPath(); s.rect(x, y, w, h); s.clip(); s.fillStyle = o.bg || '#f4f1e8'; s.fillRect(x, y, w, h); s.translate(x, y); if (draw) draw(s, w, h, t); s.restore();
  if (on < 1) { s.fillStyle = `rgba(5,6,10,${(1 - on) * .85})`; s.fillRect(x, y, w, h); }
  s.save(); s.globalCompositeOperation = 'lighter'; s.globalAlpha = .1 * on; const g = s.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#fff'); g.addColorStop(.5, 'rgba(255,255,255,0)'); s.fillStyle = g; s.fillRect(x, y, w, h); s.restore();
  s.strokeStyle = 'rgba(255,255,255,.06)'; s.strokeRect(x - 9.5, y - 9.5, w + 19, h + 19); };

// ---------- Fallblatt ----------
const FL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789-:.,?';
// rows: [{ text, t0, n (Zellen), prev }]; x, y links oben; o: { cw, ch, col, font }
S.flap = (s, x, y, rows, t, o = {}) => { const ch = o.ch || 60, cw = o.cw || Math.round(ch * .54), gap = 3, font = o.font || F(o.th, 'stencil', ch * .74, 500);
  rows.forEach((R, ri) => { const yy = y + ri * (ch + 10), txt = (R.text || '').padEnd(R.n, ' ');
    for (let i = 0; i < R.n; i++) { const xx = x + i * (cw + gap); s.fillStyle = '#121316'; s.fillRect(xx, yy, cw, ch); s.fillStyle = '#1b1c20'; s.fillRect(xx, yy, cw, ch / 2);
      const prev = R.prev ? R.prev.padEnd(R.n, ' ')[i] : ' ', settle = R.t0 + i * .02 + h2(i, ri) * .15 + .12; let c0;
      if (t < R.t0) c0 = prev; else if (t >= settle) c0 = txt[i]; else c0 = FL[(h2(i * 7 + ri, Math.floor(t * 30)) * FL.length) | 0];
      if (c0 !== ' ') MX.text(s, c0, xx + cw / 2, yy + ch / 2 + 2, font, o.col || '#f0e8c8', 'center', 'middle');
      s.fillStyle = t >= R.t0 && t < settle ? 'rgba(0,0,0,.55)' : 'rgba(0,0,0,.8)'; s.fillRect(xx, yy + ch / 2 - 1, cw, 2); } }); };
// Wörter → Fallblatt-Zeilen (höchstens n Zeichen); jede Zeile klappt kurz vor ihrem ersten Wort
S.flapRows = (words, n, lead = .15) => { const out = []; let cur = null;
  for (const w of S.words(words)) { if (cur && (cur.text + ' ' + w.w).length <= n) cur.text += ' ' + w.w; else out.push(cur = { text: w.w.slice(0, n), t0: w.s - lead, n }); }
  return out; };

// ---------- Prismenwender ----------
// Fläche (Text A oder Liedzeile) als Canvas; A ist statisch (memo), B wird pro Bild neu gesetzt
const face = (key, w, h, words, t, o) => { const [cv, c] = key ? S.canvas(w, h) : MX.off('street:prB', w, h);
  c.fillStyle = o.bg; c.fillRect(0, 0, w, h); const pad = o.pad ?? 40, ws = S.words(words), fam = o.fam || 'poster';
  const px = S.fit(ws, p => F(o.th, fam, p), w - pad * 2, h - pad * 1.2, o.big || 150, o.small || 44, 1.02);
  c.font = F(o.th, fam, px); const L = MX.layout(c, ws, w - pad * 2, px * 1.02);
  S.print(c, ws, pad, (h - L.height) / 2 + px * .82, t, { font: F(o.th, fam, px), col: o.col, maxW: w - pad * 2, lh: px * 1.02 });
  if (o.bar) { c.fillStyle = o.bar; c.fillRect(0, h - 12, w, 12); } return cv; };
/* o = { a: Text A (statisch), b: Liedzeile (Seite B), tf (Umklappen; Standard: erstes Wort von b − .12), n (Lamellen), th,
         bgA, colA, bgB, colB, bar (Akzentstreifen auf B), fam ('poster'), big, small } */
S.prism = (s, x, y, w, h, t, o = {}) => { const n = o.n || 18, sw = w / n, wb = S.words(o.b), tf = o.tf ?? ((wb[0] ? wb[0].s : 0) - .12), th = o.th;
  s.fillStyle = '#121418'; s.fillRect(x - 22, y - 22, w + 44, h + 44);
  const fa = memo(`prA:${S.text(o.a)}:${w}x${h}:${o.bgA}:${o.colA}:${th ? th.font.poster : ''}`, () => face(1, w, h, o.a, 0, { th, bg: o.bgA || '#efeadf', col: o.colA || '#141414', fam: o.fam, big: o.big, small: o.small }));
  const fb = t >= tf ? face(0, w, h, wb, t, { th, bg: o.bgB || '#141417', col: o.colB || '#ffffff', bar: o.bar, fam: o.fam, big: o.big, small: o.small }) : null;
  for (let i = 0; i < n; i++) { const u = clamp((t - tf - i * .022) / .22), ang = u * Math.PI, sx = Math.abs(Math.cos(ang)), src = ang < Math.PI / 2 || !fb ? fa : fb, dw = Math.max(.6, sw * sx);
    s.drawImage(src, i * sw, 0, sw, h, x + i * sw + (sw - dw) / 2, y, dw, h);
    if (sx < .999) { s.fillStyle = `rgba(0,0,0,${.55 * (1 - sx)})`; s.fillRect(x + i * sw + (sw - dw) / 2, y, dw, h); }
    s.fillStyle = `rgba(0,0,0,${.15 + .5 * (1 - sx)})`; s.fillRect(x + (i + 1) * sw - 2, y, 2, h); }
  s.fillStyle = 'rgba(255,255,255,.07)'; s.fillRect(x, y, w, 10); };

// =====================================================================================================
// Besondere Momente
// =====================================================================================================
const lineOf = o => o.line || MX.line('niemand weiß, wer hier gerade spricht', .4, 3.6);
const thOf = o => o.th || S.theme();

// ---------- Schaufenster-Fernseher mit Bauchbinde ----------
/* o = { line (Bauchbinde), th, shop ('SEEZ ELEKTRO'), closed ('Geschlossen'), live ('LIVE'), pic (Bild/Canvas oder fn(c,w,h,t)),
         t0 (Fahrtbeginn), zoomAt, zoom 1.6, zoomOut, offAt (Bild fällt ins Rauschen), A (Seez.audio: Schläge flackern), segs } */
const tvNoise = () => memo('tvnoise', () => [0, 1, 2, 3].map(k => { const [cv, c] = S.canvas(260, 195), id = c.createImageData(260, 195), r = rng(300 + k);
  for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } c.putImageData(id, 0, 0); return cv; }));
S.tvPicture = (w = 560, h = 420) => memo(`tvpic:${w}x${h}:${S.ver}`, () => { const [cv, c] = S.canvas(w, h), hz = h * .64, im = S.TEX.flutlicht;
  if (im) MX.cover(c, im, 0, -h * .1, w, hz + h * .1, .45, .2);
  else { const g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#0b0f14'); g.addColorStop(1, '#2c3238'); c.fillStyle = g; c.fillRect(0, 0, w, hz);   // Flutlichtmast prozedural
    c.strokeStyle = '#05070a'; c.lineWidth = 6; c.beginPath(); c.moveTo(w * .5, hz); c.lineTo(w * .56, h * .14); c.stroke(); c.fillStyle = '#e8eef0'; c.fillRect(w * .48, h * .08, w * .16, h * .07);
    const k = c.createRadialGradient(w * .56, h * .12, 0, w * .56, h * .12, w * .5); k.addColorStop(0, 'rgba(255,255,255,.5)'); k.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(0, 0, w, hz); }
  const g = c.createLinearGradient(0, hz - 20, 0, h); g.addColorStop(0, '#1d4a22'); g.addColorStop(1, '#3d8a3a'); c.fillStyle = g; c.fillRect(0, hz, w, h - hz);
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; c.beginPath(); const a = -w / 2 + i * w / 4.3, b = a + w / 4.3; c.moveTo(w / 2 + a * .25, hz); c.lineTo(w / 2 + b * .25, hz); c.lineTo(w / 2 + b * 1.6, h); c.lineTo(w / 2 + a * 1.6, h); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, hz - 6, w, 10); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#9fdca0'; c.fillRect(0, 0, w, hz); return cv; });
S.shopTV = (c, t, o = {}) => {
  const th = thOf(o), line = lineOf(o), SH = { x: 2560, y: 170, w: 1000, h: 590 }, TV = { x: 2780, y: 250, w: 560, h: 420 }, A = MX.audioOr(o.A);
  const t0 = o.t0 ?? line.s - 2.2, zAt = o.zoomAt ?? line.s - .3, zOut = o.zoomOut ?? line.e + 1.2, cx = SH.x + SH.w / 2 - W / 2;
  const cam = S.camPath([[t0, cx - 1100], [zAt - .1, cx]], t, Math.max(.3, zAt - .1 - t0)) + S.drift(t, 6);
  const z = 1 + ((o.zoom ?? 1.6) - 1) * ease((t - zAt) / 1.4) * (1 - ease((t - zOut) / 1.6)), on = o.offAt == null ? 1 : 1 - clamp((t - o.offAt) / .35);
  const hit = o.A ? o.A.pulse(t, .25) : 0, pic = o.pic;
  const screen = (s, t) => { const { x, y, w, h } = TV; s.save(); MX.rr(s, x - 6, y - 6, w + 12, h + 12, 34); s.clip();
    if (typeof pic === 'function') { s.save(); s.translate(x, y); pic(s, w, h, t); s.restore(); } else if (pic) MX.cover(s, pic, x, y, w, h); else s.drawImage(S.tvPicture(w, h), x, y, w, h);
    s.globalCompositeOperation = 'lighter'; s.globalAlpha = .12 + hit * .2 + (1 - on) * .9; s.drawImage(tvNoise()[Math.floor(t * 24) % 4], x, y, w, h); s.globalAlpha = 1; s.globalCompositeOperation = 'source-over';
    s.fillStyle = 'rgba(0,0,0,.22)'; for (let yy = y; yy < y + h; yy += 3) s.fillRect(x, yy, w, 1);
    if (t >= line.s - .1 && on > .5) { const ws = S.words(line), px = S.fit(ws, p => F(th, 'sans', p, 800), w - 60, 100, 46, 30, 1.1); s.font = F(th, 'sans', px, 800);
      const L = MX.layout(s, ws, w - 60, px * 1.1), bh = L.height + 40, by = y + h - bh - 18;
      s.fillStyle = 'rgba(12,16,30,.88)'; s.fillRect(x, by, w, bh); s.fillStyle = th.sig; s.fillRect(x, by, 10, bh);
      s.fillStyle = '#e7e2d4'; s.fillRect(x + w - 100, by - 24, 100, 24); MX.text(s, o.live || 'LIVE', x + w - 50, by - 5, F(th, 'stencil', 19, 700), th.sig, 'center');
      S.print(s, ws, x + 28, by + 20 + px * .9, t, { font: F(th, 'sans', px, 800), col: '#f5f1e6', maxW: w - 60, lh: px * 1.1 }); }
    const g = s.createRadialGradient(x + w / 2, y + h / 2, h * .3, x + w / 2, y + h / 2, w * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.65)'); s.fillStyle = g; s.fillRect(x, y, w, h); s.restore(); };
  S.view(c, t, { th, cam, rain: o.rain ?? .16, zoom: { z, x: TV.x + TV.w / 2 - cam, y: TV.y + TV.h / 2 + 20 },
    segs: o.segs || [{ x0: -900, x1: 1500, m: 'ziegel' }, { x0: 1500, x1: 2300, m: 'putz' }, { x0: 2300, x1: 3700, m: 'beton', tint: 'rgba(40,40,46,.25)' }, { x0: 3700, x1: 5200, m: 'ziegel' }],
    lamps: o.lamps || [S.lamp(1000, { y: 120, r: 820, id: 2, fl: .15 }), S.lamp(1900, { y: 120, r: 760, id: 3 }), S.lamp(4300, { y: 120, r: 820, id: 4, fl: .4 })],
    extraLight: (l, cam) => { const sx = TV.x + TV.w / 2 - cam, sy = TV.y + TV.h / 2; S.light(l, sx, sy, 600, th.tv, .55 * on + hit * .3); S.light(l, sx, GY + 80, 520, th.tv, .3 * on); },
    back: s => { S.pipe(s, 1480); S.pipe(s, 3720); S.cable(s, -900, 5200, 34, 22); S.window(s, 220, 200, 300, 380); S.window(s, 900, 200, 300, 380); S.window(s, 4100, 200, 300, 380);
      S.fillMat(s, 'rollladen', 1600, 230, 600, GY - 230); s.fillStyle = '#1a1c20'; s.fillRect(1584, 210, 632, 22);
      s.fillStyle = '#1b1e24'; s.fillRect(SH.x - 40, 64, SH.w + 80, 74); MX.text(s, o.shop || 'SEEZ ELEKTRO', SH.x + SH.w / 2, 118, F(th, 'stencil', 46, 600), '#5c6068', 'center');
      S.shopFrame(s, SH.x, SH.y, SH.w, SH.h);
      for (let i = 0; i < 3; i++) { s.fillStyle = '#111317'; s.fillRect(SH.x + 30, SH.y + 140 + i * 150, 150, 8); s.fillRect(SH.x + SH.w - 180, SH.y + 140 + i * 150, 150, 8); }
      const { x, y, w, h } = TV; MX.box(s, x - 46, y - 40, w + 92, h + 120, 26, '#25211c'); MX.box(s, x - 34, y - 28, w + 68, h + 56, 30, '#0d0e0f');
      for (let i = 0; i < 6; i++) MX.box(s, x + w - 120 + i * 18, y + h + 44, 10, 28, 3, '#3a342c');
      MX.box(s, x + 10, y + h + 46, 46, 22, 4, '#3a342c'); MX.box(s, x + 70, y + h + 46, 46, 22, 4, '#3a342c');
      if (o.closed !== null) { MX.box(s, SH.x + 30, SH.y + SH.h - 110, 170, 60, 4, '#d9d3c4'); MX.text(s, o.closed || 'Geschlossen', SH.x + 115, SH.y + SH.h - 72, F(th, 'neon', 26, 600), '#2a2a2a', 'center'); }
      s.fillStyle = '#23262c'; s.fillRect(SH.x - 16, SH.y + SH.h + 16, SH.w + 32, GY - SH.y - SH.h - 16); },
    emis: (s, t) => { screen(s, t); S.glass(s, SH.x, SH.y, SH.w, SH.h, .16); s.save(); s.globalCompositeOperation = 'lighter'; S.glow(s, TV.x + TV.w / 2, TV.y + TV.h / 2, 520, th.tv, .14 * on); s.restore(); },
    fg: (c, t) => { const px = 3000 - cam * 1.35; if (px > -60 && px < W + 60 && z < 1.05) S.postFG(c, px); } }); };

// ---------- Plakate klatschen an ----------
/* o = { line, th, hero (Sprite → Paste-up), chant (Schablonen-Ruf über den Plakaten, Text), groups ([2,3,2] Wörter je Plakat; Standard: 3 Gruppen),
         sticker (Text; klebt bei seinem letzten Wort … oder {text, at}), pasteAt, wall ('putz'), cam (fest) | pan (Kamerafahrt px), duo (Paste-up-Farben) } */
S.posterSlap = (c, t, o = {}) => {
  const th = thOf(o), line = lineOf(o), ws = S.words(line), n = ws.length;
  const G = Math.max(1, Math.min(o.posters || 3, n)), groups = o.groups || Array.from({ length: G }, (_, i) => Math.floor(n * (i + 1) / G) - Math.floor(n * i / G));
  const SL = [{ x: 150, y: 230, w: 560, h: 560, rot: -.02 }, { x: 790, y: 250, w: 600, h: 520, rot: .015 }, { x: 1830, y: 240, w: 560, h: 540, rot: -.01 }, { x: 2470, y: 200, w: 600, h: 600, rot: .012 }];
  let k = 0; const P = groups.map((g, i) => { const gw = ws.slice(k, k += g), sl = SL[i % 4], st = i % 4;
    return { k: `ps${i}`, ...sl, col: th.paper[i % th.paper.length], t0: (gw[0] ? gw[0].s : 0) - .05,
      draw: (s, w, h, t) => { const col = st === 2 ? th.sig : th.ink, pad = 44, top = st === 1 ? h * .42 : st === 3 ? h - 200 : 70, avail = (st === 3 ? 150 : h - top - 90) - (st === 0 ? 70 : 0);
        if (st === 1) { s.fillStyle = S.halftone(s, 'rgba(20,24,40,.35)', 8, 2.6); s.fillRect(0, 0, w, h * .36); }
        if (st === 3) { s.strokeStyle = 'rgba(20,20,20,.5)'; s.lineWidth = 2; s.strokeRect(40, 40, w - 80, h - 270); }
        const px = S.fit(gw, p => F(th, 'poster', p), w - pad * 2, avail, 110, 48, 1.12);
        S.print(s, gw, pad, top + px * .9, t, { font: F(th, 'poster', px), col, maxW: w - pad * 2, lh: px * 1.12 });
        if (st === 0 && gw[0] && t >= gw[0].s) { MC.font = F(th, 'poster', px); const L = MX.layout(MC, gw, w - pad * 2, px * 1.12); S.arrow(s, w / 2, top + L.height + 30, w - 140, 1, th.sig, 26); }
        MX.text(s, th.imprint + (th.song ? ' · ' + th.song : ''), 30, h - 26, F(th, 'stencil', 15, 600), 'rgba(20,20,20,.55)'); s.fillStyle = th.sig; s.fillRect(w - 64, h - 40, 34, 14); } }; });
  const last = P[P.length - 1], pu = o.hero ? S.pasteup(o.hero, { h: 540, duo: o.duo }) : null, puX = P.length > 2 ? 1610 : last.x + last.w + 260;
  const pasteAt = o.pasteAt ?? (ws[Math.floor(n * .55)] || ws[0] || { s: 0 }).s - .1;
  const chant = o.chant ? S.words(o.chant) : null, cs = o.chantAt ?? line.s;
  const sk = o.sticker ? (typeof o.sticker === 'string' ? { text: o.sticker, at: (ws[n - 1] || { s: 0 }).s } : o.sticker) : null;
  const span = Math.max(...P.map(p => p.x + p.w), pu ? puX + pu.width / 2 : 0) + 120 - W, pan = o.pan ?? Math.max(0, span);
  const cam = o.cam ?? (S.camPath([[line.s, -40], [P[Math.min(1, P.length - 1)].t0 + .3, pan * .5], [last.t0 + .5, pan]], t, .7) + S.drift(t, 10));
  S.view(c, t, { th, cam, wall: o.wall || 'putz', rain: o.rain ?? .15,
    lamps: o.lamps || [S.lamp(500, { r: 1100, id: 5, a: .95 }), S.lamp(1700, { r: 1000, id: 6, fl: .12, a: .85 }), S.lamp(2900, { r: 1100, id: 7, a: .95 })],
    back: s => { const rem = S.remnants('hw', 1400, 700, th); for (let x = -200; x < 3600; x += 1360) s.drawImage(rem, x, 70); S.pipe(s, 1430); S.cable(s, -400, 3800, 30, 26); S.box(s, 3330, 560); },
    lit: (s, t) => {
      if (chant) P.forEach((p, i) => S.spray(s, chant.map((w, j) => ({ w: w.w, s: cs + j * .42, e: cs + j * .42 + .4 })), p.x + 10, 170, t, { th, col: i % 2 ? th.sig : th.spray, maxW: 900, drips: 1, mist: 10, font: F(th, 'stencil', 76, 700) }));
      for (const p of P) S.poster(s, p, t);
      if (sk && P[1]) S.sticker(s, sk.text, P[1].x + P[1].w * .55, P[1].y + P[1].h * .78, Math.min(440, 120 + sk.text.length * 26), 100, t, { t0: sk.at, rot: -.2, bg: th.sig, th });
      if (pu) S.drawPaste(s, pu, puX, 790, t, { t0: pasteAt, rot: .01 }); } }); };

// ---------- Prismenwender ----------
/* o = { a (Text A), b | line (Seite B), th, tf, wall ('putz'), n, bar (Akzent auf B; Standard th.sig), lamps } */
S.prismFlip = (c, t, o = {}) => { const th = thOf(o), b = o.b || lineOf(o), PR = { x: 510, y: 200, w: 900, h: 560 };
  S.view(c, t, { th, cam: o.cam ?? S.drift(t, 8), wall: o.wall || 'putz', rain: o.rain ?? .15,
    lamps: o.lamps || [S.lamp(PR.x + 140, { y: 110, r: 820, id: 31 }), S.lamp(PR.x + PR.w - 140, { y: 110, r: 820, id: 32, fl: .1 }), S.lamp(-200, { r: 900, id: 33, a: .6 })],
    back: s => { S.pipe(s, 240); S.pipe(s, 1700); S.cable(s, -300, 2300, 26, 24); },
    lit: (s, t) => S.prism(s, PR.x, PR.y, PR.w, PR.h, t, { th, a: o.a || 'Text A', b, tf: o.tf, n: o.n, bar: o.bar ?? th.sig, colB: o.colB, bgB: o.bgB }) }); };

// ---------- Neon fällt aus ----------
/* o = { line, th, neon (Wörter fürs Neon; Standard: alle bis auf die letzten rest), rest (Wörter als Sprühschrift darunter, Standard ⅓),
         top (kleine Neonzeile darüber, Text), failAt (Standard: erstes Sprühwort), keep 2, col / col2 ('r,g,b'), wall ('beton'), big } */
S.neonFail = (c, t, o = {}) => { const th = thOf(o), line = lineOf(o), ws = S.words(line), rest = o.rest ?? (ws.length > 2 ? Math.max(1, Math.round(ws.length / 3)) : 0);
  const nw = o.neon ? S.words(o.neon) : ws.slice(0, ws.length - rest), sw = o.neon ? [] : ws.slice(ws.length - rest), col = o.col || th.neon, col2 = o.col2 || th.neon2;
  const failAt = o.failAt ?? (sw[0] ? sw[0].s - .05 : line.e - .4), X0 = 960, Y0 = o.top ? 470 : 420;
  const px = S.fit(nw, p => F(th, 'neon', p, 600), 1500, 300, o.big || 150, 72, 1.1), font = F(th, 'neon', px, 600), nopt = { font, col, align: 'center', maxW: 1500, lh: px * 1.1, fail: { at: failAt, keep: o.keep ?? 2 }, th };
  const top = o.top ? S.words(o.top, nw[0] ? nw[0].s - .5 : 0) : null;
  S.view(c, t, { th, cam: o.cam ?? S.drift(t, 8), segs: [{ x0: -600, x1: 140, m: 'ziegel2', tint: 'rgba(20,24,40,.25)' }, { x0: 140, x1: 2600, m: o.wall || 'beton', tint: 'rgba(20,24,36,.3)' }],
    lamps: o.lamps || [S.lamp(960, { r: 1000, col: th.cool, id: 52, a: .75 }), S.lamp(-300, { r: 900, id: 53, a: .6 })],
    extraLight: (l, cam) => { const st = S.neon(null, nw, X0, Y0, t, nopt); S.light(l, X0 - cam, Y0 - px * .3 + st.h / 2, 1000, col, .6 * st.lit); if (top) S.light(l, X0 - cam, 300, 600, col2, .3); if (sw.length) S.light(l, X0 - cam, Math.min(GY - 90, Y0 + st.h), 1100, th.lamp, .2); },
    back: s => { s.fillStyle = '#121418'; s.fillRect(X0 - 620, Y0 - px - (o.top ? 150 : 40), 1240, 12); for (const bx of [X0 - 520, X0 + 520]) s.fillRect(bx, Y0 - px - (o.top ? 170 : 60), 6, 30); S.pipe(s, 140); },
    lit: (s, t) => { if (sw.length) { MC.font = font; const st = S.neon(null, nw, X0, Y0, -1, nopt);
      S.spray(s, sw, X0, Math.min(GY - 70, Y0 + st.h + 10), t, { th, col: th.spray, maxW: 1200, align: 'center', font: F(th, 'stencil', 86, 700) }); } },
    emis: (s, t) => { if (top) S.neon(s, top, X0, 300, t, { th, font: F(th, 'neon', 68, 500).replace(/^/, 'italic '), col: col2, align: 'center', per: .04, t0: top[0].s });
      S.neon(s, nw, X0, Y0, t, nopt); } }); };

// ---------- harter Schnitt: Laterne, Schatten, kleines Wort ----------
/* o = { line (das kleine Wort), hero, th, on (Laterne geht an; Standard line.s − .45), before(c,t) (Bild vor dem Schnitt; Standard schwarz),
         size 46, profile (rect der Figur), wall ('ziegel'), x (Laterne) } */
S.lanternCut = (c, t, o = {}) => { const th = thOf(o), line = lineOf(o), on = o.on ?? line.s - .45, LX = o.x ?? 960;
  if (t < on) { if (o.before) o.before(c, t); else { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); } return; }
  const sput = t < on + .3 ? (h2(7, Math.floor(t * 20)) < .55 ? .15 : 1) : 1;
  S.view(c, t, { th, cam: 0, segs: [{ x0: -100, x1: 2100, m: o.wall || 'ziegel', tint: 'rgba(0,0,0,.35)' }], amb: '#07080c', refl: .6, rain: o.rain ?? .1, vignette: .7,
    lamps: [S.lamp(LX, { y: -80, r: 1150, col: '255,196,140', a: .95 * sput, id: 80 })],
    lit: s => { if (o.hero) S.figure(s, o.hero, LX + 10, GY + 60, o.figH || 520, t, { sil: '#020203', shadow: 1, alpha: .92, rect: o.profile }); },
    fg: (c, t) => S.print(c, line, o.tx ?? LX + 330, o.ty ?? 760, t, { font: F(th, 'ui', o.size || 46, 500), col: '#f4f4f0', maxW: 560 }) }); };

// ---------- Fallblatt-Tafel ----------
/* o = { line | lines ([…], je Zeile neue Reihen), th, title ('Abflug'), statusTitle ('Status'), status ('—'), statusAt, cols 22, rows 4, ch 72, wall ('beton') } */
S.flapBoard = (c, t, o = {}) => { const th = thOf(o), lines = o.lines || [lineOf(o)], cols = o.cols || 24, nr = o.rows || 4, ch = o.ch || 72, cw = Math.round(ch * .54);
  const rows = lines.flatMap(l => S.flapRows(l, cols)).slice(0, nr); while (rows.length < nr) rows.push({ text: '', t0: 1e9, n: cols });
  const lastW = S.words(lines[lines.length - 1]).slice(-1)[0], stAt = o.statusAt ?? (lastW ? lastW.e + .2 : 0);
  const bw = cols * (cw + 3) + 40 + cw * 2 + 60, bh = nr * (ch + 10) + 110, BX = Math.round(960 - bw / 2), BY = 180;
  S.view(c, t, { th, cam: o.cam ?? S.drift(t, 6), wall: o.wall || 'beton', rain: o.rain ?? .16, amb: o.amb || MX.mix(th.amb, '#343d55', .5),
    lamps: o.lamps || [S.lamp(BX + 160, { r: 1150, id: 101 }), S.lamp(BX + bw - 160, { r: 1150, col: th.cool, id: 102, fl: .15 })],
    extraLight: (l, cam) => S.light(l, 960 - cam, BY + bh / 2, 1300, '200,210,230', .25),
    back: s => { s.fillStyle = '#1a1c21'; for (const px of [BX + 120, BX + bw - 140]) s.fillRect(px, BY + bh, 20, GY - BY - bh); S.cable(s, -400, 2400, 40, 20); },
    emis: (s, t) => { s.fillStyle = '#0d0e11'; s.fillRect(BX, BY, bw, bh); s.fillStyle = '#16181c'; s.fillRect(BX + 8, BY + 8, bw - 16, bh - 16);
      MX.text(s, o.title || 'Abflug', BX + 30, BY + 52, F(th, 'stencil', 30, 600), '#c9c4b2'); MX.text(s, o.statusTitle || 'Status', BX + bw - 30, BY + 52, F(th, 'stencil', 30, 600), '#c9c4b2', 'right');
      s.fillStyle = 'rgba(255,255,255,.08)'; s.fillRect(BX + 20, BY + 70, bw - 40, 2);
      s.save(); s.globalAlpha = .96; S.flap(s, BX + 30, BY + 88, rows, t, { ch, cw, th });
      S.flap(s, BX + bw - 30 - cw * 2 - 4, BY + 88 + (rows.findLastIndex(r => r.text) >= 0 ? rows.findLastIndex(r => r.text) : 0) * (ch + 10), [{ text: o.status ?? '—', t0: stAt, n: 2 }], t, { ch, cw, th, col: `rgb(${th.led})` }); s.restore();
      s.save(); s.globalCompositeOperation = 'lighter'; const g = s.createLinearGradient(0, BY, 0, BY + bh); g.addColorStop(0, 'rgba(255,255,255,.06)'); g.addColorStop(.4, 'rgba(255,255,255,0)'); s.fillStyle = g; s.fillRect(BX, BY, bw, bh); s.restore(); } }); };

// ---------- Abgang + Abspann ----------
/* o = { hero, th, t0 (Beginn), walk (px/s, Standard 210), credits ([Zeilen]; erste = Titel), creditsAt, head (rect fürs Kopf-Paste-up; Standard oberes Drittel),
         fadeAt, fade 1.2, zoomAt, wall } */
S.outro = (c, t, o = {}) => { const th = thOf(o), T0 = o.t0 ?? 0, lt = t - T0, BOX = { x: 1170, y: 330, w: 680, h: 470 }, CR = { x: 1190, y: 350, w: 640, h: 330, t0: o.creditsAt ?? T0 + 2.5 };
  const credits = o.credits || [`${th.name}${th.song ? ' · ' + th.song : ''}`, 'Musik und Figurenbilder KI-gestützt', 'Apps und Marken im Bild sind erfunden', 'Fotos: gemeinfrei (Wikimedia Commons)'];
  const crDraw = (c, w, h, t) => { credits.forEach((s, i) => { const k = clamp((t - CR.t0 - .3 - i * .35) / .3); if (k <= 0) return; c.globalAlpha = k;
      const px = i ? S.fit(s, p => F(th, 'neon', p, 500), w - 60, 60, 34, 22) : S.fit(s, p => F(th, 'stencil', p, 700), w - 60, 70, 50, 30); MX.text(c, s, 30, 70 + i * 66 + (i ? 18 : 0), i ? F(th, 'neon', px, 500) : F(th, 'stencil', px, 700), i ? '#2a2a2a' : '#141414'); });
    c.globalAlpha = 1; c.fillStyle = th.sig; c.fillRect(30, 92, 70, 7); };
  const zAt = o.zoomAt ?? T0 + 3, z = 1 + .22 * ease((t - zAt) / 4.5), cam = -40 + lt * 14, wx = 300 + lt * (o.walk ?? 210);
  const head = o.hero ? S.pasteup(o.hero, { h: 300, rect: o.head || [0, 0, 1, .36], contrast: 1.8, duo: o.duo }) : null;
  S.view(c, t, { th, cam, segs: [{ x0: -300, x1: 900, m: 'ziegel' }, { x0: 900, x1: 2600, m: o.wall || 'putz' }], amb: MX.mix(th.amb, '#151a28', .6), refl: .8, rain: o.rain ?? .13,
    zoom: { z, x: BOX.x + BOX.w / 2 - cam, y: 520 },
    lamps: [S.lamp(520, { y: -60, r: 1100, col: '255,190,128', id: 120 }), S.lamp(1500, { y: 110, r: 820, col: '255,196,140', id: 121, fl: .15 })],
    back: s => { S.pipe(s, 890); S.cable(s, -300, 2600, 30, 30); S.window(s, 120, 170, 300, 420); S.box(s, BOX.x, BOX.y, BOX.w, BOX.h, '#56615b', false);
      for (const [x, y, w, h, col] of [[BOX.x + 40, BOX.y + 360, 120, 80, '#d9d3c4'], [BOX.x + 500, BOX.y + 330, 90, 120, '#9fb0b8']]) S.poster(s, { k: 'or' + x, x, y, w, h, col, rough: 2.2, bites: 3, age: .8 }, t); },
    lit: (s, t) => { if (head) S.drawPaste(s, head, 640, 660, t, { rot: -.03 }); S.poster(s, { k: 'credits', ...CR, col: '#f5f3ec', rot: -.012, draw: crDraw, rough: .8, bites: 1 }, t);
      if (o.hero && wx < 2700) S.figure(s, o.hero, wx, GY + 70, o.figH || 520, lt, { sil: '#020203', walk: true, alpha: .92, rect: o.profile }); } });
  const f = o.fadeAt == null ? 0 : clamp((t - o.fadeAt) / (o.fade || 1.2)); if (f > 0) { c.fillStyle = `rgba(0,0,0,${f})`; c.fillRect(0, 0, W, H); } };
})();
