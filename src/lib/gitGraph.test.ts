import { describe, expect, it } from 'vitest';
import {
  LANE_COLORS,
  buildGraphPaths,
  isCommitLit,
  parseLane,
  pathProgress,
  revealCutoff,
  type CommitPoint,
} from './gitGraph';

// Newest first, like the real history: main head, a merge of side-projects, two side commits,
// a tiktok commit, two branch-offs from main, then main again.
const history: CommitPoint[] = [
  { x: 10, y: 10, lane: 0 }, // 0 head
  { x: 10, y: 60, lane: 0, from: 2 }, // 1 merge of side-projects
  { x: 110, y: 110, lane: 2 }, // 2 side
  { x: 110, y: 160, lane: 2 }, // 3 side
  { x: 60, y: 210, lane: 1 }, // 4 tiktok
  { x: 110, y: 260, lane: 2, from: 0 }, // 5 side, branched off main
  { x: 60, y: 310, lane: 1, from: 0 }, // 6 tiktok, branched off main
  { x: 10, y: 360, lane: 0 }, // 7 main
  { x: 10, y: 410, lane: 0 }, // 8 root
];

describe('buildGraphPaths', () => {
  const paths = buildGraphPaths(history);

  it('joins the commits of one lane from oldest to newest', () => {
    const main = paths.find((p) => p.lane === 0 && p.bottom === 410 && p.top === 10);
    expect(main?.d).toBe('M10,410 L10,360 L10,60 L10,10');
  });

  it('draws a lane line across all its commits', () => {
    const side = paths.find((p) => p.lane === 2 && p.d.startsWith('M110,260 L'));
    expect(side?.d).toBe('M110,260 L110,160 L110,110');
    expect(side).toMatchObject({ bottom: 260, top: 110 });
  });

  it('skips lanes with a single commit', () => {
    const lonely = buildGraphPaths([
      { x: 10, y: 10, lane: 0 },
      { x: 60, y: 60, lane: 1 },
    ]);
    expect(lonely).toEqual([]);
  });

  it('starts a branch connector at the nearest older commit of its source lane', () => {
    // The tiktok commit at y=310 branches from main; the nearest older main commit is y=360.
    const branch = paths.find((p) => p.lane === 1 && p.bottom === 360);
    expect(branch?.d).toBe('M10,360 C10,340 60,350 60,310');
    expect(branch?.top).toBe(310);
  });

  it('finds the merged commit below a merge and colours the curve as the merged lane', () => {
    // The merge at y=60 pulls in lane 2; its nearest older lane-2 commit is y=110.
    const merge = paths.find((p) => p.lane === 2 && p.bottom === 110 && p.top === 60);
    expect(merge?.d).toBe('M110,110 C110,80 10,90 10,60');
  });

  it('ignores a connector whose source lane has no older commit', () => {
    const orphan = buildGraphPaths([
      { x: 60, y: 10, lane: 1, from: 0 },
      { x: 60, y: 60, lane: 1 },
    ]);
    expect(orphan).toHaveLength(1);
    expect(orphan[0]).toMatchObject({ lane: 1, bottom: 60, top: 10 });
  });
});

describe('lane colours', () => {
  it('uses ink, accent and blue theme variables', () => {
    expect(LANE_COLORS).toEqual({
      0: 'var(--color-ink)',
      1: 'var(--color-accent)',
      2: 'var(--color-blue)',
    });
  });
});

describe('reveal on scroll', () => {
  it('draws nothing while the graph is below the 75% line, everything once past it', () => {
    expect(revealCutoff(720, 400, 800)).toBe(400);
    expect(revealCutoff(200, 400, 800)).toBe(0);
  });

  it('fills from the bottom: half progress puts the cutoff halfway', () => {
    expect(revealCutoff(460, 400, 800)).toBe(200);
  });

  it('reveals everything at once when asked (reduced motion)', () => {
    expect(revealCutoff(900, 400, 800, true)).toBe(0);
  });

  it('pathProgress goes 0 -> 1 from the oldest end upward', () => {
    const path = { bottom: 400, top: 100 };
    expect(pathProgress(path, 400)).toBe(0);
    expect(pathProgress(path, 250)).toBe(0.5);
    expect(pathProgress(path, 100)).toBe(1);
    expect(pathProgress(path, 0)).toBe(1);
  });

  it('isCommitLit lights a dot once the cutoff reaches it', () => {
    expect(isCommitLit(300, 200)).toBe(true);
    expect(isCommitLit(300, 303)).toBe(true);
    expect(isCommitLit(300, 305)).toBe(false);
  });
});

describe('parseLane', () => {
  it('accepts 0, 1 and 2 and rejects everything else', () => {
    expect(parseLane('0')).toBe(0);
    expect(parseLane('1')).toBe(1);
    expect(parseLane('2')).toBe(2);
    expect(parseLane('3')).toBeUndefined();
    expect(parseLane('')).toBeUndefined();
    expect(parseLane(undefined)).toBeUndefined();
  });
});
