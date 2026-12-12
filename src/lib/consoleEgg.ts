/** Pure logic behind the DevTools console easter egg; free of DOM imports so Vitest can run it. */
import { localizePath, type Lang, type UiKey } from '../i18n/utils';
import { HOME_SECTIONS } from './siteRoutes';

export { ROOM_PARTY_EVENT } from './roomData';

/** Keys of the console strings shipped to the browser inside `#console-data`. */
export type ConsoleKey = Extract<UiKey, `console.${string}`>;
export type ConsoleStrings = Partial<Record<ConsoleKey, string>>;

/** sessionStorage flag set once a challenge was solved, so `tien.secret()` stays unlocked. */
export const CONSOLE_SOLVED_KEY = 'consoleSolved';
/** Id of the JSON script that carries `ConsoleData`. */
export const CONSOLE_DATA_ID = 'console-data';

// ---------- challenges ----------

export type ChallengeAnswer = number | boolean | readonly ChallengeAnswer[];

interface L10nText {
  vi: string;
  en: string;
}

export interface Challenge {
  id: string;
  title: L10nText;
  prompt: L10nText;
  hint: L10nText;
  answer: ChallengeAnswer;
}

/** Small puzzles with a number, boolean or array answer, typed straight into the console. */
export const CHALLENGES: readonly Challenge[] = [
  {
    id: 'two-sum',
    title: { vi: 'Two Sum', en: 'Two Sum' },
    prompt: {
      vi: 'nums = [2, 7, 11, 15], target = 9. Trả về mảng chỉ số của hai số có tổng bằng target.',
      en: 'nums = [2, 7, 11, 15], target = 9. Return the array of indices of the two numbers that add up to target.',
    },
    hint: {
      vi: 'Chỉ số tính từ 0, và 2 + 7 = 9.',
      en: 'Indices start at 0, and 2 + 7 = 9.',
    },
    answer: [0, 1],
  },
  {
    id: 'valid-parentheses',
    title: { vi: 'Valid Parentheses', en: 'Valid Parentheses' },
    prompt: {
      vi: 'Chuỗi s = "([)]" có phải chuỗi ngoặc hợp lệ không? Trả về true hoặc false.',
      en: 'Is the string s = "([)]" a valid bracket sequence? Return true or false.',
    },
    hint: {
      vi: 'Ngoặc phải đóng đúng thứ tự mở: "(" mở trước thì phải đóng sau "[".',
      en: 'Brackets must close in the order they opened: "(" opened first, so it closes after "[".',
    },
    answer: false,
  },
  {
    id: 'binary-search',
    title: { vi: 'Binary Search', en: 'Binary Search' },
    prompt: {
      vi: 'nums = [1, 3, 5, 7, 9, 11], target = 7. Trả về chỉ số của target (tính từ 0).',
      en: 'nums = [1, 3, 5, 7, 9, 11], target = 7. Return the index of target (0-based).',
    },
    hint: {
      vi: 'Đếm vị trí: 1 là 0, 3 là 1, 5 là 2...',
      en: 'Count the positions: 1 is 0, 3 is 1, 5 is 2...',
    },
    answer: 3,
  },
  {
    id: 'sql-count',
    title: { vi: 'SQL COUNT', en: 'SQL COUNT' },
    prompt: {
      vi: "Bảng orders có cột status gồm: 'paid', 'pending', 'paid', 'cancelled', 'paid'. SELECT COUNT(*) FROM orders WHERE status = 'paid' trả về bao nhiêu?",
      en: "Table orders has a status column with: 'paid', 'pending', 'paid', 'cancelled', 'paid'. What does SELECT COUNT(*) FROM orders WHERE status = 'paid' return?",
    },
    hint: {
      vi: "Chỉ đếm những dòng có status đúng bằng 'paid'.",
      en: "Only count the rows whose status is exactly 'paid'.",
    },
    answer: 3,
  },
  {
    id: 'remove-duplicates',
    title: { vi: 'Remove Duplicates', en: 'Remove Duplicates' },
    prompt: {
      vi: 'nums = [3, 1, 3, 2, 1]. Bỏ phần tử trùng, giữ thứ tự xuất hiện đầu tiên. Trả về mảng kết quả.',
      en: 'nums = [3, 1, 3, 2, 1]. Remove duplicates, keeping the order of first appearance. Return the resulting array.',
    },
    hint: {
      vi: 'Duyệt từ trái sang phải, gặp số đã thấy thì bỏ qua.',
      en: 'Walk left to right and skip any number you have already seen.',
    },
    answer: [3, 1, 2],
  },
];

