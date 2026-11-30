/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* szapps.js · SzApps: Shifts Medium „SZ OS“ mit den erfundenen Apps Seezotion, SeezCal, SeezDo, SeezTeam (Kern + Betriebssystem).
 * Braucht seez-core.js und medium-core.js (MX). Eine Datei: oben Kern/Betriebssystem, unten die App-Ansichten.
 * Herkunft: mv5/shift/video/scenes/00_lib.js (Farben, Icons, App-Zeichen, Avatare, Desktop, Fenster, Kamera), 01_apps.js (App-Gerüste),
 *           10_lock.js (Sperrbildschirm), 20_hook.js (Seite), 30_v1a.js (Serie, Popover, SeezDo, Composer), 31_v1b.js (Lernblöcke, Board),
 *           45_switch.js (App-Umschalter), 50_v2a.js (Besitzerwechsel), 51_v2b.js (Vorgang), 60_outro.js (Statuspunkte). Fertiges Video: AUFSTIEGSTRAUM_Shift_720p.mp4.
 * Name bewusst nicht „szos.js“ (gehört zu Gl1tchs SZ OS aus einem anderen Projekt).
 *
 * Grundidee des Mediums: Kamera = gezoomte Bildschirmaufnahme. Songtext steht in Weltpixeln (LF = 26) und die Kamera zoomt
 * 1,6–1,75-fach auf den Ausschnitt, damit er im Bild ≥ 40 px groß wird. Liedzeilen werden zu Einträgen (wörtlich).
 *
 * Kern (alle Koordinaten in Weltpixeln eines 1920×1080-Desktops; t in Sekunden; T = Farbschema aus theme()):
 *   theme(C, over, dark)            Farbschema aus einer Seez-Palette: Büroweiß bleibt Grund, Akzent (steel) und Signal (warn) aus der Figur.
 *                                   dark = true: Nachtgrau; dark = 'terminal': Gl1tchs SZ OS (fast Schwarz in Figurenfarbe, Mono-Schrift,
 *                                   eckige Fensterknöpfe, Raster-Schreibtisch) – dieselben Fenster/Apps, nur anders eingefärbt (szos.js baut darauf auf)
 *   ICONS                           Ablage für weitere App-Zeichen: ICONS[key] = (c, T) => … im 64er-Raster (szos.js legt dort die Parodie-Apps ab)
 *   F(w, px, fam)                   Schrift ('av' Avenir, 'mono', sonst Helvetica)
 *   ico(c, name, x, y, s, col, lw)  eigene Linien-Icons (page cal check chat search plus x clock repeat tag user users bell pin lock door …)
 *   appIcon(c, app, x, y, s, T)     App-Zeichen: zotion cal do team files alarm set (Aliase seezotion/seezcal/seezdo/seezteam)
 *   avatar(img, rect, o) / initials(text, bg, fg) / people(defs) / av(c, P, who, x, y, r, o)
 *                                   Avatare aus BELIEBIGEM Bild + Ausschnitt (Pixel oder Bruchteile) oder Initialen; P = people(...)
 *   heroRect(spr, o)                Kopf-Ausschnitt aus einem Figuren-Sprite (p.hero) schätzen
 *   chip circ sq btn cursor caret hline vline fit tw    UI-Kleinteile (Etikett, runder/eckiger Haken, Knopf, Mauszeiger, Schreibmarke)
 *   lyr(c, words, x, y, t, o)       Liedzeile im Takt (MX.flow) in der App-Schrift; o: size w col hi dim maxW lh mode T
 *   wall(c, T, dark)  menubar(c, t, o)  dock(c, t, o)  win(c, x, y, w, h, o) → Inhaltsrechteck
 *   cam(c, cx, cy, z) / track(keys, t, dur) / zoomFor(px, world)   Kamera auf Bildausschnitt, Schlüssel [t, cx, cy, z]
 *   os(c, t, o)                     ganze Bühne: Schreibtisch, Dock, Fenster [{x,y,w,h,app,title,focus,alpha,draw(c,t,r)}], Menüleiste, Kamera
 *   notif(c, x, y, w, h, o)         SZ-OS-Mitteilung (hell/dunkel)
 *   lock(c, t, o)                   Sperrbildschirm mit Uhrzeit, Mitteilungen und Wecker-Mitteilung mit Liedzeile (szos_lock)
 *   switcher(c, t, o)               App-Umschalter, wechselt auf den Schlägen
 *
 * App-Ansichten (o.T Farbschema, o.P Personen, o.A Seez.audio; r = Inhaltsrechteck aus win() bzw. draw(c, t, r) in os()):
 *   zSide zTop zProp zCover zPageIcon   Seezotion-Gerüst (Seitenleiste mit Seiten, Brotkrumen, Eigenschaft, Titelbild)
 *   page(c, t, o)                   Seezotion-Seite: getippter Titel, Status (springt auf „frei“), Eigenschaften, Callout, Tabelle, Zitatblock, Kommentar,
 *                                   Etiketten (eines nicht löschbar), eingebettete SeezDo-Aufgabe, Zeitachse mit Riss. Liedzeilen über o.lines + o.roles
 *                                   (Standard ROLES = callout table quote comment repeat tag task timeline). o.level 1 = Hook 1, 2 = „dieselbe Seite, voller“
 *   pageLayout(o)                   Blöcke und Anker (Seiten-y je Rolle) für eigene Kamerafahrten
 *   hook(c, t, o)                   ganze Hook-Ansicht (seezotion_hook): Schreibtisch, Seezotion-Fenster, Seite, Bildlauf + Zoom-Kamera je Zeile
 *   calGeom calView calEvt nowLine  SeezCal-Gerüst (Wochenraster, Termin mit Besitzer-Avatar, Jetzt-Linie)
 *   week(c, t, o)                   SeezCal-Woche: Termine, Serie (poppt auf Schlägen), Popover mit Liedzeile, Besitzerwechsel über owner [[t, wer]] (owner_switch)
 *   popover(c, x, y, w, t, line, o) Termin-Popover; Zeile ['user', '@wer'] zeigt Avatar, '@'-Zeitleiste → Ring beim Wechsel
 *   learn(c, t, o)                  Lernblöcke 22–04 Uhr jede Nacht, letzter bricht, Morgenbalken (learn_blocks)
 *   todo(c, t, o)                   SeezDo-Liste: Liedzeile als Aufgabe, grau abhaken (ohne Konfetti), überfällig, Schritte im Takt, Anhang der bröselt
 *   team(c, t, o)                   SeezTeam: Kanäle, Personen mit Statuspunkten, angepinnte Nachricht, Verlauf, Composer tippt die Zeile,
 *                                   Anwesenheit rechts – Punkte springen auf Wortzeiten auf Grün (status_dots)
 *   board(c, t, o)                  Board mit Spalten als Etagen und goldener Karte, die durch die Stockwerke steigt (golden_board)
 *   caseFile(c, t, o)               Termin wird Vorgang mit Aktenzeichen, Etiketten aus der Zeile, §-Kästchen auf Schlägen, Avatar fällt weg (case_file)
 *
 * Figur tauschen: theme(Seez.CHAR[x]) · people({ me:{name, img, rect}, papa:{…}, mama:{…} }) (Namen/Bilder frei) · Uhrzeit/Datum/
 *   App-Name/Seitentitel/Etiketten als Optionen · Liedzeilen als Parameter. Standardwerte bilden AUFSTIEGSTRAUM ab (Papa/Mama/Shift, 04:30).
 *
 * Beispiel (Song-Abschnitt, nicht Teil des Moduls):
 *   const T = SzApps.theme(Seez.CHAR.shift), P = SzApps.people({ me: { name: 'Shift', img: head } });
 *   F.scene(0, 12.6, (c, t) => SzApps.lock(c, t, { T, clock: '04:30', notifs: [{ app: 'cal', appName: 'SeezCal', title: 'Papa · Frühschicht · 05:00', s: 1.6 }],
 *     alarm: { line: L.lines[0], s: 7, appName: 'Wecker · Nebenan' }, A }));
 *   F.scene(12.6, 33, (c, t) => SzApps.hook(c, t, { T, P, lines: L.sec('hook1'), level: 1, tIn: 12.6, A }));
 */
