/**
 * SZ OS terminal – Gl1tch's medium as a small modal dialog. Opened by the loader
 * (` / ^ or typing "sudo"). German output on /de, English on /en.
 * Everything it prints comes from the site's own data (figures.json, the header nav);
 * the snark is Gl1tch's, not a fact.
 * A11y: native modal <dialog> with a label, output as role="log", Esc closes, Tab stays
 * inside (Tab in the prompt completes), focus returns to where it was.
 */
import { loadFigures, findFigure, type EggFigure } from './data';
import { SECTION_SEGMENT, type Section } from '~/utils/routes';
import { pageLang, reducedMotion, injectStyle } from './shared';

let FIGURES: EggFigure[] = [];
const L = pageLang();
const de = L === 'de';
const CYAN = '#3FD8F0';
const GREEN = '#36F57A'; // Gl1tch's terminal green, only inside his medium (figures.json media)

const T = de
  ? {
      title: 'SZ OS · Terminal von Gl1tch',
      close: 'Terminal schließen',
      input: 'Befehl eingeben',
      hello: "SZ OS · Gl1tch am Apparat. 'help' zeigt, was geht. Esc schließt.",
      help: [
        ['help', 'diese Liste'],
        ['whoami', 'wer hier läuft'],
        ['ls', 'Bereiche der Seite'],
        ['cd <bereich>', 'hingehen, z. B. cd musik'],
        ['cat <figur>', 'eine Zeile von einem Fragment'],
        ['play questlog', 'das kleine Spiel mit Lume'],
        ['stempel', 'bei Shift einstempeln'],
        ['spray', 'Unknown an die Wand lassen'],
        ['drift', 'Drift treiben lassen'],
        ['clear', 'Bildschirm leeren'],
        ['exit', 'raus hier'],
      ],
      whoami: 'Ein Benutzer. Sechs Prozesse:',
      catWho: 'cat: wen denn? ',
      catNone: (x: string) => `cat: ${x}: kein Fragment mit diesem Namen.`,
      cdNone: (x: string) => `cd: ${x}: kein solcher Ordner. 'ls' hilft.`,
      going: 'unterwegs nach',
      playNone: "play: nur 'questlog' ist installiert.",
      playMissing: 'QUESTLOG ist auf dieser Seite nicht geladen.',
      stamp: (t: string) => [
        `Shift: Eingestempelt um ${t}. Schicht läuft.`,
        `Shift: ${t} gestempelt. Feierabend steht nicht im Plan.`,
        `Shift: Karte rein, ${t}, Karte raus. Pause? Später. Vielleicht.`,
      ],
      noMotion: 'Drift bleibt heute still: reduzierte Bewegung ist an.',
      noSpray: 'Hier hängt keine Schablone.',
      sudo: 'ist nicht in der sudoers-Datei. Dieser Vorfall wird gemeldet. (An niemanden.)',
      rm: (f: string) => `rm: entferne 'seez/${f}' …`,
      panic: 'KERNEL PANIC: keine Fragmente mehr gefunden',
      restore: 'Wiederherstellung … 6/6 Fragmente zurück. Seez lässt sich nicht löschen.',
      snark: [
        (c: string) => `${c}: Befehl nicht gefunden. Ich hab nachgesehen. Zweimal.`,
        (c: string) => `${c}? Klingt gut. Gibt's nur leider nicht. 'help'.`,
        () => 'Fehler sind meine Handschrift. Das hier ist bloß ein Tippfehler.',
        (c: string) => `Ich rate nicht, was ${c} heißen soll. Ich bin kein Sprachmodell.`,
        (c: string) => `${c}: unbekannt. Soll ich so tun, als hätte ich's verstanden? Nein.`,
      ],
    }
  : {
      title: 'SZ OS · Gl1tch’s terminal',
      close: 'Close terminal',
      input: 'Type a command',
      hello: "SZ OS · Gl1tch speaking. 'help' shows what works. Esc closes.",
      help: [
        ['help', 'this list'],
        ['whoami', 'who is running here'],
        ['ls', 'sections of the site'],
        ['cd <section>', 'go there, e.g. cd music'],
        ['cat <figure>', 'one line from a fragment'],
        ['play questlog', 'the small game with Lume'],
        ['punch', 'clock in with Shift'],
        ['spray', 'let Unknown hit the wall'],
        ['drift', 'let Drift drift'],
        ['clear', 'clear the screen'],
        ['exit', 'get out'],
      ],
      whoami: 'One user. Six processes:',
      catWho: 'cat: who? ',
      catNone: (x: string) => `cat: ${x}: no fragment by that name.`,
      cdNone: (x: string) => `cd: ${x}: no such directory. 'ls' helps.`,
      going: 'on the way to',
      playNone: "play: only 'questlog' is installed.",
      playMissing: 'QUESTLOG is not loaded on this page.',
      stamp: (t: string) => [
        `Shift: Clocked in at ${t}. Shift running.`,
        `Shift: Punched ${t}. Clocking out is not in the plan.`,
        `Shift: Card in, ${t}, card out. Break? Later. Maybe.`,
      ],
      noMotion: 'Drift stays still today: reduced motion is on.',
      noSpray: 'No stencil on this wall.',
      sudo: 'is not in the sudoers file. This incident will be reported. (To nobody.)',
      rm: (f: string) => `rm: removing 'seez/${f}' …`,
      panic: 'KERNEL PANIC: no fragments left',
      restore: 'Restoring … 6/6 fragments back. Seez can’t be deleted.',
      snark: [
        (c: string) => `${c}: command not found. I checked. Twice.`,
        (c: string) => `${c}? Sounds great. Doesn't exist, though. 'help'.`,
        () => 'Errors are my handwriting. This one is just a typo.',
        (c: string) => `I don't guess what ${c} means. I'm not a language model.`,
        (c: string) => `${c}: unknown. Should I pretend I understood? No.`,
      ],
    };

