/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* code-lyrics.js — Songtext als echter Code in einem Editor tippen (wiederverwendbares Template)
 *
 * Ein Editor im Stil eines modernen Code-Editors, komplett auf Canvas gezeichnet (gestochen scharf bei jedem Zoom,
 * jede Zeichenposition bekannt → Übergänge auf Zeichenebene möglich). Alles ist eine reine Funktion der Zeit t.
 *
 *   const ed = CodeLyrics.create({ file: 'song.ts', lines: [...], camera: {...} });
 *   ed.render(ctx, t);             // zeichnet Fenster + Code mit Kamera in ctx (1920×1080)
 *   ed.glyphs(t)                   // sichtbare Zeichen [x, y, char, color] in Bildschirmkoordinaten (für Übergänge)
 *
 * Zeilen (lines):
 *   { code: '  const x = 1;', at: 3.2 }                      Code ohne Lyrics, wird ab t=3.2 schnell getippt
 *   { code: '...', instant: 0 }                              steht ab t=0 sofort da (Vorgeschichte der Datei)
 *   { code: '  {ich}.{seh}({Knoten});', words: [{w,s,e}…] }  {Wort} = gesungenes Wort, wird synchron zu s..e getippt
 *     Eine Lyrics-Zeile darf mehrere Code-Zeilen umfassen ("\n" im code); Wörter werden der Reihe nach verteilt.
 *     Zeilen ohne {…} zwischen Lyrics-Zeilen werden automatisch in die Lücken davor gelegt.
 *   Optionen je Zeile: ghost (Inline-Vorschlag der ganzen Zeile ab Zeilenbeginn, wie ein KI-Assistent),
 *     suggest: { word: 'Metrik', items: [['Metrik','engagement: number'], …] }  (Autovervollständigung beim Wort),
 *     squiggle: { word: 'Fehler', msg: 'Fehler: …' }  (rote Wellenlinie + Hinweis),
 *     del: [t0, t1]  (Zeile wird markiert, durchgestrichen und ab t1 gelöscht),
 *     fold: [t0, n]  (die nächsten n Zeilen werden ab t0 eingeklappt)
 *
 * Kamera (camera): { keys: [[t, zoom, fx, fy, rot]], margin, stiffness, follow }  fx/fy = Weltpunkt (0..1 des Fensters) oder null =
 *   Schreib-Schwenk: gleichmäßig von links nach rechts über jede Zeile, weich zurück zur nächsten (follow: 'caret' = direktes Cursor-Folgen).
 * Übergänge (fx): [{ type: 'tear'|'zoomThrough'|'drag'|'shake'|'scrollRush', t0, t1, … }] wirken in render().
 * Fensterknöpfe (buttons): Standard eckig wie SZ OS (seez-kit/szapps.js, szos.js; Farbe theme.btn, sonst theme.uiDim), 'mac' = alte bunte Ampel, 'none'.
 */
