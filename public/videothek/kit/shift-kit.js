/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* shift-kit.js — Shifts Requisiten (braucht seez-core.js; Uhren in motifs.js, Stempel in words.js).
 *
 * Shift (SZ-004): Splitter der Schichten und Stempelkarten. Blauer Overall mit Reflexstreifen, blauer Helm,
 * Stempelkarte am Gürtel, Energy-Drink, Anker-Tattoo. Leitsatz: „Wir arbeiten für ein schönes Leben, welches wir nebenbei verpassen.“
 * Herkunft: AUFSTIEGSTRAUM (Neufassung) person/elevator/clock/Akten/Gitter, CVE-10 Schichtplan/Stempeluhr, BIC drei Jobs.
 * Alles parametrisiert (Farben aus Seez.CHAR.shift, Zeiten als Argumente), deterministisch, (c, t, o).
 *
 *   puppet(c, t, o)      Vektorfigur im Blaumann mit Gehzyklus (Vater / Kind / Shift): walk, scale, helmet, can, card
 *   card(c, o) / cardSprite(o)   Stempelkarte mit Kommen/Gehen-Zeilen; als Sprite für Motifs.swarm („Stempelkarten-Regen“)
 *   stampClock(c, t, o)  Stechuhr-Automat: Karte fährt ein, KLACK auf den Schlag (hits), Zeitstempel druckt
 *   elevator(c, t, o)    goldener Fahrstuhl: Rahmen glüht, Türen open 0..1, Etagenanzeige, Lichtlinien auf Schlägen
 *   files(c, t, o)       Akten wirbeln und fallen, Aktenzeichen statt Gesichter, optional rote Tönung und Riss
 *   bars(c, t, o)        Gitterstäbe schieben sich vor das Ziel (k 0..1)
 *   conveyor(c, t, o)    Fließband mit Teilen (Dosen, Kisten, Karten), Takt = Schläge
 *   corridor(c, t, o)    Endlosflur mit Türrahmen (Piktogramm-Gang), Fluchtpunkt frei
 */
