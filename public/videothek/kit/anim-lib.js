/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* anim-lib.js — Bibliothek wiederverwendbarer Animationen für handgebaute Musikvideos (Canvas 2D, optional Three.js)
 *
 * Regeln wie im ganzen Skill: alles ist eine reine Funktion der Zeit t. Zufall nur über AnimLib.h2(a, b) (Hash), kein
 * Math.random, kein Date, keine Timer → Vorschau, Scrubben und MP4-Export (scripts/capture_video.mjs) zeigen dieselben Bilder.
 * Koordinaten in Bildpunkten eines 1920×1080-Bildes (o.W / o.H ändern das, wo es zählt).
 *
 * Herkunft (Gl1tch-Musikvideos 2026): AB = ATTENTION, BABY · CVE = CVE-10 · BIC = BEACH IS CLOSED · TA = TARGET AUDIENCE ·
 * GE = GENERALIST ERA. Aus den Szenen herausgelöst, mit Parametern statt fester Zeiten.
 * Optional genutzt, wenn geladen: window.SZ (szos.js: echte App-Icons und Benachrichtigungen des SZ-OS-Baukastens),
 * window.THREE (AnimLib.three). Ohne sie zeichnet die Bibliothek eigene Ersatzformen.
 *
 * Inhalt (Signaturen, Beispiele und Liedzeilen-Ideen: README.md; alles in Bewegung: galerie.html):
 *   Aufmerksamkeit/Überwachung  notifStorm · badgeRain · eyeWall · lasso · reticle · tag · bodyTags · xrayPass
 *   Daten/Profil                signalStream · batchBuild · clickMosaic · trackerBugs
 *   Bruch/Glitch                shards + drawShards · pixelMelt · tearSplit · rgbPop · crtOff
 *   Code ↔ Figur                glyphMorph · previewWin + fullK (Code-Editor mit Vorschau-Fenster, Vollbild-Momente)
 *   Gl1tch-Motive               patch (Aufnäher WORK / TRUST ME / NEVER LOST)
 *   Grundformen                 cursor · eye · rope · badge · banner · bug · rr · off
 *   3D (Three.js)               three.poseFig · three.pose (Posen gleicher Topologie überblenden, z. B. aus tools/fig2tam.py)
 */
