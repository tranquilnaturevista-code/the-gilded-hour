// Painting Mirror Lake: a keyframed dawn-to-dusk sky, layered hills and
// pines, living water, the dock and its angler, the bending rod, the
// line, and every fish drawn from its species' colours and pattern.

import { W, H, LAKE_W, WATER_Y, ROD_TIP, CAST_MIN_X, CAST_MAX_X, paletteAt, GOLD, RED } from './config-palette-and-tuning.js';
import { clamp, lerp } from './seeded-random.js';

export function rodTipPos(g) {
  let bend = Math.sin(g.time * 1.4) * 2;
  if (g.phase === 'charging') bend = -14 - g.power * 26;
  if (g.phase === 'casting') bend = 22 * Math.sin(Math.min(1, g.cast.t / g.cast.dur) * Math.PI);
  if (g.phase === 'waiting' || g.phase === 'bite') bend = 7 + (g.bobber?.dip ?? 0) * 5;
  if (g.phase === 'fight') bend = 16 + g.fight.tension * 44;
  if (g.phase === 'caught') bend = 10;
  return { x: ROD_TIP.x + bend * 0.55, y: ROD_TIP.y + bend };
}

// Where the line currently ends: lure in flight, bobber, or hooked fish.
export function lineEndPos(g) {
  if (g.phase === 'casting' && g.cast) {
    const t = clamp(g.cast.t / g.cast.dur, 0, 1);
    return {
      x: lerp(g.cast.fromX, g.cast.toX, t),
      y: lerp(g.cast.fromY, g.cast.toY, t) - Math.sin(t * Math.PI) * (120 + g.cast.reach * 90),
    };
  }
  if ((g.phase === 'waiting' || g.phase === 'bite') && g.bobber) {
    return { x: g.bobber.x, y: WATER_Y + 3 + Math.sin(g.time * 2.6) * 2 + g.bobber.dip * 7 };
  }
  if (g.phase === 'fight' && g.fight) return fishPos(g);
  return null;
}

export function fishPos(g) {
  const f = g.fight;
  if (f.leap > 0) {
    const t = 1 - f.leap / 0.7;
    return { x: f.x, y: WATER_Y - Math.sin(t * Math.PI) * 86, leapT: t };
  }
  return { x: f.x, y: Math.min(f.y, WATER_Y + 26), leapT: 0 };
}

export function drawScene(ctx, g) {
  const pal = paletteAt(g.hour);
  drawSky(ctx, g, pal);
  drawHills(ctx, g, pal);
  drawWater(ctx, g, pal);
  drawSpotDressing(ctx, g, pal);
  drawUnderwater(ctx, g, pal);
  drawDockAndAngler(ctx, g, pal);
  drawLineAndTackle(ctx, g, pal);
  drawParticles(ctx, g);
  if (g.phase === 'idle' || g.phase === 'charging') drawAimAndPower(ctx, g);
  drawVignette(ctx, pal);
}

