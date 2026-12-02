/**
 * Gl1tch translates: type "1337" or "leet" and the visible text of the page turns into
 * leetspeak for a few seconds (a→4, e→3, i→1, o→0, s→5, t→7), then every text node gets
 * its original back. Only text nodes change; markup, links and form fields stay untouched.
 * A node is only restored if it still holds what Gl1tch wrote, so live counters (player
 * time) are never overwritten. Screen readers get one polite line instead of the noise.
 */
import { injectStyle, pageLang, reducedMotion } from './shared';

const MAP: Record<string, string> = {
  a: '4',
  A: '4',
  e: '3',
  E: '3',
  i: '1',
  I: '1',
  o: '0',
  O: '0',
  s: '5',
  S: '5',
  t: '7',
  T: '7',
};
const leet = (s: string) => s.replace(/[aeiostAEIOST]/g, (c) => MAP[c]);

const SKIP = 'script,style,noscript,textarea,input,select,svg,dialog,[contenteditable],.sr-only,.sz-leet-note';
const HOLD_MS = 3600;
const WAVE_MS = 700;

const CSS = `
.sz-leet-note{position:fixed;left:max(16px,env(safe-area-inset-left,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:90;max-width:calc(100vw - 32px);margin:0;padding:8px 12px;border:1px solid #3FD8F0;border-radius:2px;background:#020C10;color:#3FD8F0;font:13px/1.4 var(--font-mono,ui-monospace,Menlo,Consolas,monospace);letter-spacing:.04em;box-shadow:0 0 24px rgba(63,216,240,.25);pointer-events:none}
@media (prefers-reduced-motion:no-preference){.sz-leet-note{animation:sz-leet-in .24s steps(3) both}}
@keyframes sz-leet-in{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
`;

let running = false;

export function leetspeak(): void {
  if (running) return;
  running = true;
  injectStyle('sz-egg-leet', CSS);
  const de = pageLang() === 'de';

  const nodes: { n: Text; was: string; now: string }[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      /[aeiost]/i.test(n.nodeValue || '') && !n.parentElement?.closest(SKIP)
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT,
  });
  while (walker.nextNode() && nodes.length < 6000) {
    const n = walker.currentNode as Text;
    const was = n.nodeValue || '';
    nodes.push({ n, was, now: leet(was) });
  }

  const note = document.createElement('p');
  note.className = 'sz-leet-note';
  note.setAttribute('role', 'status');
  const seen = document.createElement('span');
  seen.setAttribute('aria-hidden', 'true');
  seen.textContent = de
    ? 'Gl1tch: 4ll35 üb3r53tz7. Gl31ch w13d3r n0rm4l.'
    : 'Gl1tch: 7r4n5l473d 3v3ry7h1ng. B4ck 1n 4 m0m3n7.';
  const heard = document.createElement('span');
  heard.className = 'sr-only';
  heard.textContent = de
    ? 'Gl1tch hat die Seite kurz in Leetspeak übersetzt.'
    : 'Gl1tch briefly turned the page into leetspeak.';
  note.append(seen, heard);
  document.body.append(note);

  /** Runs `apply` over all nodes, top of the document first, spread over WAVE_MS. */
  const wave = (apply: (x: (typeof nodes)[number]) => void, done: () => void) => {
    if (reducedMotion()) {
      nodes.forEach(apply);
      return done();
    }
    const t0 = performance.now();
    let i = 0;
    const step = (now: number) => {
      const upTo = Math.ceil(Math.min(1, (now - t0) / WAVE_MS) * nodes.length);
      for (; i < upTo; i++) apply(nodes[i]);
      if (i < nodes.length) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  };

  const restore = () =>
    wave(
      (x) => {
        if (x.n.nodeValue === x.now) x.n.nodeValue = x.was;
      },
      () => {
        note.remove();
        running = false;
      }
    );

  wave(
    (x) => {
      if (x.n.nodeValue === x.was) x.n.nodeValue = x.now;
    },
    () => setTimeout(restore, HOLD_MS)
  );
  // Leaving the page mid-effect (bfcache) must not keep the translation.
  window.addEventListener(
    'pagehide',
    () =>
      nodes.forEach((x) => {
        if (x.n.nodeValue === x.now) x.n.nodeValue = x.was;
      }),
    { once: true }
  );
}
