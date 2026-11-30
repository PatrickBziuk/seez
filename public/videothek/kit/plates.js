/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* plates.js — Familie „Bildplatten und Kamera“ (braucht seez-core.js).
 *
 * Ein Muster für viele Szenen: feste Bildplatte(n) + Kamerakurve + ein Effekt. Platte = Bild oder Funktion (c, t) => …
 *   cover / cam     ← KKA Etage „Vier-Set-Baukasten“ (Platten, Nahaufnahmen nur über Ausschnitt), Ken Burns aller Videos
 *   multiplane      ← FCK SUNO „Multiplane-Push durch drei Ebenen“ (labBuild): Ebenen mit Tiefe, Kamera-Push, Weißblitz
 *   windowRide      ← KKA Platz „Fahrt am Fenster“ (train): Nacht zieht vorbei, Säulen, Spiegelung im Glas
 *   lightSweep      ← KKA Platz „Spiegel mit rotem Licht“ (mirror): Lichtband wandert über die Platte, schwaches Spiegelbild
 *   breathe         ← KKA Platz „Haltebild-Outro“ (snow): ruhiges Bild, atmet, zuckt auf Schlägen
 *   globe           ← BIC „Schneekugel voller Sand“: Welt in der Kugel, Schütteln, Riss
 *   pov             ← KKA „POV-Rausch“ (pov): Schwanken, Doppelsicht, Tunnelunschärfe, Lidschlag
 * Kamera-Schlüssel: keys = [[t, zoom, fx, fy, rot?]] – fx/fy = Bildmitte als Bruchteil der Platte; zwischen den Schlüsseln mit ease.
 */
