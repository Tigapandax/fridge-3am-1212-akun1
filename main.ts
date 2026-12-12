// One Image: The Fridge at 3 a.m.
// Node stdlib only: renders pixels into an RGBA buffer and encodes PNG by hand.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

const W = 1024;
const H = 1024;
type C = [number, number, number, number];
const buf = new Uint8Array(W * H * 4);

const NAVY: C = [10, 20, 44, 255];
const WALL: C = [22, 44, 82, 255];
const WALL2: C = [30, 58, 104, 255];
const SHELF: C = [148, 180, 214, 255];
const SHELF_D: C = [84, 112, 152, 255];
const WHITE: C = [250, 250, 246, 255];
const CREAM: C = [255, 244, 214, 255];
const PINK: C = [255, 140, 170, 255];
const PINK_D: C = [214, 74, 116, 255];
const CHOC: C = [94, 52, 30, 255];
const CRUMB: C = [230, 178, 92, 255];
const MILK: C = [246, 249, 252, 255];
const MILK_B: C = [52, 116, 200, 255];
const MILK_D: C = [28, 66, 128, 255];
const YELLOW: C = [255, 214, 64, 255];
const BEAM: C = [255, 226, 110, 255];
const RED: C = [232, 72, 64, 255];
const GREEN: C = [64, 190, 110, 255];
const ORANGE: C = [248, 150, 48, 255];
const TEAL: C = [36, 178, 178, 255];
const BLACK: C = [14, 16, 24, 255];
const GRAY: C = [180, 190, 200, 255];
const BROWN: C = [120, 76, 42, 255];
const BROWN_D: C = [78, 48, 26, 255];

function px(x: number, y: number, c: C): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = c[3];
}
function blend(x: number, y: number, c: C, a: number): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = Math.round(buf[i] * (1 - a) + c[0] * a);
  buf[i + 1] = Math.round(buf[i + 1] * (1 - a) + c[1] * a);
  buf[i + 2] = Math.round(buf[i + 2] * (1 - a) + c[2] * a);
  buf[i + 3] = 255;
}
function rect(x: number, y: number, w: number, h: number, c: C): void {
  for (let j = Math.round(y); j < Math.round(y + h); j++)
    for (let i = Math.round(x); i < Math.round(x + w); i++) px(i, j, c);
}
function circle(cx: number, cy: number, r: number, c: C): void {
  for (let j = Math.floor(cy - r); j <= cy + r; j++)
    for (let i = Math.floor(cx - r); i <= cx + r; i++) {
      const dx = i - cx, dy = j - cy;
      if (dx * dx + dy * dy <= r * r) px(i, j, c);
    }
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: C): void {
  for (let j = Math.floor(cy - ry); j <= cy + ry; j++)
    for (let i = Math.floor(cx - rx); i <= cx + rx; i++) {
      const dx = (i - cx) / rx, dy = (j - cy) / ry;
      if (dx * dx + dy * dy <= 1) px(i, j, c);
    }
}
function line(x1: number, y1: number, x2: number, y2: number, w: number, c: C): void {
  const d = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(1, Math.ceil(d * 2));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    circle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, w / 2, c);
  }
}
function tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: C): void {
  const minX = Math.floor(Math.min(x1, x2, x3)), maxX = Math.ceil(Math.max(x1, x2, x3));
  const minY = Math.floor(Math.min(y1, y2, y3)), maxY = Math.ceil(Math.max(y1, y2, y3));
  const den = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
  for (let j = minY; j <= maxY; j++)
    for (let i = minX; i <= maxX; i++) {
      const a = ((y2 - y3) * (i - x3) + (x3 - x2) * (j - y3)) / den;
      const b = ((y3 - y1) * (i - x3) + (x1 - x3) * (j - y3)) / den;
      const g = 1 - a - b;
      if (a >= 0 && b >= 0 && g >= 0) px(i, j, c);
    }
}
function poly(pts: [number, number][], c: C): void {
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const [x, y] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  for (let j = Math.floor(minY); j <= maxY; j++)
    for (let i = Math.floor(minX); i <= maxX; i++) {
      let inside = false;
      for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
        const [xa, ya] = pts[a], [xb, yb] = pts[b];
        if ((ya > j) !== (yb > j) && i < ((xb - xa) * (j - ya)) / (yb - ya) + xa) inside = !inside;
      }
      if (inside) px(i, j, c);
    }
}
function eye(cx: number, cy: number, r: number, dx: number, dy: number): void {
  circle(cx, cy, r, WHITE);
  circle(cx + dx, cy + dy, r * 0.52, BLACK);
  circle(cx + dx + r * 0.16, cy + dy - r * 0.16, r * 0.16, WHITE);
}
function rrect(x: number, y: number, w: number, h: number, r: number, c: C): void {
  rect(x + r, y, w - 2 * r, h, c);
  rect(x, y + r, w, h - 2 * r, c);
  circle(x + r, y + r, r, c); circle(x + w - r, y + r, r, c);
  circle(x + r, y + h - r, r, c); circle(x + w - r, y + h - r, r, c);
}

