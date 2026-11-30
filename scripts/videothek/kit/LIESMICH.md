# seez-kit

Der Baukasten, mit dem die Seelensplitter-Musikvideos gebaut werden: Animationen für Canvas 2D,
jede eine reine Funktion der Zeit. Der Code steht unter der MIT-Lizenz (`LICENSE.txt`).
Figuren, Figurenbilder, Songs und Videos gehören nicht dazu und liegen nicht in diesem Ordner.

Übersicht aller Sets mit Vorschau: https://seez.eu/de/videothek/animationen

## In zwei Minuten

1. Ordner entpacken, darin einen kleinen Server starten: `python3 -m http.server`
2. `http://localhost:8000/beispiel.html` öffnen. Leertaste spielt ab, `?t=3.2` zeigt ein Standbild.
3. In `beispiel.html` Palette, Text und Bausteine tauschen.

## Grundregeln

- Jede Funktion hat die Form `(c, t, o)`: Canvas-Kontext, Zeit in Sekunden, Optionen. Bildgröße 1920×1080.
- Kein `Math.random`, kein `Date`, keine Timer. Zufall kommt aus `Seez.h2(a, b)`. Nur so sind Vorschau und Export gleich.
- Eine Figur ist ein Sprite: `Seez.sprite(await Seez.img('figur.png'))`, PNG mit Alpha, auch als Streifen (`{ frames: 8 }`).
- Farben kommen aus einer Palette `{ col, hi, bg, ink, acc }`. `Seez.CHAR` enthält die Paletten der sechs Figuren als Beispiel.
- Text läuft Wort für Wort: Zeilen im Format `{ words: [{ w, s, e }] }`, entweder selbst gebaut (`Seez.lyrics.wrap`) oder aus einer SRT-Datei (`Seez.lyrics.fromSRT`).

## Dateien

| Datei | Inhalt |
|---|---|
| `seez-core.js` | Kern: Zeitleiste (`Seez.film`), Ton (`audio`, `metronome`), Sprites, Liedzeilen, Paletten. Immer zuerst laden. |
| `motifs.js` | Motiv-Flächen (Schwarm, Tintenklecks, Ringe, Wellen, Rauch, Menge) und Uhren |
| `words.js` | Wort-Typo: Zwei-Schriften-Hook, Untertitel, Stempel, Erpresserbrief, Strich-Reveal |
| `figure.js` | Figur in Bewegung: Flipbook, Rig, Tanz, Lippen, Marionette, Bühne, Vorstellung, Cut-in |
| `ensemble.js` | Mehrere Figuren: Ring, Fenster, Röntgen, Spiegelwelt, Kartenfächer, Line-up |
| `plates.js` | Bildplatten und Kamera: Fahrt, Multiplane, Zugfenster, Lichtband, Schneekugel, Kacheln |
| `fx.js` | Bruch und Übergang: Anime-Post, Frost, Halbton, Wölbung, Riss, Alarm |
| `planner.js`, `szapps.js`, `szos.js` | App-Oberflächen und das erfundene Betriebssystem SZ OS (hell und als Terminal) |
| `seezler.js`, `rpg.js` + `rpg-parts.js`, `street.js` + `street-parts.js`, `notebook.js` | Vier ganze Medien: Blog-Strom, 16-Bit-Rollenspiel, Straße bei Nacht, Notizbuch. Brauchen `medium-core.js`. |
| `shift-kit.js`, `poses.js`, `latency.js`, `nachtfahrt.js` | Requisiten, Posen, Verzögerung, Nachtfahrt |
| `anim-lib.js` | Ältere Sammlung: Splitter, Pixel-Schmelze, Röhre aus, Code wird Figur und mehr |
| `code-lyrics.js`, `ascii-figure.js` | Text als Code in einem Editor, Figuren als ASCII |
| `tools/analyze_audio.py` | Song → `audio_map.json` (Hüllkurven, Einsätze). Braucht Python 3 und ffmpeg. |
| `tools/capture_video.mjs` | Seite Bild für Bild aufnehmen → MP4 mit Ton. Braucht Node, Playwright und ffmpeg. |

Reihenfolge: `seez-core.js`, dann beliebig. Medien: `seez-core.js` → `medium-core.js` → Modul (bei Rollenspiel und Straße zusätzlich `*-parts.js`).
Fehlen Fotos oder Figurenbilder, zeichnen die Medien einen Ersatz.

## Export als Video

```
python3 tools/analyze_audio.py song.mp3 --fps 30 --out audio_map.json
node tools/capture_video.mjs --dir . --page beispiel.html --out film.mp4 --audio song.mp3 --fps 30
```

## Grenzen

- Die Schriften sind Systemschriften von macOS; auf anderen Systemen greifen Ersatzschriften.
- Einige Module erwarten Bilder (Figur, Fotos, Texturen). Die Kommentare am Kopf jeder Datei nennen sie.
- Der Code ist dicht geschrieben und für die eigenen Videos gewachsen, kein fertiges Produkt.
