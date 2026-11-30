/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* nachtfahrt.js — Familie „Nachtfahrt“ (aus ABBLENDLICHT, LUME, 2026-11-23). Braucht seez-core.js; poses.js nur für Figurenbilder.
 *
 * Eine ruhige Heimfahrt bei Nacht als Baukasten. Licht entscheidet, was existiert: Abblendlicht, Fernlicht, Laternen,
 * Rücklicht, das eigene Licht der Figur. Jede Funktion (c, t, o) zeichnet ein 1920×1080-Bild nur aus t (kein Zufall außer Seez.h2).
 * Liedzeilen kommen als { words:[{w,s,e}] } (Seez.lyrics), Farben aus Seez.CHAR[figur] (o.C), Figur über Sprites (Poses.load).
 *
 *   road(c,t,o)    Lichtkegel-Straße: Wörter als Fahrbahnschrift, nur im Abblendlicht lesbar; Leitpfosten, Laternen, Regen,
 *                  Fernlicht (high), durchgezogene Linie (solid, hum), Gegenverkehr, Figuren im Kegel, Morgendämmerung (dawn),
 *                  Rückansicht mit Rücklicht (light:'tail'), Kontrollleuchte (indicator)
 *   eta(c,t,o)     Navi mit zwei Ankunftszeiten: die Fahrt kommt pünktlich, „ich“ später; Route, Questmarker am Ziel, HUD-Fassung
 *   tear(c,t,o)    Tränenlinse: Nahaufnahme Auge, eine Träne bildet sich und spiegelt die vorbeiziehenden Lichter kopfüber
 *   radio(c,t,o)   Autoradio: Senderskala mit Nadel, Rauschen, Punktmatrix-Laufschrift (Wort für Wort), Stereo-Lampe beim Einrasten
 *   anchor(c,t,o)  Anker und Ufer: Schnitt durch das Wasser, ihr Licht als Anker hält fremde Boote, das Ufer bleibt dunkel; Lösen
 *   mirror(c,t,o)  Rückspiegel: hinter uns liegen die Wörter in Spiegelschrift; Spiegel kippt aufs Gesicht, dreht sich lesbar
 *   fog(c,t,o)     Beschlagene Scheibe: Fingerschrift legt die Nacht frei, Tropfen laufen, der Beschlag kehrt zurück
 *   hold(c,t,o)    Halte-Prompt: „HALTEN“-Ring zittert und bricht, Werte (Nähe, Worte, Blicke) fallen mit Schadensbalken
 *   vial(c,t,o)    Flakon-Pegel: das Amulett gibt Licht in Tropfen an andere ab, bis Restlicht bleibt; „Brennen“ = Überlast
 *   sweep(c,t,o)   Scherben aufkehren: Besenstriche auf Schlägen, Wörter in einzelnen Scherben, gespiegeltes Gesicht in Bruchstücken
 *   passing(c,t,o) Porträt im Vorbeifahren (Variante von Plates.lightSweep: Lichtband nur auf der Figur, Bokeh, Brillenglanz)
 *   person(c,x,y,h,o) neutrale Silhouette („du“, „die andern“) – nie ein Gesicht
 *
 * API mit Beispielen: rows/nachtfahrt.NOTES.md. Galerie: rows/nachtfahrt.rows.js.
 */