(function (root) {
  'use strict';
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const sst = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const h2 = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const norm = w => w.toLowerCase().replace(/[’']/g, "'").replace(/[^a-zäöüß']/g, '');

  const THEME = {
    bg: '#0b120e', side: '#08100b', bar: '#070c09', line: '#14251b', border: '#15241b', gutter: '#3a5446', gutterOn: '#c9e4d4',
    text: '#d6e2da', k: '#c792ea', f: '#82aaff', s: '#b5e48c', n: '#f78c6c', ty: '#ffcb6b', pr: '#7fdbca', v: '#d6e2da', c: '#5a7565', p: '#7d9a8a', o: '#89ddff',
    accent: '#36f57a', caret: '#36f57a', sel: 'rgba(54,245,122,.20)', sung: 'rgba(54,245,122,.30)', ghost: '#4d6a5a', err: '#ff4d5e',
    brackets: ['#ffd166', '#d78cff', '#5fb4ff'], status: '#36f57a', statusText: '#03130a', ui: '#9fb7a8', uiDim: '#5f7a6a', title: '#8fa79a',
  };
  const KW = new Set(['const', 'let', 'var', 'if', 'else', 'while', 'for', 'return', 'await', 'async', 'throw', 'new', 'null', 'true', 'false', 'import', 'from', 'export', 'function', 'try', 'catch', 'type', 'interface', 'satisfies', 'as', 'of', 'in', 'delete', 'yield', 'default', 'void', 'this', 'readonly', 'enum', 'class', 'extends', 'implements', 'private', 'public', 'static', 'switch', 'case', 'break']);

  // ---------- Syntax: Zeichenklassen je Zeichen der fertigen Zeile ----------
  function tokenize(s) {
    const k = new Array(s.length).fill('p'); let i = 0, prevSig = '';
    const ID = /[A-Za-zÄÖÜäöüß_$][A-Za-z0-9ÄÖÜäöüß_$’']*/y, NUM = /\d+(\.\d+)?/y;
    while (i < s.length) {
      const ch = s[i];
      if (ch === '/' && s[i + 1] === '/') { for (let j = i; j < s.length; j++) k[j] = 'c'; break; }
      if (ch === '"' || ch === "'" || ch === '`') { let j = i + 1; while (j < s.length && s[j] !== ch) { if (s[j] === '\\') j++; j++; } for (let q = i; q <= Math.min(j, s.length - 1); q++) k[q] = 's'; i = j + 1; prevSig = 's'; continue; }
      if (/\s/.test(ch)) { i++; continue; }
      NUM.lastIndex = i; let m = NUM.exec(s); if (m && m.index === i && !/[A-Za-z_]/.test(s[i - 1] || '')) { for (let q = 0; q < m[0].length; q++) k[i + q] = 'n'; i += m[0].length; prevSig = 'n'; continue; }
      ID.lastIndex = i; m = ID.exec(s);
      if (m && m.index === i) {
        const w = m[0]; let j = i + w.length; while (s[j] === ' ') j++;
        let c = KW.has(w) ? 'k' : s[j] === '(' || (s[j] === '<' && /^[a-z]/.test(w)) ? 'f' : prevSig === '.' ? 'pr' : /^[A-ZÄÖÜ]/.test(w) && (prevSig === ':' || prevSig === '<' || prevSig === 'new' || prevSig === 'type' || prevSig === '|') ? 'ty' : /^[A-ZÄÖÜ]/.test(w) ? 'ty' : 'v';
        if (prevSig === '.' && s[j] === '(') c = 'f';
        if (s[j] === ':' && s[j + 1] !== ':' && prevSig !== '?' ) c = c === 'v' ? 'pr' : c;
        for (let q = 0; q < w.length; q++) k[i + q] = c; i += w.length; prevSig = KW.has(w) ? w : 'id'; continue;
      }
      k[i] = '()[]{}'.includes(ch) ? 'b' : '=<>!&|?:+-*%'.includes(ch) ? 'o' : 'p'; prevSig = ch; i++;
    }
    return k;
  }

  function applyFx(ctx, f, t) {
    const u = clamp((t - f.t0) / (f.t1 - f.t0)), cv = ctx.canvas;
    if (f.type === 'flash') { ctx.save(); ctx.globalAlpha = (f.amount || 1) * Math.pow(1 - u, 2); ctx.fillStyle = f.color || '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.restore(); return; }
    if (f.type === 'rgb') { const amt = (f.amount || 1) * Math.sin(u * Math.PI) * 14; const tmp = getTmp(cv); const tc = tmp.getContext('2d'); tc.clearRect(0, 0, cv.width, cv.height); tc.drawImage(cv, 0, 0);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .45; ctx.drawImage(tmp, amt, 0); ctx.drawImage(tmp, -amt, 0); ctx.restore(); return; }
    if (f.type === 'scrollRush') { const amt = (f.amount || 1) * Math.sin(u * Math.PI); const tmp = getTmp(cv); const tc = tmp.getContext('2d'); tc.clearRect(0, 0, cv.width, cv.height); tc.drawImage(cv, 0, 0);
      ctx.save(); for (let k = 1; k <= 6; k++) { ctx.globalAlpha = .16 * amt; ctx.drawImage(tmp, 0, -k * 26 * amt * (f.dir || 1)); } ctx.restore(); return; }
    if (f.type === 'tear') { // horizontale Risse mit Farbversatz
      const amt = (f.amount || 1) * Math.sin(u * Math.PI), step = Math.floor(t * 30); const tmp = getTmp(cv); tmp.getContext('2d').clearRect(0, 0, cv.width, cv.height); tmp.getContext('2d').drawImage(cv, 0, 0);
      for (let b = 0; b < 18; b++) { if (h2(b, step) > .55 * amt + .1) continue; const y = Math.floor(h2(b, step + 7) * cv.height), hh = 8 + h2(b, step + 3) * 90 * amt, dx = (h2(b, step + 9) - .5) * 260 * amt;
        ctx.drawImage(tmp, 0, y, cv.width, hh, dx, y, cv.width, hh); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .35 * amt; ctx.drawImage(tmp, 0, y, cv.width, hh, dx + 12, y, cv.width, hh); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    }
  }
  let tmpC = null; function getTmp(cv) { if (!tmpC || tmpC.width !== cv.width) { tmpC = document.createElement('canvas'); tmpC.width = cv.width; tmpC.height = cv.height; } return tmpC; }

  // ---------- Dokument aufbauen: Zeitplan für jedes Zeichen ----------
  function build(cfg) {
    const CPS = cfg.cps || 46, out = [];
    // Lyrics-Einträge mit \n in Unterzeilen zerlegen, Wörter verteilen
    for (const L of cfg.lines) {
      const parts = L.code.split('\n');
      if (parts.length === 1) { out.push(Object.assign({}, L)); continue; }
      let wi = 0;
      parts.forEach((pc, pi) => { const n = (pc.match(/\{[^{}]+\}/g) || []).length; const o = Object.assign({}, L, { code: pc, words: L.words ? L.words.slice(wi, wi + n) : undefined }); wi += n; out.push(o); });
    }
    const docs = [];
    for (const L of out) {
      const chars = [], marks = []; let plain = '', re = /\{([^{}]+)\}/g, last = 0, m, wIdx = 0;
      while ((m = re.exec(L.code))) { plain += L.code.slice(last, m.index); const st = plain.length; plain += m[1]; marks.push([st, plain.length, wIdx++]); last = re.lastIndex; }
      plain += L.code.slice(last);
      const kinds = tokenize(plain);
      for (let i = 0; i < plain.length; i++) chars.push({ c: plain[i], k: kinds[i], w: -1, t: Infinity });
      for (const [a, b, wi] of marks) for (let i = a; i < b; i++) chars[i].w = wi;
      if (L.words && marks.length !== L.words.length) console.warn('CodeLyrics: Wortzahl passt nicht', L.code, marks.length, L.words.length);
      if (L.words) marks.forEach(([a, b, wi]) => { const w = L.words[wi]; if (w && norm(w.w) !== norm(plain.slice(a, b))) console.warn('CodeLyrics: Wort weicht ab', w.w, '≠', plain.slice(a, b)); });
      const indent = (plain.match(/^\s*/) || [''])[0].length;
      docs.push({ plain, chars, marks, words: L.words || null, indent, opt: L, t0: Infinity });
    }
    // Zeitplan
    let prevEnd = -1;
    for (let li = 0; li < docs.length; li++) {
      const D = docs[li], ch = D.chars, o = D.opt;
      if (o.instant != null) { D.t0 = o.instant; ch.forEach(c => c.t = o.instant); prevEnd = Math.max(prevEnd, o.instant); continue; }
      if (D.words && D.words.length) {
        const W = D.words; const first = D.marks[0][0];
        // Wörter: getippt während sie gesungen werden
        D.marks.forEach(([a, b, wi]) => { const w = W[wi], n = b - a, dur = clamp(Math.min(w.e - w.s, n * .11), n * .045, 2); for (let i = a; i < b; i++) ch[i].t = w.s + dur * (i - a) / n; });
        // Klebe-Code zwischen den Wörtern: so spät wie möglich, mit Tippgeschwindigkeit, nie vor dem vorigen Zeichen
        for (let mi = 0; mi <= D.marks.length; mi++) {
          const ga = mi === 0 ? D.indent : D.marks[mi - 1][1], gb = mi === D.marks.length ? ch.length : D.marks[mi][0], n = gb - ga; if (n <= 0) continue;
          let lo = mi === 0 ? Math.max(prevEnd + .04, W[0].s - Math.max(.18, n / CPS) - .05) : ch[ga - 1].t + .02;
          let hi = mi === D.marks.length ? lo + n / CPS : W[D.marks[mi][2]].s - .015;
          if (mi === D.marks.length) { const nx = docs.slice(li + 1).find(d => d.words && d.words.length); const lim = nx ? nx.words[0].s - .3 : Infinity; hi = Math.min(hi, lim); }
          if (hi - lo < n * .004) hi = lo + n * .004;
          const start = Math.max(lo, hi - n / CPS); for (let i = ga; i < gb; i++) ch[i].t = start + (hi - start) * (i - ga + 1) / n;
        }
        for (let i = 0; i < D.indent; i++) ch[i].t = -Infinity; // Einrückung kommt mit Enter
        D.t0 = Math.min(ch[Math.min(D.indent, ch.length - 1)] ? ch[Math.min(D.indent, ch.length - 1)].t : W[0].s, W[0].s) - .06;
        for (let i = 0; i < D.indent; i++) ch[i].t = D.t0;
        prevEnd = Math.max(...ch.map(c => c.t));
      } else {
        // reine Code-Zeile: nach der vorigen Zeile, oder ab o.at
        const nx = docs.slice(li + 1).find(d => d.words && d.words.length);
        let start = o.at != null ? o.at : prevEnd + .06; const n = ch.length - D.indent; let speed = o.cps || CPS;
        if (o.at == null && nx) { const room = nx.words[0].s - .35 - start; if (room > 0 && n / speed > room) speed = n / Math.max(room, .05); }
        D.t0 = start; ch.forEach((c, i) => c.t = i < D.indent ? start : start + (i - D.indent + 1) / speed);
        prevEnd = start + n / speed;
      }
    }
    return docs;
  }

  function create(cfg) {
    const T = Object.assign({}, THEME, cfg.theme || {});
    const W = cfg.W || 1920, H = cfg.H || 1080, FS = cfg.fontSize || 23, LH = cfg.lineHeight || 38;
    const FONT = cfg.font || '"SF Mono", Menlo, Monaco, monospace', UI = cfg.ui || '-apple-system, "SF Pro Text", "Helvetica Neue", Arial, sans-serif';
    const docs = build(cfg);
    const meas = document.createElement('canvas').getContext('2d'); meas.font = `${FS}px ${FONT}`; const CW = meas.measureText('MMMMMMMMMM').width / 10;
    // Fenster-Layout (Weltkoordinaten)
    const PEEK = cfg.chrome === 'peek';
    const TB = PEEK ? 34 : 40, ACT = PEEK ? 0 : 56, SIDE = PEEK || cfg.sidebar === false ? 0 : 280, TABS = PEEK ? 0 : 42, CRUMB = PEEK ? 0 : 30, STAT = PEEK ? 0 : 30, MINI = PEEK || cfg.minimap === false ? 0 : 130, GUT = cfg.gutter || (PEEK ? 64 : 84);
    const EX = ACT + SIDE, EY = TB + TABS + CRUMB, EW = W - EX - MINI, EH = H - EY - STAT;
    const CX0 = EX + GUT + 14; // Codebeginn x
    const files = cfg.explorer || [{ name: cfg.file || 'main.ts', active: true }];
    const tabs = cfg.tabs || [{ name: cfg.file || 'main.ts', active: true }];

    // Zeilenhöhe über die Zeit (Einfügen wächst auf, Löschen klappt zu, Falten)
    function lineH(D, t, i) {
      const o = D.opt; if (t < D.t0) return 0; let h = LH * sst(D.t0, D.t0 + .12, t);
      if (o.del && t > o.del[1]) h *= 1 - sst(o.del[1], o.del[1] + .28, t);
      for (let j = Math.max(0, i - 12); j < i; j++) { const f = docs[j].opt.fold; if (f && i - j <= f[1] && t > f[0]) h *= 1 - sst(f[0], f[0] + .35, t); }
      return h;
    }
    function caretInfo(t) {
      let li = -1, col = 0;
      for (let i = 0; i < docs.length; i++) { const D = docs[i]; if (t < D.t0) break; if (D.opt.instant != null && !D.opt.caret) continue; li = i; let n = 0; for (const c of D.chars) if (c.t <= t) n++; col = n; }
      return { li, col };
    }
    // Zeilen-y-Positionen zur Zeit t (Dokumentkoordinate)
    function layout(t) { const ys = new Array(docs.length); let y = 0; for (let i = 0; i < docs.length; i++) { ys[i] = y; y += lineH(docs[i], t, i); } return { ys, total: y }; }
    function caretDoc(t) { const { li, col } = caretInfo(t); if (li < 0) return { x: 0, y: 0, li, col }; const { ys } = layout(t); return { x: col * CW, y: ys[li], li, col }; }
    // Scroll: Cursorzeile bei ~55 % der Editorhöhe, gleitend (deterministisch über vergangene Stichproben)
    function scrollAt(t) {
      let acc = 0, ws = 0; for (let k = 0; k < 10; k++) { const tk = t - k * .06, w = 1 - k / 10; const c = caretDoc(tk); acc += Math.max(0, c.y - EH * (cfg.scrollAnchor || .5)) * w; ws += w; } return acc / ws;
    }
    // Kamera: Keyframes (Zoom, Fokuspunkt) + Cursor-Folgen, geglättet
    const keys = (cfg.camera && cfg.camera.keys) || [[0, 1, .5, .5, 0]];
    function camKey(t) {
      let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
      const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)]; const u = b === a ? 0 : ease(clamp((t - a[0]) / (b[0] - a[0])));
      return { z: lerp(a[1], b[1], u), a, b, u, rot: lerp(a[4] || 0, b[4] || 0, u) };
    }
    function caretWorld(t, sc) { const c = caretDoc(t); return { x: CX0 + c.x, y: EY + 8 + c.y - sc + LH / 2 }; }
    // Kamera-Schwenk beim Schreiben: pro Zeile ein gleichmäßiger Lauf von links nach rechts (zeitlinear vom ersten bis zum
    // letzten Zeichen), vor der nächsten Zeile gleitet sie weich zurück; alles läuft durch eine kritisch gedämpfte Feder
    // (vorab berechnet, deterministisch). Auch kurze Zeilen bekommen einen Schwenk (camera.pan = Anteil der
    // Zeilenlänge, Standard 0,45); lange Zeilen laufen so weit, dass ihr Ende sichtbar bleibt. Weitere Optionen: camera.margin
    // (Bildrand 0..0,5, Standard 0,24), camera.stiffness (Federhärte, Standard 2,6), camera.lead (Vorausschau in s, Standard 0,7),
    // camera.viewW(t) (sichtbarer Anteil der Bildbreite, z. B. 0,5 bei geteiltem Bildschirm; render dann mit view.x = -(1 - viewW) * 960),
    // camera.follow = 'caret' (altes direktes Folgen).
    const camOpt = cfg.camera || {}, PAN_HZ = 60; let PAN = null;
    function buildPan() {
      const spans = [];
      docs.forEach((D, i) => {
        if (D.opt.instant != null && !D.opt.caret) return; const ch = D.chars, xs = CX0 + D.indent * CW;
        if (ch.length <= D.indent) { spans.push({ i, s: D.t0, e: D.t0, xs, xe: xs }); return; }
        let last = -Infinity; for (const c of ch) if (c.t > last) last = c.t;
        spans.push({ i, s: Math.max(D.t0, ch[D.indent].t - .05), e: last, xs, xe: CX0 + ch.length * CW });
      });
      if (!spans.length) return (PAN = { t0: 0, n: 1, x: [W / 2], y: [H / 2] });
      const t0 = spans[0].s - .4, t1 = spans[spans.length - 1].e + 4, n = Math.ceil((t1 - t0) * PAN_HZ) + 1, dt = 1 / PAN_HZ;
      const PX = new Float32Array(n), PY = new Float32Array(n), M = camOpt.margin == null ? .24 : camOpt.margin, wx = camOpt.stiffness || 2.6, wy = wx * 1.3, PANF = camOpt.pan == null ? .45 : camOpt.pan;
      const focus = (sp, u, vw) => { const a = sp.xs + vw * (.5 - M), b = Math.max(a + (sp.xe - sp.xs) * PANF, sp.xe - vw * (.5 - M)); return lerp(a, b, u); };
      const LEAD = camOpt.lead == null ? .7 : camOpt.lead; // Vorausschau (s): hebt die Nachlaufzeit der Feder auf, die Kamera ist zum Zeilenanfang schon da
      let si = 0, x = 0, y = 0, vx = 0, vy = 0;
      const tgt = t => { let j = 0; while (j < spans.length - 1 && spans[j + 1].s <= t) j++; return j; };
      for (let k = 0; k < n; k++) {
        const t = t0 + k * dt + LEAD; si = tgt(t);
        const S = spans[si], N = spans[si + 1], z = camKey(t).z, vf = camOpt.viewW ? clamp(camOpt.viewW(t), .1, 1) : 1, vw = W * vf / z;
        let tx = focus(S, S.e > S.s ? clamp((t - S.s) / (S.e - S.s)) : 1, vw);
        if (N && t > S.e) tx = lerp(tx, focus(N, 0, vw), sst(S.e, Math.max(S.e + .12, N.s - .02), t));
        const lay = layout(t), sc = Math.max(0, lay.ys[S.i] - EH * (cfg.scrollAnchor || .5)); let ty = EY + 8 + lay.ys[S.i] - sc + LH / 2;
        if (z >= 1) { const hw = vw / 2, hh = H / 2 / z; tx = clamp(tx, hw, W - hw); ty = clamp(ty, hh, H - hh); }
        if (k === 0) { x = tx; y = ty; }
        vx += (wx * wx * (tx - x) - 2 * wx * vx) * dt; x += vx * dt; vy += (wy * wy * (ty - y) - 2 * wy * vy) * dt; y += vy * dt;
        PX[k] = x; PY[k] = y;
      }
      return (PAN = { t0, n, x: PX, y: PY });
    }
    function panAt(t) { const P = PAN || buildPan(), f = clamp((t - P.t0) * PAN_HZ, 0, P.n - 1), i = Math.floor(f), u = f - i, j = Math.min(P.n - 1, i + 1); return [lerp(P.x[i], P.x[j], u), lerp(P.y[i], P.y[j], u)]; }
    function camera(t) {
      const k = camKey(t); let fol = null;
      const follow = () => { if (fol) return fol;
        if (camOpt.follow !== 'caret') return (fol = panAt(t));
        let ax = 0, ay = 0, ws = 0; for (let j = 0; j < 14; j++) { const tj = t - j * .05, w = Math.pow(.86, j); const p = caretWorld(tj, scrollAt(tj)); ax += p.x * w; ay += p.y * w; ws += w; } return (fol = [ax / ws + W * .056 / k.z, ay / ws]); };
      const pt = key => [key[2] == null ? follow()[0] : key[2] * W, key[3] == null ? follow()[1] : key[3] * H];
      const pa = pt(k.a), pb = k.b === k.a ? pa : pt(k.b); let fx = lerp(pa[0], pb[0], k.u), fy = lerp(pa[1], pb[1], k.u);
      // innerhalb des Fensters bleiben, solange gezoomt
      if (k.z >= 1) { const hw = W * (camOpt.viewW ? clamp(camOpt.viewW(t), .1, 1) : 1) / 2 / k.z, hh = H / 2 / k.z; fx = clamp(fx, hw, W - hw); fy = clamp(fy, hh, H - hh); }
      return { z: k.z, x: fx, y: fy, rot: k.rot };
    }

    let lastGlyphs = [], lastCam = null;
    function render(ctx, t, view = {}) {
      const cam = view.camera || camera(t); lastCam = cam; const sc = scrollAt(t); for (const D of docs) D._sg = null;
      const ox = (view.x || 0), oy = (view.y || 0), vs = view.scale || 1, vr = view.rot || 0;
      ctx.save(); if (view.alpha != null) ctx.globalAlpha = view.alpha;
      ctx.translate((view.cx || 1920 / 2) + ox, (view.cy || 1080 / 2) + oy); ctx.rotate(cam.rot + vr); ctx.scale(cam.z * vs, cam.z * vs); ctx.translate(-cam.x, -cam.y);
      const M = ctx.getTransform(); const toScreen = (x, y) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f];
      // Fensterrahmen
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 80; ctx.shadowOffsetY = 30; rr(ctx, 0, 0, W, H, 14); ctx.fillStyle = T.bg; ctx.fill(); ctx.restore();
      ctx.save(); rr(ctx, 0, 0, W, H, 14); ctx.clip();
      // Titelleiste
      ctx.fillStyle = T.bar; ctx.fillRect(0, 0, W, TB);
      // Fensterknöpfe wie SZ OS (SzApps/SzOS): drei eckige Knöpfe, der erste gefüllt; cfg.buttons = 'mac' (alte bunte Ampel) | 'none'
      if (cfg.buttons === 'mac') [['#ff5f57', 22], ['#febc2e', 44], ['#28c840', 66]].forEach(([c, x]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, TB / 2, 7, 0, 7); ctx.fill(); });
      else if (cfg.buttons !== 'none') [0, 1, 2].forEach(i => { rr(ctx, 15 + i * 22, TB / 2 - 7, 14, 14, 2); if (i === 0) { ctx.fillStyle = T.btn || T.uiDim; ctx.fill(); } ctx.lineWidth = 1.5; ctx.strokeStyle = T.btn || T.uiDim; ctx.stroke(); });
      ctx.fillStyle = T.title; ctx.font = `14px ${UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(cfg.title || `${(tabs.find(x => x.active) || tabs[0]).name} — ${cfg.project || 'era'} — SZ Code`, W / 2, TB / 2); ctx.textAlign = 'left';
      if (!PEEK) {
      // Aktivitätsleiste + Explorer
      ctx.fillStyle = T.bar; ctx.fillRect(0, TB, ACT, H - TB - STAT); ctx.font = `22px ${UI}`; ['⧉', '⌕', '⑂', '▷', '◈'].forEach((g, i) => { ctx.fillStyle = i ? T.uiDim : '#e6f5ec'; ctx.fillText(g, 17, TB + 34 + i * 54); });
      ctx.fillStyle = T.accent; ctx.fillRect(0, TB + 16, 2, 36);
      if (SIDE) {
        ctx.fillStyle = T.side; ctx.fillRect(ACT, TB, SIDE, H - TB - STAT); ctx.fillStyle = T.border; ctx.fillRect(EX - 1, TB, 1, H - TB - STAT);
        ctx.font = `600 12px ${UI}`; ctx.fillStyle = T.uiDim; ctx.fillText((cfg.project || 'ERA').toUpperCase() === 'ERA' ? 'EXPLORER · ERA' : 'EXPLORER · ' + (cfg.project || '').toUpperCase(), ACT + 20, TB + 22);
        files.forEach((f, i) => { const y = TB + 52 + i * 30, act = typeof f.active === 'function' ? f.active(t) : f.active; if (act) { ctx.fillStyle = T.line; ctx.fillRect(ACT, y - 15, SIDE, 30); }
          const ghost = typeof f.ghost === 'function' ? f.ghost(t) : f.ghost; ctx.globalAlpha = ghost ? .35 : 1; ctx.font = `700 11px ${UI}`; ctx.fillStyle = f.icon === 'json' ? '#ffcb6b' : f.icon === 'md' ? '#7fdbca' : f.icon === 'dir' ? T.uiDim : '#5fb4ff';
          ctx.fillText(f.icon === 'json' ? '{}' : f.icon === 'md' ? 'MD' : f.icon === 'dir' ? '▸' : 'TS', ACT + (f.depth || 1) * 18, y); ctx.font = `14px ${UI}`; ctx.fillStyle = act ? '#eafff1' : T.ui; ctx.fillText(f.name, ACT + (f.depth || 1) * 18 + 28, y);
          if (ghost) { ctx.fillStyle = T.uiDim; ctx.fillRect(ACT + (f.depth || 1) * 18 + 26, y, ctx.measureText(f.name).width + 4, 1.5); } ctx.globalAlpha = 1; });
      }
      // Tabs + Breadcrumbs
      ctx.fillStyle = T.bar; ctx.fillRect(EX, TB, W - EX, TABS); let tx = EX; ctx.font = `14px ${UI}`;
      tabs.forEach(tb => { const act = typeof tb.active === 'function' ? tb.active(t) : tb.active, w = ctx.measureText(tb.name).width + 70; if (act) { ctx.fillStyle = T.bg; ctx.fillRect(tx, TB, w, TABS); ctx.fillStyle = T.accent; ctx.fillRect(tx, TB, w, 2); }
        ctx.fillStyle = '#5fb4ff'; ctx.font = `700 11px ${UI}`; ctx.fillText('TS', tx + 16, TB + TABS / 2); ctx.font = `14px ${UI}`; ctx.fillStyle = act ? '#eafff1' : T.uiDim; ctx.fillText(tb.name, tx + 38, TB + TABS / 2);
        if (act && (tb.dirty == null || tb.dirty)) { ctx.fillStyle = T.accent; ctx.beginPath(); ctx.arc(tx + w - 18, TB + TABS / 2, 4, 0, 7); ctx.fill(); } ctx.fillStyle = T.border; ctx.fillRect(tx + w, TB, 1, TABS); tx += w + 1; });
      ctx.fillStyle = T.uiDim; ctx.font = `13px ${UI}`; ctx.fillText(cfg.crumbs || `src › ${cfg.file || 'main.ts'} › ƒ ${cfg.fn || 'main'}`, EX + 24, TB + TABS + CRUMB / 2);
      } else { ctx.fillStyle = T.border; ctx.fillRect(0, TB - 1, W, 1); }
      // Editorfläche
      ctx.save(); ctx.beginPath(); ctx.rect(EX, EY, EW, EH); ctx.clip();
      const { ys } = layout(t); const cur = caretInfo(t); const glyphs = [];
      ctx.font = `${FS}px ${FONT}`; ctx.textBaseline = 'middle';
      for (let i = 0; i < docs.length; i++) {
        const D = docs[i], h = lineH(D, t, i); if (h < .5) continue; const y = EY + 8 + ys[i] - sc; if (y > EY + EH + LH || y + LH < EY) continue;
        const cy = y + h / 2, squash = h / LH; ctx.save(); if (squash < .999) { ctx.translate(0, cy); ctx.scale(1, squash); ctx.translate(0, -cy); }
        const isCur = i === cur.li;
        if (isCur) { ctx.fillStyle = 'rgba(54,245,122,.055)'; ctx.fillRect(EX, y, EW, LH); }
        // Löschmarkierung
        const del = D.opt.del; let delA = 0; if (del && t > del[0]) { delA = sst(del[0], del[0] + .2, t); ctx.fillStyle = `rgba(255,77,94,${.16 * delA})`; ctx.fillRect(EX, y, EW, LH); }
        // Zeilennummer
        ctx.font = `${FS * .82}px ${FONT}`; ctx.textAlign = 'right'; ctx.fillStyle = isCur ? T.gutterOn : T.gutter; ctx.fillText(String(i + 1 + (cfg.firstLine || 0)), EX + GUT - 8, cy); ctx.textAlign = 'left'; ctx.font = `${FS}px ${FONT}`;
        // Einrückungslinien
        for (let g = 2; g <= D.indent; g += 2) { ctx.fillStyle = 'rgba(120,170,140,.12)'; ctx.fillRect(CX0 + (g - 2) * CW + 3, y, 1, LH); }
        // Zeichen
        let depth = 0, n = 0; const opened = [];
        for (let c = 0; c < D.chars.length; c++) {
          const C = D.chars[c]; if (C.t > t) break; n++;
          const x = CX0 + c * CW; let col = T[C.k] || T.text, a = C.w >= 0 ? 1 : .62;
          if (C.k === 'b') { if ('([{'.includes(C.c)) { col = T.brackets[depth % 3]; depth++; opened.push(C.c); } else { depth = Math.max(0, depth - 1); col = T.brackets[depth % 3]; opened.pop(); } a = .9; }
          else if ((C.c === '"' || C.c === "'") && C.k === 's') { if (opened[opened.length - 1] === C.c) opened.pop(); else opened.push(C.c); }
          if (C.w >= 0) { // gesungenes Wort
            const w = D.words && D.words[C.w]; const sung = w && t >= w.s - .02 && t <= w.e + .3;
            if (sung && (c === 0 || D.chars[c - 1].w !== C.w)) { let e = c; while (e < D.chars.length && D.chars[e].w === C.w && D.chars[e].t <= t) e++; ctx.fillStyle = T.sung; rr(ctx, x - 2, y + 5, (e - c) * CW + 4, LH - 10, 4); ctx.fill(); }
            if (sung) col = '#ffffff';
          }
          ctx.globalAlpha = a * (1 - delA * .35); ctx.fillStyle = col;
          if (C.w >= 0 && C.k !== 'c') { ctx.shadowColor = col; ctx.shadowBlur = 10; } ctx.fillText(C.c, x, cy); ctx.shadowBlur = 0;
          if (delA > 0) { ctx.fillStyle = T.err; ctx.fillRect(x, cy, CW + .5, 2); }
          if (C.c !== ' ') glyphs.push([x, cy, C.c, col]);
        }
        ctx.globalAlpha = 1;
        // automatisch geschlossene Klammern/Anführungszeichen (ghost)
        if (isCur && n < D.chars.length && opened.length) { const close = opened.slice().reverse().map(o => ({ '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" })[o]).join(''); ctx.globalAlpha = .38; ctx.fillStyle = T.text; ctx.fillText(close, CX0 + n * CW, cy); ctx.globalAlpha = 1; }
        // Inline-Vorschlag (ghost) der restlichen Zeile
        if (D.opt.ghost && isCur && n < D.chars.length && t >= D.t0) { ctx.globalAlpha = .55; ctx.fillStyle = T.ghost; ctx.font = `italic ${FS}px ${FONT}`; ctx.fillText(D.plain.slice(n), CX0 + n * CW, cy); ctx.font = `${FS}px ${FONT}`; ctx.globalAlpha = 1; }
        // Wellenlinie
        const sq = D.opt.squiggle; if (sq && D.marks.length) { const mk = D.marks.find(m => norm(D.plain.slice(m[0], m[1])) === norm(sq.word)); if (mk && D.chars[mk[1] - 1].t <= t) { const x0 = CX0 + mk[0] * CW, x1 = CX0 + mk[1] * CW; ctx.strokeStyle = T.err; ctx.lineWidth = 1.6; ctx.beginPath(); for (let x = x0; x <= x1; x += 3) ctx.lineTo(x, y + LH - 7 + ((x - x0) / 3 % 2 ? 2 : -1)); ctx.stroke(); } }
        // Cursor
        if (isCur) { const lastT = D.chars.length && n ? D.chars[n - 1].t : D.t0, idle = t - lastT, on = idle < .45 || Math.floor((idle - .45) / .53) % 2 === 0;
          if (on) { ctx.fillStyle = T.caret; ctx.shadowColor = T.caret; ctx.shadowBlur = 14; ctx.fillRect(CX0 + n * CW - 1, y + 6, 2.6, LH - 12); ctx.shadowBlur = 0; } }
        // Faltmarke
        if (D.opt.fold && t > D.opt.fold[0]) { const a = sst(D.opt.fold[0], D.opt.fold[0] + .3, t); ctx.globalAlpha = a; ctx.fillStyle = T.uiDim; ctx.fillText('▸', EX + GUT - 4, cy); const ex = CX0 + D.chars.length * CW + 10; rr(ctx, ex, y + 9, 46, LH - 18, 5); ctx.fillStyle = 'rgba(120,170,140,.18)'; ctx.fill(); ctx.fillStyle = T.ui; ctx.fillText('⋯', ex + 12, cy); ctx.globalAlpha = 1; }
        ctx.restore();
        // Autovervollständigung (über allem)
        const sg = D.opt.suggest; if (sg && D.words) { const mk = D.marks.find(m => norm(D.plain.slice(m[0], m[1])) === norm(sg.word)); if (mk) { const w = D.words[mk[2]]; const ta = w.s - (sg.lead || .4), tb = w.e + .15; if (t > ta && t < tb) D._sg = { x: CX0 + mk[0] * CW, y: y + LH + 4, a: sst(ta, ta + .08, t) * (1 - sst(tb - .1, tb, t)), sg }; else D._sg = null; } }
      }
      for (const D of docs) if (D._sg) drawSuggest(ctx, D._sg);
      ctx.restore();
      // Minimap
      if (MINI) { const mx = W - MINI, ML = 5, mk = ML / LH; ctx.fillStyle = '#09100c'; ctx.fillRect(mx, EY, MINI, EH); ctx.fillStyle = T.border; ctx.fillRect(mx, EY, 1, EH);
        const mOff = Math.max(0, (sc * mk + EH * mk) - EH * .9); // Minimap scrollt mit, wenn sie voll ist
        ctx.fillStyle = 'rgba(160,220,190,.07)'; ctx.fillRect(mx + 1, EY + 6 + sc * mk - mOff, MINI - 2, EH * mk);
        for (let i = 0; i < docs.length; i++) { const D = docs[i], h = lineH(D, t, i); if (h < .5) continue; const y = EY + 6 + ys[i] * mk - mOff; if (y < EY || y > EY + EH) continue;
          if (i === cur.li) { ctx.globalAlpha = .25; ctx.fillStyle = T.accent; ctx.fillRect(mx + 1, y - 1, MINI - 2, ML); }
          for (let c = 0; c < D.chars.length; c++) { const C = D.chars[c]; if (C.t > t) break; if (C.c === ' ') continue; ctx.fillStyle = C.w >= 0 ? '#e8fff0' : (T[C.k] || T.text); ctx.globalAlpha = C.w >= 0 ? .85 : .5; ctx.fillRect(mx + 10 + c * 1.25, y, 1.15, ML * h / LH - 1.6); } }
        ctx.globalAlpha = 1; }
      // Statusleiste
      if (STAT) { ctx.fillStyle = T.status; ctx.fillRect(0, H - STAT, W, STAT); ctx.fillStyle = T.statusText; ctx.font = `600 13px ${UI}`; ctx.textBaseline = 'middle';
      ctx.fillText(cfg.statusLeft ? cfg.statusLeft(t) : '◈ attention   ⑂ main*   ⊗ 0  ⚠ 0', 16, H - STAT / 2);
      const st = (cfg.status ? cfg.status(t) : '') + `   Ln ${cur.li + 1 + (cfg.firstLine || 0)}, Sp ${cur.col + 1}   UTF-8   TypeScript`; ctx.textAlign = 'right'; ctx.fillText(st, W - 16, H - STAT / 2); ctx.textAlign = 'left'; }
      ctx.restore(); // clip Fenster
      ctx.restore();
      // Glyphen in Bildschirmkoordinaten (für Übergänge)
      lastGlyphs = glyphs.map(([x, y, c, col]) => { const [sx, sy] = toScreen(x, y); return [sx, sy, c, col]; });
      lastGlyphs.scale = cam.z * vs;
      // Übergänge auf dem fertigen Bild
      for (const f of (cfg.fx || [])) if (t >= f.t0 && t <= f.t1) applyFx(ctx, f, t);
      const cw = caretWorld(t, sc); return { camera: cam, caret: toScreen(cw.x, cw.y), toScreen, wordAt: (li, wi) => { const D = docs[li]; if (!D) return null; const mk = D.marks[wi]; if (!mk) return null; return toScreen(CX0 + (mk[0] + mk[1]) / 2 * CW, EY + 8 + layout(t).ys[li] - sc + LH / 2); } };
    }
    function drawSuggest(ctx, { x, y, a, sg }) {
      ctx.save(); ctx.globalAlpha = a; ctx.font = `${FS * .82}px ${FONT}`; const items = sg.items, w = Math.max(...items.map(i => ctx.measureText(i[0] + '    ' + (i[1] || '')).width)) + 70, ih = LH * .82;
      ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 24; rr(ctx, x - 6, y, w, items.length * ih + 10, 7); ctx.fillStyle = '#111b15'; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = '#2a3d31'; ctx.lineWidth = 1; ctx.stroke();
      items.forEach((it, i) => { const yy = y + 5 + i * ih; if (i === (sg.sel || 0)) { ctx.fillStyle = '#1d3a28'; ctx.fillRect(x - 5, yy, w - 2, ih); }
        ctx.fillStyle = it[2] || '#c792ea'; ctx.fillText('◆', x + 6, yy + ih / 2); ctx.fillStyle = i === (sg.sel || 0) ? '#f4fff7' : '#9fb7a8'; ctx.fillText(it[0], x + 30, yy + ih / 2);
        if (it[1]) { ctx.fillStyle = '#5d7a68'; ctx.textAlign = 'right'; ctx.fillText(it[1], x + w - 18, yy + ih / 2); ctx.textAlign = 'left'; } });
      ctx.restore();
    }
    function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    return { render, glyphs: () => lastGlyphs, docs, caretInfo, camera: () => lastCam, CW, LH, layout: { EX, EY, EW, EH, CX0 } };
  }

  /** Übergang auf Zeichenebene: Glyphen (z. B. ed.glyphs()) fliegen zu Zielpositionen (z. B. AsciiFigure.targets()).
   *  from: [[x,y,char,color]], to: [[x,y,char]], p 0..1. opt: { size, toSize, font, colorTo, scramble (0..1), stagger (0..1), seed, arc (px Bogenhöhe), sort: 'x'|'y'|'radial' } */
  function morph(ctx, from, to, p, opt = {}) {
    if (!from.length || !to.length) return;
    const n = Math.max(from.length, to.length), key = opt.sort || 'x', cx = opt.cx || 960, cy = opt.cy || 540;
    const kf = key === 'radial' ? g => Math.atan2(g[1] - cy, g[0] - cx) : key === 'y' ? g => g[1] * 4 + g[0] * .001 : g => g[0] + g[1] * .001;
    if (!from._s) { from._s = from.map((g, i) => [kf(g), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); }
    if (!to._s) { to._s = to.map((g, i) => [kf(g), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); }
    const NOISE = '01<>/\\|_-+=*#%@$&?!{}[]()', step = Math.floor((opt.t || 0) * 24), seed = opt.seed || 0;
    const s0 = opt.size || 23, s1 = opt.toSize || s0, colTo = opt.colorTo || '#ff2a3c', stag = opt.stagger == null ? .45 : opt.stagger;
    ctx.save(); ctx.textBaseline = opt.baseline || 'middle'; ctx.textAlign = 'left'; let lastF = '';
    for (let k = 0; k < n; k++) {
      const a = from[from._s[Math.floor(k * from.length / n)]], b = to[to._s[Math.floor(k * to.length / n)]];
      const d = h2(k + seed * 977, 41) * stag, q = clamp((p - d) / (1 - stag)), e = ease(q);
      const arc = (opt.arc == null ? 160 : opt.arc) * Math.sin(e * Math.PI) * (h2(k, 7) - .5) * 2;
      const x = lerp(a[0], b[0], e) + arc * .4, y = lerp(a[1], b[1], e) - Math.abs(arc);
      let ch = q < .02 ? a[2] : q > .98 ? b[2] : (h2(k, step) < (opt.scramble == null ? .8 : opt.scramble) ? NOISE[Math.floor(h2(k + 3, step) * NOISE.length)] : (q < .5 ? a[2] : b[2]));
      const sz = lerp(s0, s1, e), f = `700 ${sz.toFixed(1)}px ${opt.font || 'Menlo, monospace'}`; if (f !== lastF) { ctx.font = f; lastF = f; }
      ctx.fillStyle = q < .5 ? (a[3] || '#36f57a') : colTo; if (q > .35 && q < .65) ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = opt.alpha == null ? 1 : opt.alpha; ctx.fillText(ch, x, y);
    }
    ctx.restore();
  }

  root.CodeLyrics = { create, tokenize, plan: build, morph, applyFx, THEME };
})(typeof window !== 'undefined' ? window : globalThis);
