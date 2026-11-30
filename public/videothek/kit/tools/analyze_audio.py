#!/usr/bin/env python3
"""Turn a song or score into a deterministic cue map for beat-synced visuals (music videos, trailers).

Needs only Python 3 and ffmpeg (no numpy, no librosa). Output is plain JSON the video reads at render time,
so the picture follows the audio frame by frame without any live audio analysis (live analysers make a
frame-by-frame export non-reproducible).

Usage:
  python analyze_audio.py song.mp3 --fps 30 --out audio_map.json

Output (all curves are normalised to 0..1, one value per video frame at --fps):
  fps, duration, frames
  rms        overall loudness curve
  low, mid, high   band energies (low = below ~200 Hz kick/bass, mid = 200-2k, high = above 2k hats/air)
  onsets     seconds where a transient starts (kick/snare/hit), strongest first-class cue for cuts and flashes
  bpm        tempo estimate from the onset curve (null if the music has no clear pulse)
  beats      seconds of a beat grid fitted to the strongest onsets (empty if bpm is null)
  sections   seconds where the smoothed loudness changes level (intro -> verse -> chorus/drop); starting points for the shot list

Use in the page: const i = Math.min(map.frames - 1, Math.floor(t * map.fps)); pulse = map.low[i];
"""
import argparse, array, json, math, subprocess, sys

SR = 11025  # enough for the 5.5 kHz range the bands need; keeps the pure-Python loops fast


def decode(path, af):
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR)]
    if af:
        cmd += ["-af", af]
    cmd += ["-f", "s16le", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    a = array.array("h")
    a.frombytes(raw[: len(raw) // 2 * 2])
    return a


def rms_curve(samples, fps):
    n = SR // fps
    out = []
    for i in range(0, len(samples) - n + 1, n):
        s = 0
        for v in samples[i:i + n]:
            s += v * v
        out.append(math.sqrt(s / n) / 32768.0)
    return out


def normalise(c, pct=0.98):
    if not c:
        return c
    s = sorted(c)
    top = s[min(len(s) - 1, int(len(s) * pct))] or 1e-9
    return [min(1.0, v / top) for v in c]


def smooth(c, k):
    if k <= 1:
        return c
    out, acc = [], 0.0
    for i, v in enumerate(c):
        acc += v
        if i >= k:
            acc -= c[i - k]
        out.append(acc / min(i + 1, k))
    return out


def onsets_from(c, fps):
    """Positive flux above a local mean, minimum gap 0.12 s."""
    flux = [max(0.0, c[i] - c[i - 1]) for i in range(1, len(c))]
    flux.insert(0, 0.0)
    mean = smooth(flux, max(3, int(fps * 0.5)))
    thr = [m * 2.2 + 0.03 for m in mean]
    out, last = [], -1.0
    for i, f in enumerate(flux):
        t = i / fps
        if f > thr[i] and t - last >= 0.12:
            out.append(round(t, 3))
            last = t
    return out, flux


def estimate_bpm(onsets):
    """Tempo from the onset times themselves (not from the frame-rate-quantised curve): for each candidate BPM the onsets are
    wrapped onto one beat period and the length of their mean phase vector says how well they line up (1.0 = perfectly on a grid).
    Searched in 0.25 BPM steps over 80-160; None when no tempo stands clearly out of the noise."""
    if len(onsets) < 8:
        return None
    best, scores = (0.0, None), []
    bpm = 80.0
    while bpm <= 160.0:
        period = 60.0 / bpm
        re = sum(math.cos(2 * math.pi * t / period) for t in onsets)
        im = sum(math.sin(2 * math.pi * t / period) for t in onsets)
        r = math.hypot(re, im) / len(onsets)
        scores.append(r)
        if r > best[0]:
            best = (r, bpm)
        bpm += 0.25
    mean = sum(scores) / len(scores)
    if best[1] is None or best[0] < 0.55 or best[0] < mean * 2.0:
        return None
    return round(best[1])


def beat_grid(onsets, bpm, duration):
    if not bpm or not onsets:
        return []
    period = 60.0 / bpm
    best, phase = -1, 0.0
    for k in range(40):
        ph = period * k / 40
        hits = sum(1 for t in onsets if abs(((t - ph + period / 2) % period) - period / 2) < 0.06)
        if hits > best:
            best, phase = hits, ph
    out, t = [], phase
    while t < duration:
        out.append(round(t, 3))
        t += period
    return out


def sections_from(rms, fps):
    """Change points where the 2 s loudness level moves by more than 35 % of its range (min. 6 s apart).
    The moving average trails the real change by half its window, so the reported time is shifted back by 1 s."""
    win = int(fps * 2)
    sm = smooth(rms, win)
    if not sm:
        return []
    lo, hi = min(sm), max(sm)
    span = (hi - lo) or 1e-9
    warm = min(len(sm) - 1, win * 2)  # the moving average is only meaningful once its window is full
    out, level, i = [], sm[warm], warm
    while i < len(sm):
        if abs(sm[i] - level) / span > 0.35 and (not out or (i - win / 2) / fps - out[-1] > 6):
            out.append(round(max(0.0, (i - win / 2) / fps), 2))
            level = sm[min(len(sm) - 1, i + win)]
        i += 1
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("audio")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    full = decode(a.audio, None)
    duration = len(full) / SR
    rms = normalise(smooth(rms_curve(full, a.fps), 2))
    low = normalise(rms_curve(decode(a.audio, "lowpass=f=200"), a.fps))
    mid = normalise(rms_curve(decode(a.audio, "highpass=f=200,lowpass=f=2000"), a.fps))
    high = normalise(rms_curve(decode(a.audio, "highpass=f=2000"), a.fps))
    n = min(len(rms), len(low), len(mid), len(high))
    rms, low, mid, high = rms[:n], low[:n], mid[:n], high[:n]

    drive = [max(low[i], mid[i] * 0.8) for i in range(n)]
    onsets, _ = onsets_from(drive, a.fps)
    bpm = estimate_bpm(onsets)
    result = {
        "fps": a.fps, "duration": round(duration, 3), "frames": n,
        "rms": [round(v, 3) for v in rms], "low": [round(v, 3) for v in low],
        "mid": [round(v, 3) for v in mid], "high": [round(v, 3) for v in high],
        "onsets": onsets, "bpm": bpm, "beats": beat_grid(onsets, bpm, duration),
        "sections": sections_from(rms, a.fps),
    }
    with open(a.out, "w") as f:
        json.dump(result, f, separators=(",", ":"))
    print("%s: %.1f s, %d frames, %d onsets, bpm=%s, sections=%s" % (a.out, duration, n, len(onsets), bpm, result["sections"]))


if __name__ == "__main__":
    sys.exit(main())
