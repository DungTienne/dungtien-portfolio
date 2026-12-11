import { CanvasTexture, SRGBColorSpace } from 'three';
import type { RoomData, RoomProduct } from '../../lib/roomData';
import { fontStacks } from './css';

/**
 * Every font spec drawn onto a texture. Canvas text does not trigger font loading, so these are
 * loaded explicitly (with the real text, so the Vietnamese subset is fetched) before drawing.
 */
export function textureFontSpecs(): string[] {
  const { display, body, mono, hand } = fontStacks();
  return [
    `800 38px ${display}`,
    `800 26px ${display}`,
    `600 18px ${body}`,
    `700 13px ${body}`,
    `700 14px ${mono}`,
    `400 15px ${mono}`,
    `400 13px ${mono}`,
    `700 34px ${hand}`,
    `500 26px ${hand}`,
  ];
}

// Scene-only colours: what is printed on the objects does not follow the page theme.
const INK = '#141311';
const PAPER = '#FBF8F1';
const CREAM = '#F6F0E3';
const ACCENT = '#E2552F';
const BLUE = '#2F5D8A';
const MUSTARD = '#D9A93B';
const OLIVE = '#6F7A45';
const BOARD_INK = '#1D1B16';

/** Sample code typed on the monitor (language-neutral, not UI text). */
const CODE = [
  'public async Task<Result> Handle(',
  '  CreateOrder cmd, CancellationToken ct)',
  '{',
  '  var order = Order.Create(cmd.Items);',
  '  await _repo.AddAsync(order, ct);',
  '  return Result.Ok(order.Id);',
  '}',
  '',
  'const seen = new Map();',
  'for (const [i, x] of nums.entries()) {',
  '  if (seen.has(t - x)) return [seen.get(t - x), i];',
  '  seen.set(x, i);',
  '}',
  'SELECT u.name, COUNT(o.id) AS orders',
  'FROM users u LEFT JOIN orders o',
  '  ON o.user_id = u.id GROUP BY u.name;',
];

/** Length of one typing cycle (all code, then a short pause with the full text). */
export const TYPING_CYCLE = CODE.join(' ').length + 60;

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

export interface DrawnTexture {
  texture: CanvasTexture;
  redraw: () => void;
}

function createTexture(w: number, h: number, anisotropy: number, draw: Draw): DrawnTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('2D canvas is not available');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  const redraw = () => {
    draw(g, w, h);
    texture.needsUpdate = true;
  };
  redraw();
  return { texture, redraw };
}

/** Word-wraps `text` inside `maxWidth`, drawing each line `lineHeight` below the last. */
function wrap(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  let line = '';
  let cursor = y;
  for (const word of text.split(' ')) {
    if (line && g.measureText(line + word).width > maxWidth) {
      g.fillText(line, x, cursor);
      line = '';
      cursor += lineHeight;
    }
    line += `${word} `;
  }
  g.fillText(line, x, cursor);
}

export interface ScreenTexture extends DrawnTexture {
  /** Number of characters of CODE currently typed; redraws. */
  setTyped: (count: number) => void;
}

export function createScreenTexture(anisotropy: number, typedAtStart: number): ScreenTexture {
  const { mono } = fontStacks();
  let typed = typedAtStart;
  const dots = [ACCENT, MUSTARD, OLIVE];
  const result = createTexture(512, 320, anisotropy, (g, w, h) => {
    g.fillStyle = INK;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2824';
    g.fillRect(0, 0, w, 22);
    dots.forEach((color, i) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(14 + i * 16, 11, 5, 0, Math.PI * 2);
      g.fill();
    });
    g.font = `15px ${mono}`;
    let left = typed;
    let y = 44;
    for (const line of CODE) {
      if (left <= 0 || y > h - 8) break;
      const shown = line.slice(0, left);
      left -= line.length + 1;
      g.fillStyle = /SELECT|FROM|ON /.test(shown)
        ? MUSTARD
        : /const|public|return/.test(shown)
          ? '#F07A55'
          : '#EDE6D6';
      g.fillText(shown, 14, y);
      y += 18;
    }
  });
  return {
    ...result,
    setTyped(count) {
      typed = count;
      result.redraw();
    },
  };
}

