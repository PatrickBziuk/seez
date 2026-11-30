/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* seez-core.js — Kern des Seez-Baukastens: Zeitleiste, Ton, Liedzeilen, Figuren-Assets, Paletten.
 *
 * Regeln wie im ganzen Skill: jedes Bild ist eine reine Funktion der Zeit t. Zufall nur über Seez.h2(a, b),
 * kein Math.random, kein Date, keine Timer. Koordinaten in Bildpunkten eines 1920×1080-Bildes.
 * Vertrag für den Export (scripts/capture_video.mjs): window.__video = { duration, fps, ready, renderAt(t) },
 * ?capture blendet die Vorschau-Leiste aus, ?t=12.5 springt zu einer Stelle.
 *
 * Was hier steht, gilt für alle Figuren. Die Bausteine liegen in eigenen Dateien und hängen nur hiervon ab:
 *   motifs.js   Familien „Motiv-Fläche“ (Schwarm, Tintenklecks, Ringe, Wellen, Rauch, Menge, Streifen) und „Zeit“ (Uhren)
 *   words.js    Familie „Wort-Typo“ (Liedzeile Wort für Wort, Zwei-Schriften-Hook, Stempel)
 *   planner.js  Grundbühne Planer-Apps (Seezotion, SeezCal, SeezDo, SeezTeam) – Shifts Medium, nutzbar für jede Figur
 *   shift-kit.js  Shift-eigene Requisiten (Stempelkarte, Stechuhr, Fahrstuhl, Akten, Gitter, Fließband, Figur)
 */