'use strict';
(() => {
  const MX = window.MX; if (!MX) throw new Error('szapps.js braucht medium-core.js (MX)');
  const { clamp, lerp, sst, ease, eout, rng, noise1 } = MX.U, W = 1920, H = 1080;
  const FAM = { av: '"Avenir Next", Avenir, "Helvetica Neue", Arial, sans-serif', mono: 'Menlo, "SF Mono", Monaco, monospace', ui: '"Helvetica Neue", Helvetica, Arial, sans-serif' };
  const F = (w, px, fam) => `${w} ${px}px ${FAM[fam] || FAM.ui}`;
  const LF = 26;

  // ---------- Farben ----------
  const hx = s => { s = String(s); if (s[0] !== '#') return [128, 128, 128]; if (s.length === 4) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]; return [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); };
  const lum = s => { const v = hx(s).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const contrast = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + .05) / (Math.min(A, B) + .05); };
  const mix = (a, b, u) => MX.mix(hx(a).length ? a : '#808080', b, u);
  // Farbe so lange zu „to“ ziehen, bis der Kontrast zu „bg“ reicht
  const toward = (col, bg, ratio, to) => { let c = col; for (let i = 0; i < 24 && contrast(c, bg) < ratio; i++) c = mix(c, to, .1); return c; };
  const hueSat = s => { const [r, g, b] = hx(s).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, mx ? d / mx : 0]; };

  // Farbschema. C = Seez-Palette (name, col, hi, bg, ink, acc). Grund bleibt Büroweiß (oder Nachtgrau bei dark);
  // steel = Akzent für Auswahl/Knöpfe/gesungene Wörter (dunkle Variante der Leitfarbe; bei gelber Leitfarbe die Gegenfarbe),
  // warn = Signal für Etiketten „in Schicht/überfällig“ (die jeweils andere Farbe), gold = goldene Karte/Lernen.
  function theme(C, over = {}, dark = false) {
    C = C || (window.Seez && Seez.CHAR.shift) || { col: '#ffd23a', acc: '#2f62c8', name: 'Shift' };
    if (dark === 'terminal') return themeTerm(C, over);
    const col = C.col || '#3C6A94', acc = C.acc || col, [hu, sa] = hueSat(col), yellow = hu >= 38 && hu <= 72 && sa > .45;
    const base = yellow ? acc : col, sig = yellow ? col : acc;
    const white = dark ? '#1F252D' : '#FFFFFF';
    let steel = toward(mix(base, '#56616C', .3), '#FFFFFF', 4.6, '#1E2833');
    const warn = mix(sig, '#8A7A50', .1);
    const T = dark ? {
      bg: '#171C22', white, side: '#1A2027', line: '#2B333D', line2: '#3A434E', ink: '#E8ECF1', ink2: '#B3BCC6', ink3: '#838D99', ink4: '#5A6470', tb: '#232A33',
      menu: 'rgba(28,33,40,.86)', menuInk: '#E8ECF1', dockBg: 'rgba(40,47,56,.66)', dockLine: 'rgba(255,255,255,.12)', wall: ['#2E3740', '#222931', '#171C22'], wallLight: 'rgba(120,140,160,.25)',
      teamSide: '#141920', teamInk: '#C9D1D9', teamDim: '#7F8B97', sel: '#2A323C', paper: '#262D36',
    } : {
      bg: '#F7F8FA', white, side: '#F1F3F6', line: '#E3E6EA', line2: '#D5DAE0', ink: '#1E2833', ink2: '#56616C', ink3: '#8B949E', ink4: '#B6BDC5', tb: '#FBFCFD',
      menu: 'rgba(246,248,250,.86)', menuInk: '#1E2833', dockBg: 'rgba(240,243,246,.62)', dockLine: 'rgba(255,255,255,.55)', wall: ['#C7D0D8', '#AEB9C3', '#8996A2'], wallLight: 'rgba(240,244,247,.85)',
      teamSide: '#26303A', teamInk: '#C9D1D9', teamDim: '#8794A1', sel: '#E4E8ED', paper: '#F4F6F8',
    };
    const hi = dark ? toward(steel, white, 4.2, '#FFFFFF') : steel;
    Object.assign(T, {
      dark: !!dark, name: C.name || '', steel, hi, steelD: mix(steel, '#000000', .28), steelL: mix(white, steel, dark ? .28 : .14), steelM: mix(white, steel, .45),
      warn, warnL: mix(white, warn, dark ? .26 : .22), warnD: dark ? toward(warn, white, 5, '#FFFFFF') : toward(mix(warn, '#4A3A00', .35), '#FFFFFF', 5, '#000000'),
      green: '#2E9E68', greenL: mix(white, '#2E9E68', .16), red: '#C9574B', redL: mix(white, '#C9574B', .12), grey: '#A3ABB3', gold: '#D8A63A', goldL: mix(white, '#D8A63A', .25), goldD: dark ? '#E8C26A' : '#7A5A12',
      oil: '#151A1F', shiftCol: '#6B7785', tint: (c2, a) => mix(white, c2, a), shade: c2 => dark ? mix(c2, '#FFFFFF', .35) : mix(c2, '#000000', .38),
    }, over);
    T.key = [T.dark ? 'd' : 'l', T.steel, T.warn, T.wall.join('')].join('|');
    return T;
  }
  // Terminal-Thema (Gl1tchs SZ OS): Grund fast Schwarz mit einem Hauch Leuchtfarbe, Schrift C.hi, Leuchtfarbe C.col für Auswahl und
  // gesungene Wörter, Signal = Gegenfarbe zum Alarmrot gezogen, Alarm fest Rot (über over.alarm änderbar). Schlüssel wie theme() plus
  // mode 'terminal', fam 'mono' (Systemschrift), btn 'square', wallKind 'grid', fg/glow (Leuchtfarbe), alarm/alarmHi, win*/notif*-Farben.
  function themeTerm(C, over = {}) {
    const col = C.col || '#36f57a', hi = C.hi || mix(col, '#FFFFFF', .85), acc = C.acc || col, alarm = over.alarm || '#ff2a3c';
    const k = u => mix('#000000', col, u), white = k(.045), warn = mix(acc, alarm, .5), steel = mix(col, '#000000', .38);
    const T = {
      bg: k(.06), white, side: k(.035), line: k(.2), line2: k(.3), ink: hi, ink2: k(.78), ink3: k(.52), ink4: k(.32), tb: k(.1),
      menu: MX.rgba(k(.06), .92), menuInk: hi, dockBg: MX.rgba(k(.09), .8), dockLine: MX.rgba(col, .22), wall: [k(.1), k(.05), k(.018)], wallLight: MX.rgba(col, .1),
      teamSide: k(.03), teamInk: k(.82), teamDim: k(.5), sel: k(.14), paper: k(.08),
      dark: true, mode: 'terminal', fam: 'mono', btn: 'square', wallKind: 'grid', name: C.name || '', fg: col, glow: col, hiText: hi,
      steel, hi: col, steelD: mix(steel, '#000000', .3), steelL: mix(white, col, .2), steelM: mix(white, col, .45),
      warn, warnL: mix(white, warn, .26), warnD: toward(warn, white, 5, '#FFFFFF'), alarm, alarmHi: over.alarmHi || mix(alarm, '#FFFFFF', .85),
      green: col, greenL: mix(white, col, .16), red: alarm, redL: mix(white, alarm, .14), grey: k(.42), gold: '#D8A63A', goldL: mix(white, '#D8A63A', .25), goldD: '#E8C26A',
      oil: '#000000', shiftCol: k(.5), tint: (c2, a) => mix(white, c2, a), shade: c2 => mix(c2, '#FFFFFF', .35),
      winShadow: MX.rgba(col, .16), winEdge: MX.rgba(col, .38), winEdgeW: 1.5, winTitle: k(.7), notifBg: MX.rgba(k(.07), .95), notifLine: MX.rgba(col, .32), notifInk: hi, notifDim: k(.6),
      switchBg: MX.rgba(k(.06), .9),
    };
    Object.assign(T, over); T.key = ['t', T.steel, T.warn, T.wall.join(''), T.wallKind, T.fg].join('|'); return T;
  }
  let TDEF = null; const Td = T => T || TDEF || (TDEF = theme());

  // ---------- Text ----------
  const tw = (c, s, font) => { c.font = font; return c.measureText(s).width; };
  const fit = (c, s, maxW) => { s = String(s); if (c.measureText(s).width <= maxW) return s; while (s.length > 1 && c.measureText(s + '…').width > maxW) s = s.slice(0, -1); return s + '…'; };
  const T_ = (c, s, x, y, font, col, al = 'left', base = 'middle') => MX.text(c, s, x, y, font, col, al, base);
  // Liedzeile im Takt: Hook-Wörter leuchten im Akzent auf, solange sie gesungen werden
  const lyr = (c, words, x, y, t, o = {}) => { const T = Td(o.T), size = o.size || LF; return MX.flow(c, words, x, y, t, { font: F(o.w || 500, size, o.fam || 'av'), col: o.col || T.ink, dim: o.dim || null,
    maxW: o.maxW || 900, lh: o.lh || size * 1.32, align: o.align || 'left', mode: o.mode || 'pop', hi: o.hi === undefined ? T.hi : o.hi, lead: o.lead == null ? .04 : o.lead }); };
  const layoutW = (c, words, o = {}) => { const size = o.size || LF; c.font = F(o.w || 500, size, o.fam || 'av'); return MX.layout(c, words, o.maxW || 900, o.lh || size * 1.32); };
  // Text einer Liedzeile (oder String) als Wortliste
  const words = L => !L ? [] : typeof L === 'string' ? MX.line(L, -1, .01).words : L.words || [];

  // ---------- Icons (eigene Linienzeichen, 16er Raster) ----------
  function ico(c, n, x, y, s = 16, col = '#56616C', lw = 1.6) { c.save(); c.translate(x, y); c.scale(s / 16, s / 16); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
    const L = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
    const R = (a, b, w, h, r = 2) => { MX.rr(c, a, b, w, h, r); c.stroke(); }, O = (a, b, r) => { c.beginPath(); c.arc(a, b, r, 0, 7); c.stroke(); };
    switch (n) {
      case 'page': L(4, 1.5, 10, 1.5, 13, 4.5, 13, 14.5, 4, 14.5, 4, 1.5); L(6.5, 7, 10.5, 7); L(6.5, 10, 10.5, 10); break;
      case 'cal': R(2, 3, 12, 11.5, 2); L(2, 6.5, 14, 6.5); L(5.5, 1.5, 5.5, 4); L(10.5, 1.5, 10.5, 4); break;
      case 'check': L(3, 8.5, 6.5, 12, 13, 4.5); break;
      case 'chat': c.beginPath(); c.moveTo(3, 3); c.lineTo(13, 3); c.quadraticCurveTo(14.5, 3, 14.5, 4.5); c.lineTo(14.5, 10); c.quadraticCurveTo(14.5, 11.5, 13, 11.5); c.lineTo(7, 11.5); c.lineTo(4, 14); c.lineTo(4, 11.5); c.lineTo(3, 11.5); c.quadraticCurveTo(1.5, 11.5, 1.5, 10); c.lineTo(1.5, 4.5); c.quadraticCurveTo(1.5, 3, 3, 3); c.stroke(); break;
      case 'search': O(7, 7, 4.5); L(10.5, 10.5, 14, 14); break;
      case 'plus': L(8, 3, 8, 13); L(3, 8, 13, 8); break;
      case 'x': L(4, 4, 12, 12); L(12, 4, 4, 12); break;
      case 'clock': O(8, 8, 6); L(8, 4.5, 8, 8, 10.5, 9.5); break;
      case 'repeat': c.beginPath(); c.arc(8, 8, 5.5, -2.6, 1.2); c.stroke(); L(10, 13.5, 10.4, 13.2, 9.2, 11); L(10.4, 13.2, 12.6, 13.6); break;
      case 'tag': c.beginPath(); c.moveTo(2, 2); c.lineTo(8, 2); c.lineTo(14.5, 8.5); c.lineTo(8.5, 14.5); c.lineTo(2, 8); c.closePath(); c.stroke(); O(5.5, 5.5, 1); break;
      case 'user': O(8, 5.5, 3); c.beginPath(); c.arc(8, 15, 6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); break;
      case 'users': O(6, 5.5, 2.6); c.beginPath(); c.arc(6, 14.5, 5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); O(11.5, 6, 2.2); c.beginPath(); c.arc(12, 14, 4, Math.PI * 1.25, Math.PI * 1.9); c.stroke(); break;
      case 'bell': c.beginPath(); c.moveTo(3, 12); c.lineTo(13, 12); c.lineTo(12, 10.5); c.lineTo(12, 7); c.quadraticCurveTo(12, 2.5, 8, 2.5); c.quadraticCurveTo(4, 2.5, 4, 7); c.lineTo(4, 10.5); c.closePath(); c.stroke(); L(6.5, 14, 9.5, 14); break;
      case 'pin': c.beginPath(); c.moveTo(6, 2); c.lineTo(10, 2); c.lineTo(9.5, 6.5); c.lineTo(12, 9); c.lineTo(4, 9); c.lineTo(6.5, 6.5); c.closePath(); c.stroke(); L(8, 9, 8, 14.5); break;
      case 'lock': R(3, 7, 10, 7.5, 1.5); c.beginPath(); c.arc(8, 6.5, 3, Math.PI, 0); c.stroke(); L(5, 6.5, 5, 7); L(11, 6.5, 11, 7); break;
      case 'door': R(3.5, 1.5, 9, 13, 1); c.beginPath(); c.arc(10.3, 8.5, .9, 0, 7); c.fill(); break;
      case 'chev': L(6, 4, 10, 8, 6, 12); break;
      case 'chevd': L(4, 6, 8, 10, 12, 6); break;
      case 'dots': for (const a of [3.5, 8, 12.5]) { c.beginPath(); c.arc(a, 8, 1.3, 0, 7); c.fill(); } break;
      case 'home': L(2, 8, 8, 2.5, 14, 8); L(4, 6.5, 4, 14, 12, 14, 12, 6.5); break;
      case 'up': L(8, 13.5, 8, 3); L(4, 7, 8, 3, 12, 7); break;
      case 'down': L(8, 2.5, 8, 13); L(4, 9, 8, 13, 12, 9); break;
      case 'para': c.font = '600 15px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('§', 8, 8.5); break;
      case 'list': for (const a of [4, 8, 12]) { L(5.5, a, 14, a); c.beginPath(); c.arc(2.5, a, 1, 0, 7); c.fill(); } break;
      case 'board': R(1.5, 2.5, 13, 11, 1.5); L(6, 2.5, 6, 13.5); L(10.5, 2.5, 10.5, 13.5); break;
      case 'gantt': L(2, 4, 9, 4); L(5, 8, 13, 8); L(3, 12, 10, 12); break;
      case 'quote': c.font = '700 18px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('“', 8, 11); break;
      case 'sun': O(8, 8, 3); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; L(8 + Math.cos(a) * 5, 8 + Math.sin(a) * 5, 8 + Math.cos(a) * 6.8, 8 + Math.sin(a) * 6.8); } break;
      case 'moon': c.beginPath(); c.arc(8, 8, 6, .6, 5.7); c.arc(10.5, 6, 4.6, 5.0, 1.3, true); c.closePath(); c.stroke(); break;
      case 'doc': L(4, 1.5, 10, 1.5, 13, 4.5, 13, 14.5, 4, 14.5, 4, 1.5); L(10, 1.5, 10, 4.5, 13, 4.5); break;
      case 'folder': c.beginPath(); c.moveTo(1.5, 4); c.lineTo(6, 4); c.lineTo(7.5, 5.5); c.lineTo(14.5, 5.5); c.lineTo(14.5, 13.5); c.lineTo(1.5, 13.5); c.closePath(); c.stroke(); break;
      case 'gear': O(8, 8, 2.4); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; L(8 + Math.cos(a) * 4.4, 8 + Math.sin(a) * 4.4, 8 + Math.cos(a) * 6.4, 8 + Math.sin(a) * 6.4); } O(8, 8, 4.4); break;
      case 'smile': O(8, 8, 6); c.beginPath(); c.arc(8, 8.5, 3, .3, Math.PI - .3); c.stroke(); c.beginPath(); c.arc(6, 6.5, .8, 0, 7); c.arc(10, 6.5, .8, 0, 7); c.fill(); break;
      case 'hash': L(6, 2, 5, 14); L(11, 2, 10, 14); L(2.5, 5.5, 14, 5.5); L(2, 10.5, 13.5, 10.5); break;
      case 'send': c.beginPath(); c.moveTo(2, 8); c.lineTo(14, 2.5); c.lineTo(9, 14); c.lineTo(7.5, 9); c.closePath(); c.stroke(); break;
      case 'trend': L(2, 12, 6, 8, 9, 10, 14, 4); L(10.5, 4, 14, 4, 14, 7.5); break;
      case 'wifi': for (const r of [3, 6, 9]) { c.beginPath(); c.arc(8, 13, r, Math.PI * 1.25, Math.PI * 1.75); c.stroke(); } break;
      case 'batt': R(1.5, 4.5, 11.5, 7, 1.5); c.fillRect(3, 6, 7, 4); c.fillRect(13.5, 6.5, 1.3, 3); break;
      case 'alarm': O(8, 9, 5.5); L(8, 6, 8, 9, 10, 10.5); L(2.5, 4, 4.5, 2); L(13.5, 4, 11.5, 2); break;
      case 'bars': for (let k = 0; k < 4; k++) L(3 + k * 3.3, 2, 3 + k * 3.3, 14); break;
      case 'star': c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 2.9 : 6.6; c[k ? 'lineTo' : 'moveTo'](8 + Math.cos(a) * r, 8.4 + Math.sin(a) * r); } c.closePath(); c.stroke(); break;
    } c.restore(); }

  // ---------- App-Zeichen (eigene Logos) ----------
  const ALIAS = { seezotion: 'zotion', seezcal: 'cal', seezdo: 'do', seezteam: 'team' };
  const APPS = { zotion: 'Seezotion', cal: 'SeezCal', do: 'SeezDo', team: 'SeezTeam', files: 'Ablage', alarm: 'Wecker', set: 'Einstellungen' };
  const appKey = a => ALIAS[a] || a;
  const hex6 = (c, x, y, r) => { c.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); };
  const ICONS = {};
  function appIcon(c, app, x, y, s, T) { T = Td(T); app = appKey(app); c.save(); c.translate(x, y); const k = s / 64; c.scale(k, k);
    c.shadowColor = 'rgba(15,25,35,.22)'; c.shadowBlur = 6 * k; c.shadowOffsetY = 2 * k;
    const g = (a, b) => { const gr = c.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
    if (ICONS[app]) ICONS[app](c, T, g);
    else if (app === 'zotion') { MX.box(c, 0, 0, 64, 64, 15, g('#FFFFFF', '#E9EDF1')); c.shadowColor = 'transparent'; hex6(c, 32, 32, 21); c.lineWidth = 3.2; c.strokeStyle = '#1E2833'; c.stroke(); T_(c, 'Sz', 32, 33.5, F(700, 19, 'av'), '#1E2833', 'center'); }
    else if (app === 'cal') { MX.box(c, 0, 0, 64, 64, 15, '#FFFFFF'); c.shadowColor = 'transparent'; c.save(); MX.rr(c, 0, 0, 64, 64, 15); c.clip(); c.fillStyle = T.steel; c.fillRect(0, 0, 64, 19); c.restore();
      for (const a of [20, 44]) MX.box(c, a - 2, 5, 4, 9, 2, '#fff'); T_(c, '9', 32, 42, F(600, 28, 'av'), '#1E2833', 'center'); }
    else if (app === 'do') { MX.box(c, 0, 0, 64, 64, 15, g(mix(T.steel, '#FFFFFF', .12), T.steelD)); c.shadowColor = 'transparent'; c.beginPath(); c.arc(32, 32, 17, 0, 7); c.lineWidth = 3.5; c.strokeStyle = '#fff'; c.stroke();
      c.beginPath(); c.moveTo(24.5, 32.5); c.lineTo(30, 38); c.lineTo(40.5, 26.5); c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
    else if (app === 'team') { MX.box(c, 0, 0, 64, 64, 15, g('#3A4652', '#222B33')); c.shadowColor = 'transparent'; c.fillStyle = '#fff'; MX.rr(c, 14, 16, 36, 26, 8); c.fill(); c.beginPath(); c.moveTo(22, 40); c.lineTo(20, 50); c.lineTo(31, 41); c.fill();
      c.fillStyle = T.warn; c.beginPath(); c.arc(47, 17, 6, 0, 7); c.fill(); c.fillStyle = '#3A4652'; for (const a of [24, 32, 40]) { c.beginPath(); c.arc(a, 29, 2.4, 0, 7); c.fill(); } }
    else if (app === 'files') { MX.box(c, 0, 0, 64, 64, 15, g('#DDE3E9', '#C5CDD5')); c.shadowColor = 'transparent'; MX.box(c, 12, 20, 40, 28, 4, '#7F95AA'); MX.box(c, 12, 16, 18, 8, 3, '#7F95AA'); MX.box(c, 12, 24, 40, 24, 4, '#93A8BC'); }
    else if (app === 'alarm') { MX.box(c, 0, 0, 64, 64, 15, g('#2A3138', '#14191E')); c.shadowColor = 'transparent'; c.beginPath(); c.arc(32, 34, 17, 0, 7); c.fillStyle = '#F2F4F6'; c.fill();
      c.strokeStyle = '#151A1F'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(32, 34); c.lineTo(32, 24); c.moveTo(32, 34); c.lineTo(39, 38); c.stroke(); c.fillStyle = T.warn; c.beginPath(); c.arc(32, 34, 2.6, 0, 7); c.fill(); }
    else if (app === 'set') { MX.box(c, 0, 0, 64, 64, 15, g('#AEB7C0', '#87929C')); c.shadowColor = 'transparent'; c.save(); c.translate(32, 32); c.fillStyle = '#E9EDF0'; for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillRect(-4, -20, 8, 10); } c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.fillStyle = '#87929C'; c.beginPath(); c.arc(0, 0, 5.5, 0, 7); c.fill(); c.restore(); }
    else { MX.box(c, 0, 0, 64, 64, 15, g(mix(T.steel, '#FFFFFF', .2), T.steelD)); c.shadowColor = 'transparent'; T_(c, String(app).slice(0, 2), 32, 33, F(700, 24, 'av'), '#fff', 'center'); }
    c.restore(); }

  // ---------- Avatare ----------
  // avatar(img, rect, o): runder 256er-Avatar aus beliebigem Bild/Sprite/Canvas. rect = [x, y, w, h] in Bildpixeln ODER Bruchteilen (alle ≤ 1).
  //   o.bg Grundfarbe, o.letter kleiner Buchstabe unten (wie „P“ im Papa-Helm), o.pad Rand in Avatar-Pixeln, o.fit 'cover'|'contain'
  const AVC = new WeakMap();
  function avatar(img, rect = null, o = {}) {
    if (!img) return initials(o.letter || '?', o.bg);
    const src = img.src && img.fw ? img.src : img, iw = img.fw || img.width, ih = img.fh || img.height;
    let r = rect || [0, 0, iw, ih]; if (r.every(v => v <= 1)) r = [r[0] * iw, r[1] * ih, r[2] * iw, r[3] * ih];
    const key = r.map(v => Math.round(v)).join(',') + '|' + (o.bg || '') + (o.letter || '') + (o.pad || 0) + (o.fit || '');
    let m = AVC.get(src); if (!m) AVC.set(src, m = {}); if (m[key]) return m[key];
    const [a, ac] = MX.canvas(256, 256); ac.beginPath(); ac.arc(128, 128, 128, 0, 7); ac.clip(); ac.fillStyle = o.bg || '#D7DFE7'; ac.fillRect(0, 0, 256, 256);
    const pad = o.pad || 0, box = 256 - 2 * pad, s = (o.fit === 'contain' ? Math.min : Math.max)(box / r[2], box / r[3]), dw = r[2] * s, dh = r[3] * s;
    ac.drawImage(src, r[0], r[1], r[2], r[3], 128 - dw / 2, (o.top ? pad : 128 - dh / 2) + (o.dy || 0), dw, dh);
    if (o.letter) { ac.font = F(700, 50, 'av'); ac.fillStyle = '#fff'; ac.textAlign = 'center'; ac.textBaseline = 'middle'; ac.fillText(o.letter, 128, 218); }
    return m[key] = a;
  }
  const INI = {};
  function initials(s, bg = '#8E7468', fg = '#fff') { const k = s + bg + fg; if (INI[k]) return INI[k]; const [a, ac] = MX.canvas(256, 256); ac.beginPath(); ac.arc(128, 128, 128, 0, 7); ac.clip(); ac.fillStyle = bg; ac.fillRect(0, 0, 256, 256);
    const txt = String(s).slice(0, 2); ac.font = F(600, txt.length > 1 ? 104 : 128, 'av'); ac.fillStyle = fg; ac.textAlign = 'center'; ac.textBaseline = 'middle'; ac.fillText(txt, 128, 138); return INI[k] = a; }
  const NONE = () => INI.__none || (INI.__none = (() => { const [a, ac] = MX.canvas(256, 256); ac.beginPath(); ac.arc(128, 128, 128, 0, 7); ac.clip(); ac.fillStyle = '#EEF1F4'; ac.fillRect(0, 0, 256, 256);
    ac.strokeStyle = '#B6BDC5'; ac.lineWidth = 10; ac.setLineDash([18, 14]); ac.beginPath(); ac.arc(128, 128, 118, 0, 7); ac.stroke(); return a; })());
  // Kopf-Ausschnitt aus einem Ganzkörper-Sprite (Seez.sprite): quadratisch, oben mittig. o.x/o.y/o.s als Bruchteile überschreiben.
  //   Ganzkörper (hoch): Seite = 20 % der Höhe; Porträt (fast quadratisch): 60 % der kurzen Seite
  const heroRect = (spr, o = {}) => { const fw = spr.fw || spr.width, fh = spr.fh || spr.height, tall = fh > fw * 1.3;
    const side = Math.min(fw, fh, o.s ? o.s * fh : tall ? fh * .2 : Math.min(fw, fh) * .6); return [(o.x == null ? .5 : o.x) * fw - side / 2, (o.y == null ? .01 : o.y) * fh, side, side]; };
  // people(defs): { key: { name, img?, rect?, initials?, bg?, fg?, letter?, ring? } } → { key: { name, av, ring } } (über Standard Papa/Mama/Shift gelegt)
  const PDEF = { me: { name: 'Shift', initials: 'S', bg: '#D7DFE7', fg: '#2F5FA8' }, papa: { name: 'Papa', initials: 'P', bg: '#33414E' }, mama: { name: 'Mama', initials: 'M', bg: '#8E7468' } };
  function people(defs = {}) { const out = {}; const all = { ...PDEF, ...defs };
    for (const k in all) { const d = { ...(PDEF[k] || {}), ...all[k] }; out[k] = { name: d.name || k, ring: d.ring || null, av: d.av || (d.img ? avatar(d.img, d.rect, d) : initials(d.initials || (d.name || k)[0].toUpperCase(), d.bg || '#6B7785', d.fg || '#fff')) }; }
    out.none = { name: '—', av: NONE() }; return out; }
  let PD = null; const Pd = P => P || PD || (PD = people());
  const nameOf = (P, who) => (Pd(P)[who] || { name: who }).name;
  function av(c, P, who, x, y, r, o = {}) { const p = Pd(P)[who], im = p ? p.av : initials(String(who || '?')[0].toUpperCase(), '#6B7785'); c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha; c.drawImage(im, x - r, y - r, 2 * r, 2 * r);
    const ring = o.ring || (p && p.ring); if (ring) { c.beginPath(); c.arc(x, y, r + Math.max(1.5, r * .08), 0, 7); c.lineWidth = Math.max(2, r * .12); c.strokeStyle = ring; c.stroke(); }
    if (o.dot) { const dr = Math.max(4, r * .3); c.beginPath(); c.arc(x + r * .72, y + r * .72, dr, 0, 7); c.fillStyle = o.dotBg || '#fff'; c.fill(); c.beginPath(); c.arc(x + r * .72, y + r * .72, dr - 2, 0, 7); c.fillStyle = o.dot; c.fill(); }
    c.restore(); }
  const dotCol = (s, T) => { T = Td(T); return { on: T.green, away: T.warn, busy: T.red, off: T.grey }[s] || T.grey; };
  // Zustand, der sich über die Zeit ändert: v = Wert ODER [[t, Wert], …] (erster Eintrag gilt ab -∞)
  const at = (v, t) => { if (!Array.isArray(v) || !Array.isArray(v[0])) return v; let r = v[0][1]; for (const [tt, x] of v) if (t >= tt) r = x; return r; };
  const since = (v, t) => { if (!Array.isArray(v) || !Array.isArray(v[0])) return -1e9; let r = -1e9; for (const [tt] of v.slice(1)) if (t >= tt) r = tt; return r; };

  // ---------- Kleinteile ----------
  const hline = (c, x0, x1, y, col) => { c.fillStyle = col || Td().line; c.fillRect(x0, Math.round(y), x1 - x0, 1); };
  const vline = (c, x, y0, y1, col) => { c.fillStyle = col || Td().line; c.fillRect(Math.round(x), y0, 1, y1 - y0); };
  function chip(c, s, x, y, o = {}) { const T = Td(o.T), font = o.font || F(500, 13), h = o.h || 22, px = o.px || 8; c.font = font; const w = c.measureText(s).width + px * 2 + (o.dot ? 12 : 0) + (o.x ? 16 : 0);
    MX.box(c, x, y, w, h, o.r == null ? 4 : o.r, o.bg || T.steelL, o.stroke || null, o.lw || 1.5); let tx = x + px; if (o.dot) { c.beginPath(); c.arc(tx + 4, y + h / 2, 3.5, 0, 7); c.fillStyle = o.dot; c.fill(); tx += 12; }
    T_(c, s, tx, y + h / 2 + 1, font, o.fg || T.steelD, 'left'); if (o.x) ico(c, 'x', x + w - px - 11, y + h / 2 - 5.5, 11, o.fg || T.steelD, 1.6); return w; }
  function circ(c, x, y, r, u, col, T) { T = Td(T); col = col || T.steel; c.beginPath(); c.arc(x, y, r, 0, 7); if (u > 0) { c.fillStyle = col; c.fill(); c.save(); c.globalAlpha *= clamp(u * 2); c.strokeStyle = '#fff'; c.lineWidth = r * .22; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x - r * .45, y + r * .02); c.lineTo(x - r * .1, y + r * .38); if (u > .3) c.lineTo(lerp(x - r * .1, x + r * .48, clamp((u - .3) / .7)), lerp(y + r * .38, y - r * .32, clamp((u - .3) / .7))); c.stroke(); c.restore(); }
    else { c.lineWidth = Math.max(1.5, r * .13); c.strokeStyle = T.ink4; c.stroke(); } }
  function sq(c, x, y, s, u, col, T) { T = Td(T); col = col || T.steel; if (u > 0) { MX.box(c, x, y, s, s, s * .22, col); c.strokeStyle = '#fff'; c.lineWidth = s * .14; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + s * .24, y + s * .52); c.lineTo(x + s * .43, y + s * .7); c.lineTo(x + s * .77, y + s * .3); c.stroke(); }
    else MX.box(c, x + .5, y + .5, s - 1, s - 1, s * .22, T.white, T.ink4, 1.5); }
  function btn(c, s, x, y, o = {}) { const T = Td(o.T), font = o.font || F(500, 13); c.font = font; const w = o.w || c.measureText(s).width + 28, h = o.h || 30; MX.box(c, x, y, w, h, 6, o.primary ? T.steel : T.white, o.primary ? null : T.line2);
    T_(c, s, x + w / 2, y + h / 2 + 1, font, o.primary ? '#fff' : T.ink, 'center'); return w; }
  function cursor(c, x, y, press = 0, s = 1.5) { c.save(); c.translate(x, y); c.scale(s * (1 - press * .12), s * (1 - press * .12)); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 17); c.lineTo(4.2, 13.2); c.lineTo(7, 19.5); c.lineTo(9.6, 18.4); c.lineTo(6.9, 12.2); c.lineTo(12.4, 12.2); c.closePath();
    c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 4; c.shadowOffsetY = 1; c.fillStyle = '#111'; c.fill(); c.shadowColor = 'transparent'; c.strokeStyle = '#fff'; c.lineWidth = 1.3; c.stroke(); c.restore(); }
  const caret = (c, x, y, h, t, col) => { if (Math.floor(t * 2.2) % 2 === 0) { c.fillStyle = col || Td().steel; c.fillRect(x, y, 2, h); } };

  // ---------- Schreibtisch ----------
  // Hintergrund: graues Morgenlicht auf Beton (hell) bzw. Nachtgrau; einmal je Farbschema gebaut
  function wallImg(T) { T = Td(T); return MX.memo('szapps.wall.' + T.key, () => { const [wc, w] = MX.canvas(W, H); const g = w.createLinearGradient(0, 0, W * .4, H); g.addColorStop(0, T.wall[0]); g.addColorStop(.55, T.wall[1]); g.addColorStop(1, T.wall[2]); w.fillStyle = g; w.fillRect(0, 0, W, H);
    if (T.wallKind === 'grid') { const rg = w.createRadialGradient(W * .7, H * .3, 40, W * .5, H * .6, 1300); rg.addColorStop(0, T.wallLight); rg.addColorStop(1, 'rgba(0,0,0,0)'); w.fillStyle = rg; w.fillRect(0, 0, W, H);
      w.fillStyle = MX.rgba(T.fg, .045); for (let i = 0; i <= W; i += 48) w.fillRect(i, 0, 1, H); for (let j = 0; j <= H; j += 48) w.fillRect(0, j, W, 1);
      w.strokeStyle = MX.rgba(T.fg, .06); w.lineWidth = 1.5; for (let i = 0; i < 9; i++) { w.beginPath(); const yy = 200 + i * 90; for (let x = 0; x <= W; x += 40) w.lineTo(x, yy + Math.sin(x * .004 + i) * 40); w.stroke(); } return wc; }
    const rg = w.createRadialGradient(W * .78, -80, 40, W * .78, -80, 1200); rg.addColorStop(0, T.wallLight); rg.addColorStop(1, 'rgba(240,244,247,0)'); w.fillStyle = rg; w.fillRect(0, 0, W, H);
    const [nc, n] = MX.canvas(480, 270); const id = n.createImageData(480, 270), r = rng(4711); for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (r() - .5) * 60 + (noise1(i / 4 % 480 / 9, 3) - .5) * 40; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } n.putImageData(id, 0, 0);
    w.save(); w.globalAlpha = .13; w.globalCompositeOperation = 'overlay'; w.drawImage(nc, 0, 0, W, H); w.restore();
    w.save(); w.globalAlpha = .07; w.strokeStyle = '#fff'; w.lineWidth = 2; for (let k = 0; k < 9; k++) { w.beginPath(); w.moveTo(0, 180 + k * 110); w.lineTo(W, 120 + k * 110); w.stroke(); } w.restore(); return wc; }); }
  function wall(c, T, dark = 0) { c.drawImage(wallImg(T), 0, 0); if (dark > 0) { c.fillStyle = `rgba(8,12,17,${dark})`; c.fillRect(0, 0, W, H); } }
  // Menüleiste: o.app, o.clock (Text oder (t) => Text), o.date, o.menus, o.hiClock 0..1 (Uhr gelb hinterlegt), o.alpha
  function menubar(c, t, o = {}) { const T = Td(o.T), ink = T.menuInk, app = o.app || 'Seezotion'; c.save(); c.globalAlpha *= o.alpha == null ? 1 : o.alpha; c.fillStyle = T.menu; c.fillRect(0, 0, W, 30); hline(c, 0, W, 30, 'rgba(0,0,0,.08)');
    hex6(c, 26, 15, 8); c.lineWidth = 2; c.strokeStyle = ink; c.stroke(); let x = 50; T_(c, app, x, 16, F(700, 14, T.fam), ink); x += tw(c, app, F(700, 14, T.fam)) + 24;
    for (const m of (o.menus || ['Ablage', 'Bearbeiten', 'Darstellung', 'Fenster', 'Hilfe'])) { T_(c, m, x, 16, F(400, 14, T.fam), ink); x += tw(c, m, F(400, 14, T.fam)) + 22; }
    const tm = typeof o.clock === 'function' ? o.clock(t) : (o.clock || '04:30'), cw = tw(c, tm, F(500, 14, T.fam));
    if (o.hiClock > 0) { c.fillStyle = MX.rgba(T.warn, .25 + .3 * clamp(o.hiClock)); MX.rr(c, W - 26 - cw, 5, cw + 12, 22, 5); c.fill(); }
    T_(c, tm, W - 20, 16, F(500, 14, T.fam), ink, 'right'); T_(c, o.date || 'Mo. 9. Nov.', W - 30 - cw, 16, F(400, 14, T.fam), ink, 'right');
    ico(c, 'batt', W - 160 - cw, 8, 16, ink, 1.5); ico(c, 'wifi', W - 190 - cw, 6, 16, ink, 1.7); ico(c, 'search', W - 220 - cw, 8, 15, ink, 1.7); c.restore(); }
  const DOCK = ['files', 'zotion', 'cal', 'do', 'team', 'alarm', 'set'];
  // Dock: o.apps, o.open (Punkte), o.active, o.bounce {app: 0..1}, o.alpha
  function dock(c, t, o = {}) { const T = Td(o.T), apps = o.apps || T.dock || DOCK, open = (o.open || []).map(appKey), n = apps.length, s = 58, gap = 12, w = n * s + (n - 1) * gap + 28, x0 = (W - w) / 2, y0 = H - 88, bounce = o.bounce || {};
    c.save(); c.globalAlpha *= o.alpha == null ? 1 : o.alpha; MX.box(c, x0, y0, w, 78, 20, T.dockBg, T.dockLine);
    apps.forEach((k0, i) => { const k = appKey(k0), bx = x0 + 14 + i * (s + gap), bu = bounce[k] || bounce[k0] || 0, b = bu ? Math.abs(Math.sin(bu * Math.PI * 3)) * 14 * (1 - bu) : 0;
      appIcon(c, k, bx, y0 + 8 - b, s, T); if (open.includes(k)) { c.beginPath(); c.arc(bx + s / 2, y0 + 72, 2.4, 0, 7); c.fillStyle = k === appKey(o.active) ? T.menuInk : T.ink2; c.fill(); } }); c.restore(); }
  // Fenster mit Titelleiste; liefert Inhaltsrechteck {x, y, w, h}. o: app, title, focus, alpha, bg, tb (Höhe), sdx/sdy/blur (Schatten), T
  function win(c, x, y, w, h, o = {}) { const T = Td(o.T), tb = o.tb || 40, bg = o.bg || T.bg; c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha;
    c.shadowColor = T.winShadow || (T.dark ? 'rgba(0,0,0,.5)' : 'rgba(16,26,38,.28)'); c.shadowBlur = o.blur || 46; c.shadowOffsetX = o.sdx || 0; c.shadowOffsetY = o.sdy == null ? 18 : o.sdy; MX.box(c, x, y, w, h, 12, bg); c.restore();
    c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha; MX.rr(c, x, y, w, h, 12); c.clip(); c.fillStyle = bg; c.fillRect(x, y, w, h);
    c.fillStyle = o.tbCol || T.tb; c.fillRect(x, y, w, tb); hline(c, x, x + w, y + tb, T.line);
    const lights = T.dark ? ['#4A535E', '#454E58', '#404852'] : ['#C9CFD6', '#D3D8DE', '#DDE1E6'];
    if ((o.btn || T.btn) === 'square') [0, 1, 2].forEach(i => MX.box(c, x + 15 + i * 22, y + tb / 2 - 7, 14, 14, 2, i === 0 && o.focus !== false ? (o.closeCol || T.ink3) : null, o.focus === false ? T.line2 : T.ink3, 1.5));
    else [0, 1, 2].forEach(i => { c.beginPath(); c.arc(x + 20 + i * 18, y + tb / 2, 6, 0, 7); c.fillStyle = o.focus === false ? (T.dark ? '#363E48' : '#D9DDE2') : lights[i]; c.fill(); c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1; c.stroke(); });
    if (o.app) appIcon(c, o.app, x + 84, y + tb / 2 - 10, 20, T); const title = o.title == null && o.app ? APPS[appKey(o.app)] : o.title; if (title) T_(c, title, x + (o.app ? 112 : 84), y + tb / 2 + 1, F(500, 14, T.fam), T.winTitle || T.ink2);
    c.restore(); c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha; MX.box(c, x + .5, y + .5, w - 1, h - 1, 12, null, o.edge || T.winEdge || (T.dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.10)'), T.winEdgeW || 1); c.restore();
    return { x, y: y + tb + 1, w, h: h - tb - 1 }; }
  const clipR = (c, r) => { c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); };

  // ---------- Kamera ----------
  // keys: [[t, a, b, c, …], …] → interpolierte Werte; Übergang beginnt bei t und dauert dur
  const track = (keys, t, dur = .55) => { let k = 0; for (let i = 0; i < keys.length; i++) if (keys[i][0] <= t) k = i; const cur = keys[k], prv = keys[Math.max(0, k - 1)];
    const u = k === 0 ? 1 : ease((t - cur[0]) / dur); return cur.slice(1).map((v, i) => lerp(prv[i + 1], v, u)); };
  const camC = (cx, cy, z) => { z = Math.max(1, z); const hw = W / 2 / z, hh = H / 2 / z; return [clamp(cx, hw, W - hw), clamp(cy, hh, H - hh), z]; };
  const cam = (c, cx, cy, z) => { [cx, cy, z] = camC(cx, cy, z); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-cx, -cy); };
  const zoomFor = (px = 40, world = LF) => px / world;

  // ---------- Bühne: Schreibtisch + Fenster + Menüleiste (+ Kamera) ----------
  // o: T, cam [cx, cy, z] | keys (track), wins [{x,y,w,h, app, title, focus, alpha, scale, draw(c, t, r)}], app (Menüleiste), clock, date,
  //    dock {open, active, bounce} | false, menubar false, wallDark, over(c, t) (zuletzt, in Weltkoordinaten)
  function os(c, t, o = {}) { const T = Td(o.T); c.save(); const cv = o.keys ? track(o.keys, t, o.camDur || .55) : o.cam; if (cv) cam(c, cv[0], cv[1], cv[2]);
    wall(c, T, o.wallDark || 0); if (o.dock !== false) dock(c, t, { T, open: (o.wins || []).map(w => w.app), active: (o.wins || []).filter(w => w.focus !== false).map(w => w.app).pop(), ...(o.dock || {}) });
    for (const w of (o.wins || [])) { if (w.alpha != null && w.alpha <= 0) continue; c.save(); if (w.scale && w.scale !== 1) { c.translate(w.x + w.w / 2, w.y + w.h / 2); c.scale(w.scale, w.scale); c.translate(-w.x - w.w / 2, -w.y - w.h / 2); }
      const r = win(c, w.x, w.y, w.w, w.h, { T, ...w }); if (w.draw) { c.save(); if (w.alpha != null) c.globalAlpha *= w.alpha; MX.rr(c, w.x, w.y, w.w, w.h, 12); c.clip(); w.draw(c, t, r); c.restore(); } c.restore(); }
    if (o.over) o.over(c, t); if (o.menubar !== false) menubar(c, t, { T, app: o.app || APPS[appKey(((o.wins || []).filter(w => w.focus !== false).pop() || {}).app)] || 'Schreibtisch', clock: o.clock, date: o.date, hiClock: o.hiClock });
    c.restore(); }

  // ---------- Mitteilung ----------
  // o: app, appName, time, title, sub, subIcon, ts (Titelgröße), ty (Titel-y), dark, alpha, T
  function notif(c, x, y, w, h, o = {}) { const T = Td(o.T); c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha; c.shadowColor = 'rgba(0,0,0,.28)'; c.shadowBlur = 30; c.shadowOffsetY = 10;
    MX.box(c, x, y, w, h, 18, T.notifBg || (o.dark ? 'rgba(52,60,70,.86)' : T.dark ? 'rgba(40,47,56,.95)' : 'rgba(250,251,252,.94)')); c.shadowColor = 'transparent'; MX.box(c, x + .5, y + .5, w - 1, h - 1, 18, null, T.notifLine || (o.dark || T.dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.06)'));
    const dk = o.dark || T.dark, ink = T.notifInk || (dk ? '#fff' : T.ink), dim = T.notifDim || (dk ? 'rgba(255,255,255,.6)' : T.ink3), fa = T.fam;
    appIcon(c, o.app || 'cal', x + 18, y + 16, 34, T); T_(c, (o.appName || APPS[appKey(o.app || 'cal')]).toUpperCase(), x + 64, y + 34, F(600, 13, fa), dim);
    T_(c, o.time || 'jetzt', x + w - 20, y + 34, F(400, 13, fa), dim, 'right');
    if (o.title) { c.font = F(600, o.ts || 17, fa); T_(c, fit(c, o.title, w - 40), x + 20, y + (o.ty || 76), F(600, o.ts || 17, fa), ink); }
    if (o.sub) { let sx = x + 20; if (o.subIcon) { ico(c, o.subIcon, sx, y + (o.ty || 76) + 18, 14, dim); sx += 22; } T_(c, o.sub, sx, y + (o.ty || 76) + (o.sy || 26), F(400, o.ss || 14, fa), dim); }
    c.restore(); }

  // ---------- Sperrbildschirm (szos_lock) ----------
  // o: T, clock '04:30', date, light 0..1 (Morgenlicht), dark (Abdunklung), hint, A (Schläge),
  //    notifs [{app, appName, title, sub, subIcon, time, s, e, h}] gestapelt ab y0,
  //    alarm {line, s, e, app, appName, time, size, buttons, vibrate} = Mitteilung mit Liedzeile (Wörter im Takt), schiebt die anderen nach unten
  function lock(c, t, o = {}) { const T = Td(o.T), A = MX.audioOr(o.A), al = o.alarm, NX = o.x || 560, NW = o.w || 800;
    let sh = 0; if (al && o.vibrate !== false && t > al.s + .3 && t < (al.e != null ? al.e : al.line ? al.line.e + 1 : 1e9)) sh = Math.sin(t * 95) * 7 * A.pulse(t, .1);
    c.save(); c.translate(sh, 0); wall(c, T, 0); c.fillStyle = `rgba(10,15,21,${o.dark == null ? .74 : o.dark})`; c.fillRect(-20, 0, W + 40, H);
    const Lt = o.light || 0, g = c.createRadialGradient(W * .82, H * 1.1, 50, W * .82, H * 1.1, 1500); g.addColorStop(0, `rgba(170,184,198,${.42 * Lt})`); g.addColorStop(1, 'rgba(170,184,198,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    ico(c, 'lock', W / 2 - 11, 54, 22, 'rgba(255,255,255,.8)', 2);
    T_(c, o.date || 'Montag, 9. November', W / 2, 140, F(500, 30), 'rgba(255,255,255,.82)', 'center');
    T_(c, typeof o.clock === 'function' ? o.clock(t) : (o.clock || '04:30'), W / 2, 268, F(200, o.clockSize || 196), 'rgba(255,255,255,.94)', 'center');
    MX.box(c, W / 2 - 90, H - 22, 180, 6, 3, 'rgba(255,255,255,.75)');
    if (o.hint !== false) T_(c, o.hintText || 'Zum Entsperren nach oben wischen', W / 2, H - 52, F(400, 17), 'rgba(255,255,255,.55)', 'center');
    let y0 = o.y0 || 420, ah = 0, a2 = 0, size = (al && al.size) || 50, lh = size * 1.28, lay = null;
    if (al && al.line) { a2 = eout((t - al.s) / .45) * (al.e != null ? 1 - sst(al.e, al.e + .4, t) : 1); c.font = F(600, size, 'av'); lay = MX.layout(c, al.line.words, NW - 72, lh); ah = 120 + lay.height + (al.buttons === false ? 30 : 78); }
    const push = a2 > 0 ? (ah + 20) * sst(al.s, al.s + .5, t) : 0;
    (o.notifs || []).forEach((n, i) => { const a = eout((t - (n.s || 0)) / .5) * (n.e != null ? 1 - sst(n.e, n.e + .3, t) : 1); if (a <= 0) return; const h = n.h || (n.sub ? 112 : 96);
      const y = lerp(y0 + 50, y0, a) + push + (o.notifs.slice(0, i).reduce((s2, m) => s2 + (m.h || (m.sub ? 112 : 96)) + 16, 0));
      notif(c, NX, y, NW, h, { T, dark: 1, alpha: a, ty: n.sub ? 68 : 66, ...n }); });
    if (a2 > 0) { const y2 = lerp(y0 + 50, y0 - 20, a2); c.save(); notif(c, NX, y2, NW, ah, { T, dark: 1, alpha: a2, app: al.app || 'alarm', appName: al.appName || 'Wecker', time: al.time || (typeof o.clock === 'string' ? o.clock : '') });
      c.globalAlpha *= a2; MX.flow(c, al.line.words, NX + 36, y2 + 122, t, { font: F(600, size, 'av'), col: '#fff', maxW: NW - 72, lh, mode: 'pop' });
      if (al.buttons !== false) { const by = y2 + ah - 70; (al.buttons || ['Schlummern', 'Stopp']).forEach((s, i) => { const bx = NX + 24 + i * ((NW - 60) / 2 + 12); MX.box(c, bx, by, (NW - 60) / 2, 48, 12, 'rgba(255,255,255,.14)'); T_(c, s, bx + (NW - 60) / 4, by + 25, F(600, 18), '#fff', 'center'); }); }
      const p = A.pulse(t, .25, al.s + .3, al.line.e + 1); if (p > .02) { c.strokeStyle = MX.rgba(T.warn, p * .9); c.lineWidth = 3; MX.rr(c, NX + 18 - (1 - p) * 10, y2 + 16 - (1 - p) * 10, 34 + (1 - p) * 20, 34 + (1 - p) * 20, 10); c.stroke(); }
      c.restore(); }
    c.restore(); }
  // Entsperren: zeichnet draw(c, t) (z. B. lock) nach oben gleitend und ausblendend; u 0..1
  function unlock(c, u, draw) { u = ease(clamp(u)); c.save(); c.globalAlpha *= 1 - sst(.55, 1, u); c.translate(0, -u * H * .55); draw(c); c.restore(); }

  // ---------- App-Umschalter ----------
  // o: apps, names, s (Beginn), e (Ende), k (Index) ODER Wechsel auf jedem Schlag ab s, A, y, size
  function switcher(c, t, o = {}) { const T = Td(o.T), A = MX.audioOr(o.A), s0 = o.s || 0, a = sst(s0 - .05, s0 + .15, t) * (o.e != null ? 1 - sst(o.e - .25, o.e, t) : 1); if (a <= 0) return;
    const apps = (o.apps || ['zotion', 'cal', 'do', 'team', 'alarm']).map(appKey), n = apps.length, s = o.size || 120, w = n * s + (n + 1) * 26, x = (W - w) / 2, y = o.y || 440;
    const k = o.k != null ? o.k : Math.min(n - 1, A.count(t, s0 + .05)); c.save(); c.globalAlpha *= a; MX.box(c, x, y, w, s + 90, 28, T.switchBg || 'rgba(36,44,53,.82)', T.notifLine || null);
    apps.forEach((ap, i) => { const ix = x + 26 + i * (s + 26); if (i === k) MX.box(c, ix - 12, y + 18, s + 24, s + 24, 20, 'rgba(255,255,255,.18)'); appIcon(c, ap, ix, y + 30, s, T); });
    T_(c, (o.names || apps.map(p => APPS[p] || p))[k] || '', W / 2, y + s + 62, F(600, o.ls || 18, T.fam), T.notifInk || '#fff', 'center'); c.restore(); }

  window.SzApps = { W, H, LF, F, FAM, theme, themeTerm, ICONS, APPS, DOCK, appKey, mix, lum, contrast, toward,
    tw, fit, text: T_, lyr, layoutW, words, ico, appIcon, avatar, initials, heroRect, people, PDEF, av, nameOf, dotCol, at, since,
    hline, vline, chip, circ, sq, btn, cursor, caret, wallImg, wall, menubar, dock, win, clipR, track, cam, camC, zoomFor, os, notif, lock, unlock, switcher,
    _T: Td, _P: Pd };
})();

