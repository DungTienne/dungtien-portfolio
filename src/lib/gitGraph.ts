/** Pure geometry for the git graph; the component feeds it measured dot positions. */

export type Lane = 0 | 1 | 2;

/** One commit dot, in list order (newest first, as in `git log`). */
export interface CommitPoint {
  x: number;
  y: number;
  lane: Lane;
  /** Lane this commit branches from (new branch) or merges from (when on main). */
  from?: Lane;
}

export interface GraphPath {
  d: string;
  lane: Lane;
  /** y of the oldest end (larger y) and the newest end (smaller y). */
  bottom: number;
  top: number;
}

/** Lane 0 ink, 1 accent, 2 blue: theme variables, so the lines follow light/dark. */
export const LANE_COLORS: Record<Lane, string> = {
  0: 'var(--color-ink)',
  1: 'var(--color-accent)',
  2: 'var(--color-blue)',
};

const LANES: readonly Lane[] = [0, 1, 2];

/**
 * Lines of the graph: one polyline per lane joining its commits from oldest to newest, plus a
 * curve for each branch-off (to the nearest older commit on the source lane) and merge (from the
 * nearest older commit on the merged lane). A connector with no older commit on its source lane
 * is skipped rather than drawn to nowhere.
 */
export function buildGraphPaths(points: readonly CommitPoint[]): GraphPath[] {
  const paths: GraphPath[] = [];

  for (const lane of LANES) {
    const onLane = points.filter((p) => p.lane === lane);
    const newest = onLane[0];
    const oldest = onLane[onLane.length - 1];
    if (!newest || !oldest || onLane.length < 2) continue;
    const d = `M${onLane
      .slice()
      .reverse()
      .map((p) => `${p.x},${p.y}`)
      .join(' L')}`;
    paths.push({ d, lane, bottom: oldest.y, top: newest.y });
  }

  points.forEach((p, i) => {
    if (p.from === undefined) return;
    const source = points.slice(i + 1).find((q) => q.lane === p.from);
    if (!source) return;
    if (p.lane !== 0) {
      // Branch off: starts on the older commit of the source lane, bends into this lane.
      paths.push({
        d: `M${source.x},${source.y} C${source.x},${p.y + 30} ${p.x},${source.y - 10} ${p.x},${p.y}`,
        lane: p.lane,
        bottom: source.y,
        top: p.y,
      });
    } else {
      // Merge into main: coloured as the lane being merged.
      paths.push({
        d: `M${source.x},${source.y} C${source.x},${p.y + 20} ${p.x},${source.y - 20} ${p.x},${p.y}`,
        lane: source.lane,
        bottom: source.y,
        top: p.y,
      });
    }
  });

  return paths;
}

/**
 * The y (from the graph top) above which nothing is drawn yet. The graph reads bottom (oldest) to
 * top (newest), so it fills upward. Progress runs from the graph top entering at 90% of the
 * viewport to reaching 25%, so the newest commits finish drawing while they are still on screen.
 */
export function revealCutoff(
  graphTop: number,
  graphHeight: number,
  viewportHeight: number,
  revealAll = false,
): number {
  if (revealAll || graphHeight <= 0) return 0;
  const progress = Math.max(
    0,
    Math.min(1, (viewportHeight * 0.9 - graphTop) / (viewportHeight * 0.65)),
  );
  return graphHeight - progress * graphHeight;
}

/** Fraction (0..1) of a path, measured from its oldest end, that lies below the cutoff. */
export function pathProgress(path: Pick<GraphPath, 'bottom' | 'top'>, cutoff: number): number {
  const span = Math.max(1, path.bottom - path.top);
  return Math.max(0, Math.min(1, (path.bottom - cutoff) / span));
}

/** A commit dot lights up once the cutoff has passed it (4px slack matches the mockup). */
export function isCommitLit(dotY: number, cutoff: number): boolean {
  return dotY >= cutoff - 4;
}

/** Reads a lane number from a `data-*` attribute; anything else (missing, "7", "x") is undefined. */
export function parseLane(value: string | undefined): Lane | undefined {
  return LANES.find((lane) => String(lane) === value);
}
