// The heart of the game: charge the cast, watch the bobber, strike on
// the bite, then work the tension meter — reel to gain line, ease off
// when the fish surges, and never let the strain find the line's limit.

import { CAST_MIN_X, CAST_MAX_X, ROD_TIP, WATER_Y, CAST_CLOCK_COST } from './config-palette-and-tuning.js';
import { rollSpecies, rollFish, SPOTS } from './fish-species-and-spots.js';
import { spot, rod, line, baitAvailable, say, recordCatch, splash, dayOver, gradeDay } from './lake-state-and-day.js';
import { clamp } from './seeded-random.js';
import { playSound } from './sound-synth.js';

export function startDay(g) {
  g.phase = 'idle';
  say(g, 'Dawn on Mirror Lake', 'Hold SPACE or mouse to charge your cast. B opens the tackle shop.', 4);
}

// ---- the one-button verb, pressed and released ------------------------
export function pressAction(g) {
  if (g.shopOpen || g.helpOpen) return;
  if (g.phase === 'title') { startDay(g); return; }
  if (g.phase === 'dayend') return; // handled by its own button/keys
  if (g.phase === 'caught') { dismissCatch(g); return; }
  if (g.phase === 'idle') {
    if (dayOver(g)) { endDay(g); return; }
    if (!baitAvailable(g, g.baitId)) {
      say(g, `No ${g.baitId} left`, 'Falling back to a garden worm. B for the shop.');
      g.baitId = 'worm';
    }
    g.phase = 'charging';
    g.power = 0; g.powerDir = 1;
    return;
  }
  if (g.phase === 'waiting') {
    // A hopeful tug too early: the fish spooks, the cast is wasted.
    say(g, 'Too eager!', 'Wait for the bobber to plunge and the ! to flash.');
    playSound(g, 'miss');
    endCast(g);
    return;
  }
  if (g.phase === 'bite') { strikeHook(g); return; }
  // fight: holding is read continuously in updateFight
}

export function releaseAction(g) {
  if (g.phase === 'charging') launchCast(g);
}

function launchCast(g) {
  const reach = clamp(g.power * (0.72 + g.aim * 0.42) + rod(g).castBonus, 0.04, 1);
  const toX = CAST_MIN_X + reach * (CAST_MAX_X - CAST_MIN_X);
  g.cast = { t: 0, dur: 0.62 + reach * 0.35, fromX: ROD_TIP.x, fromY: ROD_TIP.y, toX, toY: WATER_Y + 4, reach };
  g.phase = 'casting';
  g.casts++;
  g.hour = Math.min(20.6, g.hour + CAST_CLOCK_COST * 0.4);
  if (g.baitId === 'corn' || g.baitId === 'glow') g.baitStock[g.baitId]--;
  playSound(g, 'cast');
}

function landCast(g) {
  const { toX, reach } = g.cast;
  g.cast = null;
  g.bobber = { x: toX, dip: 0 };
  splash(g, toX, WATER_Y + 2, 14);
  playSound(g, 'splash');
  // Who is down there? Spot, hour, bait, distance and luck decide.
  const species = rollSpecies(g.rng, {
    spotId: spot(g).id, hour: g.hour, baitId: g.baitId,
    farCast: reach, luck: rod(g).luck,
  });
  const fish = rollFish(g.rng, species);
  const speed = spot(g).biteSpeed * (g.baitId === 'worm' ? 0.92 : 1.12);
  const biteAt = g.rng.range(2.4, 6.2) / speed;
  const nibbles = [];
  const n = g.rng.int(1, 3);
  for (let i = 0; i < n; i++) nibbles.push(biteAt * g.rng.range(0.3, 0.88));
  g.wait = { t: 0, biteAt, nibbles: nibbles.sort((a, b) => a - b), fish, reach };
  g.phase = 'waiting';
}

function strikeHook(g) {
  const { fish, reach } = g.bite;
  const quality = 1 - Math.abs(g.bite.t / g.bite.window - 0.45) * 1.6; // sweet spot mid-window
  const perfect = quality > 0.78;
  g.bite = null;
  const fight = fish.species.fight;
  g.fight = {
    fish,
    dist: clamp(0.42 + reach * 0.42 + fight * 0.12, 0.35, 0.95),
    tension: 0.25,
    strain: 0,
    surgeT: g.rng.range(1.6, 3.2),
    surge: 0,               // seconds of surge left
    warn: 0,                // telegraph before a surge
    x: g.bobber.x, y: WATER_Y + 90 + fight * 120,
    leap: 0,
    reelClickT: 0,
    perfect,
  };
  g.phase = 'fight';
  splash(g, g.bobber.x, WATER_Y + 2, 22);
  playSound(g, 'hook');
  say(g, perfect ? 'Perfect hook!' : 'Hooked!',
    `${fish.species.name} — hold to reel, ease off when it surges.`, 2.2);
}

function endCast(g) {
  g.wait = null; g.bite = null; g.bobber = null; g.cast = null;
  g.phase = dayOver(g) ? 'idle' : 'idle';
  if (dayOver(g)) endDay(g);
}

function loseFish(g, reason) {
  g.escapes++;
  g.fight = null;
  playSound(g, reason === 'snap' ? 'snap' : 'miss');
  say(g,
    reason === 'snap' ? 'The line snapped!' : 'It shook the hook…',
    reason === 'snap' ? 'Ease off in the red — or buy a stronger line (B).' : 'Keep the tension in the green to hold it.',
    3);
  endCast(g);
}

function landFish(g) {
  const fish = g.fight.fish;
  g.fight = null;
  recordCatch(g, fish);
  g.phase = 'caught';
  splash(g, 300, WATER_Y + 2, 30, '#ffe9a8');
  playSound(g, 'catch');
  setTimeout(() => playSound(g, 'coin'), 380);
}

