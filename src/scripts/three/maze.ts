import {
  BoxGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  PCFShadowMap,
  Quaternion,
  Raycaster,
  Scene,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';
import type { Lang } from '../../i18n/utils';
import {
  MAZE_START,
  cellAt,
  cellIndex,
  findPath,
  generateMaze,
  isOpen,
  type Algorithm,
  type Cell,
  type Maze,
  type SearchResult,
} from '../../lib/maze';
import { formatMazeStat, type MazeLabels } from '../../lib/mazeLabels';
import { cssValue } from './css';
import { disposeScene } from './dispose';

export { parseMazeLabels } from '../../lib/mazeLabels';

export interface MazeOptions {
  lang: Lang;
  labels: MazeLabels;
  /** Element holding the algorithm buttons, the "new maze" button and the stats line. */
  controls: HTMLElement;
}

type Phase = 'gen' | 'search' | 'walk' | 'idle';

/** Per-cell display state; indexes `colors.cells`. */
const FLOOR = 0;
const FRONTIER = 1;
const SEEN = 2;
const ROUTE = 3;

const WALL_HEIGHT = 0.7;
const FLOOR_HEIGHT = 0.1;
const GRID = { desktop: 21, mobile: 15 };
/** Seconds without activity before the scene picks a random goal on its own. */
const IDLE_SECONDS = 4;
const ALGORITHMS: readonly Algorithm[] = ['bfs', 'dfs', 'astar'];
const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Colours that are not design tokens, per theme (the path, ball and flag read tokens instead). */
const PALETTE = {
  light: {
    wall: '#2B2822',
    floor: '#F8F3EA',
    frontier: '#F3D9B8',
    seen: '#F4B79F',
    pole: '#1D1B16',
  },
  dark: {
    wall: '#CFC7B8',
    floor: '#2A282F',
    frontier: '#5A4A3C',
    seen: '#7A3A27',
    pole: '#1D1B16',
  },
};

function findEl<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Maze markup is missing "${selector}"`);
  return el;
}

/**
 * Builds the 3D maze into `container`: DFS carving, then BFS / DFS / A* animated over it (the
 * algorithms live in lib/maze.ts; this only draws). Returns a function that tears it all down.
 * Throws when WebGL is not available (the caller then hides the stage).
 */
export function mountMaze(container: HTMLElement, options: MazeOptions): () => void {
  const { lang, labels, controls } = options;
  const algoButtons = [...controls.querySelectorAll<HTMLButtonElement>('[data-maze-algo]')];
  const regenButton = findEl<HTMLButtonElement>(controls, '[data-maze-regen]');
  const busyEl = findEl<HTMLElement>(controls, '[data-maze-busy]');
  const statEl = findEl<HTMLElement>(controls, '[data-maze-stat]');

  const abort = new AbortController();
  const { signal } = abort;

  const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const mobileQuery = matchMedia('(max-width: 860px)');
  let reduce = reduceQuery.matches;
  let mobile = mobileQuery.matches;
  // Fixed at mount: a resize across the breakpoint keeps the grid and only changes the quality.
  const N = mobile ? GRID.mobile : GRID.desktop;
  const cellCount = N * N;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'absolute inset-0 block size-full cursor-crosshair touch-pan-y';
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  container.append(canvas);

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, -100, 200);

  // ---- lights -------------------------------------------------------------------------------
  const hemi = new HemisphereLight(0xffffff, 0x8a8170, 1.6);
  scene.add(hemi);
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.position.set(-12, 24, 8);
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
  scene.add(sun);

  // ---- meshes -------------------------------------------------------------------------------
  const cellGeometry = new BoxGeometry(1, 1, 1);
  cellGeometry.translate(0, 0.5, 0);
  const cells = new InstancedMesh(
    cellGeometry,
    new MeshStandardMaterial({ roughness: 0.85 }),
    cellCount,
  );
  cells.castShadow = cells.receiveShadow = true;
  // Instances sit all over the board; the default bounding sphere would be computed too early.
  cells.frustumCulled = false;
  cells.setColorAt(0, new Color());
  scene.add(cells);

  const ball = new Mesh(
    new SphereGeometry(0.36, 24, 16),
    new MeshStandardMaterial({ roughness: 0.35 }),
  );
  ball.castShadow = true;
  scene.add(ball);

  const flag = new Group();
  scene.add(flag);
  const pole = new Mesh(new BoxGeometry(0.06, 1.2, 0.06), new MeshStandardMaterial());
  pole.position.set(0, 0.6, 0);
  const cloth = new Mesh(new BoxGeometry(0.5, 0.32, 0.04), new MeshStandardMaterial());
  cloth.position.set(0.27, 1.02, 0);
  for (const part of [pole, cloth]) {
    part.castShadow = true;
    flag.add(part);
  }
  const poleMaterial = pole.material;
  const clothMaterial = cloth.material;

  // ---- theme --------------------------------------------------------------------------------
  const colors = {
    wall: new Color(),
    cells: [new Color(), new Color(), new Color(), new Color()],
  };
  const paint = () => {
    const dark = document.documentElement.classList.contains('dark');
    const palette = dark ? PALETTE.dark : PALETTE.light;
    colors.wall.set(palette.wall);
    colors.cells[FLOOR]?.set(palette.floor);
    colors.cells[FRONTIER]?.set(palette.frontier);
    colors.cells[SEEN]?.set(palette.seen);
    const accent = cssValue('--color-accent', dark ? '#F06A43' : '#E2552F');
    colors.cells[ROUTE]?.set(accent);
    clothMaterial.color.set(accent);
    poleMaterial.color.set(cssValue('--color-ink', palette.pole));
    ball.material.color.set(cssValue('--color-mustard', dark ? '#E3B54A' : '#D9A93B'));
    hemi.intensity = dark ? 0.9 : 1.6;
    sun.intensity = dark ? 1.1 : 2.2;
    requestRender();
  };

  // ---- quality (depends on the viewport) -----------------------------------------------------
  const applyQuality = () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
    const shadows = !mobile;
    if (renderer.shadowMap.enabled !== shadows) {
      renderer.shadowMap.enabled = shadows;
      // Materials compile differently with and without shadows.
      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        const materials: Material[] = Array.isArray(object.material)
          ? object.material
          : [object.material];
        for (const material of materials) material.needsUpdate = true;
      });
    }
    sun.castShadow = shadows;
  };
  renderer.shadowMap.type = PCFShadowMap;

  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    // Tall stages fit by width (as the mockup); wide ones by height, but never narrower than the board's diagonal.
    const half = aspect < 1 ? N * 1.05 : Math.max(N * 0.66, (N * 0.75) / aspect);
    Object.assign(camera, {
      left: -half * aspect,
      right: half * aspect,
      top: half,
      bottom: -half,
    });
    camera.updateProjectionMatrix();
  };

  // ---- maze state ---------------------------------------------------------------------------
  let maze: Maze = generateMaze(N, 0);
  /** What is drawn as open while the maze is still being carved. */
  const shownWalls = new Uint8Array(cellCount).fill(1);
  const cellState = new Uint8Array(cellCount);
  const heights = new Float32Array(cellCount);
  let phase: Phase = 'gen';
  let algorithm: Algorithm = 'astar';
  let carvedShown = 0;
  let result: SearchResult = { visited: [], path: [] };
  let visitedShown = 0;
  let runStart: Cell = MAZE_START;
  let ballCell: Cell = MAZE_START;
  let goal: Cell = { x: N - 2, y: N - 2 };
  let walkIndex = 0;
  let idleTime = 0;
  /** Whether the next finished run is announced by the stats live region. */
  let announceNext = false;
  let genBudget = 0;
  let searchBudget = 0;

  const algoName = () => labels.algos[algorithm];

  const setBusy = (text: string) => {
    busyEl.textContent = text;
    busyEl.hidden = text === '';
  };

  const syncAlgoButtons = () => {
    for (const button of algoButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.mazeAlgo === algorithm));
    }
  };

  const revealCarved = (upTo: number) => {
    while (carvedShown < Math.min(upTo, maze.carved.length)) {
      const cell = maze.carved[carvedShown++] as Cell;
      shownWalls[cellIndex(N, cell)] = 0;
    }
  };

  const revealVisited = (upTo: number) => {
    while (visitedShown < Math.min(upTo, result.visited.length)) {
      const cell = result.visited[visitedShown++] as Cell;
      cellState[cellIndex(N, cell)] = SEEN;
      // Neighbours the algorithm has now discovered but not yet examined.
      for (const [dx, dy] of STEPS) {
        const next = { x: cell.x + dx, y: cell.y + dy };
        if (!isOpen(maze, next)) continue;
        const index = cellIndex(N, next);
        if (cellState[index] === FLOOR) cellState[index] = FRONTIER;
      }
    }
  };

  /** The cell the ball is on right now (it may be partway along its path). */
  const currentCell = (): Cell => {
    if (phase !== 'walk') return ballCell;
    return result.path[Math.round(walkIndex)] ?? ballCell;
  };

  const finishSearch = () => {
    for (const cell of result.path) cellState[cellIndex(N, cell)] = ROUTE;
    setBusy('');
    statEl.setAttribute('aria-live', announceNext ? 'polite' : 'off');
    if (result.path.length === 0) {
      statEl.textContent = labels.noPath;
      phase = 'idle';
    } else {
      const parts = formatMazeStat(
        labels.stat,
        { algo: algoName(), visited: result.visited.length, steps: result.path.length - 1 },
        lang,
      );
      statEl.replaceChildren(
        ...parts.map((part) => {
          if (!part.strong) return document.createTextNode(part.text);
          const strong = document.createElement('b');
          strong.textContent = part.text;
          return strong;
        }),
      );
      walkIndex = 0;
      if (reduce) {
        ballCell = result.path[result.path.length - 1] as Cell;
        phase = 'idle';
      } else {
        phase = 'walk';
      }
    }
    idleTime = 0;
    announceNext = false;
  };

  const startSearch = (from: Cell, announce: boolean) => {
    runStart = ballCell = from;
    announceNext = announce;
    cellState.fill(FLOOR);
    result = findPath(algorithm, maze, from, goal);
    visitedShown = 0;
    searchBudget = 0;
    statEl.textContent = '';
    setBusy(labels.searching.replace('{algo}', algoName()));
    phase = 'search';
    if (reduce) {
      revealVisited(result.visited.length);
      finishSearch();
    }
  };

  const newMaze = (announce: boolean) => {
    maze = generateMaze(N, Math.floor(Math.random() * 2 ** 32));
    shownWalls.fill(1);
    cellState.fill(FLOOR);
    carvedShown = 0;
    genBudget = 0;
    runStart = ballCell = MAZE_START;
    goal = { x: N - 2, y: N - 2 };
    announceNext = announce;
    result = { visited: [], path: [] };
    statEl.textContent = '';
    setBusy(labels.generating);
    phase = 'gen';
    if (reduce) {
      revealCarved(maze.carved.length);
      startSearch(MAZE_START, announce);
    }
  };

  /** Finishes whatever is animating at once (reduced motion switched on mid-run). */
  const settle = () => {
    if (phase === 'gen') {
      revealCarved(maze.carved.length);
      startSearch(MAZE_START, announceNext);
    } else if (phase === 'search') {
      revealVisited(result.visited.length);
      finishSearch();
    } else if (phase === 'walk') {
      ballCell = result.path[result.path.length - 1] as Cell;
      phase = 'idle';
      idleTime = 0;
    }
  };

  // ---- interaction --------------------------------------------------------------------------
  for (const button of algoButtons) {
    button.addEventListener(
      'click',
      () => {
        const picked = ALGORITHMS.find((candidate) => candidate === button.dataset.mazeAlgo);
        if (!picked) return;
        algorithm = picked;
        syncAlgoButtons();
        // The ball ends every run on the goal, so rerun from where that run began.
        if (phase !== 'gen') startSearch(runStart, true);
        requestRender();
      },
      { signal },
    );
  }
  regenButton.addEventListener(
    'click',
    () => {
      newMaze(true);
      requestRender();
    },
    { signal },
  );

  const raycaster = new Raycaster();
  const pointer = new Vector2();
  canvas.addEventListener(
    'click',
    (event) => {
      if (phase === 'gen') return;
      const rect = canvas.getBoundingClientRect();
      pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const index = raycaster.intersectObject(cells)[0]?.instanceId;
      if (index === undefined || maze.walls[index] !== 0) return;
      const target = cellAt(N, index);
      const from = currentCell();
      if (target.x === from.x && target.y === from.y) return;
      goal = target;
      startSearch(from, true);
      requestRender();
    },
    { signal },
  );

  // ---- render loop --------------------------------------------------------------------------
  const matrix = new Matrix4();
  const rotation = new Quaternion();
  const position = new Vector3();
  const scale = new Vector3();
  const color = new Color();
  const worldX = (cell: Cell) => cell.x - N / 2 + 0.5;
  const worldZ = (cell: Cell) => cell.y - N / 2 + 0.5;

  let inView = true;
  let rafId = 0;
  let lastTime = 0;
  let elapsed = 0;

  const step = (dt: number) => {
    const frames = dt * 60;
    // Frame-rate independent version of the mockup's per-frame `x += (target - x) * rate`.
    const ease = (rate: number) => (reduce ? 1 : 1 - Math.pow(1 - rate, frames));
    elapsed += dt;

    if (phase === 'gen') {
      genBudget += frames * (mobile ? 3 : 5);
      const count = Math.floor(genBudget);
      genBudget -= count;
      revealCarved(carvedShown + count);
      if (carvedShown >= maze.carved.length) startSearch(MAZE_START, announceNext);
    } else if (phase === 'search') {
      searchBudget += frames * (algorithm === 'dfs' ? 2 : 3);
      const count = Math.floor(searchBudget);
      searchBudget -= count;
      revealVisited(visitedShown + count);
      if (visitedShown >= result.visited.length) finishSearch();
    } else if (phase === 'walk') {
      walkIndex += 0.18 * frames;
      if (walkIndex >= result.path.length - 1) {
        ballCell = result.path[result.path.length - 1] as Cell;
        phase = 'idle';
        idleTime = 0;
      }
    } else if (!reduce) {
      idleTime += dt;
      if (idleTime > IDLE_SECONDS) {
        // Keep the maze alive: pick a random goal for the ball.
        let next: Cell = ballCell;
        for (let tries = 0; tries < 20 && next === ballCell; tries++) {
          const candidate = maze.carved[Math.floor(Math.random() * maze.carved.length)] as Cell;
          if (candidate.x !== ballCell.x || candidate.y !== ballCell.y) next = candidate;
        }
        if (next !== ballCell) {
          goal = next;
          startSearch(ballCell, false);
        } else {
          idleTime = 0;
        }
      }
    }

    const heightEase = ease(0.18);
    for (let i = 0; i < cellCount; i++) {
      const wall = shownWalls[i] === 1;
      const target = wall ? WALL_HEIGHT : FLOOR_HEIGHT;
      const height = (heights[i] as number) + (target - (heights[i] as number)) * heightEase;
      heights[i] = height;
      position.set((i % N) - N / 2 + 0.5, 0, Math.floor(i / N) - N / 2 + 0.5);
      scale.set(0.96, height, 0.96);
      matrix.compose(position, rotation, scale);
      cells.setMatrixAt(i, matrix);
      cells.setColorAt(i, wall ? colors.wall : (colors.cells[cellState[i] as number] ?? color));
    }
    cells.instanceMatrix.needsUpdate = true;
    if (cells.instanceColor) cells.instanceColor.needsUpdate = true;

    // The ball rolls along the path (with a small hop per cell), otherwise it rests.
    if (phase === 'walk') {
      const k = Math.floor(walkIndex);
      const f = walkIndex - k;
      const a = result.path[k] as Cell;
      const b = result.path[Math.min(k + 1, result.path.length - 1)] as Cell;
      ball.position.set(
        worldX(a) + (worldX(b) - worldX(a)) * f,
        0.5 + Math.abs(Math.sin(walkIndex * Math.PI)) * 0.12,
        worldZ(a) + (worldZ(b) - worldZ(a)) * f,
      );
    } else {
      ball.position.set(worldX(ballCell), 0.5, worldZ(ballCell));
    }
    flag.position.set(worldX(goal), FLOOR_HEIGHT, worldZ(goal));
    cloth.rotation.y = reduce ? 0 : Math.sin(elapsed * 4) * 0.3;

    const angle = Math.PI / 4 + (reduce ? 0 : Math.sin(elapsed * 0.12) * 0.25);
    camera.position.set(Math.cos(angle) * 30, 34, Math.sin(angle) * 30);
    camera.lookAt(0, 0, 0);
  };

  const shouldAnimate = () => !reduce && inView && document.visibilityState === 'visible';

  const frame = (now: number) => {
    rafId = 0;
    const dt = lastTime === 0 ? 1 / 60 : Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    step(dt);
    renderer.render(scene, camera);
    if (shouldAnimate()) rafId = requestAnimationFrame(frame);
    else lastTime = 0;
  };

  /**
   * Draws one frame; while the maze is visible (and motion allowed) the loop keeps itself going.
   * With reduced motion this is the only way anything is drawn.
   */
  function requestRender() {
    if (rafId === 0) rafId = requestAnimationFrame(frame);
  }

  // ---- observers ----------------------------------------------------------------------------
  const visibility = new IntersectionObserver(
    ([entry]) => {
      inView = entry?.isIntersecting ?? false;
      if (inView) requestRender();
    },
    { rootMargin: '100px' },
  );
  visibility.observe(container);
  const resizeObserver = new ResizeObserver(() => {
    resize();
    requestRender();
  });
  resizeObserver.observe(container);
  document.addEventListener('visibilitychange', requestRender, { signal });
  window.addEventListener('themechange', paint, { signal });
  reduceQuery.addEventListener(
    'change',
    () => {
      reduce = reduceQuery.matches;
      if (reduce) settle();
      requestRender();
    },
    { signal },
  );
  mobileQuery.addEventListener(
    'change',
    () => {
      mobile = mobileQuery.matches;
      applyQuality();
      resize();
      requestRender();
    },
    { signal },
  );
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault(), { signal });
  canvas.addEventListener('webglcontextrestored', requestRender, { signal });

  // ---- start --------------------------------------------------------------------------------
  applyQuality();
  resize();
  paint();
  syncAlgoButtons();
  newMaze(false);
  requestRender();

  return () => {
    abort.abort();
    cancelAnimationFrame(rafId);
    rafId = 0;
    visibility.disconnect();
    resizeObserver.disconnect();
    disposeScene(scene);
    sun.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
