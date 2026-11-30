/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* seezler.js · Seezler: das erfundene Nacht-Mikroblog aus Drifts Musikvideo (KIFFEN KIPPEN ALK) als Medium-Bühne.
   Dunkles Dashboard: links Navigation (eigene Icons, eigenes Logo: drei Wellen + Bojenpunkt), Mitte der Strom (720 px),
   rechts die Blogkarte mit „Empfohlene Blogs“ und Tags. Jede gesungene Zeile ist ein Beitrag (oder ein Eintrag einer Reblog-Kette,
   oder eine Zeile in einem Entwurf, der nie gepostet wird).

   Quelle: mv5/drift/video/scenes 00_lib (Palette, Icons, Logo, Avatare), 01_ui (Navigation, Reiter, Blogkarte, Beitragskarte,
   Eingabefeld, Strom), 02_prep (Ausschnitte, Retusche, Entsättigung), 03_frame (Thema je Zeit), 10_intro (Tippen + Posten),
   20_hook (Reblog-Kette), 30_inst1 (Mausrad), 40_v1 (leere Profilbilder, Tankstellenweiß), 60_v2 (Entwurf), 70_bridge (Schwanken),
   80_outro (ein Herz, Abspann-Karte). Laden nach seez-core.js und medium-core.js.

   Funktionen (Zeichenfunktionen (c, t, o), 1920×1080, t in Sekunden; o.B = Blog aus Seezler.blog):
     theme(C, over)            Farbschema aus Seez.CHAR[x]: Flächen aus C.col getönt, Akzent = C.col, Wärme (Herz/Glut/Punkt) = C.acc
     mood(T, {cold,mono,cool}) Stimmung: cold = „Tankstellenweiß“, mono = entsättigt (Entwurf), cool = Wärme erlischt zu Blau
     blog(o)                   Profil: C, over, mood, name, title, desc, stats, av (Canvas), header, headerAlt, rec, tags, ph (Fotos)
     avatar(img, rect, o) / headRect(img, [cx,cy,s])   Avatar aus beliebigem Bild + Ausschnitt (einmalig gebaut, gecacht)
     prep(I)                   Fotos einmalig aufbereiten (Ausschnitt, Entsättigung, Duoton); fehlende Fotos → prozeduraler Ersatz
     stage(c, t, o)            Grundbühne: Hintergrund, Navigation, Blogkarte (o.side: snow/headerK, cardScale, credits, recOut)
     column(c, o, draw)        Strom-Spalte: Clip unter den Reitern, draw(c), danach Reiter („Folge ich · Für dich · Deine Tags“)
     post(c, x, y, w, sp, t, o)  Beitragskarte (Text, Zitat, Foto, Fotoset 1–3, Frage+Antwort, Reblog-Kopf, Bildunterschrift, Tags,
                               Zusatzzeile, Anmerkungen, Herz); gibt die Höhe zurück (o.measure: nur messen)
     composer(c, x, y, w, t, o)  Eingabefeld (geschlossen: Beitragsarten; offen: Text, Cursor, „Posten“)
     feed(c, t, items, x, y, w, o)  Strom: [{sp, at, tf, space}], neuester zuerst, Karten schieben sich zur Zeit at ein; o.dx = Schwanken
     typing(c, t, o)           Eingabefeld-Ablauf: Liedzeilen werden im Takt der Wortzeiten getippt und gepostet, darunter der Strom
     chain(c, t, o)            Hook: Reblog-Kette (Fotoset, Reblog, Reblog des Reblogs), Zähler springt auf Schlägen, Stufe 0/1/2…;
                               die „Bitte“-Karte (4. Zeile) bleibt bei 0 Anmerkungen, ab Stufe 2 groß und mittig
     faces(o)                  Zusatzzeile: leere Profilbilder erscheinen nacheinander („9 gefällt das“), .count(t)
     draft(c, t, o)            Entwurf, der nie gepostet wird: schwarzweiß, ein Akzentwort farbig, Spiegelung, Zeiger über „Posten“,
                               dann „Entwurf behalten“, Fenster fährt weg
     sway(t, o)                dx-Funktion für feed: Spalte schwankt als Schlangenlinie (jede Karte eigene Phase)
     oneHeart(t, o)            genau eine Anmerkung von einer Person: {likeK, notes, extra}
     credits(c, x, y, w, a, o) Abspann-Karte „Über diesen Beitrag“ (mit Hilfetelefon)
     loading(c, t, o)          Ladebildschirm (Zeichen, Wortmarke, Blogname · Titel, Balken)
     icon, mark, logo, anon, blogAv, pointer, num, hitSum, wheel   Kleinteile
   Figur tauschen: Seezler.blog({ C: Seez.CHAR.x, name, title, desc, av: Seezler.avatar(bild, rect) }); Fotos sind Parameter
   (Zeichenketten-Schlüssel in B.ph oder Bild/Canvas/{draw}); Snow/Holzherz nur als optionale Bilder (headerAlt, photo).
   Beispiel Songablauf (Drift, nur zur Orientierung): 0–19 typing (4 Zeilen), 19–31 chain Stufe 0, 31–43 Strom per wheel,
   43–70 feed mit faces + mood cold, 70–117 chain Stufe 1, 93–117 draft, 117–127 sway, 127–141 chain Stufe 2, 141–155 typing + oneHeart + credits.
   Deterministisch, ohne Zustand über Bilder hinweg (nur Caches für Aufbauten). */