const MS_PER_DAY = 86_400_000;

/** Same challenge for the whole (local) day, rotating through the list day by day. */
export function pickChallenge(date: Date, list: readonly Challenge[] = CHALLENGES): Challenge {
  const first = list[0];
  if (!first) throw new Error('pickChallenge needs at least one challenge');
  const day = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY,
  );
  return list[day % list.length] ?? first;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => deepEqual(item, b[index]));
  }
  if (Array.isArray(a) || Array.isArray(b)) return false;
  return a === b;
}

/** Deep, type-strict comparison: 3 is not "3", [0, 1] is not [1, 0]. */
export function isCorrect(challenge: Pick<Challenge, 'answer'>, answer: unknown): boolean {
  return deepEqual(challenge.answer, answer);
}

// ---------- banner and git log ----------

/** Block-letter "T." logo printed above the greeting. */
export function bannerLines(): string[] {
  return [' ████████╗', ' ╚══██╔══╝', '    ██║', '    ██║', '    ██║   ██╗', '    ╚═╝   ╚═╝'];
}

export interface GitLogEntry {
  id: string;
  lane: 0 | 1 | 2;
  /** HEAD or tag label as written in the data ("HEAD → main"). */
  ref?: string;
  message: string;
  when: string;
}

/** Graph prefix: one "|" for every lane to the left of the commit, then the "*". */
function graphPrefix(lane: number): string {
  return `${'| '.repeat(lane)}* `;
}

function refLabel(ref: string | undefined): string {
  return ref ? ` (${ref.replace('→', '->')})` : '';
}

/** `git log --oneline --graph` style lines: `* e91c2a4 (HEAD -> main) feat: ... · 07/2026`. */
export function formatGitLog(entries: readonly GitLogEntry[]): string[] {
  return entries.map(
    (entry) =>
      `${graphPrefix(entry.lane)}${entry.id}${refLabel(entry.ref)} ${entry.message} · ${entry.when}`,
  );
}

// ---------- data shipped to the browser ----------

export interface ConsoleSkillGroup {
  label: string;
  items: string[];
}

export interface ConsoleSection {
  id: string;
  label: string;
}

export interface ConsoleData {
  lang: Lang;
  name: string;
  role: string;
  company: string;
  city: string;
  tiktokUrl: string;
  tiktokHandle: string;
  /** Localized home path ("/" or "/en/"). */
  homePath: string;
  sections: ConsoleSection[];
  commits: GitLogEntry[];
  skills: ConsoleSkillGroup[];
  strings: ConsoleStrings;
}

type L10n = Record<Lang, string>;

export interface ConsoleDataSource {
  lang: Lang;
  profile: {
    name: string;
    role: L10n;
    company: string;
    location: L10n;
    tiktokHandle: string;
  };
  socials: readonly { type: string; url: string; handle: string }[];
  experience: readonly {
    hash: string;
    lane: 0 | 1 | 2;
    ref?: { label: string };
    message: L10n;
    when: L10n;
  }[];
  skills: readonly { label: L10n; items: readonly string[] }[];
  /** Translator for the section labels (`nav.*`). */
  translate: (key: UiKey) => string;
  /** Every UI string of `lang`; only the `console.*` ones are kept. */
  strings: Readonly<Record<string, string>>;
}

/** The `console.*` subset of a UI dictionary. */
export function pickConsoleStrings(strings: Readonly<Record<string, string>>): ConsoleStrings {
  return Object.fromEntries(Object.entries(strings).filter(([key]) => key.startsWith('console.')));
}

