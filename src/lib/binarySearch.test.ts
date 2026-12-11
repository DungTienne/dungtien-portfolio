import { describe, expect, it } from 'vitest';
import { binarySearchSteps, compareStrings, normalizeQuery, sortRoutes } from './binarySearch';

const routes = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

describe('binarySearchSteps', () => {
  it('finds an existing item and stops at the match', () => {
    const { steps, index } = binarySearchSteps(routes, 'g');
    expect(index).toBe(6);
    expect(steps.map((s) => s.mid)).toEqual([3, 5, 6]);
    expect(steps.at(-1)?.cmp).toBe(0);
  });

  it('records the window of every probe on the way to the first item', () => {
    const { steps, index } = binarySearchSteps(routes, 'a');
    expect(index).toBe(0);
    expect(steps.map((s) => [s.lo, s.hi, s.mid])).toEqual([
      [0, 7, 3],
      [0, 2, 1],
      [0, 0, 0],
    ]);
  });

  it('records lo, hi, mid and cmp for every probe of a miss, then returns -1', () => {
    const { steps, index } = binarySearchSteps(routes, 'cc');
    expect(index).toBe(-1);
    expect(steps).toEqual([
      { lo: 0, hi: 7, mid: 3, cmp: -1 },
      { lo: 0, hi: 2, mid: 1, cmp: 1 },
      { lo: 2, hi: 2, mid: 2, cmp: 1 },
    ]);
  });

  it('misses past either end of the list', () => {
    expect(binarySearchSteps(routes, '0').index).toBe(-1);
    expect(binarySearchSteps(routes, 'z').index).toBe(-1);
    expect(binarySearchSteps(routes, 'z').steps.at(-1)).toMatchObject({ lo: 7, hi: 7, mid: 7 });
  });

  it('handles an empty list without probing', () => {
    expect(binarySearchSteps([], 'x')).toEqual({ steps: [], index: -1 });
  });

  it('never needs more than floor(log2(n)) + 1 probes', () => {
    for (const query of ['a', 'h', 'zz', 'bb']) {
      expect(binarySearchSteps(routes, query).steps.length).toBeLessThanOrEqual(4);
    }
  });
});

describe('compareStrings / sortRoutes', () => {
  it('orders by code unit, matching sort()', () => {
    expect(compareStrings('/a', '/b')).toBe(-1);
    expect(compareStrings('/b', '/a')).toBe(1);
    expect(compareStrings('/a', '/a')).toBe(0);
    expect(sortRoutes(['/projects/x', '/', '/#a'])).toEqual(['/', '/#a', '/projects/x']);
  });

  it('does not mutate the input', () => {
    const input = ['b', 'a'];
    sortRoutes(input);
    expect(input).toEqual(['b', 'a']);
  });
});

describe('normalizeQuery', () => {
  it('decodes, drops query/hash and the trailing slash', () => {
    expect(normalizeQuery('/trang%20sai/')).toBe('/trang sai');
    expect(normalizeQuery('/en/nope?x=1#y')).toBe('/en/nope');
    expect(normalizeQuery('/')).toBe('/');
    expect(normalizeQuery('')).toBe('/');
  });

  it('keeps raw text when the escape is malformed', () => {
    expect(normalizeQuery('/%E0%A4%A')).toBe('/%E0%A4%A');
  });
});
