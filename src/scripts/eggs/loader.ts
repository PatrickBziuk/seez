/**
 * Easter-egg loader: the only egg code on every page. It listens for the triggers and
 * imports each egg on demand, so the initial JS stays a few hundred bytes.
 *
 *  ` or ^ / "sudo"         SZ OS terminal (Gl1tch)                        ./terminal
 *  90 s idle, desktop      Drift screensaver                              ./screensaver
 *  hold the footer stencil Unknown sprays it                              ./spray
 *  tab hidden              a figure speaks in the tab title               ./titles
 *  DevTools console        greeting                                       ./greeting
 *  "spiegel" / "mirror"    Splinter's mirror                              ./mirror
 *
 * No storage, no cookies, nothing third-party. Every effect respects reduced motion.
 */
import { pageLang, inField, dialogOpen, reducedMotion } from './shared';

const lang = pageLang();

/* ---------- Terminal: ` / ^ (dead key on German layouts) and "sudo" ---------- */
const openTerminal = (prefill = '', viaKey = false) =>
  import('./terminal').then((m) => m.openTerminal({ prefill, viaKey }));

let typed = '';
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || inField(e.target) || dialogOpen()) return;
  const k = e.key;
  const tick = k === '`' || k === '^' || (k === 'Dead' && /^(Backquote|IntlBackslash|Equal)$/.test(e.code));
  if (tick) {
    e.preventDefault();
    typed = '';
    openTerminal('', true);
    return;
  }
  if (k.length !== 1) return;
  typed = (typed + k.toLowerCase()).slice(-7);
  if (typed.endsWith('sudo')) {
    typed = '';
    openTerminal('sudo ');
  } else if (typed.endsWith('spiegel') || typed.endsWith('mirror')) {
    typed = '';
    import('./mirror').then((m) => m.mirror());
  }
});

/* ---------- Drift screensaver: desktop only, after 90 s without input ---------- */
const IDLE_MS = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('idle') || 90) * 1000 : 90_000;
const desktop =
  matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(any-pointer: coarse)').matches;
let last = Date.now();
let saverOn = false;
let idleTimer = 0;

const mediaBusy = () =>
  [...document.querySelectorAll<HTMLMediaElement>('video, audio')].some((m) => {
    if (m.paused || m.ended) return false;
    if (!m.muted) return true;
    const r = m.getBoundingClientRect();
    return r.width * r.height > innerWidth * innerHeight * 0.25; // a muted film someone watches
  });

const canSave = () =>
  !document.hidden &&
  !reducedMotion() &&
  !dialogOpen() &&
  !document.fullscreenElement &&
  document.activeElement?.tagName !== 'IFRAME' &&
  !mediaBusy();

function startSaver(force = false) {
  if (saverOn || (!force && !canSave())) return;
  saverOn = true;
  import('./screensaver').then((m) =>
    m.startScreensaver(() => {
      saverOn = false;
      last = Date.now();
      armIdle();
    })
  );
}

function armIdle() {
  clearTimeout(idleTimer);
  idleTimer = window.setTimeout(
    () => {
      const left = IDLE_MS - (Date.now() - last);
      if (left > 50) return armIdle();
      if (canSave()) startSaver();
      else {
        last = Date.now();
        armIdle();
      }
    },
    Math.max(IDLE_MS - (Date.now() - last), 1000)
  );
}

if (desktop) {
  const poke = () => {
    last = Date.now();
  };
  for (const t of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'])
    window.addEventListener(t, poke, { passive: true, capture: true });
  armIdle();
}

/* ---------- Unknown sprays the footer stencil: hold ~0.8 s ---------- */
const mark = document.querySelector<HTMLElement>('.sz-footer__mark');
if (mark) {
  let hold = 0;
  let x0 = 0;
  let y0 = 0;
  const cancel = () => clearTimeout(hold);
  mark.style.setProperty('-webkit-touch-callout', 'none');
  mark.style.userSelect = 'none';
  mark.addEventListener('contextmenu', (e) => e.preventDefault());
  mark.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    x0 = e.clientX;
    y0 = e.clientY;
    cancel();
    const egg = import('./spray');
    hold = window.setTimeout(() => egg.then((m) => m.spray(mark)), 800);
  });
  mark.addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - x0, e.clientY - y0) > 12) cancel();
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) mark.addEventListener(t, cancel);
}

/* ---------- Away tab: a figure speaks in the title ---------- */
let realTitle = '';
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    import('./titles').then((m) => {
      if (!document.hidden || realTitle) return;
      realTitle = document.title;
      document.title = m.awayLine(lang);
    });
  } else if (realTitle) {
    document.title = realTitle;
    realTitle = '';
  }
});

/* ---------- Console greeting, once the page is idle ---------- */
const whenIdle = window.requestIdleCallback || ((f: () => void) => setTimeout(f, 1500));
whenIdle(() => import('./greeting').then((m) => m.greet(lang)));

/* ---------- Dev hooks to test the eggs without waiting ---------- */
if (import.meta.env.DEV) {
  Object.assign(window, {
    szEggs: {
      terminal: () => openTerminal(),
      screensaver: (corner = false) => {
        saverOn = false;
        if (corner) import('./screensaver').then((m) => m.aimForCorner());
        startSaver(true);
      },
      spray: () => mark && import('./spray').then((m) => m.spray(mark)),
      away: () => import('./titles').then((m) => m.awayLine(lang)),
      mirror: () => import('./mirror').then((m) => m.mirror()),
    },
  });
}

/* The terminal can start eggs that otherwise need a mouse or idle time. */
window.addEventListener('sz-egg', (e) => {
  const what = (e as CustomEvent<string>).detail;
  if (what === 'drift') startSaver(true);
  else if (what === 'spray' && mark) import('./spray').then((m) => m.spray(mark));
  else if (what === 'mirror') import('./mirror').then((m) => m.mirror());
});