export function buildConsoleData(source: ConsoleDataSource): ConsoleData {
  const { lang, profile } = source;
  const tiktok = source.socials.find((social) => social.type === 'tiktok');
  return {
    lang,
    name: profile.name,
    role: profile.role[lang],
    company: profile.company,
    city: profile.location[lang],
    tiktokUrl: tiktok?.url ?? '',
    tiktokHandle: tiktok?.handle ?? profile.tiktokHandle,
    homePath: localizePath('/', lang),
    sections: HOME_SECTIONS.map(({ id, key }) => ({ id, label: source.translate(key) })),
    commits: source.experience.map((commit) => ({
      id: commit.hash,
      lane: commit.lane,
      ...(commit.ref ? { ref: commit.ref.label } : {}),
      message: commit.message[lang],
      when: commit.when[lang],
    })),
    skills: source.skills.map((group) => ({ label: group.label[lang], items: [...group.items] })),
    strings: pickConsoleStrings(source.strings),
  };
}

/** JSON for an inline `<script type="application/json">`; `<`, `>` and `&` cannot close the tag. */
export function serializeConsoleData(data: ConsoleData): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLane(value: unknown): value is 0 | 1 | 2 {
  return value === 0 || value === 1 || value === 2;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function parseCommit(value: unknown): GitLogEntry | null {
  if (!isRecord(value)) return null;
  const { id, lane, ref, message, when } = value;
  if (typeof id !== 'string' || !isLane(lane)) return null;
  if (typeof message !== 'string' || typeof when !== 'string') return null;
  return { id, lane, ...(typeof ref === 'string' ? { ref } : {}), message, when };
}

function parseSkillGroup(value: unknown): ConsoleSkillGroup | null {
  if (!isRecord(value)) return null;
  const { label, items } = value;
  return typeof label === 'string' && isStringArray(items) ? { label, items } : null;
}

function parseSection(value: unknown): ConsoleSection | null {
  if (!isRecord(value)) return null;
  const { id, label } = value;
  return typeof id === 'string' && typeof label === 'string' ? { id, label } : null;
}

function parseList<T>(value: unknown, parse: (item: unknown) => T | null): T[] {
  if (!Array.isArray(value)) return [];
  return value.map(parse).filter((item): item is T => item !== null);
}

function parseStrings(value: unknown): ConsoleStrings {
  if (!isRecord(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([, text]) => typeof text === 'string'));
}

/** Reads the JSON script text; anything malformed means "no console egg" (never throws). */
export function parseConsoleData(raw: string | null | undefined): ConsoleData | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(parsed)) return null;
  const { lang, name, role, company, city, tiktokUrl, tiktokHandle, homePath } = parsed;
  if (lang !== 'vi' && lang !== 'en') return null;
  if (typeof name !== 'string' || typeof homePath !== 'string') return null;
  return {
    lang,
    name,
    role: typeof role === 'string' ? role : '',
    company: typeof company === 'string' ? company : '',
    city: typeof city === 'string' ? city : '',
    tiktokUrl: typeof tiktokUrl === 'string' ? tiktokUrl : '',
    tiktokHandle: typeof tiktokHandle === 'string' ? tiktokHandle : '',
    homePath,
    sections: parseList(parsed.sections, parseSection),
    commits: parseList(parsed.commits, parseCommit),
    skills: parseList(parsed.skills, parseSkillGroup),
    strings: parseStrings(parsed.strings),
  };
}

/** Rows for `console.table`: one per skill group, items joined into a single cell. */
export function skillRows(groups: readonly ConsoleSkillGroup[]): Record<string, string>[] {
  return groups.map((group) => ({ group: group.label, skills: group.items.join(', ') }));
}

/** Fills `{name}` placeholders; unknown placeholders stay as they are. */
export function fillTemplate(text: string, params: Record<string, string | number> = {}): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/** Text of `key`, or "" when the string is missing (the egg must never throw). */
export function consoleText(
  strings: ConsoleStrings,
  key: ConsoleKey,
  params?: Record<string, string | number>,
): string {
  return fillTemplate(strings[key] ?? '', params);
}
