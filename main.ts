// One image: a cat beside a sofa it definitely didn't touch.
// The whole picture is drawn pixel by pixel here; no external image is used.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
type RGB = [number, number, number];
const px = new Uint8Array(W * H * 3);

function set(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(x, y, c);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) set(x, y, c);
    }
}
function circle(cx: number, cy: number, r: number, c: RGB): void {
  ellipse(cx, cy, r, r, c);
}
function roundedRect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB): void {
  rect(x0 + r, y0, x1 - r, y1, c);
  rect(x0, y0 + r, x1, y1 - r, c);
  circle(x0 + r, y0 + r, r, c); circle(x1 - r, y0 + r, r, c);
  circle(x0 + r, y1 - r, r, c); circle(x1 - r, y1 - r, r, c);
}
function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++)
    circle(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), w, c);
}
function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const a = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / area;
      const b = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / area;
      const d = 1 - a - b;
      if (a >= 0 && b >= 0 && d >= 0) set(x, y, c);
    }
}

// Room: warm wall, wooden floor, rug.
rect(0, 0, W, 760, [238, 226, 205]);
rect(0, 760, W, H, [166, 116, 78]);
for (let x = 0; x < W; x += 128) rect(x, 760, x + 4, H, [146, 98, 64]);
ellipse(560, 940, 470, 78, [196, 84, 70]);
ellipse(560, 940, 420, 60, [214, 112, 92]);

// Sofa (right two thirds): back, arms, seat cushions.
const sofa: RGB = [38, 116, 122];
const sofaDark: RGB = [28, 92, 98];
const sofaLight: RGB = [56, 138, 144];
roundedRect(330, 300, 990, 640, 60, sofa);
roundedRect(300, 470, 430, 800, 55, sofaDark); // left arm
roundedRect(880, 470, 1000, 800, 55, sofaDark); // right arm
roundedRect(420, 600, 690, 790, 40, sofaLight); // left seat cushion
roundedRect(680, 600, 900, 790, 40, sofaLight); // right seat cushion
roundedRect(420, 340, 660, 610, 45, sofaLight); // back cushion
roundedRect(660, 340, 900, 610, 45, sofa);
// Legs.
rect(360, 790, 395, 855, [90, 60, 40]);
rect(925, 790, 960, 855, [90, 60, 40]);