'use strict';
(() => {
  const W = 1920, H = 1080, U = MX.U, { clamp, lerp, sst, lin, eout, ease } = U;
  const S = window.Seezler = {};
  const FONT = S.FONT = { ui: '"Helvetica Neue", Helvetica, Arial, sans-serif', brand: '"Avenir Next", "Helvetica Neue", sans-serif', serif: 'Georgia, "Times New Roman", serif' };
  const f = S.f = (w, s, fam = 'ui') => `${w} ${s}px ${FONT[fam]}`;
  const L = S.L = { navW: 436, navX: 132, colX: 572, colW: 720, sideX: 1372, sideW: 420, top: 108 };
  const PAD = 26, HEAD = 70, FOOT = 62;
  const mix = MX.mix, rgba = MX.rgba, text = MX.text, box = MX.box;
  const hx = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const toHex = a => '#' + a.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const lum = s => { const [r, g, b] = hx(s); return (r * .299 + g * .587 + b * .114) / 255; };
  const gray = a => { const A = hx(a), l = A[0] * .3 + A[1] * .59 + A[2] * .11; return toHex([l, l, l * 1.03]); };
  const norm = w => String(w).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  S.num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const words = x => !x ? null : Array.isArray(x) ? x : x.words ? x.words : MX.line(String(x), 0, .01).words;

  // ---------- Thema ----------
  // Grundtöne des Mediums (dunkles Blau-Grau) bleiben, getönt mit der Figurenfarbe. Drifts Originalfarben: Seezler.PRESET.drift.
  const COLD = { bg: '#182131', nav: '#1a2335', card: '#243046', card2: '#1d283c', hover: '#2c3a55', line: '#3a4964', line2: '#4a5a78', text: '#f5f9ff', text2: '#bcc8da', text3: '#8494ad', acc: '#d7e6f7', acc2: '#8ea6c4', warm: '#6f9fd6', silver: '#e3ebf5', smoke: '#a6b2c4' };
  S.PRESET = { drift: { hue: '#4060ff', acc: '#9b6cff', warm: '#c97632' } };   // mv5: Neonviolett, schmutziges Orange auf Dunkelblau
  const themes = {}; let themeN = 0;
  S.theme = (C = Seez.CHAR.drift, over = {}) => { const k = JSON.stringify([C.col, C.acc, over || {}]); if (themes[k]) return themes[k];
    over = over || {}; const hue = over.hue || C.col, acc = over.acc || C.col, warm = over.warm || C.acc;
    const T = { bg: mix('#090b11', hue, .07), nav: mix('#0a0d15', hue, .08), card: mix('#131722', hue, .1), card2: mix('#0f131c', hue, .09), hover: mix('#181d2b', hue, .14),
      line: mix('#1e2331', hue, .13), line2: mix('#292f41', hue, .15), text: mix('#eceef3', hue, .05), text2: mix('#9ba0ad', hue, .12), text3: mix('#666b79', hue, .14),
      acc, acc2: mix(acc, '#000000', .3), warm, silver: mix('#c4c8d0', hue, .08), smoke: '#7d8494' };
    for (const n in over) if (n !== 'hue') T[n] = over[n];
    T.onAcc = lum(T.acc) > .42 ? mix(T.bg, '#000000', .3) : '#ffffff'; T._k = 'th' + (themeN++); return themes[k] = T; };
  const moods = {};
  S.mood = (T, { cold = 0, mono = 0, cool = 0 } = {}) => { if (cold <= 0 && mono <= 0 && cool <= 0) return T;
    const k = T._k + '|' + cold.toFixed(3) + '|' + mono.toFixed(3) + '|' + cool.toFixed(3); if (moods[k]) return moods[k];
    const o = { ...T }; for (const n in COLD) { let v = mix(T[n], COLD[n], n === 'warm' ? cool : cold); if (mono > 0) v = mix(v, gray(v), mono); o[n] = v; }
    o.onAcc = lum(o.acc) > .42 ? mix(o.bg, '#000000', .3) : '#ffffff'; o._k = k; const ks = Object.keys(moods); if (ks.length > 600) for (const q of ks.slice(0, 300)) delete moods[q];
    return moods[k] = o; };

  // ---------- Profil ----------
  S.REC = [['deinanker', 'zeichnet nachts, antwortet immer'], ['nachtbus-n7', 'Haltestellen nach Mitternacht'], ['leisesrauschen', 'Röhren, Radios, Rauschen'], ['bahnsteig-zwei', 'Fotos vom Warten']];
  S.blog = (o = {}) => { const C = o.C || Seez.CHAR.drift; const T0 = o.T || S.theme(C, o.over);
    const B = { name: 'keinanker', title: '', desc: 'schreibt nachts.', stats: '214 Beiträge · 31 Follower', navStats: '1 Blog · 31 Follower', av: null, header: null, headerAlt: null,
      rec: S.REC, tags: ['nachts', 'regen', 'wach'], ph: {}, ...o, C };
    B.T = S.mood(T0, o.mood || {}); return B; };

  // ---------- Avatare ----------
  const dims = img => img.fw ? [img.fw, img.fh, img.src] : [img.width, img.height, img];
  S.headRect = (img, [cx, cy, s] = [.5, .1, .3]) => { const [iw, ih] = dims(img), side = s * iw; return [cx * iw - side / 2, cy * ih - side / 2, side, side]; };
  const avMemo = new WeakMap();
  S.avatar = (img, rect = null, { bg = '#1c2640', size = 192 } = {}) => { if (!img) return null; const [iw, ih, src] = dims(img); const r = rect || S.headRect(img);
    const k = r.map(v => Math.round(v)).join(',') + bg + size; let m = avMemo.get(src); if (!m) avMemo.set(src, m = {}); if (m[k]) return m[k];
    const [o, c] = MX.canvas(size, size); c.fillStyle = bg; c.fillRect(0, 0, size, size); c.imageSmoothingQuality = 'high';
    // Quelle auf das Bild beschneiden (Rand außerhalb bleibt Hintergrund)
    const x0 = Math.max(0, r[0]), y0 = Math.max(0, r[1]), x1 = Math.min(iw, r[0] + r[2]), y1 = Math.min(ih, r[1] + r[3]), sc = size / r[2];
    if (x1 > x0 && y1 > y0) c.drawImage(src, x0, y0, x1 - x0, y1 - y0, (x0 - r[0]) * sc, (y0 - r[1]) * sc, (x1 - x0) * sc, (y1 - y0) * sc);
    return m[k] = o; };
  S.anon = (c, x, y, s, T, col = null) => { c.save(); c.beginPath(); c.arc(x + s / 2, y + s / 2, s / 2, 0, 7); c.fillStyle = col || T.line2; c.fill(); c.clip();
    c.fillStyle = mix(col || T.line2, T.text3, .55); c.beginPath(); c.arc(x + s / 2, y + s * .4, s * .18, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + s / 2, y + s * .98, s * .34, s * .3, 0, 0, 7); c.fill(); c.restore(); };
  // Avatar des Blogs (Bild oder leeres Profilbild), dark = abgedunkelt („kein Bild“)
  S.av = (c, B, x, y, s, { r = null, dark = 0, ring = null, img } = {}) => { const T = B.T, im = img !== undefined ? img : B.av; const rad = r == null ? s * .18 : r;
    if (ring) box(c, x - 4, y - 4, s + 8, s + 8, rad + 4, ring);
    if (!im) { c.save(); MX.rr(c, x, y, s, s, rad); c.clip(); c.fillStyle = T.hover; c.fillRect(x, y, s, s); S.anon(c, x + s * .1, y + s * .1, s * .8, T); c.restore(); }
    else { c.save(); MX.rr(c, x, y, s, s, rad); c.clip(); c.fillStyle = T.hover; c.fillRect(x, y, s, s); c.drawImage(im, x, y, s, s); c.restore(); }
    if (dark > 0) { c.save(); MX.rr(c, x, y, s, s, rad); c.fillStyle = `rgba(4,7,14,${.9 * dark})`; c.fill(); c.restore(); } };
  // erfundene Blogs: abstraktes Bild aus dem Namen (keine Gesichter)
  S.BLOGC = { deinanker: ['#3b2a63', '#d9c8ff', 'anchor'], 'nachtbus-n7': ['#1f3a46', '#7fd0c8'], leisesrauschen: ['#3b3b44', '#c9c9d6'], 'bahnsteig-zwei': ['#42301f', '#e2a76a'], 'seez-grau': ['#2c3240', '#9aa6ba'], kellerlicht: ['#2b3a24', '#b8d48a'] };
  S.blogAv = (c, name, x, y, s, r = null) => { const hh = U.strHash(name); const def = S.BLOGC[name] || [`hsl(${hh % 360},26%,22%)`, `hsl(${hh % 360},48%,74%)`]; const [a, b, ic] = def;
    c.save(); MX.rr(c, x, y, s, s, r == null ? s * .18 : r); c.clip(); c.fillStyle = a; c.fillRect(x, y, s, s);
    if (ic) S.icon(c, ic, x + s * .18, y + s * .16, s * .64, b, { lw: Math.max(1.6, s / 18) });
    else { const h = U.h2(name.length * 7, name.charCodeAt(0)); c.strokeStyle = b; c.lineWidth = s / 9; c.lineCap = 'round'; c.beginPath();
      if (h < .33) c.arc(x + s / 2, y + s / 2, s * .26, 0, 7); else if (h < .66) { for (let i = 0; i <= 12; i++) { const xx = x + s * .2 + i * s * .05, yy = y + s * .55 + Math.sin(i / 12 * Math.PI * 2) * s * .1; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } } else { c.moveTo(x + s * .25, y + s * .7); c.lineTo(x + s * .5, y + s * .3); c.lineTo(x + s * .75, y + s * .7); }
      c.stroke(); }
    c.restore(); };

  // ---------- Icons (24er Raster, Linien) ----------
  const circ = (c, x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); };
  const IC = {
    home: c => { c.moveTo(3, 11); c.lineTo(12, 3.5); c.lineTo(21, 11); c.moveTo(5.5, 9.2); c.lineTo(5.5, 20.5); c.lineTo(18.5, 20.5); c.lineTo(18.5, 9.2); c.moveTo(10, 20.5); c.lineTo(10, 14.5); c.lineTo(14, 14.5); c.lineTo(14, 20.5); },
    compass: c => { circ(c, 12, 12, 9); c.moveTo(15.6, 8.4); c.lineTo(13.3, 13.3); c.lineTo(8.4, 15.6); c.lineTo(10.7, 10.7); c.closePath(); },
    bell: c => { c.moveTo(6, 16.5); c.lineTo(6, 11); c.bezierCurveTo(6, 7, 8.6, 4.5, 12, 4.5); c.bezierCurveTo(15.4, 4.5, 18, 7, 18, 11); c.lineTo(18, 16.5); c.lineTo(19.8, 18.5); c.lineTo(4.2, 18.5); c.closePath(); c.moveTo(10, 21.2); c.lineTo(14, 21.2); c.moveTo(12, 2.6); c.lineTo(12, 4.4); },
    mail: c => { c.moveTo(3, 6); c.lineTo(21, 6); c.lineTo(21, 19); c.lineTo(3, 19); c.closePath(); c.moveTo(3.6, 6.6); c.lineTo(12, 13.2); c.lineTo(20.4, 6.6); },
    inbox: c => { c.moveTo(3, 13); c.lineTo(6, 5); c.lineTo(18, 5); c.lineTo(21, 13); c.lineTo(21, 19.5); c.lineTo(3, 19.5); c.closePath(); c.moveTo(3, 13); c.lineTo(8, 13); c.lineTo(9.5, 15.6); c.lineTo(14.5, 15.6); c.lineTo(16, 13); c.lineTo(21, 13); },
    user: c => { circ(c, 12, 8.5, 4); c.moveTo(4.5, 20.5); c.bezierCurveTo(5.5, 15.6, 8.5, 14, 12, 14); c.bezierCurveTo(15.5, 14, 18.5, 15.6, 19.5, 20.5); },
    gear: c => { circ(c, 12, 12, 3.2); for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 6.6 : 9; const x = 12 + Math.cos(a) * r, y = 12 + Math.sin(a) * r; i ? c.lineTo(x, y) : c.moveTo(x, y); } },
    pen: c => { c.moveTo(4, 20); c.lineTo(5, 15.5); c.lineTo(15.5, 5); c.lineTo(19, 8.5); c.lineTo(8.5, 19); c.closePath(); c.moveTo(13.5, 7); c.lineTo(17, 10.5); },
    search: c => { circ(c, 10.5, 10.5, 6.5); c.moveTo(15.3, 15.3); c.lineTo(20.5, 20.5); },
    reply: c => { c.moveTo(7, 4.5); c.lineTo(17, 4.5); c.quadraticCurveTo(20.5, 4.5, 20.5, 8); c.lineTo(20.5, 12.5); c.quadraticCurveTo(20.5, 16, 17, 16); c.lineTo(11, 16); c.lineTo(6.5, 20); c.lineTo(7, 16); c.quadraticCurveTo(3.5, 16, 3.5, 12.5); c.lineTo(3.5, 8); c.quadraticCurveTo(3.5, 4.5, 7, 4.5); c.closePath(); },
    reblog: c => { c.moveTo(4, 12); c.lineTo(4, 8.5); c.quadraticCurveTo(4, 6.5, 6, 6.5); c.lineTo(18.5, 6.5); c.moveTo(15.5, 3.5); c.lineTo(18.5, 6.5); c.lineTo(15.5, 9.5); c.moveTo(20, 12); c.lineTo(20, 15.5); c.quadraticCurveTo(20, 17.5, 18, 17.5); c.lineTo(5.5, 17.5); c.moveTo(8.5, 14.5); c.lineTo(5.5, 17.5); c.lineTo(8.5, 20.5); },
    heart: c => { c.moveTo(12, 20); c.bezierCurveTo(5, 15.5, 2.6, 11.6, 3.5, 8); c.bezierCurveTo(4.5, 4.4, 9.6, 3.4, 12, 7.6); c.bezierCurveTo(14.4, 3.4, 19.5, 4.4, 20.5, 8); c.bezierCurveTo(21.4, 11.6, 19, 15.5, 12, 20); c.closePath(); },
    lock: c => { c.moveTo(5, 10.5); c.lineTo(19, 10.5); c.lineTo(19, 20.5); c.lineTo(5, 20.5); c.closePath(); c.moveTo(8, 10.5); c.lineTo(8, 7.5); c.arc(12, 7.5, 4, Math.PI, 0); c.lineTo(16, 10.5); c.moveTo(12, 14.3); c.lineTo(12, 16.8); },
    camera: c => { c.moveTo(3, 8); c.lineTo(7.5, 8); c.lineTo(9, 5.5); c.lineTo(15, 5.5); c.lineTo(16.5, 8); c.lineTo(21, 8); c.lineTo(21, 19); c.lineTo(3, 19); c.closePath(); circ(c, 12, 13.2, 3.6); },
    quote: c => { c.moveTo(4, 18); c.lineTo(4, 12.5); c.quadraticCurveTo(4, 7.5, 9, 6); c.moveTo(4, 12.5); c.lineTo(9.5, 12.5); c.lineTo(9.5, 18); c.lineTo(4, 18); c.moveTo(13.5, 18); c.lineTo(13.5, 12.5); c.quadraticCurveTo(13.5, 7.5, 18.5, 6); c.moveTo(13.5, 12.5); c.lineTo(19, 12.5); c.lineTo(19, 18); c.lineTo(13.5, 18); },
    ask: c => { IC.reply(c); c.moveTo(9.7, 8.6); c.quadraticCurveTo(10, 6.8, 12, 6.8); c.quadraticCurveTo(14.3, 6.8, 14.3, 8.7); c.quadraticCurveTo(14.3, 10.2, 12, 11); c.lineTo(12, 12); c.moveTo(12, 13.9); c.lineTo(12, 14.1); },
    text: c => { c.moveTo(5, 6.5); c.lineTo(5, 4.5); c.lineTo(19, 4.5); c.lineTo(19, 6.5); c.moveTo(12, 4.5); c.lineTo(12, 19.5); c.moveTo(9, 19.5); c.lineTo(15, 19.5); },
    link: c => { c.moveTo(10.5, 13.5); c.lineTo(13.5, 10.5); c.moveTo(11, 7.5); c.lineTo(13.2, 5.3); c.quadraticCurveTo(15.8, 2.7, 18.5, 5.4); c.quadraticCurveTo(21.2, 8.1, 18.6, 10.8); c.lineTo(16.5, 13); c.moveTo(13, 16.5); c.lineTo(10.8, 18.7); c.quadraticCurveTo(8.1, 21.3, 5.4, 18.6); c.quadraticCurveTo(2.7, 15.9, 5.3, 13.2); c.lineTo(7.5, 11); },
    close: c => { c.moveTo(6, 6); c.lineTo(18, 18); c.moveTo(18, 6); c.lineTo(6, 18); },
    anchor: c => { circ(c, 12, 5.2, 2.2); c.moveTo(12, 7.4); c.lineTo(12, 20.5); c.moveTo(8, 10.5); c.lineTo(16, 10.5); c.moveTo(4.5, 14); c.quadraticCurveTo(5, 20.5, 12, 20.5); c.quadraticCurveTo(19, 20.5, 19.5, 14); c.moveTo(3.2, 15.5); c.lineTo(4.5, 13.6); c.lineTo(6.2, 15.3); c.moveTo(20.8, 15.5); c.lineTo(19.5, 13.6); c.lineTo(17.8, 15.3); },
    check: c => { c.moveTo(5, 12.5); c.lineTo(10, 17.5); c.lineTo(19.5, 7); }
  };
  S.icon = (c, name, x, y, s, col, { lw = 1.9, fill = null } = {}) => { c.save(); c.translate(x, y); c.scale(s / 24, s / 24);
    if (name === 'dots') { c.fillStyle = col; for (const dx of [5, 12, 19]) { c.beginPath(); c.arc(dx, 12, 1.9, 0, 7); c.fill(); } c.restore(); return; }
    c.beginPath(); IC[name](c); if (fill) { c.fillStyle = fill; c.fill(); } c.strokeStyle = col; c.lineWidth = lw * 24 / s; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); c.restore(); };
  // Logo: drei Wellen (nach unten kürzer, treibendes Wasser) + Bojenpunkt
  S.mark = (c, x, y, s, T, bgc = null) => { box(c, x, y, s, s, s * .28, bgc || T.acc); const ink = T.onAcc;
    c.save(); c.translate(x, y); c.scale(s / 40, s / 40); c.strokeStyle = ink; c.lineCap = 'round';
    [[8, 15, 24, 3.4], [10, 22.5, 20, 3.4], [13, 30, 14, 3.2]].forEach(([x0, yy, wd, lw]) => { c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 16; i++) { const xx = x0 + wd * i / 16, y1 = yy + Math.sin(i / 16 * Math.PI * 2) * 2.2; i ? c.lineTo(xx, y1) : c.moveTo(xx, y1); } c.stroke(); });
    c.fillStyle = ink; c.beginPath(); c.arc(31, 8.5, 2.4, 0, 7); c.fill(); c.restore(); };
  S.logo = (c, x, y, s, T, word = 'seezler') => { S.mark(c, x, y, 40 * s, T); text(c, word, x + 54 * s, y + 30 * s, `600 ${33 * s}px ${FONT.brand}`, T.text); };
  S.pointer = (c, x, y, a = 1) => { c.save(); c.globalAlpha *= a; c.translate(x, y); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 30); c.lineTo(7.5, 23); c.lineTo(13, 35); c.lineTo(18, 33); c.lineTo(12.5, 21.5); c.lineTo(22, 21.5); c.closePath();
    c.fillStyle = '#f2f2f2'; c.fill(); c.strokeStyle = '#111'; c.lineWidth = 1.6; c.stroke(); c.restore(); };

  // ---------- Fotos (einmalig) ----------
  const vig = (cv, a = .55) => { const c = cv.getContext('2d'), w = cv.width, h = cv.height; const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75); g.addColorStop(0, 'rgba(5,8,16,0)'); g.addColorStop(1, `rgba(5,8,16,${a})`); c.fillStyle = g; c.fillRect(0, 0, w, h); return cv; };
  const filt = (img, w, h, filter, v = 0) => { const [o, c] = MX.canvas(w, h); c.filter = filter; MX.cover(c, img, 0, 0, w, h); c.filter = 'none'; return v ? vig(o, v) : o; };
  // prozeduraler Ersatz: dunkles Nachtbild mit weichen Lichtern (kein Foto nötig)
  S.procPhoto = (seed = 1, w = 640, h = 420) => MX.memo(`sz_proc_${seed}_${w}_${h}`, () => { const [o, c] = MX.canvas(w, h), r = U.rng(seed * 977 + 13);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b2131'); g.addColorStop(1, '#0a0d15'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { const x = r() * w, y = r() * h * .85, rad = 14 + r() * 80, l = Math.round(120 + r() * 120); const gg = c.createRadialGradient(x, y, 0, x, y, rad);
      gg.addColorStop(0, `rgba(${l},${l},${Math.min(255, l + 24)},${.16 + r() * .3})`); gg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gg; c.fillRect(0, 0, w, h); }
    return vig(o, .5); });
  const procNoise = () => MX.memo('sz_noise', () => { const [o, c] = MX.canvas(320, 320), r = U.rng(4242); const id = c.createImageData(320, 320);
    for (let i = 0; i < id.data.length; i += 4) { const v = 40 + r() * 200; id.data[i] = v; id.data[i + 1] = v; id.data[i + 2] = v * 1.05; id.data[i + 3] = 255; } c.putImageData(id, 0, 0); return o; });
  // I: { tv, noise, asch, dose, bahn, regen, header, tanke, …beliebige weitere (unverändert durchgereicht) }
  S.prep = (I = {}) => { const P = {};
    P.tv = I.tv ? filt(I.tv, 880, 560, 'saturate(.55) brightness(.8)', .5) : null;
    P.noise = I.noise ? filt(I.noise, 640, 640, 'saturate(.35) brightness(.9)') : procNoise();
    P.asch = I.asch ? filt(I.asch, 480, 432, 'blur(1.4px) saturate(.6) brightness(.62) contrast(1.05)', .6) : S.procPhoto(1, 480, 432);
    P.dose = I.dose ? filt(I.dose, 720, 648, 'saturate(.45) brightness(.72) contrast(1.08)', .55) : S.procPhoto(2, 720, 648);
    P.bahn = I.bahn ? filt(I.bahn, 960, 600, 'saturate(.6) brightness(.8)', .45) : S.procPhoto(3, 960, 600);
    P.regen = I.regen ? filt(I.regen, 960, 650, 'brightness(.75) saturate(.8)', .4) : S.procPhoto(4, 960, 650);
    P.header = I.header ? filt(I.header, 840, 280, 'brightness(.55) saturate(.7)', .4) : S.procPhoto(5, 840, 280);
    P.tanke = I.tanke ? MX.duo(I.tanke, '#08101e', '#eef4fb', { contrast: 1.3, gamma: .9 }) : S.procPhoto(6, 920, 450);
    for (const k in I) if (!(k in P)) P[k] = I[k];
    return P; };
  // Röhre mit laufendem Rauschen im Bildschirm (Bildschirm im 880×560-Ausschnitt ca. x 124..554, y 80..422)
  S.tvPhoto = P => ({ draw: (c, x, y, w, h, t) => { const im = P.tv;
    if (!im) { c.fillStyle = '#10141c'; c.fillRect(x, y, w, h); c.save(); MX.rr(c, x + w * .12, y + h * .12, w * .76, h * .76, h * .12); c.clip(); c.globalAlpha = .5; const k = Math.floor(t * 12) % 8; c.drawImage(P.noise, (k % 4) * 20, Math.floor(k / 4) * 30, 260, 260, x, y, w, h); c.restore(); return; }
    const s = Math.max(w / im.width, h / im.height), ox = x + (w - im.width * s) / 2, oy = y + (h - im.height * s) / 2; c.drawImage(im, ox, oy, im.width * s, im.height * s);
    c.save(); MX.rr(c, ox + 124 * s, oy + 80 * s, 430 * s, 342 * s, 46 * s); c.clip(); c.globalAlpha = .38; c.globalCompositeOperation = 'screen';
    const k = Math.floor(t * 12) % 8, n = P.noise, q = n.width / 640; c.drawImage(n, (k % 4) * 60 * q, Math.floor(k / 4) * 90 * q, 400 * q, 330 * q, ox + 124 * s, oy + 80 * s, 430 * s, 342 * s); c.restore(); } });
  // Foto zeichnen: Schlüssel in B.ph ('tv' = Röhre mit Rauschen), Bild/Canvas, {img, fx, fy, zoom} oder {draw(c,x,y,w,h,t)}
  const drawPhoto = (c, B, p, x, y, w, h, t) => { if (!p) return; if (typeof p === 'string') { if (p === 'tv') return S.tvPhoto(B.ph).draw(c, x, y, w, h, t); p = B.ph[p] || S.procPhoto(U.strHash(p) % 97); }
    if (p.draw) return p.draw(c, x, y, w, h, t); if (p.img) return MX.cover(c, p.img, x, y, w, h, p.fx ?? .5, p.fy ?? .5, p.zoom ?? 1); MX.cover(c, p, x, y, w, h); };
  S.drawPhoto = drawPhoto;

  // ---------- Bühne: Navigation, Reiter, Blogkarte ----------
  const NAV = [['home', 'Start'], ['compass', 'Entdecken'], ['bell', 'Aktivität'], ['mail', 'Nachrichten'], ['inbox', 'Posteingang'], ['user', 'Konto'], ['gear', 'Einstellungen']];
  S.nav = (c, t, o = {}) => { const B = o.B, T = B.T, x = L.navX;
    c.fillStyle = T.nav; c.fillRect(0, 0, L.navW, H); c.fillStyle = T.line; c.fillRect(L.navW, 0, 1, H); S.logo(c, x - 4, 34, 1, T);
    NAV.forEach(([ic, lab], i) => { const y = 128 + i * 62, act = i === (o.active ?? 0);
      if (act) box(c, x - 16, y - 10, 268, 52, 12, T.hover);
      S.icon(c, ic, x, y + 2, 26, act ? T.text : T.text2, { lw: act ? 2.2 : 1.9 }); text(c, lab, x + 46, y + 24, f(act ? 700 : 500, 22), act ? T.text : T.text2);
      if (ic === 'bell' && o.notif > 0) { c.save(); c.globalAlpha *= o.notif; c.beginPath(); c.arc(x + 22, y + 4, 8, 0, 7); c.fillStyle = T.nav; c.fill(); c.beginPath(); c.arc(x + 22, y + 4, 5.5, 0, 7); c.fillStyle = T.warm; c.fill(); c.restore(); }
      if (ic === 'inbox' && o.inbox !== 0) { box(c, x + 196, y + 4, 30, 24, 12, T.line2); text(c, String(o.inbox ?? 2), x + 211, y + 22, f(700, 15), T.text2, 'center'); } });
    const by = 128 + 7 * 62 + 18; box(c, x - 16, by, 268, 54, 27, T.acc); S.icon(c, 'pen', x + 30, by + 15, 24, T.onAcc, { lw: 2.2 }); text(c, 'Beitrag erstellen', x + 64, by + 35, f(700, 20), T.onAcc);
    c.fillStyle = T.line; c.fillRect(x - 16, 958, 268, 1);
    S.av(c, B, x - 10, 982, 46); text(c, B.name, x + 50, 1002, f(700, 19), T.text); text(c, B.navStats, x + 50, 1026, f(400, 16), T.text3); };
  S.tabs = (c, o = {}) => { const T = o.B.T, x = L.colX, w = L.colW; c.fillStyle = T.bg; c.fillRect(L.navW + 1, 0, L.sideX - 40 - L.navW - 1, 86);
    const tabs = o.tabs || ['Folge ich', 'Für dich', 'Deine Tags']; let tx = x;
    tabs.forEach((s, i) => { c.font = f(i ? 500 : 700, 21); const tw = c.measureText(s).width; text(c, s, tx, 54, c.font, i ? T.text2 : T.text); if (!i) box(c, tx, 80, tw, 4, 2, T.acc); tx += tw + 40; });
    S.icon(c, 'search', x + w - 30, 34, 26, T.text2); c.fillStyle = T.line; c.fillRect(x - 90, 85, w + 90, 1); };
  // Blogkarte rechts. o: snow (0..1, blendet B.headerAlt ins Kopfbild), cardScale, credits (0..1), recOut (0..1), creditsOpt
  S.side = (c, t, o = {}) => { const B = o.B, T = B.T, x = L.sideX, w = L.sideW, y = 36, ch = 412;
    c.save(); if (o.cardScale && o.cardScale !== 1) { const cx = x + w / 2, cy = y + ch / 2; c.translate(cx, cy); c.scale(o.cardScale, o.cardScale); c.translate(-cx, -cy); }
    box(c, x, y, w, ch, 14, T.card, T.line);
    c.save(); MX.rr(c, x, y, w, 120, 14); c.rect(x, y + 30, w, 110); c.clip(); c.fillStyle = T.hover; c.fillRect(x, y, w, 140);
    drawPhoto(c, B, B.header || 'header', x, y, w, 140, t);
    if (o.snow > 0 && B.headerAlt) { c.globalAlpha = o.snow; c.fillStyle = T.card2; c.fillRect(x, y, w, 140); drawPhoto(c, B, B.headerAlt, x, y, w, 140, t); c.globalAlpha = 1; }
    c.restore();
    S.av(c, B, x + 26, y + 92, 92, { ring: T.card });
    text(c, B.name, x + 26, y + 226, f(700, 28), T.text);
    if (B.title) { c.save(); c.font = f(600, 15); c.letterSpacing = '2px'; c.fillStyle = T.text3; c.fillText(B.title, x + 26, y + 254); c.restore(); }
    c.font = f(400, 19); const ds = (o.snow > .5 && B.descAlt) ? B.descAlt : B.desc; text(c, MX.wrap(c, ds, w - 52)[0], x + 26, y + 290, c.font, T.text2);
    text(c, B.stats, x + 26, y + 320, f(400, 17), T.text3);
    box(c, x + 26, y + 344, w - 52, 44, 22, null, T.line2, 1.5); text(c, 'Blog bearbeiten', x + w / 2, y + 373, f(600, 18), T.text, 'center');
    c.restore();
    const ry = 486;
    if (o.credits > 0) S.credits(c, x, ry, w, o.credits, { B, ...(o.creditsOpt || {}) });
    if ((o.recOut || 0) < 1) { c.save(); c.globalAlpha *= 1 - (o.recOut || 0);
      text(c, 'Empfohlene Blogs', x, ry + 22, f(700, 22), T.text);
      B.rec.slice(0, 4).forEach(([n, s], i) => { const yy = ry + 52 + i * 78; S.blogAv(c, n, x, yy, 50); text(c, n, x + 66, yy + 22, f(700, 19), T.text); text(c, s, x + 66, yy + 46, f(400, 16), T.text3); text(c, 'Folgen', x + w, yy + 33, f(600, 18), T.acc, 'right'); });
      text(c, 'Alle anzeigen', x, ry + 52 + 4 * 78 + 10, f(600, 17), T.text2);
      text(c, 'Deine Tags', x, 904, f(700, 19), T.text); let tx = x;
      for (const tg of B.tags) { c.font = f(500, 16); const tw = c.measureText('#' + tg).width + 24; if (tx + tw > x + w + 60) break; box(c, tx, 920, tw, 32, 16, T.card, T.line); text(c, '#' + tg, tx + 12, 942, c.font, T.text2); tx += tw + 8; }
      text(c, 'Über · Hilfe · Datenschutz · Nutzungsbedingungen', x, 1000, f(400, 15), T.text3); text(c, '© 2026 Seezler', x, 1024, f(400, 15), T.text3);
      c.restore(); } };
  // Abspann-Karte. o: rows [Text | [Text, Gewicht, Größe]], help [3 Zeilen] (null = ohne), foot
  S.credits = (c, x, y, w, a, o = {}) => { const B = o.B, T = B.T; c.save(); c.globalAlpha *= a; box(c, x, y, w, 500, 14, T.card, T.line);
    text(c, o.title || 'Über diesen Beitrag', x + 26, y + 46, f(700, 21), T.text);
    const rows = o.rows || [`${o.song || B.title || 'Ohne Titel'} · ${B.C.name} · 2026`, 'Musik und Figurenbilder KI-gestützt', 'Apps und Marken im Bild sind erfunden', 'Fotos: gemeinfrei (Wikimedia Commons)'];
    rows.slice(0, 4).forEach((r, i) => { const [s, wt, sz] = Array.isArray(r) ? r : [r, i ? 400 : 600, i ? 18 : 19]; c.font = f(wt, sz); text(c, MX.wrap(c, s, w - 52)[0], x + 26, y + 92 + i * 36, c.font, i ? T.text2 : T.text); });
    const help = o.help === undefined ? ['Wenn du nicht mehr kannst:', 'Telefonseelsorge 0800 111 0 111', '(kostenlos, rund um die Uhr)'] : o.help;
    if (help) { c.fillStyle = T.line; c.fillRect(x + 26, y + 252, w - 52, 1); S.icon(c, 'reply', x + 26, y + 276, 24, T.text2);
      help.forEach((s, i) => text(c, s, x + 62, y + 296 + i * 32, f(i === 1 ? 700 : 400, i === 1 ? 21 : 18), i === 1 ? T.text : T.text2)); }
    text(c, o.foot || 'seezler · Hilfe · Datenschutz', x + 26, y + 470, f(400, 15), T.text3); c.restore(); };
  // Grundbühne: Hintergrund + Navigation + Blogkarte. o: { B, active, notif, inbox, side:{…} }
  S.stage = (c, t, o = {}) => { const T = o.B.T; c.fillStyle = T.bg; c.fillRect(0, 0, W, H); S.nav(c, t, o); S.side(c, t, { B: o.B, ...(o.side || {}) }); return L; };
  S.colClip = c => { c.beginPath(); c.rect(L.navW + 1, 86, L.sideX - 40 - L.navW - 1, H - 86); c.clip(); };
  // Spalte: draw(c) im Clip (mit Deckkraft a und Versatz dy), danach die Reiter darüber
  S.column = (c, o, draw) => { c.save(); c.globalAlpha *= o.a ?? 1; S.colClip(c); if (o.dy) c.translate(0, o.dy); draw(c); c.restore(); S.tabs(c, o); };

  // ---------- Beitragskarte ----------
  /* sp: { name, blogAv (Name → abstraktes Bild statt B.av), av (Bild|null), avDark, rebFrom, time, timeHi,
           words | line | paras, size, weight, quote, quoteBy, col, hi, photo | photos[1..3], photoH, ask:{q, a, big}, cap, extra:{h, draw(c,x,y,w,t,T)},
           tags, notes (Zahl|Text), notesCol, notesBox, likeK } */
  S.post = (c, x, y, w, sp, t, o = {}) => { const B = o.B, T = B.T, iw = w - PAD * 2; let h = HEAD; const segs = [];
    const photos = sp.photos ? sp.photos.slice(0, 3) : sp.photo ? [sp.photo] : null;
    if (photos) { const ph = sp.photoH || (photos.length > 1 ? 260 : Math.round(w * .6)), n = photos.length, gap = n > 1 ? 8 : 0, pw = (w - (n > 1 ? PAD * 2 : 0) - gap * (n - 1)) / n, px0 = n > 1 ? x + PAD : x, y0 = h + (n > 1 ? 4 : 0);
      segs.push({ y: y0, h: ph, d: yy => photos.forEach((p, i) => { const a = sp.photoK ? sp.photoK(i, t) : 1; if (a <= 0) return; c.save(); c.globalAlpha *= a; if (n > 1) MX.rr(c, px0 + i * (pw + gap), yy, pw, ph, 8); else { c.beginPath(); c.rect(x, yy, w, ph); } c.clip(); drawPhoto(c, B, p, px0 + i * (pw + gap), yy + (1 - a) * 12, pw, ph, t); c.restore(); }) });
      h = y0 + ph; }
    if (sp.ask) { const A = sp.ask, qw = words(A.q), aw = words(A.a), qf = f(400, 40); c.font = qf; const qL = MX.layout(c, qw, iw - 44, 52); const bh = 22 + 46 + 14 + qL.height + 16, y0 = h + 18;
      segs.push({ y: y0, h: bh, d: yy => { box(c, x + PAD, yy, iw, bh, 12, T.card2, T.line); S.anon(c, x + PAD + 22, yy + 20, 46, T); text(c, A.from || 'Anonym fragte:', x + PAD + 82, yy + 51, f(600, 20), T.text2);
        MX.flow(c, qw, x + PAD + 22, yy + 22 + 46 + 14 + 40, t, { font: qf, col: T.text, maxW: iw - 44, lh: 52, lead: .1 }); } });
      h = y0 + bh; c.font = f(400, 40); const aL = MX.layout(c, aw || [], iw, 52), big = A.big ? (A.big.w ? A.big : { w: String(A.big), s: aw && aw.length ? aw[aw.length - 1].e : 0 }) : null;
      const ah = aL.height + (big ? 130 : 20), y1 = h + 22;
      segs.push({ y: y1, h: ah, d: yy => { if (aw) MX.flow(c, aw, x + PAD, yy + 40, t, { font: f(400, 40), col: T.text2, maxW: iw, lh: 52, lead: .1 });
        if (big) MX.flow(c, [big], x + PAD - 6, yy + aL.height + 104, t, { font: f(700, 112), col: T.text, maxW: iw + 20, lh: 120, lead: .1 }); } });
      h = y1 + ah; }
    const tw = sp.paras ? sp.paras.map(words) : (sp.words || sp.line) ? [words(sp.words || sp.line)] : null;
    if (tw) { const sz = sp.size || 44, lh = Math.round(sz * 1.3), fnt = sp.quote ? `italic 400 ${sz + 4}px ${FONT.serif}` : f(sp.weight || 500, sz); c.font = fnt;
      const qi = sp.quote ? 30 : 0, TLs = tw.map(p => MX.layout(c, p, iw - qi, lh)), pg = Math.round(lh * .3), TH = TLs.reduce((a, b) => a + b.height, 0) + pg * (tw.length - 1);
      const y0 = h + (photos || sp.ask ? 24 : 6), th = TH + (sp.quote ? 56 : 10);
      segs.push({ y: y0, h: th, d: yy => { if (sp.quote) { c.fillStyle = T.acc; c.fillRect(x + PAD, yy + 8, 4, TH + 2); }
        let py = yy; tw.forEach((p, i) => { MX.flow(c, p, x + PAD + qi, py + sz, t, { font: fnt, col: sp.col || T.text, maxW: iw - qi, lh, hi: sp.hi || null, lead: .1 }); py += TLs[i].height + pg; });
        if (sp.quote) text(c, '– ' + (sp.quoteBy || B.name), x + PAD + qi, yy + TH + 44, f(500, 20), T.text2); } });
      h = y0 + th; }
    if (sp.cap) { const cf = f(400, 22); c.font = cf; const ls = MX.wrap(c, sp.cap, iw), y0 = h + 18, chh = ls.length * 30; segs.push({ y: y0, h: chh, d: yy => ls.forEach((s, i) => text(c, s, x + PAD, yy + 22 + i * 30, cf, T.text2)) }); h = y0 + chh; }
    if (sp.extra) { const y0 = h + 14; segs.push({ y: y0, h: sp.extra.h, d: yy => sp.extra.draw(c, x, yy, w, t, T) }); h = y0 + sp.extra.h; }
    if (sp.tags) { const y0 = h + 14; segs.push({ y: y0, h: 26, d: yy => text(c, sp.tags.map(s => '#' + s).join('   '), x + PAD, yy + 20, f(400, 19), T.text3) }); h = y0 + 26; }
    h += 18; const fy = h; h += FOOT;
    if (o.measure) return h;
    box(c, x, y, w, h, 12, T.card, T.line);
    if (sp.av !== false) { if (sp.blogAv) S.blogAv(c, sp.blogAv, x - 80, y, 64); else S.av(c, B, x - 80, y, 64, { dark: sp.avDark || 0, img: sp.av }); }
    const nm = sp.name || B.name; let hx0 = x + PAD; c.font = f(700, 21); text(c, nm, hx0, y + 43, c.font, T.text); hx0 += c.measureText(nm).width + 10;
    if (sp.rebFrom) { S.icon(c, 'reblog', hx0, y + 26, 20, T.text3); hx0 += 28; c.font = f(500, 21); text(c, sp.rebFrom, hx0, y + 43, c.font, T.text2); hx0 += c.measureText(sp.rebFrom).width + 10; }
    if (sp.time) { const hi = sp.timeHi || 0; c.font = f(hi > .5 ? 700 : 400, 19); text(c, '·  ' + sp.time, hx0, y + 43, c.font, mix(T.text3, T.acc, hi)); }
    S.icon(c, 'dots', x + w - PAD - 26, y + 22, 26, T.text3);
    for (const s of segs) s.d(y + s.y);
    c.fillStyle = T.line; c.fillRect(x + PAD, y + fy, iw, 1);
    const nt = typeof sp.notes === 'number' ? (sp.notes === 1 ? '1 Anmerkung' : S.num(sp.notes) + ' Anmerkungen') : (sp.notes || '0 Anmerkungen');
    c.font = f(600, 19); const nw = c.measureText(nt).width; box(c, x + PAD, y + fy + 14, nw + 32, 36, 18, null, sp.notesBox || T.line2, 1.5); text(c, nt, x + PAD + 16, y + fy + 39, c.font, sp.notesCol || T.text2);
    const ix = x + w - PAD - 30; S.icon(c, 'reply', ix - 120, y + fy + 18, 28, T.text2); S.icon(c, 'reblog', ix - 60, y + fy + 18, 28, T.text2);
    const lk = sp.likeK || 0, hs = 1 + .35 * Math.sin(Math.PI * clamp(lk * 1.4)); c.save(); c.translate(ix + 14, y + fy + 32); c.scale(hs, hs); c.translate(-(ix + 14), -(y + fy + 32));
    S.icon(c, 'heart', ix, y + fy + 18, 28, lk > 0 ? T.warm : T.text2, { fill: lk > 0 ? rgba(T.warm, clamp(lk * 2)) : null }); c.restore();
    return h; };

  // ---------- Eingabefeld ----------
  const TYPES = [['text', 'Text'], ['camera', 'Foto'], ['quote', 'Zitat'], ['link', 'Link'], ['ask', 'Frage']];
  // o: { B, open, text, caret, typing, press (0..1), avDark, size, placeholder, tags }
  S.composer = (c, x, y, w, t, o = {}) => { const B = o.B, T = B.T; S.av(c, B, x - 80, y, 64, { dark: o.avDark || 0 });
    if (!o.open) { const h = 92; box(c, x, y, w, h, 12, T.card, T.line); const sw = w / TYPES.length;
      TYPES.forEach(([ic, lab], i) => { const cx = x + sw * (i + .5); S.icon(c, ic, cx - 15, y + 14, 30, i === 0 ? T.acc : T.silver); text(c, lab, cx, y + 72, f(500, 17), T.text2, 'center'); });
      if (o.caret && (t * 1.25) % 1 < .55) { c.fillStyle = T.text; c.fillRect(x + 22, y + 26, 2, 40); } return h; }
    const sz = o.size || 44, lh = Math.round(sz * 1.3), fnt = f(500, sz), iw = w - PAD * 2; c.font = fnt;
    const ls = o.text ? MX.wrap(c, o.text, iw) : ['']; const h = HEAD + Math.max(1, ls.length) * lh + 24 + 70;
    box(c, x, y, w, h, 12, T.card, mix(T.line, T.acc, .45), 1.5); text(c, B.name, x + PAD, y + 43, f(700, 21), T.text); S.icon(c, 'gear', x + w - PAD - 26, y + 22, 24, T.text3);
    if (!o.text) text(c, o.placeholder || 'Schreib was …', x + PAD, y + HEAD + sz, fnt, T.text3);
    ls.forEach((s, i) => text(c, s, x + PAD, y + HEAD + sz + i * lh, fnt, T.text));
    if (o.caret !== false && ((t * 1.25) % 1 < .55 || o.typing)) { const last = ls[ls.length - 1] || ''; c.font = fnt; const cw = o.text ? c.measureText(last).width : 0; c.fillStyle = T.acc; c.fillRect(x + PAD + cw + 4, y + HEAD + (ls.length - 1) * lh + 4, 3, sz + 8); }
    const by = y + h - 70; c.fillStyle = T.line; c.fillRect(x + PAD, by, iw, 1); text(c, o.tags || '#Tags hinzufügen', x + PAD, by + 44, f(400, 19), T.text3);
    const bw = 132, bx = x + w - PAD - bw, act = !!o.text, pr = o.press || 0;
    box(c, bx, by + 14, bw, 44, 22, act ? mix(T.acc, '#ffffff', pr * .3) : T.line2); text(c, 'Posten', bx + bw / 2, by + 43, f(700, 19), act ? T.onAcc : T.text3, 'center');
    return h; };

  // ---------- Strom ----------
  /* items: [{ sp, at, tf?(c,t,y,h,x,w), space?(t) }] neuester zuerst. o: { B, push (Versatz ab Karte 2), dx(y, n) (Schwanken), lim, gap }. Gibt Positionen zurück. */
  S.feed = (c, t, items, x, y0, w, o = {}) => { let y = y0, n = 0, cl = false; const gap = o.gap ?? 26, pos = [], lim = o.lim || 1120;
    for (const it of items) { if (it.at !== undefined && t < it.at - .5) continue;
      const k = it.at === undefined ? 1 : eout((t - (it.at - .5)) / .5), sp = it.space ? it.space(t) : 1;
      if (n === 1 && o.push && !cl) { cl = true; c.save(); c.beginPath(); c.rect(0, y - 4, W, H); c.clip(); }
      const yy = y + (n > 0 ? (o.push || 0) : 0); if (yy > lim + 400) break; const h = S.post(c, x, 0, w, it.sp, t, { B: o.B, measure: true });
      if (yy < lim && yy + h > -40) { c.save(); c.globalAlpha *= k; c.translate(o.dx ? o.dx(yy, n) : 0, -(1 - k) * 30); if (it.tf) it.tf(c, t, yy, h, x, w); S.post(c, x, yy, w, it.sp, t, { B: o.B }); c.restore(); }
      pos.push({ y: yy, h }); y += (h + gap) * k * sp; n++; }
    if (cl) c.restore(); return pos; };
  // Mausrad: Versatz, der auf jedem Schlag in [a, b] um step springt
  S.wheel = (hits, t, a, b, step = 92) => { let v = 0; for (const h of hits) { if (h < a) continue; if (h > Math.min(t, b)) break; v += step * eout((t - h) / .32); } return v; };
  // Zähler, der auf Schlägen springt (deterministisch)
  S.hitSum = (hits, t, a, b, seed, lo, hi) => { let v = 0, k = 0; for (const h of hits) { if (h < a) continue; if (h > Math.min(t, b)) break; v += (lo + (hi - lo) * U.h2(k++, seed)) * eout((t - h) / .18); } return v; };

  // Eingabefeld-Ablauf: o: { B, lines[], post[] (Zeitpunkt des Postens je Zeile; Standard: Beginn der nächsten Zeile bzw. Ende + .5),
  //   times[], notes[], tags[], spec(i) → Zusatzfelder je Beitrag, older[] (ältere Strom-Einträge), x, y, w, avDark, open }
  S.typing = (c, t, o = {}) => { const B = o.B, lines = o.lines || [], n = lines.length, x = o.x ?? L.colX, y = o.y ?? L.top, w = o.w ?? L.colW;
    const post = o.post || lines.map((l, i) => i < n - 1 ? lines[i + 1].s - .08 : l.e + .5);
    let k = -1; for (let i = 0; i < n; i++) if (t >= lines[i].s - .06 && t < post[i]) { k = i; break; }
    const txt = k >= 0 ? MX.typed(lines[k].words, t) : '', press = k >= 0 ? sst(post[k] - .3, post[k] - .12, t) * (1 - sst(post[k] - .1, post[k], t)) : 0;
    const ch = S.composer(c, x, y, w, t, { B, open: o.open ?? (n > 0 && t > lines[0].s - .8 && t < post[n - 1] + .3), text: txt, caret: true, typing: !!txt, press, avDark: o.avDark });
    const items = []; for (let i = n - 1; i >= 0; i--) items.push({ sp: { time: o.times && o.times[i], words: lines[i].words, notes: o.notes ? o.notes[i] : 0, tags: o.tags && o.tags[i], ...(o.spec ? o.spec(i, t) : {}) }, at: post[i] + .45 });
    return S.feed(c, t, items.concat(o.older || []), x, y + ch + 26, w, { B }); };

  // ---------- Hook: Reblog-Kette ----------
  // Stufen: 0 = eigener Beitrag, 1 = ein anderer Blog rebloggt (über zwei), 2 = Kette über fünf fremde Blogs, Zähler grau, „Bitte“ groß
  S.stageCfg = (B, n = 0) => { const r = B.rec.map(q => q[0]);
    if (n <= 0) return { by: null, from: null, via: [], base: 312, lo: 30, hi: 92, grey: false, big: false, time: '00:03', ptime: '00:09' };
    if (n === 1) return { by: r[1] || 'nachtbus-n7', from: B.name, via: [r[2] || 'leisesrauschen', 'seez-grau'], base: 8640, lo: 190, hi: 420, grey: false, big: false, time: '00:41', ptime: '00:44' };
    const m = Math.pow(1.6, n - 2); return { by: 'seez-grau', from: 'kellerlicht', via: ['kellerlicht', r[3] || 'bahnsteig-zwei', r[1] || 'nachtbus-n7', r[2] || 'leisesrauschen', 'seez-grau'], more: 'und ' + S.num(2304 * m) + ' weitere', base: Math.round(31580 * m), lo: 110, hi: 260, grey: true, big: true, time: '01:16', ptime: '01:19' }; };
  const IND = 28, TILE = 206;
  const chainCard = (c, x, y, w, t, S0, o, measure) => { const B = o.B, T = B.T, iw = w - PAD * 2, lines = o.lines.slice(0, 3); let h = 70; const draws = [], bottoms = [];
    if (S0.via.length) { const ry = h; draws.push(() => { let ax = x + PAD; S0.via.forEach((nm, i) => S.blogAv(c, nm, ax + i * 22, y + ry + 2, 30, 8)); ax += S0.via.length * 22 + 22;
      c.font = f(400, 18); const s = 'rebloggt über ' + S0.via.slice(0, 2).join(', ') + (S0.more ? ' ' + S0.more : ''); text(c, MX.wrap(c, s, x + w - PAD - ax)[0], ax, y + ry + 24, c.font, T.text3); }); h += 46; }
    for (let i = 0; i < lines.length; i++) { const ln = lines[i], k = eout((t - (ln.s - .55)) / .5); if (k <= 0) break;
      const ind = i * IND, ew = iw - ind; c.font = f(500, 44); const TL = MX.layout(c, ln.words, ew - (i ? 8 : 0), 57); const ph = i === 0 && o.photos && o.photos.length ? TILE + 18 : 0;
      const eh = 50 + ph + TL.height + 18, ey = h;
      draws.push(() => { c.save(); c.globalAlpha *= k; const ex = x + PAD + ind;
        for (let j = 1; j <= i; j++) { c.fillStyle = T.line2; c.fillRect(x + PAD + (j - 1) * IND + 2, y + ey + 4, 2, eh - 12); }
        S.av(c, B, ex + (i ? 8 : 0), y + ey + 6, 34, { r: 8 }); text(c, B.name, ex + (i ? 54 : 46), y + ey + 30, f(700, 20), T.text);
        let ty = y + ey + 50;
        if (ph) { const n = Math.min(3, o.photos.length), tw = (ew - 8 * (n - 1)) / n; o.photos.slice(0, 3).forEach((p, j) => { const wd = ln.words[Math.min(j, ln.words.length - 1)]; const a = sst(wd.s - .12, wd.s + .1, t); if (a <= 0) return;
            c.save(); c.globalAlpha *= a; MX.rr(c, ex + j * (tw + 8), ty, tw, TILE, 8); c.clip(); drawPhoto(c, B, p, ex + j * (tw + 8), ty + (1 - a) * 12, tw, TILE, t); c.restore(); });
          ty += TILE + 18; }
        MX.flow(c, ln.words, ex + (i ? 8 : 0), ty + 44, t, { font: f(500, 44), col: T.text, maxW: ew - (i ? 8 : 0), lh: 57, lead: .1 }); c.restore(); });
      h += eh * k; bottoms.push(y + h); }
    const tagY = h; h += 40; const fy = h + 8; h += 8 + 62;
    if (!measure) { box(c, x, y, w, h, 12, T.card, T.line);
      if (S0.by) S.blogAv(c, S0.by, x - 80, y, 64); else S.av(c, B, x - 80, y, 64);
      const nm = S0.by || B.name; let hx0 = x + PAD; c.font = f(700, 21); text(c, nm, hx0, y + 43, c.font, T.text); hx0 += c.measureText(nm).width + 10;
      if (S0.from) { S.icon(c, 'reblog', hx0, y + 26, 20, T.text3); hx0 += 28; c.font = f(500, 21); text(c, S0.from, hx0, y + 43, c.font, T.text2); hx0 += c.measureText(S0.from).width + 10; }
      text(c, '·  ' + S0.time, hx0, y + 43, f(400, 19), T.text3); S.icon(c, 'dots', x + w - PAD - 26, y + 22, 26, T.text3);
      for (const d of draws) d();
      text(c, (o.tags || ['nachts']).map(s => '#' + s).join('   '), x + PAD, y + tagY + 26, f(400, 19), T.text3);
      c.fillStyle = T.line; c.fillRect(x + PAD, y + fy, iw, 1);
      const a0 = lines[0].s, b0 = lines[lines.length - 1].e + 3.5, hits = o.hits || MX.audioOr(o.A).hits;
      const v = S0.base + S.hitSum(hits, t, a0, b0, (o.seed ?? 31) + 7, S0.lo, S0.hi);
      let pl = 0; if (!S0.grey) { for (const hh of hits) { if (hh > t) break; if (hh >= a0 && hh <= b0) pl = Math.exp(-(t - hh) / .22); } }
      const nt = S.num(v) + ' Anmerkungen'; c.font = f(700, 20); const nw = c.measureText(nt).width;
      box(c, x + PAD, y + fy + 13, nw + 34, 38, 19, S0.grey ? null : rgba(T.acc, .12 * pl), S0.grey ? T.line : mix(T.line2, T.acc, pl), 1.5);
      text(c, nt, x + PAD + 17, y + fy + 39, c.font, S0.grey ? T.text3 : mix(T.text2, T.text, pl));
      const ix = x + w - PAD - 30; S.icon(c, 'reply', ix - 120, y + fy + 18, 28, T.text2); S.icon(c, 'reblog', ix - 60, y + fy + 18, 28, S0.grey ? T.text3 : mix(T.text2, T.acc, pl)); S.icon(c, 'heart', ix, y + fy + 18, 28, T.text2); }
    return { h, bottoms }; };
  /* o: { B, lines[3] (Original, Reblog, Reblog des Reblogs), plea (4. Zeile: eigener Beitrag, bleibt bei 0), stage (0,1,2…) oder cfg {by, from, via, more, base, lo, hi, grey, big, time, ptime},
          photos[1..3] (Fotoset der ersten Zeile, erscheint Wort für Wort), hits | A, tags, a (Deckkraft), x, y, w }  Zeichnet Spalte inkl. Reiter. */
  S.chain = (c, t, o = {}) => { const B = o.B, T = B.T, S0 = { ...S.stageCfg(B, o.stage || 0), ...(o.cfg || {}) }, x = o.x ?? L.colX, y0 = o.y ?? L.top, w = o.w ?? L.colW;
    const m = chainCard(c, x, 0, w, t, S0, o, true), l4 = o.plea;
    const sp = l4 ? { words: l4.words, notes: '0 Anmerkungen', time: S0.ptime, notesCol: T.text3 } : null; const ka = l4 ? eout((t - (l4.s - .55)) / .5) : 0;
    const ah = sp && ka > 0 ? S.post(c, x, 0, w, sp, t, { B, measure: true }) : 0;
    const bottom = ka > 0 ? y0 + m.h + 26 + ah * ka : y0 + m.h + 40, scroll = Math.max(0, bottom - 1040);
    const big = S0.big && l4 ? ease(lin(l4.s - .5, l4.s + .3, t)) : 0;
    S.column(c, { B, a: o.a ?? 1, dy: -scroll }, c => { c.save(); c.globalAlpha *= 1 - .75 * big; chainCard(c, x, y0, w, t, S0, o, false); c.restore();
      if (ka > 0 && big < 1) { c.save(); c.globalAlpha *= ka * (1 - big); c.translate(0, -(1 - ka) * 30); S.post(c, x, y0 + m.h + 26, w, sp, t, { B }); c.restore(); } });
    if (big > 0) { c.save(); c.globalAlpha *= o.a ?? 1; c.fillStyle = rgba(T.bg, .72 * big); c.fillRect(L.navW + 1, 0, W - L.navW - 1, H);
      const s = lerp(1, 1.42, big), ay = y0 + m.h + 26 - scroll, cy = lerp(ay + ah / 2, H / 2, big), cx = lerp(x + w / 2, 1110, big);
      c.translate(cx, cy); c.scale(s, s); c.translate(-w / 2, -ah / 2); S.post(c, 0, 0, w, sp, t, { B }); c.restore(); }
    return { h: m.h, scroll }; };

  // ---------- Besondere Momente ----------
  // leere Profilbilder in den Anmerkungen: o { n, t0, step, size, label(n) } → extra-Zeile mit .count(t)
  S.faces = (o = {}) => { const n = o.n ?? 9, t0 = o.t0 ?? 0, step = o.step ?? .27, s = o.size ?? 48;
    const count = t => { let k = 0; for (let i = 0; i < n; i++) if (t >= t0 + i * step) k++; return k; };
    return { h: s + 26, count, draw: (c, x, y, w, t, T) => { const per = Math.min(s + 10, (w - 52 - 150) / n); let k = 0;
      for (let i = 0; i < n; i++) { const ts = t0 + i * step, a = sst(ts, ts + .15, t); if (a <= 0) continue; k++; c.save(); c.globalAlpha *= a; S.anon(c, x + 26 + i * per, y + 8 + (1 - a) * 8, Math.min(s, per - 6), T); c.restore(); }
      if (k) text(c, o.label ? o.label(k) : k + ' gefällt das', x + 26 + k * per + 8, y + 8 + s / 2 + 6, f(400, 18), T.text3); } }; };
  // genau eine Anmerkung von einer Person: { likeK, notes, extra }
  S.oneHeart = (t, { at = 0, from = 'deinanker', label = null, av = null } = {}) => ({ likeK: lin(at - .1, at + .25, t), notes: t >= at - .05 ? 1 : 0,
    extra: { h: 44, draw: (c, x, y, w, tt, T) => { const a = sst(at + .1, at + .5, tt); if (a <= 0) return; c.save(); c.globalAlpha *= a;
      if (av) { c.save(); MX.rr(c, x + 26, y + 4, 34, 34, 8); c.clip(); c.drawImage(av, x + 26, y + 4, 34, 34); c.restore(); } else S.blogAv(c, from, x + 26, y + 4, 34, 8);
      S.icon(c, 'heart', x + 72, y + 9, 24, T.warm, { fill: T.warm }); text(c, label || from + ' gefällt das', x + 106, y + 29, f(500, 19), T.text2); c.restore(); } } });
  // Spalte schwankt als Schlangenlinie: dx(y, n) für feed. o { amp, speed, k (0..1 Stärke) }
  S.sway = (t, { amp = 56, speed = 1.7, k = 1 } = {}) => (y, n) => amp * k * Math.sin(t * speed + y * .0055 + n * .8);

  /* Entwurf, der nie gepostet wird. o: { B, lines[], accent [Wörter], accentCol, bold [Wörter], open (Zeit), close (Zeit, fährt weg), mirrorAt,
       hover [Beginn, Ende] (Zeiger über „Posten“), keepAt (Klick „Entwurf behalten“), mono (0..1, alles darunter entsättigen), note, toast } */
  S.draft = (c, t, o = {}) => { const B = o.B, lines = o.lines || [], WX = o.wx ?? 440, WY = 64, WW = o.ww ?? 1040, WH = 952, PADX = 56, SZ = o.size || 44, LH = Math.round(SZ * 1.32), TOP = 172, BOT = WY + WH - 96;
    const acc = new Set((o.accent || []).map(norm)), bold = new Set((o.bold || []).map(norm)), RED = o.accentCol || '#c4473d';
    const t0 = o.open ?? 0, tc = o.close ?? 1e9, hv = o.hover || [tc - 3.2, tc - .7], keep = o.keepAt ?? tc - .25;
    const open = eout(lin(t0, t0 + .4, t)), close = ease(lin(tc, tc + .32, t)), a = open * (close < 1 ? 1 : 0);
    const mono = o.mono ?? open * (1 - sst(tc + .3, tc + .6, t));
    if (mono > 0) { c.save(); c.globalCompositeOperation = 'saturation'; c.globalAlpha = mono; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.restore(); }
    c.fillStyle = `rgba(6,7,9,${.72 * open * (1 - sst(tc + .3, tc + .6, t))})`; c.fillRect(0, 0, W, H);
    if (a > 0) { const c0 = c, s = .96 + .04 * open - .03 * close; const [ocv, oc] = MX.off('sz_draft'); c = oc;
      box(c, WX, WY, WW, WH, 16, '#1b1c1f', '#3a3b40', 1.5);
      S.av(c, B, WX + 32, WY + 22, 44, { r: 10 }); c.save(); c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(WX + 32, WY + 22, 44, 44); c.restore();
      text(c, B.name, WX + 92, WY + 52, f(700, 21), '#e6e6e6'); S.icon(c, 'close', WX + WW - 64, WY + 28, 28, '#9a9a9a');
      let typing = false; for (const ln of lines) if (t > ln.s && t < ln.e) typing = true;
      S.icon(c, 'lock', WX + 32, WY + 82, 20, '#8c8c8c'); text(c, o.note || 'Entwurf gespeichert · nur für dich sichtbar', WX + 62, WY + 99, f(400, 18), '#8c8c8c');
      if (typing) text(c, 'speichert …', WX + WW - 32, WY + 99, f(400, 17), '#6c6c6c', 'right');
      c.fillStyle = '#2e2f33'; c.fillRect(WX + 32, WY + 122, WW - 64, 1);
      c.font = f(500, SZ); const lay = []; let ly = 0; for (const ln of lines) { const LL = MX.layout(c, ln.words, WW - PADX * 2, LH); lay.push({ L: LL, y: ly }); ly += LL.height + 18; }
      const typedN = w => Math.ceil(w.w.length * lin(w.s - .04, Math.max(w.s + .05, Math.min(w.e, w.s + .3)), t));
      const view = BOT - (WY + TOP) - 24; let sc = 0, prev = 0;
      for (const p of lay) for (const it of p.L.items) { if (t < it.s - .04) break; const tg = Math.max(0, p.y + (it.line + 1) * LH - view); sc = prev + (tg - prev) * eout((t - (it.s - .04)) / .4); prev = tg; }
      c.save(); c.beginPath(); c.rect(WX + 2, WY + 128, WW - 4, BOT - WY - 132); c.clip();
      const mir = o.mirrorAt != null ? sst(o.mirrorAt, o.mirrorAt + .8, t) : 0;
      const drawText = (col, alpha) => { c.textAlign = 'left'; c.textBaseline = 'alphabetic'; let cx = 0, cyy = 0;
        for (const p of lay) for (const it of p.L.items) { const n = typedN(it); if (n <= 0) continue; const s0 = it.w.slice(0, n), nw = norm(it.w);
          c.font = f(bold.has(nw) ? 700 : 500, SZ); c.globalAlpha = alpha; c.fillStyle = acc.has(nw) && !col ? RED : (col || '#ececec');
          const px = WX + PADX + it.x, py = WY + TOP + p.y + it.y + SZ - sc; c.fillText(s0, px, py); cx = px + c.measureText(s0).width; cyy = py; }
        return [cx, cyy]; };
      if (mir > 0) { c.save(); c.translate(WX + WW / 2, 0); c.scale(-1, 1); c.translate(-(WX + WW / 2), 26); drawText('#9aa0aa', (o.mirrorA ?? .08) * mir); c.restore();
        const g = c.createLinearGradient(WX, WY, WX + WW, WY + WH); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.48, `rgba(255,255,255,${.035 * mir})`); g.addColorStop(.52, 'rgba(255,255,255,0)'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(WX, WY, WW, WH); }
      const [kx, ky] = drawText(null, 1);
      if (t > t0 + .3 && ((t * 1.25) % 1 < .55 || typing)) { c.globalAlpha = 1; c.fillStyle = '#d0d0d0'; c.fillRect(kx ? kx + 4 : WX + PADX, (ky || WY + TOP + SZ) - SZ + 6, 3, SZ + 6); }
      c.restore();
      const by = BOT; c.fillStyle = '#2e2f33'; c.fillRect(WX + 32, by, WW - 64, 1); text(c, '#Tags hinzufügen', WX + 32, by + 56, f(400, 19), '#6f6f6f');
      const hovP = sst(hv[0] + .9, hv[0] + 1.1, t) * (1 - sst(hv[1], hv[1] + .15, t)), hovK = sst(keep - .1, keep, t), clk = sst(keep + .05, keep + .11, t) * (1 - sst(keep + .15, keep + .25, t));
      const pbx = WX + WW - 32 - 140, kbx = pbx - 20 - 220;
      box(c, kbx, by + 24, 220, 50, 25, hovK ? `rgba(255,255,255,${.06 + .1 * clk})` : null, '#5a5a5e', 1.5); text(c, 'Entwurf behalten', kbx + 110, by + 56, f(600, 19), '#dcdcdc', 'center');
      box(c, pbx, by + 24, 140, 50, 25, mix('#bdbdbd', '#e8e8e8', hovP)); text(c, 'Posten', pbx + 70, by + 56, f(700, 19), '#111', 'center');
      if (hovP > 0) box(c, pbx - 4, by + 20, 148, 58, 29, null, `rgba(230,230,230,${.5 * hovP})`, 2);
      const pa = sst(hv[0] - .2, hv[0] + .2, t) * (1 - sst(tc, tc + .3, t));
      if (pa > 0) { const u1 = ease(lin(hv[0], hv[0] + 1, t)), u2 = ease(lin(hv[1], keep, t));
        const px = lerp(lerp(WX + WW * .74, pbx + 64, u1), kbx + 120, u2) + Math.sin(t * 1.3) * 2 * (1 - u2), py = lerp(lerp(760, by + 46, u1), by + 46, u2); S.pointer(c, px, py, pa); }
      c = c0; c.save(); c.globalAlpha *= a; c.translate(W / 2, H / 2 + close * 1150); c.scale(s, s); c.translate(-W / 2, -H / 2); c.drawImage(ocv, 0, 0); c.restore(); }
    const toast = sst(tc + .2, tc + .45, t) * (1 - sst(tc + 1.2, tc + 1.6, t));
    if (toast > 0 && o.toast !== false) { c.save(); c.globalAlpha *= toast; const w = 330, x = W / 2 - w / 2 + 80, y = 980 + (1 - toast) * 20;
      box(c, x, y, w, 52, 26, '#2a2b2f', '#45464b'); S.icon(c, 'check', x + 20, y + 14, 24, '#d6d6d6', { lw: 2.4 }); text(c, 'Entwurf behalten', x + 56, y + 33, f(600, 19), '#e2e2e2'); c.restore(); } };

  // Ladebildschirm: o { B, k (Deckkraft), sub (Zeile unter der Wortmarke), dur (Balkendauer) }
  S.loading = (c, t, o = {}) => { const B = o.B, T = B.T, k = o.k ?? 1; if (k <= 0) return; c.save(); c.globalAlpha *= k; c.fillStyle = mix(T.bg, '#000000', .2); c.fillRect(0, 0, W, H);
    const s = 96 * (1 + .03 * Math.sin(t * 5)); S.mark(c, W / 2 - s / 2, 430 - s / 2, s, T); text(c, 'seezler', W / 2, 548, `600 40px ${FONT.brand}`, T.text, 'center');
    text(c, o.sub || (B.name + (B.title ? ' · ' + B.title : '')), W / 2, 596, f(400, 20), T.text3, 'center');
    box(c, W / 2 - 120, 640, 240, 3, 1.5, T.line); box(c, W / 2 - 120, 640, 240 * eout(t / (o.dur || 1.7)), 3, 1.5, T.acc); c.restore(); };
})();
