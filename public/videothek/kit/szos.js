/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* szos.js · SzOS: Gl1tchs Medium „SZ OS“ (Terminal, Röhre, Parodie-Apps, Seil aus Klicks, Augen, Splitter, EKG, ASCII-Feuer) als Baukasten-Modul.
 * Braucht seez-core.js, medium-core.js (MX) und szapps.js (SzApps). Optional: ../code-lyrics/ascii-figure.js (AsciiFigure) für die feinere ASCII-Figur.
 *
 * Grundidee: Shift und Gl1tch benutzen DASSELBE Betriebssystem. Fenster, Menüleiste, Dock, Kamera, Mitteilung, Sperrbildschirm und ⌘⇥ zeichnet
 * SzApps (szapps.js); SzOS liefert nur das dunkle Terminal-Thema (SzApps.theme(C, over, 'terminal')), die Parodie-App-Zeichen (in SzApps.ICONS
 * eingetragen, damit Dock/Fenster/Mitteilung/Umschalter sie kennen) und Gl1tchs eigene Bausteine. Alles in Bildpunkten eines 1920×1080-Bildes,
 * t in Sekunden, deterministisch (MX.U.h2, keine Zufallszahlen zur Laufzeit), Liedzeilen als { s, e, text, words:[{w,s,e}] }.
 *
 * Herkunft: templates/szos/quelle/szos.js (Menüleiste, Icons, Mitteilung, ⌘⇥, Fenster, Mauszeiger, Seil, Augen, Dollar, Korn/Scanlines/Halbton, LED-Augen),
 *           quelle/k_kit.js aus CVE-10 (Röhre, SZ-OS-Fenster, Terminal, Sicherheitshinweis, ASCII-Feuer, Voronoi-Splitter, EKG, Wellenform, Code-Untertitel),
 *           song-scenes/gl1tch/_shared.js (Raster-Schreibtisch, Log-Zeilen, große Mono-Zeile mit Farbversatz, Röhrenlinien, Zeilen-Glitch, Risse).
 *           Videos: ATTENTION, BABY (Seil, Augen, Dollar, Mitteilungen, ⌘⇥), CVE-10 (Röhre, Hinweis, EKG, Splitter, Feuer), TARGET AUDIENCE (SZ Code).
 *
 * Thema und Betriebssystem (aus SzApps, hier nur verdrahtet):
 *   theme(C, over)                  = SzApps.theme(C, { dock: DOCK, …over }, 'terminal'): fast Schwarz in Figurenfarbe, Mono, eckige Knöpfe, Raster.
 *                                   Schlüssel wie SzApps plus fg (Leuchtfarbe), hiText (helle Schrift), alarm/alarmHi (Rot), warn (Gegenfarbe → Rot)
 *   APPS / DOCK / ICON_KEYS         Parodie-Apps: term szcode szos seeztube z tiktak seezgram studio seezmusic podcasts news shop (eigene Zeichnungen)
 *   SzApps.os / win / menubar / dock / notif / lock / switcher / cam   mit T = SzOS.theme(C) – dieselben Fenster wie bei Shift
 *   toasts(c, t, o)                 Mitteilungen fliegen rechts herein (Gl1tch-Stil, gezeichnet mit SzApps.notif); items [{app, title, sub, s, e}]
 * Zeiger und Blicke:
 *   pointer(c, x, y, o)             Mauszeiger/Hand: s, rot, fill, stroke, anchor 'tip'|'mid', hand, press, click (Ring 0..1)
 *   move(keys, t, clicks)           Zeigerpfad [[t, x, y], …] → [x, y, press]; bez(p0, p1, p2, p3, n), along(pts, u) → [x, y, Winkel]
 *   rope(c, pts, o)                 Seil aus Klicks: Mauszeiger entlang einer Polylinie (prog, phase, step, cols, wob)
 *   eye(c, x, y, s, o) / lookAt(x, y, tx, ty)   Auge (look, iris, white, blink); dollar(c, x, y, s, o) Schein mit Auge; ledEyes(c, x, y, w, h, o) LED-Visier
 * Terminal und Code:
 *   shell(c, x, y, rows, t, o)      getippte Zeilen [{text, at, cps, col, out}] mit Schreibmarke (k_kit term)
 *   log(c, r, rows, t, o)           Log-Zeilen [{s, text, col}] laufen von unten nach oben (Rechteck r)
 *   big(c, words, x, y, t, o)       große Mono-Liedzeile im Takt (MX.flow 'type'), glitch 0..1 = Farbversatz
 *   terminal(c, t, o)               ganzes Terminal-Fenster: Log, Eingabezeile mit getippter Liedzeile, verspätetes Echo; liefert Inhaltsrechteck
 *   hexdump(c, t, x, y, w, h, o)    laufender Speicherauszug (Hintergrund)
 *   code(tpl, words) / codeSub(c, t, o)   Liedzeile als Code ({}-Platzhalter); Code-Untertitel: Editorleiste unten mit Zeilennummer, Wörter im Takt
 * Momente:
 *   crt(c, x, y, w, h, draw, o)     Röhrenmonitor: draw(o2, w, h) wird eingerahmt, on/off 0..1 (Strich → Bild → Punkt), Scanlines, Glas
 *   advisory(c, x, y, w, t, o)      Sicherheitshinweis (Titel, Code, Wertungskreis, Zeilen) – Texte frei, Standard CVE-10
 *   fire(c, t, x, y, w, h, o) / flame(c, cx, by, w, h, t, o)   ASCII-Feuer (vorab simuliert) / kleine ASCII-Flamme; Farbverlauf aus col
 *   shards(seed, n, w, h, o) / drawShards(c, img, cells, ox, oy, p, o)   Voronoi-Splitter eines Bildes/Canvas, p 0 = ganz … 1 = verstreut
 *   ecg(c, x, y, w, h, t, o) / ecgY(u)   EKG-Linie (flat 0..1 = Nulllinie);  wave(c, x, y, w, h, t0, t1, o) Wellenform aus o.A (Seez.audio)
 *   ascii(img, o) / figure(c, t, o) Figur als ASCII (AsciiFigure, sonst eingebauter Ersatz); img = Sprite (p.hero) oder Bild
 * Nachbearbeitung:
 *   scan(c, a, step) · post(c, t, o) (Scanlines + Korn + Vignette) · halftone(c, cx, cy, R, o) · slices(c, t, amt, seed, n) (Zeilen-Glitch)
 *   cracks(c, cx, cy, n, p, col, seed) (Risse) · shake(c, amt, t, seed)
 *
 * Figur tauschen: theme(Seez.CHAR[x]) · Figurenbild (Sprite) für ascii/figure/shards · Liedzeilen · Texte (Prompt, Dateiname, Hinweiszeilen, App-Titel).
 * Gl1tch-Rot (alarm) bleibt Mediumfarbe (über over.alarm änderbar), alles andere kommt aus der Palette.
 *
 * Beispiel (Song-Abschnitt, nicht Teil des Moduls):
 *   const T = SzOS.theme(Seez.CHAR.gl1tch), A = Seez.audio(map), L = Seez.lyrics.fromJSON(lyr), hero = Seez.sprite(img);
 *   F.scene(0, 9, (c, t) => { SzApps.os(c, t, { T, clock: '23:47', wins: [] }); SzOS.toasts(c, t, { T, items: L.lines.slice(0, 3).map((l, i) =>
 *     ({ app: ['seeztube', 'z', 'tiktak'][i], title: l.text, s: l.s })) }); SzOS.post(c, t); });
 *   F.scene(9, 30, (c, t) => { SzOS.terminal(c, t, { T, A, x: 120, y: 90, w: 1680, h: 820, line: L.active(t), rows: bootRows });
 *     SzOS.codeSub(c, t, { T, line: L.active(t), ln: 43 }); SzOS.post(c, t); });
 */
