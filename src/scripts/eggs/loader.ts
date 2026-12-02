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
 *  "1337" / "leet"         Gl1tch turns the page into leetspeak           ./leet
 *  ↑ ↑ ↓ ↓ ← → ← → B A     "Ein Bruch": the screen cracks into six shards ./crack
 *  00:00 to 04:59          a quiet line from Drift in the footer          (here)
 *
 * No storage, no cookies, nothing third-party. Every effect respects reduced motion.
 */
import { pageLang, inField, dialogOpen, reducedMotion, found } from './shared';

const lang = pageLang();

/* ---------- Terminal: ` / ^ (dead key on German layouts) and "sudo" ---------- */
const openTerminal = (prefill = '', viaKey = false) => {
  found('terminal');
  return import('./terminal').then((m) => m.openTerminal({ prefill, viaKey }));
};
const runMirror = () => {
  found('mirror');
  import('./mirror').then((m) => m.mirror());
};
const runLeet = () => {
  found('leet');
  import('./leet').then((m) => m.leetspeak());
};
const runCrack = () => {
  found('crack');
  import('./crack').then((m) => m.crack());
};

/* The old cheat sequence. Arrow keys keep scrolling, nothing is prevented. */
const CHEAT = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];
let cheatAt = 0;

let typed = '';
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || inField(e.target) || dialogOpen()) return;
  const k = e.key;
  const want = CHEAT[cheatAt];
  if (k === want || k.toLowerCase() === want) cheatAt++;
  else cheatAt = k === 'ArrowUp' ? (cheatAt === 2 ? 2 : 1) : 0; // a third ↑ still ends in ↑ ↑
  if (cheatAt === CHEAT.length) {
    cheatAt = 0;
    typed = '';
    // The Videothek answers the sequence itself (Gl1tch's terminal light).
    if (!document.querySelector('[data-vt-live]')) runCrack();
    return;
  }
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
    runMirror();
  } else if (typed.endsWith('1337') || typed.endsWith('leet')) {
    typed = '';
    runLeet();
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
  found('drift');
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
    hold = window.setTimeout(() => {
      found('spray');
      egg.then((m) => m.spray(mark));
    }, 800);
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
      found('away');
    });
  } else if (realTitle) {
    document.title = realTitle;
    realTitle = '';
  }
});

/* ---------- Console greeting, once the page is idle ---------- */
const whenIdle = window.requestIdleCallback || ((f: () => void) => setTimeout(f, 1500));
whenIdle(() => import('./greeting').then((m) => m.greet(lang)));

/* ---------- Night line: between midnight and five, Drift is awake too ---------- */
const legal = document.querySelector('.sz-footer__legal');
/** `demo`: shown on request (cheat sheet) outside the night hours, gone again after a while. */
function nightLine(demo = false): void {
  if (!legal) return;
  const old = legal.querySelector<HTMLElement>('.sz-footer__night');
  if (old)
    return demo ? old.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }) : undefined;
  const line = document.createElement('span');
  line.className = 'sz-footer__night';
  line.textContent = lang === 'de' ? 'Noch wach? Drift auch.' : 'Still awake? So is Drift.';
  // Drift's green comes from the figure data, never typed here.
  line.style.cssText = 'margin-inline-start:auto;align-self:center;font-style:italic';
  legal.append(line);
  import('./data')
    .then((m) => m.loadFigures())
    .then((figs) => {
      const drift = figs.find((f) => f.id === 'drift');
      if (drift) line.style.color = drift.accent;
    });
  found('night');
  if (demo) {
    line.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    setTimeout(() => line.remove(), 12_000);
  }
}
if (new Date().getHours() < 5) nightLine();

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
      mirror: runMirror,
      leet: runLeet,
      crack: runCrack,
    },
  });
}

/* The terminal can start eggs that otherwise need a mouse or idle time. */
window.addEventListener('sz-egg', (e) => {
  const what = (e as CustomEvent<string>).detail;
  if (what === 'drift') startSaver(true);
  else if (what === 'spray' && mark) {
    found('spray');
    import('./spray').then((m) => m.spray(mark));
  } else if (what === 'mirror') runMirror();
  else if (what === 'leet') runLeet();
  else if (what === 'crack') runCrack();
  else if (what === 'terminal') openTerminal();
  else if (what === 'night') nightLine(true);
});

/* Eggs that live in their own page scripts (neon sign, heartbeat, QUESTLOG …) report here. */
window.addEventListener('sz-found', (e) => found(String((e as CustomEvent<string>).detail)));
