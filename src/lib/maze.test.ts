import { describe, expect, it } from 'vitest';
import {
  MAZE_START,
  aStar,
  bfs,
  cellAt,
  cellIndex,
  createRng,
  dfs,
  findPath,
  generateMaze,
  isOpen,
  type Cell,
  type Maze,
} from './maze';

const SIZES = [9, 15, 21];
const SEEDS = [1, 2, 3, 7, 42, 99, 12345, 987654321];

function openCells(maze: Maze): Cell[] {
  const cells: Cell[] = [];
  for (let i = 0; i < maze.walls.length; i++) {
    if (maze.walls[i] === 0) cells.push(cellAt(maze.size, i));
  }
  return cells;
}

/** Cells reachable from `from` by a plain flood fill (independent of the code under test). */
function reachable(maze: Maze, from: Cell): Set<number> {
  const seen = new Set<number>([cellIndex(maze.size, from)]);
  const queue = [from];
  while (queue.length > 0) {
    const cell = queue.pop() as Cell;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const next = { x: cell.x + dx, y: cell.y + dy };
      const key = cellIndex(maze.size, next);
      if (isOpen(maze, next) && !seen.has(key)) {
        seen.add(key);
        queue.push(next);
      }
    }
  }
  return seen;
}

function expectValidPath(maze: Maze, path: Cell[], start: Cell, goal: Cell) {
  expect(path[0]).toEqual(start);
  expect(path[path.length - 1]).toEqual(goal);
  for (const cell of path) expect(isOpen(maze, cell)).toBe(true);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1] as Cell;
    const b = path[i] as Cell;
    expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y)).toBe(1);
  }
}

/** Maze from ascii rows: `#` wall, anything else open. */
function parse(rows: string[]): Maze {
  const size = rows.length;
  const walls = new Uint8Array(size * size);
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      walls[y * size + x] = char === '#' ? 1 : 0;
    });
  });
  return { size, walls, carved: [] };
}

