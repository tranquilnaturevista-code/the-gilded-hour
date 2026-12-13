// The lake's inhabitants and the tackle that tempts them. Every species
// has a home spot, a favourite hour, a bait it cannot resist, a fight in
// it, and a price at the evening market — where and when you cast, and
// what is on the hook, decide what rises.

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    blurb: 'Warm, weedy, generous. Small fish, quick bites.',
    biteSpeed: 1.35, depth: 0.35,
  },
  {
    id: 'dock', name: 'Old Dock', key: '2',
    blurb: 'Shade and pilings. A bit of everything swims here.',
    biteSpeed: 1.0, depth: 0.6,
  },
  {
    id: 'deep', name: 'Deep Channel', key: '3',
    blurb: 'Cold dark water. Slow bites, serious fish.',
    biteSpeed: 0.72, depth: 1.0,
  },
];

// rarity: 0 common … 4 legendary. fight: how hard it pulls (0..1).
// spots/times/baits: affinity multipliers (missing = 1).
export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill', rarity: 0, kg: [0.08, 0.45], price: 14, fight: 0.16,
    body: '#5e8f6e', belly: '#e8d98a', fin: '#3d6a52', pattern: 'bars',
    spots: { reeds: 2.4, dock: 1.2, deep: 0.25 }, baits: { worm: 1.6, corn: 1.3 } },
  { id: 'perch', name: 'Yellow Perch', rarity: 0, kg: [0.12, 0.7], price: 18, fight: 0.22,
    body: '#c9a83c', belly: '#f2e2a8', fin: '#d97b36', pattern: 'bars',
    spots: { reeds: 1.6, dock: 1.5, deep: 0.5 }, baits: { worm: 1.5, spinner: 1.2 } },
  { id: 'crappie', name: 'Crappie', rarity: 1, kg: [0.25, 1.1], price: 26, fight: 0.3,
    body: '#8a9a8e', belly: '#e4e8dc', fin: '#5c6e60', pattern: 'spots',
    spots: { reeds: 1.2, dock: 2.2, deep: 0.6 }, times: { dawn: 1.5, dusk: 1.6 }, baits: { worm: 1.4, glow: 1.3 } },
  { id: 'sunfish', name: 'Pumpkinseed', rarity: 1, kg: [0.1, 0.5], price: 30, fight: 0.2,
    body: '#d98a3c', belly: '#f7c95e', fin: '#b85c2e', pattern: 'spots',
    spots: { reeds: 2.0, dock: 0.8, deep: 0.15 }, baits: { corn: 1.9, worm: 1.2 } },
  { id: 'trout', name: 'Rainbow Trout', rarity: 2, kg: [0.4, 2.4], price: 42, fight: 0.52,
    body: '#7fae9e', belly: '#f2e8e0', fin: '#c46a7a', pattern: 'rainbow',
    spots: { reeds: 0.5, dock: 1.0, deep: 1.7 }, times: { dawn: 1.7, morning: 1.3, midday: 0.55 },
    baits: { spinner: 2.0, worm: 1.1 } },
  { id: 'bass', name: 'Largemouth Bass', rarity: 2, kg: [0.6, 3.6], price: 46, fight: 0.62,
    body: '#4e7d4a', belly: '#e6ecca', fin: '#37593a', pattern: 'stripe',
    spots: { reeds: 1.5, dock: 1.6, deep: 0.9 }, times: { dawn: 1.4, golden: 1.6, dusk: 1.4 },
    baits: { spinner: 1.8, worm: 1.0 } },
  { id: 'catfish', name: 'Channel Catfish', rarity: 2, kg: [0.8, 5.5], price: 38, fight: 0.58,
    body: '#5a6e7d', belly: '#cfd8dc', fin: '#43555f', pattern: 'whiskers',
    spots: { reeds: 0.4, dock: 1.1, deep: 1.9 }, times: { dusk: 1.9, golden: 1.3, midday: 0.5 },
    baits: { worm: 1.7, corn: 1.2 } },
  { id: 'walleye', name: 'Walleye', rarity: 3, kg: [0.7, 4.2], price: 64, fight: 0.66,
    body: '#9a8a4e', belly: '#ece2bc', fin: '#6e6238', pattern: 'spots',
    spots: { reeds: 0.25, dock: 0.9, deep: 2.1 }, times: { dusk: 2.0, dawn: 1.4, midday: 0.35 },
    baits: { glow: 1.9, spinner: 1.3 } },
  { id: 'pike', name: 'Northern Pike', rarity: 3, kg: [1.2, 7.0], price: 58, fight: 0.78,
    body: '#5d7d52', belly: '#e2ecca', fin: '#46603e', pattern: 'spots',
    spots: { reeds: 1.1, dock: 0.8, deep: 1.5 }, times: { morning: 1.3, afternoon: 1.2 },
    baits: { spinner: 2.2 } },
  { id: 'sturgeon', name: 'Lake Sturgeon', rarity: 4, kg: [4, 16], price: 72, fight: 0.92,
    body: '#6e7a72', belly: '#d8dcd2', fin: '#525e56', pattern: 'plates',
    spots: { reeds: 0.05, dock: 0.35, deep: 2.4 }, times: { dusk: 1.5, dawn: 1.2 },
    baits: { worm: 1.4, glow: 1.2 } },
  { id: 'koi', name: 'Golden Koi', rarity: 4, kg: [0.8, 3.2], price: 160, fight: 0.7,
    body: '#e8a83c', belly: '#fbe8b8', fin: '#f2c14e', pattern: 'koi',
    spots: { reeds: 1.4, dock: 1.0, deep: 0.7 }, times: { golden: 2.6, dawn: 1.5 },
    baits: { corn: 2.2, glow: 1.4 } },
  { id: 'mooncarp', name: 'Moon Carp', rarity: 4, kg: [1.5, 6.5], price: 120, fight: 0.82,
    body: '#b8c4d4', belly: '#eef2f8', fin: '#8a9ab2', pattern: 'moon',
    spots: { reeds: 0.6, dock: 1.0, deep: 1.6 }, times: { dusk: 3.2, dawn: 0.4, midday: 0.1 },
    baits: { glow: 2.4, corn: 1.2 } },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Fine', 'Rare', 'Legendary'];