(function (root) {
  'use strict';
  // ---------- Grundfunktionen ----------
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const eob = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const sst = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const h2 = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const MONO = '"SF Mono", Menlo, Monaco, monospace', UI = '-apple-system, "SF Pro Text", "Helvetica Neue", Arial, sans-serif';
  const mono = (s, w = 700) => `${w} ${s}px ${MONO}`, ui = (s, w = 700) => `${w} ${s}px ${UI}`;
  const COL = { GRN: '#36f57a', GHI: '#e9fff0', RED: '#ff2a3c', RHI: '#ffe3e6', MAG: '#ff3fb4', MHI: '#ffd6f0', CYA: '#3fe6ff', AMB: '#ffb347', AHI: '#ffe7c2' };
  const sz = () => root.SZ && root.SZ.IMG ? root.SZ : null;

  function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  // Zwischenleinwand je Name (wiederverwendet, Zustand zurückgesetzt)
  const OFF = {};
  function off(id, w = 1920, h = 1080) {
    let o = OFF[id]; if (!o || o[0].width !== w || o[0].height !== h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; o = OFF[id] = [cv, cv.getContext('2d')]; }
    const x = o[1]; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.shadowBlur = 0; return o;
  }

  // ---------- Grundformen ----------
  function cursorPath(c, s) { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 17 * s); c.lineTo(4.2 * s, 13 * s); c.lineTo(7.2 * s, 19.5 * s); c.lineTo(9.6 * s, 18.4 * s); c.lineTo(6.6 * s, 12 * s); c.lineTo(12 * s, 12 * s); c.closePath(); }
  // Mauszeiger (Spitze bei x, y oder Mitte mit anchor 'mid')
  function cursor(c, x, y, s = 1.4, rot = 0, fill = '#fff', stroke = '#000', anchor = 'tip') {
    c.save(); c.translate(x, y); c.rotate(rot); if (anchor === 'mid') c.translate(-4 * s, -9 * s); cursorPath(c, s); c.fillStyle = fill; c.fill(); c.lineWidth = 1.6 * s; c.strokeStyle = stroke; c.lineJoin = 'round'; c.stroke(); c.restore();
  }
  // Auge, das in Richtung look ([-1..1, -1..1]) schaut; blink 0..1
  function eye(c, x, y, s, look = [0, 0], iris = COL.RED, white = '#ffe9ec', blink = 0) {
    c.save(); c.translate(x, y); const o = 1 - clamp(blink); c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * .8 * o, s, 0); c.quadraticCurveTo(0, s * .8 * o, -s, 0); c.closePath(); c.fillStyle = white; c.fill();
    if (o > .05) { c.clip(); const lx = clamp(look[0], -1, 1) * s * .42, ly = clamp(look[1], -1, 1) * s * .22; c.beginPath(); c.arc(lx, ly, s * .38, 0, 7); c.fillStyle = iris; c.fill(); c.beginPath(); c.arc(lx, ly, s * .16, 0, 7); c.fillStyle = '#000'; c.fill(); c.beginPath(); c.arc(lx + s * .1, ly - s * .1, s * .06, 0, 7); c.fillStyle = '#fff'; c.fill(); }
    c.restore();
  }
  // Seil aus Mauszeigern entlang einer Polylinie (pts), phase = Laufen entlang des Seils, prog = sichtbare Länge 0..1
  function rope(c, pts, { s = 1.6, step = 16, cols = [COL.GRN, COL.GHI], stroke = '#000', phase = 0, prog = 1, wob = .5, t = 0, a = 1 } = {}) {
    let total = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(L); total += L; }
    const maxL = total * clamp(prog); let k = 0; c.save(); c.globalAlpha *= a;
    for (let d = ((phase % step) + step) % step; d <= maxL; d += step) {
      let acc = 0, i = 0; while (i < seg.length - 1 && acc + seg[i] < d) { acc += seg[i]; i++; }
      const u = seg[i] ? (d - acc) / seg[i] : 0, [x0, y0] = pts[i], [x1, y1] = pts[i + 1] || pts[i], x = lerp(x0, x1, u), y = lerp(y0, y1, u), ang = Math.atan2(y1 - y0, x1 - x0);
      const idx = Math.floor((d - phase) / step), tw = Math.sin(idx * 1.1 + t * 6) * wob;
      cursor(c, x, y, s, ang + Math.PI * .75 + tw, cols[((idx % cols.length) + cols.length) % cols.length], stroke, 'mid'); k++;
    }
    c.restore(); return k;
  }
  // rotes App-Badge mit Zahl
  function badge(c, x, y, r, s, col = COL.RED) {
    c.save(); c.font = ui(r * 1.05, 800); const tw = c.measureText(s).width, w = Math.max(r * 2, tw + r * .9); rr(c, x - w / 2, y - r, w, r * 2, r); c.fillStyle = col; c.fill(); c.lineWidth = r * .12; c.strokeStyle = '#fff'; c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + r * .05); c.restore();
  }
  // Benachrichtigungs-Banner (mit SZ: echtes SZ-OS-Banner und App-Icon; sonst eigenes Banner). p = Einflug 0..1, out = Ausblenden 0..1
  function banner(c, n, x, y, p = 1, out = 0, { w = 400, h = 92, scale = 1 } = {}) {
    const S = sz(); if (S && S.notif && n.app && S.IMG[n.app]) return S.notif(c, n, x, y, p, out, scale);
    const q = eob(clamp(p)); c.save(); c.globalAlpha *= clamp(p * 2.5) * (1 - clamp(out));
    c.translate(x + (1 - q) * (w + 60) + clamp(out) * 80, y); c.scale(scale, scale);
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 24; c.shadowOffsetY = 8; rr(c, 0, 0, w, h, 22); c.fillStyle = 'rgba(28,32,30,.93)'; c.fill(); c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.5; c.stroke();
    rr(c, 16, 16, 42, 42, 11); c.fillStyle = n.col || COL.GRN; c.fill(); c.fillStyle = '#071009'; c.font = ui(22, 900); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n.icon || (n.name || n.app || '•')[0].toUpperCase(), 37, 38);
    c.textAlign = 'left'; c.fillStyle = 'rgba(235,240,237,.55)'; c.font = ui(15, 600); c.fillText((n.name || n.app || '').toUpperCase(), 72, 26); c.textAlign = 'right'; c.fillText(n.when || 'jetzt', w - 18, 26); c.textAlign = 'left';
    c.fillStyle = '#f2f6f3'; c.font = ui(20, 700); c.fillText(n.title || '', 72, 51, w - 90); c.fillStyle = 'rgba(235,240,237,.75)'; c.font = ui(17, 500); c.fillText(n.body || '', 72, 75, w - 90);
    c.restore();
  }
  // Käfer (Tracker), Blickrichtung ang
  function bug(c, x, y, ang, t, i = 0, col = COL.GRN, mark = COL.RED, s = 1) {
    const wig = Math.sin(t * 40 + i) * .5; c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s); c.strokeStyle = '#0a0f0c'; c.lineWidth = 3;
    for (let sd = -1; sd <= 1; sd += 2) for (let l = -1; l <= 1; l++) { c.beginPath(); c.moveTo(l * 8, 0); c.lineTo(l * 8 + Math.cos(sd * 1.4 + wig * (l % 2 ? 1 : -1)) * 16, sd * 16); c.stroke(); }
    c.fillStyle = '#0c140f'; c.beginPath(); c.ellipse(0, 0, 17, 11, 0, 0, 7); c.fill(); c.strokeStyle = col; c.lineWidth = 2; c.stroke(); c.beginPath(); c.arc(17, 0, 7, 0, 7); c.fillStyle = col; c.fill(); c.fillStyle = mark; c.fillRect(-4, -2, 8, 4); c.restore();
  }

  // ---------- Aufmerksamkeit / Überwachung ----------
  // AB · Benachrichtigungen stapeln sich oben rechts; neue schieben ältere nach unten und hinaus.
  //   notes: [{ t, app, name, title, body, col, icon }] · Rückgabe: Zahl sichtbarer Banner
  function notifStorm(c, t, notes, { x = 1480, y0 = 48, slot = 104, max = 4.2, until = Infinity, w = 400, h = 92, inDur = .45, push = .28, scale = 1 } = {}) {
    const vis = notes.filter(n => t >= n.t && t < until); let shown = 0;
    vis.forEach(n => {
      let s = 0; for (const m of vis) if (m.t > n.t) s += sst(m.t, m.t + push, t);
      if (s > max) return; const y = y0 + s * slot, out = clamp(s - (max - 1)) + (until < Infinity ? sst(until - .3, until, t) : 0), p = clamp((t - n.t) / inDur);
      banner(c, n, x, y, p, out, { w, h, scale }); shown++;
    });
    return shown;
  }
  // AB · Zahlen-Badges regnen herab; Start je Badge zwischen t0 und t0 + dur
  function badgeRain(c, t, t0, { n = 46, labels = ['1', '2', '3', '7', '9', '12', '24', '99+', '5', '41'], dur = 1.6, speed = 1, col = COL.RED, size = 1, W = 1920, H = 1080 } = {}) {
    for (let i = 0; i < n; i++) { const st = t0 + h2(i, 3) * dur, q = t - st; if (q < 0) continue; const y = -80 + q * (420 + h2(i, 5) * 520) * speed; if (y > H + 80) continue;
      badge(c, h2(i, 7) * W + Math.sin(q * 3 + i) * 20, y, (18 + h2(i, 9) * 34) * size, labels[i % labels.length], col); }
  }
  // AB · Wabenwand aus App-Icons, deren Augen alle einem Punkt folgen. look(x, y) → [dx, dy] in -1..1; hole: Loch (Radius) für eine Figur
  function eyeWall(c, t, look, { s = 132, gap = 22, zoom = 1, cx = 960, cy = 540, hole = 0, seed = 0, apps = ['seeztube', 'z', 'tiktak', 'seezgram', 'studio', 'szcode'], iris = COL.RED, tint = '#ff6070', W = 1920, H = 1080 } = {}) {
    const S = sz(); c.save(); c.translate(cx, cy); c.scale(zoom, zoom); c.translate(-cx, -cy);
    const step = s + gap, cols = Math.ceil(W / step / zoom) + 3, rows = Math.ceil(H / step / zoom) + 3, ox = cx - cols * step / 2, oy = cy - rows * step / 2;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const x = ox + q * step + (r % 2) * step * .5, y = oy + r * step; if (hole && Math.hypot((x + s / 2 - cx) / 1.25, y + s / 2 - cy) < hole) continue;
      const k = (r * 31 + q) % apps.length; c.globalAlpha = .5;
      if (S && S.IMG[apps[k]]) S.icon(c, apps[k], x, y, s); else { rr(c, x, y, s, s, s * .22); c.fillStyle = ['#34443d', '#44343d', '#343a48'][k % 3]; c.fill(); }
      c.globalAlpha = 1; eye(c, x + s / 2, y + s / 2, s * .34, look(x + s / 2, y + s / 2), iris, '#ffe9ec', Math.sin(t * 1.3 + h2(r, q + seed) * 40) > .985 ? 1 : 0);
    }
    c.restore();
    if (tint) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = tint; c.fillRect(0, 0, W, H); c.restore(); }
  }
  // AB · Abdunkelung mit elliptischem Loch, das sich in Stufen zusammenzieht (steps: [[t, k], …], k = Größe), Seil aus Mauszeigern am Rand. Rückgabe: k
  function lasso(c, t, { cx = 960, cy = 540, rx = 520, ry = 420, steps = [], a = 1, dark = .92, cols = [COL.RED, COL.RHI, COL.RED, '#ff8a96'], withRope = true, W = 1920, H = 1080 } = {}) {
    let k = 1; for (const [tt, v] of steps) k = lerp(k, v, eob(clamp((t - tt) / .3)));
    const Rx = rx * k, Ry = ry * k;
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.moveTo(cx + Rx * 1.08, cy); c.ellipse(cx, cy, Rx * 1.08, Ry * 1.08, 0, 0, Math.PI * 2, true); c.fillStyle = `rgba(0,0,0,${dark * a})`; c.fill('evenodd'); c.restore();
    if (withRope) { const pts = []; for (let i = 0; i <= 160; i++) { const u = i / 160 * Math.PI * 2 + t * .9; pts.push([cx + Math.cos(u) * Rx, cy + Math.sin(u) * Ry]); } rope(c, pts, { s: 1.7, step: 19, cols, t, a }); }
    return k;
  }
  // TA · Fadenkreuz, das einrastet (lock 0..1), optional drehender Ring, Etikett oben, Zusatz unten
  function reticle(c, x, y, w, h, t, { col = COL.RED, lock = 1, a = 1, label = null, sub = null, lw = 4, spin = 0, size = 22, ink = '#100204' } = {}) {
    if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = lw; c.shadowColor = col; c.shadowBlur = 14;
    const g = lerp(1.6, 1, eob(clamp(lock))), hw = w / 2 * g, hh = h / 2 * g, L = Math.min(w, h) * .18;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(x + sx * hw, y + sy * (hh - L)); c.lineTo(x + sx * hw, y + sy * hh); c.lineTo(x + sx * (hw - L), y + sy * hh); c.stroke(); }
    c.lineWidth = 2; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.moveTo(x, y - 14); c.lineTo(x, y + 14); c.stroke();
    if (spin) { c.save(); c.translate(x, y); c.rotate(t * spin); c.setLineDash([10, 14]); c.beginPath(); c.arc(0, 0, Math.min(hw, hh) * .62, 0, 6.283); c.stroke(); c.restore(); }
    c.shadowBlur = 0;
    if (label) { c.font = mono(size, 800); const tw = c.measureText(label).width; c.fillStyle = col; c.fillRect(x - hw, y - hh - size * 1.7, tw + 20, size * 1.36); c.fillStyle = ink; c.textBaseline = 'middle'; c.fillText(label, x - hw + 10, y - hh - size * 1.02); }
    if (sub) { c.font = mono(size * .8, 700); c.fillStyle = col; c.textBaseline = 'middle'; c.fillText(sub, x - hw, y + hh + size * 1.1); }
    c.restore();
  }
  // TA · Etikett mit Führungslinie: Punkt (px, py) → Beschriftung bei (lx, ly); p = Fortschritt (Linie, dann getippter Text)
  function tag(c, px, py, lx, ly, s, p, { col = COL.GRN, hi = COL.GHI, size = 20, a = 1 } = {}) {
    if (p <= 0) return; c.save(); c.globalAlpha *= a * clamp(p * 3); c.strokeStyle = col; c.lineWidth = 2;
    const q = eob(clamp(p * 1.6)); c.beginPath(); c.moveTo(px, py); c.lineTo(lerp(px, lx, q), lerp(py, ly, q)); c.stroke();
    c.fillStyle = col; c.beginPath(); c.arc(px, py, 5, 0, 7); c.fill();
    if (q > .95) { c.font = mono(size, 700); const n = Math.ceil(clamp((p - .3) / .5) * s.length), sh = s.slice(0, n), tw = Math.max(size * .6, c.measureText(sh).width), left = lx < px, bx = left ? lx - tw - 20 : lx;
      c.fillStyle = 'rgba(2,12,6,.82)'; c.fillRect(bx, ly - size * .8, tw + 20, size * 1.6); c.strokeRect(bx, ly - size * .8, tw + 20, size * 1.6); c.fillStyle = hi; c.textBaseline = 'middle'; c.fillText(sh, bx + 10, ly + 1); }
    c.restore();
  }
  // TA · Etiketten an Körperstellen (2D-Punkte oder projizierte 3D-Punkte), je eines pro Schlag.
  //   tags: [{ s, at, p, col }] · proj(p) → [x, y] · gerade Nummern links, ungerade rechts, paarweise von oben nach unten · alert: Nummern in Warnfarbe
  function bodyTags(c, t, tags, proj, { cx = 960, dx = 520, stagger = 40, y0 = 190, dy = 135, dur = .5, col = COL.GRN, alert = [], alertCol = COL.RED, a = 1, size = 20 } = {}) {
    tags.forEach((g, i) => { if (t < g.at) return; const [px, py] = proj(g.p), sd = i % 2 ? 1 : -1, row = Math.floor(i / 2);
      tag(c, px, py, cx + sd * (dx + (row % 2) * stagger), y0 + row * dy, g.s, (t - g.at) / dur, { col: alert.includes(i) ? alertCol : (g.col || col), a, size }); });
  }
  // CVE · Scanner-Balken fährt von x0 nach x1 (t0 … t0 + dur) und zeigt darin, was sonst verborgen ist: hidden(c, t, u) wird auf den Balken beschnitten. Rückgabe: Balken-x oder -1
  function xrayPass(c, t, hidden, { t0 = 0, dur = .95, x0 = 520, x1 = 1400, bw = 210, col = COL.GRN, dark = .72, H = 1080 } = {}) {
    const u = (t - t0) / dur; if (u < 0 || u > 1.25) return -1; const bx = lerp(x0, x1, clamp(u));
    c.save(); c.beginPath(); c.rect(bx - bw / 2, 0, bw, H); c.clip(); c.fillStyle = `rgba(0,0,0,${dark})`; c.fillRect(bx - bw / 2, 0, bw, H); hidden(c, t, clamp(u)); c.restore();
    c.save(); c.shadowColor = col; c.shadowBlur = 30; c.fillStyle = col; c.fillRect(bx - 2, 0, 4, H); c.restore(); return bx;
  }

  // ---------- Daten / Profil ----------
  // TA · Signale (kleine Zeichen) strömen auf Bogenbahnen von einer Quelle zu einem Ziel. Teilchen i startet bei t0 + i / rate (bis t1)
  //   und fliegt dur s. from/to: [x, y] (mit Streuung spread) oder (i) → [x, y]. Rückgabe: Zahl angekommener Signale (für Zähler).
  function signalStream(c, t, { from = [960, 540], to = [1600, 300], t0 = 0, t1 = Infinity, rate = 30, dur = .9, arc = 160, spread = 40, glyphs = ['♥', '▶', '★', '+1', '◆', '↻', '✓'], col = COL.GRN, hi = COL.GHI, size = 24, seed = 5, a = 1 } = {}) {
    const n = Math.max(0, Math.floor((Math.min(t, t1) - t0) * rate)); let arrived = 0; c.save(); c.globalAlpha *= a; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const st = t0 + (i + (h2(i, seed) - .5) * .6) / rate, d = dur * (.8 + .4 * h2(i, seed + 1)), q = (t - st) / d; if (q < 0) continue; if (q >= 1) { arrived++; continue; }
      const f = typeof from === 'function' ? from(i) : [from[0] + (h2(i, seed + 2) - .5) * spread, from[1] + (h2(i, seed + 3) - .5) * spread];
      const g = typeof to === 'function' ? to(i) : [to[0] + (h2(i, seed + 6) - .5) * spread * .3, to[1] + (h2(i, seed + 7) - .5) * spread * .3];
      const mx = (f[0] + g[0]) / 2, my = (f[1] + g[1]) / 2, dx = g[0] - f[0], dy = g[1] - f[1], L = Math.hypot(dx, dy) + 1, bend = arc * (h2(i, seed + 4) - .5) * 2;
      const cx = mx - dy / L * bend, cy = my + dx / L * bend, e = ease(q), u = 1 - e;
      const x = u * u * f[0] + 2 * u * e * cx + e * e * g[0], y = u * u * f[1] + 2 * u * e * cy + e * e * g[1];
      c.globalAlpha = a * sst(0, .12, q) * (1 - sst(.85, 1, q)); c.fillStyle = h2(i, seed + 8) > .7 ? hi : col; c.font = mono(Math.round(size * (1 - .35 * e)), 800);
      c.fillText(glyphs[Math.floor(h2(i, seed + 5) * glyphs.length)], x, y);
    }
    c.restore(); return arrived;
  }
  // CVE · Motiv wird in Bändern von oben aufgebaut; times = Zeitpunkte der Bänder. draw(c, t, alpha) zeichnet das Motiv. Rückgabe: Anteil 0..1
  function batchBuild(c, t, draw, { times = [], x = 960, top = 100, w = 1400, h = 900, col = COL.GRN, hi = COL.GHI, label = 'batch', ghost = .08, size = 22 } = {}) {
    const n = times.length; if (ghost) draw(c, t, ghost);
    let frac = 0; for (let k = 0; k < n; k++) frac += sst(times[k] - .12, times[k], t) / n;
    c.save(); c.beginPath(); c.rect(x - w / 2, top, w, h * frac); c.clip(); draw(c, t, 1); c.restore();
    if (frac > 0 && frac < 1) { const yy = top + h * frac, done = times.filter(b => t >= b).length;
      c.save(); c.shadowColor = col; c.shadowBlur = 24; c.fillStyle = hi; c.fillRect(x - w * .37, yy - 2, w * .74, 4); c.restore();
      c.save(); c.font = mono(size, 800); c.fillStyle = hi; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(`${label} ${Math.min(n, done + 1)}/${n}`, x + w * .37, yy - 22); c.restore(); }
    return frac;
  }
  // AB · Hunderte Mauszeiger fliegen ein und landen als Zellen einer Figur (targets: [[x, y, glyph], …], z. B. AsciiFigure.targets(fig, opt)).
  function clickMosaic(c, t, targets, { t0 = 0, spread = 4.6, fly = 1.1, cell = 14, col = COL.GRN, dim = 'rgba(54,245,122,.35)', flash = '#ffffff', max = 900, cx = 960, cy = 540, a = 1 } = {}) {
    c.save(); c.font = `700 ${cell}px Menlo, monospace`; c.textBaseline = 'top'; let n = 0, landed = 0;
    for (let i = 0; i < targets.length; i++) { const [x, y, g] = targets[i], st = t0 + h2(i, 5) * spread, q = clamp((t - st) / fly); if (q <= 0) continue;
      if (q < 1) { if ((i & 1) || n > max) continue; n++; const an = h2(i, 7) * 6.283, d = 900 + h2(i, 9) * 700, e = ease(q);
        cursor(c, lerp(cx + Math.cos(an) * d, x, e), lerp(cy + Math.sin(an) * d * .7, y, e), .8 + (1 - e), an + 2.4, '#fff', '#000'); c.font = `700 ${cell}px Menlo, monospace`; continue; }
      const blink = clamp((t - st - fly) / .12); c.globalAlpha = a; c.fillStyle = blink < 1 ? flash : (g === ':' || g === '.' ? dim : col); c.fillText(g, x, y); landed++; }
    c.restore(); return landed;
  }
  // CVE · Käfer (Tracker) krabbeln auf festen Bahnen; ihre Spuren fressen Löcher in die obere Ebene, darunter erscheint die untere.
  //   under(c, t) zeichnet die untere Ebene direkt, over(o, t) die obere in eine eigene Leinwand. Ab frenzy werden die Spuren breiter.
  function trackerBugs(c, t, under, over, { n = 14, t0 = 0, frenzy = Infinity, area = [200, 120, 1520, 800], seed = 11, col = COL.GRN, mark = COL.RED, W = 1920, H = 1080, id = 'bugs' } = {}) {
    const bt0 = i => t0 + h2(i, seed) * 1.4 + (i < 4 ? 0 : .2);
    const pos = (i, tt) => { const u = Math.max(0, tt - bt0(i)), sp = 120 + h2(i, seed + 1) * 90, fast = Math.max(0, tt - frenzy) * 260;
      const sx = area[0] + h2(i, seed + 2) * area[2], sy = area[1] + h2(i, seed + 3) * area[3], an = h2(i, seed + 4) * 6.28 + Math.sin(u * 1.3 + i) * 1.4, d = u * sp + fast;
      return [sx + Math.cos(an) * d * .8 + Math.sin(u * 2.1 + i) * 60, sy + Math.sin(an) * d * .55 + Math.cos(u * 1.7 + i * 2) * 50]; };
    under(c, t);
    const [dc, d] = off(id, W, H); d.clearRect(0, 0, W, H); over(d, t); d.globalCompositeOperation = 'destination-out'; d.fillStyle = '#000';
    const grow = frenzy < Infinity ? sst(frenzy - .1, frenzy + .45, t) : 0;
    for (let i = 0; i < n; i++) { const b0 = bt0(i); if (t < b0) continue; const m = 36;
      for (let k = 0; k <= m; k++) { const [x, y] = pos(i, lerp(b0, t, k / m)), r = (14 + h2(i, seed + 5) * 10) * (1 + grow * (2.4 + h2(k, i) * 1.5)) * (.6 + .4 * Math.sin(k * 1.7 + i)); d.beginPath(); d.arc(x, y, Math.max(4, r), 0, 7); d.fill(); } }
    d.globalCompositeOperation = 'source-over'; c.drawImage(dc, 0, 0);
    for (let i = 0; i < n; i++) { if (t < bt0(i)) continue; const [x, y] = pos(i, t), [x2, y2] = pos(i, t + .04); bug(c, x, y, Math.atan2(y2 - y, x2 - x), t, i, col, mark); }
  }

  // ---------- Bruch / Glitch ----------
  // CVE/TA · Voronoi-Splitter einer Fläche w × h (deterministisch aus seed), dicht um (cx, cy)
  function shards(seed, n, w, h, { cx = w / 2, cy = h / 2, spread = 1 } = {}) {
    const pts = []; for (let i = 0; i < n; i++) { const a = h2(i, seed) * Math.PI * 2, r = Math.pow(h2(i, seed + 1), .7) * Math.max(w, h) * .62 * spread; pts.push([clamp(cx + Math.cos(a) * r, 0, w), clamp(cy + Math.sin(a) * r, 0, h)]); }
    const cells = [];
    for (let i = 0; i < n; i++) {
      let poly = [[0, 0], [w, 0], [w, h], [0, h]]; const [px, py] = pts[i];
      for (let j = 0; j < n; j++) { if (i === j) continue; const [qx, qy] = pts[j], mx = (px + qx) / 2, my = (py + qy) / 2, nx = qx - px, ny = qy - py, out = [];
        for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length], da = (A[0] - mx) * nx + (A[1] - my) * ny, db = (B[0] - mx) * nx + (B[1] - my) * ny;
          if (da <= 0) out.push(A); if ((da <= 0) !== (db <= 0)) { const u = da / (da - db); out.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]); } }
        poly = out; if (poly.length < 3) break; }
      if (poly.length < 3) continue; let gx = 0, gy = 0; poly.forEach(p => { gx += p[0]; gy += p[1]; });
      cells.push({ poly, cx: gx / poly.length, cy: gy / poly.length, i, r1: h2(i, seed + 3), r2: h2(i, seed + 4), r3: h2(i, seed + 5) });
    }
    return cells;
  }
  // CVE/TA · Bild (Leinwand) in Splittern zeichnen; p: 0 = ganz, 1 = weit verstreut. tint(i) → Farbe oder null; after(c, cell, q) zeichnet je Splitter nach
  function drawShards(c, img, cells, ox, oy, p, { spin = 1.4, push = 900, depth = 1, tint = null, tintA = .55, edge = 'rgba(255,255,255,.5)', fall = 0, sc = 1, after = null, alpha = 1 } = {}) {
    const w = img.width, h = img.height, tinted = {};
    const getT = col => { if (!tinted[col]) { const [tc, tx] = off('tint' + col + w + 'x' + h, w, h); tx.clearRect(0, 0, w, h); tx.drawImage(img, 0, 0); tx.globalCompositeOperation = 'source-atop'; tx.globalAlpha = tintA; tx.fillStyle = col; tx.fillRect(0, 0, w, h); tinted[col] = tc; } return tinted[col]; };
    for (const s of cells) {
      const dx = s.cx - w / 2, dy = s.cy - h / 2, d = Math.hypot(dx, dy) + 1, q = p * (.6 + s.r1 * .8);
      const tx = dx / d * push * q + (s.r2 - .5) * 120 * q, ty = dy / d * push * q * .7 + fall * q * q * 700, rot = (s.r3 - .5) * spin * q * 2, z = 1 + depth * q * (s.r1 - .3);
      c.save(); c.globalAlpha *= alpha; c.translate(ox + s.cx * sc + tx, oy + s.cy * sc + ty); c.rotate(rot); c.scale(z * sc, z * sc); c.translate(-s.cx, -s.cy);
      c.beginPath(); s.poly.forEach((pt, k) => k ? c.lineTo(pt[0], pt[1]) : c.moveTo(pt[0], pt[1])); c.closePath(); c.save(); c.clip();
      const tc = tint && tint(s.i); c.drawImage(tc ? getT(tc) : img, 0, 0); c.restore();
      if (edge && p > .002) { c.lineWidth = 1.5 / z; c.strokeStyle = edge; c.globalAlpha = clamp(p * 6) * .8 * alpha; c.stroke(); }
      if (after) { c.globalAlpha = alpha; after(c, s, q); }
      c.restore();
    }
  }
  // CVE · Spalten (colW px) schmelzen von der Mitte aus nach unten; src = Leinwand mit dem Bild, m = Fortschritt 0..1
  function pixelMelt(c, src, m, { colW = 6, cx = 960, top = 60, spread = 500, seed = 3, W = 1920, H = 1080 } = {}) {
    for (let x = 0; x < W; x += colW) { const d = Math.abs(x - cx) / (W / 2), k = clamp(m * 1.8 - d * 1.1 - h2(x, seed) * .3); if (k <= 0) continue;
      const y0 = Math.round(lerp(H, top + h2(x, seed + 1) * spread, k)); if (y0 >= H - 2) continue; c.drawImage(src, x, y0, colW, 1, x, y0, colW, H - y0); }
  }
  // CVE · Das fertige Bild reißt senkrecht auseinander (s = Spalt je Seite in px). Aufruf ohne Transformation auf c.
  function tearSplit(c, s, { cx = 960, W = 1920, H = 1080, bg = '#000' } = {}) {
    if (s <= 0) return; const [sc, so] = off('tearSplit', W, H); so.clearRect(0, 0, W, H); so.drawImage(c.canvas, 0, 0); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.drawImage(sc, 0, 0, cx, H, -s, 0, cx, H); c.drawImage(sc, cx, 0, W - cx, H, cx + s, 0, W - cx, H);
  }
  // GE · Wort landet auf seinem Einsatz (at) mit Pop-Skalierung und Cyan/Magenta-Versatz, der in dur s abklingt
  function rgbPop(c, s, x, y, size, t, at, { font = null, col = '#fff', c1 = '#00e5ff', c2 = '#ff2bd6', split = 14, dur = .35, a = 1, align = 'center' } = {}) {
    if (t < at - .02) return; const q = clamp((t - at) / dur), sc = lerp(1.35, 1, eob(q)), d = split * (1 - q);
    c.save(); c.globalAlpha *= a * clamp((t - at + .02) / .06); c.translate(x, y); c.scale(sc, sc); c.font = font || ui(size, 900); c.textAlign = align; c.textBaseline = 'middle';
    if (d > .3) { c.globalCompositeOperation = 'lighter'; c.fillStyle = c1; c.fillText(s, -d, 0); c.fillStyle = c2; c.fillText(s, d, 0); c.globalCompositeOperation = 'source-over'; }
    c.fillStyle = col; c.fillText(s, 0, 0); c.restore();
  }
  // TA · Röhrenmonitor aus: Bild staucht sich zum Strich, der Strich zum Punkt, dann schwarz (ab at, Dauer v + hz + gone). Aufruf am Ende des Bildes.
  function crtOff(c, t, at, { W = 1920, H = 1080, v = .4, hz = .35, gone = .25 } = {}) {
    if (t < at - .05) return; const [oc, ox] = off('crtoff', W, H); ox.clearRect(0, 0, W, H); ox.drawImage(c.canvas, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const a = sst(at - .05, at + v, t), b = sst(at + v, at + v + hz, t), g = sst(at + v + hz, at + v + hz + gone, t), sy = Math.max(.003, 1 - a), sx = Math.max(.004, 1 - b);
    if (g < 1) { c.save(); c.translate(W / 2, H / 2); c.scale(sx, sy); c.globalAlpha = 1 - g; c.drawImage(oc, -W / 2, -H / 2); c.restore();
      c.save(); c.globalAlpha = (1 - g) * a; c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 30; c.fillRect(W / 2 - W / 2 * sx, H / 2 - 2, W * sx, 4); c.restore(); }
  }

  // ---------- Code ↔ Figur ----------
  // AB · Zeichen fliegen von ihren Plätzen (from: [[x, y, ch, col], …], z. B. CodeLyrics glyphs()) auf Zielzellen (to: [[x, y, ch], …],
  //   z. B. AsciiFigure.targets). p = 0..1; Zuordnung nach x-Reihenfolge, damit die Bewegung räumlich ruhig bleibt. Unterwegs werden Zeichen verwürfelt.
  const SCR = '▒▓░█#@$%&';
  function glyphMorph(c, from, to, p, { size = 23, toSize = 14, colorTo = COL.GRN, stagger = .5, arc = 220, scramble = .7, t = 0, font = MONO, weight = 700, baseline = 'middle', a = 1 } = {}) {
    if (!from.length || !to.length) return; const F = from.slice().sort((u, v) => u[0] - v[0]), T = to.slice().sort((u, v) => u[0] - v[0]), n = Math.max(F.length, T.length);
    c.save(); c.globalAlpha *= a; c.textBaseline = baseline; let lastF = '';
    for (let i = 0; i < n; i++) {
      const s = F[Math.floor(i * F.length / n)], d = T[Math.floor(i * T.length / n)], q = clamp((p - h2(i, 1) * stagger) / (1 - stagger)), e = ease(q);
      const x = lerp(s[0], d[0], e), y = lerp(s[1], d[1], e) - Math.sin(e * Math.PI) * arc * (h2(i, 2) - .3);
      const fs = Math.max(4, Math.round(lerp(size, toSize, e))), f = `${weight} ${fs}px ${font}`; if (f !== lastF) { c.font = f; lastF = f; }
      let ch = q < .5 ? s[2] : d[2]; if (q > 0 && q < 1 && h2(i, Math.floor(t * 18)) < scramble * Math.sin(Math.PI * q)) ch = SCR[Math.floor(h2(i + 3, Math.floor(t * 18)) * SCR.length)];
      c.fillStyle = q < .5 ? (s[3] || '#d6e2da') : colorTo; c.fillText(ch, x, y);
    }
    c.restore();
  }

  // ---------- Gl1tch-Motive ----------
  // Aufnäher wie auf Gl1tchs Jacke (WORK · TRUST ME · NEVER LOST): gestickter Rand, ein- oder mehrzeilig.
  //   hide[k] 0..1 blendet Zeile k flackernd aus (z. B. NEVER LOST → LOST), glitch 0..1 lässt alle Zeilen zittern. Rückgabe: { w, h }
  function patch(c, lines, x, y, { size = 40, col = '#d9dedb', bg = '#141716', rot = -.04, t = 0, hide = [], glitch = 0, a = 1, pad = .55, ghost = COL.RED } = {}) {
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(rot); c.font = ui(size, 900);
    const lh = size * 1.12, tw = Math.max(...lines.map(s => c.measureText(s).width)), w = tw + size * pad * 2, h = lines.length * lh + size * pad * 1.2;
    rr(c, -w / 2, -h / 2, w, h, size * .22); c.fillStyle = bg; c.fill(); c.lineWidth = size * .07; c.strokeStyle = col; c.stroke();
    c.setLineDash([size * .16, size * .12]); c.lineWidth = size * .045; rr(c, -w / 2 + size * .16, -h / 2 + size * .16, w - size * .32, h - size * .32, size * .14); c.stroke(); c.setLineDash([]);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    lines.forEach((s, k) => { const hd = clamp(hide[k] || 0); if (hd >= 1) return; const yy = -((lines.length - 1) * lh) / 2 + k * lh, fr = Math.floor(t * 24);
      const g = Math.max(hd, glitch), jit = g > 0 ? (h2(k, fr) - .5) * size * .5 * g : 0, on = hd <= 0 || h2(k + 7, Math.floor(t * 30)) > hd;
      if (!on) return; if (g > 0) { c.fillStyle = ghost; c.globalAlpha = .7 * a; c.fillText(s, jit + size * .07, yy); c.globalAlpha = a * (1 - hd * .5); }
      c.fillStyle = col; c.fillText(s, jit, yy); });
    c.restore(); return { w, h };
  }

  // TA · Vorschau-Fenster: ein fertiges 1920×1080-Bild (img = Leinwand) schwebt als Fenster mit Titelleiste, z. B. rechts neben
  // einem Code-Editor (code-lyrics.js mit camera.viewW). k: 1 = Fenster im Rechteck rect, 0 = Vollbild, dazwischen weich.
  // Rückgabe: Rechteck des Bildes { x, y, w, h }.
  function previewWin(c, img, k = 1, { rect = { x: 872, y: 250, w: 1000, h: 563 }, title = 'Vorschau', accent = COL.GRN, live = true, a = 1, W = 1920, H = 1080 } = {}) {
    const e = ease(clamp(k)), x = lerp(0, rect.x, e), y = lerp(0, rect.y, e), w = lerp(W, rect.w, e), h = lerp(H, rect.h, e), TB = 40 * e, r = 12 * e;
    c.save(); c.globalAlpha *= a;
    if (e > .002) {
      c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 80 * e; c.shadowOffsetY = 26 * e; c.fillStyle = '#0a110d'; rr(c, x - 3, y - TB - 3, w + 6, h + TB + 6, r + 2); c.fill(); c.restore();
      c.strokeStyle = 'rgba(159,183,168,.22)'; c.lineWidth = 1.5; rr(c, x - 3, y - TB - 3, w + 6, h + TB + 6, r + 2); c.stroke();
      if (e > .5) { c.save(); c.globalAlpha *= sst(.5, 1, e); c.textBaseline = 'middle';
        [['#ff5f57', 22], ['#febc2e', 44], ['#28c840', 66]].forEach(([col, dx]) => { c.fillStyle = col; c.beginPath(); c.arc(x + dx, y - TB / 2, 6.5, 0, 7); c.fill(); });
        c.font = ui(17, 600); c.fillStyle = '#a9c2b3'; c.fillText('▶  ' + title, x + 94, y - TB / 2 + 1);
        if (live) { const lw = 74, lx = x + w - lw - 14, ly = y - TB / 2; c.fillStyle = accent; rr(c, lx, ly - 12, lw, 24, 12); c.fill(); c.font = ui(13, 800); c.fillStyle = '#06120b'; c.textAlign = 'center'; c.fillText('● LIVE', lx + lw / 2, ly + 1); c.textAlign = 'left'; }
        c.restore(); }
    }
    c.save(); if (e > .002) { c.beginPath(); c.rect(x, y, w, h); c.clip(); } c.drawImage(img, x, y, w, h); c.restore();
    c.restore(); return { x, y, w, h };
  }
  // Vollbild-Abschnitte [[a, b], …] → k für previewWin (1 = Fenster, 0 = Vollbild); Übergang d Sekunden vor a und nach b
  function fullK(t, list, d = .3) { let m = 0; for (const [a, b] of list) m = Math.max(m, sst(a - d, a, t) * (1 - sst(b, b + d, t))); return 1 - m; }

  // ---------- 3D (Three.js) ----------
  const three = {
    // Mesh mit eigener Geometrie-Kopie (damit Posen-Mischung andere Figuren nicht verändert)
    poseFig(geo, material) { const m = new root.THREE.Mesh(geo.clone(), material); m.userData.pose = null; m.frustumCulled = false; return m; },
    // Posen gleicher Topologie überblenden (Positionen linear gemischt, Normalen neu); rechnet nur, wenn sich (A, B, k) ändert
    pose(m, A, B = A, k = 0) {
      k = clamp(k); const key = A.uuid + B.uuid + k.toFixed(3); if (m.userData.pose === key) return;
      const g = m.geometry, p = g.attributes.position.array, a = A.attributes.position.array, b = B.attributes.position.array;
      for (let i = 0; i < p.length; i++) p[i] = a[i] + (b[i] - a[i]) * k;
      g.attributes.position.needsUpdate = true; g.computeVertexNormals(); m.userData.pose = key;
    },
  };

  root.AnimLib = {
    version: '2026-11-09',
    clamp, lerp, ease, eob, sst, h2, rr, off, mono, ui, COL,
    cursor, eye, rope, badge, banner, bug,
    notifStorm, badgeRain, eyeWall, lasso, reticle, tag, bodyTags, xrayPass,
    signalStream, batchBuild, clickMosaic, trackerBugs,
    shards, drawShards, pixelMelt, tearSplit, rgbPop, crtOff,
    glyphMorph, previewWin, fullK, patch, three,
  };
})(typeof window !== 'undefined' ? window : globalThis);