// ---- background: night fridge interior with a warm door-light glow ----
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++) {
    const glow = Math.max(0, 1 - Math.hypot(i - 980, j - 120) / 900);
    const base: C = [
      Math.round(WALL[0] + (WALL2[0] - WALL[0]) * (j / H) + glow * 60),
      Math.round(WALL[1] + (WALL2[1] - WALL[1]) * (j / H) + glow * 44),
      Math.round(WALL[2] + (WALL2[2] - WALL[2]) * (j / H) + glow * 6),
      255,
    ];
    px(i, j, base);
  }
rect(0, 0, W, 46, NAVY); rect(0, H - 46, W, 46, NAVY);
rect(0, 0, 46, H, NAVY); rect(W - 46, 0, 46, H, NAVY);
// door light strip on the right
rect(W - 66, 60, 14, H - 120, YELLOW);
for (let j = 60; j < H - 60; j += 4)
  for (let i = W - 140; i < W - 66; i++) blend(i, j, YELLOW, 0.10 * (1 - (W - 66 - i) / 74));

// ---- clock showing 3:00 (small visual accent, no text) ----
circle(512, 118, 52, WHITE);
circle(512, 118, 52, WHITE);
ellipse(512, 118, 52, 52, WHITE);
circle(512, 118, 46, CREAM);
line(512, 118, 512, 84, 8, BLACK);   // minute hand up
line(512, 118, 540, 118, 9, BLACK);  // hour hand to 3
circle(512, 118, 6, BLACK);
for (let k = 0; k < 12; k++) {
  const a = (k / 12) * Math.PI * 2;
  circle(512 + Math.sin(a) * 38, 118 - Math.cos(a) * 38, 3, BLACK);
}

// ---- shelves ----
function shelf(y: number): void {
  rect(60, y, W - 120, 16, SHELF);
  rect(60, y + 16, W - 120, 8, SHELF_D);
}
shelf(430);
shelf(940);

// ================= CAKE (pretending to be untouched) =================
// plate
ellipse(300, 424, 190, 26, GRAY);
ellipse(300, 418, 190, 26, WHITE);
// cake body
rect(150, 300, 300, 118, CREAM);
ellipse(300, 300, 150, 42, PINK);
rect(150, 300, 300, 22, PINK);
// chocolate drip edge
for (let i = 0; i < 10; i++) circle(165 + i * 30, 330, 11, CHOC);
// cherries on top
circle(205, 282, 16, RED); circle(280, 272, 16, RED); circle(355, 282, 16, RED);
circle(200, 276, 5, WHITE); circle(275, 266, 5, WHITE); circle(350, 276, 5, WHITE);
// cut face on the cake's right side: pale sponge with chocolate layers
rect(436, 302, 16, 116, [255, 232, 190, 255]);
rect(436, 340, 16, 9, CHOC);
rect(436, 378, 16, 9, CHOC);
// cake's guilty eyes, looking away from the cut
eye(225, 368, 20, -7, -3);
eye(285, 368, 20, -7, -3);
line(228, 402, 272, 402, 7, BLACK); // flat "not me" mouth
// the stolen slice, pulled out and sitting apart on its own little plate
ellipse(548, 426, 96, 15, WHITE);
poly([[482, 392], [606, 356], [606, 424], [482, 424]], CREAM);
poly([[482, 330], [606, 356], [482, 392]], PINK);
line(486, 398, 602, 384, 8, CHOC);
circle(512, 344, 14, RED);
circle(507, 339, 4, WHITE);
// knife left in front of the slice, blade pointing at the evidence
poly([[618, 436], [708, 426], [710, 446], [620, 454]], [148, 164, 182, 255]);
line(618, 445, 708, 436, 3, BLACK);
line(556, 452, 618, 444, 15, BROWN_D);
circle(556, 452, 8, BROWN_D);
// crumb trail from the cake down toward the meeting
const crumbs: [number, number, number][] = [
  [470, 470, 8], [498, 502, 6], [468, 542, 7], [500, 584, 6], [466, 626, 8],
  [496, 668, 6], [460, 712, 7], [488, 756, 6], [452, 800, 7], [470, 838, 6],
];
for (const [x, y, r] of crumbs) circle(x, y, r, CRUMB);

// ================= MILK CARTON ON GUARD DUTY =================
// flashlight beam first (behind the carton hand)
for (let s = 0; s < 70; s++) {
  const t = s / 70;
  const bx = 800 - t * 245, by = 330 + t * 62;
  const rr = 14 + t * 58;
  for (let j = Math.floor(by - rr); j <= by + rr; j++)
    for (let i = Math.floor(bx - rr); i <= bx + rr; i++)
      if (Math.hypot(i - bx, j - by) <= rr) blend(i, j, BEAM, 0.07);
}
// carton body
rrect(770, 210, 150, 220, 10, MILK);
rect(770, 300, 150, 60, MILK_B);
tri(770, 210, 920, 210, 845, 150, MILK);
rect(822, 150, 46, 18, MILK_D); // cap
// guard cap: dark band + brim
rect(782, 196, 126, 26, MILK_D);
rect(782, 220, 150, 12, MILK_D);
// stern guard eyes looking left toward the cake
eye(812, 268, 17, -6, 0);
eye(862, 268, 17, -6, 0);
line(796, 244, 826, 252, 8, BLACK); // angled brows
line(880, 244, 850, 252, 8, BLACK);
line(820, 332, 862, 332, 7, BLACK); // firm mouth
// little badge
circle(845, 385, 15, YELLOW);
circle(845, 385, 7, ORANGE);
// arm holding the flashlight
line(790, 350, 806, 338, 16, MILK);
rect(782, 318, 44, 26, BLACK);
circle(788, 331, 10, YELLOW);
// legs / stance
rect(792, 430, 26, 34, MILK_D); rect(866, 430, 26, 34, MILK_D);
rect(784, 460, 40, 12, BLACK); rect(858, 460, 40, 12, BLACK);