function drawSky(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LAKE_W, WATER_Y);
  // Sun with a soft halo; at dusk it kisses the treeline.
  const halo = ctx.createRadialGradient(pal.sunX, pal.sunY, 4, pal.sunX, pal.sunY, 150);
  halo.addColorStop(0, 'rgba(255,214,140,0.85)');
  halo.addColorStop(0.25, `rgba(255,180,110,${0.35 * pal.glow + 0.12})`);
  halo.addColorStop(1, 'rgba(255,180,110,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(pal.sunX - 160, pal.sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(pal.sunX, pal.sunY, 27, 0, 6.29); ctx.fill();
  // Drifting clouds, warm underneath.
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 173 + g.time * (4 + i)) % (LAKE_W + 240)) - 120;
    const cy = 34 + (i % 3) * 38 + Math.sin(i * 2.1) * 8;
    const s = 0.7 + (i % 4) * 0.22;
    ctx.fillStyle = 'rgba(255,244,226,0.5)';
    for (const [dx, dy, r] of [[0, 0, 30], [26, 4, 22], [-27, 5, 20], [8, -9, 20]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.52, 0, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = `rgba(251,154,82,${0.16 * pal.glow})`;
    ctx.beginPath(); ctx.ellipse(cx, cy + 9 * s, 52 * s, 9 * s, 0, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  // Birds crossing the light.
  ctx.strokeStyle = 'rgba(28,38,52,0.75)';
  ctx.lineWidth = 2;
  for (const b of g.birds) {
    const flap = Math.sin(b.ph) * 5;
    ctx.beginPath();
    ctx.moveTo(b.x - 9, b.y + flap);
    ctx.quadraticCurveTo(b.x - 3, b.y - 3, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 3, b.y - 3, b.x + 9, b.y + flap);
    ctx.stroke();
  }
}

function ridge(ctx, baseY, amp, seed, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= LAKE_W; x += 22) {
    const y = baseY - Math.abs(Math.sin(x * 0.006 + seed)) * amp - Math.sin(x * 0.021 + seed * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(LAKE_W, WATER_Y);
  ctx.closePath(); ctx.fill();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6 * s, y - 8 * s, 3.2 * s, 9 * s);
  for (let i = 0; i < 3; i++) {
    const w = (15 - i * 3.6) * s, top = y - (14 + i * 11) * s;
    ctx.beginPath();
    ctx.moveTo(x - w, y - i * 10 * s);
    ctx.lineTo(x, top);
    ctx.lineTo(x + w, y - i * 10 * s);
    ctx.closePath(); ctx.fill();
  }
}

function drawHills(ctx, g, pal) {
  ridge(ctx, 292, 118, 1.7, pal.hillFar);
  ridge(ctx, 308, 66, 4.2, pal.hill);
  // Pine treeline along the far shore, deterministic per index.
  for (let i = 0; i < 46; i++) {
    const x = 8 + i * 19.4 + Math.sin(i * 12.9898) * 6;
    const s = 0.75 + ((i * 37) % 10) / 14;
    pine(ctx, x, WATER_Y - 2 - ((i * 53) % 7), s, pal.hill);
  }
  // A cabin with one lit window on the far shore.
  const cx = 688, cy = WATER_Y - 34;
  ctx.fillStyle = '#4a3826'; ctx.fillRect(cx, cy, 52, 32);
  ctx.fillStyle = '#33261a';
  ctx.beginPath(); ctx.moveTo(cx - 6, cy); ctx.lineTo(cx + 26, cy - 20); ctx.lineTo(cx + 58, cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = g.hour > 17.6 || g.hour < 7.4 ? '#ffd98a' : '#9fc4d4';
  ctx.fillRect(cx + 10, cy + 10, 11, 12); ctx.fillRect(cx + 32, cy + 10, 11, 12);
  ctx.strokeStyle = 'rgba(240,240,240,0.35)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx + 42, cy - 18);
  ctx.quadraticCurveTo(cx + 48 + Math.sin(g.time) * 3, cy - 34, cx + 44, cy - 48);
  ctx.stroke();
}

function drawWater(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, pal.waterDeep);
  grad.addColorStop(1, '#0a2436');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, LAKE_W, H - WATER_Y);
  // The sun's glitter path.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const y = WATER_Y + 6 + t * 210;
    const spread = 14 + t * 96;
    const wob = Math.sin(g.time * 2.2 + i * 1.7) * spread * 0.4;
    const len = (10 + t * 42) * (0.55 + 0.45 * Math.sin(g.time * 3 + i * 2.3));
    ctx.fillStyle = `rgba(255,205,130,${(0.34 - t * 0.22) * (0.4 + pal.glow)})`;
    ctx.fillRect(pal.sunX + wob - len / 2, y, len, 2.4);
  }
  ctx.restore();
  // Gentle wave strokes.
  ctx.strokeStyle = 'rgba(220,242,246,0.20)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 12 + i * 15;
    const x = ((i * 211 + g.time * (9 + i % 5)) % (LAKE_W + 120)) - 60;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 16, y - 2.6, x + 34, y);
    ctx.stroke();
  }
  // Expanding ripples from splashes and nibbles.
  for (const r of g.ripples) {
    const a = 1 - r.life / r.ttl;
    ctx.strokeStyle = `rgba(230,248,250,${a * 0.55})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.16, 0, 0, 6.29); ctx.stroke();
  }
}

function drawSpotDressing(ctx, g, pal) {
  const spotId = ['reeds', 'dock', 'deep'][g.spotIdx];
  if (spotId === 'deep') {
    // The dark channel itself, and a warning buoy.
    const grad = ctx.createRadialGradient(640, 470, 30, 640, 470, 330);
    grad.addColorStop(0, 'rgba(6,24,40,0.55)');
    grad.addColorStop(1, 'rgba(6,24,40,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(300, WATER_Y, LAKE_W - 300, H - WATER_Y);
    const bx = 792, by = WATER_Y + 8 + Math.sin(g.time * 1.8) * 3;
    ctx.fillStyle = RED;
    ctx.beginPath(); ctx.moveTo(bx - 13, by + 8); ctx.lineTo(bx, by - 20); ctx.lineTo(bx + 13, by + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff4e0'; ctx.fillRect(bx - 8, by - 6, 16, 6);
    if (g.hour > 18) { ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(bx, by - 23, 3.4, 0, 6.29); ctx.fill(); }
  }
  if (spotId === 'dock') {
    // Sunken pilings the crappie hide among.
    for (const [x, hgt] of [[468, 66], [512, 44], [700, 78], [748, 52]]) {
      ctx.fillStyle = '#3d2c1e';
      ctx.fillRect(x, WATER_Y - hgt * 0.32, 13, hgt);
      ctx.fillStyle = '#57402c';
      ctx.beginPath(); ctx.ellipse(x + 6.5, WATER_Y - hgt * 0.32, 6.5, 3, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(230,248,250,0.3)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(x + 6.5, WATER_Y + 4, 17 + Math.sin(g.time * 2 + x) * 3, 4.4, 0, 0, 6.29); ctx.stroke();
    }
  }
  // Lily pads everywhere, thickest in the shallows.
  const pads = spotId === 'reeds' ? 15 : 7;
  for (let i = 0; i < pads; i++) {
    const x = 330 + ((i * 167) % 510) + Math.sin(g.time * 0.7 + i) * 3;
    const y = WATER_Y + 16 + ((i * 53) % 64);
    const r = 10 + (i % 4) * 3.6;
    ctx.fillStyle = i % 3 ? '#2f7d52' : '#3a9664';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, 0.5 + i, 5.9 + i);
    ctx.closePath(); ctx.fill();
    if (i % 5 === 2) {
      ctx.fillStyle = '#f6b8d0';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * 6.28;
        ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 5, y - 3 + Math.sin(a) * 3, 5, 3, a, 0, 6.29); ctx.fill();
      }
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(x, y - 3, 3, 0, 6.29); ctx.fill();
    }
  }
  // Reeds framing the near shore.
  const reedCount = spotId === 'reeds' ? 30 : 12;
  for (let i = 0; i < reedCount; i++) {
    const side = i % 3 === 0 ? LAKE_W - 14 - (i * 7) % 60 : 292 + (i * 23) % 90;
    const hgt = 74 + ((i * 41) % 66);
    const sway = Math.sin(g.time * 1.3 + i * 1.7) * 6;
    ctx.strokeStyle = i % 2 ? '#2c6e4a' : '#3a8a5c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(side, WATER_Y + 16);
    ctx.quadraticCurveTo(side + sway * 0.4, WATER_Y - hgt * 0.6, side + sway, WATER_Y - hgt);
    ctx.stroke();
    if (i % 4 === 1) {
      ctx.fillStyle = '#6e4a2a';
      ctx.beginPath(); ctx.ellipse(side + sway, WATER_Y - hgt - 8, 4.4, 13, sway * 0.02, 0, 6.29); ctx.fill();
    }
  }
}

function drawUnderwater(ctx, g, pal) {
  // Light shafts.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 150 + Math.sin(g.time * 0.4 + i) * 14;
    const grad = ctx.createLinearGradient(x, WATER_Y, x + 90, H);
    grad.addColorStop(0, `rgba(190,230,240,${0.10 + pal.glow * 0.05})`);
    grad.addColorStop(1, 'rgba(190,230,240,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 44, WATER_Y);
    ctx.lineTo(x + 150, H); ctx.lineTo(x + 70, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Weed beds and rocks on the lake floor.
  for (let i = 0; i < 22; i++) {
    const x = 40 + (i * 83) % 830;
    const hgt = 30 + ((i * 59) % 62);
    ctx.strokeStyle = 'rgba(38,110,86,0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + Math.sin(g.time + i) * 12, H - hgt * 0.6, x + Math.sin(g.time * 0.8 + i * 2) * 18, H - hgt);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(24,48,60,0.8)';
  for (const [x, r] of [[120, 52], [430, 66], [700, 58], [840, 44]]) {
    ctx.beginPath(); ctx.ellipse(x, H + 6, r, r * 0.42, 0, 0, 6.29); ctx.fill();
  }
  // Ambient fish silhouettes cruising the depths.
  for (const s of g.shadows) {
    drawFishShape(ctx, s.x, s.y + Math.sin(s.ph) * 5, s.size, null, s.dir, 0.5, s.hue, g.time);
  }
  // The waiting fish, circling the bobber as the bite nears.
  if ((g.phase === 'waiting' || g.phase === 'bite') && g.bobber) {
    const w = g.wait;
    const closeness = g.phase === 'bite' ? 1 : clamp(w.t / w.biteAt, 0, 1);
    const ang = g.time * (1.2 + closeness * 2.4);
    const radius = lerp(150, 26, closeness);
    const fx = g.bobber.x + Math.cos(ang) * radius;
    const fy = WATER_Y + 66 + Math.sin(ang * 1.3) * 26;
    const fish = (g.wait ?? g.bite).fish;
    drawFishShape(ctx, fx, fy, 34 + Math.cbrt(fish.kg) * 22, fish.species, Math.cos(ang + 1.2) > 0 ? -1 : 1, 0.55 + closeness * 0.3, null, g.time);
  }
  // A joyful jumper, now and then.
  if (g.jumper) {
    const t = g.jumper.t / g.jumper.dur;
    const x = g.jumper.x + g.jumper.dir * t * 92;
    const y = WATER_Y - Math.sin(t * Math.PI) * 64;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(g.jumper.dir * (t - 0.5) * 1.5);
    drawFishShape(ctx, 0, 0, g.jumper.size, null, g.jumper.dir, 0.95, '#7fb2c4', g.time);
    ctx.restore();
  }
  // Bubbles rising.
  ctx.fillStyle = 'rgba(220,244,250,0.4)';
  for (let i = 0; i < 14; i++) {
    const x = 90 + ((i * 131) % 760);
    const y = H - ((g.time * (16 + i * 2) + i * 97) % 360);
    ctx.beginPath(); ctx.arc(x + Math.sin(g.time * 2 + i) * 4, y, 1.8 + (i % 3), 0, 6.29); ctx.fill();
  }
}

function drawDockAndAngler(ctx, g, pal) {
  // Wooden dock reaching from the left bank.
  ctx.fillStyle = '#6e4f30';
  ctx.fillRect(0, WATER_Y + 2, 268, 13);
  ctx.fillStyle = '#86633c';
  for (let x = 2; x < 268; x += 34) ctx.fillRect(x, WATER_Y + 2, 30, 5);
  ctx.fillStyle = '#4c3620';
  for (const x of [26, 128, 238]) ctx.fillRect(x, WATER_Y + 12, 14, 120);
  ctx.strokeStyle = 'rgba(230,248,250,0.28)'; ctx.lineWidth = 1.4;
  for (const x of [33, 135, 245]) {
    ctx.beginPath(); ctx.ellipse(x, WATER_Y + 16, 20 + Math.sin(g.time * 2 + x) * 3, 5, 0, 0, 6.29); ctx.stroke();
  }
  // Tackle crate, bucket, and a lantern that wakes at dusk.
  ctx.fillStyle = '#7a5a36'; ctx.fillRect(52, WATER_Y - 26, 44, 26);
  ctx.fillStyle = '#5d4429'; ctx.fillRect(52, WATER_Y - 26, 44, 6);
  ctx.fillStyle = '#8a97a2';
  ctx.beginPath(); ctx.moveTo(106, WATER_Y - 22); ctx.lineTo(132, WATER_Y - 22); ctx.lineTo(128, WATER_Y); ctx.lineTo(110, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d7d8c'; ctx.fillRect(106, WATER_Y - 22, 26, 5);
  const lampGlow = clamp((g.hour - 17.4) / 1.4, 0, 1) + clamp((7.4 - g.hour) / 1.2, 0, 1);
  ctx.fillStyle = '#3a2c1c'; ctx.fillRect(226, WATER_Y - 62, 5, 62);
  ctx.fillStyle = lampGlow > 0.1 ? '#ffd98a' : '#c8d4d8';
  ctx.fillRect(220, WATER_Y - 78, 17, 18);
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 2; ctx.strokeRect(220, WATER_Y - 78, 17, 18);
  if (lampGlow > 0.05) {
    const halo = ctx.createRadialGradient(228, WATER_Y - 69, 2, 228, WATER_Y - 69, 74);
    halo.addColorStop(0, `rgba(255,205,120,${0.5 * lampGlow})`);
    halo.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(150, WATER_Y - 145, 156, 156);
  }

  // The angler: boots, waders, jacket, hat, and both hands on the rod.
  const ax = 168, feet = WATER_Y + 2;
  const bob = Math.sin(g.time * 1.6) * 1.4;
  const lean = g.phase === 'fight' ? -g.fight.tension * 9 : g.phase === 'charging' ? -g.power * 6 : 0;
  ctx.save();
  ctx.translate(ax + lean * 0.4, bob);
  ctx.fillStyle = '#3c3a34'; // boots
  ctx.fillRect(-16, feet - 9, 17, 9); ctx.fillRect(4, feet - 9, 17, 9);
  ctx.fillStyle = '#54604e'; // waders
  ctx.fillRect(-13, feet - 58, 11, 51); ctx.fillRect(4, feet - 58, 11, 51);
  ctx.fillStyle = '#46604a'; ctx.fillRect(-15, feet - 74, 32, 20);
  ctx.fillStyle = '#c46a3c'; // jacket
  ctx.beginPath();
  ctx.moveTo(-17, feet - 72); ctx.lineTo(-14, feet - 116);
  ctx.quadraticCurveTo(2, feet - 124, 17, feet - 114);
  ctx.lineTo(19, feet - 72); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8552e'; ctx.fillRect(-17, feet - 80, 36, 7); // belt
  ctx.fillStyle = '#e8b88a'; // head
  ctx.beginPath(); ctx.arc(3, feet - 132, 12.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7a4a26'; // beard
  ctx.beginPath(); ctx.arc(8, feet - 124, 8, 0.2, 2.4); ctx.fill();
  ctx.fillStyle = '#d9a441'; // wide-brim hat
  ctx.beginPath(); ctx.ellipse(3, feet - 141, 21, 5.4, -0.06, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, feet - 146, 12, 8, 0, 3.14, 6.29); ctx.fill();
  ctx.fillStyle = '#b83a2e'; ctx.fillRect(-10, feet - 143, 24, 4.4); // hat band
  ctx.fillStyle = '#e4572e'; // scarf tail in the breeze
  ctx.beginPath();
  ctx.moveTo(-8, feet - 118);
  ctx.quadraticCurveTo(-26 - Math.sin(g.time * 3) * 4, feet - 110, -30, feet - 94 + Math.sin(g.time * 2.4) * 4);
  ctx.lineTo(-16, feet - 100); ctx.closePath(); ctx.fill();
  // Arms reaching to the rod grip.
  const grip = { x: 46, y: feet - 104 };
  ctx.strokeStyle = '#c46a3c'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, feet - 108); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = '#a8552e';
  ctx.beginPath(); ctx.moveTo(8, feet - 96); ctx.lineTo(grip.x - 8, grip.y + 9); ctx.stroke();
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 5.4, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x - 8, grip.y + 9, 5, 0, 6.29); ctx.fill();
  ctx.restore();

  // The rod itself, bending with the moment.
  const tip = rodTipPos(g);
  const gripAbs = { x: ax + lean * 0.4 + 46, y: feet - 104 + bob };
  ctx.strokeStyle = '#5d4429'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gripAbs.x - 14, gripAbs.y + 7); ctx.lineTo(gripAbs.x + 16, gripAbs.y - 8); ctx.stroke();
  ctx.strokeStyle = '#a87f4e'; ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(gripAbs.x + 12, gripAbs.y - 6);
  ctx.quadraticCurveTo((gripAbs.x + tip.x) / 2 + 8, (gripAbs.y + tip.y) / 2 - 16, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.75)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(gripAbs.x + 12, gripAbs.y - 7.6);
  ctx.quadraticCurveTo((gripAbs.x + tip.x) / 2 + 8, (gripAbs.y + tip.y) / 2 - 17.6, tip.x, tip.y - 1.4);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2'; // reel
  ctx.beginPath(); ctx.arc(gripAbs.x + 2, gripAbs.y + 6, 7, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#7a828c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(gripAbs.x + 2, gripAbs.y + 6, 4.4, 0, 6.29); ctx.stroke();
}

function drawLineAndTackle(ctx, g, pal) {
  const tip = rodTipPos(g);
  const end = lineEndPos(g);
  if (end) {
    const taut = g.phase === 'fight' ? g.fight.tension : 0.15;
    const sag = (1 - taut) * 46;
    ctx.strokeStyle = g.phase === 'fight' && g.fight.tension > 0.84 ? 'rgba(255,150,120,0.95)' : 'rgba(245,248,240,0.85)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag, end.x, end.y);
    ctx.stroke();
  }
  if (g.phase === 'casting') {
    // The lure streaking out, trailing sparkle.
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(end.x, end.y, 4.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,233,168,0.6)';
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath(); ctx.arc(end.x - i * 13, end.y + i * 4.4, 3 - i * 0.5, 0, 6.29); ctx.fill();
    }
  }
  if ((g.phase === 'waiting' || g.phase === 'bite') && g.bobber) {
    const bx = g.bobber.x, by = end.y;
    ctx.fillStyle = '#f4f0e4';
    ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = RED;
    ctx.beginPath(); ctx.arc(bx, by, 7.5, 3.14, 6.29); ctx.fill();
    ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx, by - 7); ctx.lineTo(bx, by - 17); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(bx, by - 18, 3, 0, 6.29); ctx.fill();
    if (g.phase === 'bite') {
      // The strike window: a shrinking ring and a shouting bobber.
      const t = g.bite.t / g.bite.window;
      ctx.strokeStyle = `rgba(242,193,78,${1 - t * 0.5})`;
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(bx, by - 34, 26 - t * 15, 0, 6.29); ctx.stroke();
      ctx.fillStyle = '#fff7e0';
      ctx.beginPath(); ctx.arc(bx, by - 34, 15, 0, 6.29); ctx.fill();
      ctx.fillStyle = RED;
      ctx.font = '900 24px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', bx, by - 33);
    } else {
      ctx.fillStyle = 'rgba(244,234,210,0.85)';
      ctx.font = 'italic 14px Georgia, serif';
      ctx.textAlign = 'center';
      const dots = '.'.repeat(1 + Math.floor(g.time * 1.6) % 3);
      ctx.fillText(`waiting${dots}`, bx, WATER_Y - 26);
    }
  }
  if (g.phase === 'fight' && g.fight) {
    const f = g.fight;
    const pos = fishPos(g);
    const size = 52 + Math.cbrt(f.fish.kg) * 40;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    if (pos.leapT > 0) ctx.rotate((pos.leapT - 0.5) * -1.7);
    else ctx.rotate(Math.sin(g.time * 7) * 0.14);
    drawFishShape(ctx, 0, 0, size, f.fish.species, -1, 1, null, g.time * 2.2);
    ctx.restore();
    if (pos.leapT === 0) {
      // White water where it thrashes at the surface.
      ctx.fillStyle = 'rgba(240,250,252,0.75)';
      for (let i = 0; i < 9; i++) {
        const x = pos.x + Math.sin(g.time * 9 + i * 2.4) * size * 0.42;
        ctx.beginPath(); ctx.arc(x, WATER_Y + 4 + (i % 3) * 3, 3.4 + (i % 4), 0, 6.29); ctx.fill();
      }
    }
    if (f.warn > 0) {
      ctx.fillStyle = '#fff7e0';
      ctx.beginPath(); ctx.arc(pos.x, WATER_Y - 44, 14, 0, 6.29); ctx.fill();
      ctx.fillStyle = RED;
      ctx.font = '900 22px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', pos.x, WATER_Y - 43);
    }
  }
  if (g.phase === 'caught' && g.lastCatch) {
    // The prize, held up dripping beside the dock.
    const size = 64 + Math.cbrt(g.lastCatch.kg) * 42;
    const y = WATER_Y - 66 + Math.sin(g.time * 2.4) * 4;
    ctx.strokeStyle = 'rgba(245,248,240,0.85)'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(320, 210, 318, y - size * 0.3); ctx.stroke();
    ctx.save();
    ctx.translate(318, y);
    ctx.rotate(0.5 + Math.sin(g.time * 3.2) * 0.1);
    drawFishShape(ctx, 0, 0, size, g.lastCatch.species, 1, 1, null, g.time * 2.6);
    ctx.restore();
    ctx.fillStyle = 'rgba(220,244,250,0.8)';
    for (let i = 0; i < 6; i++) {
      const dy = ((g.time * 90 + i * 37) % 90);
      ctx.beginPath(); ctx.arc(300 + (i * 13) % 44, y + 18 + dy, 2.2, 0, 6.29); ctx.fill();
    }
  }
}

function drawAimAndPower(ctx, g) {
  // Cast zones on the water: near, mid and the far deep.
  const zones = [[0.16, 'NEAR'], [0.52, 'MID'], [0.88, 'FAR · DEEP']];
  ctx.textAlign = 'center';
  for (const [t, label] of zones) {
    const x = CAST_MIN_X + t * (CAST_MAX_X - CAST_MIN_X);
    ctx.strokeStyle = 'rgba(244,234,210,0.35)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.ellipse(x, WATER_Y + 12, 56, 11, 0, 0, 6.29); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(244,234,210,0.62)';
    ctx.font = '700 10.5px "Segoe UI", sans-serif';
    ctx.fillText(label, x, WATER_Y + 34);
  }
  if (g.phase === 'charging') {
    // Power meter beside the angler, green to gold to red.
    const x = 96, y0 = 150, hgt = 150;
    ctx.fillStyle = 'rgba(10,24,30,0.72)';
    ctx.beginPath(); ctx.roundRect(x - 12, y0 - 30, 44, hgt + 52, 10); ctx.fill();
    ctx.fillStyle = '#f4ead2';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.fillText('POWER', x + 10, y0 - 14);
    const grad = ctx.createLinearGradient(0, y0 + hgt, 0, y0);
    grad.addColorStop(0, '#3fbfae'); grad.addColorStop(0.62, GOLD); grad.addColorStop(1, RED);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x, y0, 20, hgt);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y0 + hgt * (1 - g.power), 20, hgt * g.power);
    ctx.strokeStyle = 'rgba(244,234,210,0.6)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(x, y0, 20, hgt);
    ctx.fillStyle = '#f4ead2';
    ctx.font = '700 12px "Segoe UI", sans-serif';
    ctx.fillText('release!', x + 10, y0 + hgt + 16);
  }
}

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    ctx.globalAlpha = 1 - p.life / p.ttl;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawVignette(ctx, pal) {
  const grad = ctx.createRadialGradient(LAKE_W / 2, H / 2, H * 0.42, LAKE_W / 2, H / 2, H * 0.95);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(8,16,26,${0.16 + pal.glow * 0.14})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LAKE_W, H);
}

// One fish, drawn from its species: body, tail, fins, eye and pattern.
// size is body length in px; dir 1 faces right. species may be null for
// silhouettes, in which case flatColor is used.
export function drawFishShape(ctx, x, y, size, species, dir = 1, alpha = 1, flatColor = null, wiggle = 0) {
  const L = size, Hh = size * 0.4;
  const body = flatColor ?? species.body;
  const belly = flatColor ?? species.belly;
  const fin = flatColor ?? species.fin;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const tailSwing = Math.sin(wiggle * 6 + x * 0.02) * L * 0.07;
  // Tail fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.68, -Hh * 0.62 + tailSwing);
  ctx.quadraticCurveTo(-L * 0.58, tailSwing * 0.4, -L * 0.68, Hh * 0.62 + tailSwing);
  ctx.closePath(); ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -Hh * 0.4);
  ctx.quadraticCurveTo(0, -Hh * 0.86, L * 0.2, -Hh * 0.42);
  ctx.quadraticCurveTo(0, -Hh * 0.3, -L * 0.22, -Hh * 0.4);
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.72, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.48, 0);
  ctx.quadraticCurveTo(-L * 0.2, -Hh * 0.58, L * 0.22, -Hh * 0.46);
  ctx.quadraticCurveTo(L * 0.52, -Hh * 0.2, L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.52, Hh * 0.24, L * 0.2, Hh * 0.48);
  ctx.quadraticCurveTo(-L * 0.2, Hh * 0.56, -L * 0.48, 0);
  ctx.fill();
  if (species && !flatColor) drawPattern(ctx, L, Hh, species);
  // Pectoral fin.
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(L * 0.16, Hh * 0.16);
  ctx.rotate(0.7 + Math.sin(wiggle * 6) * 0.18);
  ctx.beginPath(); ctx.ellipse(0, Hh * 0.18, L * 0.07, Hh * 0.3, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  // Gill curve and eye.
  ctx.strokeStyle = 'rgba(20,34,40,0.4)';
  ctx.lineWidth = Math.max(1.2, L * 0.02);
  ctx.beginPath(); ctx.arc(L * 0.3, 0, Hh * 0.4, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.14, Math.max(2, L * 0.045), 0, 6.29); ctx.fill();
  ctx.fillStyle = '#16222a';
  ctx.beginPath(); ctx.arc(L * 0.395, -Hh * 0.14, Math.max(1.2, L * 0.026), 0, 6.29); ctx.fill();
  // Mouth, slightly agape.
  ctx.strokeStyle = 'rgba(20,34,40,0.55)';
  ctx.beginPath(); ctx.arc(L * 0.5, Hh * 0.06, L * 0.045, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

function drawPattern(ctx, L, Hh, species) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-L * 0.48, 0);
  ctx.quadraticCurveTo(-L * 0.2, -Hh * 0.58, L * 0.22, -Hh * 0.46);
  ctx.quadraticCurveTo(L * 0.52, -Hh * 0.2, L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.52, Hh * 0.24, L * 0.2, Hh * 0.48);
  ctx.quadraticCurveTo(-L * 0.2, Hh * 0.56, -L * 0.48, 0);
  ctx.clip();
  switch (species.pattern) {
    case 'bars':
      ctx.fillStyle = 'rgba(24,44,36,0.4)';
      for (let i = 0; i < 5; i++) ctx.fillRect(-L * 0.34 + i * L * 0.15, -Hh * 0.6, L * 0.055, Hh * 1.2);
      break;
    case 'spots':
      ctx.fillStyle = 'rgba(24,40,36,0.42)';
      for (let i = 0; i < 16; i++) {
        const x = -L * 0.4 + ((i * 37) % 80) / 100 * L;
        const y = -Hh * 0.42 + ((i * 53) % 80) / 100 * Hh;
        ctx.beginPath(); ctx.arc(x, y, L * 0.028, 0, 6.29); ctx.fill();
      }
      break;
    case 'stripe':
      ctx.fillStyle = 'rgba(20,42,26,0.55)';
      ctx.beginPath();
      ctx.moveTo(-L * 0.5, -Hh * 0.1);
      for (let i = 0; i <= 6; i++) ctx.lineTo(-L * 0.5 + (i / 6) * L, -Hh * 0.1 + Math.sin(i * 2.2) * Hh * 0.12);
      ctx.lineTo(L * 0.52, Hh * 0.16); ctx.lineTo(-L * 0.5, Hh * 0.16);
      ctx.closePath(); ctx.fill();
      break;
    case 'rainbow': {
      const grad = ctx.createLinearGradient(-L / 2, 0, L / 2, 0);
      grad.addColorStop(0, 'rgba(228,87,120,0)');
      grad.addColorStop(0.5, 'rgba(228,87,120,0.75)');
      grad.addColorStop(1, 'rgba(228,87,120,0.15)');
      ctx.fillStyle = grad;
      ctx.fillRect(-L / 2, -Hh * 0.16, L, Hh * 0.34);
      ctx.fillStyle = 'rgba(30,50,50,0.5)';
      for (let i = 0; i < 14; i++) {
        ctx.beginPath();
        ctx.arc(-L * 0.42 + ((i * 41) % 84) / 100 * L, -Hh * 0.45 + ((i * 29) % 60) / 100 * Hh, L * 0.02, 0, 6.29);
        ctx.fill();
      }
      break;
    }
    case 'whiskers':
      ctx.strokeStyle = 'rgba(240,244,240,0.85)';
      ctx.lineWidth = Math.max(1.2, L * 0.018);
      for (const dy of [-0.05, 0.1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.5, Hh * dy);
        ctx.quadraticCurveTo(L * 0.66, Hh * (dy + 0.16), L * 0.78, Hh * (dy + 0.34));
        ctx.stroke();
      }
      break;
    case 'plates':
      ctx.fillStyle = 'rgba(240,244,238,0.5)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(-L * 0.36 + i * L * 0.14, -Hh * 0.3);
        ctx.lineTo(-L * 0.3 + i * L * 0.14, -Hh * 0.52);
        ctx.lineTo(-L * 0.24 + i * L * 0.14, -Hh * 0.3);
        ctx.closePath(); ctx.fill();
      }
      break;
    case 'koi':
      ctx.fillStyle = 'rgba(255,250,235,0.75)';
      for (const [x, y, r] of [[-0.28, -0.14, 0.13], [0.02, 0.14, 0.16], [0.3, -0.2, 0.1]]) {
        ctx.beginPath(); ctx.ellipse(x * L, y * Hh * 2, r * L, r * Hh * 1.1, 0.4, 0, 6.29); ctx.fill();
      }
      ctx.fillStyle = 'rgba(200,60,40,0.65)';
      ctx.beginPath(); ctx.ellipse(L * 0.36, -Hh * 0.3, L * 0.07, Hh * 0.16, 0, 0, 6.29); ctx.fill();
      break;
    case 'moon':
      ctx.fillStyle = 'rgba(242,226,160,0.9)';
      ctx.beginPath(); ctx.arc(-L * 0.05, -Hh * 0.12, Hh * 0.3, 0, 6.29); ctx.fill();
      ctx.fillStyle = species.body;
      ctx.beginPath(); ctx.arc(L * 0.03, -Hh * 0.2, Hh * 0.26, 0, 6.29); ctx.fill();
      break;
    default: break;
  }
  ctx.restore();
}
