import { describe, expect, it } from 'vitest';
import { countRedactions, parseRedactions } from './redactor';

describe('parseRedactions', () => {
  it('splits plain and sensitive parts in order', () => {
    expect(parseRedactions('Mr [[An]], ID [[001]] issued')).toEqual([
      { text: 'Mr ', pii: false },
      { text: 'An', pii: true },
      { text: ', ID ', pii: false },
      { text: '001', pii: true },
      { text: ' issued', pii: false },
    ]);
  });

  it('handles a sensitive part at either end and a line with none', () => {
    expect(parseRedactions('[[a]]b[[c]]')).toEqual([
      { text: 'a', pii: true },
      { text: 'b', pii: false },
      { text: 'c', pii: true },
    ]);
    expect(parseRedactions('plain')).toEqual([{ text: 'plain', pii: false }]);
    expect(parseRedactions('')).toEqual([]);
  });

  it('keeps an unmatched marker as plain text', () => {
    expect(parseRedactions('a [[ b')).toEqual([{ text: 'a [[ b', pii: false }]);
  });
});

describe('countRedactions', () => {
  it('counts sensitive parts across lines', () => {
    expect(countRedactions(['[[a]] [[b]]', 'none', '[[c]]'])).toBe(3);
    expect(countRedactions([])).toBe(0);
  });
});