const COMMANDS = [
  'help',
  'whoami',
  'ls',
  'cd',
  'cat',
  'play',
  'stempel',
  'punch',
  'spray',
  'drift',
  'clear',
  'exit',
  'echo',
  'sudo',
];

/* ---------- sections: what the header nav offers on this page ---------- */
type Dir = { name: string; href: string };
function dirs(): Dir[] {
  const found = new Map<string, string>();
  for (const a of document.querySelectorAll<HTMLAnchorElement>('.sz-header__nav a[href]')) {
    const href = a.getAttribute('href') || '';
    const name = href.split('/').filter(Boolean).pop();
    if (name) found.set(name, href);
  }
  if (!found.size)
    for (const s of ['music', 'fragments', 'workshop'] as Section[])
      found.set(SECTION_SEGMENT[s][L], `/${L}/${SECTION_SEGMENT[s][L]}`);
  return [...found].map(([name, href]) => ({ name, href }));
}

/** Accepts the German and English words for a section, with or without slashes. */
function resolveDir(arg: string): string | null {
  const clean = arg.toLowerCase().replace(/^\.?\/+|\/+$/g, '');
  if (['', '~', '/', '..', 'home'].includes(clean)) return `/${L}`;
  const [head, sub] = clean.split('/');
  const available = dirs();
  const sec = (Object.keys(SECTION_SEGMENT) as Section[]).find(
    (s) => SECTION_SEGMENT[s].de === head || SECTION_SEGMENT[s].en === head
  );
  const local = sec ? SECTION_SEGMENT[sec][L] : head;
  const dir = available.find((d) => d.name === local);
  const key = sub ?? (dir ? undefined : head);
  const fig = key ? findFigure(FIGURES, key) : undefined;
  const fragments = available.find((d) => d.name === SECTION_SEGMENT.fragments[L]);
  if (fig && fragments && (!sub || sec === 'fragments')) return `${fragments.href}/${fig.id}`;
  if (dir && !sub) return dir.href;
  return null;
}

