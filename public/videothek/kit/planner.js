/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* planner.js — Grundbühne „Planer-Apps“ (braucht seez-core.js; für die SzApps-Optik medium-core.js + szapps.js; optional words.js für Stempel).
 *
 * Musikvideo-Konzept: eine Figur = ein Medium. Shift = Planer-Apps („Ein Leben als Projektplan, der nie fertig wird“).
 * Erfundene Seez-Apps, keine echten Logos:  Seezotion (Notizen/Wiki) · SeezCal (Kalender) · SeezDo (Aufgaben) · SeezTeam (Chat).
 * Regeln: Liedzeilen werden zu Einträgen (wörtlich); der Hook ist dieselbe Ansicht einen Schritt weiter (step).
 * Herkunft: BIC content_calendar (Monatsraster, „Leben“ gestrichen), AB notif_stack, TA read_chat – hier zusammengeführt.
 *
 * SEIT 23.11.2026 AUS SZAPPS (szapps.js, Shifts SZ OS aus mv5/shift): frame todo week month chat board notif appIcon zeichnen in der
 *   SzApps-Optik (Fenster mit Titelleiste, eigene App-Zeichen, runde Haken, SeezCal-Termine, SeezTeam-Zeilen, SZ-OS-Mitteilung), sobald
 *   medium-core.js + szapps.js geladen sind (Reihenfolge egal, geprüft wird beim Zeichnen). Signaturen und Optionen unverändert;
 *   ohne szapps.js greift die alte Optik (…L-Funktionen unten). THEME(ch, dark) liefert zusätzlich th.sz = SzApps.theme(ch, {}, dark);
 *   dark = true (Standard) ergibt den SzApps-Nachtmodus, dark = false Büroweiß wie im Video. Stempel nehmen weiter th.acc (Leitfarbe).
 *   Für neue Arbeit direkt SzApps nehmen (hook, week, learn, todo, team, board, caseFile, lock, os – reifer, mit Kamera und Personen).
 *   receipt genUI story mission split bleiben hier und nutzen nur die alten Themen-Schlüssel (bg panel line text dim acc).
 *
 * Alle Funktionen (c, t, o). Gemeinsame Optik über o.theme (Standard: THEME(Seez.CHAR.shift)).
 *   frame(c, t, {x,y,w,h, app, title, theme, active})   Fenster mit Seitenleiste der vier Apps → gibt Innenbereich {x,y,w,h} zurück
 *   todo(c, t, {…, items:[{text, s, done?, late?, tag?}], scroll})   Aufgabenliste, Haken bei done, „überfällig“ bei late
 *   week(c, t, {…, days, from, to, blocks:[{day, a, b, text, s, col?, strike?}] , now})   Wochenansicht mit Schichtblöcken
 *   month(c, t, {…, entries:[{day, text, s, col?}], strike:{day, at, text, replace, stamp}})   Monatsraster (BIC)
 *   chat(c, t, {…, title, msgs:[{from, text, s, me?, read?}]})   Team-Chat mit Tipp-Punkten vor jeder Nachricht
 *   board(c, t, {…, cols:[…], cards:[{text, s, col, moves:[[t, col]]}]})   Kanban, Karten wandern
 *   notif(c, t, {x, y, w, app, title, text, s, e})   Mitteilungsbanner
 */