export interface PhoneTexture extends DrawnTexture {
  /** Scrolls the feed to `offset` pixels (wraps around); redraws. */
  scrollTo: (offset: number) => void;
}

export function createPhoneTexture(
  phone: RoomData['phone'],
  anisotropy: number,
  scroll: number,
): PhoneTexture {
  const { display, body, mono } = fontStacks();
  let feedY = scroll;
  const feed = phone.feed.length > 0 ? phone.feed : [phone.handle];
  const result = createTexture(240, 480, anisotropy, (g, w, h) => {
    feed.forEach((title, i) => {
      let y = i * h - (feedY % (h * feed.length));
      if (y < -h) y += h * feed.length;
      if (y > h) return;
      g.fillStyle = i % 2 ? '#1f2b3a' : '#2b1d18';
      g.fillRect(0, y, w, h);
      g.fillStyle = '#fff';
      g.font = `800 26px ${display}`;
      wrap(g, title, 18, y + h * 0.45, w - 36, 30);
      g.font = `400 13px ${mono}`;
      g.fillStyle = '#ffffffaa';
      g.fillText(phone.handle, 18, y + h - 40);
      g.fillStyle = ACCENT;
      g.beginPath();
      g.arc(w - 30, y + h * 0.55, 16, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = '#fff';
    g.font = `700 13px ${body}`;
    g.fillText(phone.followers, 18, 26);
  });
  return {
    ...result,
    scrollTo(offset) {
      feedY = offset;
      result.redraw();
    },
  };
}

export function createBoxTexture(product: RoomProduct, anisotropy: number): DrawnTexture {
  const { display, body, mono } = fontStacks();
  return createTexture(256, 340, anisotropy, (g, w, h) => {
    g.fillStyle = product.color;
    g.fillRect(0, 0, w, h);
    g.fillStyle = CREAM;
    g.fillRect(18, 18, 90, 8);
    g.font = `800 38px ${display}`;
    wrap(g, product.name, 18, 150, w - 30, 40);
    g.font = `600 18px ${body}`;
    wrap(g, product.subtitle, 18, 240, w - 30, 22);
    if (product.version) {
      g.font = `700 14px ${mono}`;
      g.fillText(product.version, 18, h - 22);
    }
  });
}

export function createBoardTexture(board: RoomData['board'], anisotropy: number): DrawnTexture {
  const { hand } = fontStacks();
  return createTexture(512, 320, anisotropy, (g, w, h) => {
    g.fillStyle = PAPER;
    g.fillRect(0, 0, w, h);
    g.font = `700 34px ${hand}`;
    g.fillStyle = BOARD_INK;
    g.fillText(board.heading, 24, 54);
    g.font = `500 26px ${hand}`;
    board.services.forEach((name, i) => {
      g.fillStyle = i % 2 ? BLUE : BOARD_INK;
      g.fillText(`→ ${name}`, 30, 104 + i * 44);
    });
    // A small tree diagram, drawn on the right of the list.
    g.strokeStyle = ACCENT;
    g.lineWidth = 3;
    const nodes: (readonly [number, number])[] = [
      [410, 80],
      [360, 160],
      [460, 160],
      [330, 240],
      [390, 240],
    ];
    for (const [a, b] of [
      [0, 1],
      [0, 2],
      [1, 3],
      [1, 4],
    ] as const) {
      g.beginPath();
      g.moveTo(...nodes[a]);
      g.lineTo(...nodes[b]);
      g.stroke();
    }
    for (const [x, y] of nodes) {
      g.beginPath();
      g.arc(x, y, 14, 0, Math.PI * 2);
      g.fillStyle = PAPER;
      g.fill();
      g.stroke();
    }
  });
}