/* ---------- DOM ---------- */
let dlg: HTMLDialogElement;
let log: HTMLElement;
let input: HTMLInputElement;
let closeBtn: HTMLButtonElement;
let returnTo: Element | null = null;
let stripTick = false;
let busy = false;
const history: string[] = [];
let hIdx = 0;

const CSS = `
.szt{width:min(720px,calc(100vw - 32px));max-width:none;height:min(72vh,560px);margin:auto;padding:0;border:1px solid ${CYAN};border-radius:4px;background:#020C10;color:#d6f3f8;font:15px/1.5 var(--font-mono,ui-monospace,Menlo,Consolas,monospace);box-shadow:0 0 0 1px rgba(63,216,240,.15),0 0 48px rgba(63,216,240,.22)}
.szt[open]{display:flex;flex-direction:column}
.szt::backdrop{background:rgba(2,12,16,.74)}
.szt__bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 0 0 12px;border-bottom:1px solid rgba(63,216,240,.35);color:${CYAN};font-size:12px;letter-spacing:.08em;text-transform:uppercase}
.szt__bar p{margin:0}
.szt__close{min-width:44px;min-height:44px;border:0;background:none;color:${CYAN};font:inherit;font-size:16px;cursor:pointer}
.szt__close:focus-visible{outline:2px solid ${CYAN};outline-offset:-6px}
.szt__screen{flex:1;overflow:auto;padding:12px 14px;cursor:text;overscroll-behavior:contain}
.szt__log p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.szt__log .c{color:${CYAN}}.szt__log .g{color:${GREEN}}.szt__log .d{opacity:.62}.szt__log .w{color:#ff8fa3}
.szt__line{display:flex;gap:1ch;align-items:baseline;margin-top:2px;border-bottom:1px solid transparent}
.szt__line:focus-within{border-bottom-color:rgba(63,216,240,.5)}
.szt__prompt{color:${GREEN};white-space:nowrap}
.szt .szt__in{flex:1;min-width:0;height:auto;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;color:inherit;font:inherit;caret-color:${CYAN};outline:none}
@media (max-width:640px){.szt{font-size:14px}.szt .szt__in{font-size:16px}}
@media (prefers-reduced-motion:no-preference){
.szt[open]{animation:szt-in .28s steps(4) both}
.szt-panic .szt{animation:szt-shake .09s linear 14,szt-split 1.3s steps(6) both}
.szt-panic body{animation:szt-shake .09s linear 14}
}
.szt-panic .szt{border-color:#ff8fa3}
@keyframes szt-in{0%{clip-path:inset(48% 0 48% 0);filter:hue-rotate(90deg)}60%{clip-path:inset(0 0 0 0);filter:none;transform:translateX(3px)}100%{transform:none}}
@keyframes szt-shake{0%,100%{transform:translate(0,0)}25%{transform:translate(-6px,3px)}50%{transform:translate(5px,-4px)}75%{transform:translate(-3px,-2px)}}
@keyframes szt-split{0%,100%{text-shadow:none}20%{text-shadow:-3px 0 #ff2bd6,3px 0 ${CYAN}}40%{text-shadow:4px 0 #ff2bd6,-4px 0 ${CYAN};clip-path:inset(10% 0 30% 0)}60%{clip-path:inset(40% 0 5% 0)}80%{text-shadow:-2px 0 #ff2bd6,2px 0 ${CYAN};clip-path:none}}
`;

function prompt(): string {
  const path = location.pathname.replace(/^\/(de|en)/, '').replace(/\/+$/, '');
  return `gl1tch@seez:~${path}$`;
}

function print(text: string, cls = ''): void {
  const p = document.createElement('p');
  if (cls) p.className = cls;
  p.textContent = text;
  log.append(p);
  log.parentElement?.scrollTo({ top: 1e6 });
}

