import { describe, expect, it } from 'vitest';
import { ui } from '../i18n/ui';
import { useTranslations } from '../i18n/utils';
import {
  CHALLENGES,
  bannerLines,
  buildConsoleData,
  consoleText,
  fillTemplate,
  formatGitLog,
  isCorrect,
  parseConsoleData,
  pickChallenge,
  pickConsoleStrings,
  serializeConsoleData,
  skillRows,
  type ConsoleDataSource,
  type GitLogEntry,
} from './consoleEgg';

const entries: GitLogEntry[] = [
  { id: 'e91c2a4', lane: 0, ref: 'HEAD → main', message: 'feat: Engineer', when: '07/2026 – nay' },
  { id: '1e0f6aa', lane: 1, ref: 'tag: 1k-followers', message: 'chore: 1k', when: '2026' },
  { id: 'c40a9e7', lane: 2, message: 'feat: DocRedactor', when: '2026' },
];

describe('CHALLENGES', () => {
  it('has 4 to 5 puzzles, each bilingual with a hint', () => {
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(4);
    expect(CHALLENGES.length).toBeLessThanOrEqual(5);
    for (const challenge of CHALLENGES) {
      for (const text of [challenge.title, challenge.prompt, challenge.hint]) {
        expect(text.vi.length).toBeGreaterThan(0);
        expect(text.en.length).toBeGreaterThan(0);
      }
    }
  });

  it('uses unique ids', () => {
    expect(new Set(CHALLENGES.map((challenge) => challenge.id)).size).toBe(CHALLENGES.length);
  });

  it('accepts its own answer', () => {
    for (const challenge of CHALLENGES) expect(isCorrect(challenge, challenge.answer)).toBe(true);
  });
});

describe('pickChallenge', () => {
  it('returns the same challenge for the whole day', () => {
    const morning = pickChallenge(new Date(2026, 11, 12, 6, 0));
    const night = pickChallenge(new Date(2026, 11, 12, 23, 59));
    expect(morning.id).toBe(night.id);
  });

  it('moves on to the next challenge the next day and wraps around', () => {
    const ids = Array.from(
      { length: CHALLENGES.length + 1 },
      (_, offset) => pickChallenge(new Date(2026, 11, 12 + offset)).id,
    );
    expect(new Set(ids.slice(0, CHALLENGES.length)).size).toBe(CHALLENGES.length);
    expect(ids[CHALLENGES.length]).toBe(ids[0]);
  });

  it('works with a custom list and rejects an empty one', () => {
    const only = CHALLENGES.slice(0, 1);
    expect(pickChallenge(new Date(2030, 0, 1), only).id).toBe(only[0]?.id);
    expect(() => pickChallenge(new Date(), [])).toThrow();
  });
});

describe('isCorrect', () => {
  const sum = { answer: [0, 1] };

  it('compares arrays deeply and in order', () => {
    expect(isCorrect(sum, [0, 1])).toBe(true);
    expect(isCorrect(sum, [1, 0])).toBe(false);
    expect(isCorrect(sum, [0])).toBe(false);
    expect(isCorrect(sum, [0, 1, 2])).toBe(false);
  });

  it('compares numbers and booleans strictly', () => {
    expect(isCorrect({ answer: 3 }, 3)).toBe(true);
    expect(isCorrect({ answer: 3 }, '3')).toBe(false);
    expect(isCorrect({ answer: false }, false)).toBe(true);
    expect(isCorrect({ answer: false }, 0)).toBe(false);
    expect(isCorrect({ answer: false }, undefined)).toBe(false);
  });

  it('never matches a different kind of value', () => {
    expect(isCorrect(sum, 0)).toBe(false);
    expect(isCorrect({ answer: 3 }, [3])).toBe(false);
    expect(isCorrect(sum, null)).toBe(false);
    expect(isCorrect(sum, { 0: 0, 1: 1 })).toBe(false);
  });

  it('handles nested arrays', () => {
    expect(isCorrect({ answer: [[1], [2, 3]] }, [[1], [2, 3]])).toBe(true);
    expect(isCorrect({ answer: [[1], [2, 3]] }, [[1], [3, 2]])).toBe(false);
  });
});

describe('bannerLines', () => {
  it('draws a multi-line logo', () => {
    const lines = bannerLines();
    expect(lines.length).toBeGreaterThan(3);
    expect(lines.every((line) => line.trim().length > 0)).toBe(true);
  });
});

describe('formatGitLog', () => {
  it('prints hash, ref label, message and when like git log --graph', () => {
    expect(formatGitLog(entries)[0]).toBe(
      '* e91c2a4 (HEAD -> main) feat: Engineer · 07/2026 – nay',
    );
  });

  it('indents commits of other lanes with a graph bar per lane', () => {
    const lines = formatGitLog(entries);
    expect(lines[1]).toBe('| * 1e0f6aa (tag: 1k-followers) chore: 1k · 2026');
    expect(lines[2]).toBe('| | * c40a9e7 feat: DocRedactor · 2026');
  });

  it('returns nothing for no commits', () => {
    expect(formatGitLog([])).toEqual([]);
  });
});

describe('templates', () => {
  it('fills known placeholders and keeps unknown ones', () => {
    expect(fillTemplate('Hi {name} {other}', { name: 'Tien' })).toBe('Hi Tien {other}');
    expect(fillTemplate('no params')).toBe('no params');
  });

  it('falls back to an empty string for a missing key', () => {
    expect(consoleText({}, 'console.greeting')).toBe('');
    expect(consoleText({ 'console.greeting': 'Hey {n}' }, 'console.greeting', { n: 1 })).toBe(
      'Hey 1',
    );
  });
});

