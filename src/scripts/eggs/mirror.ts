/**
 * Splinter's mirror (sixth egg, type "spiegel" or "mirror" outside a form field):
 * the screen cracks like a mirror, the page flips to its reflection and back, and
 * Splinter catalogues it in a short status line. Gone after two seconds.
 * Reduced motion: no flip, the crack only shows and fades.
 */
import { loadFigures } from './data';
import { pageLang, reducedMotion, injectStyle } from './shared';

const CSS = `
.szm{position:fixed;inset:0;z-index:2147483000;pointer-events:none}
.szm svg{position:absolute;inset:0;width:100%;height:100%}
.szm path{fill:none;stroke-width:1.4;stroke-linecap:round;vector-effect:non-scaling-stroke}
.szm__note{position:fixed;left:50%;bottom:10vh;transform:translateX(-50%);margin:0;padding:.55em 1em;border:1px solid #FF6FB0;background:rgba(11,11,16,.92);color:#f3f1ec;font:500 15px/1.3 var(--font-sans,system-ui,sans-serif);white-space:nowrap;pointer-events:none;z-index:2147483001}
.szm__note:empty{opacity:0}
.szm.is-out{opacity:0;transition:opacity .5s ease}
@media (prefers-reduced-motion:no-preference){
.szm path{stroke-dasharray:1;stroke-dashoffset:1;animation:szm-crack .32s ease-out forwards}
.szm-flip body>:not(.szm):not(.szm__note):not(dialog){animation:szm-flip 1.5s cubic-bezier(.7,0,.3,1) both}
}
@keyframes szm-crack{to{stroke-dashoffset:0}}
@keyframes szm-flip{0%{transform:none}30%,70%{transform:scaleX(-1)}100%{transform:none}}
`;

let busy = false;

export async function mirror(): Promise<void> {
  if (busy) return;
  busy = true;
  const figures = await loadFigures();
  injectStyle('sz-egg-mirror', CSS);
  const W = innerWidth;
  const H = innerHeight;
  // Impact point near the middle, cracks run out in six directions plus a few branches
  const cx = W * (0.4 + Math.random() * 0.2);
  const cy = H * (0.35 + Math.random() * 0.2);
  let d = '';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
    let x = cx;
    let y = cy;
    d += `M${x.toFixed(0)} ${y.toFixed(0)}`;
    const len = Math.max(W, H) * (0.25 + Math.random() * 0.4);
    for (let s = 1; s <= 4; s++) {
      const aa = a + (Math.random() - 0.5) * 0.5;
      x += (Math.cos(aa) * len) / 4;
      y += (Math.sin(aa) * len) / 4;
      d += `L${x.toFixed(0)} ${y.toFixed(0)}`;
    }
  }
  // inner ring
  for (let i = 0; i < 7; i++) {
    const r = 26 + Math.random() * 30;
    const a1 = (i / 7) * Math.PI * 2;
    const a2 = a1 + Math.PI / 4;
    d += `M${(cx + Math.cos(a1) * r).toFixed(0)} ${(cy + Math.sin(a1) * r).toFixed(0)}L${(cx + Math.cos(a2) * r).toFixed(0)} ${(cy + Math.sin(a2) * r).toFixed(0)}`;
  }
  const pink = figures.find((f) => f.id === 'splinter')?.accent ?? 'currentColor';
  const layer = document.createElement('div');
  layer.className = 'szm';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path pathLength="1" stroke="rgba(255,255,255,.75)" d="${d}"/><path pathLength="1" stroke="${pink}" stroke-opacity=".55" transform="translate(1.5 1)" d="${d}"/></svg>`;
  const note = document.createElement('p');
  note.className = 'szm__note';
  note.setAttribute('role', 'status');
  document.body.append(layer, note);
  // Filled a moment later, so screen readers announce the live region
  setTimeout(() => {
    note.textContent =
      pageLang() === 'de' ? 'Spiegelbild katalogisiert. – Splinter' : 'Reflection catalogued. – Splinter';
  }, 60);
  const root = document.documentElement;
  if (!reducedMotion()) root.classList.add('szm-flip');
  setTimeout(() => layer.classList.add('is-out'), 1500);
  setTimeout(() => {
    root.classList.remove('szm-flip');
    layer.remove();
    note.remove();
    busy = false;
  }, 2400);
}