(function (root) {
  'use strict';
  const A = root.AnimLib;
  // ---------- Mathe (identisch mit anim-lib, damit Szenen beide mischen können) ----------
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const eob = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const sst = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const h2 = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // Wertrauschen 2D (glatt, deterministisch)
  function vnoise(x, y, s = 0) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const r = (i, j) => h2(i + s * 131, j - s * 71);
    return lerp(lerp(r(xi, yi), r(xi + 1, yi), u), lerp(r(xi, yi + 1), r(xi + 1, yi + 1), u), v);
  }
  const MONO = '"SF Mono", Menlo, Monaco, monospace', UI = '-apple-system, "SF Pro Text", "Helvetica Neue", Arial, sans-serif';
  const SERIF = '"Times New Roman", Georgia, serif', HEAVY = '"Helvetica Neue", "Arial Black", Impact, Arial, sans-serif';
  const font = (size, w = 700, fam = UI) => `${w} ${size}px ${fam}`;
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function txt(c, s, x, y, f, col, align = 'left', base = 'middle') { c.font = f; c.fillStyle = col; c.textAlign = align; c.textBaseline = base; c.fillText(s, x, y); }

  // ---------- Paletten je Figur (K.ALT aus CVE-10 + Grundtöne aus den Figurenbögen) ----------
  // col = Leitfarbe, hi = Schrift hell, bg = Grund, ink = dunkle Linie, acc = Gegenfarbe, extra = figurenspezifisch
  const CHAR = {
    gl1tch:   { name: 'Gl1tch',   sz: 'SZ-005', col: '#36f57a', hi: '#e9fff0', bg: '#020c06', ink: '#03140a', acc: '#ff3fb4' },
    drift:    { name: 'Drift',    sz: 'SZ-003', col: '#4fd8ff', hi: '#e3f8ff', bg: '#04101a', ink: '#061824', acc: '#cf9568' },
    shift:    { name: 'Shift',    sz: 'SZ-004', col: '#ffd23a', hi: '#fff4cc', bg: '#07101c', ink: '#0b1626', acc: '#2f62c8', suit: '#24479a', stripe: '#d8f23a', helmet: '#2f62c8', oil: '#0d0f12', lead: '#7b8391' },
    lume:     { name: 'LUME',     sz: 'SZ-002', col: '#b48cff', hi: '#f1e8ff', bg: '#0b0716', ink: '#130b24', acc: '#ffd6f0' },
    unknown:  { name: 'Unknown',  sz: 'SZ-006', col: '#9aa3c0', hi: '#eef0f7', bg: '#07080c', ink: '#101218', acc: '#e7c36a' },
    splinter: { name: 'Splinter', sz: 'SZ-001', col: '#ff3fb4', hi: '#ffd6f0', bg: '#12040c', ink: '#1e0614', acc: '#36f57a' },
  };

  // ---------- Laden ----------
  const img = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('fehlt: ' + src)); i.src = src; });
  const json = src => fetch(src).then(r => { if (!r.ok) throw new Error('fehlt: ' + src); return r.json(); });
  const text = src => fetch(src).then(r => { if (!r.ok) throw new Error('fehlt: ' + src); return r.text(); });

  // ---------- Zwischenleinwände ----------
  const OFF = {};
  function off(id, w = 1920, h = 1080) {
    let o = OFF[id]; if (!o || o[0].width !== w || o[0].height !== h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; o = OFF[id] = [cv, cv.getContext('2d')]; }
    const x = o[1]; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.shadowBlur = 0; x.filter = 'none'; return o;
  }
  const canvas = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; if (draw) draw(cv.getContext('2d'), w, h); return cv; };

  // ---------- Figuren als Assets ----------
  // Ein Sprite ist ein Bild/Canvas mit n Bildern nebeneinander (Streifen) oder ein Einzelbild. Alles, was Figuren zeigt,
  // nimmt Sprites entgegen – so tauscht man die Figur, ohne den Baustein anzufassen.
  function sprite(src, { frames = 1, rows = 1, name = '' } = {}) {
    const fw = src.width / frames, fh = src.height / rows; return { src, n: frames * rows, frames, fw, fh, name, tints: {} };
  }
  // Einfarbige Silhouette (gecacht je Farbe) – für Schwärme, Schattenmengen, Stempel-Looks
  function tinted(spr, col) {
    if (spr.tints[col]) return spr.tints[col];
    const cv = canvas(spr.src.width, spr.src.height, x => { x.drawImage(spr.src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, spr.src.width, spr.src.height); });
    return spr.tints[col] = cv;
  }
  // Zeichnet Bild i (wird zyklisch genommen); h = Zielhöhe; anchor 'center' oder 'foot'
  function drawSprite(c, spr, i, x, y, h, { rot = 0, flip = false, alpha = 1, tint = null, anchor = 'center' } = {}) {
    if (!spr) return; const k = ((Math.floor(i) % spr.n) + spr.n) % spr.n, sx = (k % spr.frames) * spr.fw, sy = Math.floor(k / spr.frames) * spr.fh, w = h * spr.fw / spr.fh;
    const src = tint ? tinted(spr, tint) : spr.src;
    c.save(); c.globalAlpha *= alpha; c.translate(x, y); if (rot) c.rotate(rot); if (flip) c.scale(-1, 1);
    c.drawImage(src, sx, sy, spr.fw, spr.fh, -w / 2, anchor === 'foot' ? -h : -h / 2, w, h); c.restore();
  }

  // ---------- Ton ----------
  // map = audio_map.json aus scripts/analyze_audio.py ({fps, rms[], low[], high[], onsets[]?}).
  // Schläge: onsets aus der Karte, sonst Spitzen im Bassfluss (wie CVE-10).
  function audio(map, { minGap = .18, thresh = .035 } = {}) {
    const fps = map.fps || 30;
    const smp = (arr, t) => { if (!arr || !arr.length) return 0; const f = t * fps, i = Math.floor(f), u = f - i; if (i < 0) return arr[0]; if (i >= arr.length - 1) return arr[arr.length - 1]; return lerp(arr[i], arr[i + 1], u); };
    let hits = Array.isArray(map.onsets) && map.onsets.length ? map.onsets.slice() : null;
    if (!hits) {
      const low = map.low || [], fl = low.map((v, i) => Math.max(0, v - (low[i - 1] || 0))); hits = [];
      for (let i = 2; i < fl.length - 2; i++) { const v = fl[i]; if (v < thresh || v < fl[i - 1] || v < fl[i + 1]) continue; const ts = i / fps; if (!hits.length || ts - hits[hits.length - 1] > minGap) hits.push(ts); }
    }
    const lastHit = t => { let lo = 0, hi = hits.length - 1, k = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (hits[m] <= t) { k = m; lo = m + 1; } else hi = m - 1; } return k; };
    return {
      map, hits, lastHit,
      rms: t => smp(map.rms, t), low: t => smp(map.low, t), mid: t => smp(map.mid, t), high: t => smp(map.high, t),
      // 1 direkt auf dem Schlag, klingt mit dec Sekunden ab; nur Schläge in [a, b]
      pulse: (t, dec = .16, a = 0, b = 1e9) => { const k = lastHit(t); if (k < 0) return 0; const ht = hits[k]; return ht < a || ht > b ? 0 : Math.exp(-(t - ht) / dec); },
      count: (t, a = 0) => { let n = 0; for (const h of hits) { if (h > t) break; if (h >= a) n++; } return n; },
      within: (a, b) => hits.filter(h => h >= a && h < b),
    };
  }
  // Ohne Karte: Ersatz mit festem Tempo (für Galerie/Entwürfe)
  function metronome(bpm = 92, dur = 600) { const hits = []; for (let t = 0; t < dur; t += 60 / bpm) hits.push(+t.toFixed(4)); const fps = 30, n = Math.ceil(dur * fps), env = Array.from({ length: n }, (_, i) => { const t = i / fps, ph = (t * bpm / 60) % 1; return Math.exp(-ph * 5); }); return audio({ fps, rms: env.map(v => .2 + .2 * v), low: env, mid: env, high: env.map(v => v * .5), onsets: hits }); }

  // ---------- Liedzeilen ----------
  // Einheitliches Format: lines[{ i, s, e, text, words[{ w, s, e }], sec? }]
  // fromJSON: lyrics.json der Whisper-Pipeline ({sections:[{id, lines:[{words:[{w,s,e}]}]}]}) – echte Wortzeiten.
  // fromSRT: nur Zeilenzeiten; Wortzeiten werden nach Silbenlänge geschätzt (im README als Schätzung kennzeichnen).
  function wrapLyrics(lines) {
    lines.forEach((L, i) => { L.i = i; L.text = L.text || L.words.map(w => w.w).join(' '); });
    const L = {
      lines,
      line: i => lines[i],
      at: t => { let k = -1; for (const l of lines) { if (l.s <= t) k = l.i; else break; } return k; },
      // aktive Zeile (zwischen s und e, mit Nachlauf hold). Überlappen sich Zeilen (Nachlauf der alten
      // reicht in die neue), gewinnt die jüngste: sonst kommen dichte Zeilen zu spät oder fallen aus.
      active: (t, hold = .4) => { let k = null; for (const l of lines) { if (l.s - .05 > t) break; if (t < l.e + hold) k = l; } return k; },
      find: (needle, from = 0) => lines.find(l => l.i >= from && l.text.toLowerCase().includes(needle.toLowerCase())),
      findAll: needle => lines.filter(l => l.text.toLowerCase().includes(needle.toLowerCase())),
      word: (l, needle) => { const n = needle.toLowerCase(); return l.words.find(w => w.w.toLowerCase().replace(/[.,!?:;„“"]/g, '').startsWith(n)); },
      wordIndex: (l, t) => { let k = -1; l.words.forEach((w, i) => { if (w.s <= t) k = i; }); return k; },
      sec: id => lines.filter(l => l.sec === id),
    };
    return L;
  }
  function fromJSON(obj) {
    const lines = []; for (const sec of obj.sections || []) for (const l of sec.lines) { const words = l.words.map(w => ({ w: w.w, s: w.s, e: w.e })); lines.push({ s: words[0].s, e: words[words.length - 1].e, words, sec: sec.id }); }
    return wrapLyrics(lines);
  }
  const vowels = s => Math.max(1, (s.toLowerCase().match(/[aeiouyäöü]+/g) || []).length);
  function fromSRT(src, { sing = .88, sections = null } = {}) {
    const ts = s => { const m = s.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/); return +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000; };
    const lines = [];
    for (const block of src.replace(/\r/g, '').split(/\n\s*\n/)) {
      const rows = block.trim().split('\n'); const ti = rows.findIndex(r => r.includes('-->')); if (ti < 0) continue;
      const [a, b] = rows[ti].split('-->').map(ts), txtL = rows.slice(ti + 1).join(' ').trim(); if (!txtL) continue;
      const toks = txtL.split(/\s+/), weights = toks.map(vowels), sum = weights.reduce((p, q) => p + q, 0), span = (b - a) * sing;
      let acc = a; const words = toks.map((w, i) => { const d = span * weights[i] / sum, o = { w, s: +acc.toFixed(3), e: +(acc + d).toFixed(3) }; acc += d; return o; });
      lines.push({ s: a, e: b, words, text: txtL, estimated: true });
    }
    if (sections) for (const [id, a, b] of sections) lines.forEach(l => { if (l.s >= a - .01 && l.s < b - .01) l.sec = id; });
    return wrapLyrics(lines);
  }

  // ---------- Nachbearbeitung ----------
  function grain(c, t, amt = .05, W = 1920, H = 1080) {
    const [g, x] = off('grain', 480, 270); const id = x.createImageData(480, 270), d = id.data, f = Math.floor(t * 24);
    for (let i = 0; i < d.length; i += 4) { const v = h2(i, f) * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    x.putImageData(id, 0, 0); c.save(); c.globalAlpha = amt; c.globalCompositeOperation = 'overlay'; c.drawImage(g, 0, 0, W, H); c.restore();
  }
  function vignette(c, amt = .55, W = 1920, H = 1080) { const g = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .95); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${amt})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  function shake(c, amt, t, seed = 0) { if (amt <= 0) return; const f = Math.floor(t * 30); c.translate((h2(f, seed) - .5) * amt * 2, (h2(f, seed + 7) - .5) * amt * 2); }
  function flash(c, k, col = '#fff', W = 1920, H = 1080) { if (k <= 0) return; c.save(); c.globalAlpha = clamp(k); c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore(); }

  // ---------- Film: Szenen auf der Zeitleiste + Vorschau + Export-Vertrag ----------
  // const F = Seez.film({ duration, fps, canvas, audioSrc, post:[(c,t)=>…] });
  // F.scene(t0, t1, (c, t, lt, s) => …, 'Name')  // lt = Zeit seit Szenenbeginn, s.u = Fortschritt 0..1
  // F.start(bootPromise) installiert window.__video und – außer bei ?capture – eine Vorschau mit Ton.
  function film({ W = 1920, H = 1080, duration, fps = 30, canvas: cv, audioSrc = null, bg = '#000', post = [] } = {}) {
    const Q = new URLSearchParams(location.search), CAPTURE = Q.has('capture'); const c = cv.getContext('2d');
    const F = { W, H, fps, duration, c, scenes: [], post: post.slice(), CAPTURE, Q };
    F.scene = (t0, t1, draw, name = '') => { const s = { t0, t1, draw, name }; F.scenes.push(s); return s; };
    F.renderAt = t => {
      t = clamp(t, 0, F.duration - 1e-4); F.t = t; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0;
      c.fillStyle = bg; c.fillRect(0, 0, W, H);
      for (const s of F.scenes) if (t >= s.t0 && t < s.t1) { s.u = (t - s.t0) / (s.t1 - s.t0); c.save(); s.draw(c, t, t - s.t0, s); c.restore(); }
      for (const p of F.post) { c.save(); p(c, t); c.restore(); }
    };
    F.start = boot => {
      const ready = Promise.resolve(boot).then(() => { F.scenes.sort((a, b) => a.t0 - b.t0); });
      root.__video = { duration: F.duration, fps, ready, renderAt: async t => F.renderAt(t) };
      if (CAPTURE) { document.documentElement.classList.add('capture'); ready.then(() => F.renderAt(+(Q.get('t') || 0))); return ready; }
      ready.then(() => preview(F, audioSrc)).catch(e => { document.body.insertAdjacentHTML('beforeend', `<pre style="color:#f66;position:fixed;top:10px;left:10px">${e.message}</pre>`); });
      return ready;
    };
    return F;
  }
  function preview(F, audioSrc) {
    const css = `.sz-ui{position:fixed;left:0;right:0;bottom:0;display:flex;gap:12px;align-items:center;padding:10px 16px;font:13px ${UI};color:#ddd;background:linear-gradient(transparent,rgba(0,0,0,.85));opacity:.15;transition:opacity .2s}body:hover .sz-ui{opacity:1}.sz-ui button{background:#1a1a1a;color:#eee;border:1px solid #444;border-radius:6px;padding:4px 10px;font:inherit;cursor:pointer}.sz-bar{flex:1;height:6px;background:#333;border-radius:3px;cursor:pointer;position:relative}.sz-bar i{position:absolute;left:0;top:0;bottom:0;background:#ffd23a;border-radius:3px}`;
    document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
    document.body.insertAdjacentHTML('beforeend', `<div class="sz-ui"><button id="szp">▶</button><span id="szt">0:00,0</span><div class="sz-bar" id="szb"><i></i></div><span>Leertaste · ← → · Klick auf die Leiste</span></div>`);
    const au = audioSrc ? new Audio(audioSrc) : null, bar = document.querySelector('#szb i'), tm = document.getElementById('szt'), pp = document.getElementById('szp');
    let cur = +(F.Q.get('t') || 0), playing = false, t0 = 0, w0 = 0;
    const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
    const show = t => { cur = t; F.renderAt(t); bar.style.width = (100 * t / F.duration) + '%'; tm.textContent = fmt(t); };
    const now = () => au ? au.currentTime : w0 + (performance.now() - t0) / 1000;
    const play = () => { playing = !playing; pp.textContent = playing ? 'Ⅱ' : '▶'; if (au) { au.currentTime = cur; playing ? au.play() : au.pause(); } else { t0 = performance.now(); w0 = cur; } };
    const seek = t => { t = clamp(t, 0, F.duration - .01); if (au) au.currentTime = t; t0 = performance.now(); w0 = t; show(t); };
    pp.onclick = play; document.getElementById('szb').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * F.duration); };
    addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); play(); } if (e.code === 'ArrowRight') seek(cur + (e.shiftKey ? 10 : 2)); if (e.code === 'ArrowLeft') seek(cur - (e.shiftKey ? 10 : 2)); });
    const loop = () => { if (playing) { const t = now(); if (t >= F.duration - .02) { play(); show(F.duration - .02); } else show(t); } requestAnimationFrame(loop); };
    show(cur); loop();
  }

  root.Seez = {
    clamp, lerp, ease, eob, sst, h2, vnoise, rr, txt, rgba, font, MONO, UI, SERIF, HEAVY, CHAR, AnimLib: A,
    img, json, text, off, canvas, sprite, tinted, drawSprite, audio, metronome,
    lyrics: { fromJSON, fromSRT, wrap: wrapLyrics }, grain, vignette, shake, flash, film,
  };
})(typeof window !== 'undefined' ? window : globalThis);
