// Game state for one day on Mirror Lake: the clock, the purse, the
// catch log, the tackle box, and everything swimming under the surface.

import { DAY_START, DAY_END, CLOCK_RATE } from './config-palette-and-tuning.js';
import { BAITS, RODS, LINES, SPOTS } from './fish-species-and-spots.js';
import { clamp } from './seeded-random.js';

export function createGame(rng) {
  const g = {
    rng,
    phase: 'title',            // title | idle | charging | casting | waiting | bite | fight | caught | dayend
    shopOpen: false,
    helpOpen: false,
    muted: false,
    time: 0,                   // seconds since boot, drives animation
    day: 1,
    hour: DAY_START,
    coins: 30,
    earnedToday: 0,
    target: 140,               // coins the market stall wants by dusk
    catches: [],               // today's log, newest first
    totalCatches: 0,
    bestCatch: null,
    casts: 0,
    escapes: 0,
    spotIdx: 1,                // start on the Old Dock
    baitId: 'worm',
    baitStock: { corn: 4, glow: 2 },   // worm is free, spinner is owned once bought
    ownsSpinner: false,
    rodTier: 0,
    lineTier: 0,
    aim: 0.55,                 // 0 near bank … 1 far shore
    power: 0,
    powerDir: 1,
    cast: null,                // { t, fromX, fromY, toX, toY }
    bobber: null,              // { x, dip }
    wait: null,                // { t, biteAt, nibbles:[], fish }
    bite: null,                // { t, window, fish }
    fight: null,               // { fish, dist, tension, strain, surge, surgeT, x, y, leap }
    lastCatch: null,
    message: null,             // { text, sub, t, ttl }
    particles: [],
    ripples: [],
    shadows: [],               // ambient fish silhouettes under the surface
    birds: [],
    jumper: null,              // a fish arcing out of the water, for joy
    shopCursor: 0,
    dayGrade: null,
  };
  for (let i = 0; i < 8; i++) g.shadows.push(newShadow(g, true));
  for (let i = 0; i < 5; i++) {
    g.birds.push({ x: rng.range(0, 884), y: rng.range(40, 150), v: rng.range(9, 20), ph: rng.range(0, 6) });
  }
  return g;
}

export function newShadow(g, anywhere = false) {
  const dir = g.rng.chance(0.5) ? 1 : -1;
  return {
    x: anywhere ? g.rng.range(60, 850) : (dir > 0 ? -40 : 920),
    y: g.rng.range(352, 640),
    dir,
    v: g.rng.range(14, 42),
    size: g.rng.range(16, 46),
    ph: g.rng.range(0, 6.28),
    hue: g.rng.pick(['#1d4258', '#24506a', '#173a4e', '#2c5a68']),
  };
}

export const spot = (g) => SPOTS[g.spotIdx];
export const rod = (g) => RODS[g.rodTier];
export const line = (g) => LINES[g.lineTier];
export const bait = (g) => BAITS.find((b) => b.id === g.baitId);

export function baitAvailable(g, id) {
  if (id === 'worm') return true;
  if (id === 'spinner') return g.ownsSpinner;
  return (g.baitStock[id] ?? 0) > 0;
}

export function say(g, text, sub = '', ttl = 2.6) {
  g.message = { text, sub, t: 0, ttl };
}

// The clock only runs while you fish; the title and the shop hold it.
export function advanceClock(g, dt) {
  if (g.phase === 'title' || g.phase === 'dayend' || g.shopOpen || g.helpOpen) return;
  g.hour = Math.min(DAY_END + 0.6, g.hour + dt * CLOCK_RATE);
}

export const dayOver = (g) => g.hour >= DAY_END;

export function recordCatch(g, fish) {
  const entry = { ...fish, hour: g.hour, spot: spot(g).name };
  g.catches.unshift(entry);
  g.totalCatches++;
  g.coins += fish.value;
  g.earnedToday += fish.value;
  if (!g.bestCatch || fish.value > g.bestCatch.value) g.bestCatch = entry;
  g.lastCatch = entry;
  return entry;
}

export function gradeDay(g) {
  const ratio = g.earnedToday / g.target;
  const legendaries = g.catches.filter((c) => c.species.rarity >= 4).length;
  if (ratio >= 1.6 || legendaries >= 2) return { grade: 'S', title: 'Legend of Mirror Lake' };
  if (ratio >= 1.15) return { grade: 'A', title: 'The market stall sings' };
  if (ratio >= 0.8) return { grade: 'B', title: 'A fine day’s fishing' };
  if (ratio >= 0.45) return { grade: 'C', title: 'Supper, at least' };
  return { grade: 'D', title: 'The fish tell stories about you' };
}

