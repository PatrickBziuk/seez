/**
 * SZ OS terminal – Gl1tch's medium as a small modal dialog. Opened by the loader
 * (` / ^ or typing "sudo"). German output on /de, English on /en.
 * Everything it prints comes from the site's own data (figures.json, the header nav);
 * the snark is Gl1tch's, not a fact.
 * A11y: native modal <dialog> with a label, output as role="log", Esc closes, Tab stays
 * inside (Tab in the prompt completes), focus returns to where it was.
 */
import { loadEggData, findFigure, type EggFigure, type EggEp } from './data';
import { SECTION_SEGMENT, type Section } from '~/utils/routes';
import { pageLang, reducedMotion, injectStyle, foundList } from './shared';

let FIGURES: EggFigure[] = [];
let EPD: EggEp | null = null;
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
        ['neofetch', 'was hier läuft'],
        ['git log', 'die EP als Verlauf'],
        ['eggs', 'was du schon gefunden hast'],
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
        ['neofetch', 'what runs here'],
        ['git log', 'the EP as a history'],
        ['eggs', 'what you have found so far'],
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

/* More commands: only a few are in 'help', the rest is for people who try what they know. */
const X = de
  ? {
      more: 'Dazu ein paar Befehle, die hier nicht stehen. Probier, was du von zu Hause kennst.',
      guest: 'gast',
      days: (n: number, d: string) => `${n} Tage seit ${d}`,
      uptime: (n: number, d: string) => `up ${n} Tage (seit ${d}), 1 Benutzer, 6 Stimmen`,
      noEp: 'Keine Daten zur EP geladen.',
      tracks: 'Tracks',
      fragments: 'Fragmente',
      gitTag: (d: string, n: number, len: string) => `(tag: v1, ${d}) ${n} Commits, ${len}`,
      gitStatus: 'Auf Branch main. Veröffentlicht: eine EP. Alles andere ist in Arbeit.',
      gitPush: 'push abgelehnt: Hier geht nichts raus ohne ausdrückliches Ja.',
      gitBlame: 'Gl1tch. Immer Gl1tch.',
      gitPull: 'Bereits aktuell.',
      gitCommit: 'Nichts zu committen. Die Fehler bleiben drin, das ist Absicht.',
      gitElse: 'git: nur log, status, blame, pull, push und commit. Für mehr fehlt mir die Geduld.',
      psHead: 'PID     PROZESS    MEDIUM            STATUS',
      running: 'läuft',
      manHead: 'SEEZ(6)            SZ OS Handbuch            SEEZ(6)',
      manName: 'NAME',
      manNameText: 'seez: das offene Archiv einer Seele in sechs Splittern',
      manSyn: 'ÜBERSICHT',
      manDesc: 'BESCHREIBUNG',
      manBugs: 'FEHLER',
      manBugsText: 'siehe: cat gl1tch',
      manSee: 'SIEHE AUCH',
      manNone: (x: string) => `Kein Handbucheintrag für ${x} vorhanden.`,
      manWhat: 'Welche Handbuchseite soll es sein? Zum Beispiel: man seez',
      ping: 'ping: seez.eu antwortet. Du bist ja schon hier.',
      vimIn: (e: string) => `${e} geöffnet. Raus kommst du mit :q`,
      vimOut: 'Du bist draußen. Das schaffen nicht alle.',
      vimNo: 'Hier ist kein Editor offen. Aber gut, dass du weißt, wie man rauskommt.',
      makeNone: 'make: *** Keine Ziele angegeben und keine „make“-Steuerdatei gefunden. Schluss.',
      makeRule: (x: string) => `make: *** Keine Regel, um „${x}“ zu erstellen. Schluss.`,
      teapot: 'HTTP 418: Ich bin eine Teekanne.',
      noRain: 'Kein Regen heute: reduzierte Bewegung ist an.',
      xyzzy: 'Nichts passiert.',
      cheat: 'Na gut. Aber sag es nicht weiter.',
      answer: '42. Die Frage dazu fehlt noch.',
      hello: 'Hallo. Ich bin Gl1tch. Kein Chatbot, nur ein Fehler mit Meinung.',
      eggsHead: (n: number) => `Gefunden, seit diese Seite geladen ist: ${n}`,
      eggsNone: 'Noch nichts gefunden, außer mir.',
      eggsHint: 'Es gibt mehr als ein Dutzend, nicht alle auf jeder Seite.',
      eggsStore: 'Gespeichert wird nichts. Neu laden, und alles ist wieder versteckt.',
      eggNames: {
        terminal: 'Terminal',
        drift: 'Drifts Schoner',
        spray: 'Unknown sprüht',
        away: 'Stimme im Tab',
        mirror: 'Splinters Spiegel',
        leet: 'Gl1tch übersetzt',
        crack: 'Ein Bruch',
        night: 'Nachtzeile',
        neon: 'Röhren der Videothek',
        intro: 'Sender-Intro',
        herz: 'Herzschlag',
        questlog: 'QUESTLOG',
        seez: '6/6 Splitter',
        titel: 'Titel neu generiert',
        echo: '404-Echo',
      } as Record<string, string>,
    }
  : {
      more: 'Plus a few commands that are not listed. Try what you know from home.',
      guest: 'guest',
      days: (n: number, d: string) => `${n} days since ${d}`,
      uptime: (n: number, d: string) => `up ${n} days (since ${d}), 1 user, 6 voices`,
      noEp: 'No EP data loaded.',
      tracks: 'tracks',
      fragments: 'Fragments',
      gitTag: (d: string, n: number, len: string) => `(tag: v1, ${d}) ${n} commits, ${len}`,
      gitStatus: 'On branch main. Released: one EP. Everything else is in progress.',
      gitPush: 'push rejected: nothing leaves here without an explicit yes.',
      gitBlame: 'Gl1tch. Always Gl1tch.',
      gitPull: 'Already up to date.',
      gitCommit: 'Nothing to commit. The errors stay in, on purpose.',
      gitElse: 'git: only log, status, blame, pull, push and commit. I lack the patience for more.',
      psHead: 'PID     PROCESS    MEDIUM            STATUS',
      running: 'running',
      manHead: 'SEEZ(6)             SZ OS Manual             SEEZ(6)',
      manName: 'NAME',
      manNameText: 'seez: the open archive of a soul in six splinters',
      manSyn: 'SYNOPSIS',
      manDesc: 'DESCRIPTION',
      manBugs: 'BUGS',
      manBugsText: 'see: cat gl1tch',
      manSee: 'SEE ALSO',
      manNone: (x: string) => `No manual entry for ${x}`,
      manWhat: 'What manual page do you want? For example: man seez',
      ping: 'ping: seez.eu answers. You are already here.',
      vimIn: (e: string) => `${e} opened. You get out with :q`,
      vimOut: 'You are out. Not everyone makes it.',
      vimNo: 'No editor open here. Good that you know the way out, though.',
      makeNone: 'make: *** No targets specified and no makefile found.  Stop.',
      makeRule: (x: string) => `make: *** No rule to make target '${x}'.  Stop.`,
      teapot: "HTTP 418: I'm a teapot.",
      noRain: 'No rain today: reduced motion is on.',
      xyzzy: 'Nothing happens.',
      cheat: 'Fine. But keep it to yourself.',
      answer: '42. The question is still missing.',
      hello: 'Hello. I am Gl1tch. Not a chatbot, just an error with opinions.',
      eggsHead: (n: number) => `Found since this page loaded: ${n}`,
      eggsNone: 'Nothing found yet, apart from me.',
      eggsHint: 'There are more than a dozen, not all of them on every page.',
      eggsStore: 'Nothing is stored. Reload, and everything is hidden again.',
      eggNames: {
        terminal: 'Terminal',
        drift: 'Drift’s screensaver',
        spray: 'Unknown sprays',
        away: 'Voice in the tab',
        mirror: 'Splinter’s mirror',
        leet: 'Gl1tch translates',
        crack: 'One fracture',
        night: 'Night line',
        neon: 'Tubes of the Videothek',
        intro: 'Station intro',
        herz: 'Heartbeat',
        questlog: 'QUESTLOG',
        seez: '6/6 splinters',
        titel: 'Title generated again',
        echo: '404 echo',
      } as Record<string, string>,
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
  'neofetch',
  'uptime',
  'git',
  'ps',
  'fortune',
  'man',
  'date',
  'pwd',
  'history',
  'eggs',
  'matrix',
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
/* the prompt line shows focus itself (underline above); a transparent outline still shows in forced colours */
.szt .szt__in:focus-visible{outline:2px solid transparent !important;box-shadow:none}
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
  if (!FIGURES.length) ({ figures: FIGURES, ep: EPD } = await loadEggData());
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
            : cmd === 'git'
              ? ['log', 'status', 'blame', 'pull', 'push', 'commit']
              : cmd === 'man'
                ? ['seez']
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
      print(X.more, 'd');
      return;
    }
    case 'whoami':
      print(T.whoami, 'c');
      for (const f of FIGURES) print(`${f.sz}  ${f.name.padEnd(9)} ${f.alias[L]}`);
      return;
    case 'ls':
    case 'dir':
      print([...(/^-\w*a/.test(arg) ? ['.eggs/'] : []), ...dirs().map((d) => d.name + '/')].join('   '), 'c');
      return;
    case 'cd': {
      if (/^\.?\/?\.eggs\/?$/.test(arg)) return eggs();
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
    case 'neofetch':
    case 'fetch':
    case 'uname':
      return neofetch();
    case 'uptime':
      return print(EPD ? X.uptime(epDays(), epDate()) : X.noEp, 'c');
    case 'git':
      return git(args[0]?.toLowerCase() ?? '');
    case 'ps':
    case 'top':
    case 'htop':
      print(X.psHead, 'c');
      for (const f of FIGURES)
        print(`${f.sz}  ${f.name.toLowerCase().padEnd(9)}  ${f.medium[L].padEnd(16)}  ${X.running}`);
      return;
    case 'fortune': {
      const f = pick(FIGURES);
      print(de ? `„${f.quote.de}“` : `“${f.quote.en}”`);
      print(`    ${f.name}, ${f.sz}`, 'd');
      return;
    }
    case 'man': {
      if (!arg) return print(X.manWhat, 'w');
      if (arg.toLowerCase() !== 'seez') return print(X.manNone(arg), 'w');
      print(X.manHead, 'c');
      print(X.manName, 'c');
      print(`    ${X.manNameText}`);
      print(X.manSyn, 'c');
      print(
        `    cd [${dirs()
          .map((d) => d.name)
          .join('|')}]`
      );
      if (EPD) {
        print(X.manDesc, 'c');
        print(`    ${EPD.claim[L]}`);
      }
      print(X.manBugs, 'c');
      print(`    ${X.manBugsText}`);
      print(X.manSee, 'c');
      print('    help(1), eggs(6), neofetch(1)');
      return;
    }
    case 'date':
      return print(new Date().toLocaleString(de ? 'de-DE' : 'en-GB', { dateStyle: 'full', timeStyle: 'medium' }));
    case 'pwd':
      return print('/seez' + location.pathname.replace(/\/+$/, ''));
    case 'history':
      history.forEach((h, i) => print(`${String(i + 1).padStart(4)}  ${h}`));
      return;
    case 'ping':
      return print(X.ping, 'c');
    case 'vim':
    case 'vi':
    case 'nvim':
    case 'nano':
    case 'emacs':
      inEditor = true;
      return print(X.vimIn(cmd), 'c');
    case ':q':
    case ':q!':
    case ':wq':
    case ':x':
      print(inEditor ? X.vimOut : X.vimNo, 'g');
      inEditor = false;
      return;
    case 'make': {
      if (!arg) return print(X.makeNone, 'w');
      if (/^(coffee|kaffee|tea|tee)$/i.test(arg)) return print(X.teapot, 'w');
      return print(X.makeRule(arg), 'w');
    }
    case 'coffee':
    case 'kaffee':
      return print(X.teapot, 'w');
    case 'matrix':
    case 'cmatrix':
      return reducedMotion() ? print(X.noRain, 'w') : rain();
    case 'eggs':
    case 'verstecke':
      return eggs();
    case '1337':
    case 'leet':
      return egg('leet');
    case 'bruch':
    case 'crack':
    case 'fracture':
      return egg('crack');
    case 'cheat':
    case 'cheats':
    case 'cheatsheet':
      print(X.cheat, 'g');
      busy = true;
      setTimeout(() => location.assign(`/${L}/cheat`), 700);
      return;
    case 'xyzzy':
      return print(X.xyzzy);
    case '42':
      return print(X.answer, 'c');
    case 'hallo':
    case 'hello':
    case 'hi':
    case 'moin':
      return print(X.hello, 'c');
    default:
      print(pick(T.snark)(raw), 'w');
  }
}

