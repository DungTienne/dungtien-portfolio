/**
 * DevTools console easter egg: a banner, the career as `git log`, a `tien` object with commands and
 * a few fake Unix commands. Loaded lazily by BaseLayout once the browser is idle.
 * Only console.log / info / table / group are used: Lighthouse penalises console errors.
 */
import {
  CONSOLE_DATA_ID,
  CONSOLE_SOLVED_KEY,
  ROOM_PARTY_EVENT,
  bannerLines,
  consoleText,
  formatGitLog,
  isCorrect,
  parseConsoleData,
  pickChallenge,
  skillRows,
  type ConsoleData,
  type ConsoleKey,
} from '../lib/consoleEgg';
import { CONTACT_BRIEF_KEY, CONTACT_PREFILL_EVENT, type ContactNote } from '../lib/pipeline';

/** What visitors can type after `tien.`; every command returns nothing so the console stays quiet. */
interface TienApi {
  help(): void;
  whoami(): void;
  hire(): void;
  tiktok(): void;
  stack(): void;
  challenge(): void;
  solve(answer?: unknown): void;
  secret(): void;
}

declare global {
  interface Window {
    tien?: TienApi;
  }
}

// Brand accent on cream: readable as a badge on light and dark DevTools themes alike.
const ACCENT = '#E2552F';
const CREAM = '#EFE7D8';
const BADGE = `color:${CREAM};background:${ACCENT};font-weight:bold;padding:2px 8px;border-radius:3px`;
const ART = `color:${ACCENT};font-weight:bold`;
const HEADING = `color:${ACCENT};font-weight:bold`;

const CONTACT_ANCHOR = 'lien-he';
const HELP_COMMANDS: readonly (readonly [string, ConsoleKey])[] = [
  ['help', 'console.help.help'],
  ['whoami', 'console.help.whoami'],
  ['hire', 'console.help.hire'],
  ['tiktok', 'console.help.tiktok'],
  ['stack', 'console.help.stack'],
  ['challenge', 'console.help.challenge'],
  ['solve', 'console.help.solve'],
  ['secret', 'console.help.secret'],
];

let started = false;
let solvedInMemory = false;

function readSolved(): boolean {
  if (solvedInMemory) return true;
  try {
    return sessionStorage.getItem(CONSOLE_SOLVED_KEY) === '1';
  } catch {
    return false;
  }
}

function markSolved(): void {
  solvedInMemory = true;
  try {
    sessionStorage.setItem(CONSOLE_SOLVED_KEY, '1');
  } catch {
    // Storage can be blocked; the in-memory flag still lasts until the page is closed.
  }
}

