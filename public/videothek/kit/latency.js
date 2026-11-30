/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* latency.js — Familie „Verzögerung und Übertragung“ (Lag), braucht seez-core.js.
 *
 * Entstanden für LATENCY LOVE (Gl1tch, 2026-11-23): Bildsprache aus Latenz, Delay, Paketverlust, Zeilensprung und
 * verlorenen Schlüsselbildern. Nichts davon gab es vorher im Baukasten, in anim-lib oder in den Song-Szenen als Hauptidee.
 * Jede Funktion ist figurenfrei: Figur = Sprite (Seez.sprite, auch Streifen), Bild = Zeichenfunktion (c, t) im
 * 1920×1080-Raster, Farben aus der Palette Seez.CHAR[x] (o.C), Texte als Parameter.
 *
 *   shadow      Figur und Schatten entkoppelt: der Schatten an der Wand läuft um delay hinterher; was „die Kontrolle“
 *               (Fadenkreuz, Etiketten) erfasst, ist immer nur die verspätete Kopie
 *   lateWords   Wort-Typo mit Latenz: am Sungzeitpunkt nur ein Platzhalter, das Wort selbst kommt +Δ zu spät
 *               (mit ms-Stempel); Echo-Schichten (Double Layer) über taps
 *   slitScan    Zeilen-Zeitversatz: jedes Band eines Bildes zeigt einen anderen Zeitpunkt (Rolling Shutter)
 *   interlace   Zeilensprung-Laden: das Bild kommt in Durchgängen (8/4/2/1), Zeilen aus einer zweiten Quelle kommen
 *               zu spät oder gar nicht; Halbbild-Modus (field) wechselt zwei Bilder zeilenweise (Flackern)
 *   datamosh    Schlüsselbild verloren: die Bewegung der neuen Szene schiebt die Pixel des alten Bildes weiter
 *   traceroute  Ping-Route auf einer Rasterkarte mit Hop-Liste; unbeantwortete Hops „* * *“ bleiben Fragezeichen
 *   delayWall   Kachelwand, jede Kachel dieselbe Szene mit eigenem Delay (Sampler-Pads leuchten auf ihrem
 *               verspäteten Schlag); sync → 1 zieht alle Kacheln in den Gleichtakt
 *   Helfer:     duo (Duotone-Sprite für Tusche-Figuren), fig (Figur mit Leuchtkontur), hud (Latenz-Anzeige), reticle
 *
 * Regeln: deterministisch (nur Seez.h2, kein Math.random/Date), jede Funktion (c, t, …) zeichnet ein Bild aus t.
 * Zwischenleinwände über Seez.off (1920×1080), daher dürfen Zeichenfunktionen das volle Raster annehmen.
 */
