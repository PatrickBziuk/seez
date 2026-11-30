/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* ensemble.js — Familie „Viele Ichs“ (braucht seez-core.js).
 *
 * Alle Szenen, in denen mehrere Figuren (oder viele Kopien einer Figur) zugleich im Bild stehen, nur anders angeordnet:
 *   ring     ← CVE-10 „Ring der Selbste“ (ring, Z.104): Karussell mit Tiefensortierung
 *   windows  ← CVE-10 „Fenster der Selbste“ (s2_v1 Z.80–163): jede Figur im eigenen Fenster mit eigener Physik
 *   xray     ← CVE-10 „Röntgen-Scan zeigt fremde Selbste“ (anim-lib xrayPass): Scanbalken zeigt eine andere Figur im Körper
 *   mirror   ← GE „Stop-Motion-Spiegelwelt“ (HS.ueberall): Figur gespiegelt, auf ein Stichwort vervielfacht
 *   fan      ← FCK SUNO „Kartenfächer, Line-up“ (cardsShot/lineup): Figuren als Karten aufgefächert
 *   lineup   ← FCK SUNO lineup: alle in einer Reihe, gleiten nacheinander herein
 * Die Besetzung ist ein Parameter: cast = [{ key, spr, col, name }] (Seez.CHAR liefert col/name, spr = Seez.sprite(PNG mit Alpha)).
 * Jede Figur bringt ihren Auftritt mit (FX): Seez.CHAR[key].fx bzw. Ensemble.FX_OF[key]; überschreibbar pro Eintrag (fx).
 */