function trimSlash(path: string): string {
  return path.length > 1 ? path.replace(/\/$/, '') : path;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function createApi(data: ConsoleData): TienApi {
  const t = (key: ConsoleKey, params?: Record<string, string | number>) =>
    consoleText(data.strings, key, params);

  const api: TienApi = {
    help() {
      console.log(`%c${t('console.help.title')}`, HEADING);
      const rows = Object.fromEntries(
        HELP_COMMANDS.map(([name, key]) => [`tien.${name}()`, { '//': t(key) }]),
      );
      console.table(rows);
    },

    whoami() {
      const rows: [ConsoleKey, string][] = [
        ['console.whoami.name', data.name],
        ['console.whoami.role', data.role],
        ['console.whoami.company', data.company],
        ['console.whoami.city', data.city],
        ['console.whoami.tiktok', data.tiktokHandle],
      ];
      console.log(
        rows
          .filter(([, value]) => value)
          .map(([key, value]) => `${t(key).padEnd(10)} ${value}`)
          .join('\n'),
      );
    },

    hire() {
      console.log(t('console.hire.going'));
      const note: ContactNote = { message: t('console.hire.message') };
      try {
        sessionStorage.setItem(CONTACT_BRIEF_KEY, JSON.stringify(note));
      } catch {
        // Storage can be blocked; on the home page the event below still reaches the form.
      }
      if (trimSlash(location.pathname) !== trimSlash(data.homePath)) {
        // The form lives on the home page: it reads the note from sessionStorage when it mounts.
        location.assign(`${data.homePath}#${CONTACT_ANCHOR}`);
        return;
      }
      window.dispatchEvent(new CustomEvent(CONTACT_PREFILL_EVENT, { detail: note }));
      document
        .getElementById(CONTACT_ANCHOR)
        ?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    },

    tiktok() {
      console.log(t('console.tiktok.opening'));
      if (data.tiktokUrl.startsWith('http')) window.open(data.tiktokUrl, '_blank', 'noopener');
    },

    stack() {
      console.log(`%c${t('console.stack.title')}`, HEADING);
      console.table(skillRows(data.skills));
    },

    challenge() {
      const challenge = pickChallenge(new Date());
      console.group(
        `%c${t('console.challenge.title', { title: challenge.title[data.lang] })}`,
        HEADING,
      );
      console.log(challenge.prompt[data.lang]);
      console.log(t('console.challenge.howTo'));
      console.groupEnd();
    },

    solve(answer?: unknown) {
      if (answer === undefined) {
        console.log(t('console.solve.missing'));
        return;
      }
      const challenge = pickChallenge(new Date());
      if (!isCorrect(challenge, answer)) {
        console.log(`%c${t('console.solve.wrong')}`, BADGE);
        console.log(t('console.solve.hint', { hint: challenge.hint[data.lang] }));
        return;
      }
      const alreadySolved = readSolved();
      markSolved();
      console.log(`%c${t('console.solve.accepted')}`, BADGE);
      console.log(t(alreadySolved ? 'console.solve.again' : 'console.solve.unlocked'));
      window.dispatchEvent(new Event(ROOM_PARTY_EVENT));
    },

    secret() {
      if (!readSolved()) {
        console.log(t('console.secret.locked'));
        return;
      }
      console.log(`%c${t('console.secret.title')}`, HEADING);
      console.log(t('console.secret.body'));
    },
  };
  return api;
}

/** Defines a hidden getter on `window` unless the name is taken (never overrides the page). */
function defineWindowGetter(name: string, get: () => unknown): void {
  if (name in window) return;
  Object.defineProperty(window, name, { get, configurable: true, enumerable: false });
}

function defineHidden(target: object, name: string, get: () => unknown): void {
  Object.defineProperty(target, name, { get, configurable: true, enumerable: false });
}

/** `sudo`, `rm` and `ls`: they only run when the visitor types them (getters are not enumerated). */
function defineUnixCommands(data: ConsoleData, api: TienApi): void {
  const t = (key: ConsoleKey) => consoleText(data.strings, key);

  // `sudo.hire.tien` reads `sudo` first, so the "missing command" hint waits one tick and is
  // cancelled when the chain reaches `tien`.
  let missingTimer = 0;
  const hire = {};
  defineHidden(hire, 'tien', () => {
    clearTimeout(missingTimer);
    console.log(t('console.sudo.granted'));
    api.hire();
    return undefined;
  });
  const sudo = {};
  defineHidden(sudo, 'hire', () => hire);

  defineWindowGetter('sudo', () => {
    clearTimeout(missingTimer);
    missingTimer = window.setTimeout(() => console.log(t('console.sudo.missing')), 0);
    return sudo;
  });
  defineWindowGetter('rm', () => {
    console.log(t('console.rm.calm'));
    return undefined;
  });
  defineWindowGetter('ls', () => {
    console.log(data.sections.map((s) => `${`${s.id}/`.padEnd(14)} # ${s.label}`).join('\n'));
    return undefined;
  });
}

function printWelcome(data: ConsoleData): void {
  const t = (key: ConsoleKey) => consoleText(data.strings, key);
  console.log(`%c${bannerLines().join('\n')}`, ART);
  console.log(
    `%c ${data.name} %c ${[data.role, data.company].filter(Boolean).join(' @ ')}`,
    BADGE,
    '',
  );
  console.log(t('console.greeting'));
  console.log(t('console.hintHelp'));
  if (data.commits.length > 0) {
    console.log(`%c${t('console.gitLogTitle')}`, HEADING);
    console.log(formatGitLog(data.commits).join('\n'));
  }
  console.log(`%c ${t('console.invite')} `, BADGE);
}

function start(): void {
  if (started) return;
  const data = parseConsoleData(document.getElementById(CONSOLE_DATA_ID)?.textContent);
  if (!data) return;
  started = true;
  const api = createApi(data);
  window.tien = api;
  defineUnixCommands(data, api);
  printWelcome(data);
}

start();
