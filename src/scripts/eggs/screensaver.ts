/**
 * Drift screensaver: the page dims and the SEEZ stencil drifts across the screen,
 * bouncing off the edges. Every wall hit switches to the next figure accent; a clean
 * corner hit gets sparks and a line from Drift. Any input ends it at once.
 * The loader decides when (desktop, 90 s idle, no reduced motion, no media, no dialog).
 * Pure decoration: aria-hidden, no focus changes.
 */
import { loadFigures } from './data';
import { pageLang, injectStyle } from './shared';

// The vector stencil (public/sketches/schablone-seez.svg, viewBox 1010 x 784)
const STENCIL = '/sketches/schablone-seez.svg';
const RATIO = 784 / 1010;
const CORNER_PX = 5;
const SPEED = 140; // px per second on each axis

const CSS = `
.szs{position:fixed;inset:0;z-index:2147483000;background:rgba(4,4,8,0);transition:background-color 1.2s ease;cursor:none}
.szs.is-on{background:rgba(4,4,8,.86)}
.szs.is-off{background:rgba(4,4,8,0);transition-duration:.18s}
.szs__logo{position:absolute;left:0;top:0;background-color:currentColor;-webkit-mask:url(${STENCIL}) center/contain no-repeat;mask:url(${STENCIL}) center/contain no-repeat;opacity:0;transition:opacity 1.2s ease,color .25s ease;will-change:transform;filter:drop-shadow(0 0 14px currentColor)}
.szs.is-on .szs__logo{opacity:.92}
.szs.is-off .szs__logo{opacity:0;transition-duration:.18s}
.szs__spark{position:absolute;width:6px;height:6px;border-radius:50%;pointer-events:none}
.szs__line{position:absolute;left:50%;bottom:12vh;transform:translateX(-50%);margin:0;padding:.5em 1em;font:600 clamp(16px,2.2vw,24px)/1.3 var(--font-mono,ui-monospace,monospace);color:#6FE3A0;text-align:center;white-space:nowrap;animation:szs-line 3.2s ease both}
@keyframes szs-line{0%{opacity:0;transform:translate(-50%,8px)}12%,80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}
`;

let corner = false;
/** Dev/test hook: the next run starts on a course that ends in the bottom-right corner. */
export function aimForCorner(): void {
  corner = true;
}

export async function startScreensaver(onEnd: () => void): Promise<void> {
  injectStyle('sz-egg-screensaver', CSS);
  const figures = await loadFigures();
  const accents = figures.length ? figures.map((f) => f.accent) : ['#ffffff'];
  const lang = pageLang();
  const root = document.createElement('div');
  root.className = 'szs';
  root.setAttribute('aria-hidden', 'true');
  const logo = document.createElement('span');
  logo.className = 'szs__logo';
  root.append(logo);
  document.body.append(root);

  const w = Math.round(Math.min(240, Math.max(140, innerWidth * 0.16)));
  const h = Math.round(w * RATIO);
  logo.style.width = `${w}px`;
  logo.style.height = `${h}px`;
  let ci = Math.floor(Math.random() * 6);
  logo.style.color = accents[ci];

  let maxX = innerWidth - w;
  let maxY = innerHeight - h;
  let x = Math.random() * maxX;
  let y = Math.random() * maxY;
  let vx = SPEED * (Math.random() < 0.5 ? -1 : 1);
  let vy = SPEED * 0.78 * (Math.random() < 0.5 ? -1 : 1);
  if (corner) {
    corner = false;
    const d = Math.min(maxX, maxY) * 0.35;
    x = maxX - d;
    y = maxY - d * 0.78;
    vx = SPEED;
    vy = SPEED * 0.78;
  }
  logo.style.transform = `translate(${x}px,${y}px)`;
  requestAnimationFrame(() => root.classList.add('is-on'));

  let raf = 0;
  let prev = performance.now();
  let party = -1e9;
  const step = (now: number) => {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    x += vx * dt;
    y += vy * dt;
    let hitX = false;
    let hitY = false;
    if (x <= 0 || x >= maxX) {
      x = Math.max(0, Math.min(maxX, x));
      vx = -vx;
      hitX = true;
    }
    if (y <= 0 || y >= maxY) {
      y = Math.max(0, Math.min(maxY, y));
      vy = -vy;
      hitY = true;
    }
    if (hitX || hitY) {
      ci = (ci + 1) % accents.length;
      logo.style.color = accents[ci];
      const nearY = Math.min(y, maxY - y) <= CORNER_PX;
      const nearX = Math.min(x, maxX - x) <= CORNER_PX;
      if ((hitX && (hitY || nearY)) || (hitY && nearX))
        celebrate(x < maxX / 2 ? 0 : innerWidth, y < maxY / 2 ? 0 : innerHeight);
    }
    logo.style.transform = `translate(${x}px,${y}px)`;
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);

  function celebrate(cx: number, cy: number) {
    if (now() - party < 2500) return;
    party = now();
    for (let i = 0; i < 36; i++) {
      const s = document.createElement('span');
      s.className = 'szs__spark';
      s.style.left = `${cx - 3}px`;
      s.style.top = `${cy - 3}px`;
      s.style.background = accents[i % 6];
      root.append(s);
      // Sparks fly into the screen, away from the corner
      const a = (Math.random() * Math.PI) / 2;
      const r = 80 + Math.random() * 220;
      const dx = Math.cos(a) * r * (cx ? -1 : 1);
      const dy = Math.sin(a) * r * (cy ? -1 : 1);
      s.animate(
        [
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${dx}px,${dy + 40}px) scale(.3)`, opacity: 0 },
        ],
        { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }
      ).onfinish = () => s.remove();
    }
    root.querySelector('.szs__line')?.remove();
    const line = document.createElement('p');
    line.className = 'szs__line';
    line.textContent = lang === 'de' ? 'Ecke getroffen. Drift ist stolz.' : 'Corner hit. Drift is proud.';
    root.append(line);
    setTimeout(() => line.remove(), 3300);
  }

  const onResize = () => {
    maxX = innerWidth - w;
    maxY = innerHeight - h;
  };
  let px = -1;
  let py = -1;
  const onMove = (e: PointerEvent) => {
    if (px < 0) {
      px = e.clientX;
      py = e.clientY;
      return;
    }
    if (Math.hypot(e.clientX - px, e.clientY - py) > 4) end();
  };
  const onMedia = () => end();
  const inputs = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;
  function end() {
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onMove, true);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('play', onMedia, true);
    for (const t of inputs) window.removeEventListener(t, end, true);
    root.style.pointerEvents = 'none';
    root.classList.add('is-off');
    setTimeout(() => root.remove(), 220);
    onEnd();
  }
  window.addEventListener('pointermove', onMove, true);
  window.addEventListener('resize', onResize);
  document.addEventListener('play', onMedia, true);
  for (const t of inputs) window.addEventListener(t, end, { capture: true, passive: true });
}

const now = () => performance.now();
