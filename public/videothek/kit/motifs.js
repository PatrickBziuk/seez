/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* motifs.js — Familien „Motiv-Fläche“ und „Zeit“ (braucht seez-core.js).
 *
 * Herkunft: In GENERALIST ERA (GE) und KIFFEN KIPPEN ALK (KKA) gab es mehrere Animationen, die gleich gebaut sind:
 * eine einfarbige, bildfüllende Fläche aus einem Motiv, die mit dem Bass atmet, und darüber die Liedzeile Wort für Wort
 * (die Wörter: words.js). Dort waren Figur, Farbe und Liedzeile fest eingebaut. Hier sind sie Parameter:
 *   swarm     ← GE „Tausend kleine Ichs im freien Fall“ (falling)   Assets: beliebige Sprites (Figur, Stempelkarte, Icon …)
 *   inkBlot   ← GE „Rorschach-Tinte atmet“ (drawInk)               Wechsel pro Wort über seed, Farbe frei (Tinte, Öl, Blut)
 *   rings     ← GE „Tusche-Ringe“ (ripples)                         Farbumschlag auf ein Wort über flipAt/flipCol
 *   waves     ← KKA „Tusche-Wellen“ (WAVE_FS, hier als Canvas 2D)  Töne frei
 *   smoke     ← KKA „Cel-Rauch“ (SMOKE_FS, hier als Canvas 2D)     Töne frei
 *   crowd     ← KKA „Schattenmenge“ (crowdTex)                      Randfarbe, Nähe, Einfrieren, Auflösen
 *   streaks, discs, mirrorLR ← GE Hilfsflächen
 *   analogClock ← AUFSTIEGSTRAUM „Stechuhr mit rasendem Zeiger“ (clock)
 *   segClock    ← KKA „Siebensegment-Uhr“ (clockTex)
 * Jede Funktion: (c, t, o) mit o = Parameter; alle Zeiten in Sekunden; nichts ist an einen Song gebunden.
 * Preset je Figur: Seez.CHAR[name] liefert col/hi/bg/ink/acc – z. B. Motifs.inkBlot(c, t, { col: Seez.CHAR.shift.oil }).
 */