(function (root) {
  'use strict';
  const S = root.Seez; if (!S) throw new Error('shift-kit.js braucht seez-core.js');
  const { clamp, lerp, ease, eob, sst, h2, rr, txt, font, MONO, HEAVY, rgba } = S;
  const C = S.CHAR.shift, W0 = 1920, H0 = 1080;

  function seg(c, x1, y1, x2, y2, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  // Figur: Fußpunkt (x, y), scale 1 ≈ 150 px hoch; walk = Schrittfrequenz (0 = steht), tired 0..1 = gebeugt
  function puppet(c, t, o = {}) {
    const { x = 960, y = 900, scale = 3, walk = 7, phase = 0, suit = C.suit, stripe = C.stripe, helmet = C.helmet, skin = '#d9a67e', edge = null, tired = 0, flip = false, can = false, card = true, kind = 'adult', alpha = 1, rim = null } = o;
    const step = walk ? Math.sin(t * walk + phase) : 0, arm = -step, child = kind === 'child', sc = scale * (child ? .7 : 1);
    c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.scale(flip ? -sc : sc, sc); c.rotate(tired * .12);
    if (rim) { c.shadowColor = rim; c.shadowBlur = 18; }
    const bob = walk ? Math.abs(step) * -2 : 0; c.translate(0, bob);
    seg(c, -10, -48, -14 + step * 22, 0, 15, suit); seg(c, 12, -48, 15 - step * 22, 0, 15, suit);          // Beine
    c.fillStyle = '#2a2420'; c.fillRect(-24 + step * 22, -5, 20, 7); c.fillRect(6 - step * 22, -5, 20, 7);      // Stiefel
    c.fillStyle = suit; c.beginPath(); c.moveTo(-21, -110); c.lineTo(21, -110); c.lineTo(28, -44); c.lineTo(-26, -44); c.closePath(); c.fill();
    seg(c, -20, -101, -34 + arm * 14, -55 + tired * 8, 12, suit); seg(c, 20, -101, 35 - arm * 14, -55 + tired * 8, 12, suit);
    c.shadowBlur = 0;
    c.strokeStyle = stripe; c.lineWidth = 4; c.beginPath(); c.moveTo(-23, -73); c.lineTo(24, -73); c.stroke(); c.beginPath(); c.moveTo(-13 + step * 18, -18); c.lineTo(-3 + step * 18, -18); c.moveTo(9 - step * 18, -18); c.lineTo(19 - step * 18, -18); c.stroke();
    c.fillStyle = skin; c.beginPath(); c.arc(0, -136, child ? 20 : 19, 0, 6.283); c.fill();
    if (!child) { c.fillStyle = helmet; c.beginPath(); c.arc(0, -140, 22, Math.PI, 0); c.fill(); c.fillRect(-26, -142, 52, 6); }
    else { c.fillStyle = '#2b2018'; c.beginPath(); c.arc(0, -142, 20, Math.PI * 1.05, -.05); c.fill(); }
    if (card) { c.fillStyle = '#f3ead2'; c.fillRect(14, -60, 12, 16); c.fillStyle = '#b4412f'; c.fillRect(14, -60, 12, 3); }
    if (can) { c.fillStyle = '#c8ccd2'; c.fillRect(31 - arm * 14, -62, 9, 16); c.fillStyle = C.col; c.fillRect(31 - arm * 14, -57, 9, 4); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = 2; c.beginPath(); c.arc(0, -136, 20, 0, 6.283); c.stroke(); }
    c.restore();
  }

  // Stempelkarte (Fußpunkt oben links); rows = [['06:00','14:12'], …]; punched = Anzahl gestempelter Zeilen (Bruch = halb)
  function card(c, o = {}) {
    const { x = 0, y = 0, w = 220, h = 340, name = 'SHIFT · SZ-004', week = 'KW 47', rows = [['05:58', '14:06'], ['05:57', '14:11'], ['05:59', '14:02'], ['05:56', '15:40'], ['05:58', '']], punched = 5, paper = '#f3ead2', ink = '#2a3550', red = '#b4412f', rot = 0 } = o;
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.translate(-w / 2, -h / 2); c.fillStyle = paper; c.fillRect(0, 0, w, h); c.fillStyle = red; c.fillRect(0, 0, w, h * .08);
    const fs = w * .065; txt(c, name, w * .06, h * .14, font(fs, 800, MONO), ink); txt(c, week, w * .94, h * .14, font(fs, 700, MONO), ink, 'right');
    const top = h * .2, rh = (h * .76) / 7; ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].forEach((d, i) => { const yy = top + i * rh; c.fillStyle = rgba(ink, .25); c.fillRect(w * .04, yy + rh, w * .92, 1); txt(c, d, w * .06, yy + rh * .55, font(fs, 700, MONO), ink);
      const r = rows[i]; if (!r) return; const vis = clamp(punched - i); if (vis <= 0) return; txt(c, r[0], w * .36, yy + rh * .55, font(fs * 1.05, 700, MONO), red); if (vis > .5 && r[1]) txt(c, r[1], w * .7, yy + rh * .55, font(fs * 1.05, 700, MONO), r[1] > '15' ? red : ink); });
    c.restore();
  }
  const CARDS = {};
  function cardSprite(o = {}) { const k = JSON.stringify(o); if (CARDS[k]) return CARDS[k]; const cv = S.canvas(o.w || 220, o.h || 340, x => card(x, { ...o, x: 0, y: 0 })); return CARDS[k] = S.sprite(cv, { name: 'stempelkarte' }); }

  // Stechuhr-Automat: hits = Zeiten, zu denen gestempelt wird (KLACK); hour/minute laufen über motifs.analogClock
  function stampClock(c, t, o = {}) {
    const { x = 960, y = 540, s = 1, hits = [], body = '#3a4250', trim = C.col, hour = 5, speed = .03, label = 'ZEITERFASSUNG', show = true } = o;
    let last = -1; for (const h of hits) if (h <= t) last = h; const kick = last < 0 ? 0 : Math.exp(-(t - last) / .12);
    c.save(); c.translate(x, y); c.scale(s, s); c.translate(0, kick * 6);
    // Karte steckt oben im Schlitz: fährt beim Stempeln hinein und wieder heraus (hinter dem Gehäuse gezeichnet)
    const inK = last < 0 ? 0 : ease(clamp((t - last) / .18)) * (1 - ease(clamp((t - last - .5) / .3)));
    card(c, { x: -60, y: -380 + inK * 110, w: 120, h: 180, punched: 0, rows: [] });
    rr(c, -170, -230, 340, 460, 26); c.fillStyle = body; c.fill(); c.lineWidth = 6; c.strokeStyle = rgba(trim, .7); c.stroke();
    rr(c, -80, -236, 160, 14, 6); c.fillStyle = '#0b0f15'; c.fill();                          // Schlitz
    txt(c, label, 0, -196, font(20, 800, MONO), trim, 'center');
    if (root.Motifs) root.Motifs.analogClock(c, t, { x: 0, y: -50, r: 100, hour, speed, col: trim, hand: '#fff3cc', face: '#0b1220', lw: 6 });
    rr(c, -150, 120, 300, 80, 14); c.fillStyle = '#0b0f15'; c.fill();
    const hh = Math.floor(hour), mm = Math.floor(((hour % 1) + t * speed) * 60) % 60; txt(c, String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'), 0, 160, font(46, 800, MONO), kick > .3 ? '#fff' : trim, 'center');
    c.restore();
    if (show && kick > .05) { c.save(); c.globalAlpha *= kick; txt(c, 'KLACK', x, y + 300 * s, font(64 * s, 900, HEAVY), trim, 'center'); c.restore(); }
  }

  // Goldener Fahrstuhl: open 0..1, floor = Zahl/Text der Anzeige, pulse 0..1 (Schlag) lässt Lichtlinien aufblitzen
  function elevator(c, t, o = {}) {
    const { x = 640, y = 340, s = 1, open = 0, floor = null, pulse = 0, gold = '#f7c263', light = '#ffdb89', door = '#886336', inside = null, cage = 0 } = o;
    c.save(); c.translate(x, y); c.scale(s, s); const flick = .7 + .3 * Math.sin(t * 9) ** 2;
    c.shadowColor = '#ffbf48'; c.shadowBlur = 55 * flick + pulse * 60; c.fillStyle = gold; c.fillRect(-160, -280, 320, 560); c.shadowBlur = 0;
    c.fillStyle = '#321e17'; c.fillRect(-147, -267, 294, 534); c.fillStyle = light; c.fillRect(-130, -250, 260, 500);
    if (inside) { c.save(); c.beginPath(); c.rect(-130, -250, 260, 500); c.clip(); inside(c, t); c.restore(); }
    const d = clamp(open); c.fillStyle = door; c.fillRect(-130, -250, 130 * (1 - d), 500); c.fillRect(130 * d, -250, 130 * (1 - d), 500);
    c.strokeStyle = '#ffe5a2'; c.lineWidth = 5; c.strokeRect(-148, -268, 296, 536);
    if (cage > 0) { c.strokeStyle = '#2b2b30'; c.lineWidth = 14; for (let i = 0; i < 7; i++) { const xx = -130 + i * 43.3; c.beginPath(); c.moveTo(xx, -250); c.lineTo(xx, -250 + 500 * ease(clamp(cage * 1.4 - i * .06))); c.stroke(); } }
    if (floor != null) { rr(c, -60, -340, 120, 50, 8); c.fillStyle = '#140c08'; c.fill(); txt(c, String(floor), 0, -314, font(30, 800, MONO), '#ffcf5a', 'center'); }
    if (pulse > .02) { c.globalAlpha = pulse; c.strokeStyle = '#ffe9b0'; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i - 4.5) * .22; c.lineWidth = 3; c.beginPath(); c.moveTo(Math.cos(a) * 300, Math.sin(a) * 300); c.lineTo(Math.cos(a) * (520 + pulse * 200), Math.sin(a) * (520 + pulse * 200)); c.stroke(); } }
    c.restore();
  }

  // Akten: n Blätter wirbeln, fallen; labels = Aktenzeichen; tint = rote Tönung 0..1; crack = Risslinie 0..1
  function files(c, t, o = {}) {
    const { n = 26, seed = 0, labels = ['Az. 4711/BG', 'BG-Unfall', '§ 8 SGB VII', 'Az. 17 O 233', 'Schaden-Nr. 0815', 'Anlage K3'], tint = 0, crack = 0, speed = 1, paper = '#efe9dc', W = W0, H = H0 } = o;
    for (let i = 0; i < n; i++) {
      const r = k => h2(i * 17 + k, seed), sp = (90 + r(0) * 260) * speed, x = r(1) * W + Math.sin(t * (1 + r(2)) + i) * 80, y = ((r(3) * (H + 400) + t * sp) % (H + 400)) - 200, rot = t * (r(4) - .5) * 4 + r(5) * 6, sx = Math.cos(t * (1.5 + r(6) * 2) + i);
      c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, 1); c.fillStyle = paper; c.fillRect(-70, -95, 140, 190); c.fillStyle = rgba('#000000', .55);
      for (let l = 0; l < 7; l++) c.fillRect(-55, -55 + l * 18, 110 * (l % 3 === 2 ? .6 : .95), 4);
      txt(c, labels[i % labels.length], -55, -78, font(13, 800, MONO), '#9a2a20');
      if (tint > 0) { c.fillStyle = rgba('#d3302a', .45 * tint); c.fillRect(-70, -95, 140, 190); }
      c.restore();
    }
    if (crack > 0) { c.save(); c.strokeStyle = '#ff3b30'; c.lineWidth = 6; c.shadowColor = '#ff3b30'; c.shadowBlur = 20; c.beginPath(); let px = W * .5, py = 0; c.moveTo(px, py); const steps = 14, m = Math.floor(steps * clamp(crack)); for (let k = 1; k <= m; k++) { px = W * .5 + (h2(k, seed + 9) - .5) * 260; py = k * H / steps; c.lineTo(px, py); } c.stroke(); c.restore(); }
  }

  // Gitter: k 0..1 schiebt Stäbe von oben vor (x0..x1); col, n
  function bars(c, t, o = {}) {
    const { k = 1, n = 10, x0 = 300, x1 = 1620, y0 = 0, y1 = H0, col = '#1c1f26', hi = '#5b6270', lw = 26 } = o; if (k <= 0) return;
    for (let i = 0; i < n; i++) { const x = lerp(x0, x1, n > 1 ? i / (n - 1) : .5), u = ease(clamp(k * 1.5 - i * .05)); if (u <= 0) continue; const yb = lerp(y0, y1, u);
      c.fillStyle = col; c.fillRect(x - lw / 2, y0, lw, yb - y0); c.fillStyle = hi; c.fillRect(x - lw / 2 + 4, y0, 4, yb - y0); }
    c.fillStyle = col; c.fillRect(x0 - 40, y0 + (y1 - y0) * .12 * ease(clamp(k)), x1 - x0 + 80, 22);
  }

  // Fließband: Teile wandern pro Schlag ein Feld weiter (hits) oder gleichmäßig (speed)
  function conveyor(c, t, o = {}) {
    const { y = 820, x0 = -100, x1 = 2020, gap = 220, hits = null, speed = 120, items = ['can', 'box', 'card'], belt = '#1a1f27', rail = C.col, seed = 0 } = o;
    let off; if (hits && hits.length) { let k = 0, last = 0; for (const h of hits) { if (h > t) break; k++; last = h; } off = (k - 1 + ease(clamp((t - last) / .22))) * gap; } else off = t * speed;
    c.fillStyle = belt; c.fillRect(x0, y, x1 - x0, 40); c.fillStyle = rail; c.fillRect(x0, y - 6, x1 - x0, 6);
    for (let xx = x0 - (off % 60); xx < x1; xx += 60) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(xx, y + 8, 30, 24); }
    for (let i = -2; i < (x1 - x0) / gap + 2; i++) {
      const kidx = i - Math.floor(off / gap), xx = x0 + i * gap + (off % gap), type = items[((kidx % items.length) + items.length) % items.length];
      c.save(); c.translate(xx, y); if (type === 'can') { c.fillStyle = '#c8ccd2'; c.fillRect(-22, -90, 44, 90); c.fillStyle = C.col; c.fillRect(-22, -62, 44, 26); txt(c, 'VOLT', 0, -49, font(14, 900, HEAVY), '#111', 'center'); }
      else if (type === 'box') { c.fillStyle = '#9b7a4f'; c.fillRect(-50, -80, 100, 80); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-50, -46, 100, 8); }
      else card(c, { x: -36, y: -110, w: 72, h: 110, punched: 0, rows: [] });
      c.restore();
    }
  }

  // Endlosflur: Türrahmen ziehen zum Fluchtpunkt (speed Rahmen/s); col = Rahmen, glow = Leitfarbe der Lampen
  function corridor(c, t, o = {}) {
    const { vx = W0 / 2, vy = H0 * .45, speed = .8, n = 9, col = '#1b2534', wall = '#0c121b', floor = '#111a26', glow = C.col, W = W0, H = H0 } = o;
    c.fillStyle = wall; c.fillRect(0, 0, W, H); c.fillStyle = floor; c.beginPath(); c.moveTo(0, H); c.lineTo(vx - 40, vy + 60); c.lineTo(vx + 40, vy + 60); c.lineTo(W, H); c.closePath(); c.fill();
    for (let i = n; i >= 0; i--) { const z = ((i - t * speed) % n + n) % n + .6, s = 1 / z, w = 900 * s, h = 1250 * s, x = vx - w / 2, y = vy + 60 - h * .78;
      c.globalAlpha = clamp(1.4 - z / n); c.strokeStyle = col; c.lineWidth = Math.max(2, 40 * s); c.strokeRect(x, y, w, h);
      c.fillStyle = glow; c.shadowColor = glow; c.shadowBlur = 30 * s; c.fillRect(vx - 60 * s, y + 10 * s, 120 * s, 10 * s); c.shadowBlur = 0; }
    c.globalAlpha = 1;
  }

  root.ShiftKit = { puppet, card, cardSprite, stampClock, elevator, files, bars, conveyor, corridor };
})(typeof window !== 'undefined' ? window : globalThis);