(function (root) {
  'use strict';
  const S = root.Seez; if (!S) throw new Error('ensemble.js braucht seez-core.js');
  const { clamp, lerp, ease, eob, sst, h2, rr, txt, font, MONO, rgba, drawSprite } = S;
  const W0 = 1920, H0 = 1080;
  // Auftritt je Figur, aus dem Charakter abgeleitet (CVE-10): Drift dreht sich weg in Dunst, Splinter zerspringt,
  // Shift hinter Rollladen, Unknown flieht vor dem Licht, LUME in logische Schichten, Gl1tch glitcht
  const FX_OF = { drift: 'turn', splinter: 'shatter', shift: 'shutter', unknown: 'flee', lume: 'layers', gl1tch: 'glitch' };
  const member = (m) => ({ col: '#fff', name: '', ...(S.CHAR[m.key] || {}), ...m });

  // Eine Figur mit Auftritt k (0 = normal, 1 = Effekt voll); Fußpunkt x, y; Höhe h
  function figureFx(c, t, m, x, y, h, k = 0, { alpha = 1, frame = 0, area = null } = {}) {
    m = member(m); const fx = m.fx || FX_OF[m.key] || 'glitch'; k = clamp(k);
    c.save(); c.globalAlpha *= alpha;
    if (k <= 0) { drawSprite(c, m.spr, frame, x, y, h, { anchor: 'foot' }); c.restore(); return; }
    if (fx === 'turn') {           // dreht sich weg (Breite → 0 → gespiegelt), Dunst steigt
      const sx = Math.cos(Math.min(1, k * 1.3) * Math.PI); c.translate(x, y); c.scale(sx || .001, 1); drawSprite(c, m.spr, frame, 0, 0, h * lerp(1, .6, k), { anchor: 'foot', alpha: 1 - k * .5 });
      c.restore(); c.save(); for (let i = 0; i < 6; i++) { const gx = x + (h2(i, 1) - .5) * h * .9 + t * 20 * (h2(i, 2) - .5), gy = y - h2(i, 3) * h, r = h * (.2 + h2(i, 4) * .2); const g = c.createRadialGradient(gx, gy, 2, gx, gy, r); g.addColorStop(0, rgba(m.col, .25 * k)); g.addColorStop(1, rgba(m.col, 0)); c.fillStyle = g; c.fillRect(gx - r, gy - r, 2 * r, 2 * r); }
    } else if (fx === 'shatter') { // Streifen zerspringen und driften auseinander
      const [cv, x2] = S.off('ens_sh', 600, 900); x2.clearRect(0, 0, 600, 900); drawSprite(x2, m.spr, frame, 300, 880, 860, { anchor: 'foot' });
      const n = 9, s = h / 860; for (let i = 0; i < n; i++) { const y0 = i * 900 / n, dx = (h2(i, 7) - .5) * 260 * k, dy = (h2(i, 8) - .5) * 60 * k, rot = (h2(i, 9) - .5) * .5 * k; c.save(); c.translate(x + dx, y - (880 - y0 - 50) * s + dy); c.rotate(rot); c.drawImage(cv, 0, y0, 600, 900 / n + 1, -300 * s, -50 * s, 600 * s, (900 / n + 1) * s); c.restore(); }
      c.strokeStyle = rgba(m.col, k); c.lineWidth = 3; for (let i = 1; i < n; i++) { const yy = y - h + i * h / n; c.beginPath(); c.moveTo(x - h * .3, yy); c.lineTo(x + h * .3, yy + (h2(i, 3) - .5) * 30); c.stroke(); }
    } else if (fx === 'shutter') { // Stahl-Rollladen fährt herunter
      drawSprite(c, m.spr, frame, x, y, h, { anchor: 'foot' }); const w = h * .75, top = y - h - 20, down = (h + 40) * ease(k);
      for (let yy = 0; yy < down; yy += 30) { const g = c.createLinearGradient(0, top + yy, 0, top + yy + 30); g.addColorStop(0, '#7b8794'); g.addColorStop(.5, '#4a545f'); g.addColorStop(1, '#2a3038'); c.fillStyle = g; c.fillRect(x - w / 2, top + yy, w, 28); }
      c.fillStyle = m.col; c.fillRect(x - w / 2, top + down - 8, w, 8);
    } else if (fx === 'flee') {    // Lichtkegel jagt, Figur weicht aus dem Bild
      const lx = x + Math.sin(t * 1.9) * h * .3; drawSprite(c, m.spr, frame, lerp(x, x + h * 1.2 * Math.sign(x - lx || 1), ease(k)), y, h, { anchor: 'foot', alpha: 1 - k * .6 });
      c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(lx, y - h * .5, 10, lx, y - h * .5, h * (.4 + k)); g.addColorStop(0, `rgba(255,248,225,${.25 + k * .5})`); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(lx - h * 1.5, y - h * 2, h * 3, h * 2.2);
    } else if (fx === 'layers') {  // Explosionsansicht in Schichten
      for (let i = 4; i >= 0; i--) { const d = i - 2, ox = d * 60 * k, oy = -d * 36 * k; c.save(); c.globalAlpha *= i === 2 ? 1 : .35 + .2 * (1 - k); drawSprite(c, m.spr, frame, x + ox, y + oy, h, { anchor: 'foot', tint: i === 2 ? null : m.col }); c.restore(); }
    } else {                       // glitch: Farbversatz + Zeilenversatz
      const [cv, x2] = S.off('ens_gl', 600, 900); x2.clearRect(0, 0, 600, 900); drawSprite(x2, m.spr, frame, 300, 880, 860, { anchor: 'foot' }); const s = h / 860, f = Math.floor(t * 24);
      c.globalCompositeOperation = 'lighter'; for (const [dx, col] of [[-14 * k, '#00e5ff'], [14 * k, m.col]]) { c.globalAlpha = .55 * k; c.drawImage(S.tinted(S.sprite(cv), col), x - 300 * s + dx, y - 880 * s, 600 * s, 900 * s); }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; for (let b = 0; b < 12; b++) { const y0 = h2(b, f) * 900, hh = 10 + h2(b + 3, f) * 60, dx = (h2(b + 7, f) - .5) * 120 * k; c.drawImage(cv, 0, y0, 600, hh, x - 300 * s + dx, y - 880 * s + y0 * s, 600 * s, hh * s); }
    }
    c.restore();
  }

  // Karussell: speed in Umdrehungen/s, front: 'all' | 'back' | 'front' (für Figuren dazwischen)
  function ring(c, t, o = {}) {
    const { cast = [], cx = W0 / 2, cy = 820, rx = 720, ry = 150, h = 460, speed = .05, rot0 = 0, front = 'all', alpha = 1, k = 0 } = o;
    const items = cast.map((m, i) => { const a = rot0 + t * speed * Math.PI * 2 + i / cast.length * Math.PI * 2; return { m, x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, z: Math.sin(a) }; }).sort((p, q) => p.z - q.z);
    for (const it of items) { if (front === 'back' && it.z > 0 || front === 'front' && it.z <= 0) continue; const d = (it.z + 1) / 2; figureFx(c, t, it.m, it.x, it.y, h * lerp(.62, 1, d), typeof k === 'function' ? k(it.m) : k, { alpha: alpha * lerp(.45, 1, d) }); }
  }
  // Fenster: Raster aus Fenstern, je Figur ein Fenster; k = Zahl oder (m, i) => 0..1 (Auftritt)
  function windows(c, t, o = {}) {
    const { cast = [], x = 80, y = 80, w = W0 - 160, h = H0 - 160, cols = Math.min(3, cast.length), gap = 24, k = 0, bg = '#0b0f15', title = m => (m.name || m.key) + '.exe', enter = null } = o;
    const rows = Math.ceil(cast.length / cols), cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows;
    cast.forEach((m0, i) => {
      const m = member(m0), q = i % cols, r = Math.floor(i / cols), wx = x + q * (cw + gap), wy = y + r * (ch + gap), e = enter == null ? 1 : eob(clamp((t - enter - i * .12) / .4)); if (e <= 0) return;
      c.save(); c.translate(wx + cw / 2, wy + ch / 2); c.scale(e, e); c.translate(-(wx + cw / 2), -(wy + ch / 2));
      rr(c, wx, wy, cw, ch, 14); c.fillStyle = bg; c.fill(); c.lineWidth = 2; c.strokeStyle = rgba(m.col, .6); c.stroke();
      c.fillStyle = rgba(m.col, .14); c.fillRect(wx, wy, cw, 34); txt(c, title(m), wx + 14, wy + 18, font(16, 700, MONO), m.col);
      c.beginPath(); c.rect(wx, wy + 34, cw, ch - 34); c.clip(); const kk = typeof k === 'function' ? k(m, i) : k;
      figureFx(c, t, m, wx + cw / 2, wy + ch - 8, (ch - 50) * .95, kk); c.restore();
    });
  }
  // Röntgen: Grundfigur base, Scanbalken wandert (speed px/s oder pos 0..1), im Balken erscheint pro Schlag eine andere Figur
  function xray(c, t, o = {}) {
    const { base, cast = [], x = W0 / 2, y = 1020, h = 900, pos = null, speed = .35, hits = [], band = 200, col = '#36f57a' } = o; if (!base) return;
    drawSprite(c, base.spr || base, 0, x, y, h, { anchor: 'foot' });
    const p = pos != null ? pos : (t * speed) % 1, by = lerp(y - h - band / 2, y + band / 2, p) - band / 2; let n = 0; for (const hh of hits) if (hh <= t) n++;
    const m = member(cast[n % Math.max(1, cast.length)] || {}); c.save(); c.beginPath(); c.rect(0, by, W0, band); c.clip(); c.fillStyle = 'rgba(0,10,4,.85)'; c.fillRect(0, by, W0, band);
    if (m.spr) drawSprite(c, m.spr, 0, x, y, h, { anchor: 'foot', tint: m.col }); c.restore();
    c.fillStyle = col; c.fillRect(0, by - 2, W0, 3); c.fillRect(0, by + band - 1, W0, 3); txt(c, `SCAN · ${(m.name || '').toUpperCase()} ${m.sz || ''}`, 40, by - 16, font(20, 700, MONO), col);
  }
  // Spiegelwelt: Figur (Streifen) als Stop-Motion, links gespiegelt; ab multAt vervielfacht (n Kopien je Sekunde mehr)
  function mirror(c, t, o = {}) {
    const { spr, fps = 10, x = W0 * .32, y = 1040, h = 980, multAt = null, max = 10, perSec = 9, ghost = .14, flipEvery = 2, seed = 0 } = o; if (!spr) return; const f = Math.floor(t * fps);
    drawSprite(c, spr, f, x, y, h, { anchor: 'foot', alpha: ghost, tint: o.col || null }); drawSprite(c, spr, f, x, y, h, { anchor: 'foot' });
    if (root.Motifs) root.Motifs.mirrorLR(c);
    if (multAt != null && t >= multAt) { const n = Math.min(max, 2 + Math.floor((t - multAt) * perSec)); for (let i = 0; i < n; i++) drawSprite(c, spr, f + i * 3, (h2(i * 3, seed) * .9 + .05) * W0, (h2(i * 3 + 1, seed) * .7 + .3) * H0, 230 + h2(i * 3 + 2, seed) * 260, { anchor: 'foot', flip: i % flipEvery === 1, alpha: .85 }); }
  }
  // Kartenfächer: k 0..1 fächert auf; jede Karte zeigt eine Figur auf ihrer Farbe
  function fan(c, t, o = {}) {
    const { cast = [], cx = W0 / 2, cy = 1180, r = 820, spread = .9, k = 1, cw = 300, ch = 440, ink = '#05070a' } = o; const n = cast.length;
    cast.forEach((m0, i) => { const m = member(m0), a = (i - (n - 1) / 2) / Math.max(1, n - 1) * spread * ease(clamp(k)); c.save(); c.translate(cx, cy); c.rotate(a); c.translate(0, -r);
      rr(c, -cw / 2, -ch / 2, cw, ch, 18); c.fillStyle = m.col; c.fill(); c.lineWidth = 10; c.strokeStyle = ink; c.stroke(); rr(c, -cw / 2 + 16, -ch / 2 + 16, cw - 32, ch - 32, 10); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
      c.beginPath(); c.rect(-cw / 2 + 16, -ch / 2 + 16, cw - 32, ch - 32); c.clip(); if (m.spr) drawSprite(c, m.spr, 0, 0, ch / 2 - 40, ch * .92, { anchor: 'foot' });
      c.fillStyle = ink; c.fillRect(-cw / 2, ch / 2 - 74, cw, 58); txt(c, (m.name || m.key || '').toUpperCase(), 0, ch / 2 - 45, font(30, 900, S.HEAVY), m.col, 'center'); c.restore(); });
  }
  // Line-up: alle in einer Reihe, gleiten ab t0 nacheinander (stagger) von unten herein
  function lineup(c, t, o = {}) {
    const { cast = [], t0 = 0, stagger = .18, y = 1040, h = 640, x0 = 160, x1 = W0 - 160, names = true } = o; const n = cast.length;
    cast.forEach((m0, i) => { const m = member(m0), k = eob(clamp((t - t0 - i * stagger) / .45)); if (k <= 0) return; const x = n > 1 ? lerp(x0, x1, i / (n - 1)) : W0 / 2;
      drawSprite(c, m.spr, 0, x, y + (1 - k) * 300, h, { anchor: 'foot', alpha: clamp(k * 1.5) }); if (names) { c.save(); c.globalAlpha *= clamp(k); txt(c, (m.name || '').toUpperCase(), x, y + 10 - h - 30, font(30, 900, S.HEAVY), m.col, 'center'); c.restore(); } });
  }
  root.Ensemble = { FX_OF, figureFx, ring, windows, xray, mirror, fan, lineup };
})(typeof window !== 'undefined' ? window : globalThis);