(function (root) {
  'use strict';
  const S = root.Seez; if (!S) throw new Error('motifs.js braucht seez-core.js');
  const { clamp, lerp, ease, h2, vnoise, sst, off, drawSprite } = S;
  const W0 = 1920, H0 = 1080;

  // ---------- Schwarm: viele kleine Sprites fallen/steigen, sammeln sich optional in einem Punkt ----------
  // o.sprites: [sprite…] (Seez.sprite) – Streifen werden mit fps animiert; o.tint: Farbe (Silhouette) oder null (Original)
  function swarm(c, t, o = {}) {
    const { sprites, n = 300, tint = null, size = [40, 135], speed = [120, 540], dir = 1, spin = 1, fps = 9, conv = 0, to = [W0 / 2, H0 / 2], alpha = 1, seed = 0, W = W0, H = H0 } = o;
    if (!sprites || !sprites.length) return;
    for (let i = 0; i < n; i++) {
      const r = k => h2(i * 13 + k, seed), spr = sprites[i % sprites.length], sz = lerp(size[0], size[1], r(0)), sp = lerp(speed[0], speed[1], r(1));
      let x = r(2) * (W + 100) - 50, y = ((r(3) * (H + 300) + t * sp) % (H + 300)) - 150; if (dir < 0) y = H - y;
      let rot = ((r(4) - .5) * 1.2 + t * (r(5) - .5) * 3 * spin);
      if (conv > 0) { const k = ease(clamp(conv * (1.2 - r(6) * .4))); x = lerp(x, to[0], k); y = lerp(y, to[1], k); rot *= 1 - k; }
      const a = alpha * (conv > 0 ? 1 - clamp(conv * 1.1 - .2) : 1); if (a <= 0) continue;
      drawSprite(c, spr, Math.floor(t * fps + r(7) * 8), x, y, sz, { rot, tint, alpha: a });
    }
  }

  // ---------- Tintenklecks: spiegelsymmetrische Metaballs mit Rauschrand ----------
  // seed: anderer Klecks (z. B. Wortindex), breath: 0..1 (z. B. A.low(t)) bläht auf, inv: Klecks ausgespart statt gefüllt
  const INK = {};
  function inkBlot(c, t, o = {}) {
    const { col = '#36f57a', seed = 0, breath = 0, amt = 1, balls = 9, noise = .9, res = [480, 270], alpha = 1, inv = false, bg = null, x = 0, y = 0, w = W0, h = H0, sy = 1 } = o;
    const [rw, rh] = res, key = rw + 'x' + rh; const [cv, x2] = off('ink' + key, rw, rh); let id = INK[key]; if (!id) id = INK[key] = x2.createImageData(rw, rh);
    const B = []; for (let i = 0; i < balls; i++) { const r = k => h2(i * 7 + k, 42 + seed * 17); B.push({ x: .05 + r(0) * .4, y: .15 + r(1) * .7, r: .04 + r(2) * .09, w: .3 + r(3) * .8, p: r(4) * 6.28 }); }
    const n = parseInt(col.slice(1), 16), R = n >> 16 & 255, G = n >> 8 & 255, Bc = n & 255, d = id.data, a1 = amt * (1 + breath * .25);
    for (let yy = 0; yy < rh; yy++) {
      const ny = yy / rh;
      for (let xx = 0; xx < rw; xx++) {
        const nx = Math.abs(xx / rw - .5); let f = 0;
        for (const b of B) { const bx = .5 - (.5 - b.x - .05 * Math.sin(t * b.w + b.p + seed)), by = b.y + .06 * Math.cos(t * b.w * .8 + b.p); const dx = (nx - bx) * 1.78, dy = ny - by; f += b.r * b.r / (dx * dx + dy * dy + 1e-4); }
        f = f * a1 + (vnoise(nx * 18 + seed * 7, ny * 10 + t * .35, seed) - .5) * noise;
        let a = sst(1.0, 1.12, f); if (inv) a = 1 - a; const i = (yy * rw + xx) * 4; d[i] = R; d[i + 1] = G; d[i + 2] = Bc; d[i + 3] = a * 255;
      }
    }
    x2.putImageData(id, 0, 0);
    c.save(); if (bg) { c.fillStyle = bg; c.fillRect(x, y, w, h); } c.globalAlpha *= alpha; c.imageSmoothingEnabled = true;
    c.translate(x + w / 2, y + h / 2); c.scale(1 + breath * .04, (1 + breath * .04) * sy); c.drawImage(cv, -w / 2, -h / 2, w, h); c.restore();
  }

  // ---------- Ringe: konzentrische Ellipsen aus einigen Zentren, optional gespiegelt, Farbumschlag ab flipAt ----------
  function rings(c, t, o = {}) {
    const { col = '#36f57a', centers = 3, n = 6, speed = 230, span = 660, gap = 110, ellipse = .55, lw = 18, mirror = true, seed = 0, area = [260, 180, 560, 720], flipAt = null, flipCol = '#ff3c50', pts = null, W = W0, H = H0 } = o;
    c.save(); c.strokeStyle = flipAt != null && t >= flipAt ? flipCol : col;
    for (let p = 0; p < (pts ? pts.length : centers); p++) {
      const x = pts ? pts[p][0] : area[0] + h2(p * 5, seed) * area[2], y = pts ? pts[p][1] : area[1] + h2(p * 5 + 1, seed) * area[3];
      for (let k = 0; k < n; k++) { const r = ((t * speed + k * gap + p * 70) % span); c.globalAlpha = 1 - r / span; c.lineWidth = 2 + lw * (1 - r / span); c.beginPath(); c.ellipse(x, y, r, r * ellipse, 0, 0, 6.283); c.stroke(); }
    }
    c.restore(); if (mirror) mirrorLR(c);
  }
  // Einzelne Schockwelle (Tür knallt, Stempel schlägt): ein Ring ab t0
  function shock(c, t, t0, { x = W0 / 2, y = H0 / 2, col = '#fff', dur = .7, r1 = 900, lw = 30, ellipse = 1 } = {}) {
    const u = (t - t0) / dur; if (u < 0 || u > 1) return; const r = ease(u) * r1; c.save(); c.globalAlpha *= 1 - u; c.strokeStyle = col; c.lineWidth = lw * (1 - u) + 1; c.beginPath(); c.ellipse(x, y, r, r * ellipse, 0, 0, 6.283); c.stroke(); c.restore();
  }

  // ---------- Wellen: gestapelte Wogen mit Schaumkronen, auf Zweien ----------
  function waves(c, t, o = {}) {
    const { tones = ['#08122a', '#10213f', '#183058', '#1f3d6e'], foam = '#eef3ff', ink = '#05070a', level = .45, bands = 4, chop = .5, amp = 1, onTwos = true, x0 = 0, y0 = 0, w = W0, h = H0 } = o;
    const tt = onTwos ? Math.floor(t * 12) / 12 : t, step = 8;
    for (let i = 0; i < bands; i++) {
      const base = level - i * .16 + (bands - 1) * .16 * 0, dirn = i % 2 ? 1 : -1, pts = [];
      for (let px = -step; px <= w + step; px += step) { const u = px / w, xx = u * (2 + i * .7) + tt * (.25 + i * .08) * dirn; const sw = base * .55 + .07 * amp * Math.sin(xx * 3.1 * 2) + .04 * amp * Math.sin(xx * 7.3 * 2 + i) + chop * .06 * (vnoise(xx * 4, tt + i) - .5); pts.push([x0 + px, y0 + h * (1 - sw - (bands - 1 - i) * .02) + i * h * .09]); }
      c.beginPath(); c.moveTo(pts[0][0], y0 + h); for (const p of pts) c.lineTo(p[0], p[1]); c.lineTo(pts[pts.length - 1][0], y0 + h); c.closePath();
      c.fillStyle = tones[Math.min(i, tones.length - 1)]; c.fill(); c.lineWidth = 6; c.strokeStyle = ink; c.stroke();
      c.lineCap = 'round'; c.strokeStyle = foam;
      for (let k = 1; k < pts.length - 1; k++) { const v = vnoise(k * .35 + i * 9, Math.floor(tt * 3) + i); if (v < .5) continue; c.lineWidth = 4 + (v - .5) * 22; c.beginPath(); c.moveTo(pts[k][0], pts[k][1] + 3); c.lineTo(pts[k + 1][0], pts[k + 1][1] + 3); c.stroke(); if (v > .78) { c.lineWidth = 3; c.beginPath(); c.moveTo(pts[k][0], pts[k][1]); c.lineTo(pts[k][0] - 10, pts[k][1] - 14); c.stroke(); } }
    }
  }

  // ---------- Cel-Rauch: drei Töne mit Tuschekante, auf Zweien ----------
  function smoke(c, t, o = {}) {
    const { col = '#9aa3c0', ink = '#05070a', density = .5, x = 0, y = 0, w = W0, h = H0, rise = .12, scale = 3.2, alpha = 1, onTwos = true, seed = 0 } = o;
    const tt = onTwos ? Math.floor(t * 12) / 12 : t, rw = 240, rh = 135, [cv, x2] = off('smoke', rw, rh), id = x2.createImageData(rw, rh), d = id.data;
    const n = parseInt(col.slice(1), 16), R = n >> 16 & 255, G = n >> 8 & 255, B = n & 255, ni = parseInt(ink.slice(1), 16);
    for (let yy = 0; yy < rh; yy++) for (let xx = 0; xx < rw; xx++) {
      const u = xx / rw, v = yy / rh, p0 = u * scale, p1 = v * scale * .56 + tt * rise * scale;
      const q = vnoise(p0 * 1.7, p1 * 1.7 - tt * .1, seed); let m = vnoise(p0 + q, p1 + q, seed + 3) * .65 + vnoise(p0 * 2.3, p1 * 2.3, seed + 5) * .35;
      m = m * (.4 + .6 * (1 - Math.abs(u - .5) * 1.6)) * (v * 1.2) + density - .5;
      const s1 = m > .3, s2 = m > .4, s3 = m > .5, edge = Math.abs(m - .3) < .012 || Math.abs(m - .4) < .01, i = (yy * rw + xx) * 4;
      const k = s3 ? 1.15 : s2 ? .85 : .55; if (edge && s1 || edge && Math.abs(m - .3) < .012) { d[i] = ni >> 16 & 255; d[i + 1] = ni >> 8 & 255; d[i + 2] = ni & 255; d[i + 3] = 230; continue; }
      d[i] = Math.min(255, R * k); d[i + 1] = Math.min(255, G * k); d[i + 2] = Math.min(255, B * k); d[i + 3] = s1 ? 255 * (s3 ? .95 : s2 ? .8 : .6) : 0;
    }
    x2.putImageData(id, 0, 0); c.save(); c.globalAlpha *= alpha; c.imageSmoothingEnabled = false; c.drawImage(cv, x, y, w, h); c.restore();
  }

  // ---------- Schattenmenge: gesichtslose Silhouetten mit Randlicht ----------
  // approach 0..1 rückt näher (größer), freeze hält die Armposen an, dissolve 0..1 löst Figuren einzeln auf
  function crowd(c, t, o = {}) {
    const { n = 13, fill = '#05070a', rim = '#9b4dff', approach = 0, freeze = false, dissolve = 0, y = H0, x0 = -240, w = W0 + 480, seed = 7, fps = 12, lw = 5, sprites = null } = o;
    const frame = freeze ? 0 : Math.floor(t * fps / 2);
    for (let i = 0; i < n; i++) {
      const r = k => h2(i * 9 + k, seed), cx = x0 + (i + .5) / n * w + (r(0) - .5) * 60, s = (.75 + r(1) * .45) * (1 + approach * .8), bh = 520 * s, ph = (frame + Math.floor(r(2) * 4)) % 4, lean = (r(3) - .5) * .15 + (ph % 2 ? .05 : -.05);
      const a = 1 - clamp((dissolve - r(4) * .7) / .3); if (a <= 0) continue;
      c.save(); c.globalAlpha *= a; c.translate(cx, y);
      if (sprites) { const sp = sprites[i % sprites.length]; c.save(); c.shadowColor = rim; c.shadowBlur = 14; for (const d of [-1, 1]) drawSprite(c, sp, 0, d * lw * .8, 0, bh, { anchor: 'foot', tint: rim, rot: lean }); drawSprite(c, sp, 0, 0, -lw * .6, bh, { anchor: 'foot', tint: rim, rot: lean }); c.restore(); drawSprite(c, sp, 0, 0, 0, bh, { anchor: 'foot', tint: fill, rot: lean }); c.restore(); continue; }
      c.rotate(lean); c.fillStyle = fill; c.strokeStyle = rim; c.lineWidth = lw;
      c.beginPath(); c.ellipse(0, -bh * .88, 46 * s, 56 * s, 0, 0, 6.283); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-80 * s, -bh * .75); c.quadraticCurveTo(0, -bh * .82, 80 * s, -bh * .75); c.lineTo(70 * s, 0); c.lineTo(-70 * s, 0); c.closePath(); c.fill(); c.stroke();
      const up = [.2, .9, .5, 1.2][ph]; for (const sd of [-1, 1]) { c.beginPath(); c.lineWidth = 38 * s; c.strokeStyle = fill; c.lineCap = 'round'; c.moveTo(sd * 70 * s, -bh * .72); c.lineTo(sd * (110 + 40 * up) * s, -bh * (.72 + .28 * up * (sd > 0 ? 1 : .6))); c.stroke(); }
      c.restore();
    }
  }

  // ---------- Hilfsflächen ----------
  function streaks(c, t, { col = '#36f57a', n = 150, inten = 1, spin = .08, cx = W0 / 2, cy = H0 / 2 } = {}) {
    c.save(); c.translate(cx, cy); c.rotate(t * spin); c.strokeStyle = col; c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const r = k => h2(i * 11 + k, 3), a = r(0) * 6.283, r0 = 140 + r(1) * 420, len = (60 + r(2) * 520) * inten, ph = ((t * (1.2 + r(4) * 2) + r(5)) % 1), rr = r0 + ph * 500; c.globalAlpha = .25 + .75 * (1 - ph); c.lineWidth = 1 + r(3) * 6; c.beginPath(); c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); c.lineTo(Math.cos(a) * (rr + len), Math.sin(a) * (rr + len)); c.stroke(); }
    c.restore();
  }
  function discs(c, t, { col = '#36f57a', low = 0, n = 30, seed = 0, W = W0, H = H0 } = {}) {
    c.save(); for (let i = 0; i < n; i++) { const r = k => h2(i * 7 + k, seed), x = r(0) * W, y = r(1) * H, rad = (10 + r(2) * 70) * (1 + low * .4); c.globalAlpha = .9; c.beginPath(); c.arc(x + Math.sin(t + i) * 12, y + Math.cos(t * .8 + i) * 12, rad, 0, 6.283); if (r(3) > .55) { c.lineWidth = 3 + rad * .12; c.strokeStyle = col; c.stroke(); } else { c.fillStyle = col; c.fill(); } } c.restore();
  }
  // spiegelt die linke Bildhälfte nach rechts (in Leinwand-Pixeln, unabhängig von der aktuellen Skalierung)
  function mirrorLR(c) { const cw = c.canvas.width, ch = c.canvas.height; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(cw, 0); c.scale(-1, 1); c.drawImage(c.canvas, 0, 0, cw / 2, ch, 0, 0, cw / 2, ch); c.restore(); }

  // ---------- Familie „Zeit“ ----------
  // Analoguhr (Stechuhr-Look): hour fest, Minutenzeiger dreht mit speed (Umdrehungen/s), ab jump springt er weiter
  function analogClock(c, t, o = {}) {
    const { x = 1010, y = 165, r = 89, hour = 4.5, minute = null, speed = .02, col = '#f6c879', hand = '#f7d89b', face = '#081522', lw = 6, glow = 0, label = null } = o;
    c.save(); c.translate(x, y); if (glow) { c.shadowColor = col; c.shadowBlur = glow; }
    c.strokeStyle = col; c.lineWidth = lw; c.fillStyle = face; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.stroke(); c.shadowBlur = 0;
    c.lineCap = 'round'; for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6; c.lineWidth = lw * .5; c.beginPath(); c.moveTo(Math.sin(a) * r * .81, -Math.cos(a) * r * .81); c.lineTo(Math.sin(a) * r * .92, -Math.cos(a) * r * .92); c.stroke(); }
    const m = minute != null ? minute : (hour % 1) + t * speed; const ah = (Math.floor(hour) + m) * Math.PI / 6, am = m * Math.PI * 2;
    c.strokeStyle = hand; c.lineWidth = lw * 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(ah) * r * .5, -Math.cos(ah) * r * .5); c.stroke();
    c.lineWidth = lw * .7; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(am) * r * .75, -Math.cos(am) * r * .75); c.stroke();
    c.fillStyle = hand; c.beginPath(); c.arc(0, 0, lw, 0, 6.283); c.fill();
    if (label) S.txt(c, label, 0, r * .42, S.font(r * .16, 700, S.MONO), col, 'center');
    c.restore();
  }
  // Siebensegment-Uhr: text 'HH:MM', size = Ziffernhöhe; colon blinkt mit blink (Hz), glow in px
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' };
  function segClock(c, t, o = {}) {
    const { x = W0 / 2, y = H0 / 2, size = 420, text = '04:30', col = '#ff7a1a', dim = .07, glow = 40, blink = 1, alpha = 1, skew = 0 } = o;
    const T = size * .1, L = (size - 3 * T) / 2, dw = L + 2 * T, gap = T * 1.6, chars = text.split(''); let total = 0; for (const ch of chars) total += ch === ':' ? T * 3 : dw + gap; total -= gap;
    c.save(); c.globalAlpha *= alpha; c.translate(x - total / 2, y - size / 2); if (skew) c.transform(1, 0, -skew, 1, 0, 0); let ox = 0;
    for (const ch of chars) {
      if (ch === ':') { const on = !blink || Math.floor(t * blink * 2) % 2 === 0; c.fillStyle = on ? col : S.rgba(col, dim); c.shadowColor = col; c.shadowBlur = on ? glow : 0; c.fillRect(ox + T * .5, size * .3, T * 1.2, T * 1.2); c.fillRect(ox + T * .5, size * .62, T * 1.2, T * 1.2); ox += T * 3; continue; }
      const s = SEG[ch] || '', P = { a: [ox + T, 0, L, T], b: [ox + L + T, T, T, L], c: [ox + L + T, L + 2 * T, T, L], d: [ox + T, 2 * L + 2 * T, L, T], e: [ox, L + 2 * T, T, L], f: [ox, T, T, L], g: [ox + T, L + T, L, T] };
      for (const k in P) { const on = s.includes(k); c.fillStyle = on ? col : S.rgba(col, dim); c.shadowColor = col; c.shadowBlur = on ? glow : 0; c.fillRect(...P[k]); }
      ox += dw + gap;
    }
    c.restore();
  }

  root.Motifs = { swarm, inkBlot, rings, shock, waves, smoke, crowd, streaks, discs, mirrorLR, analogClock, segClock };
})(typeof window !== 'undefined' ? window : globalThis);
