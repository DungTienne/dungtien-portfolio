/** Pure maze generation and path finding. The 3D scene (scripts/three/maze.ts) only draws these results. */

export interface Cell {
  readonly x: number;
  readonly y: number;
}

export interface Maze {
  /** Side length in cells; always odd so walls and passages alternate. */
  size: number;
  /** Row-major (`y * size + x`); 1 is a wall, 0 is open. */
  walls: Uint8Array;
  /** Cells in the order they were opened (start cell first); drives the build animation. */
  carved: Cell[];
}

export type Algorithm = 'bfs' | 'dfs' | 'astar';

export interface SearchResult {
  /** Cells in the order the algorithm examined them (the goal is last when it was reached). */
  visited: Cell[];
  /** Start to goal inclusive; empty when the goal cannot be reached. */
  path: Cell[];
}

/** Where every maze starts; the carver begins here and the ball is placed here. */
export const MAZE_START: Cell = { x: 1, y: 1 };

const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** mulberry32: tiny seeded PRNG so mazes (and their tests) are reproducible. Returns [0, 1). */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cellIndex(size: number, cell: Cell): number {
  return cell.y * size + cell.x;
}

export function cellAt(size: number, index: number): Cell {
  return { x: index % size, y: Math.floor(index / size) };
}

export function isOpen(maze: Maze, cell: Cell): boolean {
  const { x, y } = cell;
  if (x < 0 || y < 0 || x >= maze.size || y >= maze.size) return false;
  return maze.walls[cellIndex(maze.size, cell)] === 0;
}

/**
 * Builds a maze with the recursive backtracker (DFS carving), then knocks out a few extra walls so
 * there are loops and several routes: that is what makes BFS, DFS and A* visibly different.
 */
export function generateMaze(size: number, seed: number): Maze {
  if (!Number.isInteger(size) || size < 5 || size % 2 === 0) {
    throw new RangeError(`Maze size must be an odd integer of at least 5, got ${size}`);
  }
  const rng = createRng(seed);
  const walls = new Uint8Array(size * size).fill(1);
  const carved: Cell[] = [];
  const open = (x: number, y: number) => {
    walls[y * size + x] = 0;
    carved.push({ x, y });
  };

  open(MAZE_START.x, MAZE_START.y);
  const stack: Cell[] = [MAZE_START];
  while (stack.length > 0) {
    const { x, y } = stack[stack.length - 1] as Cell;
    // Two steps away (over a wall) and still uncarved.
    const options = NEIGHBOURS.map(([dx, dy]) => ({ x: x + dx * 2, y: y + dy * 2, dx, dy })).filter(
      (next) =>
        next.x > 0 &&
        next.y > 0 &&
        next.x < size - 1 &&
        next.y < size - 1 &&
        walls[next.y * size + next.x] === 1,
    );
    const pick = options[Math.floor(rng() * options.length)];
    if (!pick) {
      stack.pop();
      continue;
    }
    open(x + pick.dx, y + pick.dy);
    open(pick.x, pick.y);
    stack.push({ x: pick.x, y: pick.y });
  }

  // A wall with exactly one odd coordinate sits between two passages, so opening it adds a loop.
  for (let attempt = 0; attempt < size; attempt++) {
    const x = 1 + Math.floor(rng() * (size - 2));
    const y = 1 + Math.floor(rng() * (size - 2));
    if (walls[y * size + x] === 1 && x % 2 !== y % 2) open(x, y);
  }

  return { size, walls, carved };
}

function openNeighbours(maze: Maze, index: number): number[] {
  const { size } = maze;
  const x = index % size;
  const y = Math.floor(index / size);
  const result: number[] = [];
  for (const [dx, dy] of NEIGHBOURS) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
    if (maze.walls[ny * size + nx] === 0) result.push(ny * size + nx);
  }
  return result;
}

function toResult(maze: Maze, visited: number[], parent: Int32Array, goal: number): SearchResult {
  const cells = visited.map((index) => cellAt(maze.size, index));
  if (parent[goal] === -1) return { visited: cells, path: [] };
  const path: Cell[] = [];
  let current = goal;
  // The start is its own parent.
  while (parent[current] !== current) {
    path.push(cellAt(maze.size, current));
    current = parent[current] as number;
  }
  path.push(cellAt(maze.size, current));
  path.reverse();
  return { visited: cells, path };
}

