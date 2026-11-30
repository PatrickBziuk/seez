/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* notebook.js · Notebook: Medium „abgegriffenes Notizbuch von oben“ (Splinters Medium aus SPIEGELKRISE) als Baukasten.
   Braucht seez-core.js + medium-core.js (MX). Eine Datei: Teil 1 Bühne/Schrift/Stift, Teil 2 Kritzeleien, Spiegel, Ausdruck, Schraffur, Momente.
   Herkunft: mv5/splinter/video/scenes/00_lib.js (Strichpfade, Kamera, Lampe), 01_paper.js (Papier, Tisch, Leder, Kaffeerand,
   Eselsohr, Klebestreifen, Pflaster, Stiftmuster), 02_ink.js (Handschrift-Blöcke), 03_book.js (Doppelseite, Umblättern, Gummiband,
   Lesebändchen, Stift). Die feste Song-Zeitleiste S.STEPS ist ersetzt durch Fortschritts-Parameter (open, flip, band …).

   Welt: Buchrücken bei x=0, Seiten y −500..500; linke Seite x −740..0, rechte 0..740. Seitenkoordinaten: 0..740 × 0..1000
   (Notebook.PW/PH), Zeilenraster Notebook.row(k) = 96 + k·58. Einband (Deckel) 764×1026 (Notebook.CW/CH).

   Figur tauschen: Notebook.theme(Seez.CHAR[x], over) → Glitzergel, Lesebändchen, Einbandtönung, Stift aus der Palette (Papier, Tinte,
   Holz bleiben). Schriften (over.fonts: ink/firm/gel/pencil/silver, '{s}' = Größe), Lampe (over.lamp), Titel, Texte, Wortzeiten,
   Bilder (Ausdruck), Fotos (Notebook.prep / Notebook.load) sind Parameter.

   Funktionen (alle zeichnenden: (c, t, o); o.theme = Notebook.theme(C)):
     theme(C, over)            Farbschema aus einer Seez-Palette
     prep(assets) / load(base) Fotos setzen {paper, paper2, wood, leather} (ohne: prozeduraler Rückfall)
     book(c, t, o)             Tisch + Buch: open 0..1 (Deckel klappt), band 0..1 (Gummiband ab), title {text,s,d}, L/R Seiten
                               {paper:{…}, draw(c,t,th)}, flip {t0,dur|k, dir, L, R}, cam [cx,cy,z], pen (Ereignisse), lamp, depth
     block(o) / write(c,t,o)   Handschrift-Block mit Wortzeiten (Buchstabe für Buchstabe), Stifte ink|firm|gel|pencil|silver,
                               write(..., {erase:{k,frac}}) = Radieren (halb weggewischt, lesbar)
     mark(c,t,o)               Durch-/Unterstreichen eines Worts (kind 'strike'|'under', n Striche, k Fortschritt)
     strokes(c,t,o)            eigene zittrige Pfade zeichnen (Notebook.P.line/curve/ell/heart/poly/arrow/stick/hatch/squig/crack)
     penWrite/penStrokes/penErase → Stift-Ereignisse; penAt(t, ev) → Stiftspitze (Welt); pen(c,t,o) Stift zeichnen
     cam(t, keys) / camBox(side, x0,y0,x1,y1, o)   Kamera-Schlüssel und Kamera auf ein Seitenrechteck
     coffee, tape, plaster, crumbs, paperTex   Papierteile (auch direkt auf Seiten nutzbar)
     doodle(c,t,{kind,x,y,s,k})  Kritzeleien: stick family hearts heart face scale(tilt,drop) podium(wobble) arrowsIn(labels) arrowsOut tear plaster
     mirror(c,t,o)             Hook-Ansicht: Wandspiegel, frame/hatch 0..3/stage 0..4 (Risse, ganz gesprungen)/hearts 0..1
     cutout(c,t,o)             eingeklebter Ausdruck eines beliebigen Bildes (Umriss aus Alpha oder Rechteck), cut, shatter (Scherben), Klebestreifen
     shade(c,t,o)              Seite wird schraffiert dunkel, Blöcke als ausgesparte Löcher
     penDoodle/penMirror/penCut   Stift-Ereignisse für Teil 2
     moments.{book_open, ink_hand, mirror_crack, doodle_page, glitter_voice, page_shade, eraser}(c, t, o)   fertige Einstellungen (lokale Zeit)
   Beispiel (Song-Abschnitt): siehe rows/notebook.NOTES.md. Deterministisch (feste Seeds), Texturen einmalig über MX.memo. */