(function (root) {
  'use strict';
  const S = root.Seez; if (!S) throw new Error('latency.js braucht seez-core.js');
  const { clamp, lerp, ease, sst, h2, rgba, MONO } = S;
  const W = 1920, H = 1080;
  const eout = x => 1 - Math.pow(1 - clamp(x), 3);
  const PAL = o => o.C || S.CHAR.gl1tch;
  const mono = (px, w = 500) => `${w} ${Math.round(px)}px ${MONO}`;
  const bare = w => String(w).replace(/[.,:;!?„“"’'–-]+$/g, '').replace(/^[„“"’']+/, '');

  // ---------------------------------------------------------------- Helfer
  // Duotone eines Sprites (Helligkeit → dunkel..hell, Alpha bleibt). Für Tusche-Figuren auf dunklem Grund.
  function duo(spr, dark = '#0b0f24', light = '#eef4ff', { gamma = 1 } = {}) {
    if (!spr) return spr; const key = 'duo:' + dark + light + gamma; if (spr.tints[key]) return spr.tints[key];
    const cv = S.canvas(spr.src.width, spr.src.height), x = cv.getContext('2d'); x.drawImage(spr.src, 0, 0);
    const id = x.getImageData(0, 0, cv.width, cv.height), d = id.data, A = hex(dark), B = hex(light);
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const l = Math.pow((d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) / 255, gamma); d[i] = A[0] + (B[0] - A[0]) * l; d[i + 1] = A[1] + (B[1] - A[1]) * l; d[i + 2] = A[2] + (B[2] - A[2]) * l; }
    x.putImageData(id, 0, 0);
    return spr.tints[key] = { src: cv, n: spr.n, frames: spr.frames, fw: spr.fw, fh: spr.fh, name: (spr.name || '') + '·duo', tints: {} };
  }
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };

  // Figur zeichnen (Fuß-Anker), optional mit Leuchtkontur rim = Farbe
  function fig(c, spr, i, x, y, h, { flip = false, alpha = 1, rot = 0, rim = null, rimW = 4, tint = null } = {}) {
    if (!spr) return;
    if (rim) { c.save(); c.globalAlpha *= alpha * .9; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; S.drawSprite(c, spr, i, x + Math.cos(a) * rimW, y + Math.sin(a) * rimW, h, { flip, rot, tint: rim, anchor: 'foot' }); } c.restore(); }
    S.drawSprite(c, spr, i, x, y, h, { flip, alpha, rot, tint, anchor: 'foot' });
  }

  // Fadenkreuz (eigene Zeichnung, nicht anim-lib.reticle): Ecken, Ring, Beschriftung; lock 0..1 zieht die Ecken zusammen
  function reticle(c, x, y, s, t, { col = '#ff4fa8', lock = 0, label = '', sub = '', lost = 0 } = {}) {
    const r = s * lerp(1.5, 1, ease(lock)), k = s * .32, fl = lost > 0 && Math.floor(t * 14) % 2 ? .25 : 1;
    c.save(); c.globalAlpha *= fl; c.strokeStyle = col; c.lineWidth = 3;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(x + sx * r, y + sy * (r - k)); c.lineTo(x + sx * r, y + sy * r); c.lineTo(x + sx * (r - k), y + sy * r); c.stroke(); }
    c.setLineDash([6, 10]); c.lineDashOffset = -t * 40; c.beginPath(); c.arc(x, y, r * .62, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.moveTo(x, y - 14); c.lineTo(x, y + 14); c.stroke();
    if (label) { c.font = mono(22, 700); c.fillStyle = col; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(label, x + r + 12, y - r + 22); }
    if (sub) { c.font = mono(18); c.fillStyle = rgba(col, .8); c.fillText(sub, x + r + 12, y - r + 48); }
    c.restore();
  }

  // Latenz-Anzeige: „Δ 120 ms“ + Verlauf (Säulen auf den Schlägen), ruhig, oben links
  function hud(c, t, { C, delay = .12, x = 64, y = 60, label = 'latenz', A = null, n = 24, live = true, jitter = .15 } = {}) {
    C = C || S.CHAR.gl1tch; const ms = Math.round(delay * 1000 * (1 + jitter * (h2(Math.floor(t * 6), 3) - .5)));
    c.save(); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (live) { c.fillStyle = Math.floor(t * 2) % 2 ? '#ff3b5c' : rgba('#ff3b5c', .35); c.beginPath(); c.arc(x + 9, y - 9, 8, 0, 7); c.fill(); }
    c.font = mono(30, 700); c.fillStyle = C.hi; c.fillText(`Δ ${ms} ms`, x + 30, y);
    c.font = mono(17); c.fillStyle = rgba(C.hi, .55); c.fillText(label, x + 30, y + 26);
    const b0 = A ? A.count(t) : Math.floor(t * 1.5);
    for (let i = 0; i < n; i++) { const b = b0 - n + i; if (b < 0) continue; const v = .3 + .7 * h2(b, 11) * (.4 + delay * 2); c.fillStyle = i === n - 1 ? C.col : rgba(C.col, .35); c.fillRect(x + 230 + i * 9, y - v * 34, 6, v * 34); }
    c.restore();
  }

  // ---------------------------------------------------------------- 1 · shadow
  // spr: Sprite (Streifen erlaubt), fps: Bildrate des Streifens, pose(tt) → {x, y, h, i, flip, rot, a} (Fuß-Anker; alles optional),
  // delay (s) je Schatten, taps Anzahl Schatten (Echo), feedback Abfall je Tap, cast: Projektion an die Wand {dx, dy, skew, sy, sx},
  // shadowCol, figSpr (Figur anders als Schatten, z. B. duo()), rim (Leuchtkontur der Figur),
  // grab: {t0, lock, lost, label, sub, col, size} – Fadenkreuz „Kontrolle“: sieht nur die verspätete Kopie und rastet auf dem Schatten ein,
  // labels: [{text, at, on:'shadow'|'figure', v (Höhe 0..1), col, strike}] – Etiketten, die an Figur bzw. Schatten kleben,
  // leave: {at, dx, dur} – die Figur geht (verlässt das Bild), der Schatten bleibt zurück und folgt erst delay später.
  // Rückgabe: {fig:{x,y}, shadow:{x,y}} (Bildmitte der Figur bzw. des ersten Schattens).
  function shadow(c, t, o = {}) {
    const C = PAL(o), spr = o.spr, fps = o.fps ?? 10, d = o.delay ?? .25, taps = o.taps ?? 1, fb = o.feedback ?? .55;
    const cast = Object.assign({ dx: 170, dy: -6, skew: -.32, sy: .94, sx: 1.04 }, o.cast || {});
    const leave = o.leave || null;
    const P = tt => { const p = Object.assign({ x: 960, y: 1000, h: 760, i: Math.floor(Math.max(0, tt) * fps), flip: false, rot: 0, a: 1 }, o.pose ? o.pose(tt) : {});
      if (leave && tt > leave.at) { const u = eout((tt - leave.at) / (leave.dur ?? 1.6)); p.x += (leave.dx ?? 1400) * u; } return p; };
    const shCol = o.shadowCol || C.acc, out = { fig: null, shadow: null, taps: [] };
    // Schatten (der fernste zuerst)
    for (let k = taps; k >= 1; k--) {
      const p = P(t - k * d), a = Math.pow(fb, k - 1) * (o.shadowAlpha ?? .8) * p.a, hh = p.h * cast.sx;
      const fx = p.x + cast.dx * (1 + .25 * (k - 1)), fy = p.y + cast.dy;
      c.save(); c.translate(fx, fy); c.transform(1, 0, cast.skew, cast.sy, 0, 0);
      S.drawSprite(c, spr, p.i, 0, 0, hh, { flip: p.flip, rot: p.rot, alpha: a, tint: shCol, anchor: 'foot' });
      c.restore();
      out.taps[k] = { x: fx - cast.skew * hh * .55, y: fy - hh * .55 * cast.sy, h: hh * cast.sy, hh, foot: [fx, fy] };
    }
    out.shadow = out.taps[1];
    const p0 = P(t); out.fig = { x: p0.x, y: p0.y - p0.h * .55, h: p0.h };
    fig(c, o.figSpr || spr, p0.i, p0.x, p0.y, p0.h, { flip: p0.flip, rot: p0.rot, alpha: p0.a, rim: o.rim || null, rimW: o.rimW ?? 4 });
    // Etiketten
    for (const L of o.labels || []) {
      if (t < L.at) continue; const tgt = L.on === 'figure' ? { x: p0.x, y: p0.y, h: p0.h } : (() => { const s = out.shadow; return { x: s.foot[0] - cast.skew * s.hh * (L.v ?? .62), y: s.foot[1], h: s.h }; })();
      const lx = L.on === 'figure' ? tgt.x + (L.dx ?? -40) : tgt.x + (L.dx ?? 40), ly = tgt.y - tgt.h * (L.v ?? .62), pop = 1 + .35 * Math.exp(-(t - L.at) * 12), col = L.col || (L.on === 'figure' ? C.col : '#ff4fa8');
      c.save(); c.translate(lx, ly); c.scale(pop, pop); c.rotate(L.rot ?? (L.on === 'figure' ? -.03 : .05));
      c.font = mono(L.size || 40, 800); const tw = c.measureText(L.text).width + 36;
      c.fillStyle = rgba(C.bg || '#000', .82); c.fillRect(-tw / 2, -32, tw, 64); c.strokeStyle = col; c.lineWidth = 4; c.strokeRect(-tw / 2, -32, tw, 64);
      c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L.text, 0, 2);
      if (L.strike != null && t > L.strike) { const u = eout((t - L.strike) / .25); c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.moveTo(-tw / 2 - 6, 4); c.lineTo(-tw / 2 - 6 + (tw + 12) * u, -2); c.stroke(); }
      c.restore();
    }
    // Kontrolle: das Fadenkreuz kommt herein und rastet auf der verspäteten Kopie ein
    const g = o.grab; if (g && t >= g.t0) {
      const s = out.shadow, tx = s.x, ty = s.y, u = eout((t - g.t0) / (g.fly ?? .7)), lock = g.lock != null ? sst(g.lock, g.lock + .25, t) : 0;
      const sx = lerp(g.from ? g.from[0] : W + 200, tx, u), sy = lerp(g.from ? g.from[1] : -100, ty, u), lost = g.lost != null && t > g.lost ? 1 : 0;
      const jx = lost ? (h2(Math.floor(t * 20), 5) - .5) * 60 : 0, jy = lost ? (h2(Math.floor(t * 20), 9) - .5) * 60 : 0;
      reticle(c, sx + jx, sy + jy, g.size || 120, t, { col: g.col || '#ff4fa8', lock, label: lost ? (g.lostLabel || 'ZIEL VERLOREN') : lock > .5 ? (g.label || 'ERFASST') : 'suche …', sub: lost ? '' : lock > .5 ? (g.sub || `Δ ${Math.round(d * 1000)} ms alt`) : '', lost });
    }
    return out;
  }

  // ---------------------------------------------------------------- 2 · lateWords
  // line {words:[{w,s,e}]}; delay (s, Zahl oder (i, w) => s); x, y, size, maxW, align ('center'|'left'), rowGap;
  // col (Wort), ghost (Platzhalter), acc (Stempel), stamp (ms-Stempel zeigen), caps, font (Familie), weight;
  // taps / tapDelay / tapDy: Echo-Schichten (Double Layer) – Wiederholungen +k·tapDelay, versetzt und blasser;
  // hold: Nachlauf nach Zeilenende; spinner: Platzhalter als Ladekreis statt Strich; down: Zeilen ab y nach unten (sonst endet die letzte Zeile auf y).
  function lateWords(c, t, line, o = {}) {
    if (!line) return null; const C = PAL(o);
    const { x = W / 2, y = H * .82, size = 64, maxW = W * .86, align = 'center', rowGap = size * 1.35, col = C.hi, ghost = rgba(C.hi, .28), acc = C.col, stamp = true, caps = false,
      family = MONO, weight = 700, taps = 0, tapDelay = .35, tapDy = -size * .9, hold = .6, spinner = false, alpha = 1 } = o;
    const dl = typeof o.delay === 'function' ? o.delay : () => (o.delay ?? .12);
    if (t < line.s - .1 || (!o.keep && t > line.e + hold + (taps ? taps * tapDelay : 0) + 1e-3 + Math.max(0, dl(line.words.length - 1, line.words[line.words.length - 1])))) return null;
    c.save(); c.globalAlpha *= alpha; c.font = `${weight} ${size}px ${family}`; c.textBaseline = 'alphabetic';
    const toks = line.words.map((w, i) => ({ w, i, s: caps ? w.w.toLocaleUpperCase('de') : w.w })), sp = c.measureText(' ').width;
    toks.forEach(k => { k.wd = c.measureText(k.s).width; });
    const rows = []; let cur = [], cw = 0; for (const k of toks) { if (cur.length && cw + sp + k.wd > maxW) { rows.push(cur); cur = []; cw = 0; } cw += (cur.length ? sp : 0) + k.wd; cur.push(k); } if (cur.length) rows.push(cur);
    const lay = []; rows.forEach((r, ri) => { const rw = r.reduce((a, k, i) => a + k.wd + (i ? sp : 0), 0); let xx = align === 'center' ? x - rw / 2 : x; const yy = o.down ? y + ri * rowGap : y + (ri - (rows.length - 1)) * rowGap; r.forEach(k => { lay.push({ ...k, x: xx, y: yy }); xx += k.wd + sp; }); });
    const drawLayer = (shiftT, dy, a, tint) => {
      for (const k of lay) {
        const ts = k.w.s + shiftT, d = dl(k.i, k.w), ta = ts + d; if (t < ts) continue;
        if (t < ta) { // Platzhalter: zur Sungzeit sichtbar, das Wort selbst ist noch unterwegs
          c.save(); c.globalAlpha *= a; c.strokeStyle = ghost; c.lineWidth = 3;
          if (spinner) { const r = size * .28, cx = k.x + k.wd / 2, cy = k.y + dy - size * .33; c.beginPath(); c.arc(cx, cy, r, t * 9, t * 9 + 4.2); c.stroke(); }
          else { c.setLineDash([10, 8]); c.strokeRect(k.x, k.y + dy - size * .78, k.wd, size * .95); c.setLineDash([]); c.fillStyle = ghost; if (Math.floor(t * 8) % 2) c.fillRect(k.x + 4, k.y + dy - size * .7, 4, size * .8); }
          c.restore(); continue;
        }
        const u = t - ta, pop = 1 + .22 * Math.exp(-u * 14), off = 9 * Math.exp(-u * 8);
        c.save(); c.globalAlpha *= a; c.translate(k.x + k.wd / 2, k.y + dy); c.scale(pop, pop); c.textAlign = 'center';
        if (off > .4) { c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(C.col, .8); c.fillText(k.s, -off, 0); c.fillStyle = rgba(C.acc, .8); c.fillText(k.s, off, 0); c.globalCompositeOperation = 'source-over'; }
        c.fillStyle = tint || col; c.fillText(k.s, 0, 0); c.restore();
        if (stamp && d > .005 && shiftT === 0) { const sa = u < .7 ? 1 : Math.max(.3, 1 - (u - .7) * 1.5); c.save(); c.globalAlpha *= a * sa; c.font = mono(Math.max(14, size * .26), 600); c.fillStyle = acc; c.textAlign = 'left'; c.fillText(`+${Math.round(d * 1000)}ms`, k.x + k.wd - size * .1, k.y + dy - size * .82); c.restore(); c.font = `${weight} ${size}px ${family}`; }
      }
    };
    for (let k = taps; k >= 1; k--) drawLayer(k * tapDelay, k * tapDy, Math.pow(.5, k), rgba(C.acc, 1));
    drawLayer(0, 0, 1, null);
    c.restore(); return lay;
  }

  // ---------------------------------------------------------------- 3 · slitScan
  // draw(cc, tt): zeichnet das Bild zur Zeit tt ins volle Raster. rect: Bereich, bands: Zahl der Bänder, dir 'y' (Zeilen) | 'x' (Spalten),
  // delay: größter Versatz (s), shape: 'lin' | 'rev' | 'center' | 'wave' | (u, t) => 0..1, freq/speed für 'wave', q: Zeitraster (s),
  // edge: Farbe der Bandkanten (Stärke nach Zeitunterschied), clear: Grundfarbe der Zwischenleinwand (null = transparent).
  const SHAPES = { lin: u => u, rev: u => 1 - u, center: u => Math.abs(u - .5) * 2, wave: (u, t, o) => .5 + .5 * Math.sin(Math.PI * 2 * (u * (o.freq ?? 1.5) - t * (o.speed ?? .6))) };
  function slitScan(c, t, draw, o = {}) {
    const r = o.rect || { x: 0, y: 0, w: W, h: H }, n = o.bands ?? 40, d = o.delay ?? .5, dir = o.dir || 'y', q = o.q ?? 1 / 30;
    const shape = typeof o.shape === 'function' ? o.shape : SHAPES[o.shape || 'lin'];
    const groups = new Map();
    for (let i = 0; i < n; i++) { const u = (i + .5) / n, tq = Math.round((t - d * clamp(shape(u, t, o))) / q) * q; if (!groups.has(tq)) groups.set(tq, []); groups.get(tq).push(i); }
    const [cv, x] = S.off('lag-slit', W, H), bandT = [];
    for (const [tq, idx] of groups) {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); if (o.clear) { x.fillStyle = o.clear; x.fillRect(0, 0, W, H); }
      x.save(); draw(x, tq); x.restore();
      for (const i of idx) { bandT[i] = tq;
        if (dir === 'y') { const y0 = Math.floor(r.y + r.h * i / n), y1 = Math.floor(r.y + r.h * (i + 1) / n); c.drawImage(cv, r.x, y0, r.w, y1 - y0, r.x, y0, r.w, y1 - y0); }
        else { const x0 = Math.floor(r.x + r.w * i / n), x1 = Math.floor(r.x + r.w * (i + 1) / n); c.drawImage(cv, x0, r.y, x1 - x0, r.h, x0, r.y, x1 - x0, r.h); } }
    }
    if (o.edge) { c.save(); for (let i = 1; i < n; i++) { const dt = Math.abs(bandT[i] - bandT[i - 1]); if (dt < 1e-6) continue; c.fillStyle = rgba(o.edge, clamp(dt / Math.max(.05, d) * 6) * .7);
      if (dir === 'y') c.fillRect(r.x, Math.floor(r.y + r.h * i / n) - 1, r.w, 2); else c.fillRect(Math.floor(r.x + r.w * i / n) - 1, r.y, 2, r.h); } c.restore(); }
    return bandT;
  }

  // ---------------------------------------------------------------- 4 · interlace
  // a(cc): Grundbild (das „perfekte“), b(cc): ankommendes Bild; k: Ladefortschritt 0..1; row: Zeilenhöhe (px);
  // stretch: noch fehlende Zeilen wiederholen die letzte angekommene Zeile von b (statt a zu zeigen);
  // late: Anteil Zeilen, die zu spät kommen (erst bei k > 1, bis k = 1 + lateSpan; bis dahin als Lücke in missCol);
  // seed; field: {hz, phase} → Halbbild-Modus: gerade Zeilen a, ungerade b, Wechsel hz-mal pro Sekunde (Flackern), mix 0..1;
  // hud: {x, y, label} kleine Ladeanzeige.
  function interlace(c, t, o = {}) {
    const C = PAL(o), row = o.row ?? 8, R = Math.ceil(H / row), k = o.k ?? 1, late = o.late ?? 0, lateSpan = o.lateSpan ?? .35, seed = o.seed ?? 7;
    const [ca, xa] = S.off('lag-il-a', W, H), [cb, xb] = S.off('lag-il-b', W, H);
    xa.clearRect(0, 0, W, H); if (o.a) { xa.save(); o.a(xa); xa.restore(); }
    xb.clearRect(0, 0, W, H); if (o.b) { xb.save(); o.b(xb); xb.restore(); }
    if (o.field) { // Halbbilder
      const f = o.field, ph = Math.floor(t * (f.hz ?? 12) + (f.phase ?? 0)) % 2, mix = f.mix ?? 1;
      c.drawImage(ca, 0, 0);
      for (let r = 0; r < R; r++) if ((r + ph) % 2 === 0 && h2(r, seed + Math.floor(t * (f.hz ?? 12))) < mix) c.drawImage(cb, 0, r * row, W, row, 0, r * row, W, row);
      return;
    }
    const passOf = r => r % 8 === 0 ? 0 : r % 8 === 4 ? 1 : r % 4 === 2 ? 2 : 3, cnt = [0, 0, 0, 0], idx = [];
    for (let r = 0; r < R; r++) { const p = passOf(r); idx[r] = cnt[p]++; }
    const arrive = r => { const p = passOf(r), base = (p + idx[r] / cnt[p]) / 4; return late > 0 && h2(r, seed) < late ? 1 + h2(r, seed + 1) * lateSpan : base; };
    c.drawImage(ca, 0, 0);
    let lastB = -1;
    for (let r = 0; r < R; r++) {
      const ar = arrive(r), y = r * row;
      if (k >= ar) { c.drawImage(cb, 0, y, W, row, 0, y, W, row); lastB = r; }
      else if (ar > 1) { c.fillStyle = o.missCol || rgba(C.acc, .55); c.fillRect(0, y, W, row); if (h2(r, Math.floor(t * 10)) > .6) { c.fillStyle = rgba(C.hi, .5); c.fillRect(h2(r, 3) * W, y, 40 + h2(r, 4) * 200, row); } }
      else if (o.stretch && lastB >= 0) c.drawImage(cb, 0, lastB * row, W, row, 0, y, W, row);
    }
    if (o.hud) { const hx = o.hud.x ?? 64, hy = o.hud.y ?? H - 70, pct = Math.round(clamp(k) * 100), miss = late > 0 && k < 1 + lateSpan;
      c.save(); c.font = mono(24, 700); c.fillStyle = C.hi; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillText(`${o.hud.label || 'lade'} · durchgang ${Math.min(4, 1 + Math.floor(clamp(k) * 4))}/4 · ${pct} %`, hx, hy);
      if (miss && k >= 1) { c.fillStyle = C.acc; c.fillText('zeilen kommen zu spät …', hx, hy + 32); }
      c.restore(); }
  }

  // ---------------------------------------------------------------- 5 · datamosh
  // from(cc): Bild beim letzten Schlüsselbild (eingefroren), to(cc, tt): neue Szene (bewegt), t0: Schlüsselbild verloren,
  // block (px), vel [vx, vy] (px/s, Grundbewegung), swirl (px/s Wirbel aus Rauschen), mask 'to' (nur wo die neue Szene Inhalt hat) | 'all',
  // thr (Alpha-Schwelle der Maske), residual 0..1 (wie viel vom echten neuen Bild durchscheint), refresh: Zeit des nächsten
  // Schlüsselbilds (danach sauber), edge: Blockkanten zeigen (Farbe).
  function datamosh(c, t, o = {}) {
    const B = o.block ?? 24, cols = Math.ceil(W / B), rows = Math.ceil(H / B), t0 = o.t0 ?? 0, dt = Math.max(0, t - t0), vel = o.vel || [220, 0], sw = o.swirl ?? 120;
    const [ca, xa] = S.off('lag-dm-a', W, H), [cb, xb] = S.off('lag-dm-b', W, H), [cm, xm] = S.off('lag-dm-m', cols, rows);
    xa.clearRect(0, 0, W, H); if (o.from) { xa.save(); o.from(xa); xa.restore(); }
    xb.clearRect(0, 0, W, H); if (o.to) { xb.save(); o.to(xb, t); xb.restore(); }
    if (o.refresh != null && t >= o.refresh) { c.drawImage(cb, 0, 0); return; }
    let m = null; if ((o.mask || 'to') === 'to') { xm.clearRect(0, 0, cols, rows); xm.drawImage(cb, 0, 0, cols, rows); m = xm.getImageData(0, 0, cols, rows).data; }
    c.drawImage(ca, 0, 0);
    const thr = (o.thr ?? .2) * 255, sp = sst(0, .4, dt);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = m ? m[(j * cols + i) * 4 + 3] : 255; if (a < thr) continue;
      const nx = S.vnoise(i * .15, j * .15, 3) - .5, ny = S.vnoise(i * .15 + 9, j * .15, 5) - .5;
      let dx = (vel[0] + nx * sw * 2) * dt * sp, dy = (vel[1] + ny * sw * 2) * dt * sp;
      // Block greift alte Pixel stromaufwärts (Bewegungsvektoren ohne neues Schlüsselbild)
      let sx = ((i * B - dx) % W + W) % W, sy = ((j * B - dy) % H + H) % H; sx = Math.min(W - B, sx); sy = Math.min(H - B, sy);
      c.drawImage(ca, sx, sy, B, B, i * B, j * B, B, B);
    }
    const res = o.residual ?? .15; if (res > 0) { c.save(); c.globalAlpha = res; c.drawImage(cb, 0, 0); c.restore(); }
    if (o.edge && m) { c.save(); c.strokeStyle = rgba(o.edge, .35); c.lineWidth = 1; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (m[(j * cols + i) * 4 + 3] < thr) continue; if (h2(i * 31 + j, Math.floor(t * 8)) > .93) c.strokeRect(i * B + .5, j * B + .5, B - 1, B - 1); } c.restore(); }
  }

  // ---------------------------------------------------------------- 6 · traceroute
  // hops: [{name, ms (null = keine Antwort), at}], from (Start), target (Ziel), map: {x,y,w,h}, list: {x,y,w,h}, seed (Lage der Knoten),
  // pts: [[x,y], …] eigene Knotenlage (0..1 in map), title, timeoutAt (Zeit der Meldung „Zeitüberschreitung“), size (Schrift der Liste).
  function traceroute(c, t, o = {}) {
    const C = PAL(o), hops = o.hops || [], mp = o.map || { x: 80, y: 120, w: 1060, h: 820 }, ls = o.list || { x: 1200, y: 120, w: 640, h: 820 }, seed = o.seed ?? 4, fs = o.size ?? 28;
    c.save();
    // Karte: Punktraster, schwach
    c.fillStyle = rgba(C.hi, .05); c.fillRect(mp.x, mp.y, mp.w, mp.h); c.strokeStyle = rgba(C.hi, .18); c.lineWidth = 2; c.strokeRect(mp.x, mp.y, mp.w, mp.h);
    for (let gy = 0; gy < 26; gy++) for (let gx = 0; gx < 34; gx++) { const v = S.vnoise(gx * .18, gy * .18, seed); if (v < .48) continue; c.fillStyle = rgba(C.hi, .07 + (v - .48) * .5); c.fillRect(mp.x + 20 + gx * (mp.w - 40) / 33 - 2, mp.y + 20 + gy * (mp.h - 40) / 25 - 2, 4, 4); }
    const N = hops.length + 1, pts = [];
    for (let i = 0; i < N; i++) { const p = o.pts && o.pts[i] ? o.pts[i] : [.08 + .84 * i / Math.max(1, N - 1), .5 + (h2(i, seed) - .5) * .7]; pts.push([mp.x + p[0] * mp.w, mp.y + p[1] * mp.h]); }
    // Kanten + Paket
    for (let i = 1; i < N; i++) {
      const h = hops[i - 1], a = pts[i - 1], b = pts[i]; if (t < h.at - .45) break; const u = eout((t - (h.at - .45)) / .45), ok = h.ms != null;
      c.strokeStyle = ok ? rgba(C.col, .85) : rgba(C.acc, .8); c.lineWidth = ok ? 3 : 2; if (!ok) c.setLineDash([8, 10]);
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(lerp(a[0], b[0], u), lerp(a[1], b[1], u)); c.stroke(); c.setLineDash([]);
      if (u < 1) { c.fillStyle = C.hi; c.beginPath(); c.arc(lerp(a[0], b[0], u), lerp(a[1], b[1], u), 7, 0, 7); c.fill(); }
    }
    // Knoten
    for (let i = 0; i < N; i++) {
      const h = i ? hops[i - 1] : { name: o.from || 'start', ms: 0, at: -1e9 }, [x, y] = pts[i]; if (t < h.at) continue; const ok = h.ms != null, pop = 1 + .5 * Math.exp(-(t - h.at) * 10);
      c.save(); c.translate(x, y); c.scale(pop, pop);
      if (ok) { c.fillStyle = C.bg || '#000'; c.strokeStyle = C.col; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.stroke(); c.fillStyle = C.col; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill(); }
      else { const bl = Math.floor(t * 3) % 2; c.strokeStyle = C.acc; c.lineWidth = 3; c.setLineDash([5, 5]); c.beginPath(); c.arc(0, 0, 20, 0, 7); c.stroke(); c.setLineDash([]); c.font = mono(30, 800); c.fillStyle = bl ? C.acc : rgba(C.acc, .45); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 2); }
      c.restore();
      c.font = mono(19, 600); c.fillStyle = ok ? rgba(C.hi, .85) : C.acc; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(ok ? h.name : '* * *', x, y + (i % 2 ? 46 : -30));
    }
    // Liste
    c.fillStyle = rgba(C.bg || '#000', .7); c.fillRect(ls.x, ls.y, ls.w, ls.h); c.strokeStyle = rgba(C.hi, .18); c.strokeRect(ls.x, ls.y, ls.w, ls.h);
    c.font = mono(fs * .8, 700); c.fillStyle = C.col; c.textAlign = 'left'; c.fillText(o.title || `traceroute ${o.target || 'ziel'}`, ls.x + 24, ls.y + 48);
    hops.forEach((h, i) => { if (t < h.at) return; const y = ls.y + 110 + i * fs * 1.7, ok = h.ms != null;
      c.font = mono(fs, 600); c.fillStyle = rgba(C.hi, .5); c.fillText(String(i + 1).padStart(2, ' '), ls.x + 24, y);
      c.fillStyle = ok ? C.hi : C.acc; c.fillText(ok ? h.name : '* * *', ls.x + 24 + fs * 2, y);
      c.textAlign = 'right'; c.fillStyle = ok ? C.col : C.acc; c.fillText(ok ? `${h.ms} ms` : '?', ls.x + ls.w - 24, y); c.textAlign = 'left'; });
    if (o.timeoutAt != null && t > o.timeoutAt) { const bl = Math.floor(t * 4) % 2; c.font = mono(fs * .85, 700); c.fillStyle = bl ? C.acc : rgba(C.acc, .5); c.fillText(o.timeoutText || 'Zeitüberschreitung · keine Antwort', ls.x + 24, ls.y + ls.h - 30); }
    c.restore();
  }

  // ---------------------------------------------------------------- 7 · delayWall
  // draw(cc, tt, i): Szene im vollen Raster zur Zeit tt (Kachel i); cols, rows, rect, gap, delay (s je Stufe),
  // order 'row' | 'diag' | 'spiral' | 'seed', live (Kachel ohne Delay, Standard 0), sync 0..1 (1 = alle im Gleichtakt),
  // labels (ms je Kachel; label(di, i, live) → Text für eigene Beschriftung), steps: [Stufe je Kachel] statt order, pads (Sampler-Pads: leuchten auf ihrem eigenen, verspäteten Schlag), A (Seez.audio), radius, frame (Farbe der Rahmen).
  function delayWall(c, t, draw, o = {}) {
    const C = PAL(o), cols = o.cols ?? 4, rows = o.rows ?? 4, r = o.rect || { x: 60, y: 60, w: W - 120, h: H - 120 }, gap = o.gap ?? 14, d = o.delay ?? .12, sync = clamp(o.sync ?? 0), live = o.live ?? 0;
    const cw = (r.w - gap * (cols - 1)) / cols, ch = (r.h - gap * (rows - 1)) / rows, n = cols * rows, A = o.A, rad = o.radius ?? 12;
    const step = i => { if (o.steps) return o.steps[i] ?? i; const cx = i % cols, cy = Math.floor(i / cols), ord = o.order || 'diag';
      if (ord === 'row') return i; if (ord === 'diag') return cx + cy; if (ord === 'seed') return Math.floor(h2(i, o.seed ?? 2) * n);
      const ring = Math.min(cx, cy, cols - 1 - cx, rows - 1 - cy); return (Math.max(cols, rows) / 2 - ring) | 0; };
    const s0 = step(live);
    for (let i = 0; i < n; i++) {
      const cx = i % cols, cy = Math.floor(i / cols), x = r.x + cx * (cw + gap), y = r.y + cy * (ch + gap), di = Math.max(0, step(i) - s0) * d * (1 - sync), tt = t - di;
      c.save(); S.rr(c, x, y, cw, ch, rad); c.clip(); c.fillStyle = o.cellBg || C.bg || '#000'; c.fillRect(x, y, cw, ch);
      c.translate(x, y); c.scale(cw / W, ch / H); draw(c, tt, i); c.restore();
      const beat = A ? A.pulse(tt, .18) : 0, isLive = i === live;
      c.save(); S.rr(c, x, y, cw, ch, rad);
      if (o.pads) { c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(isLive ? C.col : C.acc, .22 * beat); c.fill(); c.globalCompositeOperation = 'source-over'; }
      c.lineWidth = isLive ? 4 : 2; c.strokeStyle = isLive ? C.col : rgba(o.frame || C.hi, .25 + .5 * beat); c.stroke();
      if (o.labels !== false) { c.font = mono(Math.max(14, ch * .085), 700); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = isLive ? C.col : rgba(C.hi, .75); c.fillText(o.label ? o.label(di, i, isLive) : isLive ? 'LIVE' : `+${Math.round(di * 1000)} ms`, x + 12, y + ch - 12); }
      c.restore();
    }
  }

  root.Lag = { duo, fig, reticle, hud, shadow, lateWords, slitScan, interlace, datamosh, traceroute, delayWall, SHAPES, bare };
})(typeof window !== 'undefined' ? window : globalThis);