// ================= App-Ansichten (Seezotion-Seite, SeezCal, SeezDo, SeezTeam, Board, Vorgang) =================
(() => {
  const S = window.SzApps; if (!S) return;
  const { clamp, lerp, sst, ease, eout, eob, rng } = MX.U, { F, LF, ico, chip, circ, sq, btn, cursor, caret, hline, vline, av, lyr, fit, tw, words, at, since } = S;
  const T_ = S.text, Td = S._T, Pd = S._P;
  const strip = s => String(s).replace(/[.,!?:;„“"»«…]/g, '');
  const wl = L => words(L), sOf = L => (L && L.words && L.words.length ? L.words[0].s : L ? L.s || 0 : 1e9), eOf = L => (L && L.words && L.words.length ? L.words[L.words.length - 1].e : L ? L.e || 0 : 1e9);
  const wAt = (L, i) => { const ws = wl(L); return ws.length ? ws[clamp(i < 0 ? ws.length + i : i, 0, ws.length - 1)] : { w: '', s: 1e9, e: 1e9 }; };

  // ================= Seezotion =================
  function zSide(c, r, o = {}) { const T = Td(o.T), w = o.w || 250; c.fillStyle = T.side; c.fillRect(r.x, r.y, w, r.h); vline(c, r.x + w, r.y, r.y + r.h, T.line);
    let y = r.y + 14; av(c, o.P, o.me || 'me', r.x + 26, y + 12, 12, { ring: o.ring }); c.font = F(600, 14); T_(c, fit(c, o.space || (S.nameOf(o.P, o.me || 'me') + 's Bereich'), w - 80), r.x + 46, y + 13, F(600, 14), T.ink); ico(c, 'chevd', r.x + w - 90, y + 6, 12, T.ink3);
    y += 40; for (const [ic, s] of [['search', 'Suchen'], ['home', 'Start'], ['bell', 'Posteingang'], ['gear', 'Einstellungen']]) { ico(c, ic, r.x + 16, y - 1, 15, T.ink3); T_(c, s, r.x + 42, y + 7, F(500, 14), T.ink2); y += 30; }
    y += 14; T_(c, 'Privat', r.x + 16, y, F(600, 12), T.ink3); y += 18;
    for (const p of (o.pages || [])) { const d = p.depth || 0; if (p.sel) MX.box(c, r.x + 8, y - 2, w - 16, 28, 6, T.sel);
      ico(c, d ? 'chev' : 'chevd', r.x + 14 + d * 16, y + 6, 11, T.ink4, 1.5); ico(c, p.ic || 'page', r.x + 30 + d * 16, y + 4, 15, p.sel ? T.hi : T.ink3);
      c.font = F(p.sel ? 600 : 500, 14); T_(c, fit(c, p.n, w - 70 - d * 16 - (p.badge ? 26 : 0)), r.x + 54 + d * 16, y + 13, F(p.sel ? 600 : 500, 14), p.sel ? T.ink : T.ink2);
      if (p.badge) { MX.box(c, r.x + w - 34, y + 5, 20, 16, 8, T.warn); T_(c, p.badge, r.x + w - 24, y + 14, F(700, 10), '#151A1F', 'center'); } y += 30; }
    y += 6; ico(c, 'plus', r.x + 16, y + 2, 14, T.ink3); T_(c, 'Neue Seite', r.x + 42, y + 9, F(500, 14), T.ink3);
    hline(c, r.x, r.x + w, r.y + r.h - 48, T.line); ico(c, 'users', r.x + 16, r.y + r.h - 32, 15, T.ink3); T_(c, 'Mitglieder einladen', r.x + 42, r.y + r.h - 24, F(500, 13), T.ink3); return r.x + w; }
  function zTop(c, x, y, w, crumbs, edited, o = {}) { const T = Td(o.T); let cx = x + 20; crumbs.forEach((s, i) => { const f = F(i === crumbs.length - 1 ? 500 : 400, 14); T_(c, s, cx, y + 22, f, i === crumbs.length - 1 ? T.ink : T.ink3); cx += tw(c, s, f) + 8;
      if (i < crumbs.length - 1) { T_(c, '/', cx, y + 22, F(400, 14), T.ink4); cx += 14; } });
    T_(c, edited || '', x + w - 170, y + 22, F(400, 13), T.ink3, 'right'); T_(c, 'Teilen', x + w - 100, y + 22, F(500, 14), T.ink); ico(c, 'dots', x + w - 44, y + 14, 16, T.ink2); }
  const zProp = (c, x, y, ic, label, T, lw = 190) => { T = Td(T); ico(c, ic, x, y - 8, 15, T.ink3); T_(c, label, x + 26, y, F(400, 14), T.ink3); return x + lw; };
  // Titelbild: Stahl/Morgenlicht, gestufte Linien wie Stockwerke; lvl = wie viele Stufen
  function zCover(c, x, y, w, h, lvl = 1, T) { T = Td(T); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, S.mix(T.steelD, '#1E2833', .35)); g.addColorStop(1, S.mix(T.steel, '#9AB0C4', .45)); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2; for (let k = 0; k < 14; k++) { const sx = x + 60 + k * 90; c.beginPath(); c.moveTo(sx, y + h); c.lineTo(sx, y + h - 20 - k * 9 * lvl); c.lineTo(sx + 90, y + h - 20 - k * 9 * lvl); c.stroke(); }
    const rg = c.createRadialGradient(x + w * .85, y - 40, 10, x + w * .85, y - 40, w * .6); rg.addColorStop(0, 'rgba(245,232,200,.55)'); rg.addColorStop(1, 'rgba(245,232,200,0)'); c.fillStyle = rg; c.fillRect(x, y, w, h); c.restore(); }
  function zPageIcon(c, x, y, s, T, ic) { T = Td(T); MX.box(c, x, y, s, s, s * .2, T.white, T.line); if (ic) { ico(c, ic, x + s * .2, y + s * .2, s * .6, T.steel, 2); return; } c.save(); c.translate(x + s / 2, y + s / 2); const k = s / 80; c.scale(k, k); c.strokeStyle = T.steel; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-22, 22); c.lineTo(-22, 8); c.lineTo(-6, 8); c.lineTo(-6, -6); c.lineTo(10, -6); c.lineTo(10, -20); c.lineTo(24, -20); c.stroke(); c.fillStyle = T.gold; c.beginPath(); c.moveTo(17, -34); c.lineTo(26, -24); c.lineTo(8, -24); c.closePath(); c.fill(); c.restore(); }

  // ---------- Seite (Hook) ----------
  // Blöcke in Seiten-y (oben = 0). Reihenfolge fest, ein Block erscheint, wenn seine Rolle eine Liedzeile hat (oder in o.blocks steht).
  const ROLES = ['callout', 'table', 'quote', 'comment', 'repeat', 'tag', 'task', 'timeline'];
  const BLOCKS = [['callout', 112, 51], ['table', 204, 88], ['quote', 102, 34], ['comment', 130, 50], ['tag', 120, 30], ['task', 214, 70], ['timeline', 230, 102]];
  const roleLine = o => { const roles = o.roles || ROLES, lines = o.lines || []; return name => { const i = roles.indexOf(name); return i >= 0 && i < lines.length ? lines[i] : null; }; };
  function pageLayout(o = {}) { const R = roleLine(o), forced = o.blocks || []; let y = 462; const at2 = {}, list = [];
    for (const [k, h, off] of BLOCKS) { if (!R(k) && !forced.includes(k)) continue; list.push({ k, y, h }); at2[k] = y + off; y += h; }
    at2.repeat = at2.callout != null ? at2.callout - 22 : 440; at2.head = 300; return { blocks: list, anchor: at2, height: y + 40 }; }
  // o: T, P, x (linker Rand des Inhalts), w (960), px/pw (Titelbild-Breite), lines, roles, level (1|2), A, title, me (wer verantwortlich),
  //    status {free, busy, planned}, freeAt (Zeit; Standard: letztes Wort der Callout-Zeile), due, progress [erledigt, gesamt],
  //    head ['Name','Arbeit','Schicht'], extra ['06:00–14:00','05:00–13:00'], quoteBy, commentBy, readBy, tags (Stufe 2), stuck (nicht löschbares Etikett),
  //    task {label, chip, more, days}, timeline {labels, bars, from, years}
  function page(c, t, o = {}) { const T = Td(o.T), P = o.P, A = MX.audioOr(o.A), R = roleLine(o), lvl = o.level || 1, full = lvl >= 2, CL = o.x || 0, CW = o.w || 960, LY = pageLayout(o), ys = {};
    for (const b of LY.blocks) ys[b.k] = b.y;
    const dimC = T.ink4, flow = (L, x, y, oo = {}) => L && lyr(c, wl(L), x, y, t, { T, size: oo.size || LF, w: oo.w || 500, maxW: oo.maxW || CW - 100, dim: full ? dimC : null, col: oo.col || T.ink, mode: oo.mode || 'pop' });
    const word = (w, x, y, font) => { c.font = font; const k = sst(w.s - .04, w.s + .12, t); if (full) { c.fillStyle = dimC; c.globalAlpha = 1 - k; c.fillText(w.w, x, y); }
      c.globalAlpha = k; c.fillStyle = (t < w.e + .05 && t > w.s - .04) ? T.hi : T.ink; c.fillText(w.w, x, y + (1 - k) * 4); c.globalAlpha = 1; };
    const L0 = R('callout'), rp = R('repeat'), t0 = L0 ? sOf(L0) : (o.titleAt != null ? o.titleAt : -1);
    zCover(c, o.px == null ? CL - 200 : o.px, 0, o.pw || CW + 400, 150, lvl, T); zPageIcon(c, CL, 106, 84, T, o.pageIcon);
    // Titel: wird beim ersten Wort getippt (Stufe 1), steht in Stufe 2
    const tf = F(700, 46, 'av'), ttl = o.title || 'Aufstiegstraum'; const n = full ? ttl.length : Math.round(ttl.length * clamp((t - t0 + .05) / .45)); T_(c, ttl.slice(0, n), CL, 262, tf, T.ink);
    if (n < ttl.length) caret(c, CL + tw(c, ttl.slice(0, n), tf) + 3, 240, 44, t, T.ink);
    // Eigenschaften: Status springt auf dem Schlüsselwort auf „frei“, beim Wiederholen flackert er auf den Schlägen
    const fr = o.freeAt != null ? o.freeAt : L0 ? wAt(L0, -1).s : 1e9, stx = o.status || {}; let st = full ? (t < fr ? 1 : 0) : (t < fr ? 2 : 0);
    if (rp && t > sOf(rp) && t < eOf(rp) + .3) { const k = A.count(t, sOf(rp)); st = (k % 2 === 1 && t < wAt(rp, -1).s) ? 1 : 0; }
    if (full && rp && t > eOf(rp) + .3) st = Math.floor(t * 3.1) % 7 === 0 ? 1 : 0;
    const stc = [[stx.free || 'frei', T.greenL, T.dark ? '#7FD3A8' : '#1F6E49', T.green], [stx.busy || 'in Schicht', T.warnL, T.warnD, T.warn], [stx.planned || 'geplant', T.side, T.ink2, T.grey]][st];
    let y = 300; let vx = zProp(c, CL, y, 'sun', 'Status', T); const pk = st === 0 && t > fr ? Math.exp(-(t - fr) / .2) : 0;
    c.save(); c.translate(vx, y); c.scale(1 + pk * .25, 1 + pk * .25); chip(c, stc[0], 0, -13, { T, bg: stc[1], fg: stc[2], dot: stc[3], h: 26, font: F(600, 14) }); c.restore();
    const me = o.me || 'me'; y += 36; vx = zProp(c, CL, y, 'user', 'Verantwortlich', T); av(c, P, me, vx + 12, y, 12); T_(c, S.nameOf(P, me), vx + 32, y + 1, F(500, 15), T.ink);
    y += 36; vx = zProp(c, CL, y, 'cal', 'Fällig', T); if (full) chip(c, o.dueLate || 'überfällig', vx, y - 13, { T, bg: T.warnL, fg: T.warnD, h: 26, font: F(600, 14), dot: T.warn }); else T_(c, o.due || 'irgendwann', vx, y + 1, F(400, 15), T.ink2);
    const pr = o.progress || (full ? [2, 17] : [0, 3]); y += 36; vx = zProp(c, CL, y, 'check', 'Fortschritt', T); MX.box(c, vx, y - 4, 180, 8, 4, T.line); MX.box(c, vx, y - 4, Math.max(2, 180 * pr[0] / pr[1]), 8, 4, T.steel); T_(c, `${pr[0]} von ${pr[1]}`, vx + 196, y + 1, F(400, 14), T.ink3);
    hline(c, CL, CL + CW, 444, T.line);
    // Callout: Leitzeile, beim Wiederholen die Wiederholungszeile mit Zähler ×n auf den Schlägen
    if (ys.callout != null) { const Y = ys.callout; MX.box(c, CL, Y, CW, 80, 8, T.paper); ico(c, 'up', CL + 22, Y + 26, 26, T.gold, 2.6);
      if (!rp || t < sOf(rp) - .3) flow(L0, CL + 66, Y + 51, { maxW: CW - 150 }); else lyr(c, wl(rp), CL + 66, Y + 51, t, { T, size: LF, w: 500, maxW: CW - 150, dim: T.ink3 });
      if (rp && t > sOf(rp) - .3) { const k = A.count(Math.min(t, eOf(rp)), sOf(rp)); MX.box(c, CL + CW - 64, Y + 26, 44, 26, 13, T.warnL); T_(c, '×' + (2 + k + (full ? 3 : 0)), CL + CW - 42, Y + 40, F(700, 13), T.warnD, 'center'); } }
    // Tabelle: Wörter der Zeile auf zwei Zeilen verteilt (erstes Wort = Spalte 1, Rest = Spalte 2), Stufe 2 mit Zusatzspalte
    if (ys.table != null) { const Y = ys.table, L1 = R('table'), ws = wl(L1), half = ws.length <= 3 ? ws.length : Math.ceil(ws.length / 2), rows = [ws.slice(0, half), ws.slice(half)], head = o.head || ['Name', 'Arbeit', 'Schicht'], tW = full ? Math.min(CW, 900) : Math.min(CW, 700);
      ico(c, 'list', CL, Y, 16, T.ink3); T_(c, o.tableTitle || 'Herkunft', CL + 26, Y + 9, F(600, 15), T.ink2);
      MX.box(c, CL, Y + 26, tW, 144, 8, T.white, T.line); c.fillStyle = T.paper; MX.rr(c, CL + 1, Y + 27, tW - 2, 35, 7); c.fill(); hline(c, CL, CL + tW, Y + 62, T.line); hline(c, CL, CL + tW, Y + 116, T.line); vline(c, CL + 260, Y + 26, Y + 170, T.line); if (full) vline(c, CL + 680, Y + 26, Y + 170, T.line);
      ico(c, 'user', CL + 16, Y + 36, 14, T.ink3); T_(c, head[0], CL + 38, Y + 45, F(500, 13), T.ink3); ico(c, 'tag', CL + 276, Y + 36, 14, T.ink3); T_(c, head[1], CL + 298, Y + 45, F(500, 13), T.ink3);
      if (full) { const ex = o.extra || ['06:00–14:00', '05:00–13:00']; ico(c, 'clock', CL + 696, Y + 36, 14, T.ink3); T_(c, head[2] || '', CL + 718, Y + 45, F(500, 13), T.ink3); T_(c, ex[0] || '', CL + 696, Y + 90, F(400, 15), T.ink2); T_(c, ex[1] || '', CL + 696, Y + 144, F(400, 15), T.ink2);
        chip(c, o.extraChip || 'täglich', CL + 800, Y + 131, { T, h: 24, font: F(500, 12), bg: T.warnL, fg: T.warnD }); }
      const lf = F(500, LF, 'av'); c.font = lf; const sp = c.measureText(' ').width;
      rows.forEach((rw, ri) => { const yy = Y + 100 + ri * 54; rw.forEach((w2, wi) => { if (wi === 0) { word(w2, CL + 18, yy, lf); return; } let x = CL + 278; for (let j = 1; j < wi; j++) x += tw(c, rw[j].w, lf) + sp; if (x < CL + (full ? 670 : tW - 10)) word(w2, x, yy, lf); }); }); }
    // Zitatblock
    if (ys.quote != null) { const Y = ys.quote, L2 = R('quote'); if (full || t > sOf(L2) - .4) { c.fillStyle = T.ink; c.fillRect(CL, Y, 4, 78); } flow(L2, CL + 26, Y + 37, { w: 'italic 500', size: 28 });
      if (t > sOf(L2) || full) T_(c, o.quoteBy || ('— ' + S.nameOf(P, 'mama') + ' und ' + S.nameOf(P, 'papa')), CL + 26, Y + 68, F(400, 14), T.ink3);
      if (full) { ico(c, 'chat', CL + CW - 60, Y + 12, 16, T.ink3); T_(c, '4', CL + CW - 38, Y + 21, F(500, 13), T.ink3); } }
    // Kommentar
    if (ys.comment != null) { const Y = ys.comment, L3 = R('comment'), ca = full ? 1 : sst(sOf(L3) - .5, sOf(L3) - .1, t), by = o.commentBy || me;
      if (ca > 0) { c.save(); c.globalAlpha *= ca; MX.box(c, CL, Y, CW, 104, 10, T.white, T.line); av(c, P, by, CL + 30, Y + 30, 14); const nm = S.nameOf(P, by); T_(c, nm, CL + 54, Y + 30, F(700, 14), T.ink);
        T_(c, 'Kommentar · ' + (full ? '03:12' : (o.commentTime || '04:31')), CL + 66 + tw(c, nm, F(700, 14)), Y + 30, F(400, 13), T.ink3);
        if (full) T_(c, o.readBy || ('Gelesen von ' + S.nameOf(P, 'mama') + ', ' + S.nameOf(P, 'papa')), CL + CW - 20, Y + 30, F(400, 13), T.ink3, 'right'); c.restore(); flow(L3, CL + 54, Y + 78, { maxW: CW - 90 }); } }
    // Textblock + Etiketten: das letzte (aus der Zeile) lässt sich nicht löschen – Mauszeiger klickt zweimal auf ×, Etikett wackelt
    if (ys.tag != null) { const Y = ys.tag, L5 = R('tag'); flow(L5, CL, Y + 30, { maxW: CW }); const ta = full ? 1 : sst(sOf(L5) - .1, sOf(L5) + .2, t);
      if (ta > 0) { c.save(); c.globalAlpha *= ta; let x = zProp(c, CL, Y + 72, 'tag', 'Etiketten', T);
        if (full) for (const s of (o.tags || ['Öl', 'Eisen', 'Staub'])) x += chip(c, s, x, Y + 59, { T, h: 26, font: F(500, 14), bg: T.side, fg: T.ink2 }) + 8;
        const ws = wl(L5), stuck = o.stuck || strip(ws.slice(-2).map(w2 => w2.w).join(' ')) || 'Etikett', n5 = ws.length;
        const clicks = n5 ? [wAt(L5, Math.floor(n5 * .2)).s + .1, wAt(L5, Math.floor(n5 * .75)).s + .15] : [], lc = clicks.filter(k => k <= t).pop(), sh = lc ? Math.sin((t - lc) * 60) * 6 * Math.exp(-(t - lc) / .15) : 0;
        const cw = chip(c, stuck, x + sh, Y + 59, { T, h: 26, font: F(600, 14), bg: T.dark ? '#323B46' : '#DCE0E4', fg: T.dark ? '#E8ECF1' : '#2F3943', x: 1, stroke: lc && t - lc < .25 ? T.red : null });
        const xx = x + cw - 14; if (t > sOf(L5) && t < eOf(L5) + .4) { const u = sst(sOf(L5), sOf(L5) + .6, t); cursor(c, lerp(xx + 120, xx, u), lerp(Y + 130, Y + 74, u), lc && t - lc < .12 ? 1 : 0, 1.1); } c.restore(); } }
    // Eingebettete SeezDo-Aufgabe (wiederkehrend); Stufe 2: überfällige Wiederholungen + „+ n weitere“
    if (ys.task != null) { const Y = ys.task, L6 = R('task'), ea = full ? 1 : sst(sOf(L6) - .6, sOf(L6) - .1, t), tk = o.task || {};
      if (ea > 0) { c.save(); c.globalAlpha *= ea; MX.box(c, CL, Y, CW, 186, 10, T.white, T.line); S.appIcon(c, 'do', CL + 14, Y + 10, 20, T);
        T_(c, 'SeezDo · Wiederkehrend', CL + 44, Y + 21, F(600, 13), T.ink2); c.font = F(500, 12); const ct = tk.chip || 'Täglich · 22:00', cwid = tw(c, ct, F(500, 12)) + 28; chip(c, ct, CL + CW - cwid - 20, Y + 8, { T, h: 24, font: F(500, 12), dot: T.gold, bg: T.goldL, fg: T.goldD }); hline(c, CL, CL + CW, Y + 36, T.line);
        circ(c, CL + 32, Y + 66, 12, 0, null, T); c.restore(); flow(L6, CL + 60, Y + 76, { maxW: CW - 90 });
        c.save(); c.globalAlpha *= ea; ico(c, 'repeat', CL + 60, Y + 92, 14, T.ink3); T_(c, tk.every || 'Wiederholt sich jeden Tag', CL + 82, Y + 100, F(400, 13), T.ink3);
        const days = tk.days || ['Di. 10. Nov.', 'Mi. 11. Nov.', 'Do. 12. Nov.'], label = tk.label || (wl(L6).slice(0, 3).map(w2 => strip(w2.w)).join(' ') + ' …'), nShow = full ? 2 : Math.min(2, A.count(t, sOf(L6)));
        for (let i = 0; i < nShow; i++) { const yy = Y + 132 + i * 30; circ(c, CL + 32, yy, 9, 0, null, T); c.font = F(500, 14); const lb = fit(c, label, 170); T_(c, lb, CL + 60, yy + 1, F(500, 14), T.ink2);
          T_(c, days[i] || '', CL + 240, yy + 1, F(400, 13), T.ink3); if (full) chip(c, o.dueLate || 'überfällig', CL + 340, yy - 11, { T, h: 22, font: F(600, 12), bg: T.warnL, fg: T.warnD }); }
        if (full) T_(c, tk.more || '+ 14 weitere', CL + CW - 20, Y + 163, F(500, 13), T.warnD, 'right'); c.restore(); } }
    // Zeitachse mit zwei Balken; auf einem Wort der Zeile reißt der erste Balken (Stufe 2: auch der zweite halb)
    if (ys.timeline != null) { const Y = ys.timeline, L7 = R('timeline'), za = full ? 1 : sst(sOf(L7) - .7, sOf(L7) - .2, t), tl = o.timeline || {};
      if (za > 0) { c.save(); c.globalAlpha *= za; ico(c, 'gantt', CL, Y, 16, T.ink3); T_(c, tl.title || 'Zeitachse', CL + 26, Y + 9, F(600, 15), T.ink2); c.restore();
        flow(L7, CL, Y + 60, { maxW: CW }); c.save(); c.globalAlpha *= za; const yrs = tl.years || (full ? 9 : 5), from = tl.from || 2026, sx = CL + 150, sw = CW - 150, crackW = wAt(L7, tl.crackWord != null ? tl.crackWord : Math.min(6, wl(L7).length - 1));
        for (let k = 0; k < yrs; k++) { const x = sx + k * sw / yrs; vline(c, x, Y + 80, Y + 212, T.line); T_(c, String(from + k), x + 6, Y + 92, F(500, 12), T.ink3); }
        const labels = tl.labels || ['euer Körper', 'meiner'], bars = tl.bars || [S.nameOf(P, 'mama') + ', ' + S.nameOf(P, 'papa'), S.nameOf(P, me)];
        [[Y + 124, '#7F8B97'], [Y + 172, T.steel]].forEach(([yy, col], i) => { T_(c, labels[i] || '', CL, yy + 15, F(500, 14), T.ink2); const bw = sw * (full ? .97 : .9) * (i ? 1 : .96);
          const crk = i === 0 ? sst(crackW.s - .05, crackW.s + .25, t) : (full ? sst(crackW.s, crackW.s + .4, t) * .5 : 0), cx = sx + bw * (i ? .7 : .58);
          if (crk <= 0) MX.box(c, sx, yy, bw, 30, 6, col); else { const gap = crk * 16; MX.box(c, sx, yy, cx - sx - gap / 2, 30, 6, col); MX.box(c, cx + gap / 2, yy, sx + bw - cx - gap / 2, 30, 6, col);
            c.fillStyle = col; c.beginPath(); c.moveTo(cx - gap / 2 - 1, yy); for (let k = 0; k <= 6; k++) c.lineTo(cx - gap / 2 + (k % 2 ? 5 : -1) * crk, yy + k * 5); c.lineTo(cx - gap / 2 - 1, yy + 30); c.fill(); c.fillRect(cx - gap / 2, yy + 13, gap, 3); }
          c.font = F(600, 13); T_(c, fit(c, bars[i] || '', bw * .5), sx + 12, yy + 16, F(600, 13), '#fff'); }); c.restore(); } }
    return LY; }

  // Ganze Hook-Ansicht. o: wie page + tIn (Beginn der Ansicht), win [x,y,w,h], pages (Seitenleiste), crumbs, edited, app, clock, date, cam (false = ohne Zoom),
  //   zoom (1.72), open (Fenster öffnet sich bei tIn, nur Stufe 1)
  function hook(c, t, o = {}) { const T = Td(o.T), lvl = o.level || 1, full = lvl >= 2, tIn = o.tIn || 0, [WX, WY, WW, WH] = o.win || [150, 58, 1620, 930], SW = 250, PX = WX + SW, PW = WW - SW, VY = WY + 41 + 44, VH = WY + WH - VY, CW = 960, CL = PX + (PW - CW) / 2;
    const LY = pageLayout(o), R = roleLine(o), A2 = LY.anchor, z = o.zoom || 1.72, ttl = o.title || 'Aufstiegstraum';
    // Kamera: pro Zeile ein Schlüssel [Zeit, Bildlauf, cx, cy, zoom]; Bildlauf bringt den Block in die Bildmitte
    const keys = [[tIn, 0, 960, 540, 1]]; const ev = []; for (const k of ROLES) { const L = R(k); if (L && A2[k] != null) ev.push([sOf(L) - .32, k]); } ev.sort((a, b) => a[0] - b[0]);
    if (ev.length) keys.push([Math.max(tIn + .01, Math.min(tIn + (full ? .5 : 2.3), ev[0][0] - 1)), 0, 1010, 470, 1.32]);
    for (const [tt, k] of ev) keys.push([Math.max(tt, keys[keys.length - 1][0] + .01), Math.max(0, A2[k] - 380), 1030, VY + 380, z]);
    const camOn = o.cam !== false, [scroll, cx, cy, zz] = camOn ? S.track(keys, t, .5) : [o.scroll || 0, 960, 540, 1];
    c.save(); S.cam(c, cx, cy, zz); S.wall(c, T); S.dock(c, t, { T, open: ['zotion', 'cal', 'do', 'team'], active: 'zotion' });
    const op = full || o.open === false ? 1 : eout((t - tIn - .4) / .8); c.save(); c.translate(WX + WW / 2, WY + WH / 2); c.scale(lerp(.94, 1, op), lerp(.94, 1, op)); c.translate(-WX - WW / 2, -WY - WH / 2); c.globalAlpha *= clamp(op);
    const r = S.win(c, WX, WY, WW, WH, { T, app: 'zotion', title: 'Seezotion' }); const first = R('callout');
    const pages = o.pages || (full ? [{ n: ttl, sel: 1, ic: 'up', badge: '6' }, { n: 'Unteraufgaben', ic: 'list', depth: 1 }, { n: 'Zeitachse', ic: 'gantt', depth: 1 }, { n: 'Lernplan', ic: 'page', badge: '3' }, { n: 'Bewerbungen', ic: 'doc' }, { n: 'Schichtplan ' + S.nameOf(o.P, 'papa'), ic: 'cal' }, { n: 'Familie', ic: 'users' }, { n: 'Papiere', ic: 'folder' }]
      : [{ n: first && t < sOf(first) ? 'Ohne Titel' : ttl, sel: 1, ic: 'up' }, { n: 'Lernplan', ic: 'page' }, { n: 'Bewerbungen', ic: 'doc' }, { n: 'Familie', ic: 'users' }]);
    c.save(); MX.rr(c, WX, WY, WW, WH, 12); c.clip(); zSide(c, r, { T, P: o.P, me: o.me, pages, space: o.space });
    c.fillStyle = T.white; c.fillRect(PX + 1, r.y, PW - 1, r.h); zTop(c, PX, r.y, PW, o.crumbs || ['Privat', ttl], o.edited || (full ? 'Bearbeitet vor 1 Min.' : 'Bearbeitet gerade eben'), { T }); hline(c, PX, PX + PW, VY - 1, T.line);
    c.save(); c.beginPath(); c.rect(PX + 1, VY, PW - 1, VH - 12); c.clip(); c.translate(0, VY - scroll); page(c, t, { ...o, T, x: CL, w: CW, px: PX, pw: PW }); c.restore();
    const ph = Math.max(LY.height, VH + 1), sbh = VH * VH / ph; MX.box(c, WX + WW - 10, VY + 4 + (VH - sbh - 8) * clamp(scroll / (ph - VH)), 5, sbh, 3, 'rgba(0,0,0,.18)');
    c.restore(); c.restore(); S.menubar(c, t, { T, app: 'Seezotion', clock: o.clock, date: o.date }); c.restore(); return { keys, layout: LY }; }

  // ================= SeezCal =================
  const DAYS = ['Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.', 'So.'];
  // Geometrie der Wochenansicht: r = Inhaltsrechteck, h0..h1 sichtbare Stunden (h1 darf > 24), side = Breite der Seitenleiste (0 = ohne)
  const calGeom = (r, h0, h1, side = 230, top = 112, n = 7) => { const gx = r.x + side + 64, gy = r.y + top, gw = r.x + r.w - gx - 16, gh = r.y + r.h - gy - 10, cw = gw / n, rh = gh / (h1 - h0);
    return { r, side, top, n, gx, gy, gw, gh, cw, rh, h0, h1, X: d => gx + d * cw, Y: h => gy + (h - h0) * rh }; };
  // o: T, month ('November 2026'), head, first (Tageszahl Montag), today, cals [[Name, Farbe]], night (22–06 grau), days (Spaltentitel), toolbar false
  function calView(c, g, o = {}) { const T = Td(o.T), r = g.r, first = o.first || 9, n = g.n || 7, days = o.days || DAYS; c.fillStyle = T.white; c.fillRect(r.x, r.y, r.w, r.h);
    if (g.side > 0) { c.fillStyle = T.side; c.fillRect(r.x, r.y, g.side, r.h); vline(c, r.x + g.side, r.y, r.y + r.h, T.line);
      T_(c, o.month || 'November 2026', r.x + 20, r.y + 34, F(600, 14), T.ink); ['M', 'D', 'M', 'D', 'F', 'S', 'S'].forEach((d, i) => T_(c, d, r.x + 28 + i * 27, r.y + 62, F(500, 11), T.ink3, 'center'));
      for (let k = 0; k < 35; k++) { const day = k - 5, dx = r.x + 28 + (k % 7) * 27, dy = r.y + 86 + Math.floor(k / 7) * 26; if (day < 1 || day > 30) continue; const sel = day >= first && day < first + 7;
        if (day === first + (o.today || 0)) { c.beginPath(); c.arc(dx, dy, 11, 0, 7); c.fillStyle = T.steel; c.fill(); } T_(c, String(day), dx, dy + 1, F(day === first + (o.today || 0) ? 700 : 400, 12), day === first + (o.today || 0) ? '#fff' : sel ? T.ink : T.ink2, 'center'); }
      let ly = r.y + 250; T_(c, 'Kalender', r.x + 20, ly, F(600, 12), T.ink3); ly += 26;
      for (const [nm, col] of (o.cals || [['Familie', T.steel], ['Schicht', T.shiftCol], ['Lernen', T.gold]])) { sq(c, r.x + 20, ly - 8, 16, 1, col, T); T_(c, nm, r.x + 46, ly + 1, F(500, 13), T.ink2); ly += 28; } }
    if (o.toolbar !== false) { const ty = r.y + 30; btn(c, 'Heute', g.gx - 50, ty - 15, { T, h: 30 }); ico(c, 'chev', g.gx + 30, ty - 8, 16, T.ink2); c.save(); c.translate(g.gx + 38, ty + 8); c.scale(-1, 1); ico(c, 'chev', 0, -16, 16, T.ink2); c.restore();
      T_(c, o.head || o.month || 'November 2026', g.gx + 70, ty + 1, F(600, 20, 'av'), T.ink); const sx = r.x + r.w - 260; MX.box(c, sx, ty - 15, 240, 30, 7, T.side, T.line);
      ['Tag', 'Woche', 'Monat'].forEach((s, i) => { if (i === 1) MX.box(c, sx + 3 + i * 78, ty - 12, 78, 24, 5, T.white, T.line); T_(c, s, sx + 42 + i * 78, ty + 1, F(i === 1 ? 600 : 500, 13), i === 1 ? T.ink : T.ink2, 'center'); }); }
    for (let d = 0; d < n; d++) { const x = g.X(d) + g.cw / 2, td = d === (o.today == null ? 0 : o.today); T_(c, days[d] || '', x, g.gy - 46, F(500, 12), T.ink3, 'center'); if (td) { c.beginPath(); c.arc(x, g.gy - 20, 15, 0, 7); c.fillStyle = T.steel; c.fill(); }
      if (o.dates !== false) T_(c, String(first + d), x, g.gy - 19, F(600, 18), td ? '#fff' : T.ink, 'center'); }
    hline(c, g.gx - 64, g.gx + g.gw, g.gy, T.line2);
    c.save(); c.beginPath(); c.rect(g.gx - 64, g.gy, g.gw + 64, g.gh); c.clip(); if (o.night) { c.fillStyle = T.dark ? '#1B2128' : '#F4F6F9'; for (let h = Math.floor(g.h0); h < g.h1; h++) { const hh = ((h % 24) + 24) % 24; if (hh >= 22 || hh < 6) c.fillRect(g.gx, g.Y(h), g.gw, g.rh); } }
    const step = g.rh < 26 ? 2 : 1; for (let h = Math.ceil(g.h0); h <= g.h1; h += step) { const y = g.Y(h); hline(c, g.gx, g.gx + g.gw, y, T.line); T_(c, String(((h % 24) + 24) % 24).padStart(2, '0') + ':00', g.gx - 10, y + 1, F(400, 11), T.ink3, 'right'); }
    for (let d = 0; d <= n; d++) vline(c, g.X(d), g.gy, g.gy + g.gh, T.line); c.restore(); }
  // Termin: d Tag, a..b Stunden (Dezimal); o: sub, rep (Wiederholung), owner (wer, Avatar unten rechts), solid, sel, alpha, fs, w (Spalten), strike (0..1)
  function calEvt(c, g, d, a, b, title, col, o = {}) { const T = Td(o.T), x = g.X(d) + 3, y = g.Y(a) + 1, w = (o.w || 1) * g.cw - 6, h = Math.max(18, (b - a) * g.rh - 2), fs = o.fs || 12; c.save(); if (o.alpha != null) c.globalAlpha *= clamp(o.alpha);
    MX.box(c, x, y, w, h, 5, o.solid ? col : T.tint(col, T.dark ? .34 : .16), o.sel ? col : null, 2); c.fillStyle = col; MX.rr(c, x, y, 3.5, h, 2); c.fill();
    c.beginPath(); c.rect(x, y, w, h); c.clip(); c.font = F(600, fs); const tt = fit(c, title, w - (o.rep ? 30 : 14)); T_(c, tt, x + 9, y + fs + 2, F(600, fs), o.solid ? '#fff' : T.shade(col));
    if (o.sub && h > fs * 2.6) T_(c, o.sub, x + 9, y + fs * 2.5 + 2, F(400, Math.max(11, fs - 1)), o.solid ? 'rgba(255,255,255,.85)' : T.ink2); if (o.rep) ico(c, 'repeat', x + w - 18, y + 6, 12, o.solid ? '#fff' : T.shade(col), 1.4);
    if (o.owner && h > 30) av(c, o.P, o.owner, x + w - 14, y + h - 14, 9);
    if (o.strike > 0) { c.strokeStyle = T.red; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 8, y + fs + 2); c.lineTo(x + 8 + (Math.min(w - 16, tw(c, tt, F(600, fs)) + 4)) * ease(o.strike), y + fs + 2); c.stroke(); }
    c.restore(); return { x, y, w, h }; }
  const nowLine = (c, g, d, h, col) => { const y = g.Y(h); c.fillStyle = col || Td().red; c.fillRect(g.X(d), y - 1, g.cw, 2); c.beginPath(); c.arc(g.X(d), y, 5, 0, 7); c.fill(); };
  // Popover mit Liedzeile; rows [[Icon, Text]] – Text '@wer' zeigt Avatar + Name (wer darf eine Zeitleiste [[t, wer]] sein → Besitzerwechsel)
  function popover(c, x, y, w, t, line, o = {}) { const T = Td(o.T), size = o.size || LF; c.font = F(600, size, 'av'); const lay = MX.layout(c, wl(line), w - 56, size * 1.3), rows = o.rows || [], h = 70 + lay.height + 20 + rows.length * 34;
    c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha; c.save(); c.shadowColor = 'rgba(16,26,38,.22)'; c.shadowBlur = 34; c.shadowOffsetY = 12; MX.box(c, x, y, w, h, 12, T.white); c.restore(); MX.box(c, x + .5, y + .5, w - 1, h - 1, 12, null, T.line);
    c.fillStyle = T.white; c.beginPath(); c.moveTo(x, y + 52); c.lineTo(x - 12, y + 64); c.lineTo(x, y + 76); c.fill();
    MX.box(c, x + 28, y + 28, 14, 14, 4, o.col || T.steel); T_(c, o.kicker || 'Familie · Serientermin', x + 52, y + 36, F(500, 13), T.ink3);
    lyr(c, wl(line), x + 28, y + 84, t, { T, size, w: 600, maxW: w - 56, mode: o.mode || 'pop' }); let ry = y + 84 + lay.height + 10;
    for (const [ic, s0] of rows) { const s = at(s0, t); ico(c, ic, x + 28, ry - 8, 16, T.ink3); if (typeof s === 'string' && s[0] === '@') { const who = s.slice(1), sw = since(s0, t), pk = sw > -1e8 ? clamp((t - sw) / .6) : 1;
        av(c, o.P, who, x + 66, ry, 11, { ring: o.ring }); T_(c, S.nameOf(o.P, who), x + 84, ry + 1, F(500, 15), T.ink);
        if (pk < 1) { c.beginPath(); c.arc(x + 66, ry, 11 + 16 * pk, 0, 7); c.strokeStyle = MX.rgba(T.steel, 1 - pk); c.lineWidth = 3; c.stroke(); } }
      else T_(c, s, x + 56, ry + 1, F(400, 15), T.ink2); ry += 34; }
    c.restore(); return h; }
  // Woche. o: r, T, P, A, h0, h1, side, today, head, cals, night, first, events [{d, a, b, title, col, sub, rep, owner, solid, sel, s, strike}],
  //   series {days (7), a, b, title, col, owner (wer oder [[t, wer]]), s (Beginn: je Schlag ein Tag) | all, sub},
  //   now [d, h], popover {line, d, h, w, kicker, rows, col, dx, dy, alpha}
  function week(c, t, o = {}) { const T = Td(o.T), A = MX.audioOr(o.A), g = calGeom(o.r, o.h0 == null ? 3 : o.h0, o.h1 == null ? 10 : o.h1, o.side == null ? 230 : o.side);
    calView(c, g, { T, ...o }); c.save(); c.beginPath(); c.rect(g.gx, g.gy, g.gw, g.gh); c.clip();
    for (const e of (o.events || [])) { if (e.s != null && t < e.s) continue; const pop = e.s != null ? eob(clamp((t - e.s) / .25)) : 1; calEvt(c, g, e.d, e.a, e.b, e.title || '', e.col || T.shiftCol, { T, P: o.P, ...e, alpha: (e.alpha == null ? .92 : e.alpha) * clamp(pop * 1.3), strike: e.strike != null ? clamp((t - e.strike) / .3) : 0 }); }
    const se = o.series; if (se) { const nd = se.days || 7, from = se.s, n = se.all || from == null ? nd : clamp(A.count(t, from) + 1, 0, nd), k0 = from == null ? -1 : A.lastHit(from);
      for (let d = 0; d < n; d++) { const ht = from == null ? -1e9 : d === 0 ? from : (A.hits[k0 + d] != null ? A.hits[k0 + d] : from), pop = from == null ? 1 : eout((t - ht) / .2), owner = at(se.owner, t);
        calEvt(c, g, d, se.a, se.b, se.title || 'Wecker', se.col || T.steel, { T, P: o.P, solid: d === 0, sel: d === 0, rep: 1, sub: se.sub || hm(se.a * 60), alpha: pop, owner }); } }
    if (o.now) nowLine(c, g, o.now[0], o.now[1], T.red); c.restore();
    const pv = o.popover; if (pv && pv.line && (pv.at == null || t >= pv.at)) popover(c, g.X(pv.d == null ? 1 : pv.d) + (pv.dx == null ? 14 : pv.dx), g.Y(pv.h == null ? g.h0 + 1.5 : pv.h) + (pv.dy == null ? -54 : pv.dy), pv.w || 600, t, pv.line, { T, P: o.P, ...pv });
    return g; }
  const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
  // Lernblöcke (learn_blocks): jede Nacht ein Block a..b (Standard 22–04), poppen auf den Schlägen der Zeile, der letzte bricht auf breakAt,
  //   Morgenbalken schiebt sich auf morningAt bei Stunde morning (29 = 05:00). o: r, T, A, line, title, col, a, b, breakAt, morningAt, morning, popover {rows, kicker}
  function learn(c, t, o = {}) { const T = Td(o.T), A = MX.audioOr(o.A), l = o.line, a = o.a || 22, b = o.b || 28, col = o.col || T.gold, title = o.title || 'Lernen';
    const g = calGeom(o.r, o.h0 || 20, o.h1 || 30, o.side == null ? 230 : o.side); calView(c, g, { T, night: 1, cals: o.cals || [[title, col], ['Familie', T.steel], ['Schicht', T.shiftCol]], ...o });
    const s0 = (l ? sOf(l) : 0) - .1, n = clamp(A.count(t, s0) + 1, 0, 7), brT = o.breakAt != null ? o.breakAt : l ? wAt(l, -1).s : 1e9, br = sst(brT - .05, brT + .35, t), k0 = A.lastHit(s0);
    c.save(); c.beginPath(); c.rect(g.gx, g.gy, g.gw, g.gh); c.clip();
    for (let d = 0; d < n; d++) { const hp = d === 0 ? s0 : (A.hits[k0 + d] != null ? A.hits[k0 + d] : s0), pop = eout((t - hp) / .2), sub = hm(a * 60) + '–' + hm(b * 60);
      if (d === n - 1 && n === 7 && br > 0) { calEvt(c, g, d, a, lerp(a, b, .85), title, col, { T, alpha: pop, sub }); c.save(); const yb = g.Y(lerp(a, b, .9)); c.translate(g.X(d) + g.cw / 2, yb); c.rotate(br * .12); c.translate(-g.X(d) - g.cw / 2, -yb + br * 18);
        calEvt(c, g, d, lerp(a, b, .87), b + 1, '', col, { T, alpha: pop * (1 - br * .5) }); c.restore(); }
      else calEvt(c, g, d, a, b, title, col, { T, alpha: clamp(pop), sub }); }
    const mT = o.morningAt != null ? o.morningAt : l ? wAt(l, Math.floor(wl(l).length * .6)).s : 1e9, m = sst(mT - .2, mT + .4, t);
    if (m > 0) { const y = g.Y(o.morning || 29); const gr = c.createLinearGradient(0, y - 8, 0, y + 40); gr.addColorStop(0, 'rgba(201,87,75,0)'); gr.addColorStop(.25, 'rgba(240,200,150,.55)'); gr.addColorStop(1, 'rgba(240,200,150,.15)');
      c.fillStyle = gr; c.fillRect(g.gx, y - 8, g.gw * m, 48); c.fillStyle = T.red; c.fillRect(g.gx, y - 1, g.gw * m, 2.5); T_(c, o.morningLabel || (hm((o.morning || 29) * 60) + ' Morgen'), g.gx + g.gw * m - 8, y - 12, F(600, 12), T.red, 'right'); }
    c.restore(); if (l) popover(c, g.X(3) + 10, g.Y(a + .3), o.popW || 610, t, l, { T, P: o.P, kicker: title + ' · Serientermin', col, rows: [['clock', hm(a * 60) + '–' + hm(b * 60) + ' · jede Nacht'], ['moon', 'Nachtmodus an'], ['user', '@' + (o.me || 'me')]], ...(o.popover || {}) });
    return g; }

  // ================= SeezDo =================
  function doSide(c, r, o = {}) { const T = Td(o.T), w = o.w || 240, sel = o.sel || 'Heute', counts = o.counts || {}; c.fillStyle = T.side; c.fillRect(r.x, r.y, w, r.h); vline(c, r.x + w, r.y, r.y + r.h, T.line); let y = r.y + 30;
    for (const [ic, s] of [['sun', 'Heute'], ['cal', 'Geplant'], ['repeat', 'Wiederkehrend'], ['check', 'Erledigt']]) { const on = s === sel; if (on) MX.box(c, r.x + 8, y - 16, w - 16, 32, 6, T.sel);
      ico(c, ic, r.x + 20, y - 8, 16, on ? T.hi : T.ink3); T_(c, s, r.x + 48, y, F(on ? 600 : 500, 14), on ? T.ink : T.ink2); if (counts[s]) T_(c, String(counts[s]), r.x + w - 20, y, F(500, 12), T.ink3, 'right'); y += 36; }
    y += 18; T_(c, 'Listen', r.x + 20, y, F(600, 12), T.ink3); y += 28;
    for (const [s, col] of (o.lists || [['Zuhause', T.steel], ['Lernen', T.gold], ['Schicht', T.shiftCol]])) { c.beginPath(); c.arc(r.x + 27, y, 6, 0, 7); c.fillStyle = col; c.fill(); T_(c, s, r.x + 48, y + 1, F(500, 14), T.ink2); y += 32; } return r.x + w; }
  // o: r, T, A, side ({sel, counts, lists} | false), title, sub, size (LF), items [{line | text, s, done (Zeit), doneNote, late (Zeit), lateText, tag,
  //    steps {n, at, every, label}, attach {img, name, info, crumble (Zeit)}, small}], scroll (Zeilen-Pixel)
  function todo(c, t, o = {}) { const T = Td(o.T), r = o.r, sw = o.side === false ? 0 : (o.sideW || 240); if (sw) doSide(c, r, { T, w: sw, ...(o.side || {}) });
    const x = r.x + sw, w = r.w - sw, size = o.size || LF; c.fillStyle = T.white; c.fillRect(x + 1, r.y, w - 1, r.h); c.save(); c.beginPath(); c.rect(x + 1, r.y, w - 1, r.h); c.clip();
    T_(c, o.title || 'Heute', x + 40, r.y + 52, F(700, 28, 'av'), T.ink); if (o.sub) T_(c, o.sub, x + 40, r.y + 84, F(400, 14), T.ink3);
    let y = r.y + 140 - (o.scroll || 0);
    for (const it of (o.items || [])) { if (it.s != null && t < it.s) continue; const ap = it.s != null ? eob(clamp((t - it.s) / .3)) : 1, small = it.small, rad = small ? 11 : 14;
      const dk = it.done != null ? clamp((t - it.done) / .3) : 0, late = it.late != null && t >= it.late && dk <= 0; c.save(); c.globalAlpha *= clamp(ap * 1.4); c.translate((1 - ap) * 30, 0);
      if (late) { MX.box(c, x + 24, y - 30, w - 64, small ? 60 : 64, 10, T.warnL); }
      circ(c, x + 56, y, rad, dk, it.doneCol || T.grey, T);
      let h; if (it.line) { const Ly = lyr(c, wl(it.line), x + 86, y + 10, t, { T, size, w: 600, maxW: w - 170, col: dk > .5 ? T.ink3 : T.ink }); h = Ly.height; }
      else { const f = small ? F(500, 16) : F(600, size, 'av'); c.font = f; const s = fit(c, it.text || '', w - 260); T_(c, s, x + 86, y + 1, f, dk > .5 ? T.ink3 : T.ink); if (dk > 0) { c.fillStyle = T.ink4; c.fillRect(x + 86, y, tw(c, s, f) * ease(dk), 1.5); } h = small ? 20 : size * 1.32; }
      const tag = late ? (it.lateText || 'überfällig') : it.tag; if (tag) { c.font = F(600, 13); const cw = tw(c, tag, F(600, 13)) + 28; chip(c, tag, x + w - 60 - cw, y - 12, { T, h: 24, font: F(600, 13), bg: late ? T.warnL : T.steelL, fg: late ? T.warnD : T.steelD, dot: late ? T.warn : null }); }
      y += Math.max(0, h - size * 1.32);
      if (dk > 0 && it.doneNote !== false) { T_(c, it.doneNote || 'Erledigt', x + 86, y + 40, F(400, 14), T.ink3); y += 30; }
      if (it.steps) { const sp = it.steps, n = sp.n || 8, ev = sp.every || .326, k = clamp(Math.floor((t - sp.at) / ev) + 1, 0, n); T_(c, sp.label || 'Schritte', x + 86, y + 88, F(600, 14), T.ink3);
        for (let i = 0; i < n; i++) { const cx = x + 98 + (i % 4) * 170, cy = y + 126 + Math.floor(i / 4) * 52, on = i < k, pk = on ? Math.exp(-(t - sp.at - i * ev) / .12) : 0;
          c.save(); c.translate(cx, cy); c.scale(1 + pk * .35, 1 + pk * .35); circ(c, 0, 0, 12, on ? 1 : 0, null, T); c.restore(); T_(c, (sp.name || 'Schritt') + ' ' + (i + 1), cx + 24, cy + 1, F(500, 16), on ? T.ink3 : T.ink); }
        const by = y + 126 + Math.ceil(n / 4) * 52 - 32; MX.box(c, x + 86, by, 260, 8, 4, T.line); MX.box(c, x + 86, by, 260 * k / n, 8, 4, T.steel); T_(c, k + ' von ' + n, x + 360, by + 5, F(500, 14), T.ink3); y += 126 + Math.ceil(n / 4) * 52; }
      if (it.attach && it.attach.img) { const at2 = it.attach, im = at2.img, iw = im.fw || im.width, ih = im.fh || im.height, ax = x + 86, ay = y + 60, aw = at2.w || 300, ah = aw * ih / iw;
        MX.box(c, ax - 6, ay - 6, aw + 12, ah + 12, 10, T.paper, T.line); c.drawImage(im.src && im.fw ? im.src : im, ax, ay, aw, ah); T_(c, at2.name || 'IMG_0452.jpg', ax + aw + 20, ay + 20, F(500, 13), T.ink2); T_(c, at2.info || 'Anhang · 412 KB', ax + aw + 20, ay + 40, F(400, 12), T.ink3);
        if (at2.crumble != null && t > at2.crumble) { const rnd = rng(91); for (let i = 0; i < 46; i++) { const px = ax + 20 + rnd() * (aw - 40), st = at2.crumble + rnd() * 1.6, sz = 1.5 + rnd() * 3.5, dt = t - st, cc = rnd() > .5 ? '#5B4A3C' : '#7A6A5A'; if (dt < 0) continue;
          const py = ay + ah - 6 + 260 * dt * dt + 10 * dt; if (py > r.y + r.h - 10) continue; c.fillStyle = cc; c.globalAlpha = clamp(1 - dt / 2.2); c.fillRect(px + Math.sin(i + dt * 3) * 4, py, sz, sz); } c.globalAlpha = 1; }
        y += ah + 70; }
      c.restore(); hline(c, x + 40, x + w - 40, y + (small ? 28 : 34), T.line); y += small ? 56 : 72; }
    c.restore(); return { x, y: r.y, w, h: r.h }; }

  // ================= SeezTeam =================
  // Seitenleiste: o.ws (Arbeitsbereich), channels, ch (gewählt), dm (gewählt), people [{k, st (oder [[t, st]]), note (oder [[t, note]]), ring}]
  function teamSide(c, t, r, o = {}) { const T = Td(o.T), w = o.w || 270; c.fillStyle = T.teamSide; c.fillRect(r.x, r.y, w, r.h); let y = r.y + 28;
    T_(c, o.ws || 'Familie', r.x + 20, y, F(700, 16, 'av'), '#fff'); ico(c, 'chevd', r.x + 30 + tw(c, o.ws || 'Familie', F(700, 16, 'av')), y - 6, 12, '#9AA6B2'); y += 40;
    for (const [ic, s] of [['chat', 'Threads'], ['bell', 'Erwähnungen']]) { ico(c, ic, r.x + 20, y - 8, 15, '#9AA6B2'); T_(c, s, r.x + 46, y, F(500, 14), T.teamInk); y += 30; }
    y += 14; T_(c, 'Kanäle', r.x + 20, y, F(600, 12), T.teamDim); y += 28;
    for (const ch of (o.channels || ['zuhause', 'schicht', 'lernen'])) { const sel = ch === o.ch; if (sel) MX.box(c, r.x + 8, y - 15, w - 16, 30, 6, T.steel); ico(c, 'hash', r.x + 20, y - 8, 15, sel ? '#fff' : '#9AA6B2'); T_(c, ch, r.x + 46, y, F(sel ? 600 : 500, 14), sel ? '#fff' : T.teamInk); y += 32; }
    y += 12; T_(c, 'Direktnachrichten', r.x + 20, y, F(600, 12), T.teamDim); y += 30; const pos = {};
    for (const p of (o.people || [])) { const sel = p.k === o.dm, st = at(p.st, t), sw = since(p.st, t), pu = sw > -1e8 ? clamp((t - sw) / .6) : 1, note = at(p.note, t);
      if (sel) MX.box(c, r.x + 8, y - 17, w - 16, 34, 6, T.steel); av(c, o.P, p.k, r.x + 32, y, 12, { ring: p.ring });
      c.beginPath(); c.arc(r.x + 42, y + 9, 6, 0, 7); c.fillStyle = T.teamSide; c.fill(); c.beginPath(); c.arc(r.x + 42, y + 9, 4.2, 0, 7); c.fillStyle = S.dotCol(st, T); c.fill();
      if (pu < 1) { c.beginPath(); c.arc(r.x + 42, y + 9, 4.2 + pu * 10, 0, 7); c.strokeStyle = MX.rgba(S.dotCol(st, T), 1 - pu); c.lineWidth = 2; c.stroke(); }
      c.font = F(500, 14); T_(c, fit(c, p.n || S.nameOf(o.P, p.k) + (p.k === 'me' ? ' (du)' : ''), note ? w - 170 : w - 80), r.x + 60, y + 1, F(500, 14), sel ? '#fff' : T.teamInk);
      if (note) { c.font = F(400, 12); T_(c, fit(c, note, 96), r.x + w - 14, y + 1, F(400, 12), T.teamDim, 'right'); } pos[p.k] = { x: r.x + 42, y: y + 9 }; y += 38; } return pos; }
  function teamHead(c, x, y, w, name, sub, o = {}) { const T = Td(o.T); c.fillStyle = T.white; c.fillRect(x, y, w, 56); hline(c, x, x + w, y + 56, T.line);
    if (o.dm) { av(c, o.P, o.dm, x + 36, y + 28, 15, { dot: S.dotCol(o.st, T), dotBg: T.white }); T_(c, name, x + 62, y + 29, F(700, 16, 'av'), T.ink); ico(c, 'search', x + w - 90, y + 20, 16, T.ink2); ico(c, 'pin', x + w - 50, y + 20, 16, T.ink2); return; }
    ico(c, 'hash', x + 22, y + 20, 16, T.ink); T_(c, name, x + 46, y + 29, F(700, 16, 'av'), T.ink); if (sub) T_(c, sub, x + 62 + tw(c, name, F(700, 16, 'av')), y + 29, F(400, 13), T.ink3);
    ico(c, 'users', x + w - 90, y + 20, 16, T.ink2); T_(c, String(o.count || 3), x + w - 68, y + 29, F(500, 13), T.ink2); ico(c, 'pin', x + w - 40, y + 20, 16, T.ink2); }
  function msgHead(c, x, y, who, time, o = {}) { const T = Td(o.T); av(c, o.P, who, x + 20, y + 20, 20, { ring: o.ring }); const nm = S.nameOf(o.P, who); T_(c, nm, x + 54, y + 10, F(700, 15), T.ink); T_(c, time || '', x + 62 + tw(c, nm, F(700, 15)), y + 11, F(400, 12), T.ink3); }
  function composer(c, x, y, w, h, o = {}) { const T = Td(o.T); MX.box(c, x, y, w, h, 10, T.white, o.focus ? T.steel : T.line2, o.focus ? 2 : 1); if (o.ph) T_(c, o.ph, x + 18, y + 26, F(400, 15), T.ink4);
    const by = y + h - 34; ['plus', 'smile', 'tag'].forEach((ic, i) => ico(c, ic, x + 16 + i * 30, by + 8, 16, T.ink3)); MX.box(c, x + w - 46, by + 2, 34, 28, 6, o.send ? T.steel : T.side); ico(c, 'send', x + w - 37, by + 8, 16, o.send ? '#fff' : T.ink4); }
  // o: r, T, P, A, side {ws, channels, ch, dm, people} | false, head {name, sub} (Kanal) oder dm (wer), msgs [{who, time, line | text, s, italic, size, react {at, label}}],
  //    day ('Heute'), sys [{ic, text, s}], pinned {by, ago, line, s}, composer {line (wird getippt), ph, sentAt, by}, presence [{k, st, note}] (Anwesenheit rechts),
  //    size (LF), lead (Abstand oben)
  function team(c, t, o = {}) { const T = Td(o.T), P = o.P, r = o.r, sw = o.side === false ? 0 : 270, size = o.size || LF;
    if (sw) teamSide(c, t, r, { T, P, ...(o.side || {}) }); const pw = o.presence ? (o.presenceW || 380) : 0, x = r.x + sw, w = r.w - sw - pw;
    c.fillStyle = T.white; c.fillRect(x, r.y, w + pw, r.h); c.save(); c.beginPath(); c.rect(x, r.y, w, r.h); c.clip();
    const hd = o.head || {}; teamHead(c, x, r.y, w, hd.name || (o.dm ? S.nameOf(P, o.dm) : 'zuhause'), hd.sub == null && !o.dm ? 'Familie, wer wann wo ist' : hd.sub, { T, P, dm: o.dm, st: at(hd.st, t), count: hd.count });
    let y = r.y + 57;
    if (o.pinned && o.pinned.line) { const pn = o.pinned, pa = sst(sOf(pn.line) - .35 - (pn.lead || 0), sOf(pn.line) - (pn.lead || 0), t); if (pa > 0) { const lay = S.layoutW(c, wl(pn.line), { size, w: 'italic 500', maxW: w - 100 }), ph = (60 + lay.height) * pa;
      c.save(); c.beginPath(); c.rect(x, y, w, ph); c.clip(); c.fillStyle = T.warnL; c.fillRect(x, y, w, 60 + lay.height); hline(c, x, x + w, y + 59 + lay.height, T.tint(T.warn, .5));
      ico(c, 'pin', x + 28, y + 16, 16, T.warnD); T_(c, 'Angepinnt von ' + S.nameOf(P, pn.by || 'papa') + ' · ' + (pn.ago || 'vor 3 Jahren'), x + 52, y + 25, F(600, 13), T.warnD); c.restore();
      if (pa >= 1) lyr(c, wl(pn.line), x + 52, y + 76, t, { T, size, w: 'italic 500', maxW: w - 100 }); y += ph; } }
    y += 44; hline(c, x + 30, x + w - 30, y, T.line); c.font = F(600, 12); const dw = tw(c, o.day || 'Heute', F(600, 12)) + 30; MX.box(c, x + w / 2 - dw / 2, y - 12, dw, 24, 12, T.white, T.line); T_(c, o.day || 'Heute', x + w / 2, y + 1, F(600, 12), T.ink2, 'center'); y += 38;
    for (const s of (o.sys || [])) { if (s.s != null && t < s.s) continue; ico(c, s.ic || 'dots', x + 34, y - 8, 15, T.ink3); c.font = F(400, 13); T_(c, fit(c, s.text, w - 100), x + 60, y, F(400, 13), T.ink3); y += 30; }
    if ((o.sys || []).length) y += 10;
    for (const m of (o.msgs || [])) { if (m.s != null && t < m.s - .35) continue; const k = m.s != null ? eout((t - m.s + .35) / .3) : 1, ms = m.size || size; c.save(); c.globalAlpha *= k; c.translate(0, (1 - k) * 14);
      msgHead(c, x + 28, y, m.who || 'papa', m.time, { T, P, ring: m.ring }); let h;
      if (m.line) h = lyr(c, wl(m.line), x + 82, y + 30 + ms * .95, t, { T, size: ms, w: m.italic ? 'italic 400' : 500, col: m.italic ? T.ink2 : T.ink, maxW: w - 140 }).height;
      else { const f = F(m.italic ? 'italic 400' : 400, m.small ? 16 : ms, 'av'); c.font = f; const ls = MX.wrap(c, m.text || '', w - 140); ls.forEach((l2, j) => T_(c, l2, x + 82, y + 30 + (m.small ? 16 : ms) * (.95 + j * 1.3), f, m.italic ? T.ink2 : T.ink, 'left', 'alphabetic')); h = ls.length * (m.small ? 16 : ms) * 1.3; }
      if (m.react) { const ra = sst(m.react.at - .1, m.react.at + .2, t); if (ra > 0) { c.save(); c.globalAlpha *= ra; c.setLineDash([5, 4]); MX.box(c, x + 82, y + 44 + h, 76, 34, 17, null, T.ink4, 1.5); c.setLineDash([]); ico(c, 'smile', x + 96, y + 53 + h, 16, T.ink4); T_(c, m.react.label || 'leer', x + 120, y + 62 + h, F(500, 13), T.ink4); c.restore(); } h += 46; }
      c.restore(); y += 52 + h + 18; }
    const cp = o.composer; if (cp !== false) { const ch = cp && cp.line ? 166 : 96, cy = r.y + r.h - ch - 24, typing = cp && cp.line && t > sOf(cp.line) - .1 && (cp.sentAt == null || t < cp.sentAt);
      if (typing) T_(c, S.nameOf(P, cp.by || 'me') + ' schreibt …', x + 26, cy - 14, F(400, 12), T.ink3);
      composer(c, x + 24, cy, w - 48, ch, { T, focus: typing, send: typing && t > wAt(cp.line, 1).s, ph: typing ? '' : ((cp && cp.ph) || ('Nachricht an #' + (hd.name || 'zuhause'))) });
      if (typing) { const Ly = lyr(c, wl(cp.line), x + 50, cy + 52, t, { T, size: cp.size || 28, w: 500, maxW: w - 120, mode: 'type' }); const last = Ly.items.filter(it => t >= it.s - .04).pop();
        if (last) { c.font = F(500, cp.size || 28, 'av'); caret(c, x + 50 + last.x + c.measureText(MX.typed([last], t)).width + 3, cy + 52 + last.y - (cp.size || 28) * .9, (cp.size || 28) * 1.15, t, T.steel); } } }
    c.restore();
    // Anwesenheit: Statuspunkte springen auf den Wortzeiten auf Grün (status_dots)
    if (pw) { const px = x + w; c.fillStyle = T.dark ? '#1C2229' : '#FAFBFC'; c.fillRect(px, r.y, pw, r.h); vline(c, px, r.y, r.y + r.h, T.line); T_(c, o.presenceTitle || 'Anwesenheit', px + 28, r.y + 34, F(700, 16, 'av'), T.ink); hline(c, px, px + pw, r.y + 64, T.line);
      o.presence.forEach((p, i) => { const yy = r.y + 130 + i * 110, st = at(p.st, t), sw2 = since(p.st, t), pk = sw2 > -1e8 ? Math.exp(-(t - sw2) / .35) : 0, dc = S.dotCol(st, T), on = st === 'on';
        av(c, P, p.k, px + 64, yy, 34, { ring: p.ring }); c.beginPath(); c.arc(px + 90, yy + 24, 11, 0, 7); c.fillStyle = T.white; c.fill(); c.beginPath(); c.arc(px + 90, yy + 24, 8 + pk * 3, 0, 7); c.fillStyle = dc; c.fill();
        if (pk > .02) { c.beginPath(); c.arc(px + 90, yy + 24, 10 + (1 - pk) * 26, 0, 7); c.strokeStyle = MX.rgba(dc, pk); c.lineWidth = 3; c.stroke(); }
        T_(c, S.nameOf(P, p.k), px + 116, yy - 10, F(700, 18, 'av'), T.ink); const nt = at(p.note, t) || { on: 'angemeldet', away: 'abwesend', busy: 'beschäftigt', off: 'abgemeldet' }[st]; T_(c, nt, px + 116, yy + 16, F(500, 15), on ? T.green : T.ink3); }); }
    return { x, y: r.y, w, h: r.h }; }

  // ================= Board (golden_board) =================
  // Spalten als Etagen (jede Spalte eine Stufe höher), goldene Karte steigt durch die Stockwerke.
  // o: r, T, title, line (Untertitel, Wörter im Takt), cols, floors, goldAt, liftA, liftB, card, side {pages} | false, crumbs
  function board(c, t, o = {}) { const T = Td(o.T), r = o.r, sw = o.side === false ? 0 : 251; if (sw) zSide(c, r, { T, P: o.P, me: o.me, pages: (o.side && o.side.pages) || [{ n: o.title || 'Aufstieg', ic: 'board', sel: 1 }, { n: 'Aufstiegstraum', ic: 'up' }, { n: 'Lernplan', ic: 'page' }, { n: 'Familie', ic: 'users' }] });
    const x = r.x + sw, w = r.w - sw, l = o.line, ws = wl(l); c.fillStyle = T.white; c.fillRect(x, r.y, w, r.h); zTop(c, x, r.y, w, o.crumbs || ['Privat', o.title || 'Aufstieg'], o.edited || 'Bearbeitet gerade eben', { T });
    const cl = x + 60; T_(c, o.title || 'Aufstieg', cl, r.y + 110, F(700, 36, 'av'), T.ink, 'left', 'alphabetic'); const lay = l ? lyr(c, ws, cl, r.y + 162, t, { T, size: o.size || 28, w: 500, maxW: w - 120 }) : { height: 0 };
    const cols = o.cols || ['Schicht', 'Abendschule', 'Ausbildung', 'Büro'], n = cols.length, gap = 14, cw = Math.min(186, (w - 120 - gap * (n - 1)) / n), by = r.y + 190 + lay.height, step = Math.min(46, (r.y + r.h - by - 160) / Math.max(1, n - 1)), bot = Math.min(by + 420, r.y + r.h - 20);
    const gA = o.goldAt != null ? o.goldAt : ws.length ? wAt(l, Math.floor(ws.length * .55)).s : 1, la = o.liftA != null ? o.liftA : ws.length ? wAt(l, Math.floor(ws.length * .66)).s : 2, lb = o.liftB != null ? o.liftB : ws.length ? wAt(l, -1).s + .3 : 3;
    const gold = sst(gA - .1, gA + .4, t), lift = ease(clamp((t - la) / Math.max(.1, lb - la)));
    cols.forEach((nm, i) => { const cx = cl + i * (cw + gap), top = by + (n - 1 - i) * step; MX.box(c, cx, top, cw, bot - top, 8, T.paper); c.font = F(600, 14); T_(c, fit(c, nm, cw - 50), cx + 12, top + 22, F(600, 14), T.ink2);
      T_(c, (o.floors || [])[i] || (i ? i + '. OG' : 'EG'), cx + cw - 12, top + 22, F(500, 12), T.ink3, 'right');
      for (let k = 0; k < n - 1 - i; k++) { MX.box(c, cx + 10, top + 42 + k * 54, cw - 20, 44, 6, T.white, T.line); MX.box(c, cx + 22, top + 58 + k * 54, Math.min(cw - 50, 60 + ((i * 7 + k * 13) % 50)), 8, 4, T.line); }
      hline(c, cx - 4, cx + cw + 4, top - 6, gold > 0 ? T.tint(T.gold, .5 + .5 * gold) : T.line2); });
    const y0 = by + (n - 1) * step + 42 + Math.max(0, n - 2) * 54 + 30, cy = lerp(y0, by + 42, lift), cx2 = lerp(cl + 10, cl + (n - 1) * (cw + gap) + 10, ease(lift));
    if (gold > 0) { const g = c.createLinearGradient(0, cy + 44, 0, bot); g.addColorStop(0, MX.rgba(T.gold, .35 * gold)); g.addColorStop(1, MX.rgba(T.gold, 0)); c.fillStyle = g; c.fillRect(cx2, cy + 44, cw - 20, Math.max(0, bot - cy - 44));
      c.save(); c.shadowColor = MX.rgba(T.gold, .8 * gold); c.shadowBlur = 26; MX.box(c, cx2, cy, cw - 20, 44, 6, T.tint(T.gold, .25 + .75 * gold)); c.restore();
      c.font = F(700, 15); T_(c, fit(c, o.card || o.title || 'Aufstieg', cw - 70), cx2 + 14, cy + 23, F(700, 15), gold > .5 ? '#fff' : T.ink); ico(c, 'up', cx2 + cw - 46, cy + 14, 16, '#fff', 2); }
    return { x, y: r.y, w, h: r.h }; }

  // ================= Vorgang (case_file) =================
  // Ein Termin (from = {x,y,w,h}, z. B. Rückgabe von calEvt) wird zum Vorgang. o: T, P, A, s (Beginn), box [x,y,w,h], title (Zeile), cats (Zeile → Etiketten),
  //   desc (Zeile), who (Beteiligt), goneAt (Avatar fällt weg; Standard: Wort aus desc), az (Aktenzeichen), bigAt (Aktenzeichen wird groß), kicker, src, status, paras (Anzahl §)
  function caseFile(c, t, o = {}) { const T = Td(o.T), A = MX.audioOr(o.A), s0 = o.s || 0, [CX, CY, CWW, CH] = o.box || [300, 120, 920, 650], from = o.from || { x: CX + CWW / 2 - 60, y: CY + CH / 2 - 30, w: 120, h: 60 };
    const m = ease(clamp((t - s0) / .32)), x = lerp(from.x, CX, m), y = lerp(from.y, CY, m), w = lerp(from.w, CWW, m), h = lerp(from.h, CH, m);
    c.save(); c.shadowColor = MX.rgba('#101A26', .3 * m); c.shadowBlur = 50; c.shadowOffsetY = 18; MX.box(c, x, y, w, h, lerp(5, 12, m), m < 1 ? S.mix(o.fromCol || T.shiftCol, T.white, m * .84 + .16) : T.white); c.restore();
    if (m < .85) return; c.save(); c.globalAlpha *= sst(.85, 1, m); MX.box(c, CX + .5, CY + .5, CWW - 1, CH - 1, 12, null, T.line); const cl = CX + 44, cr = CX + CWW - 44;
    ico(c, 'doc', cl, CY + 28, 18, T.ink2); T_(c, o.kicker || 'Vorgang', cl + 28, CY + 38, F(600, 15), T.ink2); T_(c, o.src || 'Seezotion · Papiere', cr + 4, CY + 38, F(400, 13), T.ink3, 'right');
    const tl = o.title ? lyr(c, wl(o.title), cl, CY + 108, t, { T, size: o.size || LF, w: 700, maxW: CWW - 88 }) : { height: 34 }; const dy = Math.max(0, tl.height - LF * 1.32);
    let py = CY + 160 + dy; zProp(c, cl, py, 'sun', 'Status', T); chip(c, o.status || 'offen', cl + 190, py - 12, { T, h: 24, font: F(600, 13), bg: T.warnL, fg: T.warnD, dot: T.warn });
    const who = o.who || 'papa', gT = o.goneAt != null ? o.goneAt : o.desc ? wAt(o.desc, -1).s : 1e9, gone = sst(gT - .05, gT + .35, t);
    py += 42; zProp(c, cl, py, 'user', 'Beteiligt', T); av(c, o.P, who, cl + 202, py, 13, { alpha: 1 - gone }); av(c, o.P, 'none', cl + 202, py, 13, { alpha: gone }); T_(c, gone > .5 ? '—' : S.nameOf(o.P, who), cl + 224, py + 1, F(500, 15), gone > .5 ? T.ink3 : T.ink);
    const bT = o.bigAt != null ? o.bigAt : o.title ? wAt(o.title, -1).s : 1e9, big = sst(bT - .05, bT + .3, t);
    py += 46; zProp(c, cl, py, 'hash', 'Aktenzeichen', T); T_(c, o.az || '26-1109-0417', cl + 190, py + 1 + big * 4, F(600, lerp(16, 34, big), 'mono'), T.ink);
    hline(c, cl, cr, CY + 292 + dy, T.line); let yy = CY + 322 + dy;
    // Etiketten aus der Zeile + §-Takt (je Schlag ein Schreiben)
    T_(c, o.catLabel || 'Kategorie', cl, yy, F(500, 13), T.ink3); let cx = cl; const cats = o.cats;
    if (cats) { const BG = [[T.side, T.ink], [T.redL, T.dark ? '#F0A89F' : '#7A2E25'], [T.steelL, T.steelD]]; wl(cats).forEach((wd, i) => { const k = sst(wd.s - .04, wd.s + .1, t), f = F(600, LF, 'av'); c.font = f; const ww = c.measureText(wd.w).width + 32; if (cx + ww > cr) return; if (k <= 0) { cx += ww + 12; return; }
      c.save(); c.globalAlpha *= k; chip(c, wd.w, cx, yy + 18 + (1 - k) * 8, { T, h: 50, r: 8, font: f, px: 16, bg: BG[i % 3][0], fg: BG[i % 3][1] }); c.restore(); cx += ww + 12; }); }
    const np = o.paras || 16, s5 = cats ? sOf(cats) - .05 : s0 + .5, ns = clamp(A.count(t, s5), 0, np), k0 = A.lastHit(s5); yy += 90;
    for (let i = 0; i < np; i++) { const on = i < ns, px = cl + i * 30; if (px + 24 > cr - 90) break; MX.box(c, px, yy, 24, 28, 5, on ? T.side : T.white, on ? T.line2 : T.line);
      if (on) { const hp = A.hits[k0 + 1 + i] || 0, pk = Math.exp(-Math.max(0, t - hp) / .15); T_(c, '§', px + 12, yy + 15 - pk * 3, F(600, 17), pk > .4 ? T.red : T.ink2, 'center'); } }
    if (ns) T_(c, ns + ' Schreiben', Math.min(cl + np * 30 + 10, cr - 80), yy + 15, F(500, 13), T.ink3); hline(c, cl, cr, yy + 52, T.line);
    T_(c, o.descLabel || 'Beschreibung', cl, yy + 82, F(500, 13), T.ink3); if (o.desc) lyr(c, wl(o.desc), cl, yy + 132, t, { T, size: LF, w: 500, maxW: CWW - 88 }); c.restore(); }

  Object.assign(S, { zSide, zTop, zProp, zCover, zPageIcon, ROLES, pageLayout, page, hook, DAYS, calGeom, calView, calEvt, nowLine, popover, week, learn, hm,
    doSide, todo, teamSide, teamHead, msgHead, composer, team, board, caseFile });
})();