// Evidence 1: a cat-shaped dent pressed into the right seat cushion,
// ringed with shed orange fur.
ellipse(790, 700, 105, 52, sofaDark);
ellipse(790, 694, 88, 42, [24, 78, 84]);
circle(716, 668, 30, [24, 78, 84]); // dent's head hollow
triangle(694, 652, 700, 622, 718, 646, [24, 78, 84]);
triangle(724, 644, 742, 620, 748, 650, [24, 78, 84]);
const fur: RGB = [232, 138, 52];
let seed = 42;
function rand(): number { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
for (let i = 0; i < 260; i++) {
  const a = rand() * Math.PI * 2, r = 0.75 + rand() * 0.55;
  const x = Math.round(790 + Math.cos(a) * 105 * r);
  const y = Math.round(700 + Math.sin(a) * 52 * r);
  thickLine(x, y, x + Math.round(rand() * 16 - 8), y + Math.round(rand() * 6 - 3), 2, fur);
}
// Fur scattered over both cushions and the left arm.
for (let i = 0; i < 200; i++) {
  const x = 330 + Math.round(rand() * 640);
  const y = 520 + Math.round(rand() * 260);
  thickLine(x, y, x + Math.round(rand() * 14 - 7), y + 2, 2, fur);
}

// Evidence 2: fresh claw slashes down the left arm, stuffing poking out.
const slash: RGB = [245, 238, 214];
for (let s = 0; s < 4; s++) {
  const x = 338 + s * 26;
  thickLine(x, 520, x - 18, 700, 6, slash);
  thickLine(x, 520, x - 18, 700, 2, [255, 252, 240]);
}
for (let i = 0; i < 26; i++) {
  const x = 318 + Math.round(rand() * 70);
  const y = 540 + Math.round(rand() * 150);
  circle(x, y, 5 + Math.round(rand() * 6), [250, 246, 232]);
}
// More slashes on the back cushion corner.
for (let s = 0; s < 3; s++) thickLine(860 + s * 24, 380, 838 + s * 24, 520, 5, slash);

// Evidence 3: a cushion toppled onto the floor, clawed side up.
ellipse(700, 905, 150, 46, [20, 70, 76]);
roundedRect(565, 838, 840, 922, 38, sofa);
for (let s = 0; s < 4; s++) thickLine(620 + s * 44, 862, 600 + s * 44, 906, 5, slash);
for (let i = 0; i < 60; i++) {
  const x = 590 + Math.round(rand() * 230);
  const y = 852 + Math.round(rand() * 58);
  thickLine(x, y, x + 8, y + 2, 2, fur);
}

// The cat, sitting neatly beside the sofa, facing the viewer.
const cat: RGB = [238, 150, 62];
const catDark: RGB = [214, 118, 40];
const cream: RGB = [252, 238, 216];
// Tail curled around its feet, tip still dusty with sofa-coloured fibres.
for (let i = 0; i <= 40; i++) {
  const a = Math.PI * (0.95 - i / 46);
  circle(Math.round(185 + Math.cos(a) * 118), Math.round(905 + Math.sin(a) * 34), 21, catDark);
}
circle(292, 892, 22, cat);
for (let i = 0; i < 40; i++) {
  const x = 272 + Math.round(rand() * 42);
  const y = 876 + Math.round(rand() * 32);
  thickLine(x, y, x + 7, y + 2, 2, sofaLight);
}
// Body and chest.
ellipse(185, 760, 112, 158, cat);
ellipse(185, 800, 62, 104, cream);
// Stripes on the body sides.
for (let s = 0; s < 4; s++) {
  thickLine(92, 700 + s * 44, 128, 714 + s * 44, 7, catDark);
  thickLine(278, 700 + s * 44, 242, 714 + s * 44, 7, catDark);
}
// Front legs and paws, placed together with suspicious tidiness.
roundedRect(138, 800, 176, 925, 18, cat);
roundedRect(196, 800, 234, 925, 18, cat);
ellipse(157, 930, 34, 17, cream);
ellipse(215, 930, 34, 17, cream);
// One paw still carries teal sofa fibres.
for (let i = 0; i < 30; i++) {
  const x = 196 + Math.round(rand() * 38);
  const y = 918 + Math.round(rand() * 22);
  thickLine(x, y, x + 8, y + 2, 2, sofa);
}
// Head: ears up, chin lifted, eyes wide and looking away from the sofa.
triangle(92, 520, 108, 402, 176, 486, cat);
triangle(278, 520, 262, 402, 194, 486, cat);
triangle(112, 498, 120, 436, 156, 484, [244, 170, 160]);
triangle(258, 498, 250, 436, 214, 484, [244, 170, 160]);
circle(185, 560, 112, cat);
ellipse(185, 612, 58, 40, cream); // muzzle
for (let s = -1; s <= 1; s++) thickLine(185 + s * 34, 462, 185 + s * 34, 498, 7, catDark);
// Wide innocent eyes, pupils glancing up and to the left, away from the evidence.
ellipse(140, 552, 27, 34, [255, 255, 255]);
ellipse(232, 552, 27, 34, [255, 255, 255]);
circle(132, 540, 15, [40, 90, 60]);
circle(224, 540, 15, [40, 90, 60]);
circle(132, 540, 8, [18, 18, 18]);
circle(224, 540, 8, [18, 18, 18]);
circle(127, 533, 4, [255, 255, 255]);
circle(219, 533, 4, [255, 255, 255]);
// Raised brows: who, me?
thickLine(112, 500, 166, 488, 6, catDark);
thickLine(206, 488, 260, 500, 6, catDark);
// Small nose and a mouth pressed into a flat, blameless line.
triangle(172, 596, 198, 596, 185, 610, [226, 110, 120]);
thickLine(185, 610, 185, 622, 4, [120, 70, 50]);
thickLine(158, 628, 212, 628, 5, [120, 70, 50]);
// Whiskers, all present and correct.
for (let s = 0; s < 3; s++) {
  thickLine(128, 600 + s * 14, 36, 584 + s * 22, 3, [255, 255, 255]);
  thickLine(242, 600 + s * 14, 334, 584 + s * 22, 3, [255, 255, 255]);
}

// --- Minimal PNG encoder (truecolor, no filter, zlib via node:zlib) ---
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolor
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

// Structural check before anything is written: sample the pixels that
// carry the joke, so a refactor that loses the cat, the sofa or the
// claw marks fails loudly instead of entering a blank picture.
function pixelAt(x: number, y: number): RGB {
  const i = (y * W + x) * 3;
  return [px[i], px[i + 1], px[i + 2]];
}
function near(actual: RGB, want: RGB, what: string): void {
  const drift = Math.abs(actual[0] - want[0]) + Math.abs(actual[1] - want[1]) +
    Math.abs(actual[2] - want[2]);
  if (drift > 60) throw new Error(`${what} missing: pixel is ${actual}, wanted near ${want}`);
}
near(pixelAt(105, 600), cat, "cat's head");          // left cheek, clear of stripes and eyes
near(pixelAt(560, 420), sofaLight, "sofa back");    // back cushion
near(pixelAt(790, 694), [24, 78, 84], "cat-shaped dent");
near(pixelAt(330, 610), slash, "claw slash on the arm");
near(pixelAt(185, 800), cream, "cat's chest");
if (png.length > 1024 * 1024) throw new Error(`entry.png is ${png.length} bytes, over 1 MiB`);
if (png[0] !== 137 || png[1] !== 80 || png[2] !== 78 || png[3] !== 71) {
  throw new Error("output is not a PNG");
}

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", png);
console.log(`entry.png ${W}x${H} ${png.length} bytes`);