export function startNextDay(g) {
  g.day++;
  g.hour = DAY_START;
  g.earnedToday = 0;
  g.catches = [];
  g.target = Math.round(g.target * 1.45);
  g.phase = 'idle';
  g.fight = null; g.bite = null; g.wait = null; g.bobber = null;
  say(g, `Day ${g.day} on Mirror Lake`, `The stall wants ${g.target} coins by dusk.`);
}

// ---- the tackle shop -------------------------------------------------
// Rows are rebuilt each open so prices and ownership are always current.
export function shopRows(g) {
  const rows = [];
  const nextRod = RODS[g.rodTier + 1];
  rows.push(nextRod
    ? { kind: 'rod', name: nextRod.name, cost: nextRod.cost, blurb: 'Casts farther, reels stronger, luckier.', owned: false }
    : { kind: 'rod', name: rod(g).name, cost: 0, blurb: 'The finest rod on the lake. Yours.', owned: true });
  const nextLine = LINES[g.lineTier + 1];
  rows.push(nextLine
    ? { kind: 'line', name: nextLine.name, cost: nextLine.cost, blurb: 'Holds more tension before it snaps.', owned: false }
    : { kind: 'line', name: line(g).name, cost: 0, blurb: 'It has never snapped. It never will.', owned: true });
  for (const b of BAITS.slice(1)) {
    if (b.id === 'spinner') {
      rows.push({ kind: 'bait', id: b.id, name: b.name, cost: b.cost, blurb: b.blurb, owned: g.ownsSpinner, note: g.ownsSpinner ? 'owned' : 'reusable' });
    } else {
      rows.push({ kind: 'bait', id: b.id, name: `${b.name} ×5`, cost: b.cost, blurb: b.blurb, owned: false, note: `in box: ${g.baitStock[b.id] ?? 0}` });
    }
  }
  return rows;
}

export function buyRow(g, row) {
  if (row.owned) { say(g, 'Already yours', ''); return false; }
  if (g.coins < row.cost) { say(g, 'Not enough coins', `You need ${row.cost - g.coins} more.`); return false; }
  g.coins -= row.cost;
  if (row.kind === 'rod') g.rodTier++;
  else if (row.kind === 'line') g.lineTier++;
  else if (row.id === 'spinner') g.ownsSpinner = true;
  else g.baitStock[row.id] = (g.baitStock[row.id] ?? 0) + 5;
  say(g, `Bought ${row.name}`, 'Tight lines.');
  return true;
}

export function splash(g, x, y, n = 16, color = '#dff2f2') {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y,
      vx: g.rng.range(-70, 70), vy: g.rng.range(-190, -40),
      life: 0, ttl: g.rng.range(0.35, 0.8), r: g.rng.range(1.4, 3.4), color,
    });
  }
  g.ripples.push({ x, y: y + 2, r: 4, life: 0, ttl: 1.6 });
}

export function updateAmbient(g, dt) {
  for (const s of g.shadows) {
    s.x += s.dir * s.v * dt;
    s.ph += dt * 3;
    if (s.x < -70 || s.x > 950) Object.assign(s, newShadow(g));
  }
  for (const b of g.birds) {
    b.x += b.v * dt; b.ph += dt * 6;
    if (b.x > 920) { b.x = -30; b.y = g.rng.range(40, 150); }
  }
  if (!g.jumper && g.rng.chance(dt * 0.14)) {
    g.jumper = { x: g.rng.range(320, 820), t: 0, dur: 0.85, dir: g.rng.chance(0.5) ? 1 : -1, size: g.rng.range(20, 34) };
  }
  if (g.jumper) {
    g.jumper.t += dt;
    if (g.jumper.t >= g.jumper.dur) { splash(g, g.jumper.x + g.jumper.dir * 46, 320, 10); g.jumper = null; }
  }
  g.particles = g.particles.filter((p) => {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt;
    return p.life < p.ttl;
  });
  g.ripples = g.ripples.filter((r) => {
    r.life += dt; r.r += 46 * dt;
    return r.life < r.ttl;
  });
  if (g.message) {
    g.message.t += dt;
    if (g.message.t > g.message.ttl) g.message = null;
  }
}

export { clamp };
