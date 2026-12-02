/**
 * Unknown sprays the footer stencil (.sz-footer__mark): a burst of spray-can mist,
 * the stencil fills in a figure accent and a small "SEEZ war hier" tag appears.
 * Every spray takes the next figure colour, starting with Unknown's orange.
 * Nothing is stored: a reload brings the grey stencil back. Pure decoration (aria-hidden).
 */
import { loadFigures } from './data';
import { pageLang, reducedMotion, injectStyle } from './shared';

const CSS = `
.szsp-canvas{position:absolute;pointer-events:none;z-index:2}
.szsp-tag{position:absolute;left:2px;bottom:100%;margin-bottom:6px;font:900 15px/1 var(--font-display,sans-serif);letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;transform:rotate(-5deg);transform-origin:left bottom;pointer-events:none}
@media (prefers-reduced-motion:no-preference){.szsp-tag{animation:szsp-tag .55s steps(7) both}}
@keyframes szsp-tag{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
`;

let n = 0;
let running = false;

export async function spray(mark: HTMLElement): Promise<void> {
  if (running) return;
  running = true;
  injectStyle('sz-egg-spray', CSS);
  const figures = await loadFigures();
  const start = Math.max(
    0,
    figures.findIndex((f) => f.id === 'unknown')
  );
  const colour = figures.length ? figures[(start + n++) % figures.length].accent : 'currentColor';
  const host = mark.parentElement ?? mark;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

  const fill = () => {
    mark.style.transition = 'color .5s ease, filter 1.2s ease';
    mark.style.color = colour;
    mark.style.filter = `drop-shadow(0 0 6px ${colour})`;
    setTimeout(() => (mark.style.filter = 'none'), 900);
    host.querySelector('.szsp-tag')?.remove();
    const tag = document.createElement('span');
    tag.className = 'szsp-tag';
    tag.setAttribute('aria-hidden', 'true');
    tag.style.color = colour;
    tag.textContent = pageLang() === 'de' ? 'SEEZ war hier' : 'SEEZ was here';
    host.append(tag);
    running = false;
  };

  if (reducedMotion()) return fill();

  // Mist: a canvas a bit larger than the stencil, the nozzle zigzags across it
  const pad = 28;
  const hostBox = host.getBoundingClientRect();
  const box = mark.getBoundingClientRect();
  const W = Math.round(box.width + pad * 2);
  const H = Math.round(box.height + pad * 2);
  const dpr = Math.min(2, devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  cv.className = 'szsp-canvas';
  cv.setAttribute('aria-hidden', 'true');
  cv.width = W * dpr;
  cv.height = H * dpr;
  Object.assign(cv.style, {
    width: `${W}px`,
    height: `${H}px`,
    left: `${box.left - hostBox.left - pad}px`,
    top: `${box.top - hostBox.top - pad}px`,
  });
  host.append(cv);
  const ctx = cv.getContext('2d');
  if (!ctx) {
    cv.remove();
    return fill();
  }
  ctx.scale(dpr, dpr);
  ctx.fillStyle = colour;

  type Dot = { x: number; y: number; vx: number; vy: number; r: number; life: number };
  const dots: Dot[] = [];
  const SPRAY = 720;
  const t0 = performance.now();
  let filled = false;
  const frame = (now: number) => {
    const t = now - t0;
    if (t < SPRAY) {
      // nozzle: three passes left-right, top to bottom
      const p = t / SPRAY;
      const row = Math.min(2, Math.floor(p * 3));
      const along = (p * 3) % 1;
      const nx = pad + (row % 2 ? 1 - along : along) * box.width;
      const ny = pad + ((row + 0.5) / 3) * box.height;
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = Math.random() * Math.random() * 22;
        dots.push({
          x: nx + Math.cos(a) * d,
          y: ny + Math.sin(a) * d,
          vx: Math.cos(a) * 12 * Math.random(),
          vy: Math.sin(a) * 12 * Math.random() + 6,
          r: Math.random() * 1.3 + 0.3,
          life: 1,
        });
      }
    } else if (!filled) {
      filled = true;
      fill();
    }
    ctx.clearRect(0, 0, W, H);
    for (let i = dots.length - 1; i >= 0; i--) {
      const d = dots[i];
      d.life -= 0.035;
      if (d.life <= 0) {
        dots.splice(i, 1);
        continue;
      }
      d.x += d.vx * 0.016;
      d.y += d.vy * 0.016;
      ctx.globalAlpha = d.life * 0.8;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (t < SPRAY || dots.length) requestAnimationFrame(frame);
    else cv.remove();
  };
  requestAnimationFrame(frame);
}