'use strict';
(() => {
  const MX = window.MX, S = window.SzApps; if (!MX || !S) throw new Error('szos.js braucht medium-core.js (MX) und szapps.js (SzApps)');
  const { clamp, lerp, sst, ease, eout, eob, h2, lin } = MX.U, W = 1920, H = 1080;
  const MONO = S.FAM.mono, UI = S.FAM.ui, FM = (w, px) => `${w} ${px}px ${MONO}`, FU = (w, px) => `${w} ${px}px ${UI}`;
  const RED = '#ff2a3c', GRN = '#36f57a';

  // ---------- Thema ----------
  const DOCK = ['term', 'szcode', 'seeztube', 'z', 'tiktak', 'seezgram', 'studio'];
  function theme(C, over = {}) { C = C || (window.Seez && Seez.CHAR.gl1tch) || { col: GRN, hi: '#e9fff0', acc: '#ff3fb4', name: 'Gl1tch' }; return S.theme(C, { dock: DOCK, ...over }, 'terminal'); }
  let TD = null; const Td = T => T || TD || (TD = theme());
  const fgOf = T => T.fg || T.hi || GRN, hiOf = T => T.hiText || T.ink || '#e9fff0', alOf = T => T.alarm || RED;

  // ---------- Parodie-App-Zeichen (eigene Zeichnungen, 100er Raster; in SzApps.ICONS eingetragen) ----------
  const NAMES = { term: 'Terminal', szcode: 'SZ Code', szos: 'SZ OS', seeztube: 'SeezTube', z: 'Z', tiktak: 'TikTak', seezgram: 'Seezgram', studio: 'Seez Studio', seezmusic: 'Seez Music', podcasts: 'Podcasts', news: 'Nachrichten', shop: 'Shop' };
  const iEye = (c, cx, cy, s, iris, white = '#fff') => { c.beginPath(); c.moveTo(cx - s, cy); c.quadraticCurveTo(cx, cy - s * .78, cx + s, cy); c.quadraticCurveTo(cx, cy + s * .78, cx - s, cy); c.fillStyle = white; c.fill();
    for (const [r, col] of [[s * .36, iris], [s * .15, '#000']]) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = col; c.fill(); } c.beginPath(); c.arc(cx + s * .12, cy - s * .12, s * .06, 0, 7); c.fillStyle = '#fff'; c.fill(); };
  const base = (c, fill, edge) => { MX.box(c, 0, 0, 100, 100, 23, fill); c.shadowColor = 'transparent'; if (edge) MX.box(c, 1, 1, 98, 98, 22, null, edge, 2); };
  const ICON = {
    term: (c, T) => { base(c, '#050806', MX.mix('#2a3a30', fgOf(T), .25)); MX.text(c, '>_', 20, 62, FM(700, 34), fgOf(T)); },
    szcode: (c, T) => { const f = fgOf(T); base(c, MX.mix('#000000', f, .09), MX.rgba(f, .5)); MX.text(c, '{SZ}', 50, 63, FM(700, 32), f, 'center'); },
    szos: (c, T) => { const f = fgOf(T); base(c, MX.mix('#000000', f, .09)); c.beginPath(); c.moveTo(50, 18); c.lineTo(82, 50); c.lineTo(50, 82); c.lineTo(18, 50); c.closePath(); c.lineWidth = 7; c.strokeStyle = f; c.stroke();
      c.beginPath(); c.moveTo(50, 36); c.lineTo(64, 50); c.lineTo(50, 64); c.lineTo(36, 50); c.closePath(); c.fillStyle = f; c.fill(); },
    seeztube: c => { base(c, '#ff1f2d'); iEye(c, 50, 50, 30, '#ff1f2d'); },
    z: c => { base(c, '#000000', '#333333'); c.beginPath(); c.moveTo(28, 28); c.lineTo(72, 28); c.lineTo(72, 36); c.lineTo(40, 66); c.lineTo(72, 66); c.lineTo(72, 74); c.lineTo(28, 74); c.lineTo(28, 66); c.lineTo(60, 36); c.lineTo(28, 36); c.closePath(); c.fillStyle = '#fff'; c.fill();
      c.save(); c.translate(50, 50); c.rotate(-.21); c.fillStyle = '#000'; c.fillRect(-28, -3, 56, 5); c.restore(); },
    tiktak: c => { base(c, '#050505'); c.lineWidth = 7; for (const [x, y, col] of [[47, 55, '#25f4ee'], [53, 51, '#fe2c55'], [50, 53, '#fff']]) { c.beginPath(); c.arc(x, y, 22, 0, 7); c.strokeStyle = col; c.stroke(); }
      c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(50, 53); c.lineTo(50, 39); c.moveTo(50, 53); c.lineTo(59, 59); c.stroke(); MX.box(c, 44, 20, 12, 8, 2, '#fff'); },
    seezgram: c => { const g = c.createLinearGradient(0, 100, 100, 0); g.addColorStop(0, '#feda75'); g.addColorStop(.45, '#d62976'); g.addColorStop(1, '#4f5bd5'); base(c, g);
      MX.box(c, 22, 22, 56, 56, 17, null, '#fff', 6); c.beginPath(); c.moveTo(33, 50); c.quadraticCurveTo(50, 37, 67, 50); c.quadraticCurveTo(50, 63, 33, 50); c.lineWidth = 5; c.stroke(); c.beginPath(); c.arc(50, 50, 7, 0, 7); c.fillStyle = '#fff'; c.fill(); },
    studio: c => { base(c, '#1a1a1a'); for (const [x, y, h] of [[24, 52, 24], [44, 38, 38], [64, 26, 50]]) MX.box(c, x, y, 11, h, 2, '#ff1f2d'); iEye(c, 70, 20, 10, '#ff1f2d'); },
    seezmusic: c => { base(c, '#121214'); c.strokeStyle = '#f5c542'; c.fillStyle = '#f5c542'; c.lineWidth = 6; c.beginPath(); c.arc(50, 50, 30, 0, 7); c.stroke(); c.lineJoin = 'round'; c.beginPath(); c.moveTo(44, 66); c.lineTo(44, 34); c.lineTo(66, 29); c.lineTo(66, 59); c.stroke();
      for (const [x, y] of [[39, 66], [61, 60]]) { c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); } },
    podcasts: c => { base(c, '#7a3cff'); MX.box(c, 40, 20, 20, 38, 10, '#fff'); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(50, 46, 20, 0, Math.PI); c.stroke(); c.beginPath(); c.moveTo(50, 66); c.lineTo(50, 80); c.stroke(); },
    news: c => { base(c, '#d7263d'); MX.box(c, 20, 26, 60, 48, 5, '#fff'); c.fillStyle = '#d7263d'; c.fillRect(28, 34, 44, 8); c.globalAlpha = .5; c.fillRect(28, 48, 20, 18); c.globalAlpha = 1; c.fillStyle = '#999'; for (const [y, w] of [[48, 20], [56, 20], [64, 14]]) c.fillRect(52, y, w, 4); },
    shop: c => { base(c, '#f5c542'); c.beginPath(); c.moveTo(26, 38); c.lineTo(74, 38); c.lineTo(69, 76); c.lineTo(31, 76); c.closePath(); c.fillStyle = '#111'; c.fill(); c.beginPath(); c.arc(50, 32, 12, Math.PI, 0); c.lineWidth = 6; c.strokeStyle = '#111'; c.stroke(); },
  };
  for (const k in ICON) { S.ICONS[k] = (c, T) => { c.save(); c.scale(.64, .64); ICON[k](c, T); c.restore(); }; S.APPS[k] = NAMES[k]; }

  // ---------- Mitteilungen von rechts (quelle szos notif, gezeichnet mit SzApps.notif) ----------
  // o: T, items [{app, appName, title, sub, time, s, e, badge}], x (links; Standard rechts bündig), y (oben), w, h, gap, ts (Titelgröße), ss (Untertitel)
  function toasts(c, t, o = {}) { const T = Td(o.T), w = o.w || 620, ts = o.ts || 30, ss = o.ss || Math.round(ts * .62), h = o.h || Math.round(ts * 2.2 + (o.items || []).some(n => n.sub) * ss * 1.7 + 50), gap = o.gap || 16, x = o.x != null ? o.x : W - w - 24;
    let y = o.y || 50;
    for (const n of (o.items || [])) { const p = clamp((t - (n.s || 0)) / .45), out = n.e != null ? clamp((t - n.e) / .35) : 0; if (p <= 0) continue; const slot = ease(clamp(p * 1.6)) * (1 - ease(out));
      if (out < 1) { const dx = (1 - eob(p)) * (w + 60) + ease(out) * (w + 60); c.save(); c.globalAlpha *= clamp(p * 3) * (1 - out); c.translate(dx, 0);
        const hh = n.sub ? h : h - ss * 1.7; S.notif(c, x, y, w, hh, { T, ts, ty: Math.round(ts * 1.1 + 52), ss, sy: Math.round(ss * 1.5 + 8), ...n });
        if (n.badge) { c.beginPath(); c.arc(x + 46, y + 18, 13, 0, 7); c.fillStyle = alOf(T); c.fill(); MX.text(c, String(n.badge), x + 46, y + 19, FU(700, 14), '#fff', 'center', 'middle'); }
        c.restore(); y += ((n.sub ? h : h - ss * 1.7) + gap) * slot; } }
    return y; }

  // ---------- Mauszeiger, Pfad, Seil aus Klicks ----------
  const curPath = (c, s) => { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 17 * s); c.lineTo(4.2 * s, 13 * s); c.lineTo(7.2 * s, 19.5 * s); c.lineTo(9.6 * s, 18.4 * s); c.lineTo(6.6 * s, 12 * s); c.lineTo(12 * s, 12 * s); c.closePath(); };
  const handPath = c => { c.beginPath(); c.moveTo(4, 0); c.quadraticCurveTo(7, -2, 8, 1); c.lineTo(8, 9); c.quadraticCurveTo(10, 7, 12, 9); c.quadraticCurveTo(14, 8, 15.5, 10); c.quadraticCurveTo(18, 9, 18.5, 12); c.lineTo(18.5, 19);
    c.quadraticCurveTo(18, 25, 14, 27); c.lineTo(7, 27); c.quadraticCurveTo(4, 24, 1, 18); c.quadraticCurveTo(-1, 14, 2, 14); c.lineTo(4, 16); c.closePath(); };
  // o: s (Größe), rot, fill, stroke, anchor 'tip'|'mid', hand (Zeigehand), press 0..1, click 0..1 (Ring in o.ring), alpha
  function pointer(c, x, y, o = {}) { const s = o.s || 1.4, pr = o.press || 0; c.save(); c.globalAlpha *= o.alpha == null ? 1 : o.alpha; c.translate(x, y);
    if (o.click > 0 && o.click < 1) { c.beginPath(); c.arc(0, 0, 8 + 46 * eout(o.click), 0, 7); c.lineWidth = 3 * (1 - o.click) + .5; c.strokeStyle = o.ring || GRN; c.stroke(); }
    c.rotate(o.rot || 0); if (o.anchor === 'mid') c.translate(-4 * s, -9 * s);
    if (o.hand) { c.scale(s * (1 - pr * .12), s * (1 - pr * .12)); handPath(c); c.lineWidth = 1.4; } else { const k = 1 - pr * .12; c.scale(k, k); curPath(c, s); c.lineWidth = 1.6 * s; }
    if (o.shadow !== false) { c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 6; c.shadowOffsetY = 2; }
    c.fillStyle = o.fill || '#fff'; c.fill(); c.shadowColor = 'transparent'; c.strokeStyle = o.stroke || '#000'; c.lineJoin = 'round'; c.stroke(); c.restore(); }
  // Zeigerpfad: keys [[t, x, y], …] (weich dazwischen), clicks [t, …] → [x, y, press, click]
  function move(keys, t, clicks = []) { let k = 0; for (let i = 0; i < keys.length; i++) if (keys[i][0] <= t) k = i; const a = keys[k], b = keys[Math.min(k + 1, keys.length - 1)];
    const u = b === a || b[0] <= a[0] ? 0 : ease(clamp((t - a[0]) / (b[0] - a[0]))); let press = 0, click = 0;
    for (const ct of clicks) { press = Math.max(press, 1 - clamp(Math.abs(t - ct) / .12)); if (t >= ct && t < ct + .5) click = (t - ct) / .5; }
    return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), press, click]; }
  function bez(p0, p1, p2, p3, n = 120) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return o; }
  function along(pts, u) { let tot = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(L); tot += L; }
    let d = clamp(u) * tot, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; } const a = pts[i], b = pts[i + 1] || pts[i], v = seg[i] ? d / seg[i] : 0; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v), Math.atan2(b[1] - a[1], b[0] - a[0])]; }
  // Seil: pts Polylinie, step Abstand, phase (Laufen entlang des Seils), prog sichtbare Länge 0..1, wob Zappeln, cols Zeigerfarben, s Größe, a Deckkraft
  function rope(c, pts, o = {}) { const T = Td(o.T), s = o.s || 1.6, step = o.step || 16, cols = o.cols || [fgOf(T), hiOf(T)], stroke = o.stroke || '#000', phase = o.phase || 0, wob = o.wob == null ? .5 : o.wob, t = o.t || 0;
    let total = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(L); total += L; }
    const maxL = total * clamp(o.prog == null ? 1 : o.prog); let n = 0, acc = 0, i = 0; c.save(); c.globalAlpha *= o.a == null ? 1 : o.a;
    for (let d = ((phase % step) + step) % step; d <= maxL; d += step) { while (i < seg.length - 1 && acc + seg[i] < d) { acc += seg[i]; i++; }
      const u = seg[i] ? (d - acc) / seg[i] : 0, [x0, y0] = pts[i], [x1, y1] = pts[i + 1] || pts[i], idx = Math.floor((d - phase) / step);
      pointer(c, lerp(x0, x1, u), lerp(y0, y1, u), { s, rot: Math.atan2(y1 - y0, x1 - x0) + Math.PI * .75 + Math.sin(idx * 1.1 + t * 6) * wob, fill: cols[((idx % cols.length) + cols.length) % cols.length], stroke, anchor: 'mid', shadow: false }); n++; }
    c.restore(); return n; }

  // ---------- Augen, Dollar, LED-Visier ----------
  // o: look [-1..1, -1..1], iris (Standard Alarmrot), white, blink 0..1, lid (Lidfarbe für Lidschlag-Rand)
  function eye(c, x, y, s, o = {}) { const T = Td(o.T), op = 1 - clamp(o.blink || 0), look = o.look || [0, 0]; c.save(); c.translate(x, y);
    c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * .8 * op, s, 0); c.quadraticCurveTo(0, s * .8 * op, -s, 0); c.closePath(); c.fillStyle = o.white || '#ffe9ec'; c.fill();
    if (op > .05) { c.clip(); const lx = clamp(look[0], -1, 1) * s * .42, ly = clamp(look[1], -1, 1) * s * .22; c.beginPath(); c.arc(lx, ly, s * .38, 0, 7); c.fillStyle = o.iris || alOf(T); c.fill();
      c.beginPath(); c.arc(lx, ly, s * .16, 0, 7); c.fillStyle = '#000'; c.fill(); c.beginPath(); c.arc(lx + s * .1, ly - s * .1, s * .06, 0, 7); c.fillStyle = '#fff'; c.fill(); }
    c.restore(); }
  const lookAt = (x, y, tx, ty, r = 420) => [clamp((tx - x) / r, -1, 1), clamp((ty - y) / r, -1, 1)];
  // o: rot, look, col (Standard Alarmrot), paper, flip (±1), sign ('$')
  function dollar(c, x, y, s, o = {}) { const T = Td(o.T), col = o.col || alOf(T), flip = o.flip || 1; c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(s * flip, s);
    MX.box(c, -60, -28, 120, 56, 4, o.paper || MX.mix('#000000', col, .1), col, 2.5); MX.box(c, -54, -22, 108, 44, 2, null, col, 1);
    c.font = FM(700, 22); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.sign || '$', -42, 0); c.fillText(o.sign || '$', 42, 0);
    c.beginPath(); c.moveTo(-20, 14); c.lineTo(0, -20); c.lineTo(20, 14); c.closePath(); c.strokeStyle = col; c.lineWidth = 1.6; c.stroke();
    c.scale(1 / flip, 1); eye(c, 0, 2, 13, { T, look: o.look, iris: col, blink: o.blink }); c.restore(); }
  // LED-Visier: o.look (-1..1), col, glyph 'eyes'|'x'|'blink'|'heart', glow
  function ledEyes(c, x, y, w, h, o = {}) { const T = Td(o.T), col = o.col || alOf(T), cols = 22, rows = 6, cw = w / cols, ch = h / rows, g = o.glyph || 'eyes', look = o.look || 0;
    c.save(); c.shadowColor = col; c.shadowBlur = o.glow == null ? 14 : o.glow; c.fillStyle = col;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { let on = false; const m = q % 11;
      if (g === 'eyes') { const e = cx => Math.hypot((q - cx - look * 2) / 2.6, (r - 2.5) / 1.6) < 1.05; on = e(5.5) || e(16.5); }
      else if (g === 'blink') on = r === 3 && (Math.abs(q - 5.5 - look * 2) < 2.8 || Math.abs(q - 16.5 - look * 2) < 2.8);
      else if (g === 'x') on = Math.abs(m - 5 - (r - 2.5) * 1.6) < 1 || Math.abs(m - 5 + (r - 2.5) * 1.6) < 1;
      else if (g === 'heart') { const u = (m - 5) / 4.2, v = (2.2 - r) / 2.6; on = Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v < 0; }
      if (on) c.fillRect(x + q * cw + 1, y + r * ch + 1, cw - 2, ch - 2); }
    c.restore(); }

  // ---------- Terminal ----------
  // getippte Zeilen: rows [{text, at, cps, col, out (sofort), a, w}], o: size, lh (Faktor), col, caret, T → { y, caret:[x, y] }
  function shell(c, x, y, rows, t, o = {}) { const T = Td(o.T), size = o.size || 22, col = o.col || fgOf(T); c.save(); c.textBaseline = 'middle'; c.textAlign = 'left'; let yy = y, last = null;
    for (const L of rows) { if (t < L.at) break; const s = String(L.text), n = L.out ? s.length : Math.min(s.length, Math.floor((t - L.at) * (L.cps || 34)));
      c.font = FM(L.w || 600, L.size || size); c.fillStyle = L.col || col; c.globalAlpha = L.a == null ? 1 : L.a; c.fillText(s.slice(0, n), x, yy); last = [x + c.measureText(s.slice(0, n)).width, yy, n < s.length, L.size || size]; yy += (L.size || size) * (o.lh || 1.5); }
    if (o.caret !== false && last && (Math.floor(t * 2.2) % 2 === 0 || last[2])) { c.globalAlpha = 1; c.fillStyle = col; c.fillRect(last[0] + 3, last[1] - last[3] * .55, last[3] * .58, last[3] * 1.1); }
    c.restore(); return { y: yy, caret: last }; }
  // Log-Zeilen im Rechteck r = {x,y,w,h}: rows [{s, text, col, w}] erscheinen bei s und schieben nach oben
  function log(c, r, rows, t, o = {}) { const T = Td(o.T), size = o.size || 20, lh = o.lh || size * 1.5; c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
    const vis = rows.filter(q => t >= q.s), n = Math.floor((r.h - size) / lh), from = Math.max(0, vis.length - n);
    vis.slice(from).forEach((q, i) => { c.globalAlpha = sst(q.s, q.s + .08, t); MX.text(c, q.text, r.x + (o.pad == null ? 18 : o.pad), r.y + size * 1.3 + i * lh, FM(q.w || 400, size), q.col || T.ink2, 'left', 'alphabetic'); });
    c.restore(); return vis.length; }
  // große Mono-Liedzeile (MX.flow), glitch 0..1 = Farbversatz Alarm/Cyan; o: size, weight, col, hi, dim, maxW, lh, align, mode ('type'), T
  function big(c, words, x, y, t, o = {}) { const T = Td(o.T), sz = o.size || 56, font = FM(o.weight || 700, sz), lh = o.lh || sz * 1.22, maxW = o.maxW || 1600, mode = o.mode || 'type';
    if (o.glitch > 0) { c.save(); c.globalAlpha *= .55 * o.glitch; c.globalCompositeOperation = 'lighter'; const d = 4 + 4 * o.glitch;
      MX.flow(c, words, x - d, y, t, { font, col: alOf(T), maxW, lh, align: o.align, mode }); MX.flow(c, words, x + d, y, t, { font, col: MX.mix(fgOf(T), '#00ffff', .45), maxW, lh, align: o.align, mode }); c.restore(); }
    return MX.flow(c, words, x, y, t, { font, col: o.col || hiOf(T), dim: o.dim || null, maxW, lh, align: o.align, mode, hi: o.hi === undefined ? fgOf(T) : o.hi, lead: .05 }); }
  // ganzes Terminal-Fenster. o: T, A, x y w h, title, app ('term'), rows (Log [{s, text, col}]), prompt, cmd, line (Liedzeile), size (Liedzeile, 60),
  //   echo (Verzögerung in s für die Ausgabe, null = keine), glitch (Zahl oder (t) => Zahl), win (weitere Fenster-Optionen) → Inhaltsrechteck
  function terminal(c, t, o = {}) { const T = Td(o.T), A = MX.audioOr(o.A), x = o.x == null ? 120 : o.x, y = o.y == null ? 90 : o.y, w = o.w || 1680, h = o.h || 820;
    const r = S.win(c, x, y, w, h, { T, app: o.app || 'term', title: o.title || 'sz-sh — ~/selbst', ...(o.win || {}) }); c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
    const size = o.size || 60, logH = o.rows && o.rows.length ? (o.logH || Math.min(r.h * .42, 260)) : 0, small = o.logSize || 22;
    if (logH) log(c, { x: r.x + 10, y: r.y + 10, w: r.w - 20, h: logH }, o.rows, t, { T, size: small });
    const py = r.y + logH + 30 + size, px = r.x + 36, pr = o.prompt == null ? (T.name || 'gl1tch').toLowerCase().replace(/[^a-z0-9]/g, '') + '@sz:~$' : o.prompt;
    c.font = FM(500, Math.round(size * .55)); MX.text(c, pr + ' ' + (o.cmd == null ? 'echo' : o.cmd), px, py - size * .9, FM(500, Math.round(size * .55)), T.ink3);
    const L = o.line, gl = typeof o.glitch === 'function' ? o.glitch(t) : o.glitch == null ? A.pulse(t, .12) * .7 : o.glitch;
    let lay = null; if (L) { lay = big(c, L.words, px, py + size * .35, t, { T, size, maxW: r.w - 80, glitch: gl, col: o.echo != null ? T.ink2 : undefined, weight: o.echo != null ? 400 : 700 });
      if (o.caret !== false && t >= L.s - .3 && (t < L.e || Math.floor(t * 2.2) % 2 === 0)) { let cx = px, cy = py + size * .35; c.font = FM(o.echo != null ? 400 : 700, size);
        for (const it of lay.items) { if (t < it.s - .05) break; const n = Math.ceil(it.w.length * lin(it.s - .05, Math.max(it.s + .05, Math.min(it.e, it.s + .35)), t)); cx = px + it.x + c.measureText(it.w.slice(0, n)).width; cy = py + size * .35 + it.y; }
        c.fillStyle = fgOf(T); c.fillRect(cx + 4, cy - size * .8, size * .5, size * .95); }
      if (o.echo != null) { const d = o.echo, E = { ...L, s: L.s + d, e: L.e + d, words: L.words.map(q => ({ ...q, s: q.s + d, e: q.e + d })) }, ey = py + size * .35 + lay.height + size * .4;
        MX.text(c, '>', px, ey, FM(500, Math.round(size * .55)), T.ink3); big(c, E.words, px + size * .6, ey, t, { T, size, maxW: r.w - 80 - size * .6, glitch: .4 + gl }); } }
    c.restore(); return r; }
  // laufender Speicherauszug; o: col, size, seed, speed
  function hexdump(c, t, x, y, w, h, o = {}) { const T = Td(o.T), size = o.size || 15, lh = size * 1.45, rows = Math.ceil(h / lh) + 1, sp = o.speed || 3, off = (t * sp) % 1, b0 = Math.floor(t * sp);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.font = FM(500, size); c.fillStyle = o.col || MX.rgba(fgOf(T), .16); c.textBaseline = 'top'; c.textAlign = 'left';
    for (let r = 0; r < rows; r++) { const n = b0 + r; let s = (0x10ce10 + n * 16).toString(16).padStart(8, '0') + '  '; for (let i = 0; i < 16; i++) s += Math.floor(h2(n * 16 + i, o.seed || 0) * 256).toString(16).padStart(2, '0') + (i === 7 ? '  ' : ' ');
      c.fillText(s, x + 8, y + (r - off) * lh); }
    c.restore(); }
  // Liedzeile in eine Code-Schablone: '{}' der Reihe nach mit Wörtern (ohne Satzzeichen); passt die Anzahl nicht: log({a}, {b}, …);
  const bare = w => String(w).replace(/[^\p{L}\p{N}\-’']/gu, '');
  function code(tpl, words) { const ws = words.map(q => bare(q.w || q)); const n = ((tpl || '').match(/\{\}/g) || []).length;
    if (!tpl || n !== ws.length) return 'log(' + ws.map(q => '{' + q + '}').join(', ') + ');'; let i = 0; return tpl.replace(/\{\}/g, () => '{' + ws[i++] + '}'); }
  // Code-Untertitel: Editorleiste (Gl1tch-„peek“) mit Zeilennummer; Wörter der Zeile erscheinen im Takt in {…}, das gesungene ist hinterlegt.
  // o: T, line, tpl (Schablone mit {}), ln (Zeilennummer), file, x, y, w, h, size (40), a, tab (Dateireiter zeigen)
  function codeSub(c, t, o = {}) { const T = Td(o.T), L = o.line; if (!L) return; const size = o.size || 40, w = o.w || 1500, h = o.h || Math.round(size * 1.9 + (o.tab === false ? 0 : 30)), x = o.x == null ? (W - w) / 2 : o.x, y = o.y == null ? H - h - 34 : o.y;
    const a = (o.a == null ? 1 : o.a) * sst(L.s - .45, L.s - .2, t) * (1 - sst(L.e + .6, L.e + 1, t)); if (a <= 0) return; const f = fgOf(T);
    c.save(); c.globalAlpha *= a; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 30; MX.box(c, x, y, w, h, 10, MX.rgba(T.bg || '#050806', .96)); c.shadowColor = 'transparent'; MX.box(c, x + .5, y + .5, w - 1, h - 1, 10, null, MX.rgba(f, .35), 1.5);
    let ty = y; if (o.tab !== false) { c.fillStyle = T.tb || '#0d1712'; MX.rr(c, x + 1, y + 1, w - 2, 29, 9); c.fill(); MX.text(c, o.file || 'selbst.sz', x + 18, y + 16, FM(500, 15), T.ink3, 'left', 'middle'); MX.text(c, 'SZ Code', x + w - 18, y + 16, FM(500, 15), T.ink4 || T.ink3, 'right', 'middle'); ty += 30; }
    const by = ty + (h - (ty - y)) / 2 + size * .36, gx = x + 18 + size * 1.7; c.fillStyle = MX.rgba(f, .08); c.fillRect(x + 1, ty, gx - x - 12, h - (ty - y) - 1);
    MX.text(c, String(o.ln == null ? 1 : o.ln), gx - 22, by, FM(500, Math.round(size * .7)), T.ink3, 'right');
    // Schablone in Stücke: Text und {Wort}-Stellen in Reihenfolge der Wörter
    const src = code(o.tpl, L.words), parts = []; let wi = 0; src.replace(/\{([^}]*)\}|[^{]+/g, (m, wd) => { if (wd != null) { parts.push({ w: L.words[Math.min(wi, L.words.length - 1)], txt: wd }); wi++; } else parts.push({ txt: m }); return m; });
    c.font = FM(600, size); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; let px = gx + 4, cx = px, done = true; const maxX = x + w - 20;
    for (const pt of parts) { if (px > maxX) break;
      if (!pt.w) { if (!done) break; const s0 = pt.txt; c.fillStyle = /^\s*\/\//.test(s0) ? T.ink4 : T.ink3; c.fillText(s0, px, by); px += c.measureText(s0).width; cx = px; continue; }
      const q = pt.w, on = t >= q.s - .04; if (!on) { done = false; break; } const n = Math.ceil(pt.txt.length * lin(q.s - .04, Math.max(q.s + .05, Math.min(q.e, q.s + .3)), t)), s1 = '{' + pt.txt.slice(0, n) + (n >= pt.txt.length ? '}' : '');
      const bw = c.measureText(s1).width, sung = t < q.e + .05; if (sung) { c.fillStyle = MX.rgba(f, .22); c.fillRect(px - 3, by - size * .86, bw + 6, size * 1.12); }
      c.fillStyle = T.ink3; c.fillText('{', px, by); c.fillStyle = sung ? hiOf(T) : f; c.fillText(s1.slice(1).replace(/}$/, ''), px + c.measureText('{').width, by); if (n >= pt.txt.length) { c.fillStyle = T.ink3; c.fillText('}', px + bw - c.measureText('}').width, by); }
      px += bw; cx = px; if (n < pt.txt.length) { done = false; break; } }
    if (Math.floor(t * 2.2) % 2 === 0 || !done) { c.fillStyle = f; c.fillRect(cx + 2, by - size * .8, 3, size * 1.02); }
    c.restore(); }

  // ---------- Röhrenmonitor ----------
  // draw(o2, w, h) zeichnet den Bildinhalt (eigene Leinwand, Ursprung 0,0); o: on 0..1, off 0..1, bezel (Rahmen), stand (Fuß, true|Höhe), tint (Leuchten beim Einschalten), scan, screen, T
  function crt(c, x, y, w, h, draw, o = {}) { const T = Td(o.T), on = o.on == null ? 1 : o.on, off = o.off || 0, tint = o.tint || fgOf(T); w = Math.round(w); h = Math.round(h);
    if (o.bezel !== false) { c.save(); MX.rr(c, x - 34, y - 34, w + 68, h + 68, 46); const g = c.createLinearGradient(0, y - 34, 0, y + h + 34); g.addColorStop(0, MX.mix('#1c1f1d', tint, .04)); g.addColorStop(1, '#0b0d0c'); c.fillStyle = g; c.fill(); c.lineWidth = 2; c.strokeStyle = MX.mix('#2b302d', tint, .08); c.stroke();
      MX.box(c, x + w / 2 - 6 + w * .44, y + h + 12, 12, 6, 3, on > .5 && off < .5 ? tint : '#222'); if (o.stand) { c.fillStyle = '#0d0f0e'; c.fillRect(x + w / 2 - w * .16, y + h + 34, w * .32, o.stand === true ? 60 : o.stand); } c.restore(); }
    const [oc, ox] = MX.off('szos.crt', w, h); ox.fillStyle = o.screen || MX.mix('#010402', tint, .02); ox.fillRect(0, 0, w, h); if (draw) { ox.save(); draw(ox, w, h); ox.restore(); }
    ox.fillStyle = `rgba(0,0,0,${o.scan == null ? .22 : o.scan})`; for (let yy = 0; yy < h; yy += 3) ox.fillRect(0, yy, w, 1);
    const vg = ox.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, h * .85); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); ox.fillStyle = vg; ox.fillRect(0, 0, w, h);
    c.save(); MX.rr(c, x, y, w, h, 28); c.clip(); c.fillStyle = '#000'; c.fillRect(x, y, w, h); let sx = 1, sy = 1;
    if (on < 1) { sy = on < .5 ? .004 : lerp(.004, 1, ease((on - .5) / .5)); sx = on < .5 ? lerp(0, 1, ease(on / .5)) : 1; }
    if (off > 0) { sy = off < .45 ? lerp(1, .004, ease(off / .45)) : .004; sx = off < .45 ? 1 : lerp(1, .006, ease(clamp((off - .45) / .4))); if (off >= .9) sx = sy = 0; }
    if (on > 0 && sx > 0) { c.translate(x + w / 2, y + h / 2); c.scale(sx, sy); if (sy < .05) { c.fillStyle = MX.mix(tint, '#FFFFFF', .85); c.shadowColor = tint; c.shadowBlur = 40; c.fillRect(-w / 2, -h / 2, w, h); } else c.drawImage(oc, -w / 2, -h / 2); }
    c.restore(); c.save(); MX.rr(c, x, y, w, h, 28); c.clip(); const gg = c.createLinearGradient(x, y, x + w * .4, y + h * .6); gg.addColorStop(0, 'rgba(255,255,255,.07)'); gg.addColorStop(.5, 'rgba(255,255,255,0)'); c.fillStyle = gg; c.fillRect(x, y, w, h); c.restore(); }

  // ---------- Sicherheitshinweis ----------
  // o: k (Deckkraft), T, col (Alarmrot), title, tag, code ('CVE-10'), score (0..10), label ('CVSS'), rows [[Feld, Wert], …] (Wert in Zeile 0 rot), scale, rot, h
  function advisory(c, x, y, w, t, o = {}) { const T = Td(o.T), red = o.col || alOf(T), h = o.h || 430, k = o.k == null ? 1 : o.k; if (k <= 0) return; const hiR = MX.mix(red, '#FFFFFF', .85), dimR = MX.mix(red, '#FFFFFF', .45);
    c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(o.scale || 1, o.scale || 1); c.globalAlpha *= k;
    c.shadowColor = red; c.shadowBlur = 30; MX.rr(c, -w / 2, -h / 2, w, h, 18); c.fillStyle = MX.mix('#000000', red, .08); c.fill(); c.shadowBlur = 0; c.lineWidth = 3; c.strokeStyle = red; c.stroke();
    c.fillStyle = red; MX.rr(c, -w / 2, -h / 2, w, 64, 18); c.fill(); c.fillRect(-w / 2, -h / 2 + 40, w, 24);
    MX.text(c, '⚠  ' + (o.title || 'SICHERHEITSHINWEIS'), -w / 2 + 28, -h / 2 + 33, FU(800, 26), '#fff', 'left', 'middle'); MX.text(c, o.tag || 'SZ-OS SELF-SCAN', w / 2 - 28, -h / 2 + 33, FM(700, 18), 'rgba(255,255,255,.85)', 'right', 'middle');
    const cd = o.code || 'CVE-10'; c.font = FU(900, 96); const cs = Math.min(96, 96 * (w - 300) / Math.max(1, c.measureText(cd).width)); MX.text(c, cd, -w / 2 + 28, -h / 2 + 130, FU(900, cs), '#fff', 'left', 'middle');
    const sc = o.score == null ? 10 : o.score, cx = w / 2 - 110, cy = -h / 2 + 150, R = 74; c.lineWidth = 14; c.strokeStyle = MX.rgba(red, .25); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
    c.strokeStyle = red; c.beginPath(); c.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(sc / 10 * (o.fill == null ? 1 : o.fill))); c.stroke();
    MX.text(c, sc.toFixed(1).replace('.', ','), cx, cy - 6, FU(900, 46), '#fff', 'center', 'middle'); MX.text(c, o.label || 'CVSS', cx, cy + 32, FM(700, 15), dimR, 'center', 'middle');
    const rows = o.rows || [['Schweregrad', 'KRITISCH'], ['Komponente', 'Identität / Kernel'], ['Fundort', 'mein System'], ['', 'Status: aktiv · kein Patch']];
    rows.forEach(([a, b], i) => { const yy = -h / 2 + 238 + i * 44; if (a) MX.text(c, a, -w / 2 + 28, yy, FM(600, 19), dimR, 'left', 'middle'); c.font = FM(700, 21); MX.text(c, S.fit(c, String(b), w - (a ? 258 : 56)), -w / 2 + (a ? 230 : 28), yy, FM(700, 21), i === 0 ? red : hiR, 'left', 'middle'); });
    c.restore(); }

  // ---------- ASCII-Feuer (Doom-Feuer, einmal vorab simuliert) ----------
  const FIRE = { w: 96, h: 40, n: 96, frames: null }, FCH = ' .,:;-=+*#%@';
  function initFire() { const { w, h, n } = FIRE; let g = new Uint8Array(w * h); FIRE.frames = []; for (let x = 0; x < w; x++) g[(h - 1) * w + x] = 36; let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (let f = 0; f < n + 40; f++) { const ng = new Uint8Array(g); for (let x = 0; x < w; x++) for (let y = 1; y < h; y++) { const src = y * w + x, r = Math.floor(rnd() * 3), dst = src - w - r + 1, v = g[src] - (r & 1); if (dst >= 0) ng[dst] = Math.max(0, v); }
      for (let x = 0; x < w; x++) ng[(h - 1) * w + x] = 36; g = ng; if (f >= 40) FIRE.frames.push(g); } }
  const ramp = col => [MX.mix(col, '#000000', .45), col, MX.mix(col, '#ffd166', .5), MX.mix(col, '#FFFFFF', .55), '#fff3d6'];
  // o: heat 0..1 (Höhe), a, cols (Verlauf dunkel → hell) oder col (Verlauf daraus; Standard Alarmrot → Gelb), size
  function fire(c, t, x, y, w, h, o = {}) { const T = Td(o.T); if (!FIRE.frames) initFire(); const F = FIRE.frames[((Math.floor(t * 24) % FIRE.n) + FIRE.n) % FIRE.n], fw = FIRE.w, fh = FIRE.h, heat = o.heat == null ? 1 : o.heat, a = o.a == null ? 1 : o.a;
    const cols = o.cols || (o.col ? ramp(o.col) : ['#b3001a', alOf(T), '#ff7a2a', '#ffd166', '#fff3d6']), cw = w / fw, ch = h / fh, cut = Math.round(fh * (1 - heat)); let last = '';
    c.save(); c.font = FM(800, o.size || ch * 1.35); c.textBaseline = 'top'; c.textAlign = 'left';
    for (let yy = cut; yy < fh; yy++) for (let xx = 0; xx < fw; xx++) { const v = F[yy * fw + xx] - (1 - heat) * 10; if (v < 3) continue; const kk = clamp(v / 36), col = cols[Math.min(cols.length - 1, Math.floor(kk * cols.length))];
      if (col !== last) { c.fillStyle = col; last = col; } c.globalAlpha = a * (.55 + .45 * kk); c.fillText(FCH[Math.min(FCH.length - 1, Math.floor(kk * FCH.length))], x + xx * cw, y + yy * ch); }
    c.restore(); }
  // kleine ASCII-Flamme (Tropfenform), o: a, size, col
  function flame(c, cx, by, w, h, t, o = {}) { const T = Td(o.T), size = o.size || 18, rows = Math.round(h / size), st = Math.floor(t * 18), cols = o.col ? ramp(o.col) : ['#ff2a3c', '#ff7a2a', '#ffd166', '#fff3d6'], a = o.a == null ? 1 : o.a;
    c.save(); c.font = FM(800, size); c.textAlign = 'center'; c.textBaseline = 'bottom';
    for (let r = 0; r < rows; r++) { const u = r / rows, half = Math.sin(Math.PI * Math.pow(1 - u, .8)) * (1 - u * .35) * w / 2 * (.85 + .3 * h2(r, st)), n = Math.max(1, Math.round(half * 2 / (size * .62))), sway = Math.sin(t * 7 + u * 4) * u * w * .12;
      for (let i = 0; i < n; i++) { const k = (1 - u) * (1 - Math.abs(i - (n - 1) / 2) / (n / 2 + .5)); if (h2(i + r * 31, st) > .85 + k * .3) continue;
        c.globalAlpha = a * clamp(.35 + k); c.fillStyle = cols[Math.min(cols.length - 1, k > .7 ? cols.length - 1 : k > .5 ? cols.length - 2 : k > .3 ? 1 : 0)]; c.fillText(FCH[Math.min(FCH.length - 1, 3 + Math.floor(k * 9))], cx + sway + (i - (n - 1) / 2) * size * .62, by - r * size); } }
    c.restore(); }

  // ---------- Splitter (Voronoi-Zellen) ----------
  function shards(seed, n, w, h, o = {}) { const cx = o.cx == null ? w / 2 : o.cx, cy = o.cy == null ? h / 2 : o.cy, spread = o.spread || 1; return MX.memo(`szos.shards.${seed}.${n}.${w}.${h}.${cx}.${cy}.${spread}`, () => {
    const pts = []; for (let i = 0; i < n; i++) { const a = h2(i, seed) * Math.PI * 2, r = Math.pow(h2(i, seed + 1), .7) * Math.max(w, h) * .62 * spread; pts.push([clamp(cx + Math.cos(a) * r, 0, w), clamp(cy + Math.sin(a) * r, 0, h)]); }
    const cells = []; for (let i = 0; i < n; i++) { let poly = [[0, 0], [w, 0], [w, h], [0, h]]; const [px, py] = pts[i];
      for (let j = 0; j < n && poly.length >= 3; j++) { if (i === j) continue; const [qx, qy] = pts[j], mx = (px + qx) / 2, my = (py + qy) / 2, nx = qx - px, ny = qy - py, out = [];
        for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length], da = (A[0] - mx) * nx + (A[1] - my) * ny, db = (B[0] - mx) * nx + (B[1] - my) * ny;
          if (da <= 0) out.push(A); if ((da <= 0) !== (db <= 0)) { const u = da / (da - db); out.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]); } } poly = out; }
      if (poly.length < 3) continue; let gx = 0, gy = 0; poly.forEach(p => { gx += p[0]; gy += p[1]; }); cells.push({ poly, cx: gx / poly.length, cy: gy / poly.length, i, r1: h2(i, seed + 3), r2: h2(i, seed + 4), r3: h2(i, seed + 5) }); }
    return cells; }); }
  // Bild/Canvas in Splittern; p 0 = ganz, 1 = verstreut. o: spin, push, depth, tint(i) → Farbe|null, tintA, edge, fall, sc (Maßstab), alpha, after(c, cell, q)
  function drawShards(c, img, cells, ox, oy, p, o = {}) { const w = img.width, h = img.height, spin = o.spin == null ? 1.4 : o.spin, push = o.push == null ? 900 : o.push, depth = o.depth == null ? 1 : o.depth, sc = o.sc || 1, al = o.alpha == null ? 1 : o.alpha, edge = o.edge === undefined ? 'rgba(255,255,255,.5)' : o.edge, tinted = {};
    const getT = col => tinted[col] || (tinted[col] = (() => { const [tc, tx] = MX.off('szos.tint' + col + w + 'x' + h, w, h); tx.drawImage(img, 0, 0); tx.globalCompositeOperation = 'source-atop'; tx.globalAlpha = o.tintA == null ? .55 : o.tintA; tx.fillStyle = col; tx.fillRect(0, 0, w, h); return tc; })());
    for (const s of cells) { const dx = s.cx - w / 2, dy = s.cy - h / 2, d = Math.hypot(dx, dy) + 1, q = p * (.6 + s.r1 * .8);
      const tx = dx / d * push * q + (s.r2 - .5) * 120 * q, ty = dy / d * push * q * .7 + (o.fall || 0) * q * q * 700, rot = (s.r3 - .5) * spin * q * 2, z = 1 + depth * q * (s.r1 - .3);
      c.save(); c.globalAlpha *= al; c.translate(ox + s.cx * sc + tx, oy + s.cy * sc + ty); c.rotate(rot); c.scale(z * sc, z * sc); c.translate(-s.cx, -s.cy);
      c.beginPath(); s.poly.forEach((pt, k) => k ? c.lineTo(pt[0], pt[1]) : c.moveTo(pt[0], pt[1])); c.closePath(); c.save(); c.clip(); const tc = o.tint && o.tint(s.i); c.drawImage(tc ? getT(tc) : img, 0, 0); c.restore();
      if (edge && p > .002) { c.lineWidth = 1.5 / z; c.strokeStyle = edge; c.globalAlpha = clamp(p * 6) * .8 * al; c.stroke(); } if (o.after) { c.globalAlpha = al; o.after(c, s, q); } c.restore(); } }

  // ---------- EKG und Wellenform ----------
  const ecgY = u => { const f = ((u % 1) + 1) % 1; if (f < .40) return Math.sin(f * 30) * .02; if (f < .44) return -.12 * Math.sin((f - .40) / .04 * Math.PI); if (f < .47) return .25 * ((f - .44) / .03); if (f < .50) return .25 - 1.25 * ((f - .47) / .03);
    if (f < .53) return -1 + 1.3 * ((f - .50) / .03); if (f < .56) return .3 - .3 * ((f - .53) / .03); if (f < .72) return -.18 * Math.sin((f - .56) / .16 * Math.PI); return 0; };
  // o: col, speed, beats (Schläge auf der Breite), lw, flat 0..1, a, glow
  function ecg(c, x, y, w, h, t, o = {}) { const T = Td(o.T), col = o.col || fgOf(T), beats = o.beats || 3, sp = o.speed == null ? .9 : o.speed, flat = o.flat || 0; c.save(); c.globalAlpha *= o.a == null ? 1 : o.a; c.strokeStyle = col; c.lineWidth = o.lw || 3; c.lineJoin = 'round';
    c.shadowColor = col; c.shadowBlur = o.glow == null ? 14 : o.glow; c.beginPath(); for (let i = 0; i <= 260; i++) { const u = i / 260, v = ecgY(u * beats - t * sp) * (1 - flat), px = x + u * w, py = y - v * h / 2; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); c.restore(); }
  // Wellenform aus o.A (Seez.audio, rms); o: col, a, mode 'bars'|'line', step, fill, lw
  function wave(c, x, y, w, h, t0, t1, o = {}) { const T = Td(o.T), A = MX.audioOr(o.A), step = o.step || 4, n = Math.max(2, Math.floor(w / step)), col = o.col || fgOf(T); c.save(); c.globalAlpha *= o.a == null ? 1 : o.a; c.fillStyle = col; c.strokeStyle = col; c.lineWidth = o.lw || 2;
    if ((o.mode || 'bars') === 'bars') for (let i = 0; i < n; i++) { const v = A.rms(lerp(t0, t1, i / n)), hh = Math.max(2, v * h); c.fillRect(x + i * step, y - hh / 2, Math.max(1, step - 1.5), hh); }
    else { c.beginPath(); for (let i = 0; i <= n; i++) { const v = A.rms(lerp(t0, t1, i / n)); c[i ? 'lineTo' : 'moveTo'](x + i * w / n, y - v * h / 2); } for (let i = n; i >= 0; i--) c.lineTo(x + i * w / n, y + A.rms(lerp(t0, t1, i / n)) * h / 2); c.closePath(); if (o.fill) { c.fillStyle = o.fill; c.fill(); } c.stroke(); }
    c.restore(); }

  // ---------- ASCII-Figur ----------
  // ascii(img, o): Zeichenraster aus Sprite/Bild (gecacht je Bild und Spaltenzahl). Mit AsciiFigure (code-lyrics/ascii-figure.js) dessen prepare, sonst Ersatz.
  const AFC = new WeakMap(), RAMP = ' .:-=+*#%@';
  function ascii(img, o = {}) { if (!img) return null; const src = img.src && img.fw ? img.src : img, cols = o.cols || 70, key = cols + '|' + (o.rect || '') + '|' + (window.AsciiFigure ? 'af' : 'own');
    let m = AFC.get(src); if (!m) AFC.set(src, m = {}); if (m[key]) return m[key];
    const rect = o.rect || (img.fw ? [0, 0, img.fw, img.fh] : null);
    if (window.AsciiFigure) return m[key] = AsciiFigure.prepare(src, { cols, rect: rect || undefined, ...(o.prep || {}) });
    const [sx, sy, sw, sh] = rect || [0, 0, src.width, src.height], rows = Math.max(1, Math.round(cols * sh / sw * .6)), SS = 3, [cv, x] = MX.canvas(cols * SS, rows * SS); x.drawImage(src, sx, sy, sw, sh, 0, 0, cols * SS, rows * SS);
    const d = x.getImageData(0, 0, cols * SS, rows * SS).data, ch = new Uint16Array(cols * rows), kind = new Uint8Array(cols * rows), val = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { let A = 0, L = 0; for (let yy = 0; yy < SS; yy++) for (let xx = 0; xx < SS; xx++) { const i = ((r * SS + yy) * cols * SS + q * SS + xx) * 4, a = d[i + 3] / 255; A += a; L += a * (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; }
      A /= SS * SS; L /= SS * SS; const k = r * cols + q; if (A < .28) continue; val[k] = L / Math.max(A, .01); kind[k] = 1; }
    // Helligkeit je Figur normieren (dunkle Figurenbilder sollen genauso lesbar sein wie helle): 92-%-Wert = 1
    const ls = Array.from(val).filter((v, i) => kind[i]).sort((a, b) => a - b), top = Math.max(.15, ls[Math.floor(ls.length * .92)] || 1);
    for (let k = 0; k < val.length; k++) { if (!kind[k]) continue; const l = clamp(val[k] / top); kind[k] = l > .78 ? 3 : l > .28 ? 2 : 1; val[k] = .3 + l * .7; ch[k] = RAMP.charCodeAt(Math.min(RAMP.length - 1, 1 + Math.floor(l * (RAMP.length - 1.01)))); }
    return m[key] = { cols, rows, aspect: .6, ch, kind, val, own: true }; }
  // figure(c, t, o): o.img (Sprite/Bild) oder o.fig (aus ascii), x, y (Fußpunkt), h, cols, col, hi, body, glitch, jitter, mode/p (AsciiFigure-Modi), flip, alpha, anchor, T
  function figure(c, t, o = {}) { const T = Td(o.T), fig = o.fig || ascii(o.img, { cols: o.cols }); if (!fig) return null; const col = o.col || fgOf(T), hi = o.hi || hiOf(T);
    if (!fig.own && window.AsciiFigure) return AsciiFigure.draw(c, fig, { x: o.x == null ? W / 2 : o.x, y: o.y == null ? H : o.y, h: o.h || 900, anchor: o.anchor, color: col, hi, body: o.body || col, bodyAlpha: o.bodyAlpha, t, glitch: o.glitch || 0, jitter: o.jitter || 0, mode: o.mode, p: o.p, flip: o.flip, alpha: o.alpha, seed: o.seed });
    const Hh = o.h || 900, chH = Hh / fig.rows, chW = chH * fig.aspect, Ww = chW * fig.cols, x0 = (o.x == null ? W / 2 : o.x) - Ww / 2, y0 = (o.y == null ? H : o.y) - (o.anchor === 'center' ? Hh / 2 : o.anchor === 'top' ? 0 : Hh);
    const gl = o.glitch || 0, st = Math.floor(t * 24), p = o.p == null ? 1 : o.p, total = fig.cols * fig.rows, A0 = o.alpha == null ? 1 : o.alpha;
    c.save(); c.font = FM(700, chH * 1.02); c.textBaseline = 'top'; c.textAlign = 'left'; const passes = gl > .02 ? [[-1, '#00e5ff', .5 * gl], [1, alOf(T), .5 * gl], [0, null, 1]] : [[0, null, 1]];
    for (const [dx, tint, pa] of passes) { let last = ''; for (let r = 0; r < fig.rows; r++) { let off = 0; if (gl > 0) { const band = Math.floor(r / 3); if (h2(band, st >> 1) < gl * .45) off = (h2(band, st) - .5) * gl * Ww * .35; }
      for (let q = 0; q < fig.cols; q++) { const k = r * fig.cols + q, kd = fig.kind[k]; if (!kd) continue; if (o.mode === 'type' && k / total > p) continue;
        let g = String.fromCharCode(fig.ch[k]); if (o.jitter > 0 && h2(k, st) < o.jitter * .12) g = '01<>/\\|_-+=*#%@$&?!{}'[Math.floor(h2(k + 1, st) * 21)];
        const sty = tint || (kd === 3 ? hi : col); if (sty !== last) { c.fillStyle = sty; last = sty; } c.globalAlpha = (kd === 1 ? (o.bodyAlpha == null ? .45 : o.bodyAlpha) : Math.min(1, fig.val[k] + .15)) * A0 * pa;
        c.fillText(g, x0 + (o.flip ? fig.cols - 1 - q : q) * chW + off + dx * chW * .7 * gl, y0 + r * chH); } } }
    c.restore(); return { x: x0, y: y0, w: Ww, h: Hh, chW, chH }; }

  // ---------- Nachbearbeitung ----------
  function scan(c, a = .16, step = 4) { const s = MX.memo('szos.scan' + step, () => { const [cv, x] = MX.canvas(4, H); x.fillStyle = '#000'; for (let j = 0; j < H; j += step) x.fillRect(0, j, 4, step / 2); return cv; });
    c.save(); c.globalAlpha *= a; c.drawImage(s, 0, 0, W, H); c.restore(); }
  // o: scan (Stärke .16), grain (.06), vig (.55)
  function post(c, t, o = {}) { if (o.scan !== 0) scan(c, o.scan == null ? .16 : o.scan); if (o.grain !== 0) MX.grain(c, t, o.grain == null ? .06 : o.grain); if (o.vig !== 0) MX.vignette(c, o.vig == null ? .55 : o.vig); }
  // Halbton-Punkte um (cx, cy) im Radius R; o: col, step, a
  function halftone(c, cx, cy, R, o = {}) { const T = Td(o.T), step = o.step || 18; c.save(); c.globalAlpha *= o.a == null ? 1 : o.a; c.fillStyle = o.col || MX.rgba(alOf(T), .1);
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) { const r = (1 - Math.hypot(x - cx, y - cy) / R) * step * .5; if (r > .4) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } } c.restore(); }
  // Zeilen-Glitch: Streifen des fertigen Bildes versetzen (berücksichtigt die Skalierung der Leinwand, z. B. Galerie 0,5)
  function slices(c, t, amt, seed = 1, n = 7) { if (amt <= 0) return; const cv = c.canvas, k = cv.width / W, st = Math.floor(t * 18); c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < n; i++) { if (h2(i + st * 13, seed) > .55 + .4 * (1 - amt)) continue; const y = h2(i, st + seed) * H, hh = (8 + h2(i + 5, st) * 70) * amt, dx = (h2(i + 9, st) - .5) * 160 * amt;
      c.drawImage(cv, 0, y * k, cv.width, hh * k, dx * k, y * k, cv.width, hh * k); } c.restore(); }
  // Risse von (cx, cy): n Linien, Fortschritt p, Farbe col
  function cracks(c, cx, cy, n, p, col, seed = 3) { if (p <= 0 || n <= 0) return; const r = MX.U.rng(seed); c.save(); c.strokeStyle = col || '#fff'; c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const a0 = r() * Math.PI * 2, len = (260 + r() * 620) * p; let x = cx, y = cy, a = a0; c.lineWidth = Math.max(.6, 2.6 - i * .05); c.beginPath(); c.moveTo(x, y);
      for (let s = 0; s < 6; s++) { a += (r() - .5) * .7; x += Math.cos(a) * len / 6; y += Math.sin(a) * len / 6; c.lineTo(x, y); } c.stroke();
      c.globalAlpha = .35; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a0 + .4) * len * .4, cy + Math.sin(a0 + .4) * len * .4); c.stroke(); c.globalAlpha = 1; }
    c.fillStyle = col || '#fff'; c.beginPath(); c.arc(cx, cy, 5 * p, 0, 7); c.fill(); c.restore(); }
  const shake = (c, amt, t, seed = 0) => { if (amt <= 0) return; const st = Math.floor(t * 60); c.translate((h2(seed, st) - .5) * amt, (h2(seed + 1, st) - .5) * amt); };

  window.SzOS = { W, H, MONO, RED, GRN, theme, DOCK, APPS: NAMES, ICON_KEYS: Object.keys(ICON), toasts, pointer, move, bez, along, rope, eye, lookAt, dollar, ledEyes,
    shell, log, big, terminal, hexdump, code, bare, codeSub, crt, advisory, fire, flame, initFire, shards, drawShards, ecg, ecgY, wave, ascii, figure,
    scan, post, halftone, slices, cracks, shake, _T: Td };
})();
