import {
  BoxGeometry,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  FrontSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OrthographicCamera,
  PCFShadowMap,
  PlaneGeometry,
  PointLight,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';
import {
  ROOM_PARTY_EVENT,
  collectTextureText,
  type RoomCard,
  type RoomData,
} from '../../lib/roomData';
import { cssValue } from './css';
import { disposeScene } from './dispose';
import {
  textureFontSpecs,
  TYPING_CYCLE,
  createBoardTexture,
  createBoxTexture,
  createPhoneTexture,
  createScreenTexture,
} from './textures';

export { parseRoomData } from '../../lib/roomData';

type HotspotKey = 'monitor' | 'phone' | 'products' | 'board' | 'plane';

interface Hotspot {
  key: HotspotKey;
  object: Object3D;
  card: RoomCard;
  baseY: number;
  /** Shelf boxes slide out along x instead of lifting. */
  slides: boolean;
}

type ThemeToken = 'accent' | 'olive' | 'mustard';

/** Scene colours that map to a design token follow the page theme; the rest are fixed. */
const TOKENS: Record<ThemeToken, { css: string; fallback: string }> = {
  accent: { css: '--color-accent', fallback: '#E2552F' },
  olive: { css: '--color-olive', fallback: '#5E6838' },
  mustard: { css: '--color-mustard', fallback: '#D9A93B' },
};

const SCENE = {
  wall2: '#D9C9AC',
  desk: '#3B2F25',
  ink: '#1D1B16',
  cream: '#F6F0E3',
  // Fallbacks for --color-room-wall / --color-room-floor.
  wall: '#EADFC9',
  floor: '#B4875A',
};

const SHELF_X = -5.55;
const SHELF_X_ACTIVE = -5.0;
/** Shelf length fits this many boxes. */
const MAX_BOXES = 3;
/** World units visible from the camera's centre to its top edge. */
const VIEW_HALF_HEIGHT = 9;
const FOCUS_ZOOM = { desktop: 2.2, mobile: 1.4 };
const BASE_ZOOM = { desktop: 0.88, mobile: 0.6 };
/** On-screen size of the whole room at zoom 1, in frustum units (measured from the render). */
const ROOM_SPAN = { width: 17.5, height: 17.2 };
// Desktop looks at the room's centre and shifts it on screen (see `targetShift`): the room's right
// edge mirrors the hero text's left margin at any aspect ratio (a fixed world offset did not).
const HOME = { desktop: new Vector3(0, 3.6, 0), mobile: new Vector3(-1.2, 3.5, 0) };
/** Minimum gap (px) between the hero text and the room. */
const COPY_GAP = 32;
/** Typing animation value that shows the whole code (used for reduced motion). */
const FULL_CODE = 9999;

// Party mode (DevTools console egg): the desk lamp flashes through these colours, one per beat.
const LAMP_COLOR = 0xffb36b;
const PARTY_COLORS = [0xff4fa3, 0x4fd2ff, 0xffd84f, 0x7dff6b, 0xb06bff];
const PARTY_MS = 4000;
/** With reduced motion: one colour change, held this long. */
const PARTY_REDUCED_MS = 1500;
const BEAT_SECONDS = 0.35;
const PARTY_INTENSITY = { min: 25, max: 60 };

function findEl<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Room markup is missing "${selector}"`);
  return el;
}

/** Loads every font the textures use (with the real text, so the Vietnamese subset arrives too). */
export async function preloadRoomFonts(data: RoomData): Promise<void> {
  const text = collectTextureText(data);
  const loading = Promise.allSettled(
    textureFontSpecs().map((font) => document.fonts.load(font, text)),
  );
  // A slow font must not keep the room away; fall back to whatever has loaded.
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 3000));
  await Promise.race([loading, timeout]);
  await document.fonts.ready;
}

/**
 * Builds the isometric work room into `container` and wires the chips, card and tooltip found in
 * the surrounding `[data-room-root]`. Returns a function that tears everything down again.
 * Throws when WebGL is not available (the caller then falls back to the 2D content).
 */
export function mountRoom(container: HTMLElement, data: RoomData): () => void {
  const root = container.closest<HTMLElement>('[data-room-root]');
  if (!root) throw new Error('mountRoom needs a [data-room-root] ancestor');
  const card = findEl<HTMLElement>(root, '[data-room-card]');
  const cardKicker = findEl<HTMLElement>(card, '[data-card-kicker]');
  const cardTitle = findEl<HTMLElement>(card, '[data-card-title]');
  const cardBody = findEl<HTMLElement>(card, '[data-card-body]');
  const cardLink = findEl<HTMLAnchorElement>(card, '[data-card-link]');
  const cardClose = findEl<HTMLElement>(card, '[data-card-close]');
  const tip = findEl<HTMLElement>(root, '[data-room-tip]');
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-room-chip]')];

  const abort = new AbortController();
  const { signal } = abort;

  const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const mobileQuery = matchMedia('(max-width: 860px)');
  let reduce = reduceQuery.matches;
  let mobile = mobileQuery.matches;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'absolute inset-0 block size-full cursor-grab touch-pan-y';
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  container.append(canvas);

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, -100, 200);
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // ---- lights -------------------------------------------------------------------------------
  const hemi = new HemisphereLight(0xfff4e0, 0x6b5a48, 1.5);
  scene.add(hemi);
  const sun = new DirectionalLight(0xfff0dc, 2.2);
  sun.position.set(8, 16, 10);
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 });
  scene.add(sun);
  // The desk lamp: only lit when the room is "dark".
  const lamp = new PointLight(LAMP_COLOR, 0, 9, 1.6);
  lamp.position.set(3.0, 4.2, -4.7);
  scene.add(lamp);

  // ---- materials ----------------------------------------------------------------------------
  const themed: { material: MeshStandardMaterial; token: ThemeToken }[] = [];
  const mat = (color: string, roughness = 0.8) => new MeshStandardMaterial({ color, roughness });
  const tokenMat = (token: ThemeToken, roughness = 0.8, side = false) => {
    const material = new MeshStandardMaterial({
      color: cssValue(TOKENS[token].css, TOKENS[token].fallback),
      roughness,
      side: side ? DoubleSide : FrontSide,
    });
    themed.push({ material, token });
    return material;
  };
  const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
  const add = (
    geometry: BufferGeometry,
    material: Material | Material[],
    x: number,
    y: number,
    z: number,
    parent: Object3D,
  ) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // ---- hotspots -----------------------------------------------------------------------------
  const hotspots: Hotspot[] = [];
  const ownerOf = new Map<Object3D, Hotspot>();
  const register = (key: HotspotKey, object: Object3D, cardData: RoomCard, slides = false) => {
    const hotspot: Hotspot = { key, object, card: cardData, baseY: object.position.y, slides };
    hotspots.push(hotspot);
    object.traverse((child) => ownerOf.set(child, hotspot));
  };

  // ---- the room -----------------------------------------------------------------------------
  const room = new Group();
  scene.add(room);
  const wallColor = cssValue('--color-room-wall', SCENE.wall);
  const floorColor = cssValue('--color-room-floor', SCENE.floor);
  add(box(12, 0.5, 12), mat(floorColor), 0, -0.25, 0, room);
  add(box(12, 8, 0.4), mat(wallColor), 0, 4, -6.2, room);
  add(box(0.4, 8, 12), mat(SCENE.wall2), -6.2, 4, 0, room);
  add(box(5, 0.05, 3.5), tokenMat('olive', 1), 1.2, 0.03, 1.5, room);
  add(box(6, 0.3, 2.6), mat(SCENE.desk, 0.6), 0.8, 2.6, -3.9, room);
  for (const [x, z] of [
    [-2, -5],
    [3.6, -5],
    [-2, -2.8],
    [3.6, -2.8],
  ] as const) {
    add(box(0.2, 2.5, 0.2), mat(SCENE.ink), x, 1.25, z, room);
  }
  // Chair.
  add(box(1.6, 0.25, 1.6), tokenMat('accent'), 0.6, 1.6, -1.6, room);
  add(box(1.6, 1.8, 0.25), tokenMat('accent'), 0.6, 2.6, -0.85, room);
  add(box(0.2, 1.5, 0.2), mat(SCENE.ink), 0.6, 0.75, -1.6, room);

  // Monitor with the typing code.
  const screen = createScreenTexture(anisotropy, reduce ? FULL_CODE : 0);
  const monitor = new Group();
  monitor.position.set(0.2, 2.75, -4.6);
  room.add(monitor);
  add(box(3.4, 2.2, 0.15), mat(SCENE.ink, 0.4), 0, 1.6, 0, monitor);
  add(
    new PlaneGeometry(3.2, 2),
    new MeshBasicMaterial({ map: screen.texture }),
    0,
    1.6,
    0.08,
    monitor,
  );
  add(box(0.3, 0.8, 0.3), mat(SCENE.ink), 0, 0.4, 0, monitor);
  add(box(1.2, 0.08, 0.7), mat(SCENE.ink), 0, 0.04, 0, monitor);
  register('monitor', monitor, data.monitor);

  // Keyboard.
  const keyboard = add(box(2.4, 0.1, 0.8), mat(SCENE.cream), 0.2, 2.8, -3.4, room);
  const keys = new InstancedMesh(box(0.15, 0.08, 0.15), mat(SCENE.ink, 0.5), 48);
  const keyMatrix = new Matrix4();
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 12; col++) {
      keyMatrix.setPosition(-1.05 + col * 0.19, 0.08, -0.28 + row * 0.19);
      keys.setMatrixAt(row * 12 + col, keyMatrix);
    }
  }
  keyboard.add(keys);

  // Phone with the scrolling TikTok feed.
  const phoneTexture = createPhoneTexture(data.phone, anisotropy, 0);
  const phone = new Group();
  phone.position.set(2.9, 2.75, -4.3);
  phone.rotation.set(-0.25, -0.35, 0);
  room.add(phone);
  add(box(0.85, 1.6, 0.08), mat(SCENE.ink, 0.3), 0, 0.85, 0, phone);
  add(
    new PlaneGeometry(0.75, 1.5),
    new MeshBasicMaterial({ map: phoneTexture.texture }),
    0,
    0.85,
    0.045,
    phone,
  );
  add(box(0.5, 0.1, 0.4), tokenMat('mustard'), 0, 0.05, 0.05, phone);
  register('phone', phone, data.phone.card);

  // Shelf with the software boxes.
  add(box(0.6, 0.12, 5), mat(SCENE.desk), -5.7, 5.2, -1.5, room);
  data.products.slice(0, MAX_BOXES).forEach((product, i) => {
    const front = createBoxTexture(product, anisotropy);
    const side = mat(product.color);
    const group = new Group();
    group.position.set(SHELF_X, 6.12, -3.2 + i * 1.5);
    group.rotation.y = Math.PI / 2 + (i - 1) * 0.06;
    add(
      box(1.2, 1.7, 0.45),
      [
        side,
        side,
        side,
        side,
        new MeshStandardMaterial({ map: front.texture, roughness: 0.7 }),
        side,
      ],
      0,
      0,
      0,
      group,
    );
    room.add(group);
    register('products', group, product.card, true);
  });

  // Whiteboard.
  const boardTexture = createBoardTexture(data.board, anisotropy);
  const whiteboard = new Group();
  whiteboard.position.set(-2.6, 5.4, -5.95);
  room.add(whiteboard);
  add(box(3.6, 2.4, 0.1), mat(SCENE.ink), 0, 0, 0, whiteboard);
  add(
    new PlaneGeometry(3.4, 2.2),
    new MeshStandardMaterial({ map: boardTexture.texture, roughness: 0.9 }),
    0,
    0,
    0.06,
    whiteboard,
  );
  register('board', whiteboard, data.board.card);

  // Paper plane.
  const planeGeometry = new BufferGeometry();
  planeGeometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      [
        0, 0, 0.7, -0.5, 0, -0.4, 0, 0.08, -0.25, 0, 0, 0.7, 0, 0.08, -0.25, 0.5, 0, -0.4, 0, 0,
        0.7, 0, -0.15, -0.3, 0, 0.08, -0.25,
      ],
      3,
    ),
  );
  planeGeometry.computeVertexNormals();
  const plane = new Group();
  plane.position.set(-1.4, 3.05, -3.5);
  room.add(plane);
  add(
    planeGeometry,
    new MeshStandardMaterial({ color: SCENE.cream, side: DoubleSide }),
    0,
    0,
    0,
    plane,
  );
  register('plane', plane, data.plane);

  // Desk lamp, plant, mug.
  const lampGroup = new Group();
  lampGroup.position.set(3.3, 2.75, -5);
  room.add(lampGroup);
  add(box(0.6, 0.1, 0.6), mat(SCENE.ink), 0, 0.05, 0, lampGroup);
  add(box(0.08, 1.6, 0.08), mat(SCENE.ink), 0, 0.85, 0, lampGroup);
  const shadeMaterial = tokenMat('mustard', 0.8, true);
  const shade = add(
    new ConeGeometry(0.45, 0.55, 24, 1, true),
    shadeMaterial,
    -0.2,
    1.65,
    0.2,
    lampGroup,
  );
  shade.rotation.z = 0.5;
  add(new CylinderGeometry(0.45, 0.35, 0.7, 20), tokenMat('accent'), -5, 0.35, 3.8, room);
  for (let i = 0; i < 7; i++) {
    const leaf = add(
      new ConeGeometry(0.18, 1.6, 6),
      tokenMat('olive'),
      -5 + Math.cos(i) * 0.2,
      1.4,
      3.8 + Math.sin(i) * 0.2,
      room,
    );
    leaf.rotation.set(Math.sin(i * 2) * 0.5, 0, Math.cos(i * 3) * 0.5);
  }
  add(new CylinderGeometry(0.18, 0.16, 0.35, 16), mat(SCENE.cream), -0.9, 2.93, -4.6, room);

  // ---- theme --------------------------------------------------------------------------------
  const lampRestIntensity = () => (document.documentElement.classList.contains('dark') ? 22 : 0);
  const applyTheme = () => {
    const dark = document.documentElement.classList.contains('dark');
    hemi.intensity = dark ? 0.25 : 1.5;
    sun.intensity = dark ? 0.15 : 2.2;
    lamp.intensity = lampRestIntensity();
    shadeMaterial.emissive.set(dark ? '#7a4a10' : '#000000');
    for (const { material, token } of themed) {
      material.color.set(cssValue(TOKENS[token].css, TOKENS[token].fallback));
    }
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

  // Horizontal screen shift of the scene in px (positive = right), eased like the camera.
  let shiftPx = 0;
  let shiftTarget = 0;
  const copy = document.querySelector<HTMLElement>('[data-hero-copy]');

  /** Where the scene should sit: beside the hero text at rest, left of the card when one is open. */
  /** Left edge (px, canvas space) of the area beside the hero text; 0 without text. */
  const freeLeft = () => {
    if (!copy) return 0;
    const right = copy.getBoundingClientRect().right - canvas.getBoundingClientRect().left;
    return Math.max(0, right + COPY_GAP);
  };

  /** The hero text's left margin (px), reused as the room's right margin so both sides match. */
  const sideMargin = () => {
    if (!copy) return 0;
    return Math.max(0, copy.getBoundingClientRect().left - canvas.getBoundingClientRect().left);
  };

  /** On-screen width (px) of the whole room at a given zoom. */
  const roomWidthPx = (zoom: number) =>
    (ROOM_SPAN.width * canvas.clientHeight * zoom) / (2 * VIEW_HALF_HEIGHT);

  const targetShift = () => {
    const width = canvas.clientWidth;
    if (mobile || width === 0) return 0;
    if (focus) {
      // Centre the object in the space left of the card.
      const cardLeft = card.getBoundingClientRect().left - canvas.getBoundingClientRect().left;
      return cardLeft / 2 - width / 2;
    }
    const half = roomWidthPx(zoomTarget) / 2;
    // Right edge on the mirrored margin, but never over the text.
    const centre = Math.max(width - sideMargin() - half, freeLeft() + half);
    return centre - width / 2;
  };

  /** Frustum for the current size, zoom and shift (the shift is in px, so it divides by zoom). */
  const applyFrustum = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    const aspect = width / height;
    const offset = (shiftPx * 2 * VIEW_HALF_HEIGHT) / (height * camera.zoom);
    Object.assign(camera, {
      left: -VIEW_HALF_HEIGHT * aspect - offset,
      right: VIEW_HALF_HEIGHT * aspect - offset,
      top: VIEW_HALF_HEIGHT,
      bottom: -VIEW_HALF_HEIGHT,
    });
    camera.updateProjectionMatrix();
  };

  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    if (!focus) zoomTarget = baseZoom();
    shiftTarget = targetShift();
    applyFrustum();
  };

  // ---- interaction --------------------------------------------------------------------------
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const roots = hotspots.map((hotspot) => hotspot.object);
  const home = () => (mobile ? HOME.mobile : HOME.desktop);
  /** Desktop: as large as BASE_ZOOM allows while the room still fits the area beside the text. */
  const baseZoom = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (mobile || width === 0 || height === 0) return mobile ? BASE_ZOOM.mobile : BASE_ZOOM.desktop;
    const free = width - freeLeft() - sideMargin();
    const fitWidth = (free * 2 * VIEW_HALF_HEIGHT) / (ROOM_SPAN.width * height);
    return Math.min(BASE_ZOOM.desktop, fitWidth);
  };
  const camTarget = home().clone();
  const look = camTarget.clone();
  let zoomTarget = baseZoom();
  let hover: Hotspot | null = null;
  let focus: Hotspot | null = null;
  let lastOpened: Hotspot | null = null;
  let drag: { x: number; yaw: number; moved: boolean } | null = null;
  let yaw = 0;
  let yawTarget = 0;

  const pick = (event: PointerEvent): Hotspot | null => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(roots, true)[0];
    return hit ? (ownerOf.get(hit.object) ?? null) : null;
  };

  const syncChips = () => {
    for (const chip of chips) {
      chip.setAttribute(
        'aria-pressed',
        String(focus !== null && chip.dataset.roomChip === focus.key),
      );
    }
  };

  const open = (hotspot: Hotspot, viaKeyboard: boolean) => {
    focus = lastOpened = hotspot;
    const target = new Vector3();
    hotspot.object.getWorldPosition(target);
    camTarget.copy(target);
    zoomTarget = mobile ? FOCUS_ZOOM.mobile : FOCUS_ZOOM.desktop;
    shiftTarget = targetShift();
    cardKicker.textContent = hotspot.card.kicker;
    cardTitle.textContent = hotspot.card.title;
    cardBody.textContent = hotspot.card.body;
    cardLink.href = hotspot.card.href;
    card.removeAttribute('inert');
    card.setAttribute('data-open', '');
    root.setAttribute('data-card-open', '');
    syncChips();
    // Pointer users keep the mouse; keyboard users land on the card so Enter reads more.
    if (viaKeyboard) cardLink.focus({ preventScroll: true });
    requestRender();
  };

  const close = () => {
    if (!focus) return;
    const hadFocusInCard = card.contains(document.activeElement);
    focus = null;
    camTarget.copy(home());
    zoomTarget = baseZoom();
    shiftTarget = targetShift();
    card.removeAttribute('data-open');
    card.inert = true;
    root.removeAttribute('data-card-open');
    syncChips();
    if (hadFocusInCard && lastOpened) {
      chips
        .find((chip) => chip.dataset.roomChip === lastOpened?.key)
        ?.focus({ preventScroll: true });
    }
    requestRender();
  };

  /** Chip: opens the first object of its kind; pressing again steps to the next, then closes. */
  const activateChip = (key: HotspotKey, viaKeyboard: boolean) => {
    const group = hotspots.filter((hotspot) => hotspot.key === key);
    const current = focus?.key === key ? group.indexOf(focus) : -1;
    const next = group[current + 1];
    if (next) open(next, viaKeyboard);
    else close();
  };

  for (const chip of chips) {
    chip.addEventListener(
      'click',
      (event) => {
        const key = chip.dataset.roomChip;
        const hotspot = hotspots.find((candidate) => candidate.key === key);
        // `detail` is 0 for keyboard (and assistive tech) activation.
        if (hotspot) activateChip(hotspot.key, event.detail === 0);
      },
      { signal },
    );
  }
  cardClose.addEventListener('click', close, { signal });
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') close();
    },
    { signal },
  );

  const hideTip = () => {
    tip.style.opacity = '0';
  };

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      drag = { x: event.clientX, yaw: yawTarget, moved: false };
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (event) => {
      if (drag && event.pointerType === 'mouse') {
        const dx = event.clientX - drag.x;
        if (Math.abs(dx) > 4) drag.moved = true;
        yawTarget = Math.max(-0.5, Math.min(0.5, drag.yaw + dx * 0.003));
      }
      // Touch has no hover; the card opens on tap instead.
      if (event.pointerType === 'touch') return;
      hover = pick(event);
      canvas.style.cursor = hover ? 'pointer' : 'grab';
      if (hover) {
        tip.textContent = hover.card.tip;
        tip.style.left = `${event.clientX}px`;
        tip.style.top = `${event.clientY}px`;
        tip.style.opacity = '1';
      } else {
        hideTip();
      }
      requestRender();
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerleave',
    () => {
      hover = null;
      hideTip();
      requestRender();
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerup',
    (event) => {
      const moved = drag?.moved ?? false;
      drag = null;
      if (moved) return;
      const hotspot = pick(event);
      if (hotspot) open(hotspot, false);
      else close();
    },
    { signal },
  );

  // ---- render loop --------------------------------------------------------------------------
  let inView = true;
  let rafId = 0;
  let lastTime = 0;
  let elapsed = 0;
  let typed = reduce ? FULL_CODE : 0;
  let feedOffset = 0;
  let screenClock = 0;
  let phoneClock = 0;

  // ---- party mode ---------------------------------------------------------------------------
  let partyTimer = 0;
  let partyStart = 0;
  let partying = false;

  const endParty = () => {
    clearTimeout(partyTimer);
    partyTimer = 0;
    partying = false;
    lamp.color.setHex(LAMP_COLOR);
    lamp.intensity = lampRestIntensity();
    requestRender();
  };

  const startParty = () => {
    clearTimeout(partyTimer);
    partying = true;
    partyStart = performance.now();
    if (reduce) {
      lamp.color.setHex(PARTY_COLORS[0] ?? LAMP_COLOR);
      lamp.intensity = PARTY_INTENSITY.max;
    }
    // The timer (not the frame loop) ends the party, so it also ends when the room is off screen.
    partyTimer = window.setTimeout(endParty, reduce ? PARTY_REDUCED_MS : PARTY_MS);
    requestRender();
  };

  /** One colour per beat, with a pulse that fades out inside each beat. */
  const stepParty = () => {
    if (!partying || reduce) return;
    const beat = (performance.now() - partyStart) / 1000 / BEAT_SECONDS;
    const color = PARTY_COLORS[Math.floor(beat) % PARTY_COLORS.length];
    if (color !== undefined) lamp.color.setHex(color);
    const { min, max } = PARTY_INTENSITY;
    lamp.intensity = min + (max - min) * (1 - (beat % 1));
  };

  const step = (dt: number) => {
    stepParty();
    // Frame-rate independent version of the mockup's per-frame `x += (target - x) * rate`.
    const ease = (rate: number) => (reduce ? 1 : 1 - Math.pow(1 - rate, dt * 60));
    elapsed += dt;
    if (!reduce) {
      screenClock += dt;
      if (screenClock >= 0.05) {
        screenClock = 0;
        typed = (typed + 2) % TYPING_CYCLE;
        screen.setTyped(typed);
      }
      phoneClock += dt;
      if (phoneClock >= 1 / 30) {
        phoneClock = 0;
        feedOffset += 1.8;
        phoneTexture.scrollTo(feedOffset);
      }
    }
    plane.position.y = 3.05 + (reduce ? 0 : Math.sin(elapsed * 2) * 0.08);
    plane.rotation.y = reduce ? 0 : Math.sin(elapsed) * 0.3;
    for (const hotspot of hotspots) {
      const active = hotspot === hover || hotspot === focus;
      const object = hotspot.object;
      if (hotspot.slides) {
        object.position.x += ((active ? SHELF_X_ACTIVE : SHELF_X) - object.position.x) * ease(0.15);
      } else {
        object.position.y += (hotspot.baseY + (active ? 0.15 : 0) - object.position.y) * ease(0.15);
      }
    }
    yaw += (yawTarget - yaw) * ease(0.08);
    look.lerp(camTarget, ease(0.08));
    camera.zoom += (zoomTarget - camera.zoom) * ease(0.08);
    shiftPx += (shiftTarget - shiftPx) * ease(0.08);
    applyFrustum();
    const sway = reduce || focus ? 0 : Math.sin(elapsed * 0.2) * 0.04;
    const angle = Math.PI / 4 + yaw + sway;
    camera.position.set(look.x + Math.cos(angle) * 30, look.y + 22, look.z + Math.sin(angle) * 30);
    camera.lookAt(look);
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
   * Draws one frame; while the room is visible (and motion allowed) the loop keeps itself going.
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
  window.addEventListener('themechange', applyTheme, { signal });
  window.addEventListener(ROOM_PARTY_EVENT, startParty, { signal });
  reduceQuery.addEventListener(
    'change',
    () => {
      reduce = reduceQuery.matches;
      if (reduce) {
        typed = FULL_CODE;
        screen.setTyped(typed);
      }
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
      if (!focus) {
        camTarget.copy(home());
        zoomTarget = baseZoom();
      }
      requestRender();
    },
    { signal },
  );
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault(), { signal });
  canvas.addEventListener('webglcontextrestored', requestRender, { signal });

  // ---- start --------------------------------------------------------------------------------
  applyQuality();
  resize();
  // Start at rest: no zoom or shift animation on load.
  camera.zoom = zoomTarget;
  shiftPx = shiftTarget;
  applyFrustum();
  applyTheme();
  syncChips();

  return () => {
    abort.abort();
    clearTimeout(partyTimer);
    cancelAnimationFrame(rafId);
    rafId = 0;
    visibility.disconnect();
    resizeObserver.disconnect();
    // Reset the shared markup so a later mount starts clean.
    card.removeAttribute('data-open');
    card.inert = true;
    root.removeAttribute('data-card-open');
    hideTip();
    for (const chip of chips) chip.setAttribute('aria-pressed', 'false');
    disposeScene(scene);
    sun.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
