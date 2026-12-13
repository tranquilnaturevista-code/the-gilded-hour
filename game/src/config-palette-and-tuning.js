// THE GILDED HOUR — shared tuning: logical size, lake geometry, the
// dawn-to-dusk clock, and the colour story each hour of the day tells.

export const W = 1280;
export const H = 720;

// The lake occupies the left of the frame; the ledger panel the right.
export const LAKE_W = 884;
export const PANEL_X = 884;
export const WATER_Y = 318;          // surface line of Mirror Lake
export const DOCK_X = 168;           // where the angler stands
export const ROD_TIP = { x: 252, y: 196 };
export const CAST_MIN_X = 330;
export const CAST_MAX_X = 848;

// One fishing day, 06:00 to 20:00. The clock creeps in real time and
// jumps a little with every cast, so a day is about twenty good casts.
export const DAY_START = 6;
export const DAY_END = 20;
export const CLOCK_RATE = 1 / 150;   // game-hours per real second, idle
export const CAST_CLOCK_COST = 0.32; // game-hours a cast and wait costs

export function hourName(hour) {
  if (hour < 7.5) return 'Dawn';
  if (hour < 11) return 'Morning';
  if (hour < 14.5) return 'Midday';
  if (hour < 17.5) return 'Afternoon';
  if (hour < 19) return 'Golden hour';
  return 'Dusk';
}

// Keyframed sky/water palettes; paletteAt() lerps between neighbours so
// the whole lake re-lights itself as the day runs down.
const KEYS = [
  { h: 6.0, skyTop: '#2e4470', skyMid: '#7d7fae', skyLow: '#f2a56b', sun: '#ffd9a0', waterTop: '#3d6a8a', waterDeep: '#17394f', hill: '#2c4a52', hillFar: '#4a6a72', glow: 0.55 },
  { h: 8.0, skyTop: '#4a90c4', skyMid: '#8fc3e2', skyLow: '#f7dcb0', sun: '#fff0c0', waterTop: '#3f84a8', waterDeep: '#1a4a66', hill: '#2f5d4a', hillFar: '#5d8a72', glow: 0.35 },
  { h: 12.5, skyTop: '#3a8fd0', skyMid: '#9fd4ec', skyLow: '#e8f4f2', sun: '#fffbe8', waterTop: '#2f92b4', waterDeep: '#155a78', hill: '#2c6248', hillFar: '#649a7c', glow: 0.18 },
  { h: 16.5, skyTop: '#4a86bc', skyMid: '#a8c8dc', skyLow: '#f7d9a0', sun: '#ffe9b0', waterTop: '#35809e', waterDeep: '#1a4e66', hill: '#2c5a44', hillFar: '#5d8a6a', glow: 0.3 },
  { h: 18.6, skyTop: '#4a4a86', skyMid: '#b06a8a', skyLow: '#fb9a52', sun: '#ffb060', waterTop: '#4a6a92', waterDeep: '#1c3450', hill: '#2a4250', hillFar: '#54687a', glow: 0.8 },
  { h: 20.0, skyTop: '#1c2447', skyMid: '#4a4470', skyLow: '#c46a5e', sun: '#ff9a5e', waterTop: '#2c4a6e', waterDeep: '#101f38', hill: '#1c2e3a', hillFar: '#35485c', glow: 0.65 },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function paletteAt(hour) {
  const h = Math.max(DAY_START, Math.min(DAY_END, hour));
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h < h) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = Math.max(0, Math.min(1, (h - a.h) / (b.h - a.h)));
  const out = { glow: a.glow + (b.glow - a.glow) * t };
  for (const k of ['skyTop', 'skyMid', 'skyLow', 'sun', 'waterTop', 'waterDeep', 'hill', 'hillFar']) {
    out[k] = mix(a[k], b[k], t);
  }
  // Sun arcs east (left) to west (right), peaking at midday.
  const dayT = (h - DAY_START) / (DAY_END - DAY_START);
  out.sunX = 120 + dayT * (LAKE_W - 220);
  out.sunY = 268 - Math.sin(dayT * Math.PI) * 196;
  out.dayT = dayT;
  return out;
}

export const INK = '#f4ead2';
export const INK_DIM = '#c9bfa4';
export const PANEL_BG = '#16282e';
export const PANEL_EDGE = '#2c4a4a';
export const GOLD = '#f2c14e';
export const TEAL = '#3fbfae';
export const RED = '#e4572e';

export const FONT_TITLE = '700 54px Georgia, "Times New Roman", serif';
export const FONT_HEAD = '700 19px Georgia, "Times New Roman", serif';
export const FONT_BODY = '15px "Segoe UI", system-ui, sans-serif';
export const FONT_SMALL = '12.5px "Segoe UI", system-ui, sans-serif';
export const FONT_TINY = '11px "Segoe UI", system-ui, sans-serif';