/** Cost of a cell no route has reached yet (fits Int32Array). */
const UNREACHED = 0x7fffffff;

const NOTHING: SearchResult = { visited: [], path: [] };

function endpoints(maze: Maze, start: Cell, goal: Cell): [number, number] | null {
  if (!isOpen(maze, start) || !isOpen(maze, goal)) return null;
  return [cellIndex(maze.size, start), cellIndex(maze.size, goal)];
}

/** Breadth-first search: expands in rings, so the path it finds is a shortest one. */
export function bfs(maze: Maze, start: Cell, goal: Cell): SearchResult {
  const ends = endpoints(maze, start, goal);
  if (!ends) return { ...NOTHING };
  const [from, to] = ends;
  const parent = new Int32Array(maze.size * maze.size).fill(-1);
  parent[from] = from;
  const queue = [from];
  const visited: number[] = [];
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head] as number;
    visited.push(current);
    if (current === to) break;
    for (const next of openNeighbours(maze, current)) {
      if (parent[next] !== -1) continue;
      parent[next] = current;
      queue.push(next);
    }
  }
  return toResult(maze, visited, parent, to);
}

/** Depth-first search: dives down one corridor at a time; the path is valid but rarely shortest. */
export function dfs(maze: Maze, start: Cell, goal: Cell): SearchResult {
  const ends = endpoints(maze, start, goal);
  if (!ends) return { ...NOTHING };
  const [from, to] = ends;
  const parent = new Int32Array(maze.size * maze.size).fill(-1);
  parent[from] = from;
  const stack = [from];
  const visited: number[] = [];
  while (stack.length > 0) {
    const current = stack.pop() as number;
    visited.push(current);
    if (current === to) break;
    for (const next of openNeighbours(maze, current)) {
      if (parent[next] !== -1) continue;
      parent[next] = current;
      stack.push(next);
    }
  }
  return toResult(maze, visited, parent, to);
}

/**
 * A* with the Manhattan distance, which never overestimates on a 4-connected grid, so the path is
 * shortest like BFS but it examines far fewer cells. Ties prefer the cell closer to the goal.
 */
export function aStar(maze: Maze, start: Cell, goal: Cell): SearchResult {
  const ends = endpoints(maze, start, goal);
  if (!ends) return { ...NOTHING };
  const [from, to] = ends;
  const { size } = maze;
  const heuristic = (index: number) =>
    Math.abs((index % size) - goal.x) + Math.abs(Math.floor(index / size) - goal.y);

  const parent = new Int32Array(size * size).fill(-1);
  const cost = new Int32Array(size * size).fill(UNREACHED);
  const closed = new Uint8Array(size * size);
  parent[from] = from;
  cost[from] = 0;
  // Grids are small, so a linear scan for the best entry beats a heap in clarity.
  const open: { index: number; f: number; h: number }[] = [
    { index: from, f: heuristic(from), h: heuristic(from) },
  ];
  const visited: number[] = [];

  while (open.length > 0) {
    let best = 0;
    for (let i = 1; i < open.length; i++) {
      const a = open[i] as (typeof open)[number];
      const b = open[best] as (typeof open)[number];
      if (a.f < b.f || (a.f === b.f && a.h < b.h)) best = i;
    }
    const { index: current } = open.splice(best, 1)[0] as (typeof open)[number];
    if (closed[current] === 1) continue;
    closed[current] = 1;
    visited.push(current);
    if (current === to) break;
    for (const next of openNeighbours(maze, current)) {
      const nextCost = (cost[current] as number) + 1;
      if (nextCost >= (cost[next] as number)) continue;
      cost[next] = nextCost;
      parent[next] = current;
      const h = heuristic(next);
      open.push({ index: next, f: nextCost + h, h });
    }
  }
  return toResult(maze, visited, parent, to);
}

export function findPath(algorithm: Algorithm, maze: Maze, start: Cell, goal: Cell): SearchResult {
  if (algorithm === 'bfs') return bfs(maze, start, goal);
  if (algorithm === 'dfs') return dfs(maze, start, goal);
  return aStar(maze, start, goal);
}
