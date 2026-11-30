/*! seez-kit · MIT License · https://seez.eu/de/videothek/animationen */
/* poses.js — Figurenposen aus den Figurenblättern (Seez-Baukasten)
 *
 * Je Figur: Vorderansicht (front), Rücken (back, T-Pose), Seite (side), vier Ausdrücke (heads[0..3]), Requisitenbogen (props),
 * bei LUME zusätzlich „liest“ (extra.read). Quelle und Ausschnitte: assets/poses/QUELLEN.md. Gl1tch hat keine Blätter
 * (er erscheint als ASCII-Figur): für ihn nur front (Mikro) und extra.fall (8er-Streifen); alle Bausteine fallen sauber zurück.
 *
 *   const set = await Poses.load('drift')            // Sprites (Seez.sprite) mit name = Dateiname, gecacht
 *   Poses.portrait(c, t, { set, x, y, h, hits, line, frame: 'card'|'circle'|null, col })   Ausdruck wechselt auf Schlägen/Wörtern
 *   Poses.turn(c, t, { set, x, y, h, at: [2, 4], away: 2 })      dreht sich um (vorne → Seite → Rücken) und geht in die Tiefe
 *   Poses.walk(c, t, { set, x0, x1, y, h, t0, dur, step })        Seitenansicht läuft durchs Bild (Wippen auf Schritten)
 *   Poses.expr(set, t, { hits, line, every })                    Index des Ausdrucks (0..3) für eigene Zeichnungen
 *   Poses.RIG[name]                                              Rig-Punkte für Fig.rig (rigPts), z. B. Poses.RIG.drift_side
 *
 * Alles deterministisch aus t; Bildpunkte eines 1920×1080-Bildes. Lädt nach seez-core.js.
 */