export function dismissCatch(g) {
  g.lastCatch = null;
  g.bobber = null;
  if (dayOver(g)) { endDay(g); return; }
  g.phase = 'idle';
}

export function endDay(g) {
  g.phase = 'dayend';
  g.dayGrade = gradeDay(g);
  g.fight = null; g.bite = null; g.wait = null; g.bobber = null; g.cast = null;
  playSound(g, 'dusk');
}

// ---- per-frame updates -------------------------------------------------
export function updateGame(g, dt, held) {
  if (g.shopOpen || g.helpOpen) return;
  switch (g.phase) {
    case 'charging': {
      g.power += g.powerDir * dt * 1.15;
      if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
      if (g.power <= 0 && g.powerDir < 0) { g.power = 0; g.powerDir = 1; }
      break;
    }
    case 'casting': {
      g.cast.t += dt;
      if (g.cast.t >= g.cast.dur) landCast(g);
      break;
    }
    case 'waiting': {
      const w = g.wait;
      w.t += dt;
      g.bobber.dip = Math.max(0, g.bobber.dip - dt * 3);
      while (w.nibbles.length && w.t >= w.nibbles[0]) {
        w.nibbles.shift();
        g.bobber.dip = 1;
        g.ripples.push({ x: g.bobber.x, y: WATER_Y + 6, r: 3, life: 0, ttl: 1.1 });
        playSound(g, 'nibble');
      }
      if (w.t >= w.biteAt) {
        g.bite = { t: 0, window: 0.82 + rod(g).luck * 0.25, fish: w.fish, reach: w.reach };
        g.wait = null;
        g.phase = 'bite';
        g.bobber.dip = 2.2;
        splash(g, g.bobber.x, WATER_Y + 2, 12);
        playSound(g, 'bite');
      }
      break;
    }
    case 'bite': {
      g.bite.t += dt;
      if (g.bite.t >= g.bite.window) {
        say(g, 'It got away…', 'Strike the moment the ! flashes.');
        playSound(g, 'miss');
        g.escapes++;
        endCast(g);
      }
      break;
    }
    case 'fight': updateFight(g, dt, held); break;
    default: break;
  }
}

function updateFight(g, dt, held) {
  const f = g.fight;
  const strength = f.fish.species.fight * (0.75 + Math.min(1, f.fish.kg / 6) * 0.45);
  // Surge cycle: warn (fish shakes, !) then surge (hard run).
  if (f.surge > 0) {
    f.surge -= dt;
  } else if (f.warn > 0) {
    f.warn -= dt;
    if (f.warn <= 0) { f.surge = g.rng.range(0.7, 1.15); playSound(g, 'surge'); }
  } else {
    f.surgeT -= dt;
    if (f.surgeT <= 0) { f.warn = 0.45; f.surgeT = g.rng.range(2.0, 3.8) - strength; }
  }
  const surging = f.surge > 0;
  if (held) {
    // Reeling gains line but loads the tension; surges load it far more.
    f.dist -= dt * 0.17 * rod(g).reelPower * (1 - strength * 0.42) * (surging ? 0.25 : 1);
    f.tension += dt * (0.34 + strength * 0.5) * (surging ? 2.1 : 1);
    f.reelClickT -= dt;
    if (f.reelClickT <= 0) { f.reelClickT = 0.09; playSound(g, 'reel'); }
  } else {
    f.tension -= dt * 1.15;
    f.dist += dt * 0.028 * strength * (surging ? 3.2 : 1); // it takes line back
  }
  if (surging && !held) f.tension += dt * 0.22 * strength;
  f.tension = clamp(f.tension, 0, 1.12);
  // Strain only builds deep in the red; a better line forgives more.
  if (f.tension > 0.84) f.strain += dt * (f.tension - 0.84) * 2.6 / line(g).strength;
  else f.strain = Math.max(0, f.strain - dt * 0.35);
  // The fish runs side to side and sometimes leaps clear of the water.
  f.x += Math.sin(g.time * (1.6 + strength)) * dt * 90 * (surging ? 1.8 : 1);
  f.x = clamp(f.x, 300, 850);
  const targetY = WATER_Y + 60 + f.dist * 260 + Math.sin(g.time * 2.3) * 22;
  f.y += (targetY - f.y) * Math.min(1, dt * 3);
  if (f.leap > 0) f.leap -= dt;
  else if (g.rng.chance(dt * (surging ? 0.9 : 0.22))) {
    f.leap = 0.7;
    splash(g, f.x, WATER_Y + 2, 18);
  }
  if (f.strain >= 1) { loseFish(g, 'snap'); return; }
  if (f.dist >= 1.04) { loseFish(g, 'run'); return; }
  if (f.dist <= 0.03) landFish(g);
}

export function chooseSpot(g, idx) {
  if (idx === g.spotIdx || !['idle', 'title'].includes(g.phase)) return;
  g.spotIdx = idx;
  say(g, SPOTS[idx].name, SPOTS[idx].blurb, 2.4);
}

export function cycleBait(g, dir = 1) {
  const ids = ['worm', 'corn', 'spinner', 'glow'];
  let i = ids.indexOf(g.baitId);
  for (let step = 0; step < ids.length; step++) {
    i = (i + dir + ids.length) % ids.length;
    if (baitAvailable(g, ids[i])) { g.baitId = ids[i]; break; }
  }
  const stock = g.baitId === 'worm' ? 'endless' : g.baitId === 'spinner' ? 'reusable' : `×${g.baitStock[g.baitId]}`;
  say(g, `Bait: ${g.baitId === 'worm' ? 'Garden Worm' : g.baitId}`, `Stock ${stock}. Q/E to change, B for the shop.`, 1.8);
}
