/**
 * "Ein Bruch": the old cheat sequence (↑ ↑ ↓ ↓ ← → ← → B A) or `bruch` in the terminal
 * cracks the screen. Six cracks run out from one point, the six shards between them light
 * up in the figure colours, the first two sentences of the EP claim stand in the middle,
 * then the glass is whole again. One canvas above the page, nothing underneath changes.
 * Click, tap or Esc ends it early. With reduced motion: one still picture, then a fade.
 */
import { loadEggData } from './data';
import { injectStyle, pageLang, reducedMotion } from './shared';

const CSS = `
.sz-crack{position:fixed;inset:0;z-index:95;width:100vw;height:100vh;height:100dvh;cursor:pointer;transition:opacity .5s linear}
.sz-crack.is-out{opacity:0}
`;

const GROW = 420; // cracks reach the edges
const HOLD = 2600; // shards and words stay
const TOTAL = GROW + HOLD;

/** Small seeded generator, so one break keeps its shape for all frames. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

type Pt = [number, number];
let running = false;

export async function crack(): Promise<void> {
  if (running) return;
  const { figures, ep } = await loadEggData();
  if (figures.length < 6) return;
  running = true;
  injectStyle('sz-egg-crack', CSS);
  const lang = pageLang();
  // "Sechs Stimmen. Ein Bruch.": the first two sentences of the claim, taken from the data.
  const words = (ep?.claim[lang] ?? '').split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.');

  const cv = document.createElement('canvas');
  cv.className = 'sz-crack';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', words);
  document.body.append(cv);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = innerWidth;
  const H = innerHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
  const g = cv.getContext('2d')!;
  g.scale(dpr, dpr);

  const rnd = rng(Date.now());
  const cx = W * (0.38 + rnd() * 0.24);
  const cy = H * (0.4 + rnd() * 0.2);
  const reach = Math.hypot(W, H);
  // Six main cracks, roughly 60° apart, each a jagged line of short segments.
  const base = rnd() * Math.PI * 2;
  const rays: Pt[][] = Array.from({ length: 6 }, (_, i) => {
    const a = base + (i * Math.PI) / 3 + (rnd() - 0.5) * 0.5;
    const pts: Pt[] = [[cx, cy]];
    const steps = 9;
    for (let k = 1; k <= steps; k++) {
      const r = (reach * k) / steps;
      const j = (rnd() - 0.5) * 0.16 * (k < steps ? 1 : 0);
      pts.push([cx + Math.cos(a + j) * r, cy + Math.sin(a + j) * r]);
    }
    return pts;
  });
  // Short side cracks branching off the main ones.
  const twigs: Pt[][] = [];
  for (const ray of rays)
    for (let k = 2; k < 6; k++) {
      if (rnd() < 0.45) continue;
      const [x, y] = ray[k];
      const a = Math.atan2(ray[k + 1][1] - y, ray[k + 1][0] - x) + (rnd() < 0.5 ? 1 : -1) * (0.5 + rnd() * 0.5);
      const len = 40 + rnd() * 120;
      const mid: Pt = [
        x + Math.cos(a) * len * 0.5 + (rnd() - 0.5) * 14,
        y + Math.sin(a) * len * 0.5 + (rnd() - 0.5) * 14,
      ];
      twigs.push([[x, y], mid, [x + Math.cos(a) * len, y + Math.sin(a) * len]]);
    }

  /** A polyline drawn up to the fraction p of its points. */
  const line = (pts: Pt[], p: number) => {
    const n = (pts.length - 1) * p;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i <= Math.floor(n); i++) g.lineTo(pts[i][0], pts[i][1]);
    const i = Math.floor(n);
    const f = n - i;
    if (f > 0 && i + 1 < pts.length)
      g.lineTo(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f);
    g.stroke();
  };

  const display = getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'sans-serif';
  const size = Math.max(28, Math.min(W * 0.085, 96));

  function draw(ms: number): void {
    const grow = Math.min(1, ms / GROW);
    const hold = Math.max(0, (ms - GROW) / HOLD); // 0..1
    g.clearRect(0, 0, W, H);
    // Impact flash, then a dark veil so the shards read on any page.
    g.fillStyle = `rgba(8,9,14,${0.62 * Math.min(1, ms / 160)})`;
    g.fillRect(0, 0, W, H);
    if (ms < 110) {
      g.fillStyle = `rgba(255,255,255,${0.5 * (1 - ms / 110)})`;
      g.fillRect(0, 0, W, H);
    }
    // Shards: the area between two neighbouring cracks, one figure colour each.
    if (grow >= 1) {
      const glow = Math.sin(Math.min(1, hold * 3) * Math.PI * 0.5) * (1 - Math.max(0, hold - 0.75) * 4);
      rays.forEach((ray, i) => {
        const next = rays[(i + 1) % 6];
        g.beginPath();
        g.moveTo(cx, cy);
        for (const [x, y] of ray.slice(1)) g.lineTo(x, y);
        for (const [x, y] of next.slice(1).reverse()) g.lineTo(x, y);
        g.closePath();
        g.globalAlpha = 0.22 * glow;
        g.fillStyle = figures[i].accent;
        g.fill();
      });
      g.globalAlpha = 1;
    }
    // Cracks: a soft coloured edge under a thin bright line.
    g.lineJoin = 'bevel';
    rays.forEach((ray, i) => {
      g.strokeStyle = figures[i].accent;
      g.globalAlpha = 0.5;
      g.lineWidth = 5;
      line(ray, grow);
      g.globalAlpha = 1;
      g.strokeStyle = '#fff';
      g.lineWidth = 1.5;
      line(ray, grow);
    });
    g.strokeStyle = 'rgba(255,255,255,.7)';
    g.lineWidth = 1;
    const twigGrow = Math.max(0, Math.min(1, (ms - GROW * 0.5) / (GROW * 0.8)));
    if (twigGrow > 0) twigs.forEach((t) => line(t, twigGrow));
    // The words, once the glass has broken.
    if (grow >= 1 && words) {
      g.globalAlpha = Math.min(1, hold * 5);
      g.font = `900 ${size}px ${display}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#EDEBF5';
      const [l1, l2] = (words.toUpperCase().match(/[^.]+\./g) ?? [words.toUpperCase()]).map((x) => x.trim());
      g.fillText(l1, W / 2, H / 2 - (l2 ? size * 0.52 : 0), W - 32);
      if (l2) g.fillText(l2, W / 2, H / 2 + size * 0.52, W - 32);
      // A cheat sequence deserves a cheat sheet: the path, small, for those who read to the end.
      g.globalAlpha = Math.max(0, Math.min(0.75, (hold - 0.3) * 4));
      g.font = `500 15px ui-monospace,Menlo,Consolas,monospace`;
      g.fillStyle = '#EDEBF5';
      g.fillText(`${location.host}/cheat`, W / 2, H / 2 + size * (l2 ? 1.35 : 0.9), W - 32);
      g.globalAlpha = 1;
    }
  }

  let raf = 0;
  let timer = 0;
  const end = () => {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    removeEventListener('keydown', onKey, true);
    cv.classList.add('is-out');
    setTimeout(() => cv.remove(), 520);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') end();
  };
  cv.addEventListener('pointerdown', end);
  addEventListener('keydown', onKey, true);

  // Whatever happens, the canvas is gone after a moment.
  const guard = window.setTimeout(end, TOTAL + 1500);
  cv.addEventListener('pointerdown', () => clearTimeout(guard));
  if (reducedMotion()) {
    try {
      draw(GROW + HOLD * 0.4);
    } catch {
      return end();
    }
    timer = window.setTimeout(end, HOLD);
    return;
  }
  const t0 = performance.now();
  const frame = (now: number) => {
    // The first frame's timestamp can lie a hair before t0: never draw with negative time.
    const ms = Math.max(0, now - t0);
    try {
      draw(Math.min(ms, TOTAL));
    } catch {
      return end(); // a drawing error must never leave the canvas lying over the page
    }
    if (ms < TOTAL) raf = requestAnimationFrame(frame);
    else end();
  };
  raf = requestAnimationFrame(frame);
}
