// Draws the app icons and the splash image from the brand pictogram.
// Run from mobile/ after a change of the pictogram or the brand red: node scripts/make-icons.mjs (Node 22.18+)
import { Buffer } from 'node:buffer';
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

import { BUTTON_CORNER, PICTOGRAM } from '../src/ui/pictogram.ts';

const RED = [0xba, 0x1a, 0x20]; // `accent` in DESIGN.md
const WHITE = [255, 255, 255];
const SIZE = 1024;
const LINES_PER_PIXEL = 8;
const CURVE_STEPS = 24;

const { width, height, doorFrame, doorLeaf, head, body, signalInner, signalOuter } = PICTOGRAM;
// The two parts are 0.01 apart, which would show as a hairline.
const door = [doorFrame, doorLeaf.replace('28.19', '28.2')];
const runner = [head, body, signalInner, signalOuter];

/** Turns SVG path data (absolute M, L, V, C and Z only) into closed polygons. */
function polygons(path) {
  const result = [];
  let points = [];
  for (const [, command, args] of path.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const n = (args.match(/-?[\d.]+/g) ?? []).map(Number);
    if (command === 'M') result.push((points = [[n[0], n[1]]]));
    else if (command === 'V') points.push([points.at(-1)[0], n[0]]);
    else if (command === 'L') for (let i = 0; i < n.length; i += 2) points.push([n[i], n[i + 1]]);
    else if (command === 'C') {
      for (let i = 0; i < n.length; i += 6) {
        const [x0, y0] = points.at(-1);
        const [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6);
        for (let step = 1; step <= CURVE_STEPS; step++) {
          const t = step / CURVE_STEPS;
          const u = 1 - t;
          const mix = (a, b, c, d) =>
            u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
          points.push([mix(x0, x1, x2, x3), mix(y0, y1, y2, y3)]);
        }
      }
    } else if (command !== 'Z') throw new Error(`Path command ${command} is not supported`);
  }
  return result;
}

function roundedSquare(radius) {
  const far = SIZE - radius;
  const centres = [
    [far, radius],
    [far, far],
    [radius, far],
    [radius, radius],
  ];
  return centres.flatMap(([x, y], corner) =>
    Array.from({ length: CURVE_STEPS + 1 }, (_, i) => {
      const angle = (corner - 1 + i / CURVE_STEPS) * (Math.PI / 2);
      return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
    }),
  );
}

/** Places pictogram paths in the middle of the image, `share` of its height tall. */
function place(paths, share) {
  const scale = (SIZE * share) / height;
  return paths
    .flatMap(polygons)
    .map((points) =>
      points.map(([x, y]) => [
        SIZE / 2 + (x - width / 2) * scale,
        SIZE / 2 + (y - height / 2) * scale,
      ]),
    );
}

/** How much of each pixel the shapes cover, 0 to 1, with the non-zero fill rule of SVG. */
function coverage(shapes) {
  const result = new Float32Array(SIZE * SIZE);
  const edges = shapes.flatMap((points) =>
    points.map((from, i) => [...from, ...points[(i + 1) % points.length]]),
  );
  for (let line = 0; line < SIZE * LINES_PER_PIXEL; line++) {
    const y = (line + 0.5) / LINES_PER_PIXEL;
    const row = Math.floor(y) * SIZE;
    const crossings = edges
      .filter(([, y0, , y1]) => y0 <= y !== y1 <= y)
      .map(([x0, y0, x1, y1]) => ({
        x: x0 + ((y - y0) * (x1 - x0)) / (y1 - y0),
        turn: y1 > y0 ? 1 : -1,
      }))
      .sort((a, b) => a.x - b.x);
    let winding = 0;
    crossings.forEach(({ x: start, turn }, i) => {
      winding += turn;
      if (winding === 0) return;
      const end = crossings[i + 1].x;
      for (let x = Math.floor(start); x < end; x++) {
        result[row + x] += (Math.min(end, x + 1) - Math.max(start, x)) / LINES_PER_PIXEL;
      }
    });
  }
  return result;
}

/** Writes layers, bottom first, over a transparent image. A layer without colour cuts a hole. */
function writePng(file, layers) {
  const pixels = Array.from({ length: SIZE * SIZE }, () => [0, 0, 0, 0]);
  for (const { shapes, color } of layers) {
    coverage(shapes).forEach((cover, i) => {
      if (cover === 0) return;
      const [r, g, b, alpha] = pixels[i];
      if (!color) return void (pixels[i][3] = alpha * (1 - cover));
      const total = cover + alpha * (1 - cover);
      const blend = (top, below) => (top * cover + below * alpha * (1 - cover)) / total;
      pixels[i] = [blend(color[0], r), blend(color[1], g), blend(color[2], b), total];
    });
  }

  // The App Store rejects icons with an alpha channel, so an opaque image gets none.
  const channels = pixels.every((pixel) => pixel[3] > 0.999) ? 3 : 4;
  const rows = Buffer.alloc(SIZE * (1 + SIZE * channels));
  pixels.forEach((pixel, i) => {
    const offset = Math.floor(i / SIZE) + 1 + i * channels;
    rows.set([...pixel.slice(0, 3), pixel[3] * 255].slice(0, channels).map(Math.round), offset);
  });

  const header = Buffer.alloc(13);
  header.writeUInt32BE(SIZE, 0);
  header.writeUInt32BE(SIZE, 4);
  header.set([8, channels === 3 ? 2 : 6], 8);
  const chunk = (type, data) => {
    const content = Buffer.concat([Buffer.from(type), data]);
    const chunkBytes = Buffer.alloc(content.length + 8);
    chunkBytes.writeUInt32BE(data.length, 0);
    content.copy(chunkBytes, 4);
    chunkBytes.writeUInt32BE(crc32(content), content.length + 4);
    return chunkBytes;
  };
  const url = new URL(`../assets/${file}`, import.meta.url);
  writeFileSync(
    url,
    Buffer.concat([
      Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(rows, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
  console.log(`assets/${file}`);
}

const square = [
  [0, 0],
  [SIZE, 0],
  [SIZE, SIZE],
  [0, SIZE],
];

writePng('icon.png', [
  { shapes: [square], color: RED },
  { shapes: place(door, 0.66), color: WHITE },
  { shapes: place(runner, 0.66), color: RED },
]);

// Android may crop the 108 dp layer to a circle of 66 dp. At half the height the door's corners
// stay inside it. The runner is a hole, so the same file works as the one-colour themed icon.
writePng('android-icon.png', [
  { shapes: place(door, 0.49), color: WHITE },
  { shapes: place(runner, 0.49) },
]);

// The main button of the home screen.
writePng('splash.png', [
  { shapes: [roundedSquare(SIZE * BUTTON_CORNER)], color: RED },
  { shapes: place(door, 0.56), color: WHITE },
  { shapes: place(runner, 0.56), color: RED },
]);