(function (root) {
  'use strict';
  const S = root.Seez; if (!S) throw new Error('planner.js braucht seez-core.js');
  const { clamp, lerp, ease, eob, sst, h2, rr, txt, font, UI, MONO, rgba } = S;
  const W0 = 1920, H0 = 1080;
  const APPS = {
    seezotion: { name: 'Seezotion', glyph: 'N', hue: '#e8e4da' },
    seezcal: { name: 'SeezCal', glyph: '31', hue: '#ff6b5a' },
    seezdo: { name: 'SeezDo', glyph: '✓', hue: '#4fc06d' },
    seezteam: { name: 'SeezTeam', glyph: '#', hue: '#7d6bff' },
  };
  // Optik aus einer Figuren-Palette: hell (Büro) oder dunkel (Nachtschicht)
  // th.sz = passendes SzApps-Farbschema (Büroweiß bzw. Nachtmodus, Akzent aus der Figur), erst beim ersten Zugriff gebaut
  function THEME(ch = S.CHAR.shift, dark = true) {
    const th = dark ? { bg: '#0d131c', panel: '#141c28', side: '#0a0f16', line: '#243042', text: '#e8edf5', dim: '#7e8a9c', acc: ch.col, acc2: ch.acc || ch.col, done: '#4fc06d', late: '#ff5a4a' }
      : { bg: '#f6f4ef', panel: '#ffffff', side: '#ebe8e1', line: '#dcd8cf', text: '#1d2430', dim: '#8a8f98', acc: ch.acc || ch.col, acc2: ch.col, done: '#2f9e5a', late: '#d93a2b' };
    let sz = null; Object.defineProperty(th, 'sz', { enumerable: false, get: () => sz || (root.SzApps ? (sz = root.SzApps.theme(ch, {}, dark)) : null) }); return th;
  }
  const T0 = THEME();
  // ---------- Alte Optik (Rückfall, wenn szapps.js nicht geladen ist) ----------
  function appIconL(c, key, x, y, s, active, th) {
    const A = APPS[key]; rr(c, x, y, s, s, s * .26); c.fillStyle = active ? A.hue : rgba(A.hue, .22); c.fill();
    txt(c, A.glyph, x + s / 2, y + s / 2 + 1, font(s * (A.glyph.length > 1 ? .4 : .52), 800, UI), active ? '#10141a' : th.dim, 'center');
  }
  function frameL(c, t, o = {}) {
    const { x = 160, y = 90, w = 1600, h = 900, app = 'seezdo', title = '', theme: th = T0, enter = null, sub = '' } = o;
    const k = enter == null ? 1 : eob(clamp((t - enter) / .45));
    c.save(); c.translate(x + w / 2, y + h / 2); c.scale(lerp(.94, 1, k), lerp(.94, 1, k)); c.translate(-(x + w / 2), -(y + h / 2)); c.globalAlpha *= clamp(k * 1.5);
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 60; c.shadowOffsetY = 20; rr(c, x, y, w, h, 22); c.fillStyle = th.bg; c.fill(); c.shadowColor = 'transparent';
    c.save(); rr(c, x, y, w, h, 22); c.clip();
    c.fillStyle = th.side; c.fillRect(x, y, 96, h); ['seezotion', 'seezcal', 'seezdo', 'seezteam'].forEach((key, i) => appIconL(c, key, x + 24, y + 70 + i * 74, 48, key === app, th));
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + 26 + i * 20, y + 28, 7, 0, 6.283); c.fillStyle = ['#ff5f57', '#febc2e', '#28c840'][i]; c.fill(); }
    txt(c, APPS[app].name, x + 130, y + 44, font(18, 600), th.dim); txt(c, title, x + 130, y + 88, font(40, 800), th.text); if (sub) txt(c, sub, x + w - 40, y + 88, font(20, 600), th.dim, 'right');
    c.fillStyle = th.line; c.fillRect(x + 96, y + 124, w - 96, 2);
    c.restore(); c.restore();
    return { x: x + 130, y: y + 150, w: w - 170, h: h - 180, k };
  }
  function check(c, x, y, s, k, th, late) { rr(c, x, y, s, s, s * .28); c.lineWidth = 3; c.strokeStyle = late ? th.late : th.dim; c.stroke(); if (k <= 0) return; rr(c, x, y, s, s, s * .28); c.fillStyle = rgba(th.done, clamp(k)); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = s * .14; c.lineCap = 'round'; c.beginPath(); const p = clamp(k * 1.3); c.moveTo(x + s * .24, y + s * .52); c.lineTo(x + s * .43, y + s * .7); if (p > .4) c.lineTo(x + s * lerp(.43, .78, (p - .4) / .6), y + s * lerp(.7, .3, (p - .4) / .6)); c.stroke(); }
  // Aufgabenliste: items erscheinen bei s, Haken bei done, rote Markierung bei late (Zeit) – scroll in Zeilen
  function todoL(c, t, o = {}) {
    const { theme: th = T0, items = [], row = 86, scroll = 0, size = 30, stampText = null } = o; const R = o.inner || frameL(c, t, { app: 'seezdo', ...o });
    c.save(); c.beginPath(); c.rect(R.x - 20, R.y, R.w + 40, R.h); c.clip();
    items.forEach((it, i) => {
      const y = R.y + 20 + (i - scroll) * row; if (y < R.y - row || y > R.y + R.h) return; const a = eob(clamp((t - it.s) / .3)); if (t < it.s) return;
      c.save(); c.globalAlpha *= clamp(a * 1.4); c.translate((1 - a) * 40, 0);
      const dk = it.done != null ? clamp((t - it.done) / .25) : 0, late = it.late != null && t >= it.late && dk <= 0;
      // words: Liedzeile Wort für Wort eintippen (it.words = [{w, s}]), sonst ganzer Text
      if (it.words) it = { ...it, text: it.words.filter(w => t >= w.s - .03).map(w => w.w).join(' ') };
      rr(c, R.x, y, R.w, row - 14, 14); c.fillStyle = late ? rgba(th.late, .12) : th.panel; c.fill(); if (late) { c.strokeStyle = rgba(th.late, .7); c.lineWidth = 2; c.stroke(); }
      check(c, R.x + 22, y + (row - 14) / 2 - 17, 34, dk, th, late);
      c.font = font(size, 650); const tw = c.measureText(it.text).width; txt(c, it.text, R.x + 80, y + (row - 14) / 2, font(size, 650), dk > 0 ? th.dim : th.text);
      if (dk > 0) { c.strokeStyle = th.dim; c.lineWidth = 3; c.beginPath(); c.moveTo(R.x + 78, y + (row - 14) / 2); c.lineTo(R.x + 78 + Math.min(tw, R.w - 300) * ease(dk), y + (row - 14) / 2); c.stroke(); }
      const tag = late ? 'überfällig' : it.tag; if (tag) { c.font = font(18, 700); const ww = c.measureText(tag).width + 24; rr(c, R.x + R.w - ww - 20, y + (row - 14) / 2 - 16, ww, 32, 16); c.fillStyle = late ? th.late : rgba(th.acc, .18); c.fill(); txt(c, tag, R.x + R.w - ww / 2 - 20, y + (row - 14) / 2 + 1, font(18, 700), late ? '#fff' : th.acc, 'center'); }
      if (stampText && it.done != null && root.Words) root.Words.stamp(c, stampText, R.x + R.w - 130, y + (row - 14) / 2, 26, clamp((t - it.done) / .2), th.acc, -.08 + (h2(i, 4) - .5) * .1);
      c.restore();
    });
    c.restore(); return R;
  }
  // Wochenansicht: days = Spaltentitel, from/to = Stunden; blocks erscheinen bei s, strike = Zeit für Durchstreichen
  function weekL(c, t, o = {}) {
    const { theme: th = T0, days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], from = 4, to = 22, blocks = [], now = null, nowCol = null } = o; const R = o.inner || frameL(c, t, { app: 'seezcal', ...o });
    const cw = (R.w - 70) / days.length, hh = (R.h - 50) / (to - from), gx = R.x + 70, gy = R.y + 46;
    days.forEach((d, i) => txt(c, d, gx + i * cw + cw / 2, R.y + 18, font(22, 700), th.dim, 'center'));
    for (let hr = from; hr <= to; hr += 2) { const y = gy + (hr - from) * hh; c.fillStyle = th.line; c.fillRect(gx, y, cw * days.length, 1); txt(c, String(hr).padStart(2, '0') + ':00', R.x + 56, y, font(16, 600, MONO), th.dim, 'right'); }
    for (let i = 0; i <= days.length; i++) { c.fillStyle = th.line; c.fillRect(gx + i * cw, gy, 1, (to - from) * hh); }
    blocks.forEach((b, i) => {
      if (t < b.s) return; const k = eob(clamp((t - b.s) / .3)), x = gx + b.day * cw + 6, y = gy + (b.a - from) * hh + 3, h = (b.b - b.a) * hh - 6, col = b.col || th.acc;
      c.save(); c.translate(x + (cw - 12) / 2, y); c.scale(1, k); c.translate(-(x + (cw - 12) / 2), -y); rr(c, x, y, cw - 12, h, 10); c.fillStyle = rgba(col, .22); c.fill(); c.fillStyle = col; c.fillRect(x, y, 6, h);
      txt(c, b.text, x + 16, y + 22, font(Math.min(20, cw * .12), 750), th.text); if (b.sub) txt(c, b.sub, x + 16, y + 48, font(16, 600, MONO), th.dim);
      if (b.strike != null && t >= b.strike) { const u = ease(clamp((t - b.strike) / .3)); c.strokeStyle = th.late; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 10, y + 22); c.lineTo(x + 10 + (cw - 32) * u, y + 22); c.stroke(); }
      c.restore();
    });
    if (now) { const [d, hr] = now(t), x = gx + d * cw, y = gy + (hr - from) * hh; c.fillStyle = nowCol || th.late; c.fillRect(x, y - 1.5, cw, 3); c.beginPath(); c.arc(x, y, 7, 0, 6.283); c.fill(); }
    return R;
  }
  // Monatsraster (BIC content_calendar, verallgemeinert)
  function monthL(c, t, o = {}) {
    const { theme: th = T0, entries = [], strike = null, cols = 7, rows = 5, first = 1, label = '' } = o; const R = o.inner || frameL(c, t, { app: 'seezcal', ...o });
    const cw = R.w / cols, ch = (R.h - 40) / rows; ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].slice(0, cols).forEach((d, i) => txt(c, d, R.x + i * cw + 12, R.y + 12, font(18, 600), th.dim));
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const i = r * cols + q, x = R.x + q * cw, y = R.y + 36 + r * ch; rr(c, x + 4, y + 4, cw - 8, ch - 8, 10); c.fillStyle = th.panel; c.fill(); txt(c, String(i + first), x + 16, y + 22, font(15, 600), th.dim); }
    entries.forEach(e => { if (t < e.s) return; const i = e.day - first, x = R.x + (i % cols) * cw, y = R.y + 36 + Math.floor(i / cols) * ch, k = eob(clamp((t - e.s) / .18)); c.save(); c.globalAlpha *= k; rr(c, x + 12, y + 36, cw - 24, 34, 8); c.fillStyle = e.col || th.acc; c.fill(); txt(c, e.text, x + 20, y + 53, font(15, 700), '#111'); c.restore(); });
    if (strike) { const i = strike.day - first, x = R.x + (i % cols) * cw, y = R.y + 36 + Math.floor(i / cols) * ch, k = sst(strike.at - .05, strike.at + .25, t); rr(c, x + 12, y + 36, cw - 24, 34, 8); c.fillStyle = k < 1 ? '#fff' : th.acc; c.fill();
      if (k < 1) { txt(c, strike.text, x + 20, y + 53, font(15, 700), '#111'); c.strokeStyle = th.late; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 18, y + 53); c.lineTo(x + 18 + 70 * k, y + 53); c.stroke(); }
      else { txt(c, strike.replace, x + 20, y + 53, font(15, 700), '#111'); if (strike.stamp && root.Words) root.Words.stamp(c, strike.stamp, x + cw / 2, y + 92, 18, sst(strike.at + .25, strike.at + .5, t), th.late, -.1); } }
    return R;
  }
  // Team-Chat: Nachricht erscheint bei s (davor .6 s Tipp-Punkte), read = Zeit für „gelesen“
  function chatL(c, t, o = {}) {
    const { theme: th = T0, msgs = [], size = 28, avatars = {} } = o; const R = o.inner || frameL(c, t, { app: 'seezteam', ...o });
    const shown = msgs.filter(m => t >= m.s - .6); let y = R.y + R.h - 20; c.save(); c.beginPath(); c.rect(R.x - 20, R.y, R.w + 40, R.h); c.clip();
    for (let i = shown.length - 1; i >= 0; i--) {
      const m = shown[i], typing = t < m.s; c.font = font(size, 600); const lines = wrap(c, typing ? '•••' : m.text, R.w * .6), bh = lines.length * size * 1.3 + 30, bw = Math.max(...lines.map(l => c.measureText(l).width)) + 44;
      y -= bh + (m.me ? 16 : 44); const x = m.me ? R.x + R.w - bw : R.x + 70, k = eob(clamp((t - (m.s - .6)) / .25));
      c.save(); c.globalAlpha *= k; if (!m.me) { c.beginPath(); c.arc(R.x + 26, y + bh - 26, 24, 0, 6.283); c.fillStyle = avatars[m.from] || th.acc2; c.fill(); txt(c, (m.from || '?')[0], R.x + 26, y + bh - 25, font(22, 800), '#fff', 'center'); txt(c, m.from || '', x + 6, y - 18, font(18, 700), th.dim); }
      rr(c, x, y, bw, bh, 20); c.fillStyle = m.me ? th.acc : th.panel; c.fill();
      if (typing) { for (let d = 0; d < 3; d++) { c.beginPath(); c.arc(x + 22 + d * 18, y + bh / 2, 6, 0, 6.283); c.fillStyle = rgba(m.me ? '#000000' : th.text, .3 + .5 * (Math.floor(t * 6 + d) % 3 === 0)); c.fill(); } }
      else lines.forEach((l, j) => txt(c, l, x + 22, y + 15 + size * .65 + j * size * 1.3, font(size, 600), m.me ? '#141414' : th.text));
      if (m.me && m.read != null && t >= m.read) txt(c, 'gelesen', x + bw, y + bh + 16, font(16, 600), th.dim, 'right');
      c.restore(); if (y < R.y) break;
    }
    c.restore(); return R;
  }
  function wrap(c, s, maxW) { const out = []; let cur = ''; for (const w of s.split(' ')) { const n = cur ? cur + ' ' + w : w; if (c.measureText(n).width > maxW && cur) { out.push(cur); cur = w; } else cur = n; } out.push(cur); return out; }
  // Kanban: Karten erscheinen in Spalte 0 und wandern laut moves
  function boardL(c, t, o = {}) {
    const { theme: th = T0, cols = ['Offen', 'In Arbeit', 'Erledigt'], cards = [], size = 22 } = o; const R = o.inner || frameL(c, t, { app: 'seezotion', ...o });
    const cw = R.w / cols.length; cols.forEach((n, i) => { rr(c, R.x + i * cw + 8, R.y, cw - 16, R.h, 16); c.fillStyle = rgba(th.text, .04); c.fill(); txt(c, n, R.x + i * cw + 28, R.y + 30, font(22, 750), th.dim); });
    const slot = {}; cards.forEach((cd, i) => {
      if (t < cd.s) return; let col = 0, prev = 0, mt = -1; for (const [mtt, cc] of cd.moves || []) if (t >= mtt) { prev = col; col = cc; mt = mtt; }
      const idx = slot[col] = (slot[col] || 0) + 1, u = mt < 0 ? 1 : ease(clamp((t - mt) / .5)), cx = lerp(R.x + prev * cw, R.x + col * cw, u), cy = R.y + 56 + (idx - 1) * 100;
      const k = eob(clamp((t - cd.s) / .3)); c.save(); c.globalAlpha *= k; rr(c, cx + 22, cy, cw - 44, 86, 12); c.fillStyle = th.panel; c.fill(); c.fillStyle = cd.col || th.acc; c.fillRect(cx + 22, cy, 6, 86);
      c.font = font(size, 650); wrap(c, cd.text, cw - 90).slice(0, 2).forEach((l, j) => txt(c, l, cx + 42, cy + 30 + j * size * 1.3, font(size, 650), th.text)); c.restore();
    }); return R;
  }
  function notifL(c, t, o = {}) {
    const { x = 1360, y = 40, w = 520, app = 'seezcal', title = '', text = '', s = 0, e = 1e9, theme: th = T0 } = o; if (t < s || t > e + .4) return;
    const k = eob(clamp((t - s) / .35)) * (1 - ease(clamp((t - e) / .4))), A = APPS[app];
    c.save(); c.globalAlpha *= clamp(k * 1.3); c.translate(0, (1 - k) * -40); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 30; rr(c, x, y, w, 104, 22); c.fillStyle = rgba(th.panel, .96); c.fill(); c.shadowColor = 'transparent';
    appIconL(c, app, x + 18, y + 26, 52, true, th); txt(c, A.name.toUpperCase() + ' · jetzt', x + 88, y + 30, font(15, 700), th.dim); txt(c, title, x + 88, y + 56, font(22, 800), th.text); txt(c, text, x + 88, y + 82, font(19, 500), th.text); c.restore();
  }

  // ---------- SzApps-Optik: frame todo week month chat board notif appIcon zeichnen mit szapps.js (gleiche Signaturen wie oben) ----------
  const SZ = () => (root.SzApps && root.SzApps.calEvt) ? root.SzApps : null;
  const KEY = { seezotion: 'zotion', seezcal: 'cal', seezdo: 'do', seezteam: 'team' };
  // Farbschema: Planner.THEME liefert es als th.sz; selbst gebaute Themen (nur alte Schlüssel) bekommen eins aus acc/acc2/bg
  const szT = th => { const Z = SZ(); if (th && th.sz) return th.sz; if (!th) return Z.theme(S.CHAR.shift, {}, true);
    if (!th.__sz) Object.defineProperty(th, '__sz', { value: Z.theme({ name: '', col: th.acc || '#ffd23a', acc: th.acc2 || th.acc || '#2f62c8' }, {}, Z.lum(th.bg || '#000000') < .2), enumerable: false }); return th.__sz; };
  function appIconS(c, key, x, y, s, active, th) { c.save(); if (!active) c.globalAlpha *= .42; SZ().appIcon(c, KEY[key] || key, x, y, s, szT(th)); c.restore(); }
  // Fenster mit Titelleiste (SZ OS), App-Leiste links (vier Apps), Titel 40 px; Innenbereich wie bisher
  function frameS(c, t, o = {}) { const Z = SZ(), MX = root.MX, { x = 160, y = 90, w = 1600, h = 900, app = 'seezdo', title = '', theme: th = T0, enter = null, sub = '' } = o, T = szT(th), ak = KEY[app] || app;
    const k = enter == null ? 1 : eob(clamp((t - enter) / .45));
    c.save(); c.translate(x + w / 2, y + h / 2); c.scale(lerp(.94, 1, k), lerp(.94, 1, k)); c.translate(-(x + w / 2), -(y + h / 2)); c.globalAlpha *= clamp(k * 1.5);
    const r = Z.win(c, x, y, w, h, { T, app: ak, bg: T.white }); c.save(); Z.clipR(c, { x, y: r.y, w, h: r.h });
    c.fillStyle = T.side; c.fillRect(x, r.y, 96, r.h); Z.vline(c, x + 96, r.y, r.y + r.h, T.line);
    ['zotion', 'cal', 'do', 'team'].forEach((a, i) => { const iy = r.y + 24 + i * 74; if (a === ak) MX.box(c, x + 16, iy - 8, 64, 64, 16, T.sel); c.save(); if (a !== ak) c.globalAlpha *= .45; Z.appIcon(c, a, x + 24, iy, 48, T); c.restore(); });
    c.font = Z.F(700, 40, 'av'); Z.text(c, Z.fit(c, title, w - 200 - (sub ? 260 : 0)), x + 130, y + 88, Z.F(700, 40, 'av'), T.ink); if (sub) Z.text(c, sub, x + w - 40, y + 88, Z.F(500, 20), T.ink3, 'right');
    Z.hline(c, x + 96, x + w, y + 124, T.line); c.restore(); c.restore();
    return { x: x + 130, y: y + 150, w: w - 170, h: h - 180, k }; }
  // Aufgabenliste: runder Haken (grau abgehakt + Strich), „überfällig“ als Signal-Etikett, Stempel wie bisher (th.acc)
  function todoS(c, t, o = {}) { const Z = SZ(), MX = root.MX, { theme: th = T0, items = [], row = 86, scroll = 0, size = 30, stampText = null } = o, T = szT(th); const R = o.inner || frameS(c, t, { app: 'seezdo', ...o });
    c.save(); c.beginPath(); c.rect(R.x - 20, R.y, R.w + 40, R.h); c.clip();
    items.forEach((it0, i) => { const y = R.y + 20 + (i - scroll) * row; if (y < R.y - row || y > R.y + R.h) return; if (t < it0.s) return; const a = eob(clamp((t - it0.s) / .3));
      let it = it0; c.save(); c.globalAlpha *= clamp(a * 1.4); c.translate((1 - a) * 40, 0);
      const dk = it.done != null ? clamp((t - it.done) / .25) : 0, late = it.late != null && t >= it.late && dk <= 0, hh = row - 14, cy = y + hh / 2, rad = Math.min(hh * .32, size * .52);
      if (it.words) it = { ...it, text: it.words.filter(w2 => t >= w2.s - .03).map(w2 => w2.w).join(' ') };
      if (late) MX.box(c, R.x, y, R.w, hh, 12, T.warnL, MX.rgba(T.warn, .75), 2); else Z.hline(c, R.x + 8, R.x + R.w - 8, y + hh + 6, T.line);
      Z.circ(c, R.x + 18 + rad, cy, rad, dk, T.steel, T);
      const f = Z.F(600, size, 'av'), tx = R.x + 40 + rad * 2; c.font = f; const tw = c.measureText(it.text).width; Z.text(c, it.text, tx, cy + 1, f, dk > 0 ? T.ink3 : T.ink);
      if (dk > 0) { c.fillStyle = T.ink3; c.fillRect(tx - 2, cy, (Math.min(tw, R.w - 300) + 4) * ease(dk), Math.max(2, size * .07)); }
      const tag = late ? 'überfällig' : it.tag; if (tag) { const fs = Math.max(15, Math.round(size * .55)), px = fs * .8; c.font = Z.F(600, fs); const ww = c.measureText(tag).width + px * 2 + (late ? 12 : 0);
        Z.chip(c, tag, R.x + R.w - ww - 20, cy - fs * .85, { T, h: fs * 1.7, r: fs * .85, px, font: Z.F(600, fs), bg: late ? T.red : T.steelL, fg: late ? '#fff' : T.steelD, dot: late ? '#fff' : null }); }
      if (stampText && it.done != null && root.Words) root.Words.stamp(c, stampText, R.x + R.w - 130, cy, 26, clamp((t - it.done) / .2), th.acc, -.08 + (h2(i, 4) - .5) * .1);
      c.restore(); });
    c.restore(); return R; }
  // Wochenansicht im SeezCal-Raster; Blöcke als SeezCal-Termine (Farbe b.col, sonst Akzent), strike streicht den Titel
  function weekS(c, t, o = {}) { const Z = SZ(), { theme: th = T0, days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], from = 4, to = 22, blocks = [], now = null, nowCol = null } = o, T = szT(th); const R = o.inner || frameS(c, t, { app: 'seezcal', ...o });
    const n = days.length, gx = R.x + 70, gy = R.y + 46, cw = (R.w - 70) / n, hh = (R.h - 50) / (to - from), g = { X: d => gx + d * cw, Y: hr => gy + (hr - from) * hh, cw, rh: hh };
    days.forEach((d, i) => Z.text(c, d, gx + i * cw + cw / 2, R.y + 18, Z.F(600, 20), i === o.today ? T.hi : T.ink3, 'center'));
    Z.hline(c, gx - 64, gx + cw * n, gy, T.line2); const step = hh < 50 ? 2 : 1;
    for (let hr = from; hr <= to; hr += step) { const y = g.Y(hr); if (hr > from) Z.hline(c, gx, gx + cw * n, y, T.line); Z.text(c, String(hr).padStart(2, '0') + ':00', R.x + 58, y + (hr === from ? 8 : 0), Z.F(400, 15), T.ink3, 'right'); }
    for (let i = 0; i <= n; i++) Z.vline(c, gx + i * cw, gy, gy + (to - from) * hh, T.line);
    blocks.forEach(b => { if (t < b.s) return; const k = eob(clamp((t - b.s) / .3)), y = g.Y(b.a); c.save(); c.translate(0, y); c.scale(1, Math.max(.01, k)); c.translate(0, -y);
      Z.calEvt(c, g, b.day, b.a, b.b, b.text || '', b.col || th.acc || T.steel, { T, sub: b.sub, fs: Math.round(Math.min(20, Math.max(12, cw * .12))), strike: b.strike != null ? clamp((t - b.strike) / .3) : 0 }); c.restore(); });
    if (now) { const [d, hr] = now(t), x = g.X(d), y = g.Y(hr); c.fillStyle = nowCol || T.red; c.fillRect(x, y - 1.5, cw, 3); c.beginPath(); c.arc(x, y, 7, 0, 6.283); c.fill(); }
    return R; }
  // Monatsraster (BIC content_calendar) in SeezCal-Optik
  function monthS(c, t, o = {}) { const Z = SZ(), MX = root.MX, { theme: th = T0, entries = [], strike = null, cols = 7, rows = 5, first = 1 } = o, T = szT(th); const R = o.inner || frameS(c, t, { app: 'seezcal', ...o });
    const cw = R.w / cols, ch = (R.h - 40) / rows, cell = d => { const i = d - first; return [R.x + (i % cols) * cw, R.y + 36 + Math.floor(i / cols) * ch]; };
    ['Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.', 'So.'].slice(0, cols).forEach((d, i) => Z.text(c, d, R.x + i * cw + 12, R.y + 12, Z.F(600, 16), T.ink3));
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const i = r * cols + q, x = R.x + q * cw, y = R.y + 36 + r * ch; MX.box(c, x + 4, y + 4, cw - 8, ch - 8, 10, T.white, T.line); Z.text(c, String(i + first), x + 16, y + 22, Z.F(500, 15), T.ink3); }
    const ent = (x, y, text, col, solid) => { MX.box(c, x + 12, y + 36, cw - 24, 34, 6, solid ? col : T.tint(col, T.dark ? .4 : .2)); c.fillStyle = col; MX.rr(c, x + 12, y + 36, 4, 34, 2); c.fill(); c.font = Z.F(600, 15); Z.text(c, Z.fit(c, text, cw - 44), x + 22, y + 54, Z.F(600, 15), solid ? '#fff' : T.shade(col)); };
    entries.forEach(e => { if (t < e.s) return; const [x, y] = cell(e.day), k = eob(clamp((t - e.s) / .18)); c.save(); c.globalAlpha *= clamp(k); ent(x, y, e.text, e.col || th.acc || T.steel, false); c.restore(); });
    if (strike) { const [x, y] = cell(strike.day), k = sst(strike.at - .05, strike.at + .25, t);
      if (k < 1) { ent(x, y, strike.text, th.acc || T.steel, false); c.strokeStyle = T.red; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 20, y + 54); c.lineTo(x + 20 + Math.min(cw - 50, 70) * k, y + 54); c.stroke(); }
      else { ent(x, y, strike.replace, th.acc || T.steel, true); if (strike.stamp && root.Words) root.Words.stamp(c, strike.stamp, x + cw / 2, y + 92, 18, sst(strike.at + .25, strike.at + .5, t), T.red, -.1); } }
    return R; }
  // Team-Chat (SeezTeam): Zeilen mit Avatar und Name, neueste unten; vor jeder Nachricht .6 s „schreibt …“; read = „gelesen“
  function chatS(c, t, o = {}) { const Z = SZ(), MX = root.MX, { theme: th = T0, msgs = [], size = 28, avatars = {} } = o, T = szT(th); const R = o.inner || frameS(c, t, { app: 'seezteam', ...o });
    const shown = msgs.filter(m => t >= m.s - .6), f = Z.F(400, size, 'av'), lh = size * 1.3; let y = R.y + R.h - 10; c.save(); c.beginPath(); c.rect(R.x - 20, R.y, R.w + 40, R.h); c.clip();
    for (let i = shown.length - 1; i >= 0; i--) { const m = shown[i], typing = t < m.s; c.font = f; const ls = typing ? [''] : wrap(c, m.text, R.w - 140), rd = m.me && m.read != null && t >= m.read, bh = 40 + ls.length * lh + (rd ? 26 : 0);
      y -= bh + 22; const k = eob(clamp((t - (m.s - .6)) / .25)), who = m.from || (m.me ? (o.me || 'Du') : '?'); c.save(); c.globalAlpha *= clamp(k);
      if (m.me) MX.box(c, R.x - 10, y - 10, R.w + 20, bh + 18, 12, T.steelL);
      c.beginPath(); c.arc(R.x + 26, y + 24, 24, 0, 6.283); c.fillStyle = avatars[who] || (m.me ? T.steel : T.steelD); c.fill(); Z.text(c, who[0], R.x + 26, y + 25, Z.F(700, 22, 'av'), '#fff', 'center');
      Z.text(c, who, R.x + 66, y + 12, Z.F(700, 18), T.ink); if (m.time) Z.text(c, m.time, R.x + 76 + Z.tw(c, who, Z.F(700, 18)), y + 13, Z.F(400, 15), T.ink3);
      if (typing) { for (let d = 0; d < 3; d++) { c.beginPath(); c.arc(R.x + 74 + d * 16, y + 46, 5, 0, 6.283); c.fillStyle = MX.rgba(T.ink, .25 + .5 * (Math.floor(t * 6 + d) % 3 === 0)); c.fill(); } Z.text(c, 'schreibt …', R.x + 128, y + 46, Z.F(400, 16), T.ink3); }
      else ls.forEach((l, j) => Z.text(c, l, R.x + 66, y + 36 + size * .85 + j * lh, f, T.ink, 'left', 'alphabetic'));
      if (rd) { Z.ico(c, 'check', R.x + 66, y + 40 + ls.length * lh - 2, 14, T.green, 2); Z.text(c, 'gelesen', R.x + 86, y + 40 + ls.length * lh + 6, Z.F(500, 15), T.ink3); }
      c.restore(); if (y < R.y) break; }
    c.restore(); return R; }
  // Kanban (Seezotion-Board): Spalten auf Papiergrund, Karten wandern laut moves
  function boardS(c, t, o = {}) { const Z = SZ(), MX = root.MX, { theme: th = T0, cols = ['Offen', 'In Arbeit', 'Erledigt'], cards = [], size = 22 } = o, T = szT(th); const R = o.inner || frameS(c, t, { app: 'seezotion', ...o });
    const cw = R.w / cols.length; cols.forEach((n, i) => { MX.box(c, R.x + i * cw + 8, R.y, cw - 16, R.h, 12, T.paper); Z.text(c, n, R.x + i * cw + 28, R.y + 30, Z.F(600, 20), T.ink2);
      Z.text(c, String(cards.filter(cd => t >= cd.s && (cd.moves || []).filter(([mt]) => t >= mt).reduce((a2, [, cc]) => cc, 0) === i).length), R.x + (i + 1) * cw - 30, R.y + 30, Z.F(500, 16), T.ink3, 'right'); });
    const slot = {}; cards.forEach(cd => { if (t < cd.s) return; let col = 0, prev = 0, mt = -1; for (const [mtt, cc] of cd.moves || []) if (t >= mtt) { prev = col; col = cc; mt = mtt; }
      const idx = slot[col] = (slot[col] || 0) + 1, u = mt < 0 ? 1 : ease(clamp((t - mt) / .5)), cx = lerp(R.x + prev * cw, R.x + col * cw, u), cy = R.y + 56 + (idx - 1) * 100, k = eob(clamp((t - cd.s) / .3));
      c.save(); c.globalAlpha *= clamp(k); c.shadowColor = 'rgba(16,26,38,.12)'; c.shadowBlur = 8; c.shadowOffsetY = 2; MX.box(c, cx + 22, cy, cw - 44, 86, 8, T.white); c.shadowColor = 'transparent'; MX.box(c, cx + 22.5, cy + .5, cw - 45, 85, 8, null, T.line);
      c.fillStyle = cd.col || th.acc || T.steel; MX.rr(c, cx + 22, cy, 5, 86, 2); c.fill(); const f = Z.F(600, size, 'av'); c.font = f; wrap(c, cd.text, cw - 90).slice(0, 2).forEach((l, j) => Z.text(c, l, cx + 42, cy + 30 + j * size * 1.3, f, T.ink)); c.restore(); });
    return R; }
  // Mitteilungsbanner (SZ OS)
  function notifS(c, t, o = {}) { const Z = SZ(), { x = 1360, y = 40, w = 520, app = 'seezcal', title = '', text = '', s = 0, e = 1e9, theme: th = T0 } = o; if (t < s || t > e + .4) return; const T = szT(th);
    const k = eob(clamp((t - s) / .35)) * (1 - ease(clamp((t - e) / .4))); c.save(); c.globalAlpha *= clamp(k * 1.3); c.translate(0, (1 - k) * -40);
    Z.notif(c, x, y, w, 112, { T, app: KEY[app] || app, title, ts: 22, ty: 64, dark: T.dark }); if (text) { c.font = Z.F(400, 19); Z.text(c, Z.fit(c, text, w - 40), x + 20, y + 92, Z.F(400, 19), T.dark ? 'rgba(255,255,255,.78)' : T.ink2); } c.restore(); }
  // Weiche: mit szapps.js neue Optik, sonst die alte
  const pick = (a, b) => function () { return (SZ() ? a : b).apply(null, arguments); };
  const frame = pick(frameS, frameL), todo = pick(todoS, todoL), week = pick(weekS, weekL), month = pick(monthS, monthL), chat = pick(chatS, chatL), board = pick(boardS, boardL), notif = pick(notifS, notifL), appIcon = pick(appIconS, appIconL);

  // ---------- Kassenbon (TA „Kassenbon für Intimität“): druckt sich zeilenweise aus ----------
  // rows = [[Text, Betrag]] oder [{text, price, s}]; s = Startzeit; speed = Zeilen/s; paid = Zahlungsart-Zeile
  function receipt(c, t, o = {}) {
    const { x = 960, y = 80, w = 520, rows = [], s = 0, speed = 3, title = 'SEEZ MARKT', sub = 'Filiale 0004 · Kasse 2', total = null, paid = 'bezahlt mit: Zeit', paper = '#f4f1e8', ink = '#1b1b1b', acc = '#d93a2b', size = 26 } = o;
    const R = rows.map((r, i) => Array.isArray(r) ? { text: r[0], price: r[1], s: s + .6 + i / speed } : { s: s + .6 + i / speed, ...r }), lh = size * 1.55, shown = R.filter(r => t >= r.s).length, extra = t >= s + .6 + R.length / speed ? 3 : 0;
    const hgt = 170 + (shown + extra) * lh + 40; if (t < s) return;
    c.save(); c.translate(x - w / 2, y); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 30; c.fillStyle = paper; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, hgt); for (let i = 20; i >= 0; i--) c.lineTo(i * w / 20, hgt + (i % 2 ? 12 : 0)); c.closePath(); c.fill(); c.shadowColor = 'transparent';
    txt(c, title, w / 2, 50, font(size * 1.3, 800, MONO), ink, 'center'); txt(c, sub, w / 2, 92, font(size * .7, 600, MONO), ink, 'center'); c.fillStyle = ink; for (let i = 0; i < w - 40; i += 14) c.fillRect(20 + i, 128, 8, 2);
    R.slice(0, shown).forEach((r, i) => { const yy = 170 + i * lh, k = clamp((t - r.s) / .15); c.globalAlpha = k; txt(c, r.text, 24, yy, font(size, 600, MONO), ink); if (r.price != null) txt(c, String(r.price), w - 24, yy, font(size, 700, MONO), ink, 'right'); c.globalAlpha = 1; });
    if (extra) { const yy = 170 + shown * lh; c.fillStyle = ink; c.fillRect(20, yy - lh * .5, w - 40, 3); if (total != null) txt(c, 'SUMME', 24, yy + lh * .4, font(size * 1.1, 800, MONO), ink), txt(c, String(total), w - 24, yy + lh * .4, font(size * 1.1, 800, MONO), acc, 'right'); txt(c, paid, w / 2, yy + lh * 1.6, font(size * .8, 700, MONO), acc, 'center'); }
    c.restore();
  }
  // ---------- Generator-Oberfläche (FCK SUNO genUI): Eingabefeld tippt die Liedzeile, Stil-Chips, Fortschritt ----------
  function genUI(c, t, o = {}) {
    const { x = 260, y = 160, w = 1400, h = 760, app = 'Seez Studio', line = null, text = null, chips = ['dark', 'anime', 'rap', '92 bpm'], progress = null, theme: th = T0, cursor = true, title = 'Neuer Song' } = o;
    rr(c, x, y, w, h, 24); c.fillStyle = th.bg; c.fill(); c.strokeStyle = th.line; c.lineWidth = 2; c.stroke(); txt(c, app, x + 40, y + 50, font(22, 700), th.dim); txt(c, title, x + 40, y + 100, font(44, 800), th.text);
    const shown = text != null ? text : line ? line.words.filter(w2 => t >= w2.s).map(w2 => w2.w).join(' ') : ''; rr(c, x + 40, y + 150, w - 80, 220, 16); c.fillStyle = th.panel; c.fill(); c.font = font(34, 600);
    const lines = wrap(c, shown, w - 140); lines.forEach((l, i) => txt(c, l, x + 70, y + 200 + i * 48, font(34, 600), th.text)); if (cursor && Math.floor(t * 2) % 2 === 0) { const last = lines[lines.length - 1] || ''; c.fillStyle = th.acc; c.fillRect(x + 72 + c.measureText(last).width, y + 180 + (lines.length - 1) * 48, 4, 40); }
    let cx = x + 40; chips.forEach(ch => { c.font = font(22, 700); const cw = c.measureText(ch).width + 36; rr(c, cx, y + 400, cw, 46, 23); c.fillStyle = rgba(th.acc, .16); c.fill(); txt(c, ch, cx + cw / 2, y + 424, font(22, 700), th.acc, 'center'); cx += cw + 12; });
    const p = progress == null ? 0 : clamp(progress); rr(c, x + 40, y + h - 150, w - 80, 90, 45); c.fillStyle = p > 0 ? th.acc : rgba(th.acc, .25); c.fill(); txt(c, p > 0 && p < 1 ? `Erzeuge … ${Math.round(p * 100)} %` : p >= 1 ? 'Fertig' : 'Erzeugen', x + w / 2, y + h - 104, font(30, 800), '#111', 'center');
    if (p > 0 && p < 1) { c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, x + 40 + (w - 80) * p, y + h - 150, (w - 80) * (1 - p), 90, 45); c.fill(); }
  }
  // ---------- Story-Oberfläche (BIC phone_story): Telefon-Rahmen, Fortschrittsbalken, REC-Kapsel, Name, Antwortfeld ----------
  // content(c, t, R) zeichnet ins Telefon (R = Innenbereich); segs = Anzahl Story-Segmente, segDur = Dauer je Segment
  function story(c, t, o = {}) {
    const { x = 960, y = 540, h = 980, content = null, user = 'seez.user', segs = 4, segDur = 5, t0 = 0, rec = true, reply = 'Antworten …', acc = '#ff2d55' } = o; const w = h * .4636, X0 = x - w / 2, Y0 = y - h / 2;
    c.save(); rr(c, X0 - 14, Y0 - 14, w + 28, h + 28, 64); c.fillStyle = '#0a0a0a'; c.fill(); c.beginPath(); rr(c, X0, Y0, w, h, 52); c.clip(); c.fillStyle = '#111'; c.fillRect(X0, Y0, w, h);
    if (content) content(c, t, { x: X0, y: Y0, w, h }); const u = Math.max(0, t - t0), si = Math.floor(u / segDur), sp = (u % segDur) / segDur, bw = (w - 40 - (segs - 1) * 6) / segs;
    for (let i = 0; i < segs; i++) { rr(c, X0 + 20 + i * (bw + 6), Y0 + 26, bw, 6, 3); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(); const k = i < si ? 1 : i === si ? sp : 0; if (k > 0) { rr(c, X0 + 20 + i * (bw + 6), Y0 + 26, bw * k, 6, 3); c.fillStyle = '#fff'; c.fill(); } }
    c.beginPath(); c.arc(X0 + 44, Y0 + 72, 22, 0, 6.283); c.fillStyle = acc; c.fill(); txt(c, user, X0 + 78, Y0 + 72, font(24, 700), '#fff');
    if (rec) { rr(c, X0 + w - 130, Y0 + 54, 104, 38, 19); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill(); c.beginPath(); c.arc(X0 + w - 108, Y0 + 73, 8, 0, 6.283); c.fillStyle = Math.floor(t * 2) % 2 ? '#ff3b30' : '#7a1a14'; c.fill(); txt(c, 'REC', X0 + w - 92, Y0 + 74, font(20, 800), '#fff'); }
    rr(c, X0 + 20, Y0 + h - 96, w - 40, 64, 32); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.stroke(); txt(c, reply, X0 + 48, Y0 + h - 63, font(24, 500), 'rgba(255,255,255,.8)'); c.restore();
  }

  // ---------- Fensterkacheln (AB mission_control): Raster aus App-Fenstern mit Mini-Szenen; eyes 0..1 macht sie zu Augen ----------
  // cells = [(c, t, R) => …]; look = [x, y] Blickziel; rope 0..1 schnürt die Kacheln zur Mitte zusammen
  function mission(c, t, o = {}) {
    const { cells = [], cols = 3, rows = 3, x = 120, y = 90, w = 1680, h = 900, gap = 22, eyes = 0, look = [960, 540], rope = 0, theme: th = T0, iris = null } = o;
    const cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows;
    for (let i = 0; i < cols * rows; i++) {
      const q = i % cols, r = Math.floor(i / cols), k = ease(clamp(rope)); let wx = x + q * (cw + gap), wy = y + r * (ch + gap); wx = lerp(wx, W0 / 2 - cw / 2 + (q - 1) * cw * .35, k); wy = lerp(wy, H0 / 2 - ch / 2 + (r - 1) * ch * .35, k);
      c.save(); rr(c, wx, wy, cw, ch, 14); c.fillStyle = th.panel; c.fill(); c.clip(); const R = { x: wx, y: wy + 30, w: cw, h: ch - 30 }; if (cells.length) cells[i % cells.length](c, t, R, i);
      c.fillStyle = rgba(th.text, .08); c.fillRect(wx, wy, cw, 30); for (let d = 0; d < 3; d++) { c.beginPath(); c.arc(wx + 18 + d * 16, wy + 15, 5, 0, 6.283); c.fillStyle = ['#ff5f57', '#febc2e', '#28c840'][d]; c.fill(); }
      if (eyes > 0) { const cx = wx + cw / 2, cy = wy + ch / 2 + 15, ew = cw * .42, eh = ch * .34 * clamp(eyes * 1.4); c.fillStyle = rgba('#f4f1ea', clamp(eyes * 2)); c.beginPath(); c.ellipse(cx, cy, ew, Math.max(1, eh), 0, 0, 6.283); c.fill();
        if (eyes > .3) { const dx = clamp((look[0] - cx) / 800, -1, 1) * ew * .45, dy = clamp((look[1] - cy) / 500, -1, 1) * eh * .3; c.beginPath(); c.arc(cx + dx, cy + dy, Math.min(ew, eh) * .5, 0, 6.283); c.fillStyle = iris || th.acc; c.fill(); c.beginPath(); c.arc(cx + dx, cy + dy, Math.min(ew, eh) * .22, 0, 6.283); c.fillStyle = '#05070a'; c.fill(); } }
      c.restore(); rr(c, wx, wy, cw, ch, 14); c.lineWidth = 2; c.strokeStyle = th.line; c.stroke();
    }
    if (rope > 0) { c.save(); c.strokeStyle = th.acc; c.lineWidth = 8; c.setLineDash([18, 10]); c.lineDashOffset = -t * 60; const rx = lerp(w / 2 + 40, w * .3, ease(clamp(rope))), ry = lerp(h / 2 + 40, h * .3, ease(clamp(rope))); c.beginPath(); c.ellipse(W0 / 2, H0 / 2, rx, ry, 0, 0, 6.283); c.stroke(); c.restore(); }
  }
  // ---------- Split-Screen (BIC three_jobs): parallele Felder mit Uhrzeit und Titel; Zettel-Notiz optional ----------
  function split(c, t, o = {}) {
    const { panels = [], labels = [], times = [], gap = 10, note = null, noteAt = 0, theme: th = T0 } = o; const n = Math.max(1, panels.length), pw = (W0 - gap * (n - 1)) / n;
    panels.forEach((fn, i) => { const R = { x: i * (pw + gap), y: 0, w: pw, h: H0 }; c.save(); c.beginPath(); c.rect(R.x, R.y, R.w, R.h); c.clip(); fn(c, t, R, i);
      rr(c, R.x + 24, 24, Math.min(R.w - 48, 360), 64, 12); c.fillStyle = 'rgba(0,0,0,.6)'; c.fill(); txt(c, labels[i] || '', R.x + 44, 46, font(22, 800), '#fff'); if (times[i]) txt(c, times[i], R.x + 44, 72, font(18, 700, MONO), th.acc); c.restore(); });
    if (note && t >= noteAt) { const k = eob(clamp((t - noteAt) / .4)); c.save(); c.translate(W0 / 2, H0 * .7); c.rotate(-.05); c.scale(k, k); c.fillStyle = '#fff59a'; c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 20; c.fillRect(-220, -130, 440, 260); c.shadowColor = 'transparent'; c.font = font(30, 700, '"Marker Felt", "Comic Sans MS", cursive'); wrap(c, note, 380).forEach((l, j) => txt(c, l, -190, -80 + j * 42, font(30, 700, '"Marker Felt", "Comic Sans MS", cursive'), '#222')); c.restore(); }
  }
  root.Planner = { APPS, THEME, frame, todo, week, month, chat, board, notif, appIcon, wrap, receipt, genUI, story, mission, split };
})(typeof window !== 'undefined' ? window : globalThis);
