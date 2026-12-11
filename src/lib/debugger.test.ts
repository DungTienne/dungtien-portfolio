import { describe, expect, it } from 'vitest';
import {
  clampStep,
  flattenSkills,
  scrollProgress,
  splitHighlight,
  stepFromProgress,
  substituteName,
  visibleVars,
  withName,
  type CodeToken,
  type DebuggerVar,
} from './debugger';

function steps(...vars: DebuggerVar[][]) {
  return vars.map((v) => ({ vars: v }));
}

describe('visibleVars', () => {
  it('accumulates variables from every step up to the current one', () => {
    const data = steps(
      [{ name: 'a', value: '1' }],
      [{ name: 'b', value: '2' }],
      [{ name: 'c', value: '3' }],
    );
    expect(visibleVars(data, 1).map((v) => v.name)).toEqual(['a', 'b']);
  });

  it('keeps only the 6 most recent variables', () => {
    const data = steps(
      ...Array.from({ length: 8 }, (_, i) => [{ name: `v${i}`, value: String(i) }]),
    );
    expect(visibleVars(data, 7).map((v) => v.name)).toEqual(['v2', 'v3', 'v4', 'v5', 'v6', 'v7']);
  });

  it('honours a custom limit', () => {
    const data = steps([
      { name: 'a', value: '1' },
      { name: 'b', value: '2' },
      { name: 'c', value: '3' },
    ]);
    expect(visibleVars(data, 0, 2).map((v) => v.name)).toEqual(['b', 'c']);
  });

  it('flags only the variables of the current step as new', () => {
    const data = steps(
      [{ name: 'a', value: '1' }],
      [
        { name: 'b', value: '2' },
        { name: 'c', value: '3' },
      ],
    );
    expect(visibleVars(data, 1).map((v) => [v.name, v.isNew])).toEqual([
      ['a', false],
      ['b', true],
      ['c', true],
    ]);
  });

  it('lets a later step overwrite a value while keeping its row position', () => {
    const data = steps(
      [{ name: 'a', value: '1' }],
      [{ name: 'b', value: '2' }],
      [{ name: 'a', value: '9' }],
    );
    expect(visibleVars(data, 2)).toEqual([
      { name: 'a', value: '9', isNew: true },
      { name: 'b', value: '2', isNew: false },
    ]);
  });

  it('keeps special characters literally (escaping is the renderer job)', () => {
    const data = steps([{ name: 'p', value: 'Promise { <pending> }' }]);
    expect(visibleVars(data, 0)[0]?.value).toBe('Promise { <pending> }');
  });

  it('clamps an out-of-range step and returns nothing without steps', () => {
    const data = steps([{ name: 'a', value: '1' }], [{ name: 'b', value: '2' }]);
    expect(visibleVars(data, 99).map((v) => v.name)).toEqual(['a', 'b']);
    expect(visibleVars(data, -3).map((v) => v.name)).toEqual(['a']);
    expect(visibleVars([], 0)).toEqual([]);
  });
});

describe('scroll to step mapping', () => {
  it('clampStep stays in range', () => {
    expect(clampStep(-1, 7)).toBe(0);
    expect(clampStep(3, 7)).toBe(3);
    expect(clampStep(12, 7)).toBe(6);
    expect(clampStep(0, 0)).toBe(-1);
  });

  it('scrollProgress is 0 at the top, 1 at the end and clamped outside', () => {
    // Section 4200 tall, viewport 800: 3400px of travel.
    expect(scrollProgress(200, 4200, 800)).toBe(0);
    expect(scrollProgress(0, 4200, 800)).toBe(0);
    expect(scrollProgress(-1700, 4200, 800)).toBeCloseTo(0.5);
    expect(scrollProgress(-3400, 4200, 800)).toBe(1);
    expect(scrollProgress(-9000, 4200, 800)).toBe(1);
  });

  it('scrollProgress is 0 when the section is not taller than the viewport', () => {
    expect(scrollProgress(-50, 800, 800)).toBe(0);
  });

  it('stepFromProgress splits 0..1 into equal slices and never overflows', () => {
    expect(stepFromProgress(0, 7)).toBe(0);
    expect(stepFromProgress(0.14, 7)).toBe(0);
    expect(stepFromProgress(0.15, 7)).toBe(1);
    expect(stepFromProgress(0.5, 7)).toBe(3);
    expect(stepFromProgress(1, 7)).toBe(6);
    expect(stepFromProgress(5, 7)).toBe(6);
    expect(stepFromProgress(-1, 7)).toBe(0);
    expect(stepFromProgress(0.5, 0)).toBe(-1);
  });
});

describe('name placeholder', () => {
  it('substituteName replaces every placeholder, even with $ in the name', () => {
    expect(substituteName('{name} and {name}', 'A$&B')).toBe('A$&B and A$&B');
    expect(substituteName('Engineer { name: "x" }', 'Z')).toBe('Engineer { name: "x" }');
  });

  it('withName rewrites code tokens and variable values only', () => {
    const tokens: CodeToken[] = [
      { text: 'new Engineer(', kind: 'plain' },
      { text: '"{name}"', kind: 'string' },
    ];
    const out = withName(
      { id: 'init', code: tokens, vars: [{ name: 'me', value: 'Engineer { name: "{name}" }' }] },
      'Dũng',
    );
    expect(out.id).toBe('init');
    expect(out.code[1]).toEqual({ text: '"Dũng"', kind: 'string' });
    expect(out.vars[0]?.value).toBe('Engineer { name: "Dũng" }');
    expect(tokens[1]?.text).toBe('"{name}"');
  });
});

describe('splitHighlight', () => {
  it('splits the caption around the highlight', () => {
    expect(splitHighlight('Mình là Software Engineer tại X.', 'Software Engineer')).toEqual({
      before: 'Mình là ',
      match: 'Software Engineer',
      after: ' tại X.',
    });
  });

  it('returns the whole caption when there is no usable highlight', () => {
    expect(splitHighlight('Hello', undefined)).toEqual({ before: 'Hello', match: '', after: '' });
    expect(splitHighlight('Hello', 'zzz')).toEqual({ before: 'Hello', match: '', after: '' });
  });
});

describe('flattenSkills', () => {
  it('flattens groups in order and drops duplicates', () => {
    expect(
      flattenSkills([{ items: ['C#', 'Node.js'] }, { items: ['React', 'Node.js'] }, { items: [] }]),
    ).toEqual(['C#', 'Node.js', 'React']);
  });
});