describe('console strings', () => {
  it('exist in both languages for every console key', () => {
    const viKeys = Object.keys(pickConsoleStrings(ui.vi)).sort();
    const enKeys = Object.keys(pickConsoleStrings(ui.en)).sort();
    expect(viKeys.length).toBeGreaterThan(20);
    expect(viKeys).toEqual(enKeys);
  });

  it('keeps only console.* keys', () => {
    expect(pickConsoleStrings({ 'nav.about': 'x', 'console.rm.calm': 'y' })).toEqual({
      'console.rm.calm': 'y',
    });
  });

  it('carries the hire message the plan asks for', () => {
    expect(ui.vi['console.hire.message']).toBe('Mình tìm thấy bạn qua DevTools 👀');
    expect(ui.en['console.hire.message']).toBe('I found you through DevTools 👀');
  });
});

describe('skillRows', () => {
  it('joins the items of each group', () => {
    expect(skillRows([{ label: 'Backend', items: ['C#', 'Node.js'] }])).toEqual([
      { group: 'Backend', skills: 'C#, Node.js' },
    ]);
  });
});

function source(lang: 'vi' | 'en'): ConsoleDataSource {
  return {
    lang,
    profile: {
      name: 'Tien',
      role: { vi: 'Kỹ sư', en: 'Engineer' },
      company: 'ACME',
      location: { vi: 'Hà Nội', en: 'Hanoi' },
      tiktokHandle: '@fallback',
    },
    socials: [
      { type: 'github', url: '#', handle: 'gh' },
      { type: 'tiktok', url: 'https://tiktok.example/@t', handle: '@t' },
    ],
    experience: [
      {
        hash: 'abc1234',
        lane: 0,
        ref: { label: 'HEAD → main' },
        message: { vi: 'xin chào', en: 'hello' },
        when: { vi: '2026', en: '2026' },
      },
      {
        hash: 'def5678',
        lane: 1,
        message: { vi: 'tiktok', en: 'tiktok' },
        when: { vi: '2025', en: '2025' },
      },
    ],
    skills: [{ label: { vi: 'Hậu cần', en: 'Backend' }, items: ['C#', 'Node.js'] }],
    translate: useTranslations(lang),
    strings: ui[lang],
  };
}

describe('buildConsoleData', () => {
  it('picks the language of the page', () => {
    const data = buildConsoleData(source('en'));
    expect(data.lang).toBe('en');
    expect(data.role).toBe('Engineer');
    expect(data.city).toBe('Hanoi');
    expect(data.homePath).toBe('/en/');
    expect(data.commits[0]).toEqual({
      id: 'abc1234',
      lane: 0,
      ref: 'HEAD → main',
      message: 'hello',
      when: '2026',
    });
    expect(data.commits[1]).not.toHaveProperty('ref');
    expect(data.tiktokUrl).toBe('https://tiktok.example/@t');
    expect(data.tiktokHandle).toBe('@t');
  });

  it('uses the Vietnamese home path and labels the sections', () => {
    const data = buildConsoleData(source('vi'));
    expect(data.homePath).toBe('/');
    expect(data.sections.map((section) => section.id)).toContain('lien-he');
    expect(data.sections.find((section) => section.id === 'lien-he')?.label).toBe('Liên hệ');
  });

  it('falls back to the profile handle without a tiktok social', () => {
    const data = buildConsoleData({ ...source('vi'), socials: [] });
    expect(data.tiktokUrl).toBe('');
    expect(data.tiktokHandle).toBe('@fallback');
  });

  it('ships only console strings', () => {
    const data = buildConsoleData(source('vi'));
    expect(Object.keys(data.strings).every((key) => key.startsWith('console.'))).toBe(true);
    expect(data.strings['console.rm.calm']).toBeTruthy();
  });
});

describe('serializeConsoleData / parseConsoleData', () => {
  it('round-trips the data', () => {
    const data = buildConsoleData(source('en'));
    expect(parseConsoleData(serializeConsoleData(data))).toEqual(data);
  });

  it('cannot close the script tag', () => {
    const data = { ...buildConsoleData(source('en')), name: '</script><b>&' };
    const json = serializeConsoleData(data);
    expect(json).not.toContain('<');
    expect(json).not.toContain('>');
    expect(parseConsoleData(json)?.name).toBe('</script><b>&');
  });

  it('treats missing or malformed input as no data', () => {
    expect(parseConsoleData(null)).toBeNull();
    expect(parseConsoleData(undefined)).toBeNull();
    expect(parseConsoleData('')).toBeNull();
    expect(parseConsoleData('not json')).toBeNull();
    expect(parseConsoleData('[]')).toBeNull();
    expect(parseConsoleData('{"lang":"fr","name":"x","homePath":"/"}')).toBeNull();
    expect(parseConsoleData('{"lang":"vi","homePath":"/"}')).toBeNull();
  });

  it('drops malformed list entries instead of failing', () => {
    const parsed = parseConsoleData(
      JSON.stringify({
        lang: 'vi',
        name: 'T',
        homePath: '/',
        commits: [{ id: 'a', lane: 0, message: 'm', when: 'w' }, { id: 1 }, 'x'],
        skills: [
          { label: 'L', items: ['a'] },
          { label: 'L', items: [1] },
        ],
        sections: [{ id: 'a', label: 'A' }, null],
        strings: { 'console.rm.calm': 'ok', 'console.x': 5 },
      }),
    );
    expect(parsed?.commits).toHaveLength(1);
    expect(parsed?.skills).toHaveLength(1);
    expect(parsed?.sections).toHaveLength(1);
    expect(parsed?.strings).toEqual({ 'console.rm.calm': 'ok' });
  });
});