'use strict';
(() => {
  const { W, H, U } = MX, { clamp, lerp, ease, lin, rng, noise1, strHash } = U;
  const NB = window.Notebook = {};
  const PW = 740, PH = 1000, CW = 764, CH = 1026, RULE = 58, ROW0 = 96, RES = 2, PR = 1.25;
  Object.assign(NB, { PW, PH, CW, CH, RULE, ROW0 });
  NB.row = k => ROW0 + k * RULE;
  let AV = 0; const memo = (k, fn) => MX.memo('nb' + AV + '|' + k, fn);
  NB.memo = memo;

  // ---------- Fotos (optional) ----------
  const IMG = { paper: null, paper2: null, wood: null, leather: null };
  NB.ASSETS = { paper: 'assets/notebook/papier.jpg', paper2: 'assets/notebook/papier_2.jpg', wood: 'assets/notebook/holz.jpg', leather: 'assets/notebook/einband.jpg' };
  NB.prep = (a = {}) => { for (const k in IMG) if (a[k] !== undefined) IMG[k] = a[k]; AV++; return NB; };
  NB.load = async (base = '', files = NB.ASSETS) => { const out = {}; await Promise.all(Object.keys(files).map(async k => { try { out[k] = await Seez.img(base + files[k]); } catch (e) { out[k] = null; } })); return NB.prep(out); };

  // ---------- Farbschema ----------
  const hexA = h => { const n = parseInt(h.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const lum = h => { const [r, g, b] = hexA(h); return (r * .299 + g * .587 + b * .114) / 255; };
  NB.FONTS = { ink: 'bold {s}px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive', firm: 'bold {s}px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive',
    gel: 'bold {s}px "Chalkboard SE", Chalkboard, "Comic Sans MS", cursive', pencil: '300 {s}px Noteworthy, "Segoe Print", "Comic Sans MS", cursive', silver: 'bold {s}px "Bradley Hand", "Segoe Print", cursive' };
  const TC = new WeakMap();
  NB.theme = (C, over) => { C = C || (window.Seez ? Seez.CHAR.splinter : { name: 'Splinter', col: '#ff3fb4', hi: '#ffd6f0' });
    if (!over && TC.has(C)) return TC.get(C); over = over || {};
    const col = C.col, gel = MX.mix(col, '#000000', clamp(.22 + (lum(col) - .52) * .6, .12, .45));
    const th = { name: C.name, col, ink: '#14151b', gel, gel2: MX.mix(gel, '#000000', .32), gelD: MX.mix(col, '#000000', .62), spark: ['#fff0fc', MX.mix(col, '#ffffff', .45), C.hi || '#ffffff'],
      pencil: '#5b5c62', silver: '#c9ccd2', print: 'rgba(70,100,150,.55)', white: '#f1ece0', cover: MX.mix('#737b8e', col, .14), coverIn: '#737b8e', ribbon: MX.mix(col, '#121522', .74), band: '#0d0d10',
      paper: '#f6ecd6', paper2: '#efe2c3', rules: '78,98,136', desk: 'rgba(40,46,58,.35)', lamp: ['#fff7e8', '#ebe0d0', '#8a7d70'], penBody: MX.mix(col, '#c8c0d8', .5), ...over };
    th.fonts = { ...NB.FONTS, ...(over.fonts || {}) }; th.id = strHash(JSON.stringify(th)); if (!Object.keys(over).length) TC.set(C, th); return th; };
  const thOf = o => (o && o.theme) || NB._def || (NB._def = NB.theme());
  NB.thOf = thOf;

  // ---------- Muster (Bleistift, Gel, Silber, Sprenkel) je Farbschema ----------
  const [, PC] = MX.canvas(4, 4);
  const pat = (n, seed, fn) => { const [cv, c] = MX.canvas(n, n), id = c.createImageData(n, n), r = rng(seed); fn(id.data, n, r); c.putImageData(id, 0, 0); return cv; };
  const TX = th => memo('tx' + th.id, () => { const T = {}, P = hexA(th.pencil), A = hexA(th.gel2), B = hexA(th.gel);
    T.pencil = pat(96, 901, (d, n, r) => { for (let i = 0; i < d.length; i += 4) { const v = r() * 30 - 21; d[i] = P[0] + v; d[i + 1] = P[1] + v; d[i + 2] = P[2] + v; d[i + 3] = 70 + 185 * Math.pow(r(), .55); } });
    T.gel = pat(96, 902, (d, n, r) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, u = .5 + .5 * Math.sin((x + y) / n * Math.PI * 2), v = r() * 26;
      d[i] = lerp(A[0], B[0], u) + v; d[i + 1] = lerp(A[1], B[1], u) + v; d[i + 2] = lerp(A[2], B[2], u) + v; d[i + 3] = 255; } });
    T.silver = pat(96, 903, (d, n, r) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, v = 150 + 90 * Math.pow(r(), 2) + 20 * Math.sin(x / 7); d[i] = v; d[i + 1] = v + 3; d[i + 2] = v + 10; d[i + 3] = 255; } });
    T.speck = pat(128, 904, (d, n, r) => { for (let i = 0; i < d.length; i += 4) { const v = r(); d[i] = d[i + 1] = d[i + 2] = v < .5 ? 0 : 255; d[i + 3] = Math.pow(r(), 3) * 120; } });
    for (const k of ['pencil', 'gel', 'silver', 'speck']) T[k + 'Pat'] = PC.createPattern(T[k], 'repeat'); return T; });

  // ---------- Strichpfade (00_lib) ----------
  const P = NB.P = {};
  P.mk = pts => { const x = [], y = [], c = []; let L = 0; for (let i = 0; i < pts.length; i++) { if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); x.push(pts[i][0]); y.push(pts[i][1]); c.push(L); } return { x, y, c, L }; };
  P.wob = (pts, seed, amp = 1.3, step = 7, wl = 45) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));
      for (let k = 0; k < n; k++) out.push([lerp(ax, bx, k / n), lerp(ay, by, k / n)]); } out.push(pts[pts.length - 1]);
    let L = 0; return out.map((p, i) => { if (i) L += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); return [p[0] + amp * 2 * (noise1(L / wl, seed) - .5), p[1] + amp * 2 * (noise1(L / wl, seed + 77) - .5)]; }); };
  P.line = (x0, y0, x1, y1, seed, { amp = 1.2, bow = .025, over = 0 } = {}) => { const r = rng(seed), d = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / (d || 1), ny = (x1 - x0) / (d || 1);
    const b = bow * d * (r() * 2 - 1), n = Math.max(3, Math.round(d / 9)), pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n * (1 + over) - over / 2, s = Math.sin(Math.PI * clamp(u)) * b; pts.push([lerp(x0, x1, u) + nx * s, lerp(y0, y1, u) + ny * s]); }
    return P.mk(P.wob(pts, seed, amp, 8)); };
  P.curve = (fn, n, seed, amp = 1.2) => { const pts = []; for (let i = 0; i <= n; i++) pts.push(fn(i / n)); return P.mk(P.wob(pts, seed, amp, 6)); };
  P.ell = (cx, cy, rx, ry, seed, { over = .12, amp = 1.4, rw = .03, a0 = null, turns = 1 } = {}) => { const r = rng(seed), s0 = a0 == null ? r() * 6.28 : a0;
    return P.curve(u => { const a = s0 + u * Math.PI * 2 * (turns + over), k = 1 + rw * 2 * (noise1(u * 5, seed) - .5) - .02 * u; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; }, Math.max(24, Math.round((rx + ry) / 3)), seed, amp); };
  P.heart = (cx, cy, s, seed, amp = .6) => P.curve(u => { const a = u * Math.PI * 2 * 1.04 + .05, x = 16 * Math.pow(Math.sin(a), 3), y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    return [cx + x * s / 17, cy - y * s / 17]; }, 34, seed, amp * s / 20);
  P.poly = (pts, seed, o = {}) => P.mk(P.wob(pts, seed, o.amp == null ? 1.2 : o.amp, 7));
  P.arrow = (x0, y0, x1, y1, seed, hs = 16) => { const a = Math.atan2(y1 - y0, x1 - x0); return [P.line(x0, y0, x1, y1, seed, { bow: .04 }),
    P.line(x1, y1, x1 - hs * Math.cos(a - .5), y1 - hs * Math.sin(a - .5), seed + 1, { amp: .6 }), P.line(x1, y1, x1 - hs * Math.cos(a + .5), y1 - hs * Math.sin(a + .5), seed + 2, { amp: .6 })]; };
  P.stick = (x, y, h, seed, { lean = 0, arms = 0, legs = .22 } = {}) => { const r = rng(seed), hr = h * .13, hy = y - h + hr, sx = x + lean * h * .3, ny = hy + hr, hipY = y - h * .42;
    return [P.ell(sx, hy, hr, hr * 1.05, seed, { over: .15, amp: .5 }), P.line(sx, ny, x + lean * h * .1, hipY, seed + 1, { amp: .5 }),
      P.line(x + lean * h * .1, hipY, x - h * legs, y, seed + 2, { amp: .5 }), P.line(x + lean * h * .1, hipY, x + h * legs * (.8 + .4 * r()), y, seed + 3, { amp: .5 }),
      P.line(sx - h * .26, ny + h * (.2 - arms * .3), sx + h * .26, ny + h * (.2 - arms * .3 + (r() - .5) * .08), seed + 4, { amp: .5, bow: .08 })]; };
  P.hatch = (x0, y0, x1, y1, ang, gap, seed, amp = 1.5) => { const out = [], ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2, r = rng(seed);
    for (let d = -R, i = 0; d <= R; d += gap * (.8 + .4 * r()), i++) { const px = cx - sa * d, py = cy + ca * d, e = R * (.95 + .1 * r()), f = i % 2 ? -1 : 1;
      out.push(P.line(px - ca * e * f, py - sa * e * f, px + ca * e * f, py + sa * e * f, seed + i * 3, { amp, bow: .01 })); } return out; };
  P.squig = (x, y, w, seed, h = 16) => { const r = rng(seed), pts = []; let px = x, th = 0;
    while (px < x + w) { const lh = h * (.35 + .8 * r() * r()), rr = 2.2 + r() * 2.2;
      for (let k = 0; k < 8; k++) { th += Math.PI / 4; pts.push([px + rr * (th / Math.PI / 2) * 2.6 - rr * Math.sin(th), y - lh * (1 - Math.cos(th % (Math.PI * 2))) / 2]); }
      if (r() < .16) th += Math.PI * 2 * (2 + r() * 2); px = x + rr * th / Math.PI / 2 * 2.6; }
    return P.mk(P.wob(pts, seed, .5, 3, 12)); };
  P.crack = (x, y, ang, len, seed, br = 2) => { const r = rng(seed), out = [], pts = [[x, y]]; let a = ang, px = x, py = y; const n = Math.max(3, Math.round(len / 26));
    for (let i = 0; i < n; i++) { a += (r() - .5) * .7; const st = len / n * (.7 + .6 * r()); px += Math.cos(a) * st; py += Math.sin(a) * st; pts.push([px, py]);
      if (br > 0 && r() < .3) out.push(...P.crack(px, py, a + (r() < .5 ? -1 : 1) * (.6 + r() * .5), len * .35, seed + i * 13, br - 1)); }
    return [P.mk(P.wob(pts, seed, .5, 6, 10)), ...out]; };

  // ---------- Striche zeichnen ----------
  const FLAT = new WeakMap(), SPARK = new WeakMap();
  const flat = s => { if (!Array.isArray(s)) return [s]; let f = FLAT.get(s); if (!f) { f = s.flat(9); FLAT.set(s, f); } return f; };
  const lenOf = f => f.reduce((a, s) => a + s.L, 0);
  const ptAt = (s, i, len) => { const u = clamp((len - s.c[i - 1]) / ((s.c[i] - s.c[i - 1]) || 1)); return [lerp(s.x[i - 1], s.x[i], u), lerp(s.y[i - 1], s.y[i], u)]; };
  NB.tipAt = (strokes, l) => { const f = flat(strokes); for (const s of f) { if (l <= s.L) { let i = 1; while (i < s.c.length - 1 && s.c[i] < l) i++; return ptAt(s, i, l); } l -= s.L; }
    const s = f[f.length - 1]; return [s.x[s.x.length - 1], s.y[s.y.length - 1]]; };
  const stroke1 = (c, s, len, w, seed, press) => { if (len <= 0) return; const n = s.x.length, wAt = l => press ? w * (.68 + .62 * noise1(l / 60, seed)) * Math.min(1, .5 + l / 22, .5 + (s.L - l) / 22) : w;
    c.beginPath(); c.moveTo(s.x[0], s.y[0]); let cnt = 0;
    for (let i = 1; i < n; i++) { if (s.c[i] >= len) { const p = ptAt(s, i, len); c.lineTo(p[0], p[1]); break; } c.lineTo(s.x[i], s.y[i]);
      if (press && ++cnt === 5) { c.lineWidth = wAt(s.c[i]); c.stroke(); c.beginPath(); c.moveTo(s.x[i], s.y[i]); cnt = 0; } }
    c.lineWidth = wAt(Math.min(len, s.L)); c.stroke(); };
  const styleOf = (c, st, th, alpha = 1) => { const T = TX(th); c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = alpha;
    if (st === 'ink' || st === 'firm') { c.strokeStyle = th.ink; c.globalCompositeOperation = 'multiply'; }
    else if (st === 'gel') { c.strokeStyle = T.gelPat; c.globalCompositeOperation = 'source-over'; }
    else if (st === 'pencil') { c.strokeStyle = T.pencilPat; c.globalCompositeOperation = 'multiply'; c.globalAlpha = alpha * .85; }
    else if (st === 'print') { c.strokeStyle = th.print; c.globalCompositeOperation = 'multiply'; }
    else if (st === 'silver') { c.strokeStyle = T.silverPat; c.globalCompositeOperation = 'source-over'; }
    else if (st === 'white') { c.strokeStyle = th.white; c.globalCompositeOperation = 'source-over'; }
    else { c.strokeStyle = st; c.globalCompositeOperation = 'source-over'; } };
  // o: { strokes, k 0..1 | t0,t1, pen:'ink'|'firm'|'gel'|'pencil'|'silver'|'print'|'white'|'#farbe', w, alpha, clip(c), press, seed, theme }
  NB.strokes = (c, t, o) => { const th = thOf(o), f = flat(o.strokes), L = lenOf(f), st = o.pen || 'ink';
    const k = o.k != null ? clamp(o.k) : o.t0 != null ? (o.t1 > o.t0 ? lin(o.t0, o.t1, t) : t >= o.t0 ? 1 : 0) : 1; if (k <= 0 || !L) return;
    const len = L * k, w = (o.w || (st === 'pencil' ? 1.7 : st === 'gel' ? 3.6 : 2.3)) * (st === 'firm' ? 1.5 : 1), seed = o.seed || 1;
    const press = o.press != null ? o.press : !(st === 'pencil' || st === 'print' || st === 'white');
    c.save(); if (o.clip) o.clip(c); styleOf(c, st, th, o.alpha == null ? 1 : o.alpha); let l = len;
    f.forEach((s, i) => { if (l > 0) stroke1(c, s, l, w, seed + i * 7, press); l -= s.L; });
    if (st === 'gel' && o.sparkle !== false) { let sp = SPARK.get(f); if (!sp) { const r = rng(seed + 5); sp = f.map(s => { const a = []; for (let q = 2; q < s.L; q += 4 + r() * 7) a.push([q, (r() - .5) * w * .8, r()]); return a; }); SPARK.set(f, sp); }
      c.globalCompositeOperation = 'source-over'; l = len;
      f.forEach((s, si) => { if (l <= 0) return; for (const [pl, off, v] of sp[si]) { if (pl > l) break; let i = 1; while (i < s.c.length - 1 && s.c[i] < pl) i++; const p = ptAt(s, i, pl), tw = .45 + .55 * Math.sin(t * 5 + v * 40);
          c.fillStyle = MX.rgba(th.spark[v < .55 ? 0 : v < .8 ? 1 : 2], .8 * tw); c.fillRect(p[0] + off - .9, p[1] + off * .7 - .9, 1.8, 1.8); } l -= s.L; }); }
    c.restore(); };

  // ---------- Handschrift (02_ink) ----------
  const [, M] = MX.canvas(8, 8);
  const font = (th, st, sz) => (th.fonts[st] || th.fonts.ink).replace('{s}', sz);
  NB.measure = (th, s, sz, st = 'ink') => { M.font = font(th, st, sz); return M.measureText(s).width; };
  const word = (th, text, sz, st, seed, thick = 0) => memo(`w${th.id}|${text}|${sz}|${st}|${seed}|${thick}`, () => { const T = TX(th), r = rng(seed), f = font(th, st, sz); M.font = f;
    const w = M.measureText(text).width, pad = Math.round(sz * .4), oy = Math.round(sz * 1.15);
    const [cv, c] = MX.canvas(Math.ceil((w + pad * 2) * RES), Math.ceil(sz * 1.75 * RES)); c.scale(RES, RES); c.font = f; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineCap = 'round';
    const gl = []; for (let i = 0; i < text.length; i++) gl.push({ ch: text[i], x: M.measureText(text.slice(0, i)).width, rot: (r() - .5) * .09, dy: (r() - .5) * sz * .05, sc: 1 + (r() - .5) * .07, p: noise1(i * .55, seed) });
    const each = fn => { for (const g of gl) { c.save(); c.translate(pad + g.x, oy + g.dy); c.rotate(g.rot); c.scale(g.sc, g.sc); fn(g); c.restore(); } };
    if (st === 'gel') { c.strokeStyle = th.gelD; c.lineWidth = sz * .085; each(g => c.strokeText(g.ch, 0, 0)); c.fillStyle = T.gelPat; each(g => c.fillText(g.ch, 0, 0));
      c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < w * sz * .09; i++) { const v = r(), s = .5 + r() * 1.1; c.fillStyle = MX.rgba(th.spark[v < .5 ? 0 : v < .8 ? 1 : 2], .9); c.fillRect(pad + r() * w, oy - sz * r() * 1.05, s, s); } }
    else if (st === 'pencil') { c.fillStyle = T.pencilPat; c.strokeStyle = T.pencilPat; each(g => { c.lineWidth = sz * (.004 + .02 * g.p); c.fillText(g.ch, 0, 0); c.strokeText(g.ch, 0, 0); });
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = T.speckPat; c.fillRect(0, 0, w + pad * 2, sz * 2); }
    else { const base = st === 'silver' ? '#2c2e34' : th.ink; c.fillStyle = base; c.strokeStyle = base; c.shadowColor = st === 'silver' ? 'rgba(0,0,0,.6)' : 'rgba(20,22,32,.45)'; c.shadowBlur = 1.3 * RES;
      each(g => { c.globalAlpha = .84 + .16 * g.p; c.lineWidth = sz * (.006 + .034 * g.p) + thick * sz * .03 + (st === 'firm' ? sz * .025 : 0); c.fillText(g.ch, 0, 0); c.strokeText(g.ch, 0, 0); });
      c.shadowColor = 'transparent'; c.globalAlpha = 1;
      if (st === 'silver') { c.globalCompositeOperation = 'source-atop'; c.fillStyle = T.silverPat; c.fillRect(0, 0, w + pad * 2, sz * 2); }
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = T.speckPat; c.globalAlpha = st === 'silver' ? .5 : .55; c.fillRect(0, 0, w + pad * 2, sz * 2); }
    return { cv, w, pad, oy, sz, st }; });
  /* Block: o = { words:[{w,s,e, st?, sz?, dur?}], x, y, maxW, sz=46, lh, st='ink', seed, thick, br:[Wortindizes mit Umbruch davor], ox (Einzug), theme }
     → { items:[{wd,x,y,s,e,dur,rot,st,sz,w,text,row}], x0,y0,x1,y1, rows, lastY, lh } (gecacht) */
  NB.block = o => { const th = thOf(o), sz0 = o.sz || 46;
    const key = o.key || JSON.stringify([o.words.map(w => [w.w, w.s, w.e, w.st, w.sz, w.dur]), o.x, o.y, o.maxW, sz0, o.lh, o.st, o.seed, o.thick, o.br, o.ox]);
    return memo('b' + th.id + key, () => { const r = rng(o.seed || 7), items = [], X0 = o.x || 0, maxW = o.maxW || 600, lh = o.lh || sz0 * 1.38, br = new Set(o.br || []);
      let x = X0, y = o.y || 0, row = 0, slope = (r() - .5) * .014, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      o.words.forEach((wv, i) => { const st = wv.st || o.st || 'ink', sz = wv.sz || sz0, w = NB.measure(th, wv.w, sz, st);
        if ((x > X0 + 1 && x + w > X0 + maxW) || br.has(i)) { x = X0 + (o.ox || 0); y += lh; row++; slope = (r() - .5) * .014; }
        const wd = word(th, wv.w, sz, st, (o.seed || 7) * 131 + i * 17, o.thick || 0), dy = (r() - .5) * sz * .07 + (x - X0) * slope;
        const it = { wd, x, y: y + dy, s: wv.s, e: wv.e, rot: (r() - .5) * .035, st, sz, w, text: wv.w, row, dur: wv.dur || clamp(Math.min(wv.e - wv.s, .055 * wv.w.length + .12), .14, .75) };
        items.push(it); x0 = Math.min(x0, x); x1 = Math.max(x1, x + w); y0 = Math.min(y0, y - sz * .85); y1 = Math.max(y1, y + sz * .35); x += w + sz * (.3 + r() * .12); });
      return { items, x0, y0, x1, y1, rows: row + 1, lastY: y, lh }; }); };
  NB.LEAD = .06;
  const wprog = (it, t) => lin(it.s - NB.LEAD, it.s - NB.LEAD + it.dur, t);
  const drawWord = (c, it, p, alpha, dx, dy) => { if (p <= 0) return; const wd = it.wd; c.save(); c.translate(it.x + dx, it.y + dy); c.rotate(it.rot);
    c.globalCompositeOperation = wd.st === 'gel' || wd.st === 'silver' ? 'source-over' : 'multiply'; c.globalAlpha = alpha;
    const full = p >= 1, cw = full ? wd.cv.width : Math.min(wd.cv.width, Math.round((wd.pad + wd.w * p) * RES));
    c.drawImage(wd.cv, 0, 0, cw, wd.cv.height, -wd.pad, -wd.oy, cw / RES, wd.cv.height / RES);
    if (!full) { const e2 = Math.min(wd.cv.width - cw, 7 * RES); if (e2 > 0) { c.globalAlpha = alpha * .35; c.drawImage(wd.cv, cw, 0, e2, wd.cv.height, -wd.pad + cw / RES, -wd.oy, e2 / RES, wd.cv.height / RES); } }
    c.restore(); };
  // Radier-Zone: Anteil frac des Blocks von links, Fortschritt k
  const eraseX = (b, e) => b.x0 - 10 + (b.x1 - b.x0 + 10) * (e.frac == null ? .62 : e.frac) * clamp(e.k);
  /* write: Block (o.b oder aus o gebaut) zeichnen. o.alpha, o.dx, o.dy, o.fade(it,t), o.all (sofort komplett), o.erase {k, frac=.62, seed} → Block */
  NB.write = (c, t, o) => { const b = o.b || NB.block(o), a = o.alpha == null ? 1 : o.alpha, e = o.erase && o.erase.k > 0 ? o.erase : null, ex = e ? eraseX(b, e) : 0;
    for (const it of b.items) { const p = o.all ? 1 : wprog(it, t); if (p <= 0) continue; let al = a * (o.fade ? o.fade(it, t) : 1);
      if (e && it.x + it.w * .5 < ex) al *= 1 - .5 * clamp((ex - it.x) / (it.w + 1)); drawWord(c, it, p, al, o.dx || 0, o.dy || 0); }
    if (e) { const x0 = b.x0 - 10, ey = (b.y0 + b.y1) / 2, hh = b.y1 - b.y0 + 20; c.save(); c.globalCompositeOperation = 'multiply'; c.filter = 'blur(5px)'; c.fillStyle = 'rgba(140,135,130,.22)';
      MX.rr(c, x0, ey - hh / 2, Math.max(2, ex - x0), hh, 22); c.fill(); c.filter = 'none'; c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(255,250,235,.12)'; MX.rr(c, x0 + 6, ey - hh / 2 + 10, Math.max(2, ex - x0 - 12), hh - 20, 16); c.fill(); c.restore();
      const n = Math.round(14 * clamp(e.k)); if (n) NB.crumbs(c, (x0 + ex) / 2, b.y1 + 30, (ex - x0) * .9 + 20, e.seed || 931, n); }
    return b; };
  const findWord = (b, wd) => typeof wd === 'number' ? b.items[(wd % b.items.length + b.items.length) % b.items.length] : b.items.find(x => x.text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').startsWith(String(wd).toLowerCase()));
  // Strich unter / durch ein Wort (Geometrie, gecacht)
  NB.markStrokes = (b, wd, kind = 'under', n = 1, seed = 71) => { const it = findWord(b, wd); if (!it) return null;
    return memo(`mk${it.x}|${it.y}|${it.w}|${kind}|${n}|${seed}`, () => { const out = []; for (let k = 0; k < n; k++) out.push(kind === 'strike'
      ? P.line(it.x - 8, it.y - it.sz * (.26 - k * .1), it.x + it.w + 8, it.y - it.sz * (.33 - k * .1), seed + k, { bow: .05, amp: 1.4 })
      : P.line(it.x - 6, it.y + it.sz * (.2 + k * .13), it.x + it.w + 10, it.y + it.sz * (.24 + k * .11), seed + k, { bow: .03, amp: 1 })); return out; }); };
  // o: { b, word (Index oder Wortanfang), kind 'strike'|'under', n, k | t0,t1, pen, w, seed, theme }
  NB.mark = (c, t, o) => { const s = NB.markStrokes(o.b, o.word == null ? -1 : o.word, o.kind, o.n, o.seed); if (s) NB.strokes(c, t, { ...o, strokes: s, w: o.w || (o.kind === 'strike' ? 3.4 : 3) }); return s; };

  // ---------- Stift-Ereignisse ----------
  const wx = (side, x) => side === 'L' ? x - PW : side === 'C' ? x - 2 : x, wy = (side, y) => side === 'C' ? y - CH / 2 : y - PH / 2;
  NB.toWorld = (side, x, y) => [wx(side, x), wy(side, y)];
  NB.penWrite = (side, b, type = null) => b.items.map(it => { const t0 = it.s - NB.LEAD, n = it.text.length;
    return { t0, t1: t0 + it.dur, side, type: type || it.st, f: u => [it.x + it.w * u, it.y - it.sz * (.12 + .3 * Math.abs(Math.sin(u * n * 1.7)))] }; });
  // tr = { x, y, s } wenn die Striche verschoben/skaliert gezeichnet werden (Kritzeleien, Spiegel)
  NB.penStrokes = (side, strokes, t0, t1, type = 'ink', tr = null) => { const L = lenOf(flat(strokes)); return { t0, t1, side, type: type === 'firm' ? 'ink' : type,
    f: u => { const p = NB.tipAt(strokes, u * L); return tr ? [tr.x + p[0] * (tr.s || 1), tr.y + p[1] * (tr.s || 1)] : p; } }; };
  NB.penErase = (side, b, t0, t1, frac = .62) => { const ey = (b.y0 + b.y1) / 2 + 6, x0 = b.x0 - 10, x1 = eraseX(b, { k: 1, frac });
    return { t0, t1, side, type: 'eraser', f: u => [lerp(x0, x1, u) + 16 * Math.sin(u * Math.PI * 9), ey + 6 * Math.cos(u * Math.PI * 9)] }; };
  NB.REST = [905, 200];
  // Stiftspitze (Welt) aus Ereignissen: schreibt, hüpft zum nächsten Ereignis, legt sich ab
  NB.penAt = (t, ev, rest = NB.REST) => { const E = ev.filter(Boolean).slice().sort((a, b) => a.t0 - b.t0); let k = -1; for (let i = 0; i < E.length; i++) { if (E[i].t0 <= t) k = i; else break; }
    const pos = (e, u) => { const p = e.f(clamp(u)); return [wx(e.side, p[0]), wy(e.side, p[1])]; };
    for (let i = k; i >= Math.max(0, k - 6); i--) { const e = E[i]; if (t <= e.t1) return { p: pos(e, (t - e.t0) / ((e.t1 - e.t0) || 1)), type: e.type, lift: 0, a: 0 }; }
    const e = k >= 0 ? E[k] : null; let te = -1e9; if (e) for (let i = Math.max(0, k - 6); i <= k; i++) te = Math.max(te, E[i].t1);
    const ne = E[k + 1], ep = e ? pos(e, 1) : rest, np = ne ? pos(ne, 0) : rest;
    if (e && ne && ne.t0 - te < 1.5) { const u = ease((t - te) / (ne.t0 - te)), d = Math.hypot(np[0] - ep[0], np[1] - ep[1]); return { p: [lerp(ep[0], np[0], u), lerp(ep[1], np[1], u)], type: u < .5 ? e.type : ne.type, lift: Math.sin(Math.PI * u) * Math.min(1, .25 + d / 300), a: 0 }; }
    if (e && t < te + .6) { const u = ease((t - te) / .6); return { p: [lerp(ep[0], rest[0], u), lerp(ep[1], rest[1], u)], type: e.type, lift: Math.sin(Math.PI * u) * .9, a: u }; }
    if (ne && t > ne.t0 - .6) { const u = ease((t - ne.t0 + .6) / .6); return { p: [lerp(rest[0], np[0], u), lerp(rest[1], np[1], u)], type: ne.type, lift: Math.sin(Math.PI * u) * .9, a: 1 - u }; }
    return { p: rest, type: e ? e.type : ne ? ne.type : 'ink', lift: 0, a: 1 }; };
  const mkPen = (type, th) => memo('pen' + type + th.id, () => { const [cv, c] = MX.canvas(440, 44), y = 22, L = 400;
    const body = (x0, x1, r, fill) => { c.fillStyle = fill; MX.rr(c, x0, y - r, x1 - x0, r * 2, r); c.fill(); };
    const gl = (x0, x1, r, a) => { const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = g; MX.rr(c, x0, y - r, x1 - x0, r * 2, r); c.fill(); };
    if (type === 'pencil') { c.fillStyle = '#3a3b40'; c.beginPath(); c.moveTo(0, y); c.lineTo(9, y - 2.5); c.lineTo(9, y + 2.5); c.fill(); c.fillStyle = '#d9b98c'; c.beginPath(); c.moveTo(8, y - 2.6); c.lineTo(42, y - 9); c.lineTo(42, y + 9); c.lineTo(8, y + 2.6); c.fill();
      body(40, 340, 9, '#4a5a52'); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(40, y - 3, 300, 2.4); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(40, y + 4, 300, 2); body(338, 362, 9.5, '#9a9ca2'); body(360, 384, 8.5, '#c9b6a8'); gl(40, 384, 9, .2); }
    else if (type === 'eraser') { body(0, 150, 20, '#d8d2c8'); c.fillStyle = '#3b4a6a'; c.fillRect(60, y - 20, 90, 40); gl(0, 150, 20, .3); }
    else { const gel = type === 'gel', sil = type === 'silver';
      c.fillStyle = gel ? th.gel : '#16171b'; c.beginPath(); c.moveTo(0, y); c.lineTo(7, y - 1.6); c.lineTo(7, y + 1.6); c.fill();
      const g = c.createLinearGradient(6, 0, 26, 0); g.addColorStop(0, '#9aa0a8'); g.addColorStop(1, '#5c6066'); c.fillStyle = g; c.beginPath(); c.moveTo(6, y - 1.8); c.lineTo(26, y - 6); c.lineTo(26, y + 6); c.lineTo(6, y + 1.8); c.fill();
      body(25, 120, 8.5, gel ? MX.rgba(th.penBody, .9) : '#2e3034'); for (let x = 30; x < 115; x += 5) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, y - 8, 1.6, 16); }
      body(118, L - 30, 10, gel ? MX.rgba(th.gel2, .8) : sil ? '#a9adb6' : '#1d1e22'); if (gel) { c.fillStyle = MX.rgba(th.gel, .85); c.fillRect(120, y - 2.2, L - 160, 4.4); }
      body(L - 34, L, 11, sil ? '#7e828a' : '#26272c'); c.fillStyle = sil ? '#d8dbe0' : '#55575e'; MX.rr(c, L - 120, y - 13, 100, 5, 2.5); c.fill(); gl(25, L, 10, sil ? .5 : .22); }
    const [sh, sc] = MX.canvas(440, 44); sc.filter = 'blur(5px)'; sc.drawImage(cv, 0, 0); sc.filter = 'none'; sc.globalCompositeOperation = 'source-in'; sc.fillStyle = 'rgba(0,0,0,.9)'; sc.fillRect(0, 0, 440, 44);
    return { cv, sh }; });
  // Stift zeichnen (Weltkoordinaten der Kamera). o: { p:[x,y], type, lift, a (0 = schreibt, 1 = liegt), theme } – z. B. Ergebnis von penAt
  NB.pen = (c, t, o) => { const th = thOf(o), sp = mkPen(o.type === 'firm' ? 'ink' : o.type || 'ink', th), [x, y] = o.p, rest = o.a || 0, lift = o.lift || 0;
    const a = lerp(.98 + .06 * Math.sin(t * 1.3) * (1 - rest), -.35, rest);
    c.save(); c.translate(x + 10 + lift * 34, y + 12 + lift * 40); c.rotate(a); c.globalAlpha = .38 - lift * .12; c.drawImage(sp.sh, 0, -22); c.restore();
    c.save(); c.translate(x, y); c.rotate(a); c.scale(1 + lift * .05, 1 + lift * .05); c.drawImage(sp.cv, 0, -22); c.restore(); };

  // ---------- Kamera ----------
  NB.camBox = (side, x0, y0, x1, y1, { zmax = 1.55, zmin = .96, dx = 0, dy = 0 } = {}) => { const w = x1 - x0 + 150, h = y1 - y0 + 130, z = clamp(Math.min(W / w, H / h), zmin, zmax);
    return [wx(side, (x0 + x1) / 2) + dx, wy(side, (y0 + y1) / 2) + dy, z]; };
  // keys: [[t, cx, cy, z, dur=.9], …] – jeder Schlüssel startet dort, wo die Fahrt gerade ist (kein Sprung)
  NB.cam = (t, keys) => { if (!keys.length) return [0, 0, 1]; if (t <= keys[0][0]) return keys[0].slice(1, 4); let s = keys[0].slice(1, 4);
    for (let i = 0; i < keys.length; i++) { const K = keys[i], d = K[4] || .9, nx = i + 1 < keys.length ? keys[i + 1][0] : Infinity;
      const u = ease((Math.min(t, nx) - K[0]) / d); const v = s.map((q, j) => lerp(q, K[j + 1], u)); if (t < nx) return v; s = v; } return s; };

  // ---------- Papier, Tisch, Leder (01_paper) ----------
  NB.coffee = (c, x, y, R, gap = 1.2, seed = 3) => { const r = rng(seed); c.save(); c.globalCompositeOperation = 'multiply';
    const g = c.createRadialGradient(x, y, R * .2, x, y, R); g.addColorStop(0, 'rgba(175,125,70,.05)'); g.addColorStop(.85, 'rgba(165,115,60,.10)'); g.addColorStop(1, 'rgba(165,115,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
    const ring = (cx, cy, rr, a0, a1, a, sd) => { for (let p = 0; p < 4; p++) { c.beginPath(); for (let k = 0; k <= 160; k++) { const u = lerp(a0, a1, k / 160), q = rr * (1 + .06 * (noise1(u * 3.2, sd + p) - .5) - p * .012);
          const px = cx + Math.cos(u) * q, py = cy + Math.sin(u) * q; k ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.strokeStyle = `rgba(${120 - p * 10},${72 - p * 6},32,${a * (p ? .35 : 1) * (.75 + .5 * r())})`; c.lineWidth = p ? 4 + p * 2 : 1.6; c.stroke(); } };
    const g0 = r() * 6.3; ring(x, y, R, g0 + gap * .5, g0 + Math.PI * 2 - gap * .5, .5, seed); ring(x, y, R * 1.004, g0 - gap * .4, g0 + gap * .2, .16, seed + 9); ring(x + R * .35, y + R * .22, R * .98, g0 + 2.2, g0 + 3.6, .3, seed + 4);
    for (let i = 0; i < 5; i++) { const a = g0 + (r() - .5) * 1.4, d = R * (1.05 + r() * .25), rr = 1 + r() * 4; c.fillStyle = 'rgba(130,80,35,.32)'; c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, rr, rr * (.6 + r() * .4), r() * 3, 0, 7); c.fill(); }
    c.restore(); };
  NB.tape = (c, x, y, w, h, ang, seed, age = .6) => { const r = rng(seed); c.save(); c.translate(x, y); c.rotate(ang); c.beginPath(); c.moveTo(-w / 2, -h / 2);
    for (let k = 0; k <= 6; k++) c.lineTo(-w / 2 + k * w / 6, -h / 2 + (r() - .5) * 1.5); for (let k = 0; k <= 8; k++) c.lineTo(w / 2 + (k % 2 ? 2.5 : -1) * r(), -h / 2 + k * h / 8);
    for (let k = 6; k >= 0; k--) c.lineTo(-w / 2 + k * w / 6, h / 2 + (r() - .5) * 1.5); for (let k = 8; k >= 0; k--) c.lineTo(-w / 2 + (k % 2 ? -2.5 : 1) * r(), -h / 2 + k * h / 8); c.closePath();
    c.fillStyle = `rgba(238,222,160,${.28 + .22 * age})`; c.fill(); c.clip(); const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(150,120,60,.12)'); c.fillStyle = g; c.fillRect(-w, -h, w * 2, h * 2);
    for (let i = 0; i < w / 6; i++) { c.fillStyle = `rgba(80,70,50,${.08 + r() * .15})`; c.fillRect((r() - .5) * w, (r() - .5) * h, 1 + r() * 1.5, 1 + r() * 1.5); }
    c.strokeStyle = 'rgba(255,250,230,.35)'; c.lineWidth = 1; c.stroke(); c.restore(); };
  NB.crumbs = (c, x, y, spread, seed, n = 8, a = 1) => { const r = rng(seed); c.save(); c.lineCap = 'round'; for (let i = 0; i < n; i++) { const px = x + (r() - .5) * spread, py = y + (r() - .5) * spread * .4, l = 4 + r() * 9, an = r() * 3.14;
      const cu = dy => { c.beginPath(); c.moveTo(px, py + dy); c.quadraticCurveTo(px + Math.cos(an) * l / 2 + 2, py + dy + Math.sin(an) * l / 2 + 2, px + Math.cos(an) * l, py + dy + Math.sin(an) * l); c.stroke(); };
      c.globalAlpha = a; c.strokeStyle = 'rgba(70,60,60,.25)'; c.lineWidth = 3.4; cu(1.5); c.strokeStyle = r() < .5 ? '#d9cfc3' : '#bcb2a8'; c.lineWidth = 2.6; cu(0); } c.restore(); };
  NB.plaster = (c, x, y, w, h, ang, seed) => { const r = rng(seed); c.save(); c.translate(x, y); c.rotate(ang); c.shadowColor = 'rgba(30,20,10,.35)'; c.shadowBlur = 5; c.shadowOffsetX = 2; c.shadowOffsetY = 3;
    MX.rr(c, -w / 2, -h / 2, w, h, h / 2); c.fillStyle = '#d6b38f'; c.fill(); c.shadowColor = 'transparent'; c.clip();
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, 'rgba(255,240,220,.35)'); g.addColorStop(1, 'rgba(120,80,40,.18)'); c.fillStyle = g; c.fillRect(-w, -h, w * 2, h * 2);
    c.fillStyle = 'rgba(120,85,55,.35)'; for (let px = -w / 2 + 8; px < w / 2 - 4; px += 7) for (let py = -h / 2 + 6; py < h / 2 - 3; py += 7) if (Math.abs(px) > w * .2) c.fillRect(px, py, 1.4, 1.4);
    c.fillStyle = '#efe6d8'; c.fillRect(-w * .18, -h / 2 + 4, w * .36, h - 8); c.strokeStyle = 'rgba(160,140,120,.35)'; c.lineWidth = .6;
    for (let px = -w * .18; px < w * .18; px += 3) { c.beginPath(); c.moveTo(px, -h / 2 + 4); c.lineTo(px, h / 2 - 4); c.stroke(); }
    c.strokeStyle = 'rgba(90,60,30,.25)'; c.lineWidth = 1; for (let i = 0; i < 2; i++) { const px = (r() - .5) * w * .7; c.beginPath(); c.moveTo(px, -h / 2); c.quadraticCurveTo(px + 3, 0, px - 2, h / 2); c.stroke(); }
    c.restore(); };
  const dogEar = (c, k, s, r) => { const tx = k.includes('r') ? PW : 0, ty = k.includes('b') ? PH : 0, sx = tx ? -1 : 1, sy = ty ? -1 : 1, s2 = s * (.8 + r() * .4);
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + sx * s, ty); c.lineTo(tx, ty + sy * s2); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over';
    const A = [tx + sx * s, ty], B = [tx, ty + sy * s2], d2 = s * s + s2 * s2, Q = [tx + sx * (2 * s * s2 * s2 / d2), ty + sy * (2 * s2 * s * s / d2)];
    c.save(); c.shadowColor = 'rgba(40,30,20,.35)'; c.shadowBlur = 6; c.shadowOffsetX = 2; c.shadowOffsetY = 3; c.beginPath(); c.moveTo(...A); c.lineTo(...Q); c.lineTo(...B); c.closePath();
    const g = c.createLinearGradient(...A, ...Q); g.addColorStop(0, '#dccdaa'); g.addColorStop(1, '#c9b78f'); c.fillStyle = g; c.fill(); c.restore();
    c.strokeStyle = 'rgba(120,100,70,.5)'; c.lineWidth = .8; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke(); };
  /* Papier einer Seite (gecacht). o: { ph 1|2 (Papierfoto), seed, mirror, rules (Linien), ghost (Rückseite scheint durch), fox (Stockflecken-Nester),
     coffee:[x,y,r,gap], dog:'tl|tr|bl|br' (Eselsohr), tear:'tr…' (Ecke ab), tape:[[x,y,w,ang]], erase:[x,y,w,h] (alte Radierspur) }, side 'L'|'R' */
  NB.paperTex = (o = {}, side = 'R', th = thOf()) => memo('pp' + JSON.stringify(o) + side + th.paper + th.paper2 + th.rules, () => {
    const [cv, c] = MX.canvas(Math.round(PW * PR), Math.round(PH * PR)), w = cv.width, h = cv.height, seed = o.seed || 1, r = rng(seed), im = o.ph === 2 ? IMG.paper2 || IMG.paper : IMG.paper || IMG.paper2;
    if (im) { c.save(); if (o.mirror) { c.translate(w, 0); c.scale(-1, 1); } c.filter = 'saturate(.8) contrast(1.06) brightness(1.03)'; c.drawImage(im, 0, 0, w, h); c.filter = 'none'; c.restore(); }
    else { c.fillStyle = '#f4ecdc'; c.fillRect(0, 0, w, h); const q = rng(seed + 40); for (let i = 0; i < 60; i++) { const x = q() * w, y = q() * h, rr = 40 + q() * 260, g = c.createRadialGradient(x, y, 0, x, y, rr);
        g.addColorStop(0, `rgba(${170 + q() * 40},${140 + q() * 30},${100 + q() * 30},${.04 + q() * .06})`); g.addColorStop(1, 'rgba(180,150,110,0)'); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
      c.fillStyle = MX.memo('nbSpeckPat', () => PC.createPattern(pat(128, 77, (d, n, rr) => { for (let i = 0; i < d.length; i += 4) { const v = rr() < .5 ? 90 : 255; d[i] = v; d[i + 1] = v * .9; d[i + 2] = v * .8; d[i + 3] = rr() * rr() * 40; } }), 'repeat')); c.fillRect(0, 0, w, h); }
    c.globalCompositeOperation = 'multiply'; c.fillStyle = o.ph === 2 ? th.paper2 : th.paper; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { const y = r() * h, g = c.createLinearGradient(0, y - 120 * PR, 0, y + 120 * PR); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, `rgb(${200 + r() * 30},${195 + r() * 30},${185 + r() * 30})`); g.addColorStop(1, '#ffffff'); c.fillStyle = g; c.globalAlpha = .18; c.fillRect(0, y - 120 * PR, w, 240 * PR); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.scale(PR, PR);
    for (let i = 0; i < 700; i++) { const x = r() * PW, y = r() * PH, a = r() * 6.3, l = 2 + r() * 9; c.strokeStyle = r() < .5 ? `rgba(120,95,60,${.05 + r() * .07})` : `rgba(255,255,250,${.1 + r() * .12})`; c.lineWidth = .5 + r() * .6;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    if (o.rules !== false) for (let k = -1; k <= 15; k++) { const y = NB.row(k); if (y < 30) continue; for (let x = 0; x < PW; x += 40) { c.strokeStyle = `rgba(${th.rules},${.2 + .1 * noise1(x / 90 + k * 7, 3)})`; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x, y + .3); c.lineTo(x + 40, y + .3); c.stroke(); } }
    if (o.ghost) { c.save(); c.globalAlpha = .07; c.strokeStyle = '#2a2e3c'; c.lineWidth = 1.7; for (let k = 1; k < 14; k++) { if (r() < .25) continue; const s = P.squig(40 + r() * 30, NB.row(k) - 4, 380 + r() * 260, seed * 31 + k, 20);
        c.beginPath(); s.x.forEach((x, i) => i ? c.lineTo(PW - x, s.y[i]) : c.moveTo(PW - x, s.y[i])); c.stroke(); } c.restore(); }
    for (let n = 0; n < (o.fox == null ? 4 : o.fox); n++) { const cx = r() * PW, cy = r() * PH; for (let i = 0; i < 6 + r() * 14; i++) { const x = cx + (r() - .5) * 90, y = cy + (r() - .5) * 90, rr = .8 + r() * r() * 7;
        const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(140,92,40,${.18 + r() * .25})`); g.addColorStop(1, 'rgba(140,92,40,0)'); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); } }
    const edge = (x0, y0, x1, y1, a) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(150,110,60,${a})`); g.addColorStop(1, 'rgba(150,110,60,0)'); c.fillStyle = g; c.fillRect(0, 0, PW, PH); };
    c.globalCompositeOperation = 'multiply'; edge(0, 0, 0, 34, .3); edge(0, PH, 0, PH - 34, .32); if (side === 'L') edge(0, 0, 46, 0, .4); else edge(PW, 0, PW - 46, 0, .4);
    const ox = side === 'L' ? 0 : PW, g2 = c.createRadialGradient(ox, PH * .82, 0, ox, PH * .82, 190); g2.addColorStop(0, 'rgba(90,80,70,.16)'); g2.addColorStop(1, 'rgba(90,80,70,0)'); c.fillStyle = g2; c.fillRect(0, 0, PW, PH);
    c.globalCompositeOperation = 'source-over';
    if (o.erase) { const [x, y, ew, eh] = o.erase; c.save(); c.globalCompositeOperation = 'multiply'; c.filter = 'blur(6px)'; c.fillStyle = 'rgba(150,145,140,.16)'; MX.rr(c, x, y, ew, eh, 20); c.fill(); c.filter = 'none';
      c.strokeStyle = 'rgba(80,80,90,.13)'; c.lineWidth = 1.6; const s = P.squig(x + 10, y + eh * .65, ew - 20, seed, 20); c.beginPath(); s.x.forEach((px, i) => i ? c.lineTo(px, s.y[i]) : c.moveTo(px, s.y[i])); c.stroke(); c.restore(); NB.crumbs(c, x + ew * .5, y + eh + 10, ew * .6, seed + 3, 9); }
    if (o.coffee) NB.coffee(c, ...o.coffee.slice(0, 4), seed + 5);
    (o.tape || []).forEach((tp, i) => NB.tape(c, tp[0], tp[1], tp[2], 34, tp[3], seed * 9 + i, .9));
    if (o.tear) { const q = rng(seed + 8), tx = o.tear.includes('r') ? PW : 0, ty = o.tear.includes('b') ? PH : 0, sx = tx ? -1 : 1, sy = ty ? -1 : 1, a = 70 + q() * 40, b = 50 + q() * 30;
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(tx + sx * a, ty); for (let k = 1; k < 10; k++) { const u = k / 10; c.lineTo(tx + sx * a * (1 - u) + (q() - .5) * 6, ty + sy * b * u + (q() - .5) * 6); }
      c.lineTo(tx, ty + sy * b); c.lineTo(tx, ty); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over'; }
    if (o.dog) dogEar(c, o.dog, 58 + r() * 26, r);
    return cv; });
  NB.DESK = [-1700, -1200, 3400, 2400];
  const desk = th => memo('desk' + th.desk, () => { const k = .55, [cv, c] = MX.canvas(Math.round(3400 * k), Math.round(2400 * k)), im = IMG.wood, ts = 1500 * k, r = rng(44);
    if (im) { c.filter = 'brightness(.5) saturate(.55) contrast(1.15)'; for (let y = 0; y < cv.height; y += ts) for (let x = 0; x < cv.width; x += ts) c.drawImage(im, x, y, ts, ts); c.filter = 'none'; }
    else { c.fillStyle = '#2b2119'; c.fillRect(0, 0, cv.width, cv.height); const pl = 150 * k; for (let y = 0, j = 0; y < cv.height; y += pl, j++) { c.fillStyle = `rgba(${60 + r() * 20},${42 + r() * 14},${28},.35)`; c.fillRect(0, y, cv.width, pl);
        for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(${r() < .5 ? '15,10,6' : '90,70,50'},${.1 + r() * .15})`; c.lineWidth = .6 + r() * 1.6; const yy = y + r() * pl; c.beginPath(); c.moveTo(0, yy); for (let x = 0; x <= cv.width; x += 60) c.lineTo(x, yy + 5 * Math.sin(x / (200 + r() * 300) + j)); c.stroke(); }
        c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, y, cv.width, 1.5); } }
    c.globalCompositeOperation = 'multiply'; c.fillStyle = th.desk; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '200,190,170'},${.03 + r() * .05})`; c.beginPath(); c.ellipse(r() * cv.width, r() * cv.height, 2 + r() * 40, 1 + r() * 6, r() * 3, 0, 7); c.fill(); }
    return cv; });
  const leather = (th, inside) => memo('lea' + (inside ? th.coverIn : th.cover) + inside, () => { const [cv, c] = MX.canvas(Math.round(CW * PR), Math.round(CH * PR)), w = cv.width, h = cv.height, im = IMG.leather, r = rng(inside ? 12 : 11);
    MX.rr(c, 0, 0, w, h, 22 * PR); c.clip();
    if (im) { c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI / 2 * (inside ? -1 : 1)); c.filter = 'grayscale(1) brightness(.62) contrast(.95) blur(.6px)'; const iw = im.width, ih = im.height, sc = Math.max(h / iw, w / ih);
      c.drawImage(im, -iw * sc / 2, -ih * sc / 2, iw * sc, ih * sc); c.restore(); c.filter = 'none'; }
    else { c.fillStyle = '#5a5a5e'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, rr = 2 + r() * 30; const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(${r() < .5 ? '20,20,22' : '150,150,155'},${.05 + r() * .12})`); g.addColorStop(1, 'rgba(90,90,95,0)'); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); } }
    c.globalCompositeOperation = 'multiply'; c.fillStyle = inside ? th.coverIn : th.cover; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 4; i++) { const gx = i % 2 ? w : 0, gy = i > 1 ? h : 0, g = c.createRadialGradient(gx, gy, 0, gx, gy, 90 * PR); g.addColorStop(0, 'rgba(190,190,200,.22)'); g.addColorStop(1, 'rgba(190,190,200,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    c.strokeStyle = 'rgba(200,200,210,.10)'; c.lineWidth = 7 * PR; MX.rr(c, 3, 3, w - 6, h - 6, 20 * PR); c.stroke();
    for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(210,210,220,${.04 + r() * .07})`; c.lineWidth = .6 + r() * 1.4; const x = r() * w, y = r() * h, a = r() * 6.3, l = 20 + r() * 120;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l / 2 + r() * 10, y + Math.sin(a) * l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    if (!inside) { const resid = (x, y, rw, rh, a, sd) => { const q = rng(sd); c.save(); c.translate(x * PR, y * PR); c.rotate(a); c.beginPath();
        for (let k = 0; k < 28; k++) { const u = k / 28 * Math.PI * 2, rr = 1 + (q() - .5) * .5, px = Math.cos(u) * rw * PR * rr * (Math.abs(Math.cos(u)) > .7 ? 1.1 : 1), py = Math.sin(u) * rh * PR * rr; k ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.closePath(); c.fillStyle = 'rgba(214,208,192,.55)'; c.fill(); c.clip(); c.globalCompositeOperation = 'destination-out';
        for (let k = 0; k < 90; k++) { c.strokeStyle = `rgba(0,0,0,${.25 + q() * .7})`; c.lineWidth = 1 + q() * 5; const yy = (q() - .5) * rh * 2.2 * PR, xx = (q() - .5) * rw * 2.4 * PR; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + (12 + q() * 50) * PR, yy + (q() - .5) * 4); c.stroke(); }
        c.globalCompositeOperation = 'source-over'; for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(120,110,95,${q() * .25})`; c.fillRect((q() - .5) * rw * 2 * PR, (q() - .5) * rh * 2 * PR, 1 + q() * 3, 1 + q() * 2); } c.restore(); };
      resid(140, 150, 62, 26, -.3, 3); resid(640, 520, 34, 30, .2, 4); resid(560, 110, 26, 12, .5, 5); }
    return cv; });
  const blurBox = (w, h, b) => memo('sh' + w + 'x' + h, () => { const k = .5, [cv, c] = MX.canvas(Math.round((w + b * 4) * k), Math.round((h + b * 4) * k)); c.filter = `blur(${b * k}px)`; c.fillStyle = 'rgba(0,0,0,.85)'; MX.rr(c, b * 2 * k, b * 2 * k, w * k, h * k, 20 * k); c.fill(); return cv; });

  // ---------- Buch (03_book) ----------
  const band = (c, bx, th) => { const top = -CH / 2, bot = CH / 2; c.save(); c.lineCap = 'round';
    const path = () => { c.beginPath(); if (bx <= CW - 10) { c.moveTo(bx, top - 5); c.lineTo(bx + 3, bot + 5); } else { c.moveTo(CW - 10, top + 30); c.quadraticCurveTo(bx + (bx - CW) * .9, 0, CW - 10, bot - 30); } };
    path(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 15; c.translate(6, 8); c.stroke(); c.translate(-6, -8); path(); c.strokeStyle = th.band; c.lineWidth = 13; c.stroke();
    path(); c.strokeStyle = 'rgba(160,165,180,.18)'; c.lineWidth = 2; c.translate(-3, 0); c.stroke(); c.restore(); };
  const ribbon = (c, th) => { c.save(); c.beginPath(); c.moveTo(-6, 420); c.bezierCurveTo(2, 480, 10, 520, 30, 560); c.bezierCurveTo(48, 600, 40, 640, 66, 668); c.lineTo(82, 650); c.lineTo(76, 676);
    c.bezierCurveTo(52, 646, 58, 604, 42, 560); c.bezierCurveTo(26, 520, 18, 480, 8, 420); c.closePath(); c.fillStyle = th.ribbon; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8; c.shadowOffsetX = 4; c.shadowOffsetY = 6; c.fill();
    c.shadowColor = 'transparent'; c.strokeStyle = 'rgba(200,200,220,.2)'; c.lineWidth = 1.5; c.stroke(); c.restore(); };
  const stack = (c, side, n) => { for (let i = n; i >= 1; i--) { const dx = side === 'L' ? -i * 1.6 : i * 1.6, dy = i * 1.1; c.fillStyle = i % 2 ? '#d9cdb0' : '#cbbd9d';
      c.fillRect((side === 'L' ? -PW : 0) + dx, -PH / 2 + dy * .3, PW, PH + dy * .7); c.fillStyle = 'rgba(80,60,40,.25)'; c.fillRect(side === 'L' ? -PW + dx : PW + dx - 1, -PH / 2, 1, PH); } };
  const gutter = c => { const g = c.createLinearGradient(-70, 0, 70, 0); g.addColorStop(0, 'rgba(60,45,30,0)'); g.addColorStop(.38, 'rgba(60,45,30,.16)'); g.addColorStop(.5, 'rgba(40,30,20,.5)'); g.addColorStop(.62, 'rgba(60,45,30,.16)'); g.addColorStop(1, 'rgba(60,45,30,0)');
    c.fillStyle = g; c.fillRect(-70, -PH / 2, 140, PH); c.fillStyle = 'rgba(30,22,15,.5)'; c.fillRect(-.8, -PH / 2, 1.6, PH); };
  const spec = (s, side) => !s ? null : typeof s === 'function' ? { draw: s, paper: {}, side } : { paper: {}, ...s, side };
  // eine Seite in Seitenkoordinaten zeichnen (Papier + Inhalt)
  const face = (c, pg, t, th) => { c.drawImage(NB.paperTex({ seed: pg.side === 'L' ? 3 : 4, mirror: pg.side === 'L', ...pg.paper }, pg.side, th), 0, 0, PW, PH); if (pg.draw) { c.save(); pg.draw(c, t, th, pg.side); c.restore(); } };
  NB.face = (c, t, o) => face(c, spec(o.page, o.side || 'R'), t, thOf(o));
  // Titel auf dem Einband: { text, s=.6, d=1.8, x=96, y=330, size=78, pen='silver', maxW=560, under=true, star=true }
  NB.coverTitle = (th, T) => { const size0 = T.size || 78, maxW = T.maxW || 560, txt = String(T.text || ''), st = T.pen || 'silver', s = T.s == null ? .6 : T.s, d = T.d || 1.8;
    const size = Math.round(Math.min(size0, size0 * maxW / Math.max(1, NB.measure(th, txt, size0, st)))), ws = MX.line(txt, s, d).words.map(w => ({ ...w, dur: (w.e - w.s) * .95 }));
    const b = NB.block({ words: ws, x: T.x || 96, y: T.y || 330, maxW: maxW + 40, sz: size, st, seed: T.seed || 5, theme: th });
    const ul = memo('ul' + b.x0 + b.x1 + b.y1, () => [P.line(b.x0 + 20, b.y1 + 24, b.x1 - 10, b.y1 + 6, 61, { bow: .04, amp: 1.5 })]);
    const sx = b.x1 + 10, sy = b.y1 + 60, star = memo('st' + sx + sy, () => [P.line(sx - 20, sy - 25, sx + 20, sy + 25, 62), P.line(sx + 20, sy - 25, sx - 20, sy + 25, 63), P.line(sx - 30, sy, sx + 30, sy, 64)]);
    const e1 = s + d, ev = [...NB.penWrite('C', b, st)]; if (T.under !== false) ev.push(NB.penStrokes('C', ul, e1 + .02, e1 + .32, st)); if (T.star !== false) ev.push(NB.penStrokes('C', star, e1 + .35, e1 + .55, st));
    return { b, ul, star, ev, draw: (c, t) => { NB.write(c, t, { b }); if (T.under !== false) NB.strokes(c, t, { strokes: ul, t0: e1 + .02, t1: e1 + .32, pen: st, w: 3.4, theme: th }); if (T.star !== false) NB.strokes(c, t, { strokes: star, t0: e1 + .35, t1: e1 + .55, pen: st, w: 2.4, theme: th }); } }; };
  // Blatt im Umschlagen (Streifen mit Höhen-Perspektive). front/back: (c,t) zeichnen in Deckel-Koordinaten CW×CH
  const leaf = (c, t, th, ang, front, back, coverish) => { const cs = Math.cos(ang + .05 * Math.sin(ang) * (Math.cos(ang) >= 0 ? 1 : -1)), sn = Math.sin(ang), fr = cs >= 0;
    const [fc, fx] = MX.off('nb_leaf', CW, CH); (fr ? front : back)(fx, t);
    const ex = (coverish ? CW : PW) * cs; c.save(); const g = c.createLinearGradient(ex, 0, ex + (fr ? 1 : -1) * 140 * sn, 0); g.addColorStop(0, `rgba(0,0,0,${.4 * sn})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g;
    c.fillRect(Math.min(ex, ex + (fr ? 1 : -1) * 140 * sn), -CH / 2, 140 * sn, CH); c.restore();
    const N = 14, Wd = coverish ? CW : PW, sx0 = fr ? 0 : CW - Wd;
    for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, curl = .1 * sn, a0 = ang + curl * u0 * (fr ? 1 : -1), a1 = ang + curl * u1 * (fr ? 1 : -1);
      const x0 = Wd * u0 * Math.cos(a0), x1 = Wd * u1 * Math.cos(a1), hh = CH * (1 + .06 * sn * (u0 + u1) / 2), srcX = fr ? sx0 + Wd * u0 : CW - Wd * u1, dx = Math.min(x0, x1), dw = Math.max(Math.abs(x1 - x0), .6);
      c.drawImage(fc, srcX, 0, Wd / N, CH, dx, -hh / 2, dw + .6, hh);
      const lit = (fr ? .34 * (1 - Math.cos(a0)) : .3 * (1 + Math.cos(a0))) * (.7 + .3 * u0); c.fillStyle = `rgba(20,15,10,${clamp(lit, 0, .6)})`; c.fillRect(dx, -hh / 2, dw + .6, hh); } };
  /* Tisch + Buch. o: { theme, open 0..1 | state 'closed'|'open', band 0..1 (0 = Gummiband auf dem Deckel, 1 = abgestreift), title {text,s,d,…}, cover(c,t,th) (Deckel-Koordinaten),
       L, R: Seite = Funktion (c,t,th,side) oder { paper:{…}, draw }, flip: { t0, dur=.9 | k 0..1, dir 1 (vor) | -1 (zurück), L, R } (Ziel-Doppelseite),
       cam [cx,cy,z] (Welt; Standard: ganze Doppelseite bzw. Deckel), drift 1 (Kamera-Atmen), depth 0..1 (Stelle im Buch → Papierstapel), ribbon true,
       pen: Ereignisliste (penWrite/penStrokes/penErase) | {p,type,lift,a} | false, rest [x,y], lamp 1 (Helligkeit), lampAt [fx,fy], vignette .42 } */
  NB.book = (c, t, o = {}) => { const th = thOf(o), open = o.open != null ? clamp(o.open) : o.state === 'closed' ? 0 : 1, bandK = o.band != null ? clamp(o.band) : open > 0 ? 1 : 0;
    let L = spec(o.L, 'L'), R = spec(o.R, 'R'); const f = o.flip, fk = f ? (f.k != null ? clamp(f.k) : lin(f.t0, f.t0 + (f.dur || .9), t)) : 0, dir = f && f.dir < 0 ? -1 : 1;
    let lf = null; if (f && fk >= 1) { L = spec(f.L, 'L'); R = spec(f.R, 'R'); } else if (f && fk > 0) { const tL = spec(f.L, 'L'), tR = spec(f.R, 'R');
      lf = dir > 0 ? { ang: Math.PI * ease(fk), front: R, back: tL } : { ang: Math.PI * (1 - ease(fk)), front: tR, back: L }; if (dir > 0) R = tR; else L = tL; }
    const T = o.title && o.title.text ? NB.coverTitle(th, o.title) : null;
    const coverFace = (x, tt) => { x.drawImage(leather(th, false), 0, 0, CW, CH); if (T) T.draw(x, tt); if (o.cover) { x.save(); o.cover(x, tt, th); x.restore(); } };
    let cam = o.cam || (open < .5 ? [382, 0, .9] : [0, 0, 1]); const dr = o.drift == null ? 1 : o.drift;
    let [cx, cy, z] = cam; if (open >= 1 && o.clamp !== false) { const hw = W / 2 / z, hh = H / 2 / z; if (hh < 570) cy = clamp(cy, -570 + hh, 570 - hh); cx = hw < 830 ? clamp(cx, -830 + hw, 830 - hw) : clamp(cx, -40, 40); }
    cx += dr * 7 * (noise1(t * .11, 3) - .5); cy += dr * 6 * (noise1(t * .09, 5) - .5); z *= 1 + dr * .006 * (noise1(t * .07, 9) - .5);
    c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-cx, -cy);
    c.drawImage(desk(th), ...NB.DESK);
    const opened = open >= 1, depth = o.depth == null ? .3 : clamp(o.depth);
    if (opened) c.drawImage(blurBox(2 * CW, CH, 36), -CW - 36 + 22, -CH / 2 - 36 + 26, 2 * CW + 72, CH + 72); else c.drawImage(blurBox(CW, CH, 36), -36 + 22, -CH / 2 - 36 + 26, CW + 72, CH + 72);
    if (open <= 0) { c.save(); c.translate(-2, -CH / 2); coverFace(c, t); c.restore(); }
    else { if (opened) c.drawImage(leather(th, true), -CW + 2, -CH / 2, CW, CH); c.drawImage(leather(th, true), -2, -CH / 2, CW, CH);
      const pg = (s, side) => { c.save(); c.translate(side === 'L' ? -PW : 0, -PH / 2); face(c, s, t, th); c.restore(); };
      if (opened && L) { stack(c, 'L', 2 + Math.round(depth * 9)); pg(L, 'L'); } if (R) { stack(c, 'R', 2 + Math.round((1 - depth) * 9)); pg(R, 'R'); } if (opened) { gutter(c); if (o.ribbon !== false) ribbon(c, th); } }
    const bx = lerp(700, 812, ease(bandK)); if (open <= 0 || bandK > 0) band(c, bx, th);
    if (open > 0 && open < 1) { const back = spec(o.endpaper || (o.flip ? null : o.L) || { paper: { ph: 2, rules: false, seed: 21, fox: 6 } }, 'L');
      leaf(c, t, th, Math.PI * ease(open), coverFace, (x, tt) => { x.drawImage(leather(th, true), 0, 0, CW, CH); x.save(); x.translate(CW - PW, (CH - PH) / 2); face(x, back, tt, th); x.restore(); }, true); }
    if (lf) leaf(c, t, th, lf.ang, (x, tt) => { x.save(); x.translate(0, (CH - PH) / 2); face(x, lf.front, tt, th); x.restore(); }, (x, tt) => { x.save(); x.translate(CW - PW, (CH - PH) / 2); face(x, lf.back, tt, th); x.restore(); }, false);
    if (o.pen !== false) { let ps = null; if (Array.isArray(o.pen) || T) { const ev = [...(Array.isArray(o.pen) ? o.pen : []), ...(T && open < 1 ? T.ev : [])]; if (ev.length) ps = NB.penAt(t, ev, o.rest); }
      else if (o.pen && o.pen.p) ps = o.pen; if (ps) NB.pen(c, t, { ...ps, theme: th }); }
    c.restore();
    const B = o.lamp == null ? 1 : o.lamp, la = o.lampAt || [.2, .05]; c.save(); c.globalCompositeOperation = 'multiply'; const g = c.createRadialGradient(W * la[0], H * la[1], 80, W * (la[0] + .2), H * (la[1] + .35), W * 1.05);
    g.addColorStop(0, th.lamp[0]); g.addColorStop(.55, th.lamp[1]); g.addColorStop(1, th.lamp[2]); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
    if (B < 1) { c.fillStyle = `rgba(6,5,8,${clamp(1 - B)})`; c.fillRect(0, 0, W, H); }
    if (o.vignette !== 0) MX.vignette(c, o.vignette || .42); };
  // =====================================================================================================================
  // Teil 2: Kritzeleien, Hook-Spiegel, eingeklebter Ausdruck, Schraffur, besondere Momente
  // =====================================================================================================================
  const { eob, sst } = U;
  const sseg = (c, t, th, parts, k, o) => { const s = o.s || 1; for (const p of parts) { const kk = lin(p[0], p[1], k); if (kk > 0) NB.strokes(c, t, { strokes: p[2], k: kk, pen: p[3] || o.pen || 'ink', w: (p[4] || o.w || 2) / s, theme: th, seed: p[5] || 1, alpha: o.alpha }); } };
  /* Kritzeleien (lokale Koordinaten um (0,0), gezeichnet bei o.x,o.y mit Maßstab o.s). k 0..1 = gezeichneter Anteil.
     Arten: stick {h, lean, arms} · family (Eltern, Kinder, einer abseits) · hearts {n, wd, ht, empty} (Herzenmeer, Gel + leeres großes Herz) · heart
     face (Gesicht ohne Gesicht) · scale {tilt 0..1, drop 0..1} (Waage, linke Schale reißt ab) · podium {wobble 0..1} · arrowsIn {labels:[3 Wörter]} · arrowsOut
     tear (Träne + Sprechblase) · plaster (zwei gekreuzte Pflaster) */
  const DD = {
    stick: { geo: (sd, o) => [[0, 1, P.stick(0, 0, o.h || 100, sd, { lean: o.lean || 0, arms: o.arms || 0 })]] },
    family: { geo: sd => [[0, .25, [P.stick(-150, -88, 54, sd), P.stick(-70, -88, 54, sd + 1), P.line(-138, -118, -82, -118, sd + 2)]],
      [.25, .42, [P.line(-110, -116, -110, -74, sd + 3), P.line(-260, -72, 50, -74, sd + 4), ...[-250, -150, -50, 50].map((x, i) => P.line(x, -73, x, -58, sd + 5 + i))], 0, 1.8],
      [.42, .8, [-250, -150, -50, 50].map((x, i) => P.stick(x, 0, 52, sd + 10 + i, { arms: i % 2 ? .3 : 0 })), 0, 1.9], [.82, 1, [P.stick(240, 0, 46, sd + 20, { lean: -.15 })], 0, 2.2]] },
    hearts: { geo: (sd, o) => { const r = rng(sd), n = o.n || 64, wd = o.wd || 600, ht = o.ht || 128, hs = [];
      for (let i = 0; i < n; i++) { let x, y, g = 0; do { x = (r() - .5) * wd; y = (r() - .5) * ht; } while (o.empty !== false && Math.hypot(x / 1.3, y) < 78 && ++g < 40); hs.push(P.heart(x, y, 7 + r() * 5, sd + 40 + i, .4)); }
      const out = [[0, o.empty !== false ? .7 : 1, hs, 'gel', 2.1]]; if (o.empty !== false) out.push([.72, 1, [P.heart(0, 0, 66, sd + 1, .7)], 'firm', 2.6]); return out; } },
    heart: { geo: (sd, o) => [[0, 1, [P.heart(0, 0, o.h || 40, sd, .7)], 'firm', 2.4]] },
    face: { geo: sd => [[0, .45, [P.ell(0, 0, 50, 64, sd, { over: .08 })], 0, 2.2], [.45, 1, [P.curve(u => { const a = Math.PI * (1 + u); return [Math.cos(a) * 82, -8 + Math.sin(a) * 96]; }, 26, sd + 1), P.line(-82, -6, -90, 66, sd + 2), P.line(82, -6, 90, 66, sd + 3)], 0, 1.8]] },
    tear: { geo: sd => [[0, .3, [P.curve(u => { const a = u * Math.PI * 2; return [15 * Math.sin(a) * Math.sin(a / 2), -6 - 22 * Math.cos(a)]; }, 28, sd, .4)], 0, 1.9],
      [.3, 1, [P.ell(98, -50, 72, 40, sd + 1, { over: .05 }), P.poly([[54, -22], [16, -6], [68, -16]], sd + 2, { amp: .4 }), ...[0, 1, 2].map(i => P.ell(76 + i * 22, -50, 2.5, 2.5, sd + 3 + i, { over: .2, amp: .2 }))], 0, 1.8]] },
    arrowsOut: { geo: sd => { const ar = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .5; ar.push(P.arrow(Math.cos(a) * 34, Math.sin(a) * 34, Math.cos(a) * 112, Math.sin(a) * 112, sd + i * 3, 22)); }
      return [[0, .2, [P.ell(0, 0, 26, 26, sd + 30, { over: .1 })]], [.2, 1, ar]]; } },
    arrowsIn: { geo: sd => [[0, .2, [P.stick(0, 56, 112, sd, { arms: -.2 })], 0, 2.2], ...[[[-310, -136], [-80, -46]], [[-330, 44], [-80, 19]], [[310, -136], [80, -41]]].map(([a, b], i) => [.2 + i * .27, .2 + (i + 1) * .27, P.arrow(a[0], a[1], b[0], b[1], sd + 10 + i * 5, 20), 0, 2.4])],
      draw: (c, t, th, G, k, o) => { (o.labels || []).slice(0, 3).forEach((lb, i) => { const kk = lin(.2 + i * .27, .2 + (i + 1) * .27, k); if (kk <= 0) return;
        const b = NB.block({ words: [{ w: lb, s: 0, e: 1, dur: 1 }], x: 0, y: 0, maxW: 900, sz: o.labelSize || 30, seed: 820 + i, theme: th }), bw = b.x1 - b.x0, pos = [[-310, -154], [-320, 94], [330 - bw, -154]][i];
        NB.write(c, kk + NB.LEAD, { b, dx: pos[0], dy: pos[1] }); }); } },
    scale: { geo: sd => { const pan = s => [P.line(0, 0, -26, 46, s), P.line(0, 0, 26, 46, s + 1), P.curve(u => [-34 + 68 * u, 46 + 14 * Math.sin(Math.PI * u)], 12, s + 2), P.line(-34, 46, 34, 46, s + 3)];
      return { base: [P.line(0, 0, 0, 104, sd), P.line(-46, 104, 46, 104, sd + 1), P.ell(0, 0, 5, 5, sd + 2)], beam: [P.line(-108, 0, 108, 0, sd + 3, { bow: .01 })], pl: pan(sd + 10), pr: pan(sd + 20),
        love: [P.heart(-12, 36, 10, sd + 30, .3), P.heart(8, 34, 9, sd + 31, .3), P.heart(-1, 26, 8, sd + 32, .3)], hate: [P.curve(u => { const a = u * Math.PI * 14; return [Math.cos(a) * 15 * (.4 + .6 * Math.sin(u * 9)), 28 + Math.sin(a) * 11]; }, 90, sd + 40, 1)] }; },
      draw: (c, t, th, G, k, o) => { const S = (st, a, b, pen, w) => NB.strokes(c, t, { strokes: st, k: lin(a, b, k), pen, w: w / (o.s || 1), theme: th });
        S(G.base, 0, .25, 'ink', 2); const a = .52 * clamp(o.tilt || 0), ex = Math.cos(a) * 104, ey = Math.sin(a) * 104, fall = ease(clamp(o.drop || 0));
        c.save(); c.rotate(a); S(G.beam, .25, .4, 'ink', 2.4); c.restore();
        c.save(); c.translate(-ex, -ey + fall * 70); c.rotate(-fall * .5); S(G.pl, .4, .55, 'ink', 1.7); S(G.love, .55, .8, 'gel', 1.8); c.restore();
        c.save(); c.translate(ex, ey); S(G.pr, .55, .7, 'ink', 1.7); S(G.hate, .7, 1, 'ink', 1.6); c.restore(); } },
    podium: { geo: sd => { const BL = [[180, 52], [130, 48], [86, 44]], bl = []; let y = 0; BL.forEach(([bw, bh], i) => { bl.push(P.poly([[-bw / 2, y], [-bw / 2, y - bh], [bw / 2, y - bh], [bw / 2, y]], sd + i)); y -= bh; });
      return { line: [P.line(-120, 0, 120, 0, sd + 4)], bl, top: y, fig: [P.stick(0, 0, 96, sd + 10, { arms: .4 })] }; },
      draw: (c, t, th, G, k, o) => { const S = (st, a, b, w) => NB.strokes(c, t, { strokes: st, k: lin(a, b, k), pen: 'ink', w: w / (o.s || 1), theme: th });
        S(G.line, 0, .1, 2); G.bl.forEach((b, i) => S([b], .1 + i * .2, .3 + i * .2, 2.2)); const wob = clamp(o.wobble || 0) * .15;
        c.save(); c.translate(0, G.top); c.rotate(Math.sin(t * 6.3) * wob + Math.sin(t * 2.1) * wob * .4); S(G.fig, .72, 1, 2.2); c.restore(); } },
    plaster: { draw: (c, t, th, G, k) => { const u = eob(lin(0, .5, k)), v = eob(lin(.5, 1, k));
      if (u > 0) { c.save(); c.globalAlpha = clamp(u * 3); c.scale(.6 + .4 * u, .6 + .4 * u); NB.plaster(c, 0, 0, 132, 38, -.62, 721); c.restore(); }
      if (v > 0) { c.save(); c.globalAlpha = clamp(v * 3); c.translate(4, 4); c.scale(.6 + .4 * v, .6 + .4 * v); NB.plaster(c, 0, 0, 132, 38, .55, 722); c.restore(); } } },
  };
  NB.DOODLES = DD;
  const ddGeo = o => { const d = DD[o.kind]; return d && d.geo ? memo(`dd${o.kind}|${o.seed || 1}|${o.n}|${o.wd}|${o.ht}|${o.empty}|${o.h}|${o.lean}|${o.arms}`, () => d.geo(o.seed || 1, o)) : null; };
  NB.doodle = (c, t, o) => { const th = thOf(o), d = DD[o.kind]; if (!d) return; const k = o.k == null ? 1 : clamp(o.k); if (k <= 0) return; const G = ddGeo(o), s = o.s || 1;
    c.save(); c.translate(o.x || 0, o.y || 0); if (o.rot) c.rotate(o.rot); c.scale(s, s); if (Array.isArray(G)) sseg(c, t, th, G, k, o); if (d.draw) d.draw(c, t, th, G, k, o); c.restore(); };
  // Stift-Ereignis für eine Kritzelei (Spitze folgt allen Strichen nacheinander)
  NB.penDoodle = (side, o, t0, t1) => { const G = ddGeo(o); if (!G) return null; const st = Array.isArray(G) ? G.map(p => p[2]) : Object.values(G).filter(Array.isArray);
    return NB.penStrokes(side, st, t0, t1, 'ink', { x: o.x || 0, y: o.y || 0, s: o.s || 1 }); };

  /* Hook-Ansicht: gezeichneter Wandspiegel. o: { x=372, y=392, rx=205, ry=270, frame 0..1 (Rahmen, Schnur), hatch 0..3 (Schraffur-Lagen, Augen bleiben frei),
     eyes true, stage 0..4 (1–3 einzelne Risse, 4 = ganz gesprungen; Nachkommastelle = Riss wächst), hearts 0..1 (Glitzerherzen fremder Hand), nHearts 10, seed, theme } */
  const mirGeo = (rx, ry, sd, nh) => memo(`mir${rx}|${ry}|${sd}|${nh}`, () => { const r = rng(sd + 33), G = {};
    G.frame = [[0, .55, [P.ell(0, 0, rx + 22, ry + 24, sd + 11, { over: .1 })], 0, 3], [.55, .85, [P.ell(0, 0, rx, ry, sd + 12, { over: .06, amp: 1 })], 0, 2.2],
      [.85, 1, [P.line(-120, -ry + 8, 0, -ry - 74, sd + 13), P.line(0, -ry - 74, 120, -ry + 8, sd + 14), P.ell(0, -ry - 76, 5, 5, sd + 15, { over: .3 })], 0, 1.8]];
    G.h = [P.hatch(-rx, -ry, rx, ry, -.75, 7, sd + 21), P.hatch(-rx, -ry, rx, ry, .7, 9, sd + 22), P.hatch(-rx, -ry + 120, rx, ry, 0, 7, sd + 23)];
    G.eyes = [P.ell(-52, -30, 30, 11, sd + 24, { over: .05, amp: .5 }), P.ell(52, -30, 30, 11, sd + 25, { over: .05, amp: .5 })];
    G.cr = [P.crack(rx * .73, -ry * .65, 2.3, 210, sd + 901), P.crack(-rx * .85, ry * .44, -.5, 230, sd + 902), P.crack(30, ry - 8, -1.75, 190, sd + 903)];
    const sh = []; for (let i = 0; i < 9; i++) sh.push(P.crack(18, -60, i / 9 * Math.PI * 2 + .3, 230 + (i % 3) * 30, sd + 910 + i));
    for (let k = 1; k <= 2; k++) { const rr = 55 * k, pts = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2; pts.push([18 + Math.cos(a) * rr * (1 + .2 * Math.sin(i * 2.7)), -60 + Math.sin(a) * rr * (1 + .2 * Math.cos(i * 1.9))]); } sh.push(P.poly(pts, sd + 950 + k, { amp: 1.5 })); }
    G.sh = sh; G.hearts = []; for (let i = 0; i < nh; i++) { const side = r() < .5; G.hearts.push(P.heart(side ? -rx - 137 + r() * 100 : rx + 43 + r() * 95, -ry + r() * ry * 2.05, 14 + r() * 10, sd + 700 + i)); }
    return G; });
  NB.mirror = (c, t, o = {}) => { const th = thOf(o), rx = o.rx || 205, ry = o.ry || 270, sd = o.seed || 1, G = mirGeo(rx, ry, sd, o.nHearts || 10);
    c.save(); c.translate(o.x == null ? 372 : o.x, o.y == null ? 392 : o.y); sseg(c, t, th, G.frame, o.frame == null ? 1 : clamp(o.frame), {});
    const hk = o.hatch || 0, clip = x => { x.beginPath(); x.ellipse(0, 0, rx - 6, ry - 6, 0, 0, 7); if (o.eyes !== false) for (const ex of [-52, 52]) x.ellipse(ex, -30, 30, 11, ex > 0 ? -.12 : .12, 0, 7); x.clip('evenodd'); };
    [[1.5, .8], [1.3, .7], [1.2, .6]].forEach(([w, a], i) => { const k = clamp(hk - i); if (k > 0) NB.strokes(c, t, { strokes: G.h[i], k, pen: 'ink', w, alpha: a, clip, press: false, theme: th }); });
    if (o.eyes !== false && hk > .5) NB.strokes(c, t, { strokes: G.eyes, k: lin(.5, 1, hk), pen: 'ink', w: 1.6, theme: th });
    const crack = (st, k, w = 1.7) => { if (k <= 0) return; NB.strokes(c, t, { strokes: st, k, pen: 'white', w: w + 3.2, theme: th }); NB.strokes(c, t, { strokes: st, k, pen: 'ink', w, theme: th }); };
    const sg = o.stage || 0; G.cr.forEach((cr, i) => crack(cr, clamp(sg - i))); if (sg > 3) { const k = clamp(sg - 3); G.sh.forEach((cr, i) => crack(cr, lin(i * .06, i * .06 + .45, k), 1.5)); }
    if (o.hearts > 0) G.hearts.forEach((h, i) => { const n = G.hearts.length; NB.strokes(c, t, { strokes: h, k: lin(i / n, (i + 1) / n, o.hearts), pen: 'gel', w: 2.6, seed: sd + i, theme: th }); });
    c.restore(); };
  // Stift-Ereignisse für Spiegelteile: part 'frame' | 'crack1..3' | 'shatter' | 'hearts'
  NB.penMirror = (side, o, part, t0, t1) => { const G = mirGeo(o.rx || 205, o.ry || 270, o.seed || 1, o.nHearts || 10), tr = { x: o.x == null ? 372 : o.x, y: o.y == null ? 392 : o.y };
    const st = part === 'frame' ? G.frame.map(p => p[2]) : part === 'shatter' ? G.sh : part === 'hearts' ? G.hearts : [G.cr[+part.slice(-1) - 1]]; return NB.penStrokes(side, st, t0, t1, part === 'hearts' ? 'gel' : 'ink', tr); };

  /* Eingeklebter Ausdruck eines beliebigen Bildes (Sprite, Image, Canvas). o: { img, crop:[fx,fy,fw,fh] (Anteile), x, y (Mitte), h=215 (Seiteneinheiten),
     k 0..1 (wird eingeklebt), cut 0..1 (Bleistift-Schnittlinien), shatter 0..1 (Scherben gehen auseinander), tape true, seed } – Umriss folgt der Figur (Alpha), sonst Rechteck */
  const CUTS = new WeakMap();
  const cutOf = (img, crop, h, sd) => { const src = img.src && img.fw ? img.src : img; let m = CUTS.get(src); if (!m) CUTS.set(src, m = {}); const key = crop.join(',') + '|' + h + '|' + sd; if (m[key]) return m[key];
    const iw = img.fw || img.width, ih = img.fh || img.height, rect = [crop[0] * iw, crop[1] * ih, crop[2] * iw, crop[3] * ih], R = 2, sc = h * R / rect[3], w = Math.max(8, Math.round(rect[2] * sc)), hh = Math.round(rect[3] * sc);
    const [hc, hx] = MX.canvas(w, hh); hx.drawImage(src, rect[0], rect[1], rect[2], rect[3], 0, 0, w, hh); const d = hx.getImageData(0, 0, w, hh).data;
    let tr = 0, n = 0; for (let x = 0; x < w; x += 4) for (const y of [0, hh - 1]) { n++; if (d[(y * w + x) * 4 + 3] < 40) tr++; } for (let y = 0; y < hh; y += 4) for (const x of [0, w - 1]) { n++; if (d[(y * w + x) * 4 + 3] < 40) tr++; }
    const cxp = w / 2, cyp = hh * .52, poly = [], r = rng(sd + 870), N = 28;
    if (tr / n > .3) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; let best = 30; for (let rr = 30; rr < Math.max(w, hh); rr += 2) { const x = Math.round(cxp + Math.cos(a) * rr), y = Math.round(cyp + Math.sin(a) * rr); if (x < 0 || y < 0 || x >= w || y >= hh) break; if (d[(y * w + x) * 4 + 3] > 40) best = rr; }
      poly.push([cxp + Math.cos(a) * (best + 18 + r() * 8), cyp + Math.sin(a) * (best + 18 + r() * 8)]); }
    else { const m2 = 12; [[-m2, -m2], [w + m2, -m2], [w + m2, hh + m2], [-m2, hh + m2]].forEach((p, i, A) => { const q = A[(i + 1) % 4]; for (let k = 0; k < 6; k++) poly.push([lerp(p[0], q[0], k / 6) + (r() - .5) * 4, lerp(p[1], q[1], k / 6) + (r() - .5) * 4]); }); }
    const [cv, c] = MX.canvas(w + 80, hh + 80); c.translate(40, 40); c.beginPath(); poly.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fillStyle = '#f3f1ec'; c.fill(); c.save(); c.clip();
    c.filter = 'contrast(1.08) saturate(.8) brightness(1.04)'; c.drawImage(hc, 0, 0); c.filter = 'none'; c.fillStyle = 'rgba(0,0,0,.035)'; for (let y = 0; y < hh; y += 5) c.fillRect(0, y, w, 1.5); c.restore();
    c.strokeStyle = 'rgba(120,115,105,.6)'; c.lineWidth = 1.2; c.stroke();
    const W2 = (w + 80) / R, H2 = (hh + 80) / R, q = rng(sd + 77), cuts = [], ic = [0, -H2 * .12], rad = Math.max(W2, H2) * .42;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .45 + (q() - .5) * .4, pts = [[0, 0]]; for (let k = 1; k <= 4; k++) { const rr = k * rad / 4, j = (q() - .5) * 18; pts.push([Math.cos(a) * rr - Math.sin(a) * j, Math.sin(a) * rr + Math.cos(a) * j]); } cuts.push({ a, pts }); }
    return m[key] = { cv, w: W2, h: H2, ic, cuts, lines: cuts.map(k => P.mk(k.pts.map(p => [ic[0] + p[0], ic[1] + p[1]]))) }; };
  NB.cutout = (c, t, o) => { if (!o.img) return; const th = thOf(o), CUT = cutOf(o.img, o.crop || [0, 0, 1, 1], o.h || 215, o.seed || 1), u = eob(o.k == null ? 1 : clamp(o.k)), sep = ease(clamp(o.shatter || 0));
    if (u <= 0) return; c.save(); c.translate(o.x || 0, o.y || 0); if (o.rot) c.rotate(o.rot); c.save(); c.scale(.8 + .2 * u, .8 + .2 * u); c.globalAlpha = clamp(u * 2);
    const shadow = () => { c.shadowColor = 'rgba(40,30,20,.35)'; c.shadowBlur = 6; c.shadowOffsetX = 3; c.shadowOffsetY = 4; };
    if (sep <= 0) { shadow(); c.drawImage(CUT.cv, -CUT.w / 2, -CUT.h / 2, CUT.w, CUT.h); }
    else CUT.cuts.forEach((k, i) => { const k2 = CUT.cuts[(i + 1) % 6], mid = (k.a + (k2.a < k.a ? k2.a + Math.PI * 2 : k2.a)) / 2, ic = CUT.ic; c.save(); c.translate(ic[0] + Math.cos(mid) * 16 * sep, ic[1] + Math.sin(mid) * 16 * sep); c.rotate((i % 2 ? 1 : -1) * .05 * sep);
      c.beginPath(); k.pts.forEach((p, j) => j ? c.lineTo(...p) : c.moveTo(...p)); c.lineTo(Math.cos(mid) * 900, Math.sin(mid) * 900); [...k2.pts].reverse().forEach(p => c.lineTo(...p)); c.closePath(); c.clip();
      shadow(); c.drawImage(CUT.cv, -CUT.w / 2 - ic[0], -CUT.h / 2 - ic[1], CUT.w, CUT.h); c.restore(); });
    c.restore(); if (o.cut > 0 && sep <= 0) NB.strokes(c, t, { strokes: CUT.lines, k: o.cut, pen: 'pencil', w: 1.6, theme: th });
    if (o.tape !== false && u > .6) { NB.tape(c, -CUT.w * .32, -CUT.h * .44, 90, 26, -.5, 871, .5); NB.tape(c, CUT.w * .34, CUT.h * .4, 90, 26, -.4, 872, .5); }
    c.restore(); return CUT; };
  NB.penCut = (side, o, t0, t1) => { const CUT = cutOf(o.img, o.crop || [0, 0, 1, 1], o.h || 215, o.seed || 1); return NB.penStrokes(side, CUT.lines, t0, t1, 'pencil', { x: o.x || 0, y: o.y || 0 }); };

  /* Seite wird schraffiert dunkel, Textzeilen bleiben ausgespart. o: { k 0..1, holes:[Block | [x0,y0,x1,y1]], area [x0,y0,x1,y1], gap 9, cross true, alpha .5, seed } */
  NB.shade = (c, t, o) => { const th = thOf(o), k = clamp(o.k == null ? 1 : o.k); if (k <= 0) return; const A = o.area || [0, 0, PW, PH], gap = o.gap || 9, sd = o.seed || 840;
    const G = memo(`sh${A}|${gap}|${sd}`, () => [P.hatch(...A, -.85, gap, sd, 2), P.hatch(...A, .6, gap * 1.45, sd + 1, 2)]);
    const holes = (o.holes || []).map(h => Array.isArray(h) ? h : [h.x0 - 12, h.y0 - 10, h.x1 + 14, h.y1 + 8]);
    const clip = x => { x.beginPath(); x.rect(A[0] + 6, A[1] + 6, A[2] - A[0] - 12, A[3] - A[1] - 12); for (const h of holes) x.rect(h[0], h[1], h[2] - h[0], h[3] - h[1]); x.clip('evenodd'); };
    const al = o.alpha == null ? .5 : o.alpha; NB.strokes(c, t, { strokes: G[0], k: lin(0, .8, k), pen: o.pen || 'ink', w: 1.5, clip, alpha: al, press: false, theme: th });
    if (o.cross !== false) NB.strokes(c, t, { strokes: G[1], k: lin(.35, 1, k), pen: o.pen || 'ink', w: 1.3, clip, alpha: al * .7, press: false, theme: th }); };

  // ---------- Besondere Momente (fertige Einstellungen, lokale Zeit; Daten als Parameter) ----------
  const shiftLine = (L, d) => ({ ...L, s: L.s + d, e: L.e + d, words: L.words.map(w => ({ ...w, s: w.s + d, e: w.e + d })) });
  const asLine = (x, s, d) => typeof x === 'string' ? MX.line(x, s, d) : x;
  const facet = memo('facet', () => { const cx = 210, cy = 760, Q = [[cx, cy - 120], [cx + 70, cy - 40], [cx + 46, cy + 70], [cx, cy + 120], [cx - 46, cy + 70], [cx - 70, cy - 40]];
    return [P.poly([...Q, Q[0]], 31), ...[[0, 2], [0, 4], [1, 4], [2, 5], [1, 3], [3, 5]].map(([a, b], i) => P.line(Q[a][0], Q[a][1], Q[b][0], Q[b][1], 40 + i, { amp: .8 }))]; });
  const oldPage = th => (c, t) => { NB.strokes(c, t, { strokes: facet, pen: 'pencil', w: 1.6, alpha: .7, theme: th }); NB.strokes(c, t, { strokes: memo('sq9', () => [P.squig(420, 880, 210, 9, 14)]), pen: 'pencil', w: 1.3, alpha: .35, theme: th }); };
  const MO = NB.moments = {};
  NB.lastEnd = L => L.words.length ? L.words[L.words.length - 1].e : L.e;
  /* book_open (0–12 s): Buch zu, Titel mit Silberstift (.5–2.4), Gummiband ab (2.8–4.2), Deckel klappt auf (4.5–6.1), Zeile wird auf die rechte Seite
     geschrieben (o.line + o.lineAt, Standard 6.0), letztes Wort unterstrichen, umblättern (o.flipAt 10.6). o: { theme, title, line, lineAt, flipAt, sz } */
  MO.book_open = (c, t, o) => { const th = thOf(o), off = o.lineAt == null ? 6 : o.lineAt, L = shiftLine(asLine(o.line), off), fa = o.flipAt == null ? 10.6 : o.flipAt;
    const b = NB.block({ words: L.words, x: 70, y: 250, maxW: 610, sz: o.sz || 62, lh: 92, seed: 101, theme: th }), le = NB.lastEnd(L);
    const ul = NB.markStrokes(b, -1, 'under', 1, 72), R = { paper: { ph: 1, seed: 22, ghost: true, coffee: [560, 860, 92, 1.1], dog: 'tr', fox: 5 }, draw: (x, tt) => { NB.write(x, tt, { b }); NB.strokes(x, tt, { strokes: ul, t0: le + .15, t1: le + .5, w: 3, theme: th }); } };
    const Lp = { paper: { ph: 2, seed: 21, rules: false, fox: 6, tape: [[600, 120, 150, -.12]], dog: 'bl' }, draw: oldPage(th) };
    const cam = NB.cam(t, [[0, 382, 10, .84], [.4, 380, -150, 1.12, 2], [2.75, 470, 0, .9, 1.5], [4.5, 120, 0, .9, 1.6], [off - .2, ...NB.camBox('R', 70, b.y0 - 20, 680, b.y1 + 30, { zmax: 1.3 }), 1.4], [fa - .3, 0, 0, 1, .9]]);
    NB.book(c, t, { theme: th, open: lin(4.5, 6.1, t), band: lin(2.8, 4.2, t), title: { text: o.title || th.name.toUpperCase(), s: .5, d: 1.9 }, L: Lp, R, cam,
      flip: { t0: fa, dur: .9, dir: 1, L: { paper: { ph: 1, seed: 41, mirror: true, ghost: true, fox: 3 } }, R: { paper: { ph: 2, seed: 42, ghost: true, coffee: [600, 160, 70, 1] } } },
      pen: [...NB.penWrite('R', b), NB.penStrokes('R', ul, le + .15, le + .5)], depth: .05 }); };
  /* ink_hand (0–6 s): Doppelseite, Zeile in Tinte mit Stift, danach Wort durchgestrichen (o.strike) und Wort unterstrichen (o.under). o: { theme, line, prev:[Texte links], strike, under, pen:'ink' } */
  MO.ink_hand = (c, t, o) => { const th = thOf(o), L = asLine(o.line), le = NB.lastEnd(L), st = o.pen || 'ink';
    const b = NB.block({ words: L.words, x: 64, y: NB.row(2) - 7, maxW: 620, sz: o.sz || 56, lh: RULE * 1.5, st, seed: 301, theme: th });
    const prev = (o.prev || []).slice(0, 4).map((s, i) => NB.block({ words: MX.line(s, 0, 1).words, x: 236, y: NB.row(2 + i * 3) - 7, maxW: 450, sz: 42, lh: RULE, seed: 330 + i, theme: th }));
    const ms = o.strike != null ? NB.markStrokes(b, o.strike, 'strike', 1, 71) : null, mu = o.under != null ? NB.markStrokes(b, o.under, 'under', 2, 72) : null;
    const ev = [...NB.penWrite('R', b, st)]; if (ms) ev.push(NB.penStrokes('R', ms, le + .2, le + .6)); if (mu) ev.push(NB.penStrokes('R', mu, le + .8, le + 1.3));
    NB.book(c, t, { theme: th, L: { paper: { ph: 1, seed: 31, mirror: true, ghost: true, fox: 3, erase: [470, 880, 220, 60] }, draw: (x, tt) => prev.forEach(p => NB.write(x, tt, { b: p, all: true, alpha: .92 })) },
      R: { paper: { ph: 1, seed: 22, ghost: true, coffee: [600, 880, 80, 1.1], dog: 'tr' }, draw: (x, tt) => { NB.write(x, tt, { b }); if (ms) NB.strokes(x, tt, { strokes: ms, t0: le + .2, t1: le + .6, w: 3.4, theme: th }); if (mu) NB.strokes(x, tt, { strokes: mu, t0: le + .8, t1: le + 1.3, w: 3, theme: th }); } },
      cam: NB.camBox('R', 40, b.y0 - 60, 700, Math.max(b.y1 + 60, b.y0 + 260), { zmax: 1.4 }), pen: ev, depth: .3 }); };
  /* mirror_crack (0–12 s): Hook-Doppelseite. Links die Zeile (bei 6 s dicker nachgezogen), rechts der Spiegel: Rahmen, Schraffur, Glitzerherzen, Riss 1–3, ganz gesprungen (10.6).
     o: { theme, line, line2 (zweite Fassung, Standard = line + 6 s) } */
  MO.mirror_crack = (c, t, o) => { const th = thOf(o), L = asLine(o.line), L2 = o.line2 ? asLine(o.line2) : shiftLine(L, 6);
    const b = NB.block({ words: L.words, x: 64, y: NB.row(3) - 7, maxW: 622, sz: o.sz || 50, lh: RULE, seed: 300, theme: th }), b2 = NB.block({ words: L2.words, x: 64, y: NB.row(3) - 7, maxW: 622, sz: o.sz || 50, lh: RULE, seed: 300, thick: 1.6, theme: th });
    const mo = { frame: lin(.2, 1.6, t), hatch: lin(1.6, 3, t) + lin(6.5, 8, t) + lin(9.4, 10.4, t), stage: lin(4.2, 4.6, t) + lin(7.2, 7.6, t) + lin(8.4, 8.8, t) + lin(10.6, 11.6, t), hearts: lin(4.8, 9.6, t), nHearts: 12, theme: th };
    const cam = NB.cam(t, [[0, 0, -20, 1.02], [3.8, 372, -100, 1.22, 1], [6.1, -370, -140, 1.25, 1], [10.2, 150, -40, 1.12, .8], [11.7, 0, 0, 1.02, .4]]);
    NB.book(c, t, { theme: th, cam, L: { paper: { ph: 1, seed: 31, mirror: true, ghost: true, fox: 3, tape: [[110, 40, 120, .08]] }, draw: (x, tt) => { NB.write(x, tt, { b }); NB.write(x, tt, { b: b2, dx: -1.2, dy: 1.6, alpha: .92 }); } },
      R: { paper: { ph: 2, seed: 32, ghost: true, fox: 4, coffee: [640, 120, 74, .9], dog: 'br' }, draw: (x, tt) => NB.mirror(x, tt, mo) },
      pen: [...NB.penWrite('L', b), ...NB.penWrite('L', b2), NB.penMirror('R', mo, 'frame', .2, 1.6), NB.penMirror('R', mo, 'crack1', 4.2, 4.6), NB.penMirror('R', mo, 'crack2', 7.2, 7.6), NB.penMirror('R', mo, 'crack3', 8.4, 8.8), NB.penMirror('R', mo, 'shatter', 10.6, 11.4)], depth: .4 }); };
  /* doodle_page (0–12 s): links Familie, Zeile, Herzenmeer, Waage (kippt 5.6, Schale reißt 6.3); rechts Podest (wackelt), Träne + Sprechblase, Pflaster,
     eingeklebter Ausdruck von o.img, der zerschnitten wird (10.2) und auseinandergeht (10.9). o: { theme, line, img, crop } */
  MO.doodle_page = (c, t, o) => { const th = thOf(o), L = asLine(o.line), b = NB.block({ words: L.words, x: 62, y: NB.row(3) - 7, maxW: 626, sz: o.sz || 44, lh: RULE, seed: 700, theme: th });
    const fam = { kind: 'family', x: 400, y: 186, k: lin(.1, 1.6, t), theme: th, seed: 601 }, hy = b.y1 + 110, hrt = { kind: 'hearts', x: 370, y: hy, k: lin(4.2, 5.4, t), theme: th, seed: 640 };
    const sc = { kind: 'scale', x: 520, y: Math.min(hy + 150, 830), k: lin(5.4, 6.1, t), tilt: eob(lin(6.3, 6.9, t)) * .6 + ease(lin(7.1, 7.4, t)) * .4, drop: lin(7.1, 7.5, t), theme: th, seed: 670 };
    const fm = { kind: 'face', x: 170, y: Math.min(hy + 170, 850), k: lin(6.1, 6.6, t), theme: th, seed: 660 };
    const pod = { kind: 'podium', x: 200, y: 330, k: lin(6.6, 7.6, t), wobble: lin(7.8, 8.4, t), theme: th, seed: 880 }, tr = { kind: 'tear', x: 470, y: 270, k: lin(8, 8.7, t), theme: th, seed: 891 };
    const pl = { kind: 'plaster', x: 560, y: 470, k: lin(8.7, 9.1, t), theme: th }, cut = { img: o.img, crop: o.crop, x: 330, y: 720, h: 300, k: lin(9.2, 9.6, t), cut: lin(10.1, 10.7, t), shatter: lin(10.9, 11.6, t), theme: th, seed: 5 };
    const cam = NB.cam(t, [[0, -380, -260, 1.3], [1.8, -370, -170, 1.2, 1], [4.1, -370, 60, 1.12, 1], [6.3, 360, -100, 1.18, 1], [9.1, 360, 150, 1.25, 1]]);
    NB.book(c, t, { theme: th, cam, L: { paper: { ph: 1, seed: 51, mirror: true, ghost: true, fox: 4, dog: 'bl' }, draw: (x, tt) => { NB.doodle(x, tt, fam); NB.write(x, tt, { b }); NB.doodle(x, tt, hrt); NB.doodle(x, tt, sc); NB.doodle(x, tt, fm); } },
      R: { paper: { ph: 2, seed: 52, ghost: true, fox: 5, coffee: [600, 905, 70, 1.3], tear: 'tr' }, draw: (x, tt) => { NB.doodle(x, tt, pod); NB.doodle(x, tt, tr); NB.doodle(x, tt, pl); NB.cutout(x, tt, cut); } },
      pen: [NB.penDoodle('L', fam, .1, 1.6), ...NB.penWrite('L', b), NB.penDoodle('L', sc, 5.4, 6.1), NB.penDoodle('L', fm, 6.1, 6.6), NB.penDoodle('R', pod, 6.6, 7.6), NB.penDoodle('R', tr, 8, 8.7), o.img ? NB.penCut('R', cut, 10.1, 10.7) : null], depth: .45 }); };
  /* glitter_voice (0–6 s): eigene Zeile in Tinte, dann eine fremde Stimme in Glitzergel (größer, o.voiceAt), Gelherzen am Rand. o: { theme, line, voice, voiceAt } */
  MO.glitter_voice = (c, t, o) => { const th = thOf(o), L = asLine(o.line), va = o.voiceAt == null ? Math.max(NB.lastEnd(L) + .3, 4.2) : o.voiceAt, V = asLine(o.voice || '…', va, 1.4);
    const b = NB.block({ words: L.words, x: 62, y: NB.row(2) - 7, maxW: 626, sz: o.sz || 46, lh: RULE, seed: 712, theme: th });
    const bv = NB.block({ words: V.words.map(w => ({ ...w, st: 'gel' })), x: 70, y: b.y1 + RULE * 1.6, maxW: 600, sz: o.voiceSz || 58, lh: RULE * 1.3, seed: 713, theme: th });
    const hs = { kind: 'hearts', x: 370, y: Math.min(bv.y1 + 120, 880), n: 26, wd: 560, ht: 120, empty: false, k: lin(va + .6, va + 2, t), theme: th, seed: 650 };
    NB.book(c, t, { theme: th, cam: NB.cam(t, [[0, ...NB.camBox('R', 40, b.y0 - 40, 700, b.y1 + 120, { zmax: 1.4 })], [va - .3, ...NB.camBox('R', 40, b.y0 - 20, 700, Math.max(bv.y1, hs.y + 60) + 20, { zmax: 1.4 }), 1]]),
      L: { paper: { ph: 1, seed: 61, mirror: true, ghost: true, fox: 4 }, draw: (x, tt) => NB.doodle(x, tt, { kind: 'stick', x: 560, y: 620, h: 130, k: 1, theme: th, seed: 77 }) },
      R: { paper: { ph: 2, seed: 62, ghost: true, fox: 5, dog: 'tr' }, draw: (x, tt) => { NB.write(x, tt, { b }); NB.write(x, tt, { b: bv }); NB.doodle(x, tt, hs); } },
      pen: [...NB.penWrite('R', b), ...NB.penWrite('R', bv, 'gel')], depth: .5 }); };
  /* page_shade (0–6 s): drei Pfeile mit Wörtern (o.labels) auf eine Figur, Zeilen (o.lines), dann wird die Seite schraffiert dunkel, die Zeilen bleiben ausgespart,
     die Lampe dimmt (o.dim); Pfeile nach außen. o: { theme, lines:[Texte], labels:[3 Wörter], at [Start, Ende] der Schraffur } */
  MO.page_shade = (c, t, o) => { const th = thOf(o), lines = (o.lines || []).slice(0, 4), at = o.at || [3.8, 5.2], d = 3.2 / Math.max(1, lines.length);
    let row = 5; const B = lines.map((s, i) => { const bb = NB.block({ words: MX.line(s, .3 + i * d, d * .9).words, x: 62, y: NB.row(row) - 7, maxW: 470, sz: o.sz || 42, lh: RULE, seed: 830 + i, theme: th }); row += bb.rows + 1; return bb; });
    const ar = { kind: 'arrowsIn', x: 380, y: 206, k: lin(0, .9, t), labels: o.labels || [], theme: th, seed: 810 }, ao = { kind: 'arrowsOut', x: 610, y: Math.min(NB.row(row) + 20, 880), s: .8, k: lin(at[1] - .2, at[1] + .6, t), theme: th, seed: 850 };
    NB.book(c, t, { theme: th, lamp: 1 - (o.dim == null ? .3 : o.dim) * sst(at[0], at[1], t), cam: NB.camBox('L', 20, 20, 720, Math.min(NB.row(row) + 40, 980), { zmax: 1.35, zmin: 1.16 }),
      L: { paper: { ph: 2, seed: 61, mirror: true, ghost: true, fox: 5, tape: [[640, 28, 110, -.15]], dog: 'tl' }, draw: (x, tt) => { NB.doodle(x, tt, ar); B.forEach(bb => NB.write(x, tt, { b: bb })); NB.shade(x, tt, { k: lin(at[0], at[1], tt), holes: B, theme: th }); NB.doodle(x, tt, ao); } },
      R: { paper: { ph: 1, seed: 62, ghost: true, fox: 4, coffee: [600, 970, 60, 1] } }, pen: [NB.penDoodle('L', ar, 0, .9), ...B.flatMap(bb => NB.penWrite('L', bb)), NB.penDoodle('L', ao, at[1] - .2, at[1] + .6)], depth: .6 }); };
  /* eraser (0–6 s): Bleistift, eine Zeile je zweite Linie (o.lines), die letzte wird mit dem Radiergummi halb weggewischt (o.eraseAt), bleibt lesbar. o: { theme, lines, eraseAt [t0,t1], frac } */
  MO.eraser = (c, t, o) => { const th = thOf(o), lines = (o.lines || []).slice(0, 4), d = 3.6 / Math.max(1, lines.length), ea = o.eraseAt || [4.4, 5.1];
    let row = 1; const B = lines.map((s, i) => { const bb = NB.block({ words: MX.line(s, .3 + i * d, d * .85).words, x: 96 + (i % 2) * 14, y: NB.row(row) - 8, maxW: 600, sz: o.sz || 50, st: 'pencil', seed: 900 + i, theme: th }); row += bb.rows + 1; return bb; });
    const last = B[B.length - 1], er = { k: lin(ea[0], ea[1], t), frac: o.frac == null ? .62 : o.frac, seed: 931 };
    NB.book(c, t, { theme: th, lamp: .9, cam: NB.camBox('R', 40, 40, 700, Math.min(NB.row(row) + 40, 980), { zmax: 1.35, zmin: 1.16 }),
      L: { paper: { ph: 2, seed: 71, mirror: true, ghost: true, fox: 7, erase: [120, 300, 420, 80] } },
      R: { paper: { ph: 2, seed: 72, ghost: true, fox: 3, dog: 'br' }, draw: (x, tt) => B.forEach(bb => NB.write(x, tt, { b: bb, erase: bb === last ? er : null })) },
      pen: [...B.flatMap(bb => NB.penWrite('R', bb)), last ? NB.penErase('R', last, ea[0], ea[1], er.frac) : null], depth: .75 }); };
})();