(function () {
  'use strict';
  const { clamp, lerp, sst, ease } = Seez;
  const FIGS = ['drift', 'lume', 'shift', 'splinter', 'unknown'];
  const SET = {};
  for (const k of FIGS) SET[k] = { front: `${k}_front.png`, back: `poses/${k}_back.webp`, side: `poses/${k}_side.webp`, heads: [1, 2, 3, 4].map(i => `poses/${k}_head${i}.webp`), props: `poses/${k}_props.webp`, extra: {} };
  SET.shift.front = 'shift_clockout.png'; SET.shift.side = 'shift_side.png';
  SET.lume.extra.read = 'poses/lume_read.webp';
  // Blickrichtung der Seitenansicht im Blatt (für walk): Splinter schaut nach rechts, die anderen nach links
  for (const k of FIGS) SET[k].look = 'left'; SET.splinter.look = 'right'; SET.shift.look = 'left';
  SET.gl1tch = { front: 'gl1tch_mic.png', back: null, side: null, heads: [], props: null, extra: { fall: 'gl1tch_fall8.png' } };

  // Rig-Punkte (Bruchteile des Bildes) für Fig.rig; Seite/Rücken ohne Hände
  const RIG = {};
  for (const k of FIGS) { RIG[`${k}_side`] = { neck: .17, nx: .5, feet: .985, hands: [] }; RIG[`${k}_back`] = { neck: .17, nx: .5, feet: .985, hands: [] }; }
  RIG.shift_side = { neck: .19, nx: .5, feet: .985, hands: [] }; RIG.lume_read = { neck: .19, nx: .46, feet: .985, hands: [] };

  const cache = {};
  async function load(key, base = 'assets/') {
    const id = base + '|' + key; if (cache[id]) return cache[id];
    const m = SET[key] || SET.gl1tch, one = async f => { if (!f) return null; try { const im = await Seez.img(base + f); return Seez.sprite(im, { name: f.replace(/^.*\//, '').replace(/\.\w+$/, '') }); } catch (e) { return null; } };
    const [front, back, side, props] = await Promise.all([one(m.front), one(m.back), one(m.side), one(m.props)]);
    const heads = (await Promise.all(m.heads.map(one))).filter(Boolean), extra = {};
    for (const [k, f] of Object.entries(m.extra)) extra[k] = await one(f);
    if (extra.fall) extra.fall = Seez.sprite(extra.fall.src, { frames: 8, name: 'gl1tch_fall8' });
    return cache[id] = { key, front, back, side, heads, props, extra, look: m.look || 'left' };
  }

  // Ausdruck: wechselt auf jedem `every`-ten Schlag, betonte/lange Wörter (≥ .45 s) erzwingen Ausdruck 1 (der zweite im Blatt)
  function expr(set, t, { hits = [], line = null, every = 4, seed = 0 } = {}) {
    const n = set && set.heads.length; if (!n) return -1;
    if (line) for (const w of line.words || []) if (t >= w.s && t < w.e + .15 && w.e - w.s >= .45) return 1 % n;
    let b = 0; for (const h of hits) { if (h > t) break; b++; }
    return (Math.floor(b / every) * 3 + seed) % n;
  }

  // Kopfbild mit weichem Wechsel; ohne Köpfe: oberes Drittel der Vorderansicht
  function portrait(c, t, o = {}) {
    const { set, x = 960, y = 540, h = 420, frame = 'card', col = '#fff', bg = 'rgba(0,0,0,.35)', alpha = 1, fade = .12 } = o;
    if (!set) return; const n = set.heads.length; c.save(); c.globalAlpha *= alpha;
    const draw = (spr, a) => { if (!spr || a <= 0) return; let hh = h, w = hh * spr.fw / spr.fh; const mw = frame ? h * .86 : 1e9; if (w > mw) { w = mw; hh = w * spr.fh / spr.fw; } c.save(); c.globalAlpha *= a; c.drawImage(spr.src, x - w / 2, y + h / 2 - hh, w, hh); c.restore(); };
    const box = () => { const w = h * .86; if (frame === 'card') { c.fillStyle = bg; c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.roundRect(x - w / 2 - 14, y - h / 2 - 14, w + 28, h + 28, 18); c.fill(); c.stroke(); }
      if (frame === 'circle') { c.fillStyle = bg; c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.arc(x, y, h * .52, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(x, y, h * .52 - 3, 0, 7); c.clip(); } };
    box();
    if (n) draw(set.heads[expr(set, t, o)], 1);
    else if (set.front) { const s = set.front, sh = s.fh * .34; let hh = h, w = h * s.fw / sh; const mw = frame ? h * .86 : 1e9; if (w > mw) { w = mw; hh = w * sh / s.fw; } c.drawImage(s.src, 0, 0, s.fw, sh, x - w / 2, y + h / 2 - hh, w, hh); }
    c.restore();
  }

  // Schatten unter den Füßen
  function shadow(c, x, y, w, a = .35) { const g = c.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(x, y); c.scale(1, .18); c.translate(-x, -y); c.fillStyle = g; c.beginPath(); c.arc(x, y, w, 0, 7); c.fill(); c.restore(); }

  // Seitenansicht läuft: dir +1 nach rechts (Blatt schaut nach links → spiegeln), Wippen/Neigen je Schritt
  function walk(c, t, o = {}) {
    const { set, x0 = -200, x1 = 2120, y = 1010, h = 760, t0 = 0, dur = 6, step = .42, tint = null, alpha = 1, shadowA = .35 } = o, look = o.look || (set && set.look) || 'left';
    const spr = (set && (set.side || set.front)); if (!spr) return; const u = clamp((t - t0) / dur); if (u <= 0 || u >= 1) return;
    const x = lerp(x0, x1, u), dir = Math.sign(x1 - x0) || 1, ph = (t - t0) / step, bob = Math.abs(Math.sin(ph * Math.PI)) * h * .012, rot = Math.sin(ph * Math.PI) * .012;
    const flip = (dir > 0) === (look === 'left');
    shadow(c, x, y, h * .16, shadowA * alpha);
    Seez.drawSprite(c, spr, 0, x, y - bob, h, { anchor: 'foot', flip, rot, tint, alpha });
  }

  // Umdrehen und Abgang: vorne bis at[0], Seite bis at[1], dann Rücken; away = Sekunden bis klein in der Tiefe
  function turn(c, t, o = {}) {
    const { set, x = 960, y = 1010, h = 800, at = [2, 4], away = 2.5, tint = null, alpha = 1, xd = 0, depth = .45 } = o; if (!set) return;
    const seq = [set.front, set.side || set.front, set.back || set.side || set.front], k = t < at[0] ? 0 : t < at[1] ? 1 : 2;
    const xf = .18, mix = k > 0 ? clamp((t - at[k - 1]) / xf) : 1;
    const a = k === 2 ? ease(clamp((t - at[1]) / away)) : 0, s = lerp(1, depth, a), yy = lerp(y, y - h * .2, a), xx = x + xd * a, hh = h * s;
    const fadeOut = k === 2 ? 1 - sst(at[1] + away * .85, at[1] + away * 1.1, t) : 1;
    shadow(c, xx, yy, hh * .17, .35 * alpha * fadeOut);
    if (k > 0 && mix < 1) Seez.drawSprite(c, seq[k - 1], 0, xx, yy, hh, { anchor: 'foot', tint, alpha: alpha * (1 - mix) * fadeOut });
    const bob = k === 2 ? Math.abs(Math.sin((t - at[1]) / .45 * Math.PI)) * hh * .01 : 0;
    Seez.drawSprite(c, seq[k], 0, xx, yy - bob, hh, { anchor: 'foot', tint, alpha: alpha * mix * fadeOut });
  }

  window.Poses = { SET, RIG, load, expr, portrait, walk, turn, shadow };
})();
