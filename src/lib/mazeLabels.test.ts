import { describe, expect, it } from 'vitest';
import { formatMazeStat, parseMazeLabels, type MazeLabels } from './mazeLabels';

const labels: MazeLabels = {
  algos: { bfs: 'BFS', dfs: 'DFS', astar: 'A*' },
  generating: 'generating',
  searching: '{algo} searching',
  stat: '{algo} · examined {visited} cells · path {steps} steps',
  noPath: 'no path',
};

describe('parseMazeLabels', () => {
  it('accepts well formed labels', () => {
    expect(parseMazeLabels(JSON.stringify(labels))).toEqual(labels);
  });

  it('rejects missing, malformed or incomplete input', () => {
    expect(parseMazeLabels(undefined)).toBeNull();
    expect(parseMazeLabels('')).toBeNull();
    expect(parseMazeLabels('{oops')).toBeNull();
    expect(parseMazeLabels('null')).toBeNull();
    expect(parseMazeLabels(JSON.stringify({ ...labels, stat: 3 }))).toBeNull();
    expect(parseMazeLabels(JSON.stringify({ ...labels, algos: { bfs: 'BFS' } }))).toBeNull();
  });
});

describe('formatMazeStat', () => {
  it('fills the template and marks the numbers as strong', () => {
    const parts = formatMazeStat(labels.stat, { algo: 'A*', visited: 132, steps: 41 }, 'en');
    expect(parts.map((part) => part.text).join('')).toBe('A* · examined 132 cells · path 41 steps');
    expect(parts.filter((part) => part.strong).map((part) => part.text)).toEqual(['132', '41']);
  });

  it('groups digits per language', () => {
    const vi = formatMazeStat('{visited}', { algo: '', visited: 1234, steps: 0 }, 'vi');
    const en = formatMazeStat('{visited}', { algo: '', visited: 1234, steps: 0 }, 'en');
    expect(vi[0]?.text).toBe('1.234');
    expect(en[0]?.text).toBe('1,234');
  });

  it('leaves unknown placeholders as text', () => {
    const parts = formatMazeStat('{algo} {other}', { algo: 'BFS', visited: 1, steps: 1 }, 'en');
    expect(parts.map((part) => part.text).join('')).toBe('BFS {other}');
  });
});