describe('createRng', () => {
  it('is deterministic and stays in [0, 1)', () => {
    const a = createRng(5);
    const b = createRng(5);
    for (let i = 0; i < 100; i++) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('differs between seeds', () => {
    expect(createRng(1)()).not.toBe(createRng(2)());
  });
});

describe('generateMaze', () => {
  it('is reproducible for a seed and varies between seeds', () => {
    expect(generateMaze(21, 4).walls).toEqual(generateMaze(21, 4).walls);
    expect(generateMaze(21, 4).walls).not.toEqual(generateMaze(21, 5).walls);
  });

  it.each(SIZES)('keeps the border walled and every passage cell open (size %i)', (size) => {
    for (const seed of SEEDS) {
      const maze = generateMaze(size, seed);
      for (let i = 0; i < size; i++) {
        expect(isOpen(maze, { x: i, y: 0 })).toBe(false);
        expect(isOpen(maze, { x: i, y: size - 1 })).toBe(false);
        expect(isOpen(maze, { x: 0, y: i })).toBe(false);
        expect(isOpen(maze, { x: size - 1, y: i })).toBe(false);
      }
      for (let y = 1; y < size; y += 2) {
        for (let x = 1; x < size; x += 2) expect(isOpen(maze, { x, y })).toBe(true);
      }
    }
  });

  it.each(SIZES)('connects every open cell to the start (size %i)', (size) => {
    for (const seed of SEEDS) {
      const maze = generateMaze(size, seed);
      const all = openCells(maze);
      expect(reachable(maze, MAZE_START).size).toBe(all.length);
    }
  });

  it('lists each open cell once in carve order, starting at the start cell', () => {
    const maze = generateMaze(21, 8);
    expect(maze.carved[0]).toEqual(MAZE_START);
    expect(maze.carved).toHaveLength(openCells(maze).length);
    expect(new Set(maze.carved.map((cell) => cellIndex(maze.size, cell))).size).toBe(
      maze.carved.length,
    );
  });

  it('has loops (more open cells than a spanning tree needs)', () => {
    // A perfect maze of n passage cells has n - 1 connecting walls opened; extras add more.
    const maze = generateMaze(21, 3);
    const passages = (Math.floor(21 / 2) + 1 - 1) ** 2;
    expect(openCells(maze).length).toBeGreaterThan(passages * 2 - 1);
  });

  it('rejects even or tiny sizes', () => {
    expect(() => generateMaze(20, 1)).toThrow(RangeError);
    expect(() => generateMaze(3, 1)).toThrow(RangeError);
    expect(() => generateMaze(7.5, 1)).toThrow(RangeError);
  });
});

describe('path finding', () => {
  const samples = SEEDS.flatMap((seed) =>
    [15, 21].map((size) => {
      const maze = generateMaze(size, seed);
      const rng = createRng(seed + 1000);
      const open = openCells(maze);
      const goal = open[Math.floor(rng() * open.length)] as Cell;
      return { maze, goal, label: `size ${size} seed ${seed}` };
    }),
  );

  it.each(samples)('BFS finds a valid path ($label)', ({ maze, goal }) => {
    const result = bfs(maze, MAZE_START, goal);
    expectValidPath(maze, result.path, MAZE_START, goal);
    expect(result.visited[0]).toEqual(MAZE_START);
    expect(result.visited[result.visited.length - 1]).toEqual(goal);
  });

  it.each(samples)('DFS finds a valid path ($label)', ({ maze, goal }) => {
    const result = dfs(maze, MAZE_START, goal);
    expectValidPath(maze, result.path, MAZE_START, goal);
    expect(result.visited[0]).toEqual(MAZE_START);
  });

  it.each(samples)('A* finds a valid path ($label)', ({ maze, goal }) => {
    const result = aStar(maze, MAZE_START, goal);
    expectValidPath(maze, result.path, MAZE_START, goal);
  });

  it.each(samples)('BFS and A* find the same shortest length ($label)', ({ maze, goal }) => {
    const shortest = bfs(maze, MAZE_START, goal).path.length;
    expect(aStar(maze, MAZE_START, goal).path).toHaveLength(shortest);
    expect(dfs(maze, MAZE_START, goal).path.length).toBeGreaterThanOrEqual(shortest);
  });

  it.each(samples)('A* examines no more cells than BFS ($label)', ({ maze, goal }) => {
    expect(aStar(maze, MAZE_START, goal).visited.length).toBeLessThanOrEqual(
      bfs(maze, MAZE_START, goal).visited.length,
    );
  });

  it('never examines a cell twice', () => {
    const maze = generateMaze(21, 11);
    const goal = { x: 19, y: 19 };
    for (const algorithm of ['bfs', 'dfs', 'astar'] as const) {
      const { visited } = findPath(algorithm, maze, MAZE_START, goal);
      expect(new Set(visited.map((cell) => cellIndex(maze.size, cell))).size).toBe(visited.length);
    }
  });

  it('works from a start other than the corner', () => {
    const maze = generateMaze(21, 6);
    const start = { x: 11, y: 5 };
    const goal = { x: 3, y: 17 };
    for (const algorithm of ['bfs', 'dfs', 'astar'] as const) {
      expectValidPath(maze, findPath(algorithm, maze, start, goal).path, start, goal);
    }
  });

  it('returns a one-cell path when start is the goal', () => {
    const maze = generateMaze(9, 1);
    for (const algorithm of ['bfs', 'dfs', 'astar'] as const) {
      const result = findPath(algorithm, maze, MAZE_START, MAZE_START);
      expect(result.path).toEqual([MAZE_START]);
      expect(result.visited).toEqual([MAZE_START]);
    }
  });

  it('returns an empty path for an unreachable goal', () => {
    const maze = parse([
      '#######',
      '#..#..#',
      '#..#..#',
      '#..#..#',
      '#######',
      '#######',
      '#######',
    ]);
    const goal = { x: 5, y: 2 };
    for (const algorithm of ['bfs', 'dfs', 'astar'] as const) {
      const result = findPath(algorithm, maze, { x: 1, y: 1 }, goal);
      expect(result.path).toEqual([]);
      // It still explored everything on the start's side.
      expect(result.visited).toHaveLength(6);
    }
  });

  it('returns nothing when an endpoint is a wall or outside the grid', () => {
    const maze = generateMaze(9, 2);
    for (const algorithm of ['bfs', 'dfs', 'astar'] as const) {
      expect(findPath(algorithm, maze, MAZE_START, { x: 0, y: 0 })).toEqual({
        visited: [],
        path: [],
      });
      expect(findPath(algorithm, maze, { x: -1, y: 1 }, { x: 3, y: 3 })).toEqual({
        visited: [],
        path: [],
      });
    }
  });
});
