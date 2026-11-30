/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* ascii-figure.js — Figur aus Bildern als ASCII-Zeichen darstellen (wiederverwendbares Template)
 *
 * Für Musikvideos/Clips mit Zeitleisten-Engine: alles ist eine reine Funktion der Zeit t, kein Zufall
 * zur Laufzeit (Zufall nur über Seeds), daher bildgenau exportierbar.
 *
 *   const fig = AsciiFigure.prepare(img, { cols: 110 });                 // ganzes Bild
 *   const seq = AsciiFigure.prepareGrid(img, 4, 2, { cols: 80 });        // Stop-Motion-Streifen 4×2
 *   AsciiFigure.draw(ctx, fig, { x: 960, y: 1040, h: 900, anchor: 'bottom', color: '#ff2a3c', t });
 *   AsciiFigure.draw(ctx, seq[AsciiFigure.frameAt(t, seq.length, 10)], { ..., mode: 'decode', p: 0.6 });
 *
 * Vorlage: Bild mit Alpha-Kanal (Hintergrund transparent). Helle Linien → Strich-/Dichtezeichen,
 * dunkle, deckende Flächen → leise Punkte (Silhouette). Kanten bekommen Richtungszeichen | / - \.
 *
 * Modi (opt.mode): 'solid' | 'type' (Zeilen werden getippt) | 'decode' (Zufallszeichen rasten ein)
 *   | 'assemble' (Zeichen fliegen ein, opt.from = 'scatter' | [x,y] | Array von Startpunkten)
 *   | 'dissolve' (Zeichen fallen ab) | 'scan' (Scanlinie von oben).  opt.p = Fortschritt 0..1.
 * Effekte: opt.glitch (0..1, Zeilenversatz + Farbversatz), opt.jitter (0..1, Zeichen flackern),
 *   opt.flip (spiegeln), opt.alpha, opt.charset (eigene Dichte-Rampe), opt.bodyAlpha (Silhouette).
 */