// ================= LEFTOVER MEETING (lower shelf) =================
function tub(cx: number, cy: number, body: C, lid: C, lookDx: number, speaking: boolean): void {
  // tapered tub body, wider at the top
  poly([[cx - 80, cy - 56], [cx + 80, cy - 56], [cx + 66, cy + 62], [cx - 66, cy + 62]], body);
  if (speaking) {
    // lid hinged open, tilted up behind the tub; food visible inside
    poly([[cx - 88, cy - 62], [cx + 16, cy - 132], [cx + 42, cy - 110], [cx - 62, cy - 40]], lid);
    ellipse(cx, cy - 56, 62, 13, CREAM);
    circle(cx - 22, cy - 58, 8, CRUMB); circle(cx + 14, cy - 60, 7, CRUMB);
    // speech motion marks
    line(cx + 100, cy - 110, cx + 128, cy - 132, 8, YELLOW);
    line(cx + 108, cy - 78, cx + 140, cy - 78, 8, YELLOW);
    line(cx + 100, cy - 46, cx + 128, cy - 26, 8, YELLOW);
    // arm pointing sideways at the crumb evidence on the table
    line(cx + 52, cy + 8, cx + 98, cy + 40, 14, body);
    circle(cx + 102, cy + 42, 9, body);
  } else {
    // closed lid slab with a rim
    rrect(cx - 86, cy - 80, 172, 26, 9, lid);
    rect(cx - 86, cy - 58, 172, 6, BLACK);
    // arm resting toward the table
    const dir = lookDx > 0 ? 1 : -1;
    line(cx + dir * 66, cy + 18, cx + dir * 104, cy + 44, 14, body);
    circle(cx + dir * 108, cy + 46, 9, body);
  }
  eye(cx - 27, cy + 8, 16, lookDx, -2);
  eye(cx + 27, cy + 8, 16, lookDx, -2);
  if (speaking) ellipse(cx, cy + 38, 15, 10, BLACK);
  else line(cx - 14, cy + 40, cx + 14, cy + 40, 6, BLACK);
  // little feet
  rect(cx - 52, cy + 62, 22, 14, BLACK); rect(cx + 30, cy + 62, 22, 14, BLACK);
}
tub(512, 760, RED, ORANGE, 0, true);      // speaker behind the table, lid open
// small round table in front of the speaker
ellipse(512, 852, 205, 40, BROWN);
rect(497, 852, 30, 66, BROWN_D);
ellipse(512, 922, 88, 15, BROWN_D);
// tiny plate of crumbs on the table (the evidence under discussion)
ellipse(512, 840, 62, 14, WHITE);
circle(492, 834, 7, CRUMB); circle(518, 830, 6, CRUMB); circle(535, 836, 5, CRUMB);
tub(232, 846, GREEN, TEAL, 6, false);     // listener, looking right at speaker
tub(792, 846, ORANGE, RED, -6, false);    // listener, looking left at speaker

// background jars standing on the bottom shelf, in the corners
rrect(78, 846, 60, 94, 8, TEAL); rect(78, 846, 60, 16, MILK_D);
circle(108, 892, 12, CREAM);
rrect(886, 846, 60, 94, 8, GREEN); rect(886, 846, 60, 16, MILK_D);
circle(916, 892, 12, CREAM);

// ---- PNG encode (manual chunks + CRC32, zlib deflate) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcData = new Uint8Array(4 + data.length);
  crcData.set(out.subarray(4, 8), 0); crcData.set(data, 4);
  dv.setUint32(8 + data.length, crc32(crcData));
  return out;
}
const raw = new Uint8Array(H * (1 + W * 4));
for (let j = 0; j < H; j++) {
  raw[j * (1 + W * 4)] = 0;
  raw.set(buf.subarray(j * W * 4, (j + 1) * W * 4), j * (1 + W * 4) + 1);
}
const ihdr = new Uint8Array(13);
{
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  Buffer.from(chunk("IHDR", ihdr)),
  Buffer.from(chunk("IDAT", deflateSync(raw, { level: 9 }))),
  Buffer.from(chunk("IEND", new Uint8Array(0))),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + "/entry.png", png);
console.log("wrote " + outDir + "/entry.png " + png.length + " bytes");
