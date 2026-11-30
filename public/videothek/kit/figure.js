/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* figure.js — Familie „Figur in Bewegung“ (braucht seez-core.js).
 *
 * Gemeinsamer Kern aller Figuren-Animationen: Posen einer Figur auf Bild-, Wort- oder Schlagzeiten.
 *   frameAt / flip  ← KKA „Flipbook auf Zweien“ (flip): Bildwahl auf Zweien/Dreien oder auf dem Schlag
 *   rig             ← FCK SUNO „Puppen-Rig“ (RIG/act, dort Shader): Kopf nickt, Hände gestikulieren auf Wörtern, Körper wippt
 *   dance           ← KKA Etage „Tanzschleife mit Wippen“ (party): Pose pro Schlag, Sinus-Wippen, Stauchen
 *   vowelAt / lipsync / visor ← KKA „Lippensync und Blinzeln“ (head) und Gl1tchs Visor als Mund
 *   marionette      ← AB „Marionette an App-Fäden“: Fäden von App-Fenstern zur Figur, Ruck auf Schlägen
 *   stage           ← FCK SUNO „Bühnen-Performance mit Beat-Schnitt“ (stageShot): Einstellung wechselt alle n Schläge mit Impact
 *   persona         ← FCK SUNO „Vorstellungs-Panel“ (introTex): diagonale Farbfläche, Name, SZ-Nummer, Figur slidet herein
 *   cutin           ← FCK SUNO „Cut-in“ (cutShot): Vollbild-Illustration zoomt und wackelt auf Beat
 * Figur = Sprite (Seez.sprite, PNG mit Alpha); Rig-Punkte als Bruchteile des Bildes (x von links, y von oben), Presets in Fig.RIG.
 */