function build(): void {
  if (dlg) return;
  injectStyle('sz-egg-terminal', CSS);
  dlg = document.createElement('dialog');
  dlg.className = 'szt';
  dlg.setAttribute('aria-labelledby', 'szt-title');
  dlg.innerHTML = `
    <div class="szt__bar"><p id="szt-title"></p><button type="button" class="szt__close">✕</button></div>
    <div class="szt__screen">
      <div class="szt__log" role="log" aria-live="polite"></div>
      <form class="szt__line"><span class="szt__prompt" aria-hidden="true"></span><input class="szt__in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" /></form>
    </div>`;
  dlg.querySelector('#szt-title')!.textContent = T.title;
  closeBtn = dlg.querySelector('.szt__close')!;
  closeBtn.setAttribute('aria-label', T.close);
  log = dlg.querySelector('.szt__log')!;
  input = dlg.querySelector('.szt__in')!;
  input.setAttribute('aria-label', T.input);
  const form = dlg.querySelector('form')!;
  document.body.append(dlg);

  closeBtn.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg)
      dlg.close(); // backdrop
    else if (!(e.target as Element).closest('button') && !getSelection()?.toString()) input.focus();
  });
  dlg.addEventListener('close', () => {
    document.documentElement.classList.remove('szt-panic');
    if (returnTo instanceof HTMLElement && returnTo.isConnected) returnTo.focus({ preventScroll: true });
  });
  // Focus trap: the prompt and the close button are the only stops.
  dlg.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    if (e.target === input && !e.shiftKey) complete();
    else (e.target === input ? closeBtn : input).focus();
  });
  input.addEventListener('input', () => {
    // The dead key that opened the terminal may land in the field as ^ ` ´
    if (stripTick) input.value = input.value.replace(/^[\^`´]+/, '');
    stripTick = false;
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (!history.length) return;
      e.preventDefault();
      hIdx = Math.max(0, Math.min(history.length, hIdx + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = history[hIdx] ?? '';
      requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (busy) return;
    const line = input.value.trim();
    input.value = '';
    print(`${prompt()} ${line}`, 'd');
    if (line) {
      if (history[history.length - 1] !== line) history.push(line);
      run(line);
    }
    hIdx = history.length;
  });
  print(T.hello, 'c');
}

export async function openTerminal(opts: { prefill?: string; viaKey?: boolean } = {}): Promise<void> {
  if (!FIGURES.length) FIGURES = await loadFigures();
  build();
  if (dlg.open) return;
  returnTo = document.activeElement;
  dlg.querySelector('.szt__prompt')!.textContent = prompt();
  dlg.showModal();
  input.value = opts.prefill ?? '';
  stripTick = !!opts.viaKey;
  input.focus();
}

/* ---------- Tab completion ---------- */
function complete(): void {
  const v = input.value;
  const parts = v.trimStart().split(/\s+/);
  let pool: string[];
  let stem: string;
  if (parts.length <= 1) {
    pool = COMMANDS.filter((c) => c !== 'sudo');
    stem = parts[0] ?? '';
  } else {
    const [cmd] = parts;
    stem = parts[parts.length - 1];
    pool =
      cmd === 'cd'
        ? dirs().map((d) => d.name)
        : cmd === 'cat'
          ? FIGURES.map((f) => f.id)
          : cmd === 'play'
            ? ['questlog']
            : [];
  }
  const hits = pool.filter((p) => p.startsWith(stem.toLowerCase()));
  if (hits.length === 1) {
    input.value = v.slice(0, v.length - stem.length) + hits[0] + (parts.length <= 1 ? ' ' : '');
  } else if (hits.length > 1) {
    print(`${prompt()} ${v}`, 'd');
    print(hits.join('   '));
  }
}

/* ---------- Commands ---------- */
const close = () => dlg.close();
const pick = <X>(a: X[]): X => a[Math.floor(Math.random() * a.length)];
const egg = (what: string) => {
  close();
  window.dispatchEvent(new CustomEvent('sz-egg', { detail: what }));
};

function run(line: string): void {
  const [raw, ...args] = line.split(/\s+/);
  const cmd = raw.toLowerCase();
  const arg = args.join(' ');
  switch (cmd) {
    case 'help':
    case 'hilfe':
    case '?': {
      const w = Math.max(...T.help.map(([c]) => c.length));
      for (const [c, d] of T.help) print(`${c.padEnd(w + 2)}${d}`);
      return;
    }
    case 'whoami':
      print(T.whoami, 'c');
      for (const f of FIGURES) print(`${f.sz}  ${f.name.padEnd(9)} ${f.alias[L]}`);
      return;
    case 'ls':
    case 'dir':
      print(
        dirs()
          .map((d) => d.name + '/')
          .join('   '),
        'c'
      );
      return;
    case 'cd': {
      const href = resolveDir(arg);
      if (!href) return print(T.cdNone(arg), 'w');
      print(`${T.going} ${href}`, 'g');
      busy = true;
      setTimeout(() => location.assign(href), 350);
      return;
    }
    case 'cat': {
      if (!arg) return print(T.catWho + FIGURES.map((f) => f.id).join(', '), 'w');
      const f = findFigure(FIGURES, arg.replace(/\.(txt|md)$/i, ''));
      if (!f) return print(T.catNone(arg), 'w');
      print(`${f.sz} ${f.name} · ${f.alias[L]} · ${f.medium[L]}`, 'c');
      print(de ? `„${f.quote.de}“` : `“${f.quote.en}”`);
      return;
    }
    case 'play': {
      if (arg && arg.toLowerCase() !== 'questlog') return print(T.playNone, 'w');
      const btn = document.querySelector<HTMLElement>('[data-sz-questlog]');
      if (!btn || !document.querySelector('[data-sz-qgame]')) return print(T.playMissing, 'w');
      close();
      btn.click();
      return;
    }
    case 'stempel':
    case 'stempeln':
    case 'punch': {
      const t = new Date().toLocaleTimeString(de ? 'de-DE' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
      print(pick(T.stamp(t)), 'c');
      return;
    }
    case 'spray':
    case 'sprühen':
      if (!document.querySelector('.sz-footer__mark')) return print(T.noSpray, 'w');
      document
        .querySelector('.sz-footer__mark')
        ?.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
      return egg('spray');
    case 'drift':
      if (reducedMotion()) return print(T.noMotion, 'w');
      return egg('drift');
    case 'spiegel':
    case 'mirror':
      return egg('mirror');
    case 'echo':
      return print(arg);
    case 'clear':
    case 'cls':
      log.textContent = '';
      return;
    case 'exit':
    case 'quit':
    case 'logout':
      return close();
    case 'sudo':
      if (/^rm\s+-(rf|fr)\s+(\/|~|\*|\/?seez\/?)\s*$/i.test(arg)) return panic();
      return print(`${de ? 'gast' : 'guest'} ${T.sudo}`, 'w');
    case 'rm':
      return print(
        de ? 'rm: Zugriff verweigert. Versuch es mit mehr Autorität.' : 'rm: permission denied. Try more authority.',
        'w'
      );
    default:
      print(pick(T.snark)(raw), 'w');
  }
}

/** sudo rm -rf seez: fake glitch panic, shake, "Nice try.", everything comes back. */
function panic(): void {
  busy = true;
  const root = document.documentElement;
  const ids = FIGURES.map((f) => f.id);
  ids.forEach((id, i) => setTimeout(() => print(T.rm(id), 'w'), 90 * i));
  setTimeout(() => {
    print(T.panic, 'w');
    if (dlg.open) root.classList.add('szt-panic');
  }, 600);
  setTimeout(() => {
    root.classList.remove('szt-panic');
    print('Nice try.', 'g');
  }, 2000);
  setTimeout(() => {
    print(T.restore, 'c');
    busy = false;
  }, 2700);
}
