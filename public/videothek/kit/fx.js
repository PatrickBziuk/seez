/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* fx.js — Familie „Bruch und Übergang“ als Nachbearbeitung auf dem fertigen Bild (braucht seez-core.js).
 * Ergänzt anim-lib (shards, pixelMelt, crtOff, tearSplit) um die Shader-Effekte der Anime-Videos, hier in Canvas 2D:
 *   animePost ← FCK SUNO FINAL-Pass: Impact-Frame, Speedlines, Bandglitch, Farbversatz, Röhre auf/zu (Iris), Korn
 *   frost / halftone / bulge ← KKA FINAL Z.51–111: Frostrand, Halbton-Raster, Röhrenwölbung (angenähert)
 *   tear      ← KKA „Scherben mit Tusche-Rissen“: Risslinien mit Tuschekante, Bild versetzt entlang des Risses
 * Alle wirken auf das, was schon auf c gezeichnet ist (als F.post oder am Ende einer Szene aufrufen). Stärken 0..1.
 */
(function (root) {
  'use strict';
  const S = root.Seez; if (!S) throw new Error('fx.js braucht seez-core.js');
  const { clamp, lerp, h2, rgba, off } = S;
  const W0 = 1920, H0 = 1080;
  // Schnappschuss des Bildes; Koordinaten der Effekte bleiben in Bildpunkten 1920×1080, egal wie groß die Leinwand ist
  const snap = (c) => { const [cv, x] = off('fx_snap', c.canvas.width, c.canvas.height); x.drawImage(c.canvas, 0, 0); return cv; };
  const blit = (c, src, sx, sy, sw, sh, dx, dy, dw, dh) => { const k = src.width / W0; c.drawImage(src, sx * k, sy * k, sw * k, sh * k, dx, dy, dw, dh); };

  // o: { impact, impactCol, speed, speedCol, glitch, ca, flash, flashCol, open (1 = offen, 0 = zu), grain, scan, vig }
  function animePost(c, t, o = {}) {
    const { impact = 0, impactCol = '#ff2d8a', speed = 0, speedCol = '#ffffff', glitch = 0, ca = 0, flash = 0, flashCol = '#ffffff', open = 1, grain = .035, scan = .025, vig = .5 } = o;
    c.save(); const f = Math.floor(t * 30);
    if (glitch > 0) { const src = snap(c); for (let b = 0; b < 22; b++) { if (h2(b, f) > glitch * .5) continue; const y = b * H0 / 22, hh = H0 / 22 + 1, dx = (h2(b, f + 7) - .5) * .14 * W0 * glitch; blit(c, src, 0, y, W0, hh, dx, y, W0, hh); } }
    if (ca > 0) { const src = snap(c), d = ca * 18, cw = src.width, ch = src.height, chan = (id, col) => { const [cv, x] = off(id, cw, ch); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, cw, ch); x.globalCompositeOperation = 'source-over'; return cv; };
      const r = chan('fx_r', '#ff0000'), g = chan('fx_c', '#00ffff'); c.fillStyle = '#000'; c.fillRect(0, 0, W0, H0); c.globalCompositeOperation = 'lighter'; c.drawImage(r, -d, 0, W0, H0); c.drawImage(g, d, 0, W0, H0); c.globalCompositeOperation = 'source-over'; }
    if (impact > 0) { const src = snap(c); c.globalAlpha = clamp(impact); c.filter = 'grayscale(1) contrast(6) invert(1)'; c.drawImage(src, 0, 0, W0, H0); c.filter = 'none'; c.globalCompositeOperation = 'multiply'; c.fillStyle = impactCol; c.fillRect(0, 0, W0, H0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    if (speed > 0) { c.strokeStyle = speedCol; const g = Math.floor(t * 12); for (let i = 0; i < 110; i++) { const a = h2(i, g) * 6.283, r0 = lerp(700, 260, speed) + h2(i + 1, g) * 200; c.globalAlpha = .7 * speed; c.lineWidth = 2 + h2(i + 2, g) * 7; c.beginPath(); c.moveTo(W0 / 2 + Math.cos(a) * r0, H0 / 2 + Math.sin(a) * r0); c.lineTo(W0 / 2 + Math.cos(a) * 1400, H0 / 2 + Math.sin(a) * 1400); c.stroke(); } c.globalAlpha = 1; }
    if (scan > 0) { c.fillStyle = `rgba(0,0,0,${scan * 4})`; for (let y = 0; y < H0; y += 4) c.fillRect(0, y, W0, 1); }
    if (vig > 0) S.vignette(c, vig);
    if (grain > 0) S.grain(c, t, grain);
    if (flash > 0) S.flash(c, flash, flashCol);
    if (open < 1) { const hh = H0 / 2 * (1 - clamp(open)); c.fillStyle = '#000'; c.fillRect(0, 0, W0, hh); c.fillRect(0, H0 - hh, W0, hh); if (open > 0 && open < .15) { c.fillStyle = '#fff'; c.fillRect(0, H0 / 2 - 2, W0, 4); } }
    c.restore();
  }
  // Frostrand: weiße, kristalline Ränder (amt 0..1), seed für die Form
  function frost(c, t, { amt = .5, col = '#e8f4ff', seed = 0 } = {}) {
    if (amt <= 0) return; c.save(); c.strokeStyle = rgba(col, .55); c.fillStyle = rgba(col, .18);
    for (let i = 0; i < 260 * amt; i++) { const side = i % 4, u = h2(i, seed), d = Math.pow(h2(i, seed + 1), 2) * 260 * amt, x = side === 0 ? u * W0 : side === 1 ? W0 - d : side === 2 ? u * W0 : d, y = side === 0 ? d : side === 1 ? u * H0 : side === 2 ? H0 - d : u * H0, L = 20 + h2(i, seed + 2) * 60 * amt;
      c.lineWidth = 1 + h2(i, seed + 3) * 2; for (let k = 0; k < 3; k++) { const a = h2(i, seed + 4 + k) * 6.283; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke(); } }
    const g = c.createRadialGradient(W0 / 2, H0 / 2, H0 * .35, W0 / 2, H0 / 2, H0 * .95); g.addColorStop(0, rgba(col, 0)); g.addColorStop(1, rgba(col, .35 * amt)); c.fillStyle = g; c.fillRect(0, 0, W0, H0); c.restore();
  }
  // Halbton: Punkte nach Helligkeit in Farbe col (mix 0..1 über dem Bild), cell = Rastergröße
  function halftone(c, t, { mix = .6, cell = 14, col = '#05070a', bg = null } = {}) {
    if (mix <= 0) return; const [cv, x] = off('fx_ht', Math.ceil(W0 / cell), Math.ceil(H0 / cell)); x.drawImage(c.canvas, 0, 0, cv.width, cv.height); const d = x.getImageData(0, 0, cv.width, cv.height).data;
    c.save(); c.globalAlpha = mix; if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W0, H0); } c.fillStyle = col;
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const k = (j * cv.width + i) * 4, lum = (d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255, r = (1 - lum) * cell * .62; if (r < .6) continue; c.beginPath(); c.arc(i * cell + cell / 2 + (j % 2) * cell / 2, j * cell + cell / 2, r, 0, 6.283); c.fill(); }
    c.restore();
  }
  // Röhrenwölbung (angenähert über Ringe mit leichter Skalierung) + Rand
  function bulge(c, t, { amt = .5 } = {}) { if (amt <= 0) return; const src = snap(c); c.save(); for (let i = 6; i >= 1; i--) { const u = i / 6, s = 1 + amt * .06 * (1 - u * u); c.save(); c.beginPath(); c.ellipse(W0 / 2, H0 / 2, W0 * .55 * u + 40, H0 * .55 * u + 40, 0, 0, 6.283); c.clip(); c.translate(W0 / 2, H0 / 2); c.scale(s, s); c.translate(-W0 / 2, -H0 / 2); c.drawImage(src, 0, 0, W0, H0); c.restore(); } S.vignette(c, .6 * amt); c.restore(); }
  // Riss mit Tuschekante: Bild entlang einer Zickzacklinie versetzt; k 0..1 Öffnung
  function tear(c, t, { k = .5, seed = 1, col = '#05070a', glow = null, vertical = true } = {}) {
    if (k <= 0) return; const src = snap(c), pts = []; for (let i = 0; i <= 14; i++) pts.push([W0 / 2 + (h2(i, seed) - .5) * 300, i * H0 / 14]); const gap = 60 * k;
    c.save(); c.fillStyle = col; c.fillRect(0, 0, W0, H0);
    for (const side of [-1, 1]) { c.save(); c.beginPath(); if (side < 0) { c.moveTo(0, 0); pts.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(0, H0); } else { c.moveTo(W0, 0); pts.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(W0, H0); } c.closePath(); c.translate(side * gap, 0); c.clip(); c.drawImage(src, 0, 0, W0, H0); c.restore(); }
    if (glow) { c.strokeStyle = glow; c.shadowColor = glow; c.shadowBlur = 30; c.lineWidth = 4; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
    c.restore();
  }

  // Alarm / Kernel-Panik (CVE kernel_panic): Rundumleuchte, Warnkarte, Fenster fallen; k 0..1 Eskalation
  function alarm(c, t, o = {}) {
    const { k = 1, col = '#ff2a3c', title = 'SICHERHEITSWARNUNG', text = 'Ein Prozess reagiert nicht.', code = 'kernel panic: not syncing', windows = 6, seed = 2 } = o; if (k <= 0) return;
    c.save(); const a = t * 5, g = c.createRadialGradient(W0 / 2, -60, 20, W0 / 2, -60, 1400); g.addColorStop(0, rgba(col, .55 * k)); g.addColorStop(1, rgba(col, 0)); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.moveTo(W0 / 2, -60); c.arc(W0 / 2, -60, 1600, a % 6.283, a % 6.283 + .6); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < windows * k; i++) { const r = q => h2(i * 5 + q, seed), fall = clamp((k - .5) * 2) * ((t * (200 + r(0) * 400)) % 1400), x = r(1) * (W0 - 400), y = 120 + r(2) * 500 + fall, rot = fall / 900 * (r(3) - .5); c.save(); c.translate(x + 180, y + 110); c.rotate(rot); S.rr(c, -180, -110, 360, 220, 12); c.fillStyle = '#e9ecf1'; c.fill(); c.fillStyle = col; c.fillRect(-180, -110, 360, 34); c.fillStyle = '#9aa0a8'; for (let l = 0; l < 4; l++) c.fillRect(-150, -50 + l * 30, 260 - l * 30, 10); c.restore(); }
    const e = clamp(k * 2); c.globalAlpha = e; S.rr(c, W0 / 2 - 420, H0 / 2 - 170, 840, 340, 24); c.fillStyle = '#14080a'; c.fill(); c.lineWidth = 6; c.strokeStyle = col; c.stroke();
    S.txt(c, '⚠ ' + title, W0 / 2, H0 / 2 - 90, S.font(46, 900), col, 'center'); S.txt(c, text, W0 / 2, H0 / 2 - 10, S.font(30, 600), '#f3e6e8', 'center'); S.txt(c, code, W0 / 2, H0 / 2 + 70, S.font(26, 700, S.MONO), rgba(col, .9), 'center'); c.restore();
  }
  root.Fx = { animePost, frost, halftone, bulge, tear, alarm };
})(typeof window !== 'undefined' ? window : globalThis);