(function (root) {
  'use strict';
  const S = root.Seez; if (!S) throw new Error('figure.js braucht seez-core.js');
  const { clamp, lerp, ease, eob, sst, h2, rr, txt, font, MONO, HEAVY, rgba, drawSprite, off } = S;
  const W0 = 1920, H0 = 1080;

  // ---------- Bildwahl ----------
  // n Bilder; fps; twos: auf Zweien (Bild hält 2/24 s) → fps wird auf 12 gerundet; pingpong; hits+every: ein Bild pro every Schläge
  function frameAt(t, { n = 1, fps = 12, twos = false, threes = false, pingpong = false, hits = null, every = 1, offset = 0 } = {}) {
    let f;
    if (hits) { let k = 0; for (const h of hits) { if (h > t) break; k++; } f = Math.floor(k / every); }
    else { const r = threes ? 8 : twos ? 12 : fps; f = Math.floor(t * r); }
    f += offset; if (pingpong && n > 1) { const p = 2 * n - 2; f = ((f % p) + p) % p; return f < n ? f : p - f; } return ((f % n) + n) % n;
  }
  function flip(c, t, o = {}) { const { spr, x = W0 / 2, y = 1040, h = 800, anchor = 'foot', flipX = false, alpha = 1, tint = null } = o; if (!spr) return; drawSprite(c, spr, frameAt(t, { n: spr.n, ...o }), x, y, h, { anchor, flip: flipX, alpha, tint }); }

  // ---------- Rig ----------
  // Presets für die Beispiel-Sprites; eigene Figuren: neck (y-Bruchteil Halsansatz), nx (x des Halses), feet (y der Sohlen),
  // hands: [{ r: [x0, y0, x1, y1] Bereich, p: [px, py] Drehpunkt (Schulter/Ellbogen) }]
  const RIG = {
    gl1tch_mic: { neck: .215, nx: .5, feet: .985, hands: [{ r: [.5, .27, .74, .42], p: [.62, .22] }] },
    shift_clockout: { neck: .19, nx: .5, feet: .985, hands: [{ r: [.27, .17, .47, .31], p: [.36, .26] }, { r: [.63, .5, .82, .66], p: [.7, .42] }] },
    drift_front: { neck: .2, nx: .44, feet: .985, hands: [] }, lume_front: { neck: .19, nx: .5, feet: .985, hands: [] },
    splinter_front: { neck: .17, nx: .5, feet: .985, hands: [] }, unknown_front: { neck: .18, nx: .5, feet: .985, hands: [] },
  };
  // Schlagphase 0..1 seit letztem Schlag (dauer = typischer Abstand) und Wortpuls aus einer Liedzeile
  function beatPhase(t, hits, dur = .5) { let last = -1e9; for (const h of hits || []) { if (h > t) break; last = h; } return clamp((t - last) / dur); }
  function wordPulse(t, line) { if (!line) return [0, 0]; let wi = -1; line.words.forEach((w, i) => { if (w.s <= t) wi = i; }); if (wi < 0 || t > line.e + .3) return [0, 0]; return [Math.exp(-(t - line.words[wi].s) * 6), wi]; }
  // mode: 'rap' | 'vibe' | 'talk' | 'idle'; hits = Schläge; line = aktuelle Liedzeile (für Gesten); amp skaliert alles
  function rig(c, t, o = {}) {
    const { spr, rigPts, x = W0 / 2, y = 1040, h = 900, mode = 'vibe', hits = [], line = null, amp = 1, k = 0, flipX = false, alpha = 1, frame = 0 } = o; if (!spr) return;
    const R = rigPts || RIG[spr.name] || { neck: .2, nx: .5, feet: .985, hands: [] };
    const ph = beatPhase(t, hits), nod = ph < .12 ? ph / .12 : Math.exp(-(ph - .12) * 6) * Math.cos((ph - .12) * 9), [wp, wi] = wordPulse(t, line);
    let head = 0, sway = 0, squash = 0, hand = [0, 0]; const br = .006 * Math.sin(t * 2.3 + k);
    if (mode === 'rap') { head = -.17 * nod + .06 * Math.sin(t * 1.7 + k); sway = .07 * Math.sin(t * 1.1 + k); squash = .032 * Math.max(0, nod); hand = [(wi % 2 ? .5 : .25) * wp, .16 * wp * (wi % 3 === 0 ? 1 : -.5)]; }
    else if (mode === 'vibe') { head = -.08 * Math.max(0, nod) + .045 * Math.sin(t * .9 + k * 2); sway = .05 * Math.sin(t * 1.3 + k); squash = .016 * Math.max(0, nod); hand = [.1 * Math.sin(t * 1.3 + k), -.1 * Math.sin(t * 1.1 + k)]; }
    else if (mode === 'talk') { head = -.09 * Math.max(0, nod) + .07 * Math.sin(t * 1.2 + k); sway = .045 * Math.sin(t * 1.0); squash = .012 * Math.max(0, nod); hand = [.3 * wp, -.4 * wp * (wi % 2 ? 1 : .4)]; }
    else { head = .05 * Math.sin(t * .6 + k * 3); sway = .02 * Math.sin(t * .8 + k); hand = [.04 * Math.sin(t * .7 + k), -.04 * Math.sin(t * .75 + k)]; }
    head *= amp; sway *= amp; squash *= amp;
    const fw = Math.round(spr.fw), fh = Math.round(spr.fh), [cv, x2] = off('rig_' + (spr.name || 'x'), fw, fh), k0 = ((frame % spr.n) + spr.n) % spr.n, sx = (k0 % spr.frames) * spr.fw, sy = Math.floor(k0 / spr.frames) * spr.fh;
    x2.clearRect(0, 0, fw, fh);
    // Körper unterhalb des Halses
    const ny = R.neck * fh, px = R.nx * fw; x2.save(); x2.beginPath(); x2.rect(0, ny - 4, fw, fh); x2.clip(); x2.drawImage(spr.src, sx, sy, fw, fh, 0, 0, fw, fh); x2.restore();
    // Hände: ausschneiden, gedreht wieder einsetzen
    (R.hands || []).forEach((hd, i) => { const [a, b, c2, d] = hd.r, rx = a * fw, ry = b * fh, rw = (c2 - a) * fw, rh = (d - b) * fh, pxh = hd.p[0] * fw, pyh = hd.p[1] * fh, ang = hand[i % 2] * .45;
      if (Math.abs(ang) < .002) return; x2.save(); x2.globalCompositeOperation = 'destination-out'; x2.fillRect(rx + 3, ry + 3, rw - 6, rh - 6); x2.restore();
      x2.save(); x2.translate(pxh, pyh); x2.rotate(ang); x2.translate(-pxh, -pyh); x2.drawImage(spr.src, sx + rx, sy + ry, rw, rh, rx, ry, rw, rh); x2.restore(); });
    // Kopf: um den Halsansatz gedreht
    x2.save(); x2.translate(px, ny); x2.rotate(head * .6); x2.translate(-px, -ny); x2.beginPath(); x2.rect(0, 0, fw, ny + 6); x2.clip(); x2.drawImage(spr.src, sx, sy, fw, fh, 0, 0, fw, fh); x2.restore();
    // ins Bild: Fußpunkt, Wippen (Scherung um die Füße), Stauchen, Atmen
    const sc = h / fh, feetY = R.feet * fh; c.save(); c.globalAlpha *= alpha; c.translate(x, y); if (flipX) c.scale(-1, 1); c.transform(1, 0, sway * .5, 1, 0, 0); c.scale(sc * (1 + squash * .5), sc * (1 - squash + br));
    c.drawImage(cv, -px, -feetY); c.restore();
  }

  // ---------- Tanz ----------
  function dance(c, t, o = {}) {
    const { poses = [], hits = [], every = 1, x = W0 / 2, y = 1040, h = 760, bob = .035, squash = .04, flipEvery = 0, alpha = 1, seed = 0 } = o; if (!poses.length) return;
    let n = 0; for (const hh of hits) { if (hh > t) break; n++; } const i = Math.floor(n / every), sp = poses[(i + seed) % poses.length], ph = beatPhase(t, hits), b = Math.exp(-ph * 5);
    c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.scale(1 + squash * b * .5, 1 - squash * b); c.translate(0, -Math.abs(Math.sin(ph * Math.PI)) * h * bob);
    drawSprite(c, sp, 0, 0, 0, h, { anchor: 'foot', flip: flipEvery ? Math.floor(i / flipEvery) % 2 === 1 : false }); c.restore();
  }

  // ---------- Lippen ----------
  // Vokal des gerade gesungenen Lauts: 'A' 'E' 'I' 'O' 'U' oder 'M' (zu) – aus Wort + Fortschritt im Wort
  function vowelAt(line, t) {
    if (!line) return 'M'; const w = line.words.find(w => t >= w.s && t < w.e); if (!w) return 'M';
    const vs = (w.w.toLowerCase().match(/[aeiouäöüy]/g) || []); if (!vs.length) return 'M'; const u = (t - w.s) / Math.max(.05, w.e - w.s); if (u > .85) return 'M';
    const v = vs[Math.min(vs.length - 1, Math.floor(u * vs.length))]; return { a: 'A', ä: 'E', e: 'E', i: 'I', y: 'I', o: 'O', ö: 'O', u: 'U', ü: 'U' }[v] || 'A';
  }
  const OPEN = { A: 1, E: .7, I: .45, O: .85, U: .55, M: 0 };
  // Blinzeln nach Saat: alle 2,5–5 s für 0,12 s
  function blinkAt(t, seed = 0) { let tt = .8 + h2(0, seed) * 2; for (let i = 0; i < 400 && tt < t + 1; i++) { if (t >= tt && t < tt + .12) return true; tt += 2.5 + h2(i, seed + 1) * 2.5; } return false; }
  // heads = { A, E, I, O, U, M, blink? } – Sprites mit gleichem Ausschnitt; fehlende Vokale fallen auf A/M zurück
  function lipsync(c, t, o = {}) { const { heads = {}, line, x = W0 / 2, y = 540, h = 600, seed = 0 } = o; const v = vowelAt(line, t); let sp = (blinkAt(t, seed) && heads.blink) || heads[v] || (v === 'M' ? heads.M : heads.A) || heads.M; if (sp) drawSprite(c, sp, 0, x, y, h); return v; }
  // Mund als Form (für Vektorfiguren) oder als Visor-Equalizer (Gl1tch)
  function mouth(c, t, o = {}) { const { line, x, y, w = 60, col = '#2a0d0d', lip = '#b5534a' } = o; const v = vowelAt(line, t), op = OPEN[v]; c.save(); c.translate(x, y); c.fillStyle = col; c.strokeStyle = lip; c.lineWidth = Math.max(2, w * .06); c.beginPath(); c.ellipse(0, 0, w / 2 * (v === 'O' || v === 'U' ? .6 : 1), Math.max(1.5, w * .32 * op), 0, 0, 6.283); c.fill(); c.stroke(); c.restore(); return v; }
  function visor(c, t, o = {}) { const { line, x, y, w = 160, h = 40, col = '#36f57a', bars = 14 } = o; const op = OPEN[vowelAt(line, t)]; c.save(); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 12;
    for (let i = 0; i < bars; i++) { const u = i / (bars - 1), env = Math.sin(u * Math.PI), a = (.15 + .85 * op * env) * (.6 + .4 * h2(i, Math.floor(t * 20))); const bh = h * a; c.fillRect(x - w / 2 + u * (w - 6), y - bh / 2, 5, bh); } c.restore(); }

  // ---------- Marionette ----------
  // pts: Fadenpunkte an der Figur (Bruchteile), tops: Aufhängepunkte (Bildschirmkoordinaten); jerk = Ruck auf Schlägen
  function marionette(c, t, o = {}) {
    const { spr, x = W0 / 2, y = 1000, h = 760, pts = [[.25, .45], [.75, .45], [.5, .1], [.4, .95], [.6, .95]], tops = null, hits = [], col = '#e9fff0', apps = true, appCol = '#36f57a', labels = ['feed', 'likes', 'push', 'mail', 'cart'] } = o; if (!spr) return;
    const ph = beatPhase(t, hits, .6), jerk = Math.exp(-ph * 6), lift = jerk * 26, sw = Math.sin(t * 1.3) * .06 + jerk * .05 * Math.sin(t * 7);
    const w = h * spr.fw / spr.fh, T = tops || pts.map((p, i) => [x + (p[0] - .5) * w * 1.8, 60 + (i % 2) * 40]);
    c.save(); c.translate(x, y - lift); c.rotate(sw); drawSprite(c, spr, 0, 0, 0, h, { anchor: 'foot' }); c.restore();
    pts.forEach((p, i) => { const lx = p[0] * w - w / 2, ly = p[1] * h - h, ax = x + lx * Math.cos(sw) - ly * Math.sin(sw), ay = y - lift + lx * Math.sin(sw) + ly * Math.cos(sw);
      c.strokeStyle = rgba(col, .8); c.lineWidth = 2; c.beginPath(); c.moveTo(T[i][0], T[i][1]); c.lineTo(ax, ay); c.stroke();
      if (apps) { rr(c, T[i][0] - 70, T[i][1] - 34, 140, 50, 10); c.fillStyle = '#0b0f15'; c.fill(); c.strokeStyle = appCol; c.lineWidth = 2; c.stroke(); txt(c, labels[i % labels.length], T[i][0], T[i][1] - 9, font(18, 700, MONO), appCol, 'center'); } });
  }

  // ---------- Bühne mit Beat-Schnitt ----------
  // shots: [(c, t, i) => …] Einstellungen; Wechsel alle every Schläge; impact = Zoom-Stoß + Blitz auf dem Schnitt
  function stage(c, t, o = {}) {
    const { shots = [], hits = [], every = 4, impact = .12, flashCol = '#fff', t0 = 0 } = o; if (!shots.length) return; let n = 0, last = t0; for (const h of hits) { if (h > t) break; if (h >= t0) { n++; if ((n - 1) % every === 0) last = h; } }
    const i = Math.floor(Math.max(0, n - 1) / every) % shots.length, u = t - last, z = 1 + impact * Math.exp(-u * 7);
    c.save(); c.translate(W0 / 2, H0 / 2); c.scale(z, z); c.translate(-W0 / 2, -H0 / 2); shots[i](c, t, i); c.restore(); if (n > 0) S.flash(c, .35 * Math.exp(-u * 14), flashCol);
  }

  // ---------- Vorstellungs-Panel ----------
  function persona(c, t, o = {}) {
    const { name = 'SHIFT', sz = 'SZ-004', tag = '', col = '#ffd23a', spr = null, k = 1, seed = 3, ink = '#05070a', dots = true } = o; const e = eob(clamp(k));
    c.fillStyle = ink; c.fillRect(0, 0, W0, H0);
    c.save(); c.translate((1 - e) * 600, 0); c.beginPath(); c.moveTo(560, 0); c.lineTo(W0 + 600, 0); c.lineTo(W0 + 600, H0); c.lineTo(260, H0); c.closePath(); c.clip(); c.fillStyle = col; c.fillRect(0, 0, W0 + 600, H0);
    if (dots) { c.fillStyle = 'rgba(0,0,0,.22)'; for (let yy = 0; yy < H0; yy += 18) for (let xx = (yy / 18) % 2 ? 9 : 0; xx < W0; xx += 18) { c.beginPath(); c.arc(xx, yy, 2 + 6 * (xx / W0), 0, 6.283); c.fill(); } }
    c.strokeStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 70; i++) { c.lineWidth = 1 + h2(i, seed) * 4; const yy = h2(i + 1, seed) * H0, sh = (t * 900 * (.5 + h2(i, seed + 2))) % 600; c.beginPath(); c.moveTo(300 + h2(i + 2, seed) * 600 + sh, yy); c.lineTo(W0 + 600, yy - 260); c.stroke(); }
    c.restore(); c.fillStyle = ink; c.beginPath(); c.moveTo(530, 0); c.lineTo(575, 0); c.lineTo(275, H0); c.lineTo(230, H0); c.fill();
    if (spr) drawSprite(c, spr, 0, lerp(-300, 330, e), 1080, 1000, { anchor: 'foot' });
    c.save(); c.translate(1290 + (1 - e) * 500, 600); c.rotate(-.12); c.font = `900 210px ${HEAVY}`; const fs = Math.min(210, 210 * 1080 / c.measureText(name).width); c.font = `900 ${fs.toFixed(0)}px ${HEAVY}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.lineWidth = 22; c.strokeStyle = ink; c.lineJoin = 'round'; c.strokeText(name, 0, 0); c.fillStyle = '#fff'; c.fillText(name, 0, 0);
    const lab = sz + (tag ? ' · ' + tag : ''); c.font = `800 44px ${MONO}`; const lw = c.measureText(lab).width + 40; c.fillStyle = ink; c.fillRect(-lw / 2, 30, lw, 64); c.fillStyle = col; c.fillText(lab, 0, 78); c.restore();
  }

  // ---------- Cut-in ----------
  function cutin(c, t, o = {}) {
    const { img, t0 = 0, dur = 2, zoom = [1.02, 1.18], shake = 0, speed = null, speedCol = '#ff2d8a', focus = [.5, .45] } = o; if (!img) return; const u = clamp((t - t0) / dur), z = lerp(zoom[0], zoom[1], ease(u));
    if (speed) { c.fillStyle = speedCol; c.fillRect(0, 0, W0, H0); c.strokeStyle = 'rgba(255,255,255,.75)'; const f = Math.floor(t * 12); for (let i = 0; i < 90; i++) { const a = h2(i, f) * 6.283, r0 = 260 + h2(i + 1, f) * 300; c.lineWidth = 2 + h2(i + 2, f) * 7; c.beginPath(); c.moveTo(960 + Math.cos(a) * r0, 540 + Math.sin(a) * r0); c.lineTo(960 + Math.cos(a) * 1400, 540 + Math.sin(a) * 1400); c.stroke(); } }
    const src = img.fw ? img.src : img, iw = img.fw || src.width, ih = img.fh || src.height, s = Math.max(W0 / iw, H0 / ih) * z, f2 = Math.floor(t * 30);
    c.save(); c.translate((h2(f2, 1) - .5) * shake * 30, (h2(f2, 2) - .5) * shake * 30); c.drawImage(src, 0, 0, iw, ih, W0 / 2 - iw * s * focus[0], H0 / 2 - ih * s * focus[1], iw * s, ih * s); c.restore();
  }

  root.Fig = { RIG, frameAt, flip, beatPhase, wordPulse, rig, dance, vowelAt, blinkAt, lipsync, mouth, visor, marionette, stage, persona, cutin };
})(typeof window !== 'undefined' ? window : globalThis);
