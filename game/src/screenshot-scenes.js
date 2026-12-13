// Deterministic scenes for the entry screenshots (?shot=cover|dawn|
// catch|shop). Each is a real game state the renderer draws exactly as
// in play — golden-hour fight, dawn cast, trophy card, dusk shop —
// with a catch log that shows what the day was worth.

import { SPECIES } from './fish-species-and-spots.js';

function fish(id, kg, value, hour, spot, trophy = false) {
  return {
    species: SPECIES.find((s) => s.id === id),
    kg, value, hour, spot, trophy,
    lengthCm: Math.round(14 + Math.cbrt(kg) * 26),
  };
}

function stockLog(g) {
  g.catches = [
    fish('bass', 1.84, 85, 17.9, 'Old Dock'),
    fish('trout', 1.12, 47, 16.8, 'Deep Channel'),
    fish('crappie', 0.62, 16, 15.4, 'Old Dock'),
    fish('perch', 0.41, 7, 11.2, 'Reed Shallows'),
    fish('bluegill', 0.3, 4, 8.6, 'Reed Shallows'),
  ];
  g.totalCatches = g.catches.length;
  g.bestCatch = g.catches[0];
}

export function setupShot(g, name) {
  g.muted = true;
  if (name === 'cover') {
    // Golden hour: a big bass leaps on a taut line, ledger full.
    stockLog(g);
    g.hour = 18.35; g.spotIdx = 1; g.baitId = 'spinner'; g.ownsSpinner = true;
    g.coins = 186; g.earnedToday = 159; g.target = 140; g.casts = 11;
    g.rodTier = 1;
    g.phase = 'fight';
    g.bobber = { x: 566, dip: 2 };
    g.fight = {
      fish: fish('bass', 2.87, 132, 18.35, 'Old Dock', true),
      dist: 0.46, tension: 0.71, strain: 0,
      surgeT: 2.4, surge: 0, warn: 0,
      x: 566, y: 392, leap: 0.38, reelClickT: 0, perfect: true,
    };
  } else if (name === 'dawn') {
    // First light in the reeds: bobber out, trout circling beneath.
    g.hour = 6.7; g.spotIdx = 0; g.baitId = 'worm';
    g.coins = 44; g.earnedToday = 14; g.target = 140; g.casts = 3;
    g.catches = [fish('bluegill', 0.34, 5, 6.4, 'Reed Shallows'), fish('perch', 0.52, 9, 6.55, 'Reed Shallows')];
    g.totalCatches = 2; g.bestCatch = g.catches[1];
    g.phase = 'waiting';
    g.bobber = { x: 618, dip: 0.4 };
    g.wait = { t: 3.4, biteAt: 4.6, nibbles: [], fish: fish('trout', 1.46, 61, 6.7, 'Reed Shallows'), reach: 0.62 };
    g.message = { text: 'Dawn on Mirror Lake', sub: 'Trout rise early in the shallows…', t: 0.4, ttl: 99 };
  } else if (name === 'catch') {
    // The trophy card: a golden koi at golden hour.
    stockLog(g);
    const koi = fish('koi', 2.41, 578, 18.1, 'Reed Shallows', true);
    g.catches.unshift(koi);
    g.bestCatch = koi;
    g.hour = 18.12; g.spotIdx = 0; g.baitId = 'corn'; g.baitStock.corn = 3;
    g.coins = 764; g.earnedToday = 737; g.target = 140; g.casts = 14;
    g.rodTier = 1; g.lineTier = 1;
    g.phase = 'caught';
    g.lastCatch = koi;
    g.bobber = { x: 540, dip: 0 };
  } else if (name === 'shop') {
    // Dusk at the deep channel, spending a fat day's earnings.
    stockLog(g);
    g.catches.unshift(fish('walleye', 2.63, 168, 19.2, 'Deep Channel', true));
    g.bestCatch = g.catches[0];
    g.hour = 19.35; g.spotIdx = 2; g.baitId = 'glow'; g.baitStock.glow = 1;
    g.coins = 342; g.earnedToday = 327; g.target = 140; g.casts = 16;
    g.rodTier = 1; g.lineTier = 1; g.ownsSpinner = true;
    g.phase = 'idle';
    g.shopOpen = true;
    g.shopCursor = 0;
  }
  return g;
}