(function (root) {
  'use strict';
  const RAMP = ' .,:;-=+*%#@';
  const NOISE = '01<>/\\|_-+=*#%@$&?!{}[]()';
  const h2 = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const sst = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

  function readPixels(src, sx, sy, sw, sh, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(src, sx, sy, sw, sh, 0, 0, w, h); return x.getImageData(0, 0, w, h).data;
  }
  // Alpha-Begrenzungsrahmen (für sauberes Ausrichten von Stop-Motion-Bildern)
  function alphaBox(src, sx, sy, sw, sh) {
    const s = Math.min(1, 300 / Math.max(sw, sh)), w = Math.max(1, Math.round(sw * s)), h = Math.max(1, Math.round(sh * s));
    const d = readPixels(src, sx, sy, sw, sh, w, h); let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return [sx, sy, sw, sh];
    const pad = 2; return [sx + Math.max(0, (x0 - pad) / s), sy + Math.max(0, (y0 - pad) / s), Math.min(sw, (x1 - x0 + 2 * pad) / s), Math.min(sh, (y1 - y0 + 2 * pad) / s)];
  }

  /** Bild → Zeichenraster. opt: cols, aspect (Zellbreite/Zellhöhe, Standard 0.6), rect [sx,sy,sw,sh], trim (Alpha-Rand abschneiden),
   *  lineT (Helligkeit ab der ein Pixel als Linie gilt), invert (dunkle Linien auf hellem Grund), gamma (<1 hellt dunkle Vorlagen auf), charset */
  function prepare(src, opt = {}) {
    let [sx, sy, sw, sh] = opt.rect || [0, 0, src.width, src.height];
    if (opt.trim !== false) [sx, sy, sw, sh] = alphaBox(src, sx, sy, sw, sh);
    const aspect = opt.aspect || 0.6, cols = opt.cols || 100;
    const rows = Math.max(1, Math.round(cols * (sh / sw) * aspect));
    const SS = 4, W = cols * SS, H = rows * SS;
    const d = readPixels(src, sx, sy, sw, sh, W, H);
    const lum = new Float32Array(W * H), al = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) { const a = d[i * 4 + 3] / 255; al[i] = a; let l = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255; if (opt.invert) l = 1 - l; if (opt.gamma) l = Math.pow(l, opt.gamma); lum[i] = l; }
    const lineT = opt.lineT == null ? .42 : opt.lineT;
    const ch = new Uint16Array(cols * rows), kind = new Uint8Array(cols * rows), val = new Float32Array(cols * rows);
    const ramp = opt.charset || RAMP;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      let A = 0, L = 0, bright = 0, gxx = 0, gyy = 0, gxy = 0, n = 0;
      for (let y = 0; y < SS; y++) for (let x = 0; x < SS; x++) {
        const X = c * SS + x, Y = r * SS + y, i = Y * W + X, a = al[i]; A += a;
        const l = lum[i] * a; L += l; if (l > lineT) bright++;
        if (X > 0 && Y > 0 && X < W - 1 && Y < H - 1) {
          const gx = lum[i + 1] * al[i + 1] - lum[i - 1] * al[i - 1], gy = lum[i + W] * al[i + W] - lum[i - W] * al[i - W];
          gxx += gx * gx; gyy += gy * gy; gxy += gx * gy;
        }
        n++;
      }
      A /= n; L /= n; const f = bright / n, k = r * cols + c;
      if (A < .28) { kind[k] = 0; continue; }
      // Strukturtensor → Richtung der Linie (senkrecht zum Gradienten)
      const tr = gxx + gyy, det = gxx * gyy - gxy * gxy, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
      const l1 = tr / 2 + disc, l2 = tr / 2 - disc, coh = tr > 1e-4 ? (l1 - l2) / (l1 + l2 + 1e-6) : 0;
      const ang = .5 * Math.atan2(2 * gxy, gxx - gyy); // Gradientenrichtung
      let glyph;
      if (f > .62) { glyph = L > .78 ? '@' : '#'; kind[k] = 3; val[k] = Math.min(1, .65 + L * .5); }
      else if (f > .12) {
        if (coh > .35) { // Linienrichtung = Gradient + 90°
          let e = ang + Math.PI / 2; e = ((e % Math.PI) + Math.PI) % Math.PI; const deg = e * 180 / Math.PI;
          glyph = deg < 22.5 || deg >= 157.5 ? '-' : deg < 67.5 ? '\\' : deg < 112.5 ? '|' : '/';
          if (glyph === '-' && r > 0 && f < .3) glyph = '_';
        } else glyph = f > .4 ? '*' : f > .25 ? '+' : '=';
        kind[k] = 2; val[k] = .45 + f * .8;
      } else if (L > .16) { glyph = ramp[Math.min(ramp.length - 1, 2 + Math.floor(L * (ramp.length - 3)))]; kind[k] = 2; val[k] = .3 + L; }
      else { glyph = A > .8 ? ':' : '.'; kind[k] = 1; val[k] = .15 + .2 * A; }
      ch[k] = glyph.charCodeAt(0);
    }
    return { cols, rows, aspect, ch, kind, val, src: [sx, sy, sw, sh] };
  }

  /** Stop-Motion-Streifen im Raster (cols × rows Zellen) vorbereiten; alle Bilder bekommen dieselbe Zeichenhöhe-Skala. */
  function prepareGrid(src, gc, gr, opt = {}) {
    const fw = src.width / gc, fh = src.height / gr, out = [];
    const boxes = []; for (let j = 0; j < gr; j++) for (let i = 0; i < gc; i++) boxes.push(alphaBox(src, i * fw, j * fh, fw, fh));
    const maxH = Math.max(...boxes.map(b => b[3]));
    for (const b of boxes) {
      // gleiche Skala: Spalten proportional zur Breite, Höhe auf maxH bezogen; unten bündig
      const cols = Math.max(4, Math.round((opt.cols || 80) * b[2] / Math.max(...boxes.map(x => x[2]))));
      const f = prepare(src, Object.assign({}, opt, { rect: b, trim: false, cols }));
      f.hScale = b[3] / maxH; out.push(f);
    }
    if (opt.limit) out.length = Math.min(out.length, opt.limit);
    return out;
  }
  const frameAt = (t, n, fps = 10, pingpong = false) => { const k = Math.floor(t * fps); if (!pingpong) return ((k % n) + n) % n; const m = 2 * n - 2; const q = ((k % m) + m) % m; return q < n ? q : m - q; };

  /** Zeichnen. opt: x,y (Ankerpunkt), h (Höhe in px), anchor 'bottom'|'center'|'top', color, hi (Highlight-Farbe), body (Silhouetten-Farbe),
   *  mode, p, t, seed, glitch, jitter, flip, alpha, bodyAlpha, font, weight, cell (feste Zellhöhe statt h), glyphs (Callback pro Zeichen) */
  function draw(ctx, fig, opt = {}) {
    const H = (opt.cell ? opt.cell * fig.rows : (opt.h || 600)) * (fig.hScale || 1);
    const chH = H / fig.rows, chW = chH * fig.aspect, W = chW * fig.cols;
    let x0 = (opt.x || 0) - W / 2, y0 = opt.y || 0;
    if (opt.anchor === 'center') y0 -= H / 2; else if (opt.anchor !== 'top') y0 -= H;
    const mode = opt.mode || 'solid', p = opt.p == null ? 1 : opt.p, t = opt.t || 0, seed = opt.seed || 0;
    const col = opt.color || '#36f57a', hi = opt.hi || col, body = opt.body || col;
    const bodyA = opt.bodyAlpha == null ? .38 : opt.bodyAlpha, A = opt.alpha == null ? 1 : opt.alpha;
    const glitch = opt.glitch || 0, jitter = opt.jitter || 0, step = Math.floor(t * 24);
    ctx.save(); ctx.font = `${opt.weight || 700} ${chH * 1.02}px ${opt.font || 'Menlo, "SF Mono", monospace'}`; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    const passes = glitch > .02 ? [[-1, '#00e5ff', .55 * glitch], [1, '#ff2a3c', .55 * glitch], [0, null, 1]] : [[0, null, 1]];
    const total = fig.cols * fig.rows, from = opt.from;
    for (const [dx, tint, pa] of passes) {
      let lastStyle = '';
      for (let r = 0; r < fig.rows; r++) {
        // Zeilenversatz (Glitch-Bänder)
        let rowOff = 0; if (glitch > 0) { const band = Math.floor(r / 3); const hv = h2(band + seed * 31, step >> 1); if (hv < glitch * .45) rowOff = (h2(band, step) - .5) * glitch * W * .35; }
        for (let c = 0; c < fig.cols; c++) {
          const k = r * fig.cols + c, kd = fig.kind[k]; if (!kd) continue;
          let g = String.fromCharCode(fig.ch[k]), a = kd === 1 ? bodyA : Math.min(1, fig.val[k] + .15);
          const cc = opt.flip ? fig.cols - 1 - c : c;
          let px = x0 + cc * chW + rowOff + dx * chW * .35 * glitch * 2, py = y0 + r * chH;
          const hv = h2(k + seed * 7919, 17);
          if (mode === 'type') { const order = (r * fig.cols + c) / total; if (order > p) continue; if (order > p - .015) g = '█'; }
          else if (mode === 'scan') { const rr = r / fig.rows; if (rr > p) continue; if (rr > p - .03) { a = 1; g = NOISE[Math.floor(h2(k, step) * NOISE.length)]; } }
          else if (mode === 'decode') { const th = hv * .85; if (p < th) { if (p < th - .35) continue; g = NOISE[Math.floor(h2(k, step) * NOISE.length)]; a *= .7; } }
          else if (mode === 'assemble' || mode === 'dissolve') {
            const delay = (opt.order === 'rows' ? r / fig.rows : hv) * .55; let q = clamp((p - delay) / .45); if (mode === 'dissolve') q = 1 - clamp((p - delay) / .45);
            if (q <= 0 && mode === 'assemble') continue;
            let fx, fy;
            if (Array.isArray(from) && Array.isArray(from[0])) { const s = from[k % from.length]; fx = s[0]; fy = s[1]; }
            else if (Array.isArray(from)) { fx = from[0] + (h2(k, 3) - .5) * 60; fy = from[1] + (h2(k, 5) - .5) * 60; }
            else { fx = (h2(k, 11) - .2) * ctx.canvas.width * 1.4 - ctx.canvas.width * .2; fy = mode === 'dissolve' ? py + 400 + h2(k, 13) * 900 : (h2(k, 13) - .5) * ctx.canvas.height * 1.6; }
            const e = ease(q); px = fx + (px - fx) * e; py = fy + (py - fy) * e;
            if (q < .98) { g = q < .5 ? NOISE[Math.floor(h2(k, step) * NOISE.length)] : g; }
            if (mode === 'dissolve') a *= .3 + .7 * q;
          }
          if (jitter > 0 && h2(k, step) < jitter * .12) g = NOISE[Math.floor(h2(k + 1, step) * NOISE.length)];
          if (opt.glyphs) { const o = opt.glyphs(g, px, py, k, kd); if (o === false) continue; }
          const style = tint || (kd === 3 ? hi : kd === 1 ? body : col);
          if (style !== lastStyle) { ctx.fillStyle = style; lastStyle = style; }
          ctx.globalAlpha = a * A * pa; ctx.fillText(g, px, py);
        }
      }
    }
    ctx.restore();
    return { x: x0, y: y0, w: W, h: H, chW, chH };
  }

  /** Positionen aller sichtbaren Zellen (für Übergänge: Code-Zeichen → Figur). */
  function targets(fig, opt) {
    const out = []; draw({ save() {}, restore() {}, fillText() {}, set font(v) {}, set textBaseline(v) {}, set textAlign(v) {}, set fillStyle(v) {}, set globalAlpha(v) {}, canvas: { width: 1920, height: 1080 } },
      fig, Object.assign({}, opt, { mode: 'solid', glitch: 0, glyphs: (g, x, y) => { out.push([x, y, g]); return false; } })); return out;
  }

  root.AsciiFigure = { prepare, prepareGrid, draw, frameAt, targets, RAMP };
})(typeof window !== 'undefined' ? window : globalThis);
