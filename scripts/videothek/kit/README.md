# seez-kit

The kit the Seelensplitter music videos are built with: animations for Canvas 2D, each one a pure
function of time. The code is MIT licensed (`LICENSE.txt`). The figures, their artwork, the songs
and the videos are not part of it and are not in this folder.

All sets with previews: https://seez.eu/en/videothek/animationen

## Two minutes

1. Unpack the folder and start a small server in it: `python3 -m http.server`
2. Open `http://localhost:8000/beispiel.html`. Space plays, `?t=3.2` shows a still.
3. Change palette, text and building blocks in `beispiel.html`.

## Rules

- Every function is `(c, t, o)`: canvas context, time in seconds, options. Frame size 1920×1080.
- No `Math.random`, no `Date`, no timers. Randomness comes from `Seez.h2(a, b)`, so preview and export match.
- A figure is a sprite: `Seez.sprite(await Seez.img('figure.png'))`, PNG with alpha, strips allowed (`{ frames: 8 }`).
- Colours come from a palette `{ col, hi, bg, ink, acc }`.
- Text runs word by word: lines shaped `{ words: [{ w, s, e }] }`, built by hand (`Seez.lyrics.wrap`) or from an SRT file (`Seez.lyrics.fromSRT`).

Comments and identifiers in the code are German. `LIESMICH.md` lists every file.

## Export

```
python3 tools/analyze_audio.py song.mp3 --fps 30 --out audio_map.json
node tools/capture_video.mjs --dir . --page beispiel.html --out film.mp4 --audio song.mp3 --fps 30
```

## Limits

Fonts are macOS system fonts with fallbacks elsewhere. Some modules expect images. The code is dense
and grew with the videos; it is not a finished product.
