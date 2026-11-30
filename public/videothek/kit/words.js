/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* words.js — Familie „Wort-Typo“ (braucht seez-core.js). Liedzeilen immer wörtlich, Wort für Wort auf ihre Zeit.
 *
 *   twoFont  ← GE drawWords („Zwei-Schriften-Hook“, auch über Rorschach/Ringe/Schwarm): betonte Wörter in Versalien
 *              (Anton/Impact), der Rest kursiv (Tinos/Times), Pop beim Einsatz, Farbversatz in zwei Farben
 *   caption  ← ruhige Untertitel-Zeile (Mono oder UI), Wörter blenden auf ihre Zeit ein, Rest gedimmt
 *   stamp    ← BIC „GEPLANT“-Stempel / Shift „ERLEDIGT“: Gummistempel mit Einschlag
 * Parameter statt fester Werte: Farben (Seez.CHAR[x]), betonte Wörter (emph), Größe, Position, Zeilenumbruch.
 * Für Google-Fonts im Dokument: <link href="https://fonts.googleapis.com/css2?family=Anton&family=Tinos:ital,wght@1,700&display=block" rel="stylesheet">
 */
(function (root) {
  'use strict';
  const S = root.Seez; if (!S) throw new Error('words.js braucht seez-core.js');
  const { clamp, h2, sst, eob } = S;
  const W0 = 1920, H0 = 1080;
  const keyOf = w => w.replace(/[.,:;!?„“"’']+/g, '').toLowerCase();

  // line: {words:[{w,s,e}]}; emph: Set/Array kleingeschriebener Wörter oder (w,i)=>bool; capsFrom: ab dieser Zeit alles Versalien
  function twoFont(c, t, line, o = {}) {
    if (!line) return;
    const { emph = [], caps = false, capsFrom = null, x = W0 / 2, y = H0 / 2, maxW = W0 * .9, rowGap = H0 * .22, size = 92, capSize = 132, col = '#f6f2ff', rgb = ['rgba(0,229,255,.85)', 'rgba(255,43,214,.85)'],
      split = 0, jitter = 0, hold = .55, fontItalic = 'Tinos, "Times New Roman", serif', fontCaps = 'Anton, Impact, sans-serif', alpha = 1 } = o;
    if (t > line.e + hold && !o.keep) return;
    const isE = typeof emph === 'function' ? emph : (set => (w) => set.has(keyOf(w.w)))(new Set([...emph].map(keyOf)));
    const items = line.words.map((w, i) => { const raw = w.w.replace(/[.,:!?]+$/, ''), cp = caps || (capsFrom != null && w.s >= capsFrom) || isE(w, i); return { w, txt: cp ? raw.toLocaleUpperCase('de') : raw, cp }; });
    const n = items.length, rows = n > 4 ? [items.slice(0, Math.ceil(n / 2)), items.slice(Math.ceil(n / 2))] : [items], big = caps ? 1.5 : 1;
    c.save(); c.globalAlpha *= alpha;
    rows.forEach((row, ri) => {
      const fonts = row.map(it => it.cp ? `${Math.round(capSize * big)}px ${fontCaps}` : `italic 700 ${Math.round(size * big)}px ${fontItalic}`);
      const widths = row.map((it, i) => { c.font = fonts[i]; return c.measureText(it.txt).width; });
      const sum = widths.reduce((a, b) => a + b, 0), gap = row.length > 1 ? Math.max(56, Math.min(200, (maxW * .89 - sum) / (row.length - 1))) : 0, total = sum + gap * (row.length - 1), sc = Math.min(1, maxW / total);
      const yy = rows.length === 1 ? y : y + (ri ? .55 : -.45) * rowGap; let xx = x - total * sc / 2;
      row.forEach((it, i) => {
        const w = widths[i] * sc; if (t < it.w.s) { xx += w + gap * sc; return; }
        const pop = 1 + .14 * Math.exp(-(t - it.w.s) * 16), dx = 2.5 + 5 * split, j = (h2(Math.round(t * 30) * 7 + i, ri) - .5) * 4 * jitter;
        c.save(); c.translate(xx + w / 2 + j, yy); c.scale(pop * sc, pop * sc); c.font = fonts[i]; c.textAlign = 'center'; c.textBaseline = 'middle';
        if (rgb) { c.globalCompositeOperation = 'lighter'; c.fillStyle = rgb[0]; c.fillText(it.txt, -dx, 0); c.fillStyle = rgb[1]; c.fillText(it.txt, dx, 0); c.globalCompositeOperation = 'source-over'; }
        c.fillStyle = col; c.fillText(it.txt, 0, 0); c.restore(); xx += w + gap * sc;
      });
    });
    c.restore();
  }

  // Ruhige Zeile: gesungene Wörter voll, kommende gedimmt (dim = null blendet sie aus); box = dunkle Unterlegung
  function caption(c, t, line, o = {}) {
    if (!line) return;
    const { x = W0 / 2, y = H0 * .88, size = 44, col = '#fff', dim = 'rgba(255,255,255,.22)', font = S.MONO, weight = 700, align = 'center', maxW = W0 * .86, box = null, hold = .5, fadeIn = .12, accent = null, accentWords = [] } = o;
    const a = sst(line.s - .25, line.s, t) * (1 - sst(line.e + hold - .2, line.e + hold, t)); if (a <= 0) return;
    c.save(); c.globalAlpha *= a; let fs = size; c.font = `${weight} ${fs}px ${font}`; const full = line.words.map(w => w.w).join(' '); let tw = c.measureText(full).width;
    if (tw > maxW) { fs *= maxW / tw; c.font = `${weight} ${fs}px ${font}`; tw = c.measureText(full).width; }
    let xx = align === 'center' ? x - tw / 2 : align === 'right' ? x - tw : x; c.textBaseline = 'middle'; c.textAlign = 'left';
    if (box) { S.rr(c, xx - fs * .5, y - fs * .85, tw + fs, fs * 1.7, fs * .3); c.fillStyle = box; c.fill(); }
    const acc = new Set(accentWords.map(keyOf));
    for (const w of line.words) { const s = w.w + ' ', ww = c.measureText(s).width, k = sst(w.s - .03, w.s + fadeIn, t);
      if (dim) { c.fillStyle = dim; c.fillText(w.w, xx, y); }
      if (k > 0) { c.save(); c.globalAlpha *= k; c.fillStyle = accent && acc.has(keyOf(w.w)) ? accent : col; c.fillText(w.w, xx, y - (1 - k) * 6); c.restore(); }
      xx += ww; }
    c.restore();
  }

  // Gummistempel: k 0..1 = Einschlag (über sst/Pulse steuern); rot in Bogenmaß
  function stamp(c, text, x, y, size, k, col = '#e0342c', rot = -.12, { box = true, seed = 3 } = {}) {
    if (k <= 0) return; const s = 1 + (1 - eob(clamp(k))) * 1.4; c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.globalAlpha *= clamp(k * 1.6) * .92;
    c.font = `900 ${size}px ${S.HEAVY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(text).width + size * .8, h = size * 1.35;
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = size * .1; if (box) { S.rr(c, -w / 2, -h / 2, w, h, size * .18); c.stroke(); }
    c.fillText(text, 0, size * .04);
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc((h2(i, seed) - .5) * w, (h2(i, seed + 1) - .5) * h, 1 + h2(i, seed + 2) * size * .07, 0, 6.283); c.fill(); }
    c.restore();
  }


  // ---------- Erpresserbrief (FCK SUNO ransomWord + jagged): jeder Buchstabe eigene Schrift/Box, Panel mit Schnittkante ----------
  const LSTY = [ // [Familie, Gewicht, Stil, Farbe, Box, Rand, Größe]
    ['HEAVY', 900, 'normal', '#fff', '', '', 1], ['HEAVY', 900, 'normal', '#05070a', '#fff', '', 1], ['SERIF', 700, 'normal', '#fff', '', '', 1.14],
    ['"Arial Narrow", Arial, sans-serif', 800, 'italic', '#05070a', '#fff', '', 1.08], ['HEAVY', 900, 'normal', '#fff', 'ACC', '', 1], ['"Courier New", monospace', 700, 'normal', '#05070a', '#f4f1e8', '', .96],
    ['"Arial Narrow", Arial, sans-serif', 900, 'normal', '#fff', '#05070a', '#fff', 1.1], ['HEAVY', 900, 'normal', '#05070a', 'ACC2', '', .95], ['Impact, "Arial Black", sans-serif', 400, 'normal', 'ACC', '', '', 1.12], ['SERIF', 700, 'normal', '#05070a', '#fff', '', 1.08]];
  const fam = f => f === 'HEAVY' ? S.HEAVY : f === 'SERIF' ? S.SERIF : f;
  // Ein Wort; acc/acc2 = Figurenfarben; seed macht jedes Wort anders, aber stabil
  function ransomWord(c, word, x, y, size, { seed = 1, acc = '#ff2d8a', acc2 = '#38e1ff', k = 1, align = 'left' } = {}) {
    const col = v => v === 'ACC' ? acc : v === 'ACC2' ? acc2 : v; const letters = [...word].map((ch, j) => { const r = h2(seed * 7 + j * 3, 11), st = r < .34 ? LSTY[0] : LSTY[1 + Math.floor(h2(seed * 2 + j * 11, 12) * (LSTY.length - 1))]; const fs = size * st[6] * (.86 + .32 * h2(seed + j * 5, 13)); c.font = `${st[2]} ${st[1]} ${fs.toFixed(0)}px ${fam(st[0])}`; const tx = h2(seed * 5 + j * 3, 14) > .5 ? ch.toUpperCase() : ch; return { st, fs, tx, w: c.measureText(tx).width + fs * .18 }; });
    const total = letters.reduce((a, l) => a + l.w, 0); let xx = align === 'center' ? x - total / 2 : x;
    letters.forEach((l, j) => { const pop = 1 + .3 * Math.exp(-k * 8) * 0; const rot = (h2(seed * 3 + j, 15) - .5) * .3, dy = (h2(seed * 9 + j, 16) - .5) * size * .14; c.save(); c.translate(xx + l.w / 2, y + dy); c.rotate(rot); c.scale(pop, pop); c.font = `${l.st[2]} ${l.st[1]} ${l.fs.toFixed(0)}px ${fam(l.st[0])}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (l.st[4]) { c.fillStyle = col(l.st[4]); c.fillRect(-l.w / 2, -l.fs * .55, l.w, l.fs * 1.1); } if (l.st[5]) { c.strokeStyle = col(l.st[5]); c.lineWidth = 4; c.strokeRect(-l.w / 2 + 2, -l.fs * .55 + 2, l.w - 4, l.fs * 1.1 - 4); }
      c.fillStyle = col(l.st[3]); c.fillText(l.tx, 0, l.fs * .04); c.restore(); xx += l.w; });
    return total;
  }
  // Panel mit Schnittkante, darin die Liedzeile Wort für Wort im Erpresserstil (schlag = Wörter groß, die eigene Zeile bekommen)
  function ransom(c, t, line, o = {}) {
    if (!line) return; const { x = W0 / 2, y = H0 * .8, w = 1500, size = 62, panel = '#05070a', edge = '#fff', acc = '#ff2d8a', acc2 = '#38e1ff', seed = 0, hold = .5, tilt = -.03 } = o;
    const a = sst(line.s - .2, line.s, t) * (1 - sst(line.e + hold - .15, line.e + hold, t)); if (a <= 0) return;
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(tilt); const ph = size * 2.4; c.beginPath(); for (let k = 0; k <= 6; k++) c.lineTo(-w / 2 + k / 6 * w, -ph / 2 + h2(k, seed) * 14 - 7); for (let k = 6; k >= 0; k--) c.lineTo(-w / 2 + k / 6 * w + (h2(k, seed + 1) - .5) * 10, ph / 2 + h2(k, seed + 2) * 14 - 7); c.closePath(); c.fillStyle = panel; c.fill(); c.lineWidth = 6; c.strokeStyle = edge; c.stroke();
    let xx = -w / 2 + size * .6; const sp = size * .45; for (let i = 0; i < line.words.length; i++) { const wd = line.words[i]; if (t < wd.s) break; c.font = `900 ${size}px ${S.HEAVY}`; const est = c.measureText(wd.w).width * 1.12; if (xx + est > w / 2 - size * .4) break; xx += ransomWord(c, wd.w, xx, 0, size, { seed: seed * 31 + i * 7 + 1, acc, acc2 }) + sp; }
    c.restore();
  }
  // Strich-Reveal (KKA drawStroke): pts = Polylinie (null = Stift absetzen), p 0..1 sichtbare Länge, glühend mit dunkler Kontur
  function strokeReveal(c, pts, p, { col = '#ff7a1a', lw = 18, ink = '#05070a', glow = 30 } = {}) {
    if (!pts || pts.length < 2 || p <= 0) return; const n = Math.max(2, Math.floor(pts.length * clamp(p))); c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [w, sc, bl] of [[lw * 2.2, ink, 0], [lw, col, glow]]) { c.lineWidth = w; c.strokeStyle = sc; c.shadowColor = col; c.shadowBlur = bl; c.beginPath(); let pen = false; for (const q of pts.slice(0, n)) { if (!q) { pen = false; continue; } pen ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); pen = true; } c.stroke(); }
    c.restore();
  }
  // Pfad-Helfer: Anker (Shift-Tattoo), Herz mit Dolch (Gl1tch), Kreis – als Punktlisten
  const PATHS = {
    anchor: (cx = 960, cy = 540, s = 1) => { const P = []; for (let i = 0; i <= 24; i++) { const a = Math.PI / 2 + i / 24 * 6.283; P.push([cx + Math.cos(a) * 40 * s, cy - 300 * s + Math.sin(a) * 40 * s]); }
      for (let i = 0; i <= 20; i++) P.push([cx, cy - 260 * s + i * 28 * s]); for (let i = 0; i <= 20; i++) { const a = Math.PI / 2 + i / 20 * Math.PI / 2; P.push([cx + Math.cos(a) * 220 * s, cy + 120 * s + Math.sin(a) * 180 * s]); }
      for (let i = 20; i >= 0; i--) { const a = Math.PI / 2 + i / 20 * Math.PI / 2; P.push([cx + Math.cos(a) * 220 * s, cy + 120 * s + Math.sin(a) * 180 * s]); } for (let i = 0; i <= 20; i++) { const a = Math.PI / 2 - i / 20 * Math.PI / 2; P.push([cx + Math.cos(a) * 220 * s, cy + 120 * s + Math.sin(a) * 180 * s]); }
      P.push(null); for (let i = 0; i <= 12; i++) P.push([cx - 130 * s + i * 260 * s / 12, cy - 180 * s]); return P; },
    heart: (cx = 960, cy = 540, s = 18) => { const P = []; for (let i = 0; i <= 80; i++) { const a = i / 80 * Math.PI * 2; P.push([cx + 16 * Math.pow(Math.sin(a), 3) * s, cy - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s]); } return P; },
    circle: (cx = 960, cy = 540, r = 300) => Array.from({ length: 81 }, (_, i) => [cx + Math.cos(i / 80 * 6.283 - 1.57) * r, cy + Math.sin(i / 80 * 6.283 - 1.57) * r]),
  };

  root.Words = { twoFont, caption, stamp, keyOf, ransomWord, ransom, strokeReveal, PATHS };
})(typeof window !== 'undefined' ? window : globalThis);