let inEditor = false;

/* ---------- EP facts, from /sz-eggs.json ---------- */
const epDays = () => (EPD ? Math.max(0, Math.floor((Date.now() - Date.parse(EPD.released)) / 864e5)) : 0);
const epDate = () =>
  EPD
    ? new Date(EPD.released).toLocaleDateString(de ? 'de-DE' : 'en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '';

/** A line built from coloured parts: [text, css colour or class]. */
function printParts(parts: [string, string?][]): void {
  const p = document.createElement('p');
  for (const [text, tone] of parts) {
    const s = document.createElement('span');
    if (tone?.startsWith('#')) s.style.color = tone;
    else if (tone) s.className = tone;
    s.textContent = text;
    p.append(s);
  }
  log.append(p);
  log.parentElement?.scrollTo({ top: 1e6 });
}

/** SEEZ in block letters, one figure colour per letter, next to what really runs here. */
function neofetch(): void {
  const art = [' ___  ___  ___  ____', '/ __|| __|| __||_  /', '\\__ \\| _| | _|  / / ', '|___/|___||___|/___|'];
  const cut = [0, 5, 10, 15, 20];
  const tone = [0, 1, 2, 4].map((i) => FIGURES[i]?.accent ?? CYAN);
  const info: [string, string][] = [
    ['', `${X.guest}@seez`],
    ['OS', 'SZ OS'],
    ['Host', location.host],
    ['Shell', 'gl1tch'],
    ...(EPD
      ? ([
          ['EP', `${EPD.title} · ${EPD.tracks.length} ${X.tracks} · ${EPD.length}`],
          ['Uptime', X.days(epDays(), epDate())],
        ] as [string, string][])
      : []),
    [X.fragments, `${FIGURES.length}/6`],
    ['Cookies', '0'],
    ['Tracker', '0'],
  ];
  const narrow = matchMedia('(max-width: 640px)').matches;
  const artRow = (i: number): [string, string?][] =>
    [0, 1, 2, 3].map((k) => [(art[i] ?? '').slice(cut[k], cut[k + 1]).padEnd(5), tone[k]]);
  const infoRow = ([k, v]: [string, string]): [string, string?][] => (k ? [[k.padEnd(10), 'c'], [v]] : [[v, 'g']]);
  if (narrow) {
    art.forEach((_, i) => printParts(artRow(i)));
    info.forEach((r) => printParts(infoRow(r)));
  } else {
    for (let i = 0; i < Math.max(art.length, info.length); i++)
      printParts([
        ...(i < art.length ? artRow(i) : ([[' '.repeat(20)]] as [string, string?][])),
        ['   '],
        ...(info[i] ? infoRow(info[i]) : []),
      ]);
  }
  printParts(FIGURES.map((f) => ['███', f.accent] as [string, string]));
}

/** The EP as a commit history: track number, title, figure, length. Newest first. */
function git(sub: string): void {
  if (sub === 'log') {
    if (!EPD) return print(X.noEp, 'w');
    const w = Math.max(...EPD.tracks.map((t) => t.title.length));
    for (const t of [...EPD.tracks].reverse()) {
      const who = t.figures.map((id) => findFigure(FIGURES, id)).filter((f): f is EggFigure => !!f);
      printParts([
        ['* ', 'd'],
        [String(t.no).padStart(2, '0') + '  ', 'g'],
        [t.title.padEnd(w + 2)],
        [
          who
            .map((f) => f.name)
            .join(', ')
            .padEnd(10),
          who[0]?.accent,
        ],
        [t.length, 'd'],
      ]);
    }
    return print(X.gitTag(epDate(), EPD.tracks.length, EPD.length), 'c');
  }
  if (sub === 'status') return print(X.gitStatus);
  if (sub === 'push') return print(X.gitPush, 'w');
  if (sub === 'blame') return print(X.gitBlame, 'c');
  if (sub === 'pull' || sub === 'fetch') return print(X.gitPull);
  if (sub === 'commit') return print(X.gitCommit);
  print(X.gitElse, 'w');
}

/** What was found since this page loaded (memory only, see shared.ts). */
function eggs(): void {
  const got = foundList();
  print(X.eggsHead(got.length), 'c');
  if (got.length) print(got.map((id) => X.eggNames[id] ?? id).join(' · '));
  else print(X.eggsNone);
  print(X.eggsHint, 'd');
  print(X.eggsStore, 'd');
}

/** matrix: a few seconds of falling glyphs over the screen, in the six figure colours. */
function rain(): void {
  const screen = log.parentElement as HTMLElement;
  if (!screen || screen.querySelector('canvas')) return;
  busy = true;
  const cv = document.createElement('canvas');
  const w = screen.clientWidth;
  const h = screen.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = w * dpr;
  cv.height = h * dpr;
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = `position:sticky;display:block;left:0;top:0;width:${w}px;height:${h}px;margin:-12px -14px -${h - 12}px;pointer-events:none;z-index:1`;
  screen.prepend(cv);
  screen.scrollTo({ top: 0 });
  const g = cv.getContext('2d')!;
  g.scale(dpr, dpr);
  const size = 16;
  const cols = Math.ceil(w / size);
  const y = Array.from({ length: cols }, () => -Math.random() * 30);
  const glyphs = 'SEEZ0157/<>[]';
  g.font = `${size}px ui-monospace,Menlo,Consolas,monospace`;
  const t0 = performance.now();
  let last = 0;
  const frame = (now: number) => {
    const t = now - t0;
    if (now - last > 45) {
      last = now;
      g.fillStyle = 'rgba(2,12,16,.2)';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < cols; i++) {
        g.fillStyle = FIGURES[i % FIGURES.length]?.accent ?? GREEN;
        g.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], i * size, y[i] * size);
        y[i] = y[i] * size > h && Math.random() > 0.94 ? 0 : y[i] + 1;
      }
    }
    if (t < 3800 && dlg.open) return requestAnimationFrame(frame);
    cv.remove();
    busy = false;
    screen.scrollTo({ top: 1e6 });
  };
  requestAnimationFrame(frame);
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