(function (root) {
  'use strict';
  const S = root.Seez; if (!S) throw new Error('plates.js braucht seez-core.js');
  const { clamp, lerp, ease, sst, h2, rgba, off, drawSprite } = S;
  const W0 = 1920, H0 = 1080;
  const dims = img => img.fw ? [img.fw, img.fh, img.src] : [img.width, img.height, img];

  // Platte füllend zeichnen; zoom ≥ 1, fx/fy = Bildpunkt, der in die Mitte soll (Bruchteil), rot in Bogenmaß
  function cover(c, img, { zoom = 1, fx = .5, fy = .5, rot = 0, x = 0, y = 0, w = W0, h = H0, alpha = 1, filter = null } = {}) {
    if (typeof img === 'function') { c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.scale(zoom, zoom); c.translate(-W0 * fx, -H0 * fy); img(c); c.restore(); return; }
    const [iw, ih, src] = dims(img), s = Math.max(w / iw, h / ih) * zoom; let ox = w / 2 - iw * s * fx, oy = h / 2 - ih * s * fy;
    ox = Math.min(0, Math.max(w - iw * s, ox)); oy = Math.min(0, Math.max(h - ih * s, oy));
    c.save(); c.globalAlpha *= alpha; if (filter) c.filter = filter; c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.translate(-w / 2, -h / 2); c.drawImage(src, 0, 0, iw, ih, ox, oy, iw * s, ih * s); c.restore();
  }
  function camAt(keys, t) {
    if (!keys || !keys.length) return [1, .5, .5, 0]; if (t <= keys[0][0]) return keys[0].slice(1); const L = keys[keys.length - 1]; if (t >= L[0]) return L.slice(1);
    let i = 0; while (keys[i + 1][0] < t) i++; const a = keys[i], b = keys[i + 1], u = ease((t - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u), lerp(a[4] || 0, b[4] || 0, u)];
  }
  // Kamera über einer Platte; shake = Wackeln (px), z. B. A.pulse(t)*12
  function cam(c, t, img, o = {}) { const [zoom, fx, fy, rot] = camAt(o.keys, t), f = Math.floor(t * 30), sh = o.shake || 0; c.save(); c.translate((h2(f, 3) - .5) * sh * 2, (h2(f, 4) - .5) * sh * 2); cover(c, img, { zoom, fx, fy, rot, ...o.draw }); c.restore(); }

  // Multiplane: layers = [{ img, depth (0 = fern, 1 = nah), fx?, fy?, scale? }]; push 0..1 fährt hinein, nahe Ebenen wachsen schneller
  function multiplane(c, t, o = {}) {
    const { layers = [], push = 0, drift = [0, 0], flash = 0, speedlines = 0, col = '#fff' } = o;
    for (const L of layers) { const d = L.depth || 0, z = (L.scale || 1) * (1 + push * (.15 + d * 1.6)); const dx = drift[0] * d, dy = drift[1] * d;
      if (typeof L.img === 'function') { c.save(); c.translate(W0 / 2 + dx, H0 / 2 + dy); c.scale(z, z); c.translate(-W0 / 2, -H0 / 2); L.img(c, t); c.restore(); }
      else if (L.img.fw && L.fit !== 'cover') { c.save(); c.translate(W0 / 2 + dx, H0 / 2 + dy); c.scale(z, z); drawSprite(c, L.img, 0, ((L.fx ?? .5) - .5) * W0, ((L.fy ?? .95) - .5) * H0, (L.h || 800), { anchor: 'foot' }); c.restore(); }
      else cover(c, L.img, { zoom: z, fx: (L.fx ?? .5) - dx / W0, fy: (L.fy ?? .5) - dy / H0 }); }
    if (speedlines > 0) { c.save(); c.globalAlpha = speedlines; c.strokeStyle = col; const f = Math.floor(t * 12); for (let i = 0; i < 70; i++) { const a = h2(i, f) * 6.283, r0 = 300 + h2(i + 1, f) * 320; c.lineWidth = 2 + h2(i + 2, f) * 5; c.beginPath(); c.moveTo(W0 / 2 + Math.cos(a) * r0, H0 / 2 + Math.sin(a) * r0); c.lineTo(W0 / 2 + Math.cos(a) * 1400, H0 / 2 + Math.sin(a) * 1400); c.stroke(); } c.restore(); }
    S.flash(c, flash, '#fff');
  }

  // Fahrt am Fenster: draußen Nacht mit Lichtern (Parallaxe), Säulen ziehen vorbei, Spiegelung (Sprite) im Glas
  function windowRide(c, t, o = {}) {
    const { speed = 1, sky = '#070b14', lights = ['#ffcf7a', '#7ad0ff', '#ff6a5a'], pillar = '#05070a', frame = '#0d1118', reflect = null, reflectAlpha = .22, rx = W0 * .62, rh = 760, rain = 0, outside = null, seed = 2 } = o;
    c.fillStyle = sky; c.fillRect(0, 0, W0, H0); if (outside) outside(c, t);
    for (const [depth, n, size] of [[.2, 40, 3], [.5, 30, 6], [1, 18, 10]]) for (let i = 0; i < n; i++) { const x = ((h2(i, seed + depth * 10) * W0 * 1.5 - t * 380 * depth * speed) % (W0 * 1.5) + W0 * 1.5) % (W0 * 1.5) - W0 * .25, y = H0 * (.35 + h2(i + 7, seed) * .45); c.fillStyle = rgba(lights[i % lights.length], .5 + .4 * depth); c.beginPath(); c.ellipse(x, y, size * (1 + speed * 2.5 * depth), size, 0, 0, 6.283); c.fill(); }
    if (reflect) { c.save(); c.globalAlpha = reflectAlpha; c.globalCompositeOperation = 'screen'; drawSprite(c, reflect, 0, rx, H0 * .95, rh, { anchor: 'foot' }); c.restore(); }
    if (rain > 0) { c.strokeStyle = 'rgba(200,220,255,.35)'; c.lineWidth = 2; for (let i = 0; i < 120 * rain; i++) { const x = h2(i, 5) * W0, y = (h2(i, 6) * H0 + t * 120 * (1 + h2(i, 7))) % H0; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 30 * speed, y + 6); c.stroke(); } }
    const gap = 900; for (let k = -1; k < 4; k++) { const x = ((k * gap - t * 1400 * speed) % (gap * 3) + gap * 3) % (gap * 3) - gap; c.fillStyle = pillar; c.fillRect(x, 0, 140, H0); }
    c.fillStyle = frame; c.fillRect(0, 0, W0, 70); c.fillRect(0, H0 - 120, W0, 120);
  }

  // Lichtband (z. B. rot) wandert über die Platte; pos 0..1; reflect = schwaches Spiegelbild (Sprite) im Licht
  function lightSweep(c, t, img, o = {}) {
    const { col = '#ff2a3c', pos = (Math.sin(t * .5) + 1) / 2, width = 520, strength = .55, reflect = null, reflectAt = [W0 / 2, H0 * .8, 600], darken = .45, zoom = 1.05 } = o;
    cover(c, img, { zoom }); c.fillStyle = `rgba(0,0,0,${darken})`; c.fillRect(0, 0, W0, H0);
    const x = lerp(-width, W0 + width, pos); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(x - width, 0, x + width, 0); g.addColorStop(0, rgba(col, 0)); g.addColorStop(.5, rgba(col, strength)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(0, 0, W0, H0); c.restore();
    if (reflect) { c.save(); c.beginPath(); c.rect(x - width, 0, width * 2, H0); c.clip(); c.globalAlpha = .18 * strength / .55; drawSprite(c, reflect, 0, reflectAt[0], reflectAt[1], reflectAt[2], { tint: col }); c.restore(); }
  }

  // Haltebild: atmet (zoom), zuckt auf Schlägen (twitch), optional Schnee/Staub
  function breathe(c, t, img, o = {}) { const { amt = .015, period = 6, twitch = 0, snow = 0, fx = .5, fy = .5 } = o; const z = 1.03 + amt * Math.sin(t * 6.283 / period), f = Math.floor(t * 30);
    cover(c, img, { zoom: z + twitch * .02, fx: fx + (h2(f, 1) - .5) * .006 * twitch, fy });
    if (snow > 0) { c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 160 * snow; i++) { const x = (h2(i, 1) * W0 + Math.sin(t + i) * 30) % W0, y = (h2(i, 2) * H0 + t * (30 + h2(i, 3) * 50)) % H0; c.beginPath(); c.arc(x, y, 1 + h2(i, 4) * 2.5, 0, 6.283); c.fill(); } } }

  // Schneekugel: inner(c, t) zeichnet die Welt; shakeAt = Zeitpunkt des Schüttelns; crack 0..1
  function globe(c, t, o = {}) {
    const { inner = null, x = W0 / 2, y = 500, r = 360, shakeAt = null, crack = 0, flakes = '#f2d9a8', base = '#2a2018', glass = 'rgba(255,255,255,.12)' } = o; const sh = shakeAt != null && t >= shakeAt ? Math.exp(-(t - shakeAt) * 2) : 0, wob = Math.sin(t * 30) * sh * 18;
    c.save(); c.translate(wob, 0); c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.283); c.clip(); if (inner) { c.translate(x - W0 / 2, y - H0 / 2); inner(c, t); c.translate(-(x - W0 / 2), -(y - H0 / 2)); }
    for (let i = 0; i < 220; i++) { const a = h2(i, 1) * 6.283, rr = Math.sqrt(h2(i, 2)) * r, settle = shakeAt != null && t >= shakeAt ? clamp((t - shakeAt) / 4) : 1, px = x + Math.cos(a + (1 - settle) * t * 3) * rr * (1 - settle * .2), py = lerp(y - r + h2(i, 3) * r * 2, y + r - 20 - h2(i, 4) * 40, settle); c.fillStyle = flakes; c.beginPath(); c.arc(px, py, 2 + h2(i, 5) * 3, 0, 6.283); c.fill(); }
    c.restore(); c.fillStyle = glass; c.beginPath(); c.ellipse(x - r * .35, y - r * .4, r * .25, r * .12, -.6, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.stroke();
    c.fillStyle = base; c.beginPath(); c.moveTo(x - r * .8, y + r * .75); c.lineTo(x + r * .8, y + r * .75); c.lineTo(x + r * .95, y + r * 1.15); c.lineTo(x - r * .95, y + r * 1.15); c.closePath(); c.fill();
    if (crack > 0) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); let px = x + r * .3, py = y - r * .7; c.moveTo(px, py); for (let k = 1; k <= Math.floor(12 * crack); k++) { px += (h2(k, 9) - .3) * 60; py += 40 + h2(k, 10) * 30; c.lineTo(px, py); } c.stroke(); }
    c.restore();
  }

  // POV-Rausch: draw(c, t) zeichnet die Sicht; amt 0..1 = Rauschgrad; blink = Zeitpunkte für Lidschlag
  function pov(c, t, o = {}) {
    const { draw, amt = .5, blink = [], tint = '#000' } = o; if (!draw) return; const [cv, x2] = off('pov', W0, H0); x2.clearRect(0, 0, W0, H0); draw(x2, t);
    const sx = Math.sin(t * 1.3) * 30 * amt, sy = Math.sin(t * .9 + 1) * 18 * amt, rot = Math.sin(t * .7) * .03 * amt, dbl = 40 * amt * (.6 + .4 * Math.sin(t * 2.1));
    c.save(); c.translate(W0 / 2 + sx, H0 / 2 + sy); c.rotate(rot); c.translate(-W0 / 2, -H0 / 2); c.drawImage(cv, 0, 0); c.globalAlpha = .45 * amt; c.drawImage(cv, dbl, dbl * .3); c.restore();
    if (amt > .05) { c.save(); c.filter = `blur(${(8 * amt).toFixed(1)}px)`; c.globalAlpha = amt; const m = c.createRadialGradient(W0 / 2, H0 / 2, H0 * .25, W0 / 2, H0 / 2, H0 * .8); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,.85)'); c.filter = 'none'; c.fillStyle = m; c.fillRect(0, 0, W0, H0); c.restore(); }
    for (const b of blink) { const u = (t - b) / .35; if (u < 0 || u > 1) continue; const k = Math.sin(u * Math.PI); c.fillStyle = tint; c.fillRect(0, 0, W0, H0 / 2 * k); c.fillRect(0, H0 - H0 / 2 * k, W0, H0 / 2 * k); }
  }


  // Kachel-Puzzle (TA tile_puzzle): n×n Kacheln fliegen zum Bild zusammen; k 0..1 (1 = fertig), seed = Flugbahnen
  function tiles(c, t, img, o = {}) {
    const { n = 7, k = 1, seed = 4, gap = 4, spin = 1.2, x = 0, y = 0, w = W0, h = H0 } = o; const [cv, x2] = off('tiles', W0, H0); x2.clearRect(0, 0, W0, H0); cover(x2, img, o.cover || {});
    const tw = w / n, th = h / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = q => h2(i * 31 + j * 7 + q, seed), u = ease(clamp(k * 1.6 - r(0) * .6)); if (u <= 0) continue;
      const fx = x + i * tw, fy = y + j * th, sx = lerp((r(1) - .5) * W0 * 2 + W0 / 2, fx, u), sy = lerp((r(2) - .5) * H0 * 2 + H0 / 2, fy, u), rot = (1 - u) * (r(3) - .5) * 6 * spin;
      c.save(); c.globalAlpha *= clamp(u * 2); c.translate(sx + tw / 2, sy + th / 2); c.rotate(rot); c.drawImage(cv, i * W0 / n, j * H0 / n, W0 / n, H0 / n, -tw / 2 + gap / 2, -th / 2 + gap / 2, tw - gap, th - gap); c.restore(); }
  }
  root.Plates = { cover, camAt, cam, multiplane, windowRide, lightSweep, breathe, globe, pov, tiles };
})(typeof window !== 'undefined' ? window : globalThis);