export const RARITY_COLORS = ['#b8c4b8', '#7fd4a8', '#5ec8e6', '#c49af2', '#f2c14e'];

// Base abundance by rarity, before spot/time/bait affinity.
const RARITY_WEIGHT = [100, 46, 20, 7, 1.6];

export function timeBand(hour) {
  if (hour < 7.5) return 'dawn';
  if (hour < 11) return 'morning';
  if (hour < 14.5) return 'midday';
  if (hour < 17.5) return 'afternoon';
  if (hour < 19) return 'golden';
  return 'dusk';
}

// Pick the fish that takes the bait. farCast (0 near … 1 far) and gear
// luck tilt the table toward the deep, the heavy and the rare.
export function rollSpecies(rng, { spotId, hour, baitId, farCast, luck }) {
  const band = timeBand(hour);
  return rng.weighted(SPECIES, (sp) => {
    let w = RARITY_WEIGHT[sp.rarity];
    w *= sp.spots?.[spotId] ?? 1;
    w *= sp.times?.[band] ?? 1;
    w *= sp.baits?.[baitId] ?? 0.75;
    if (sp.rarity >= 2) w *= 0.55 + farCast * 1.15;      // far casts find better fish
    if (sp.rarity >= 3) w *= 1 + luck * 0.9;             // lucky tackle helps
    return w;
  });
}

// A hooked individual: weight skews small, a trophy is a story.
export function rollFish(rng, species) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rng(), 1.7);
  const kg = lo + (hi - lo) * t;
  const trophy = t > 0.86;
  const value = Math.max(2, Math.round(kg * species.price * (trophy ? 1.5 : 1)));
  return { species, kg, value, trophy, lengthCm: Math.round(14 + Math.cbrt(kg) * 26) };
}

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', cost: 0, blurb: 'Free, honest, everything nibbles it.' },
  { id: 'corn', name: 'Sweet Corn', cost: 6, blurb: 'Koi and panfish cannot walk past it.' },
  { id: 'spinner', name: 'Brass Spinner', cost: 14, blurb: 'Flash for trout, bass and pike.' },
  { id: 'glow', name: 'Glow Lure', cost: 22, blurb: 'Shines at dusk for walleye and moon carp.' },
];

export const RODS = [
  { name: 'Cane Pole', cost: 0, castBonus: 0, reelPower: 1.0, luck: 0 },
  { name: 'Split-Bamboo Rod', cost: 90, castBonus: 0.12, reelPower: 1.18, luck: 0.15 },
  { name: 'Graphite Rod', cost: 240, castBonus: 0.24, reelPower: 1.38, luck: 0.35 },
  { name: 'Master’s Fly Rod', cost: 520, castBonus: 0.38, reelPower: 1.62, luck: 0.6 },
];

export const LINES = [
  { name: 'Cotton Line', cost: 0, strength: 1.0 },
  { name: 'Braided Line', cost: 70, strength: 1.35 },
  { name: 'Steel Leader', cost: 190, strength: 1.75 },
  { name: 'Moonwire Line', cost: 420, strength: 2.3 },
];