(function (root) {
  'use strict';
  const S = root.Seez; if (!S) throw new Error('nachtfahrt.js braucht seez-core.js');
  const { clamp, lerp, ease, sst, h2, vnoise } = S;
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const DIN = '"DIN Condensed", "DIN Alternate", "Avenir Next Condensed", "Arial Narrow", sans-serif';
  const HAND = '"Bradley Hand", "Noteworthy", "Marker Felt", cursive';
  const UI = '"Avenir Next", "Helvetica Neue", Arial, sans-serif';
  const SERIF = 'Baskerville, "Times New Roman", serif';

  // ---------- Farbe ----------
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mix = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(u))).toString(16).padStart(2, '0')).join(''); };
  const ra = (h, a) => S.rgba(h, clamp(a));
  // Palette der Fahrt aus der Figurenpalette; alles überschreibbar (o.pal)
  function PAL(C, o) {
    C = C || S.CHAR.lume;
    return Object.assign({ night: '#04050b', sky: '#070914', ink: C.ink, col: C.col, hi: C.hi, acc: C.acc, gold: '#ffcf6b', sodium: '#ffa63d',
      beam: '#fff1d2', cyan: '#8fe9ff', red: '#ff3b30', paint: '#efeadf', yellow: '#f2c230', low: '#46e07a', high: '#3d7bff' }, o || {});
  }
  const val = (v, t, d = 0) => typeof v === 'function' ? v(t) : (v == null ? d : v);
  const upper = s => s.replace(/[„“"‚‘]/g, '').toLocaleUpperCase('de');
  const bare = s => s.replace(/[.,!?;:„“"‚‘]/g, '');
  function glow(c, x, y, r, col, a) { if (a <= 0 || r <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, ra(col, a)); g.addColorStop(.35, ra(col, a * .35)); g.addColorStop(1, ra(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  // gemeinsamer Dunkel-Hintergrund mit Bokeh (Lichter draußen, die vorbeiziehen)
  function bokeh(c, t, o = {}) {
    const { n = 26, speed = 1, cols = ['#ffa63d', '#fff1d2', '#8fe9ff', '#ff6a5a'], alpha = .5, y0 = 0, y1 = H, seed = 7, size = 1, dir = -1 } = o;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const sp = (.35 + h2(i, seed) * .9) * speed, r = (18 + h2(i, seed + 1) * 90) * size, span = W + 4 * r;
      const x = ((h2(i, seed + 2) * span + dir * t * sp * 260) % span + span) % span - 2 * r, y = lerp(y0, y1, h2(i, seed + 3));
      const a = alpha * (.25 + .75 * h2(i, seed + 4)) * (.75 + .25 * Math.sin(t * 1.3 + i));
      const g = c.createRadialGradient(x, y, r * .55, x, y, r); const col = cols[i % cols.length];
      g.addColorStop(0, ra(col, a * .55)); g.addColorStop(.85, ra(col, a * .35)); g.addColorStop(1, ra(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    c.restore();
  }

  // ---------- Silhouette (neutral, ohne Gesicht) ----------
  function person(c, x, y, h, o = {}) {
    const { lean = 0, col = '#05060a', rim = null, rimA = .5, alpha = 1, seated = false, flip = false } = o;
    c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.rotate(lean); if (flip) c.scale(-1, 1);
    const path = () => { c.beginPath(); c.ellipse(0, -h * .905, h * .058, h * .072, 0, 0, TAU);
      const side = sd => { const k = sd; c.lineTo(k * h * .028, -h * .835); c.quadraticCurveTo(k * h * .04, -h * .80, k * h * .115, -h * .79); c.quadraticCurveTo(k * h * .15, -h * .77, k * h * .148, -h * .70);
        if (seated) { c.lineTo(k * h * .14, -h * .55); c.quadraticCurveTo(k * h * .13, -h * .50, k * h * .17, -h * .47); c.lineTo(k * h * .17, -h * .43); c.lineTo(0, -h * .43); return; }
        c.lineTo(k * h * .16, -h * .50); c.quadraticCurveTo(k * h * .162, -h * .47, k * h * .145, -h * .47); c.lineTo(k * h * .118, -h * .62); c.lineTo(k * h * .11, -h * .49);
        c.lineTo(k * h * .085, -h * .03); c.lineTo(k * h * .10, 0); c.lineTo(k * h * .015, 0); c.lineTo(k * h * .02, -h * .40); c.lineTo(0, -h * .44); };
      c.moveTo(0, -h * .835); side(-1); c.closePath(); c.moveTo(0, -h * .835); side(1); c.closePath(); };
    path(); c.fillStyle = col; c.fill('nonzero');
    if (rim) { c.save(); path(); c.clip(); c.beginPath(); c.rect(h * .02, -h * 1.1, h, h * 1.2); c.clip(); path(); c.lineWidth = h * .014; c.strokeStyle = ra(rim, rimA); c.shadowColor = rim; c.shadowBlur = h * .02; c.stroke(); c.restore(); }
    c.restore();
  }

  // =====================================================================================================
  // 1 · road — Lichtkegel-Straße
  // =====================================================================================================
  const TEX = {};
  function asphalt(seed) {
    return TEX['a' + seed] || (TEX['a' + seed] = S.canvas(256, 1024, (x, w, h) => {
      const id = x.createImageData(w, h), d = id.data;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, n = h2(i + seed * 977, j) * .5 + vnoise(i / 7, j / 7, seed) * .5, v = 34 + n * 38; d[k] = v; d[k + 1] = v; d[k + 2] = v * 1.07; d[k + 3] = 255; }
      x.putImageData(id, 0, 0);
      for (let p = 0; p < 26; p++) { x.fillStyle = `rgba(8,8,12,${.25 + h2(p, seed) * .35})`; x.fillRect(h2(p, 1) * w, h2(p, 2) * h, 6 + h2(p, 3) * 120, 2 + h2(p, 4) * 10); }
      for (let p = 0; p < 40; p++) { x.fillStyle = `rgba(120,125,140,${.08 + h2(p, seed + 5) * .1})`; x.fillRect(h2(p, 6) * w, h2(p, 7) * h, 30 + h2(p, 8) * 140, 1 + h2(p, 9) * 3); }   // nasse Glanzflecken
    }));
  }
  function markTex(txt, col, seed = 1) {
    const key = 'm' + txt + col; if (TEX[key]) return TEX[key];
    const fs = 340, m = S.canvas(4, 4).getContext('2d'); m.font = `700 ${fs}px ${DIN}`; const me = m.measureText(txt);
    const asc = Math.ceil(me.actualBoundingBoxAscent || fs * .72), dsc = Math.ceil(me.actualBoundingBoxDescent || 0), tw = Math.ceil(me.width) + 24, th = asc + dsc + 20;
    return TEX[key] = S.canvas(tw, th, (x, w, h) => {
      x.font = `700 ${fs}px ${DIN}`; x.fillStyle = col; x.textBaseline = 'alphabetic'; x.fillText(txt, 12, asc + 10);
      x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 1300; i++) { const r = .6 + h2(i, seed + 1) * 2.2; x.fillStyle = `rgba(0,0,0,${.15 + h2(i, seed) * .5})`; x.beginPath(); x.arc(h2(i, seed + 2) * w, h2(i, seed + 3) * h, r, 0, 6.283); x.fill(); }
    });
  }
  // Lichtverteilung eines Abblendlichts (rechts weiter als links) bis Fernlicht; x quer zur Fahrtrichtung (m, rechts +), z voraus (m)
  function beamI(x, z, high = 0) {
    if (z < .8) return 0;
    const near = sst(1.0, 4.5, z), left = -1.0 - lerp(.38, .5, high) * z, right = 1.0 + .6 * z, soft = 1.4 + .09 * z;
    const lat = sst(left - soft, left + soft * .4, x) * (1 - sst(right - soft * .4, right + soft, x));
    const asym = sst(-1.5, 2.5, x), reach = lerp(lerp(30, 56, asym), 150, high), far = 1 - sst(reach * .42, reach, z);
    const hot = 1 + .7 * Math.exp(-Math.pow((x - .5) / (1.2 + .05 * z), 2)) * Math.exp(-Math.pow((z - lerp(12, 34, high)) / lerp(12, 45, high), 2));
    return lat * near * far * hot / (1 + z * .01);
  }
  function tailI(x, z) { if (z < .5) return 0; return sst(.5, 2, z) * (1 - sst(8, 26, z)) * (1 - sst(1.5 + .5 * z, 3 + .9 * z, Math.abs(x))); }

  function road(c, t, o = {}) {
    const P = PAL(o.C, o.pal), q = Object.assign({ speed: 14, z0: 0, lead: 11, high: 0, power: 1, solid: 0, hum: 0, rain: .35, dawn: 0, posts: 1, lamps: 0, words: [], emph: [],
      hits: [], hood: 1, indicator: 0, oncoming: [], figures: [], curve: .6, camH: 2.2, horizon: 410, f: 1150, lane: 1.75, sway: 1, breath: 0, seed: 1, light: 'low',
      amb: .05, haze: 1, markLen: [2.6, 8], markW: 3.0, lampEvery: 34, stars: 1 }, o);
    const cz = q.cz || (tt => q.z0 + tt * q.speed), camZ = cz(t), fl = q.f, dawn = q.dawn;
    const hz = q.horizon + Math.sin(t * 1.3) * 2.2 * q.sway + Math.sin(t * 7.1) * .6 * q.sway;
    const bend = q.curve * .0011 * Math.sin(camZ * .0045 + q.seed), off = z => bend * z * z;
    const sx = (X, z) => W / 2 + fl * (X - q.lane + off(z)) / z, sy = z => hz + fl * q.camH / z, syH = (z, hm) => hz + fl * (q.camH - hm) / z;
    const xc = (X, z) => X - q.lane + off(z);
    const tail = q.light === 'tail', pw = q.power;
    const lampZ0 = 9, lampOn = q.lamps > 0;
    const lampI = (X, zr) => { if (!lampOn) return 0; const za = zr + camZ, k = Math.round((za - lampZ0) / q.lampEvery), dz = za - (lampZ0 + k * q.lampEvery), dx = X - 4.2; return q.lamps * Math.exp(-(dz * dz) / 70 - (dx * dx) / 30); };
    const light = (X, z) => (tail ? tailI(xc(X, z), z) : beamI(xc(X, z), z, q.high)) * pw + lampI(X, z) * .75;

    // Himmel
    const skyTop = mix(mix('#020309', '#06070f', .5), '#1f2a52', dawn), skyLow = mix(lampOn ? '#1a1310' : '#0a0c18', '#f0a27a', dawn);
    let g = c.createLinearGradient(0, 0, 0, hz + 4); g.addColorStop(0, skyTop); g.addColorStop(1, skyLow); c.fillStyle = g; c.fillRect(0, 0, W, hz + 4);
    if (q.stars && dawn < .9) for (let i = 0; i < 70; i++) { const a = (1 - dawn) * .35 * h2(i, 9) * (.6 + .4 * Math.sin(t * 2 + i)); c.fillStyle = `rgba(220,225,255,${a.toFixed(3)})`; c.fillRect(h2(i, 3) * W, h2(i, 4) * hz * .8, 2, 2); }
    if (dawn > 0) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, W * .62, hz + 10, 900, '#ffb27a', .35 * dawn); c.restore(); }
    // Hügelkette
    c.fillStyle = mix(mix('#06070c', '#0e0f18', lampOn ? 1 : 0), '#3a3350', dawn * .8); c.beginPath(); c.moveTo(0, hz + 2);
    for (let x = 0; x <= W; x += 24) c.lineTo(x, hz + 2 - 8 - 34 * vnoise(x / 210 + q.seed * 3, .5, q.seed) - 22 * vnoise(x / 70, 1.5, q.seed + 1)); c.lineTo(W, hz + 2); c.closePath(); c.fill();
    if (lampOn) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, W * .5, hz, 1100, P.sodium, .12 * q.lamps * (1 - dawn)); c.restore(); }

    // Ebene „beleuchtet“: Straße, Markierungen, Wörter
    const [Lc, L] = S.off('nf.road.L'); L.clearRect(0, 0, W, H);
    const zs = []; for (let y = H + 6; y > hz + .5; y -= (y > hz + 60 ? 3 : 1.5)) { const z = fl * q.camH / (y - hz); if (z > 460) break; zs.push(z); } zs.push(460);
    const tex = asphalt(q.seed);
    // Bankett
    for (let k = zs.length - 2; k >= 0; k--) { const za = zs[k], zb = zs[k + 1], ya = sy(za), yb = sy(zb); if (yb > H) continue;
      const v = vnoise((za + camZ) * .35, 0, 5); L.fillStyle = mix(mix('#20241d', '#2b2a22', v), '#4a4a52', dawn * .25); L.fillRect(0, yb, W, ya - yb + 1); }
    // Asphalt im Straßenumriss
    L.save(); L.beginPath(); for (let k = 0; k < zs.length; k++) { const z = zs[k]; L.lineTo(sx(-3.9, z), sy(z)); } for (let k = zs.length - 1; k >= 0; k--) { const z = zs[k]; L.lineTo(sx(3.9, z), sy(z)); } L.closePath(); L.clip();
    for (let k = zs.length - 2; k >= 0; k--) { const za = zs[k], zb = zs[k + 1], ya = sy(za), yb = sy(zb); if (yb > H) continue; const zm = (za + zb) / 2;
      const x1 = Math.min(sx(-3.9, za), sx(-3.9, zb)), x2 = Math.max(sx(3.9, za), sx(3.9, zb)), sY = (((zm + camZ) * 7) % 1024 + 1024) % 1024;
      L.drawImage(tex, 0, Math.floor(sY), 256, 1, x1, yb, x2 - x1, ya - yb + 1); }
    L.restore();
    // Markierungsband X1..X2 von zA bis zB
    const band = (X1, X2, zA, zB, col, n = 8) => { zA = Math.max(zA, 1.3); if (zB <= zA) return; L.fillStyle = col; L.beginPath();
      for (let i = 0; i <= n; i++) { const z = lerp(zA, zB, i / n); L.lineTo(sx(X1, z), sy(z)); } for (let i = n; i >= 0; i--) { const z = lerp(zA, zB, i / n); L.lineTo(sx(X2, z), sy(z)); } L.closePath(); L.fill(); };
    band(3.38, 3.5, 1.3, 420, P.paint, 60); band(-3.5, -3.38, 1.3, 420, P.paint, 60);
    // Mittelleitlinie 6 m / 12 m; durchgezogen, soweit „solid“ sie nach vorn gemalt hat
    const solidTo = q.solid > 0 ? 1.3 + ease(clamp(q.solid)) * 300 : 0;
    if (solidTo > 1.3) band(-.07, .07, 1.3, solidTo, P.paint, 40);
    for (let m = Math.floor((camZ - 20) / 18); m * 18 - camZ < 420; m++) { const a = m * 18 - camZ, b = a + 6; if (b < 1.3) continue; const a2 = Math.max(a, solidTo); if (b > a2) band(-.07, .07, a2, b, P.paint, 4); }
    // Fahrbahnschrift
    const words = q.words || [], E = new Set((q.emph || []).map(w => bare(w).toLowerCase()));
    for (let i = 0; i < words.length; i++) {
      const w = words[i], zr = cz(w.s) + q.lead - camZ; if (zr < -8 || zr > 170) continue; if (q.appear === 'pass' && t < w.s) continue;
      const nx = words[i + 1], pv = words[i - 1], gN = nx ? cz(nx.s) - cz(w.s) : 1e3, gP = pv ? cz(w.s) - cz(pv.s) : 1e3, g = Math.min(gN, gP), len = clamp(g > 900 ? q.markLen[1] : g * .84, q.markLen[0], q.markLen[1]);
      const isE = E.has(bare(w.w).toLowerCase()), txt = upper(bare(w.w)); if (!txt) continue;
      const tx = markTex(txt, isE ? P.yellow : P.paint, i + 3), asp = tx.width / tx.height;
      const wid = Math.min(q.markW * (isE ? 1.12 : 1), Math.max(1.1, len * asp * .34));
      const zN = zr - Math.min(len / 2, gP * .46), zF = zr + Math.min(len / 2, gN * .46), N = clamp(Math.ceil((sy(Math.max(zN, 1.25)) - sy(zF)) / 2.5), 8, 160);
      for (let s = 0; s < N; s++) { const za = lerp(zF, zN, s / N), zb = lerp(zF, zN, (s + 1) / N); if (zb < 1.25) continue;
        const ya = sy(za), yb = sy(zb), zm = (za + zb) / 2, xa = sx(q.lane - wid / 2, zm), xb = sx(q.lane + wid / 2, zm);
        L.drawImage(tx, 0, tx.height * s / N, tx.width, tx.height / N, xa, ya, xb - xa, yb - ya + .8); }
    }
    // Lichtmaske
    const [Mc, M] = S.off('nf.road.M', 480, 270); M.clearRect(0, 0, 480, 270);
    for (let k = 0; k < zs.length - 1; k += 1) { const za = zs[k], zb = zs[k + 1], ya = sy(za), yb = sy(zb); if (yb > H || ya < hz) continue; const zm = (za + zb) / 2;
      const gr = M.createLinearGradient(0, 0, 480, 0);
      for (let j = 0; j <= 16; j++) { const px = j / 16 * W, X = (px - W / 2) * zm / fl + q.lane - off(zm); gr.addColorStop(j / 16, `rgba(255,255,255,${clamp(light(X, zm)).toFixed(3)})`); }
      M.fillStyle = gr; M.fillRect(0, yb / 4, 480, Math.max(.5, (ya - yb) / 4 + .3)); }
    // Komposit: Umgebungslicht + Kegel
    const amb = clamp(q.amb + dawn * .6 + q.lamps * .03);
    c.save(); c.globalAlpha = amb; c.drawImage(Lc, 0, 0); c.restore();
    L.globalCompositeOperation = 'destination-in'; L.drawImage(Mc, 0, 0, W, H); L.globalCompositeOperation = 'source-over';
    c.save(); if (tail) { c.drawImage(Lc, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#ff5a48'; c.globalAlpha = .55; c.fillRect(0, hz, W, H - hz); }
    else { c.drawImage(Lc, 0, 0); if (q.breath) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = q.breath * .22 * (.5 + .5 * Math.sin(t * TAU / 4.2)); c.drawImage(Lc, 0, 0); } } c.restore();
    // warme Laternen-Tönung auf der Straße
    c.save(); c.globalCompositeOperation = 'lighter';
    if (lampOn) for (let m = Math.floor((camZ - lampZ0) / q.lampEvery); ; m++) { const zr = lampZ0 + m * q.lampEvery - camZ; if (zr > 260) break; if (zr < 2) continue;
      const x = sx(4.2, zr), y = sy(zr), r = fl * 7 / zr; c.save(); c.translate(x, y); c.scale(1, .32); glow(c, 0, 0, r, P.sodium, .26 * q.lamps); c.restore(); }
    // Durchgezogene Linie, die nicht mehr still ist
    if (q.hum > 0 && solidTo > 1.3) { const zA = 1.3, zB = Math.min(solidTo, 160), vib = .03 * Math.sin(t * 52) * q.hum; c.beginPath();
      for (let i = 0; i <= 40; i++) { const z = lerp(zA, zB, i / 40); c.lineTo(sx(vib * Math.sin(z * 2 + t * 30), z), sy(z)); }
      c.lineWidth = 10; c.strokeStyle = ra(P.gold, .35 * q.hum); c.shadowColor = P.gold; c.shadowBlur = 30; c.stroke(); c.lineWidth = 3; c.strokeStyle = ra('#fff6dc', .7 * q.hum); c.stroke(); c.shadowBlur = 0; }
    // Kegel im Dunst
    if (!tail && pw > 0 && q.haze) for (const side of [-1, 1]) { const x0 = W / 2 + side * 260, y0 = H + 40, len = lerp(.55, .85, q.high);
      const gx = c.createLinearGradient(x0, y0, W / 2 + 120, hz); gx.addColorStop(0, ra(P.beam, .07 * pw * q.haze * (.4 + q.rain))); gx.addColorStop(len, ra(P.beam, 0)); c.fillStyle = gx;
      c.filter = 'blur(38px)'; c.beginPath(); c.moveTo(x0 - 120, y0); c.lineTo(x0 + 170, y0); c.lineTo(W / 2 + 820, hz + 40); c.lineTo(W / 2 - 520, hz + 40); c.closePath(); c.fill(); c.filter = 'none'; }
    c.restore();
    // Laternen (Mast, Kopf, Spiegelung auf nasser Straße)
    if (lampOn) for (let m = Math.floor((camZ - lampZ0) / q.lampEvery) + 6; m >= Math.floor((camZ - lampZ0) / q.lampEvery) - 1; m--) { const zr = lampZ0 + m * q.lampEvery - camZ; if (zr < 1.4 || zr > 260) continue;
      const xb = sx(5.2, zr), yb = sy(zr), yt = syH(zr, 7.8), xh = sx(4.0, zr), lw = Math.max(1, fl * .16 / zr);
      c.strokeStyle = mix('#0b0c12', '#2a2a34', dawn); c.lineWidth = lw; c.beginPath(); c.moveTo(xb, yb); c.lineTo(xb, yt); c.lineTo(xh, yt + lw); c.stroke();
      c.save(); c.globalCompositeOperation = 'lighter'; glow(c, xh, yt + lw * 2, fl * 1.8 / zr, P.sodium, .9 * q.lamps * (1 - dawn * .7)); glow(c, xh, yt + lw * 2, fl * .35 / zr, '#fff3d8', q.lamps);
      if (q.rain > 0) { const yr = hz + fl * (q.camH + 7.8) / zr, gr2 = c.createLinearGradient(0, yb, 0, Math.min(H, yr)); gr2.addColorStop(0, ra(P.sodium, .3 * q.rain * q.lamps)); gr2.addColorStop(1, ra(P.sodium, 0));
        c.fillStyle = gr2; const rw = fl * .5 / zr; c.fillRect(xh - rw, yb, rw * 2, Math.min(H, yr) - yb); }
      c.restore(); }
    // Leitpfosten (alle 50 m; rechts rechteckiger, links zwei runde Rückstrahler)
    if (q.posts) { const pul = q.hits.length ? (() => { let k = -1; for (const h of q.hits) { if (h <= t) k = h; else break; } return k < 0 ? 0 : Math.exp(-(t - k) / .18); })() : 0;
      for (let m = Math.floor((camZ + 260) / 50); m * 50 - camZ > 1.2; m--) { const zr = m * 50 + 25 - camZ; if (zr < 1.2 || zr > 300) continue;
        for (const X of [-4.4, 4.4]) { const x = sx(X, zr), yb = sy(zr), yt = syH(zr, 1.0), pwid = Math.max(1, fl * .12 / zr), li = clamp(amb * 1.6 + light(X, zr) * 1.4);
          c.fillStyle = mix('#0a0b10', '#e8e6df', li); c.fillRect(x - pwid / 2, yt, pwid, yb - yt); c.fillStyle = '#050505'; c.fillRect(x - pwid / 2, yt, pwid, (yb - yt) * .26);
          const refl = clamp((tail ? .2 : pw) * (.18 + .82 * sst(0, .25, light(X, zr) * 3 + (zr < 120 ? .15 : 0))) * Math.exp(-zr / 190) + pul * .5 * Math.exp(-zr / 80));
          c.save(); c.globalCompositeOperation = 'lighter'; const rc = tail ? P.red : X > 0 ? '#ffb24a' : '#f4f6ff', rh = (yb - yt) * .2;
          if (X > 0) { c.fillStyle = ra(rc, refl); c.fillRect(x - pwid * .3, yt + rh * .3, pwid * .6, rh); } else { c.fillStyle = ra(rc, refl); for (const k of [0, 1]) { c.beginPath(); c.arc(x, yt + rh * (.55 + k * .75), pwid * .22, 0, TAU); c.fill(); } }
          glow(c, x, yt + rh * .8, Math.max(6, fl * .5 / zr), rc, refl * .5); c.restore(); } } }
    // Gegenverkehr (z. B. „du“)
    for (const oc of q.oncoming) { const zr = (oc.t - t) * (q.speed + (oc.speed || 18)) + 4; if (zr < 2 || zr > 420) continue; const X0 = oc.X == null ? -1.75 : oc.X, a = clamp(oc.a == null ? 1 : oc.a);
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const dx of [-.75, .75]) { const x = sx(X0 + dx, zr), y = syH(zr, .7); glow(c, x, y, fl * 2.2 / zr + 20, oc.col || '#eef2ff', .8 * a); glow(c, x, y, fl * .25 / zr + 3, '#ffffff', a);
        if (q.rain > 0) { const yr = Math.min(H, hz + fl * (q.camH + .7) / zr), gr3 = c.createLinearGradient(0, sy(zr), 0, yr); gr3.addColorStop(0, ra('#eef2ff', .35 * a * q.rain)); gr3.addColorStop(1, ra('#eef2ff', 0)); c.fillStyle = gr3; c.fillRect(x - fl * .3 / zr, sy(zr), fl * .6 / zr, yr - sy(zr)); } }
      if (zr < 30) glow(c, W * .3, hz + 80, 700, '#e8eeff', .12 * a * (1 - zr / 30)); c.restore(); }
    // Figuren im Kegel
    for (const fg of q.figures) { const zr = fg.zAbs != null ? fg.zAbs - camZ : fg.z; if (zr < 1.5 || zr > 200 || !fg.spr) continue;
      const x = sx(fg.X, zr), y = sy(zr) - fl * (fg.lift || 0) / zr, hp = fl * (fg.h || 1.65) / zr, li = clamp(amb * 1.4 + light(fg.X, Math.max(zr - .5, 1)) * 1.25 + (fg.self || 0));
      S.drawSprite(c, fg.spr, 0, x, y, hp, { anchor: 'foot', flip: !!fg.flip, alpha: fg.a == null ? 1 : fg.a });
      if (li < 1) S.drawSprite(c, fg.spr, 0, x, y, hp, { anchor: 'foot', flip: !!fg.flip, tint: '#04050b', alpha: (1 - li) * (fg.a == null ? 1 : fg.a) });
      if (q.high > 0 && !tail) S.drawSprite(c, fg.spr, 0, x, y, hp, { anchor: 'foot', flip: !!fg.flip, tint: '#fffaf0', alpha: q.high * .7 * (fg.a == null ? 1 : fg.a) });
      if (fg.self) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y - hp * .62, hp * .9, fg.selfCol || P.gold, .45 * fg.self); c.restore(); } }
    // Regen im Licht
    if (q.rain > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineWidth = 1.4; const N = Math.round(520 * q.rain);
      for (let i = 0; i < N; i++) { const X = -9 + h2(i, 1) * 20, zr = (((h2(i, 2) * 70 - camZ) % 70) + 70) % 70 + 1.6, hm = 4.2 - ((t * 9 + h2(i, 3) * 4.2) % 4.2);
        const li = light(X, zr) * .9 * (tail ? 1 : lerp(1 - sst(.9, 2.6, hm), 1, q.high)); if (li < .03) continue; const x = sx(X, zr), y = syH(zr, hm), len = fl * .32 / zr;
        c.strokeStyle = ra(tail ? '#ff8a7a' : P.beam, li * .55); c.beginPath(); c.moveTo(x, y); c.lineTo(x + len * .08, y + len); c.stroke(); }
      c.restore(); }
    // Fernlicht blendet
    if (q.high > 0 && !tail && pw > 0) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, W / 2, hz + 30, 1300, '#fff8ea', .55 * q.high * pw); c.globalCompositeOperation = 'screen'; c.fillStyle = ra('#fffaf0', .28 * q.high * pw); c.fillRect(0, 0, W, H); c.restore(); }
    // Motorhaube
    if (q.hood) { const ht = q.hoodY || 905; c.save(); const gh = c.createLinearGradient(0, ht - 40, 0, H); gh.addColorStop(0, '#07080d'); gh.addColorStop(1, '#010103');
      c.fillStyle = gh; c.beginPath(); c.moveTo(-40, H); c.lineTo(-40, ht + 60); c.quadraticCurveTo(W / 2, ht - 50, W + 40, ht + 60); c.lineTo(W + 40, H); c.closePath(); c.fill();
      c.globalCompositeOperation = 'lighter'; c.lineWidth = 3; const sweepL = lampOn ? (((camZ - lampZ0) % q.lampEvery) / q.lampEvery) : .5;
      const gl2 = c.createLinearGradient(0, 0, W, 0); gl2.addColorStop(clamp(1 - sweepL - .15), ra(P.sodium, 0)); gl2.addColorStop(clamp(1 - sweepL), ra(lampOn ? P.sodium : P.col, lampOn ? .35 * q.lamps : .12)); gl2.addColorStop(clamp(1 - sweepL + .15), ra(P.sodium, 0));
      c.strokeStyle = gl2; c.beginPath(); c.moveTo(-40, ht + 62); c.quadraticCurveTo(W / 2, ht - 48, W + 40, ht + 62); c.stroke(); c.restore(); }
    // Kontrollleuchte Abblend-/Fernlicht
    if (q.indicator) indicator(c, q.indX || 210, q.indY || 1010, q.high, q.indicator * pw, q.indS || 1, P);
  }
  // Kontrollleuchte: grün = Abblendlicht (schräge Strahlen), blau = Fernlicht (waagerechte Strahlen)
  function indicator(c, x, y, high, a = 1, s = 1, P = PAL()) {
    if (a <= 0) return; c.save(); c.translate(x, y); c.scale(s, s);
    const draw = (col, slant, k) => { if (k <= 0) return; c.save(); c.globalAlpha *= k * a; c.shadowColor = col; c.shadowBlur = 18; c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(14, -22); c.bezierCurveTo(44, -22, 44, 22, 14, 22); c.closePath(); c.fill();
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(4, i * 9); c.lineTo(-26, i * 9 + slant); c.stroke(); } c.restore(); };
    draw(P.low, 10, 1 - sst(.35, .65, high)); draw(P.high, 0, sst(.35, .65, high)); c.restore();
  }

  // =====================================================================================================
  // 2 · eta — Navi mit zwei Ankunftszeiten
  // =====================================================================================================
  const fmtT = (base, add) => { const [h, m] = base.split(':').map(Number); const tot = ((h * 60 + m + Math.round(add)) % 1440 + 1440) % 1440; return String(Math.floor(tot / 60)).padStart(2, '0') + ':' + String(tot % 60).padStart(2, '0'); };
  function route(seed) {
    return TEX['r' + seed] || (TEX['r' + seed] = (() => { const pts = []; let x = .08, y = .86; pts.push([x, y]);
      for (let i = 1; i < 9; i++) { if (i % 2) x = Math.min(.92, x + .08 + h2(i, seed) * .14); else y = Math.max(.14, y - .08 - h2(i, seed + 1) * .12); pts.push([x, y]); } pts.push([.9, .16]);
      const side = []; for (let i = 0; i < 26; i++) { const vx = h2(i, seed + 3) > .5; const p = h2(i, seed + 4), q = h2(i, seed + 5); side.push(vx ? [[p, 0], [p + (q - .5) * .1, 1]] : [[0, p], [1, p + (q - .5) * .1]]); }
      return { pts, side }; })());
  }
  function alongRoute(pts, u) { const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
    let r = clamp(u) * tot; for (let i = 0; i < seg.length; i++) { if (r <= seg[i]) { const k = r / seg[i]; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k), i]; } r -= seg[i]; } const l = pts[pts.length - 1]; return [l[0], l[1], pts.length - 2]; }
  function eta(c, t, o = {}) {
    const P = PAL(o.C, o.pal), q = Object.assign({ x: 960, y: 520, w: 1240, h: 560, k: 1, mode: 'card', home: 'Zuhause', rows: [], progress: .3, line: null, avatar: null, seed: 2, barLabel: 'Heimfahrt', title: 'Route', marker: 1 }, o);
    const k = ease(clamp(q.k)); if (k <= 0) return; const prog = clamp(val(q.progress, t));
    c.save(); c.globalAlpha *= k;
    if (q.mode === 'hud') {   // kompakt, unten links über einem Bild
      const x0 = q.x - 330, y0 = q.y - 60; c.fillStyle = 'rgba(6,8,16,.62)'; S.rr(c, x0, y0, 660, 120, 18); c.fill(); c.strokeStyle = ra(P.col, .45); c.lineWidth = 2; c.stroke();
      S.txt(c, q.barLabel, x0 + 28, y0 + 34, `600 26px ${UI}`, ra(P.hi, .85)); S.txt(c, Math.round(prog * 100) + ' %', x0 + 632, y0 + 34, `500 24px ${UI}`, ra(P.hi, .6), 'right');
      c.fillStyle = 'rgba(255,255,255,.08)'; S.rr(c, x0 + 28, y0 + 62, 604, 14, 7); c.fill(); const gb = c.createLinearGradient(x0 + 28, 0, x0 + 632, 0); gb.addColorStop(0, ra(P.col, .9)); gb.addColorStop(1, P.gold);
      c.fillStyle = gb; S.rr(c, x0 + 28, y0 + 62, Math.max(14, 604 * prog), 14, 7); c.fill();
      const r0 = q.rows[1] || q.rows[0]; if (r0) S.txt(c, `${r0.label}  ${fmtT(r0.base, val(r0.add, t))}`, x0 + 28, y0 + 100, `500 22px ${UI}`, ra(P.hi, .65));
      if (q.marker) { const mx = x0 + 28 + 604, my = y0 + 69 - 26 + Math.sin(t * 3) * 4; diamond(c, mx, my, 12, P.gold, .9); }
      c.restore(); return; }
    const x0 = q.x - q.w / 2, y0 = q.y - q.h / 2, mw = q.w * .52;
    c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 60; c.fillStyle = 'rgba(8,10,20,.86)'; S.rr(c, x0, y0, q.w, q.h, 28); c.fill(); c.shadowBlur = 0; c.strokeStyle = ra(P.col, .4); c.lineWidth = 2; c.stroke();
    // Karte
    const R = route(q.seed), mx0 = x0 + 22, my0 = y0 + 22, mww = mw - 22, mh = q.h - 44, px = p => [mx0 + p[0] * mww, my0 + p[1] * mh];
    c.save(); S.rr(c, mx0, my0, mww, mh, 18); c.clip(); c.fillStyle = '#0b0e1c'; c.fillRect(mx0, my0, mww, mh);
    c.strokeStyle = 'rgba(150,160,200,.12)'; c.lineWidth = 6; for (const s of R.side) { c.beginPath(); c.moveTo(...px(s[0])); c.lineTo(...px(s[1])); c.stroke(); }
    c.lineWidth = 14; c.strokeStyle = ra(P.col, .22); c.beginPath(); R.pts.forEach(p => c.lineTo(...px(p))); c.stroke();
    const [cx, cy, ci] = alongRoute(R.pts, prog); c.lineWidth = 10; c.strokeStyle = P.cyan; c.shadowColor = P.cyan; c.shadowBlur = 16; c.beginPath(); c.moveTo(...px([cx, cy])); for (let i = ci + 1; i < R.pts.length; i++) c.lineTo(...px(R.pts[i])); c.stroke(); c.shadowBlur = 0;
    const hp = px(R.pts[R.pts.length - 1]); if (q.marker) { diamond(c, hp[0], hp[1] - 46 + Math.sin(t * 2.6) * 7, 20, P.gold, 1); S.txt(c, q.home, hp[0], hp[1] + 34, `600 26px ${UI}`, P.gold, 'center'); }
    c.fillStyle = P.gold; c.beginPath(); c.arc(hp[0], hp[1], 9, 0, TAU); c.fill();
    const [ax, ay] = px([cx, cy]); if (q.avatar) { c.save(); c.beginPath(); c.arc(ax, ay, 30, 0, TAU); c.fillStyle = P.ink; c.fill(); c.clip(); const a = q.avatar, hh = 74, ww = hh * a.fw / a.fh; c.drawImage(a.src, ax - ww / 2, ay - 26, ww, hh); c.restore(); c.strokeStyle = P.hi; c.lineWidth = 3; c.beginPath(); c.arc(ax, ay, 30, 0, TAU); c.stroke(); }
    else { c.fillStyle = P.hi; c.beginPath(); c.moveTo(ax, ay - 18); c.lineTo(ax + 13, ay + 14); c.lineTo(ax, ay + 6); c.lineTo(ax - 13, ay + 14); c.closePath(); c.fill(); }
    c.restore();
    // rechte Spalte
    const rx = x0 + mw + 34, rw = q.w - mw - 60; S.txt(c, q.title.toUpperCase(), rx, y0 + 52, `600 22px ${UI}`, ra(P.hi, .5));
    q.rows.forEach((r, i) => { const yy = y0 + 112 + i * 104, add = val(r.add, t), prev = val(r.add, t - .5), moving = Math.abs(add - prev) > .01;
      S.txt(c, r.label, rx, yy, `500 28px ${UI}`, ra(P.hi, .7)); const tc = i > 0 && add > 0 ? mix(P.hi, P.acc, clamp(add / 15)) : P.hi;
      S.txt(c, fmtT(r.base, add), rx + rw, yy + 4, `600 ${r.big ? 64 : 56}px ${UI}`, tc, 'right');
      if (add > .5 && r.base) { S.txt(c, r.base, rx + rw - 230, yy + 4, `500 30px ${UI}`, ra(P.hi, .35), 'right'); c.strokeStyle = ra(P.hi, .4); c.lineWidth = 2; c.beginPath(); c.moveTo(rx + rw - 310, yy + 6); c.lineTo(rx + rw - 228, yy + 2); c.stroke(); }
      if (moving) glow(c, rx + rw - 90, yy, 120, P.acc, .25); });
    // getippte Zeile (Wort für Wort)
    if (q.line) { const ws = q.line.words.filter(w => w.s <= t), txt = ws.map(w => w.w).join(' '); c.save(); c.font = `italic 500 34px ${SERIF}`; c.fillStyle = P.hi; c.textBaseline = 'top';
      const lines = wrap(c, txt, rw); lines.slice(-3).forEach((l, i) => c.fillText(l, rx, y0 + q.h - 210 + i * 44)); c.restore(); }
    // Fortschritt
    const by = y0 + q.h - 64; S.txt(c, q.barLabel, rx, by - 26, `600 24px ${UI}`, ra(P.hi, .75)); S.txt(c, Math.round(prog * 100) + ' %', rx + rw, by - 26, `500 22px ${UI}`, ra(P.hi, .55), 'right');
    c.fillStyle = 'rgba(255,255,255,.08)'; S.rr(c, rx, by, rw, 14, 7); c.fill(); const gb = c.createLinearGradient(rx, 0, rx + rw, 0); gb.addColorStop(0, P.col); gb.addColorStop(1, P.gold); c.fillStyle = gb; S.rr(c, rx, by, Math.max(14, rw * prog), 14, 7); c.fill();
    c.restore();
  }
  function wrap(c, txt, maxW) { const out = []; let cur = ''; for (const w of txt.split(' ')) { const tryS = cur ? cur + ' ' + w : w; if (c.measureText(tryS).width > maxW && cur) { out.push(cur); cur = w; } else cur = tryS; } if (cur) out.push(cur); return out; }
  function diamond(c, x, y, r, col, a) { c.save(); c.globalAlpha *= a; c.shadowColor = col; c.shadowBlur = r * 1.6; c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r * 1.4); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.4); c.lineTo(x - r, y); c.closePath(); c.fill();
    c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(x, y - r * 1.4); c.lineTo(x + r * .4, y - r * .3); c.lineTo(x, y); c.closePath(); c.fill(); c.restore(); }

  // =====================================================================================================
  // 3 · tear — Tränenlinse
  // =====================================================================================================
  function tear(c, t, o = {}) {
    const P = PAL(o.C, o.pal), q = Object.assign({ spr: null, eye: [.44, .36], lensR: .07, lensPx: 205, cx: 800, cy: 420, grow: 1, fall: 0, dry: 0, lights: null, speed: 1, dawn: 0, pass: 2.2, tearDx: .25, seed: 3 }, o);
    const lights = q.lights || [P.sodium, P.beam, P.cyan, P.col, P.sodium];
    c.fillStyle = mix('#05060c', '#1a1420', q.dawn); c.fillRect(0, 0, W, H);
    bokeh(c, t, { n: 18, speed: q.speed * .7, cols: lights, alpha: .35 * (1 - q.dawn * .5), size: 1.6, seed: q.seed });
    const spr = q.spr; let s = 1, ex = q.cx, ey = q.cy, rPx = q.lensPx;
    if (spr) { s = q.lensPx / (q.lensR * spr.fw); const dx = ex - q.eye[0] * spr.fw * s, dy = ey - q.eye[1] * spr.fh * s;
      const [Fc, F] = S.off('nf.tear'); F.clearRect(0, 0, W, H); F.drawImage(spr.src, 0, 0, spr.fw, spr.fh, dx, dy, spr.fw * s, spr.fh * s);
      F.globalCompositeOperation = 'source-atop'; F.fillStyle = ra(mix('#0a0d2a', '#4a2a30', q.dawn), .68 - q.dawn * .3); F.fillRect(0, 0, W, H);
      const ph = ((t / q.pass) % 1), bx = lerp(-700, W + 700, ph); F.globalCompositeOperation = 'source-atop'; const gb = F.createLinearGradient(bx - 420, 0, bx + 420, 0);
      gb.addColorStop(0, ra(q.dawn > .5 ? '#ffc79a' : P.sodium, 0)); gb.addColorStop(.5, ra(q.dawn > .5 ? '#ffc79a' : P.sodium, .42)); gb.addColorStop(1, ra(P.sodium, 0)); F.fillStyle = gb; F.fillRect(0, 0, W, H);
      F.globalCompositeOperation = 'source-over'; c.drawImage(Fc, 0, 0); }
    // Lichter wandern über das Brillenglas
    c.save(); c.beginPath(); c.arc(ex, ey, rPx * 1.02, 0, TAU); c.clip(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { const u = ((h2(i, q.seed) * 2.6 + t * q.speed * .45) % 2.6) - 1.3, v = (h2(i, q.seed + 1) - .5) * 1.1, r = rPx * (.12 + h2(i, q.seed + 2) * .25); glow(c, ex + u * rPx, ey + v * rPx, r, lights[i % lights.length], .45 * (1 - q.dawn * .6)); }
    const gs = c.createLinearGradient(ex - rPx, ey - rPx, ex + rPx, ey + rPx); gs.addColorStop(.25, 'rgba(255,255,255,0)'); gs.addColorStop(.32, 'rgba(255,255,255,.18)'); gs.addColorStop(.4, 'rgba(255,255,255,0)'); c.fillStyle = gs; c.fillRect(ex - rPx, ey - rPx, rPx * 2, rPx * 2); c.restore();
    // Träne
    const gk = clamp(q.grow) * (1 - clamp(q.dry)); if (gk <= 0) return;
    const rd = lerp(5, rPx * .3, ease(gk)), tx = ex + q.tearDx * rPx, ty0 = ey + rPx * 1.15, fall = ease(clamp(q.fall)), ty = ty0 + fall * rPx * 3.2;
    if (fall > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const gt = c.createLinearGradient(0, ty0, 0, ty); gt.addColorStop(0, 'rgba(255,240,210,.04)'); gt.addColorStop(1, ra(P.beam, .22)); c.strokeStyle = gt; c.lineWidth = rd * .5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(tx, ty0); c.bezierCurveTo(tx + rd * .6, lerp(ty0, ty, .3), tx - rd * .4, lerp(ty0, ty, .7), tx, ty); c.stroke(); c.restore(); }
    const dropPath = () => { c.beginPath(); c.moveTo(tx, ty - rd * 1.9); c.bezierCurveTo(tx + rd * .5, ty - rd * 1.1, tx + rd, ty - rd * .5, tx + rd, ty); c.arc(tx, ty, rd, 0, Math.PI); c.bezierCurveTo(tx - rd, ty - rd * .5, tx - rd * .5, ty - rd * 1.1, tx, ty - rd * 1.9); c.closePath(); };
    c.save(); dropPath(); c.clip(); c.fillStyle = 'rgba(8,10,22,.55)'; c.fillRect(tx - rd * 2, ty - rd * 2, rd * 4, rd * 4); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { const u = -(((h2(i, q.seed) * 2.6 + t * q.speed * .45) % 2.6) - 1.3), v = -(h2(i, q.seed + 1) - .5) * 1.1, r = rd * (.18 + h2(i, q.seed + 2) * .3);
      const fx = u / (1 + .35 * u * u), fy = v / (1 + .35 * v * v); glow(c, tx + fx * rd * .8, ty + fy * rd * .7, r, lights[i % lights.length], .9 * (1 - q.dawn * .5)); }
    if (q.dawn > 0) glow(c, tx, ty + rd * .2, rd * 1.2, '#ffc79a', .6 * q.dawn);
    c.restore();
    c.save(); dropPath(); c.lineWidth = Math.max(1.5, rd * .12); c.strokeStyle = 'rgba(10,12,30,.55)'; c.stroke(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(tx - rd * .38, ty - rd * .45, rd * .16, rd * .24, -.5, 0, TAU); c.fill(); glow(c, tx + rd * .2, ty + rd * 1.25, rd * .9, P.gold, .35); c.restore();
  }

  // =====================================================================================================
  // 4 · radio — Senderskala, Rauschen, Punktmatrix
  // =====================================================================================================
  const F57 = { A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
    G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17],
    N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
    U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 17, 10, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
    'Ä': [10, 0, 14, 17, 31, 17, 17], 'Ö': [10, 0, 14, 17, 17, 17, 14], 'Ü': [10, 0, 17, 17, 17, 17, 14], 0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14],
    4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
    ',': [0, 0, 0, 0, 12, 4, 8], '.': [0, 0, 0, 0, 0, 12, 12], '?': [14, 17, 1, 2, 4, 0, 4], '!': [4, 4, 4, 4, 4, 0, 4], '-': [0, 0, 0, 31, 0, 0, 0], ':': [0, 12, 12, 0, 12, 12, 0], "'": [4, 4, 0, 0, 0, 0, 0],
    '„': [0, 0, 0, 0, 10, 10, 20], '“': [10, 10, 20, 0, 0, 0, 0], ' ': [0, 0, 0, 0, 0, 0, 0] };
  function dots(c, str, x, y, d, col, o = {}) {  // Punktmatrix-Text; d = Punktabstand
    const { off = 'rgba(255,255,255,.05)', noise = 0, t = 0, seed = 0, cursor = -1 } = o;
    for (let ci = 0; ci < str.length; ci++) { const g = F57[str[ci]] || F57[' '];
      for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++) { const on = (g[r] >> (4 - b)) & 1, px = x + (ci * 6 + b) * d, py = y + r * d, nz = noise > 0 && h2(ci * 40 + r * 5 + b + seed, Math.floor(t * 24)) < noise * .35;
        c.fillStyle = on ? col : (nz ? ra(col, .35 + .3 * h2(ci, r + b)) : off); c.beginPath(); c.arc(px, py, d * .36, 0, TAU); c.fill(); } }
    if (cursor >= 0 && Math.floor(t * 2.5) % 2 === 0) { c.fillStyle = col; for (let r = 0; r < 7; r++) { c.beginPath(); c.arc(x + (cursor * 6 + 2) * d, y + r * d, d * .36, 0, TAU); c.fill(); } }
  }
  function radio(c, t, o = {}) {
    const P = PAL(o.C, o.pal), q = Object.assign({ x: 960, y: 560, s: 1, line: null, freq: [[0, 90.6]], noise: .7, stations: [88.6, 91.9, 95.4, 99.1, 102.4, 105.7], lock: null, chars: 14, col: P.cyan, scale: '#ffb860', label: 'UKW', hits: [], bg: 1 }, o);
    const fq = (() => { const k = q.freq; if (k.length === 1 || t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) { const u = ease((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return lerp(k[i - 1][1], k[i][1], u); } return k[k.length - 1][1]; })();
    const near = Math.min(...q.stations.map(s => Math.abs(s - fq))), sig = Math.exp(-near * near / .08), nz = clamp(val(q.noise, t) * (1 - sig * .7)), locked = q.lock != null && t >= q.lock;
    if (q.bg) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07080e'); g.addColorStop(1, '#020205'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.save(); c.globalCompositeOperation = 'lighter'; glow(c, q.x, q.y, 1100, P.col, .07); c.restore(); }
    c.save(); c.translate(q.x, q.y); c.scale(q.s, q.s); const fw = 1500, fh = 470, x0 = -fw / 2, y0 = -fh / 2;
    // Gehäuse
    const gb = c.createLinearGradient(0, y0, 0, y0 + fh); gb.addColorStop(0, '#1b1c24'); gb.addColorStop(1, '#0b0c11'); c.fillStyle = gb; S.rr(c, x0, y0, fw, fh, 34); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 3; c.stroke(); c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 2; S.rr(c, x0 + 14, y0 + 14, fw - 28, fh - 28, 26); c.stroke();
    // Skala
    const sx0 = x0 + 250, sw = fw - 500, sy0 = y0 + 46, sh = 150; c.fillStyle = '#120d08'; S.rr(c, sx0, sy0, sw, sh, 14); c.fill();
    c.save(); S.rr(c, sx0, sy0, sw, sh, 14); c.clip(); const gl = c.createLinearGradient(0, sy0, 0, sy0 + sh); gl.addColorStop(0, ra(q.scale, .16)); gl.addColorStop(1, ra(q.scale, .04)); c.fillStyle = gl; c.fillRect(sx0, sy0, sw, sh);
    const fx = f => sx0 + 40 + (f - 87.5) / 20.5 * (sw - 80);
    for (let f = 88; f <= 108; f += .5) { const big = f % 2 === 0; c.fillStyle = ra(q.scale, big ? .85 : .45); c.fillRect(fx(f) - 1.5, sy0 + 26, 3, big ? 34 : 18); if (big) S.txt(c, String(f), fx(f), sy0 + 88, `600 30px ${DIN}`, ra(q.scale, .9), 'center'); }
    S.txt(c, 'MHz', sx0 + sw - 16, sy0 + 130, `500 20px ${UI}`, ra(q.scale, .55), 'right'); S.txt(c, q.label, sx0 + 18, sy0 + 130, `600 20px ${UI}`, ra(q.scale, .6));
    for (const st of q.stations) { c.fillStyle = ra(q.scale, .5); c.beginPath(); c.arc(fx(st), sy0 + 116, 4, 0, TAU); c.fill(); }
    for (let i = 0; i < 160; i++) { if (h2(i, Math.floor(t * 20)) > nz * .8) continue; c.fillStyle = ra(q.scale, .08 + .1 * h2(i, 3)); c.fillRect(sx0 + h2(i, 1) * sw, sy0 + h2(i, 2) * sh, 2, 2); }
    const nx = fx(fq) + (h2(Math.floor(t * 30), 9) - .5) * 3 * nz; c.fillStyle = '#ff3d2e'; c.shadowColor = '#ff3d2e'; c.shadowBlur = 14; c.fillRect(nx - 2.5, sy0 + 10, 5, sh - 20); c.shadowBlur = 0;
    const sg = c.createLinearGradient(0, sy0, 0, sy0 + sh); sg.addColorStop(0, 'rgba(255,255,255,.12)'); sg.addColorStop(.35, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(sx0, sy0, sw, sh); c.restore();
    // Punktmatrix
    const d = 9.5, dw = q.chars * 6 * d, dx = -dw / 2 + d * .5, dy = y0 + 262; c.fillStyle = '#04070a'; S.rr(c, dx - 30, dy - 26, dw + 50, 7 * d + 52, 12); c.fill();
    let str = ''; if (q.line) { str = q.line.words.filter(w => w.s <= t).map(w => upper(w.w)).join(' ').replace(/ß/g, 'SS'); }
    let shown = str; if (shown.length > q.chars - 1) { const ws = str.split(' '); shown = ''; for (let i = ws.length - 1; i >= 0; i--) { const tryS = ws[i] + (shown ? ' ' + shown : ''); if (tryS.length > q.chars - 1) { if (!shown) shown = ws[i].slice(-(q.chars - 1)); break; } shown = tryS; } }
    const pad = shown.padEnd(q.chars, ' ');
    c.save(); c.shadowColor = q.col; c.shadowBlur = 10; dots(c, pad, dx, dy, d, q.col, { off: ra(q.col, .06), noise: nz, t, cursor: Math.min(shown.length, q.chars - 1) }); c.restore();
    // Signal, Stereo
    const bars = Math.round((1 - nz) * 5); for (let i = 0; i < 5; i++) { c.fillStyle = i < bars ? ra(q.col, .85) : 'rgba(255,255,255,.07)'; c.fillRect(dx + dw + 60 + i * 16, dy + 60 - i * 12, 10, 8 + i * 12); }
    S.txt(c, 'STEREO', dx - 40, dy + 104, `600 18px ${UI}`, locked ? '#ff5a3c' : 'rgba(255,255,255,.12)', 'left'); if (locked) glow(c, dx + 2, dy + 104, 50, '#ff5a3c', .25);
    // Knöpfe
    for (const [kx, rot] of [[x0 + 125, fq * 1.7], [x0 + fw - 125, val(q.noise, t) * 3]]) { const ky = y0 + 210; const kg = c.createRadialGradient(kx - 20, ky - 25, 5, kx, ky, 82); kg.addColorStop(0, '#3a3c46'); kg.addColorStop(1, '#101117');
      c.fillStyle = kg; c.beginPath(); c.arc(kx, ky, 82, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3;
      for (let i = 0; i < 40; i++) { const a = rot + i / 40 * TAU; c.beginPath(); c.moveTo(kx + Math.cos(a) * 70, ky + Math.sin(a) * 70); c.lineTo(kx + Math.cos(a) * 82, ky + Math.sin(a) * 82); c.stroke(); }
      c.strokeStyle = ra(q.scale, .8); c.lineWidth = 5; c.beginPath(); c.moveTo(kx + Math.cos(rot) * 20, ky + Math.sin(rot) * 20); c.lineTo(kx + Math.cos(rot) * 58, ky + Math.sin(rot) * 58); c.stroke(); }
    for (let i = 0; i < 6; i++) { const bx = -270 + i * 92, by = y0 + fh - 74; c.fillStyle = '#16171e'; S.rr(c, bx, by, 76, 40, 8); c.fill(); c.strokeStyle = 'rgba(255,255,255,.06)'; c.stroke(); S.txt(c, String(i + 1), bx + 38, by + 21, `600 20px ${UI}`, 'rgba(255,255,255,.35)', 'center'); }
    c.restore();
  }

  // =====================================================================================================
  // 5 · anchor — Anker und Ufer
  // =====================================================================================================
  function anchor(c, t, o = {}) {
    const P = PAL(o.C, o.pal), q = Object.assign({ n: 3, surface: 430, sink: .4, shrink: 0, leave: 0, stay: 1, release: 0, shore: .15, light: 1, spr: null, boatCol: '#06070c', seed: 4, rise: 0 }, o);
    const sf = q.surface, rel = ease(clamp(q.release));
    let g = c.createLinearGradient(0, 0, 0, sf); g.addColorStop(0, '#04050c'); g.addColorStop(1, '#0d1026'); c.fillStyle = g; c.fillRect(0, 0, W, sf);
    for (let i = 0; i < 50; i++) { c.fillStyle = `rgba(220,225,255,${(.25 * h2(i, 2)).toFixed(3)})`; c.fillRect(h2(i, 3) * W, h2(i, 4) * sf * .7, 2, 2); }
    g = c.createLinearGradient(0, sf, 0, H); g.addColorStop(0, '#0b1a33'); g.addColorStop(.5, '#060b1c'); g.addColorStop(1, '#020309'); c.fillStyle = g; c.fillRect(0, sf, W, H - sf);
    // Ufer rechts
    const shoreX = 1560, shoreA = clamp(q.shore); c.fillStyle = '#05060a'; c.beginPath(); c.moveTo(shoreX - 140, sf + 4); c.quadraticCurveTo(shoreX + 40, sf - 30, shoreX + 160, sf - 60); c.lineTo(W, sf - 80); c.lineTo(W, H); c.lineTo(shoreX + 260, H); c.quadraticCurveTo(shoreX + 80, sf + 220, shoreX - 140, sf + 4); c.fill();
    c.fillStyle = '#07080e'; c.fillRect(shoreX + 220, sf - 140, 90, 82); c.beginPath(); c.moveTo(shoreX + 205, sf - 140); c.lineTo(shoreX + 265, sf - 190); c.lineTo(shoreX + 325, sf - 140); c.fill();
    c.fillStyle = ra(P.gold, .2 + .8 * shoreA); c.fillRect(shoreX + 248, sf - 118, 26, 24); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, shoreX + 261, sf - 106, 120, P.gold, .35 * shoreA);
    for (let k = 0; k < 6; k++) { c.fillStyle = ra(P.gold, .18 * shoreA * (1 - k / 6)); c.fillRect(shoreX + 240 - k * 30 + Math.sin(t * 2 + k) * 10, sf + 6 + k * 9, 46 - k * 4, 3); } c.restore();
    // Anker-Lage
    const ax0 = 760, ayS = lerp(sf + 170, H - 190, clamp(q.sink)), sc = lerp(1, .55, ease(clamp(q.shrink)));
    const ax = lerp(ax0, shoreX + 60, rel * sst(.35, 1, q.release)), ay = lerp(ayS, sf - 18, sst(0, .55, q.release)) + Math.sin(t * .9) * 6, lum = clamp(q.light) * (1 + rel * .6);
    // Lichtstrahlen im Wasser
    c.save(); c.beginPath(); c.rect(0, sf + 3, W, H - sf); c.clip(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .17 + Math.sin(t * .4 + i) * .05; c.save(); c.translate(ax, ay); c.rotate(a + Math.PI / 2);
      const gr = c.createLinearGradient(0, 0, 0, -620); gr.addColorStop(0, ra(P.gold, .12 * lum)); gr.addColorStop(1, ra(P.gold, 0)); c.fillStyle = gr; c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.lineTo(60, -620); c.lineTo(-60, -620); c.fill(); c.restore(); }
    glow(c, ax, ay, 360 * sc, P.gold, .32 * lum); c.restore();
    // Schwebeteilchen
    for (let i = 0; i < 120; i++) { const x = h2(i, 7) * W, y = sf + ((h2(i, 8) * (H - sf) - t * 8 * (.3 + h2(i, 9))) % (H - sf) + (H - sf)) % (H - sf); const d = Math.hypot(x - ax, y - ay), a = .05 + .4 * Math.exp(-d / 260) * lum;
      c.fillStyle = ra(P.beam, a); c.fillRect(x, y, 2, 2); }
    // Boote + Ketten
    const boats = []; for (let i = 0; i < q.n; i++) { const isStay = i === q.stay, lv = isStay ? 0 : clamp(q.leave), bx = 380 + i * (760 / Math.max(1, q.n - 1)) - lv * (500 + 200 * i) + (isStay ? rel * -120 : 0);
      const by = sf - 6 + Math.sin(t * 1.3 + i * 2) * 6, ba = 1 - sst(.4, 1, lv); boats.push([bx, by, ba, i]); }
    for (const [bx, by, ba] of boats) { if (ba <= 0) continue; const ex = lerp(ax, bx + 20, rel), ey = lerp(ay - 40 * sc, by + 260, rel); const mx = (bx + ex) / 2, my = Math.max(by, ey) + 60 + rel * 120;
      c.save(); c.globalAlpha = ba; for (let k = 0; k <= 34; k++) { const u = k / 34, x = (1 - u) * (1 - u) * (bx + 30) + 2 * (1 - u) * u * mx + u * u * ex, y = (1 - u) * (1 - u) * (by + 14) + 2 * (1 - u) * u * my + u * u * ey;
        const li = clamp(Math.exp(-Math.hypot(x - ax, y - ay) / 240) * lum); c.strokeStyle = mix('#2a2c38', P.gold, li * .8); c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, 7, 4.5, (k % 2) * 1.57 + .3, 0, TAU); c.stroke(); }
      c.restore(); }
    for (const [bx, by, ba] of boats) { if (ba <= 0) continue; c.save(); c.globalAlpha = ba; c.translate(bx, by); c.rotate(Math.sin(t * 1.1 + bx) * .04); c.fillStyle = q.boatCol;
      c.beginPath(); c.moveTo(-90, -14); c.quadraticCurveTo(0, 40, 110, -18); c.lineTo(96, -2); c.quadraticCurveTo(0, 26, -80, 0); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-96, -16); c.lineTo(112, -20); c.lineTo(100, 4); c.quadraticCurveTo(0, 34, -82, 6); c.closePath(); c.fill();
      person(c, 0, -10, 120, { seated: true, col: q.boatCol, rim: P.gold, rimA: .25 }); c.restore(); }
    // Wasseroberfläche
    c.save(); c.strokeStyle = 'rgba(150,170,230,.35)'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= W; x += 8) c.lineTo(x, sf + Math.sin(x * .012 + t * 1.4) * 4 + Math.sin(x * .031 - t) * 2); c.stroke(); c.restore();
    // Anker mit Glühbirne als Krone
    c.save(); c.translate(ax, ay); c.scale(sc, sc); c.rotate(Math.sin(t * .7) * .05 * (1 - rel));
    const ac = mix('#5a4a2a', P.gold, .55 + .45 * lum); c.strokeStyle = ac; c.lineWidth = 16; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -150); c.lineTo(0, 120); c.stroke(); c.beginPath(); c.moveTo(-70, -100); c.lineTo(70, -100); c.stroke();
    c.beginPath(); c.arc(0, 40, 110, .15 * Math.PI, .85 * Math.PI); c.stroke();
    for (const sd of [-1, 1]) { const px2 = Math.cos(sd > 0 ? .15 * Math.PI : .85 * Math.PI) * 110, py2 = 40 + Math.sin(.15 * Math.PI) * 110; c.fillStyle = ac; c.beginPath(); c.moveTo(px2, py2); c.lineTo(px2 + sd * 34, py2 - 46); c.lineTo(px2 - sd * 4, py2 - 18); c.closePath(); c.fill(); }
    c.lineWidth = 9; c.beginPath(); c.arc(0, -176, 26, 0, TAU); c.stroke();
    c.globalCompositeOperation = 'lighter'; glow(c, 0, 150, 120, P.gold, .9 * lum); c.globalCompositeOperation = 'source-over';
    c.fillStyle = ra('#fff2c4', .55 + .45 * lum); c.beginPath(); c.ellipse(0, 150, 44, 52, 0, 0, TAU); c.fill(); c.strokeStyle = ra('#ffffff', .4); c.lineWidth = 3; c.stroke();
    c.fillStyle = '#8a6a32'; c.fillRect(-22, 98, 44, 18); c.restore();
    // Figur am Ufer, sobald losgelassen
    if (q.spr && rel > .7) { const a = sst(.7, 1, rel); S.drawSprite(c, q.spr, 0, shoreX + 70, sf - 40, 260, { anchor: 'foot', alpha: a }); S.drawSprite(c, q.spr, 0, shoreX + 70, sf - 40, 260, { anchor: 'foot', alpha: a * .45, tint: '#0a0614' }); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, shoreX + 70, sf - 150, 180, P.gold, .3 * a); c.restore(); }
  }

  // =====================================================================================================
  // 6 · mirror — Rückspiegel
  // =====================================================================================================
  function mirror(c, t, o = {}) {
    const P = PAL(o.C, o.pal), q = Object.assign({ bg: null, rear: {}, zoom: 0, flip: 1, face: null, faceK: 0, cabin: 1, mx: 960, my: 236, mw: 620, mh: 190 }, o);
    if (q.bg) q.bg(c, t); else { c.fillStyle = '#04050b'; c.fillRect(0, 0, W, H); }
    const z = ease(clamp(q.zoom));
    if (q.cabin && z < 1) { c.save(); c.globalAlpha = 1 - z; c.fillStyle = '#020204'; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 120); c.quadraticCurveTo(W / 2, 175, 0, 120); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0, 0); c.lineTo(230, 0); c.lineTo(40, H); c.lineTo(0, H); c.fill(); c.beginPath(); c.moveTo(W, 0); c.lineTo(W - 230, 0); c.lineTo(W - 40, H); c.lineTo(W, H); c.fill(); c.restore(); }
    const mx = lerp(q.mx, W / 2, z), my = lerp(q.my, H / 2, z), mw = lerp(q.mw, W + 40, z), mh = lerp(q.mh, H + 40, z), rr = lerp(46, 0, z);
    // Inhalt: Rückansicht (Straße mit Rücklicht) gespiegelt
    const [Rc, R] = S.off('nf.mirror.rear'); R.setTransform(1, 0, 0, 1, 0, 0); R.fillStyle = '#000'; R.fillRect(0, 0, W, H);
    road(R, t, Object.assign({ C: o.C, light: 'tail', hood: 0, haze: 0, speed: 12, lead: 3, camH: 1.6, horizon: 420, rain: .2, posts: 1, curve: .3, appear: 'pass' }, q.rear, { cz: q.rear.cz || (tt => -(q.rear.z0 || 0) - tt * (q.rear.speed || 12)) }));
    if (q.face && q.faceK > 0) { const f = q.face, spr = f.spr; R.save(); R.globalAlpha = ease(clamp(q.faceK)); R.fillStyle = '#05060c'; R.fillRect(0, 0, W, H);
      if (spr) { const s = W * 1.15 / spr.fw; R.drawImage(spr.src, 0, 0, spr.fw, spr.fh, W / 2 - f.eye[0] * spr.fw * s, H * .5 - f.eye[1] * spr.fh * s, spr.fw * s, spr.fh * s);
        R.globalCompositeOperation = 'source-atop'; R.fillStyle = 'rgba(12,14,40,.35)'; R.fillRect(0, 0, W, H); R.globalCompositeOperation = 'lighter'; const ph = (t / 2.4) % 1, bx = lerp(-600, W + 600, ph), gb = R.createLinearGradient(bx - 380, 0, bx + 380, 0);
        gb.addColorStop(0, ra(P.sodium, 0)); gb.addColorStop(.5, ra(P.sodium, .3)); gb.addColorStop(1, ra(P.sodium, 0)); R.fillStyle = gb; R.fillRect(0, 0, W, H); } R.restore(); }
    const fl = clamp(q.flip), sxk = lerp(1, -1, fl) * (Math.abs(lerp(1, -1, fl)) < .05 ? 1 : 1);
    c.save(); S.rr(c, mx - mw / 2, my - mh / 2, mw, mh, rr); c.clip(); c.translate(mx, my); c.scale(sxk, 1);
    const sc = Math.max(mw / W, mh / H), dw = W * sc, dh = H * sc; c.drawImage(Rc, -dw / 2, -dh / 2 - (1 - z) * dh * .05, dw, dh); c.setTransform(1, 0, 0, 1, 0, 0);
    const gl = c.createLinearGradient(mx - mw / 2, my - mh / 2, mx + mw / 2, my + mh / 2); gl.addColorStop(0, 'rgba(255,255,255,.08)'); gl.addColorStop(.4, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(mx - mw / 2, my - mh / 2, mw, mh); c.restore();
    if (z < 1) { c.save(); c.globalAlpha = 1 - z; c.strokeStyle = '#0d0e13'; c.lineWidth = 16; S.rr(c, mx - mw / 2, my - mh / 2, mw, mh, rr); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2; S.rr(c, mx - mw / 2 + 8, my - mh / 2 + 8, mw - 16, mh - 16, rr * .8); c.stroke();
      c.fillStyle = '#0a0b10'; c.fillRect(mx - 14, 0, 28, my - mh / 2); c.restore(); }
  }

  // =====================================================================================================
  // 7 · fog — beschlagene Scheibe, Fingerschrift
  // =====================================================================================================
  function fog(c, t, o = {}) {
    const P = PAL(o.C, o.pal), q = Object.assign({ writes: [], reclose: 0, behind: null, ghost: null, ghostA: .0, seed: 6, haze: '#7f8aa6', density: .5, font: HAND, speed: .5 }, o);
    // dahinter: Nacht scharf
    const [Bc, B] = S.off('nf.fog.B'); B.setTransform(1, 0, 0, 1, 0, 0);
    if (q.behind) q.behind(B, t); else { const g = B.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05060e'); g.addColorStop(1, '#0d0a10'); B.fillStyle = g; B.fillRect(0, 0, W, H);
      bokeh(B, t, { n: 34, speed: q.speed, alpha: .8, seed: q.seed, size: .8 }); }
    if (q.ghost && q.ghostA > 0) { B.save(); B.globalAlpha = q.ghostA; B.globalCompositeOperation = 'lighter'; const gS = q.ghost; S.drawSprite(B, gS.spr, 0, gS.x || 1300, gS.y || 600, gS.h || 900, { tint: gS.tint === undefined ? '#6a7aa8' : gS.tint }); B.restore(); }
    c.drawImage(Bc, 0, 0);
    // Beschlag
    const [Fc, F] = S.off('nf.fog.F'); F.clearRect(0, 0, W, H); F.filter = 'blur(26px)'; F.drawImage(Bc, 0, 0); F.filter = 'none';
    const fg = F.createLinearGradient(0, 0, 0, H); fg.addColorStop(0, ra(q.haze, q.density * .75)); fg.addColorStop(1, ra(mix(q.haze, '#c9d2e4', .5), Math.min(.92, q.density * 1.35))); F.fillStyle = fg; F.fillRect(0, 0, W, H);
    const vg = F.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,12,24,.35)'); F.fillStyle = vg; F.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { const x = h2(i, q.seed) * W, y = h2(i, q.seed + 1) * H, r = .8 + Math.pow(h2(i, q.seed + 2), 3) * 9; F.fillStyle = `rgba(20,24,40,${(.10 + h2(i, 3) * .12).toFixed(3)})`; F.beginPath(); F.arc(x, y + r * .25, r, 0, TAU); F.fill();
      F.fillStyle = `rgba(235,240,255,${(.10 + h2(i, 4) * .22).toFixed(3)})`; F.beginPath(); F.arc(x - r * .25, y - r * .25, r * .55, 0, TAU); F.fill(); }
    // Wischmaske
    const [Kc, K] = S.off('nf.fog.K'); K.clearRect(0, 0, W, H); K.lineCap = 'round'; K.lineJoin = 'round';
    for (const w of q.writes) { const p = clamp((t - w.s) / Math.max(.2, (w.e || w.s + 1) - w.s)); if (p <= 0) continue; const size = w.size || 210;
      K.save(); K.font = `700 ${size}px ${q.font}`; K.textBaseline = 'alphabetic'; const tw = K.measureText(w.w).width, x = w.x == null ? (W - tw) / 2 : w.x, y = w.y || 560, rot = w.rot || -.04;
      K.translate(x, y); K.rotate(rot); K.beginPath(); K.rect(-40, -size * 1.2, 40 + tw * p, size * 1.8); K.clip();
      const rc = clamp(val(w.reclose == null ? q.reclose : w.reclose, t)); K.globalAlpha = 1 - rc * .92; K.fillStyle = '#fff'; K.strokeStyle = '#fff'; K.lineWidth = size * .07; K.fillText(w.w, 0, 0); K.strokeText(w.w, 0, 0);
      // Tropfen
      const nd = Math.max(2, Math.round(w.w.length * .6)); for (let i = 0; i < nd; i++) { const fx = h2(i, q.seed + w.w.length) * tw, td = w.s + (fx / tw) * ((w.e || w.s + 1) - w.s) + .3 + h2(i, 9) * .8; if (t < td) continue;
        const run = Math.min(size * 2.2, (t - td) * (40 + h2(i, 8) * 60)), dx = fx + Math.sin(i) * 6; K.lineWidth = 4 + h2(i, 7) * 4; K.beginPath(); K.moveTo(dx, 4); K.lineTo(dx + Math.sin(run * .02) * 4, 4 + run); K.stroke(); K.beginPath(); K.arc(dx, 4 + run, K.lineWidth * .9, 0, TAU); K.fill(); }
      K.restore(); }
    F.globalCompositeOperation = 'destination-out'; F.drawImage(Kc, 0, 0); F.globalCompositeOperation = 'source-over';
    c.drawImage(Fc, 0, 0);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .1; c.filter = 'blur(3px)'; c.drawImage(Kc, 2, 3); c.filter = 'none'; c.restore();
  }

  // =====================================================================================================
  // 8 · hold — Halte-Prompt, Werte fallen
  // =====================================================================================================
  function hold(c, t, o = {}) {
    const P = PAL(o.C, o.pal), q = Object.assign({ spr: null, label: 'HALTEN', fill: .7, tremor: 0, fail: null, stats: [], meterLabel: '', meter: null, hits: [], cold: 0, lean: .1, otherX: 1560, k: 1, rx: 610, ry: 470 }, o);
    const cold = clamp(q.cold), failed = q.fail != null && t >= q.fail, fu = failed ? clamp((t - q.fail) / 1.2) : 0;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix('#120c14', '#070a14', cold)); g.addColorStop(1, mix('#050306', '#020308', cold)); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 1400, 520, 760, mix(P.gold, '#7aa0ff', cold), .22 * (1 - cold * .5)); c.restore();
    // Figuren: sie hält, „du“ lehnt sich an
    const oxs = q.otherX + ease(fu) * 140, lean = lerp(-q.lean, .03, ease(fu));
    person(c, oxs, 1010, 760, { lean, col: '#030306', rim: mix(P.gold, '#9ab4ff', cold), rimA: .45 * (1 - fu * .5) });
    if (q.spr) { const tr = q.tremor, jx = (h2(Math.floor(t * 30), 1) - .5) * 10 * tr, jy = (h2(Math.floor(t * 30), 2) - .5) * 6 * tr; S.drawSprite(c, q.spr, 0, 1330 + jx, 1010 + jy, 780, { anchor: 'foot' });
      S.drawSprite(c, q.spr, 0, 1330 + jx, 1010 + jy, 780, { anchor: 'foot', tint: '#0a0a1a', alpha: .35 + cold * .25 }); }
    // Ring
    const tr = q.tremor * (failed ? 1 - fu : 1), jx = (h2(Math.floor(t * 30), 5) - .5) * 26 * tr, jy = (h2(Math.floor(t * 30), 6) - .5) * 18 * tr, k = ease(clamp(q.k)), rx = q.rx + jx, ry = q.ry + jy, R = 150;
    let pulse = 0; for (const h of q.hits) { if (h > t) break; pulse = Math.exp(-(t - h) / .2); }
    c.save(); c.globalAlpha *= k * (1 - sst(.6, 1, fu) * .7);
    c.lineWidth = 22; c.strokeStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.arc(rx, ry, R, 0, TAU); c.stroke();
    const fv = clamp(val(q.fill, t));
    if (!failed) { c.strokeStyle = P.gold; c.shadowColor = P.gold; c.shadowBlur = 20 + pulse * 20; c.lineCap = 'round'; c.beginPath(); c.arc(rx, ry, R, -Math.PI / 2, -Math.PI / 2 + fv * TAU); c.stroke(); c.shadowBlur = 0; }
    else { for (let i = 0; i < 12; i++) { const a0 = -Math.PI / 2 + i / 12 * fv * TAU, a1 = a0 + fv * TAU / 12 - .05, fall = fu * fu * (300 + h2(i, 3) * 400), dxs = (h2(i, 4) - .5) * 160 * fu, rot = (h2(i, 5) - .5) * 2 * fu;
      c.save(); c.translate(rx + dxs, ry + fall); c.rotate(rot); c.strokeStyle = mix(P.gold, '#6a7488', fu); c.lineCap = 'butt'; c.beginPath(); c.arc(0, 0, R, a0, a1); c.stroke(); c.restore(); } }
    const bg2 = c.createRadialGradient(rx - 30, ry - 40, 10, rx, ry, 110); bg2.addColorStop(0, failed ? '#2a2d36' : '#3a2f1c'); bg2.addColorStop(1, failed ? '#14161c' : '#1a140c'); c.fillStyle = bg2; c.beginPath(); c.arc(rx, ry, 108 * (1 + pulse * .04), 0, TAU); c.fill();
    c.strokeStyle = ra(failed ? '#8a90a0' : P.gold, .7); c.lineWidth = 4; c.stroke(); S.txt(c, q.label, rx, ry + 2, `700 40px ${UI}`, failed ? '#8a90a0' : '#fff3d6', 'center');
    if (q.meterLabel) { const mv = clamp(q.meter == null ? fv * (failed ? 1 - fu : 1) : val(q.meter, t)); S.txt(c, q.meterLabel, rx - 180, ry + 236, `600 30px ${UI}`, ra(P.hi, .8)); c.fillStyle = 'rgba(255,255,255,.08)'; S.rr(c, rx - 180, ry + 262, 360, 16, 8); c.fill(); c.fillStyle = mix(P.acc, '#8a90a0', fu); S.rr(c, rx - 180, ry + 262, Math.max(16, 360 * mv), 16, 8); c.fill(); }
    c.restore();
    // Werte
    c.save(); c.font = `600 34px ${UI}`; const lw = Math.max(150, ...q.stats.map(st => c.measureText(st.label).width)) + 40; c.restore();
    q.stats.forEach((st, i) => { const a = sst(st.at - .6, st.at - .3, t) * k, y = (q.statY || 230) + i * 86; if (a <= 0) return; const x = lw - 50; c.save(); c.globalAlpha *= a;
      S.txt(c, st.label, 140, y, `600 34px ${UI}`, P.hi); const dv = t < st.at ? st.v0 : lerp(st.v0, st.v1, ease(clamp((t - st.at) / .35))), ghost = t < st.at ? st.v0 : lerp(st.v0, st.v1, ease(clamp((t - st.at - .6) / .8)));
      c.fillStyle = 'rgba(255,255,255,.08)'; S.rr(c, x + 190, y - 12, 460, 24, 12); c.fill(); c.fillStyle = ra('#ff6a5a', .8); S.rr(c, x + 190, y - 12, 460 * ghost, 24, 12); c.fill();
      c.fillStyle = mix(P.gold, '#8fb4ff', clamp((t - st.at) / .5) * .8); S.rr(c, x + 190, y - 12, Math.max(24, 460 * dv), 24, 12); c.fill();
      if (t >= st.at && t < st.at + 1.2) S.txt(c, '−' + Math.round((st.v0 - st.v1) * 100), x + 690, y - 20 - (t - st.at) * 40, `700 32px ${UI}`, ra('#ff8a7a', 1 - (t - st.at) / 1.2)); c.restore(); });
    if (cold > 0) { c.save(); c.globalCompositeOperation = 'color'; c.fillStyle = ra('#4a6aa8', cold * .35); c.fillRect(0, 0, W, H); c.restore(); }
  }

  // =====================================================================================================
  // 9 · vial — Flakon-Pegel
  // =====================================================================================================
  function vial(c, t, o = {}) {
    const P = PAL(o.C, o.pal), q = Object.assign({ img: null, rect: null, level: 1, drain: .12, floor: .06, drops: [], burn: 0, x: 960, y: 520, h: 640, targets: [[120, 300], [1800, 360], [1700, 900]], hits: [], sway: 1, figs: 1, seed: 8 }, o);
    const launched = q.drops.filter(d => d.s <= t).length, lvl = Math.max(q.floor, q.level - q.drain * launched), burn = clamp(q.burn);
    const flick = burn > 0 ? 1 + (h2(Math.floor(t * 30), 3) - .5) * .5 * burn : 1, L = lvl * flick + burn * .8;
    const g = c.createRadialGradient(q.x, q.y, 50, q.x, q.y, 1200); g.addColorStop(0, mix('#140e18', '#2a1a10', L * .4)); g.addColorStop(1, '#030305'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    bokeh(c, t, { n: 14, speed: .3, cols: [P.col, P.gold, P.cyan], alpha: .22, seed: q.seed, size: 1.4 });
    // Silhouetten am Rand (die andern)
    if (q.figs) q.targets.forEach(([tx, ty], i) => { const got = q.drops.filter(d => d.to === i && t >= d.s + 1.1).length, last = q.drops.filter(d => d.to === i && d.s + 1.1 <= t).map(d => d.s + 1.1).pop();
      const bl = last ? Math.exp(-(t - last) / .5) : 0; const side = tx < W / 2 ? -1 : 1; person(c, tx, ty + 520, 700, { col: '#020203', rim: P.gold, rimA: .12 + .1 * got + .5 * bl, lean: side * .05, flip: side > 0 }); });
    // Pendel + Kette
    const sw = Math.sin(t * 1.1) * .06 * q.sway, px = q.x, py = 0; c.save(); c.translate(px, py); c.rotate(sw);
    const by = q.y - q.h * .1; c.strokeStyle = '#6a5530'; c.lineWidth = 5; for (let k = 0; k < Math.floor(by / 22); k++) { c.beginPath(); c.ellipse(0, k * 22 + 11, 5, 10, (k % 2) * 1.57, 0, TAU); c.stroke(); }
    // Glühen
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, by + q.h * .38, q.h * (.9 + L * .6), P.gold, clamp(.12 + .5 * L)); glow(c, 0, by + q.h * .4, q.h * .3, '#fff4d0', clamp(.1 + .6 * L)); c.restore();
    if (q.img && q.rect) { const [rx, ry, rw, rh] = q.rect, hh = q.h, ww = hh * rw / rh; c.filter = `brightness(${(.28 + .82 * Math.min(1.3, L)).toFixed(3)}) saturate(${(.35 + .65 * Math.min(1, L)).toFixed(3)})`;
      c.drawImage(q.img, rx, ry, rw, rh, -ww / 2, by, ww, hh); c.filter = 'none'; }
    else { const r = q.h * .3, cy = by + q.h * .55; c.fillStyle = '#6a5530'; c.fillRect(-r * .45, by + q.h * .12, r * .9, r * .55); c.fillStyle = ra('#fff0c0', .12 + .5 * Math.min(1, L)); c.beginPath(); c.ellipse(0, cy, r, r * 1.12, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4; c.stroke();
      c.strokeStyle = ra('#fff6dc', .3 + .7 * Math.min(1, L)); c.lineWidth = 6; c.beginPath(); c.moveTo(-r * .3, cy - r * .2); c.lineTo(-r * .1, cy + r * .2); c.lineTo(r * .1, cy - r * .2); c.lineTo(r * .3, cy + r * .2); c.stroke(); }
    // Brennen: Funken
    if (burn > 0) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const life = ((t * .8 + h2(i, 5)) % 1), a = burn * (1 - life); const sx2 = (h2(i, 6) - .5) * q.h * .5 * (1 + life), sy2 = by + q.h * .45 - life * q.h * .9;
      c.fillStyle = ra(i % 3 ? P.gold : '#ffffff', a); c.fillRect(sx2, sy2, 3, 3); } c.restore(); }
    c.restore();
    // Lichttropfen zu den andern
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const d of q.drops) { const u = (t - d.s) / 1.1; if (u < 0 || u > 1) continue; const [tx, ty] = q.targets[d.to % q.targets.length], sx0 = q.x + Math.sin(sw) * by, sy0 = by + q.h * .5, e = ease(u);
      const x = lerp(sx0, tx, e) + Math.sin(u * Math.PI) * (d.bend || 120), y = lerp(sy0, ty, e) - Math.sin(u * Math.PI) * 160, r = lerp(26, 8, u);
      glow(c, x, y, r * 3, P.gold, .7 * (1 - u * .4)); c.fillStyle = ra('#fff7dc', .9); c.beginPath(); c.arc(x, y, r * .35, 0, TAU); c.fill(); }
    c.restore();
  }

  // =====================================================================================================
  // 10 · sweep — Scherben aufkehren
  // =====================================================================================================
  function shardSet(seed, n) {
    const key = 's' + seed + '_' + n; if (TEX[key]) return TEX[key];
    const cols = Math.round(Math.sqrt(n * 1.5)), rows = Math.max(2, Math.round(n / cols)), cw = 900 / cols, ch = 600 / rows, P = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const edge = i === 0 || j === 0 || i === cols || j === rows; P.push([-450 + i * cw + (edge ? 0 : (h2(i, j + seed) - .5) * cw * .8), -300 + j * ch + (edge ? 0 : (h2(i + 9, j + seed) - .5) * ch * .8)]); }
    const tri = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c2 = a + cols + 1, d = c2 + 1; if (h2(i, j + seed * 3) > .5) { tri.push([P[a], P[b], P[d]], [P[a], P[d], P[c2]]); } else { tri.push([P[a], P[b], P[c2]], [P[b], P[d], P[c2]]); } }
    const sh = tri.map((pts, i) => { const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3, area = Math.abs((pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1])) / 2;
      const ang = Math.atan2(cy, cx) + (h2(i, 3) - .5) * 1.2, dist = 160 + h2(i, 4) * 640; return { pts: pts.map(p => [p[0] - cx, p[1] - cy]), ox: cx, oy: cy, x0: 900 + cx * .4 + Math.cos(ang) * dist, y0: 520 + cy * .4 + Math.sin(ang) * dist * .62, r0: (h2(i, 5) - .5) * 3, area, i }; });
    return TEX[key] = sh;
  }
  function sweep(c, t, o = {}) {
    const P = PAL(o.C, o.pal), q = Object.assign({ n: 60, seed: 5, strokes: [], words: [], pile: [1520, 860], light: [900, 520], spr: null, sprA: .4, floor: '#1a1310', emph: [] }, o);
    // Boden
    c.fillStyle = q.floor; c.fillRect(0, 0, W, H); for (let i = 0; i < 14; i++) { const y = i * 82 + (i % 2) * 6; c.fillStyle = `rgba(0,0,0,${(.25 + h2(i, 2) * .2).toFixed(3)})`; c.fillRect(0, y, W, 3);
      for (let j = 0; j < 4; j++) { const x = (h2(i, j + 4) * W) | 0; c.fillRect(x, y, 3, 82); } c.fillStyle = `rgba(255,220,180,${(.02 + h2(i, 7) * .03).toFixed(3)})`; c.fillRect(0, y + 3, W, 79); }
    const vg = c.createRadialGradient(q.light[0], q.light[1], 80, q.light[0], q.light[1], 1100); vg.addColorStop(0, 'rgba(255,190,120,.16)'); vg.addColorStop(1, 'rgba(0,0,0,.75)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    // Schaufel
    const [pxp, pyp] = q.pile; c.save(); c.translate(pxp + 60, pyp + 40); c.rotate(-.25); c.fillStyle = '#0c0d12'; S.rr(c, -150, -110, 300, 220, 16); c.fill(); c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 3; c.stroke(); c.fillRect(140, -18, 220, 36); c.restore();
    const sh = shardSet(q.seed, q.n), strokes = q.strokes.slice().sort((a, b) => a - b), E = new Set((q.emph || []).map(w => bare(w).toLowerCase()));
    // Wort → Scherbe (größte zuerst)
    const bySize = sh.slice().sort((a, b) => b.area - a.area), wordOf = new Map(); q.words.forEach((w, i) => { if (bySize[i]) wordOf.set(bySize[i].i, w); });
    const pos = s => { let x = s.x0, y = s.y0, r = s.r0; const tx = pxp + (h2(s.i, 11) - .5) * 220, ty = pyp + (h2(s.i, 12) - .5) * 140;
      for (let j = 0; j < strokes.length; j++) { const u = ease(clamp((t - strokes[j]) / .45)); if (u <= 0) break; const f = (.18 + .3 * h2(s.i, j + 20)) * u; x = lerp(x, tx, f); y = lerp(y, ty, f); r += (h2(s.i, j + 40) - .5) * 1.2 * u; }
      return [x, y, r]; };
    for (const s of sh) { const [x, y, r] = pos(s), w = wordOf.get(s.i), lit = w && t >= w.s ? 1 : 0, ang = r + t * .02;
      c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); s.pts.forEach(p => c.lineTo(p[0], p[1])); c.closePath();
      c.fillStyle = 'rgba(40,48,70,.55)'; c.fill(); c.save(); c.clip();
      if (q.spr) { c.globalAlpha = q.sprA; const sp = q.spr, hh = 760, ww = hh * sp.fw / sp.fh; c.drawImage(sp.src, -s.ox - ww / 2, -s.oy - hh * .48, ww, hh); c.globalAlpha = 1; }
      const spec = Math.pow(Math.max(0, Math.cos(ang * 2 + (x - q.light[0]) * .004 + (y - q.light[1]) * .003)), 6); c.fillStyle = `rgba(255,236,210,${(spec * .5).toFixed(3)})`; c.fillRect(-200, -200, 400, 400);
      c.restore(); c.lineWidth = 2; c.strokeStyle = `rgba(220,235,255,${(.25 + spec * .6).toFixed(3)})`; c.stroke();
      if (lit) { const a = sst(w.s, w.s + .25, t), big = E.has(bare(w.w).toLowerCase()); c.rotate(-r * .7); const fs = Math.max(34, Math.min(120, Math.sqrt(s.area) * (big ? .62 : .5))); c.font = `600 ${fs}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = P.gold; c.shadowBlur = 18 * a; c.fillStyle = ra(big ? P.gold : P.hi, a); c.fillText(bare(w.w), 0, 0); c.shadowBlur = 0; }
      c.restore(); }
    // Besen
    for (const st of strokes) { const u = (t - st + .25) / .95; if (u < 0 || u > 1) continue; const e = ease(clamp(u / .7)), lift = sst(.7, 1, u), bx = lerp(260, pxp - 160, e), byy = lerp(380, pyp - 30, e) - lift * 60;
      c.save(); c.globalAlpha = 1 - lift; c.translate(bx, byy); c.rotate(-.55); c.fillStyle = '#2a2016'; S.rr(c, -170, -36, 340, 72, 14); c.fill(); c.strokeStyle = '#4a3a22'; c.lineWidth = 3; for (let i = -160; i <= 160; i += 10) { c.beginPath(); c.moveTo(i, 30); c.lineTo(i + 8 * Math.sin(i + t * 20), 70); c.stroke(); }
      c.fillStyle = '#3a2d1c'; c.fillRect(-12, -520, 24, 490); c.restore(); }
  }

  // =====================================================================================================
  // passing — Porträt im Vorbeifahren (Variante von Plates.lightSweep; zählt nicht als neue Animation)
  // =====================================================================================================
  function passing(c, t, o = {}) {
    const P = PAL(o.C, o.pal), q = Object.assign({ spr: null, x: 1180, y: 1080, h: 1000, period: 2.1, phase: 0, col: null, dark: .5, frame: 1, bokehA: .45, anchor: 'foot', crop: null }, o);
    c.fillStyle = '#04050b'; c.fillRect(0, 0, W, H); bokeh(c, t, { n: 24, alpha: q.bokehA, seed: 11, size: 1.3, speed: .9 });
    if (q.spr) { const [Fc, F] = S.off('nf.pass'); F.clearRect(0, 0, W, H); S.drawSprite(F, q.spr, 0, q.x, q.y, q.h, { anchor: q.anchor });
      F.globalCompositeOperation = 'source-atop'; F.fillStyle = ra('#0b0f2c', q.dark); F.fillRect(0, 0, W, H); const ph = ((t + q.phase) / q.period) % 1, bx = lerp(-800, W + 800, ph), col = q.col || P.sodium;
      F.globalCompositeOperation = 'source-atop'; const gb = F.createLinearGradient(bx - 460, 0, bx + 460, 0); gb.addColorStop(0, ra(col, 0)); gb.addColorStop(.5, ra(col, .42)); gb.addColorStop(1, ra(col, 0)); F.fillStyle = gb; F.fillRect(0, 0, W, H);
      F.globalCompositeOperation = 'source-over'; c.drawImage(Fc, 0, 0); }
    if (q.frame) { c.save(); c.fillStyle = 'rgba(0,0,0,.85)'; c.beginPath(); c.rect(0, 0, W, H); c.moveTo(120, 160); c.quadraticCurveTo(W / 2, 40, W - 60, 140); c.lineTo(W - 20, H); c.lineTo(80, H); c.closePath(); c.fill('evenodd'); c.restore(); }
  }

  root.Nachtfahrt = { PAL, mix, glow, bokeh, person, beamI, road, indicator, eta, tear, radio, dots, anchor, mirror, fog, hold, vial, sweep, passing, fmtT };
})(typeof window !== 'undefined' ? window : globalThis);
