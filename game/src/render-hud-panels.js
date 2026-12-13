// The ledger side of the lake: clock, purse, daily target, spot tabs,
// tackle, and the catch log that shows what the day was worth — plus
// the title, catch card, tackle shop and dusk summary overlays.

import { W, H, LAKE_W, PANEL_X, INK, INK_DIM, PANEL_BG, PANEL_EDGE, GOLD, TEAL, RED, hourName } from './config-palette-and-tuning.js';
import { FONT_TITLE, FONT_HEAD, FONT_BODY, FONT_SMALL, FONT_TINY } from './config-palette-and-tuning.js';
import { SPOTS, BAITS, RARITY_NAMES, RARITY_COLORS } from './fish-species-and-spots.js';
import { spot, rod, line, shopRows, baitAvailable } from './lake-state-and-day.js';
import { clamp, formatClock, formatWeight } from './seeded-random.js';
import { drawFishShape } from './render-lake-and-angler.js';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function button(g, id, x, y, w, h) {
  (g._buttons ??= []).push({ id, x, y, w, h });
}
function text(ctx, str, x, y, font, color = INK, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, g) {
  g._buttons = [];
  drawLedger(ctx, g);
  drawPhaseHint(ctx, g);
  if (g.phase === 'fight' && g.fight) drawTensionMeter(ctx, g);
  if (g.message && g.phase !== 'title') drawToast(ctx, g);
}

function drawLedger(ctx, g) {
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(PANEL_X, 0, W - PANEL_X, H);
  ctx.fillStyle = PANEL_EDGE;
  ctx.fillRect(PANEL_X, 0, 3, H);
  const x = PANEL_X + 22, w = W - PANEL_X - 44;
  text(ctx, 'THE GILDED HOUR', x, 38, '700 21px Georgia, serif', GOLD);
  text(ctx, 'one day on Mirror Lake', x, 58, 'italic 13px Georgia, serif', INK_DIM);

  // Clock with the sun's arc across the day.
  const dayT = clamp((g.hour - 6) / 14, 0, 1);
  text(ctx, `Day ${g.day}`, x, 92, FONT_HEAD);
  text(ctx, `${formatClock(g.hour)} · ${hourName(g.hour)}`, x + w, 92, FONT_HEAD, GOLD, 'right');
  ctx.strokeStyle = 'rgba(244,234,210,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x + w / 2, 140, w / 2 - 8, 30, 0, Math.PI, 2 * Math.PI); ctx.stroke();
  const ang = Math.PI + dayT * Math.PI;
  const sx = x + w / 2 + Math.cos(ang) * (w / 2 - 8);
  const sy = 140 + Math.sin(ang) * 30;
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(sx, sy, 7, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(242,193,78,0.3)';
  ctx.beginPath(); ctx.arc(sx, sy, 12, 0, 6.29); ctx.fill();
  text(ctx, '06:00', x, 152, FONT_TINY, INK_DIM);
  text(ctx, '20:00 dusk', x + w, 152, FONT_TINY, INK_DIM, 'right');

  // Purse and the stall's daily target.
  coinIcon(ctx, x + 9, 176);
  text(ctx, `${g.coins} coins`, x + 26, 182, '700 18px "Segoe UI", sans-serif');
  text(ctx, `${g.catches.length} caught today`, x + w, 182, FONT_BODY, INK_DIM, 'right');
  text(ctx, `Market target: earn ${g.target}`, x, 208, FONT_SMALL, INK_DIM);
  text(ctx, `${g.earnedToday} / ${g.target}`, x + w, 208, FONT_SMALL, g.earnedToday >= g.target ? TEAL : INK, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  panel(ctx, x, 216, w, 11, 5); ctx.fill();
  const prog = clamp(g.earnedToday / g.target, 0, 1);
  if (prog > 0) {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, TEAL); grad.addColorStop(1, GOLD);
    ctx.fillStyle = grad;
    panel(ctx, x, 216, Math.max(11, w * prog), 11, 5); ctx.fill();
  }
  if (g.earnedToday >= g.target) text(ctx, 'Target met — the stall is smiling.', x, 244, 'italic 12.5px Georgia, serif', TEAL);

  // Fishing spots.
  text(ctx, 'FISHING SPOT  (keys 1–3)', x, 272, FONT_TINY, INK_DIM);
  const tabW = (w - 12) / 3;
  SPOTS.forEach((s, i) => {
    const tx = x + i * (tabW + 6);
    const active = i === g.spotIdx;
    ctx.fillStyle = active ? '#24505a' : 'rgba(255,255,255,0.05)';
    panel(ctx, tx, 280, tabW, 44, 9); ctx.fill();
    ctx.strokeStyle = active ? GOLD : PANEL_EDGE; ctx.lineWidth = active ? 2 : 1;
    panel(ctx, tx, 280, tabW, 44, 9); ctx.stroke();
    const words = s.name.split(' ');
    text(ctx, words[0], tx + tabW / 2, 299, '700 13px "Segoe UI", sans-serif', active ? GOLD : INK, 'center');
    text(ctx, words.slice(1).join(' '), tx + tabW / 2, 315, '700 13px "Segoe UI", sans-serif', active ? GOLD : INK, 'center');
    button(g, `spot:${i}`, tx, 280, tabW, 44);
  });
  text(ctx, spot(g).blurb, x, 342, 'italic 12.5px Georgia, serif', INK_DIM);

  // Tackle line: bait, rod, line — and the shop button.
  const baitName = BAITS.find((b) => b.id === g.baitId).name;
  const stock = g.baitId === 'worm' ? '∞' : g.baitId === 'spinner' ? 'reusable' : `×${g.baitStock[g.baitId] ?? 0}`;
  text(ctx, `Bait: ${baitName} (${stock})`, x, 368, FONT_BODY);
  text(ctx, 'Q/E change', x + w, 368, FONT_TINY, INK_DIM, 'right');
  button(g, 'bait', x, 350, w, 24);
  text(ctx, `${rod(g).name} · ${line(g).name}`, x, 390, FONT_SMALL, INK_DIM);
  ctx.fillStyle = '#8a5a1e';
  panel(ctx, x, 400, w, 36, 9); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6;
  panel(ctx, x, 400, w, 36, 9); ctx.stroke();
  text(ctx, 'TACKLE SHOP  (B)', x + w / 2, 423, '700 15px "Segoe UI", sans-serif', '#ffe9a8', 'center');
  button(g, 'shop', x, 400, w, 36);

  // The catch log: what the day was worth, fish by fish.
  text(ctx, 'CATCH LOG', x, 466, FONT_TINY, INK_DIM);
  const totalKg = g.catches.reduce((sum, c) => sum + c.kg, 0);
  text(ctx, g.catches.length ? `${g.catches.length} fish · ${totalKg.toFixed(1)} kg · ${g.earnedToday} coins` : '', x + w, 466, FONT_TINY, GOLD, 'right');
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x, 474); ctx.lineTo(x + w, 474); ctx.stroke();
  if (!g.catches.length) {
    text(ctx, 'Nothing yet. The lake is patient;', x, 500, 'italic 13.5px Georgia, serif', INK_DIM);
    text(ctx, 'be patient back, then strike fast.', x, 520, 'italic 13.5px Georgia, serif', INK_DIM);
  }
  g.catches.slice(0, 6).forEach((c, i) => {
    const y = 496 + i * 28;
    drawFishShape(ctx, x + 26, y - 5, 40, c.species, 1, 1, null, i * 2);
    text(ctx, c.species.name + (c.trophy ? ' ★' : ''), x + 56, y, '600 14px "Segoe UI", sans-serif', RARITY_COLORS[c.species.rarity]);
    text(ctx, `${formatWeight(c.kg)} · ${formatClock(c.hour)}`, x + 56, y + 15, FONT_TINY, INK_DIM);
    text(ctx, `+${c.value}`, x + w, y + 4, '700 15px "Segoe UI", sans-serif', GOLD, 'right');
  });
  if (g.bestCatch) {
    text(ctx, `Best ever: ${g.bestCatch.species.name}, ${formatWeight(g.bestCatch.kg)} (+${g.bestCatch.value})`,
      x, H - 44, 'italic 12.5px Georgia, serif', INK_DIM);
  }
  text(ctx, 'H help · M sound ' + (g.muted ? 'off' : 'on'), x, H - 20, FONT_TINY, INK_DIM);
  button(g, 'help', x + w - 70, H - 36, 70, 24);
}

function coinIcon(ctx, x, y) {
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.29); ctx.stroke();
  text(ctx, 'c', x, y + 4.5, '700 11px Georgia, serif', '#8a5a1e', 'center');
}

function drawPhaseHint(ctx, g) {
  const hints = {
    idle: 'Hold SPACE / mouse to charge the cast · A/D or mouse aims · 1–3 spot · Q/E bait · B shop',
    charging: 'Release to cast — farther reaches deeper, rarer water',
    casting: '…',
    waiting: 'Watch the bobber. Strike with SPACE / click the instant the ! flashes',
    bite: 'STRIKE! SPACE / click now!',
    fight: 'Hold to reel · release to ease the tension · beware the surge !',
    caught: 'SPACE / click to fish on',
  };
  const hint = hints[g.phase];
  if (!hint || g.shopOpen || g.helpOpen) return;
  ctx.font = '600 14.5px "Segoe UI", sans-serif';
  const w = ctx.measureText(hint).width + 36;
  ctx.fillStyle = 'rgba(10,24,30,0.78)';
  panel(ctx, (LAKE_W - w) / 2, H - 46, w, 32, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(244,234,210,0.25)'; ctx.lineWidth = 1;
  panel(ctx, (LAKE_W - w) / 2, H - 46, w, 32, 16); ctx.stroke();
  text(ctx, hint, LAKE_W / 2, H - 25, '600 14.5px "Segoe UI", sans-serif', INK, 'center');
}

function drawTensionMeter(ctx, g) {
  const f = g.fight;
  const x = 232, y = 34, w = 420, h = 30;
  ctx.fillStyle = 'rgba(10,24,30,0.82)';
  panel(ctx, x - 18, y - 30, w + 36, 108, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(244,234,210,0.3)'; ctx.lineWidth = 1.2;
  panel(ctx, x - 18, y - 30, w + 36, 108, 14); ctx.stroke();
  text(ctx, `${f.fish.species.name} on the line!`, x, y - 8, FONT_HEAD, RARITY_COLORS[f.fish.species.rarity]);
  text(ctx, `${formatWeight(f.fish.kg)} · worth ~${f.fish.value}c`, x + w, y - 8, FONT_SMALL, INK_DIM, 'right');
  // Tension bar with green / gold / red zones.
  const zones = [[0, 0.55, '#3fbfae'], [0.55, 0.84, GOLD], [0.84, 1, RED]];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color + '55';
    ctx.fillRect(x + a * w, y, (b - a) * w, h);
  }
  ctx.fillStyle = f.tension > 0.84 ? RED : f.tension > 0.55 ? GOLD : TEAL;
  ctx.fillRect(x, y, clamp(f.tension, 0, 1) * w, h);
  ctx.strokeStyle = 'rgba(244,234,210,0.7)'; ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, w, h);
  text(ctx, 'TENSION', x + 8, y + 20, '700 12px "Segoe UI", sans-serif', '#10222a');
  if (f.strain > 0.04) {
    text(ctx, `LINE STRAIN ${Math.round(f.strain * 100)}% — EASE OFF!`, x + w, y + 20, '700 12.5px "Segoe UI", sans-serif', '#ffb09a', 'right');
  }
  // Distance-to-net bar.
  const dy = y + h + 12;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  panel(ctx, x, dy, w, 12, 6); ctx.fill();
  ctx.fillStyle = TEAL;
  panel(ctx, x, dy, Math.max(12, w * (1 - clamp(f.dist, 0, 1))), 12, 6); ctx.fill();
  text(ctx, 'to the net', x + 8, dy + 10.5, '700 10px "Segoe UI", sans-serif', '#10222a');
  if (f.surge > 0) text(ctx, 'IT SURGES — LET IT RUN!', x + w, dy + 10.5, '700 11.5px "Segoe UI", sans-serif', '#ffb09a', 'right');
}

function drawToast(ctx, g) {
  const m = g.message;
  const fade = clamp(Math.min(m.t / 0.18, (m.ttl - m.t) / 0.4), 0, 1);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = '700 27px Georgia, serif';
  const w = Math.max(ctx.measureText(m.text).width, ctx.measureText(m.sub).width * 0.8) + 52;
  const x = (LAKE_W - w) / 2, y = g.phase === 'fight' ? 150 : 64;
  ctx.fillStyle = 'rgba(10,24,30,0.8)';
  panel(ctx, x, y, w, m.sub ? 74 : 52, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.55)'; ctx.lineWidth = 1.4;
  panel(ctx, x, y, w, m.sub ? 74 : 52, 14); ctx.stroke();
  text(ctx, m.text, LAKE_W / 2, y + 35, '700 27px Georgia, serif', INK, 'center');
  if (m.sub) text(ctx, m.sub, LAKE_W / 2, y + 59, FONT_SMALL, INK_DIM, 'center');
  ctx.restore();
}

// ---- overlays ----------------------------------------------------------
export function drawOverlays(ctx, g) {
  if (g.phase === 'title') drawTitle(ctx, g);
  if (g.phase === 'caught' && g.lastCatch) drawCatchCard(ctx, g);
  if (g.phase === 'dayend') drawDayEnd(ctx, g);
  if (g.shopOpen) drawShop(ctx, g);
  if (g.helpOpen) drawHelp(ctx, g);
}

function shade(ctx) {
  ctx.fillStyle = 'rgba(8,18,26,0.45)';
  ctx.fillRect(0, 0, LAKE_W, H);
}

function drawTitle(ctx, g) {
  shade(ctx);
  const cx = LAKE_W / 2;
  text(ctx, 'THE GILDED HOUR', cx, 168, FONT_TITLE, '#fff7e0', 'center');
  text(ctx, 'one day on Mirror Lake', cx, 204, 'italic 24px Georgia, serif', GOLD, 'center');
  const lines = [
    'Dawn to dusk, one rod, and a market stall that wants its coins.',
    'Pick a spot, charge the cast, strike on the !, and work the',
    'tension meter — reel hard, ease off on the surge, land the',
    'golden koi before the light goes.',
  ];
  lines.forEach((l, i) => text(ctx, l, cx, 252 + i * 27, '17px Georgia, serif', INK, 'center'));
  // A trio of the lake's finest, swimming under the words.
  const showcase = [
    { species: { body: '#e8a83c', belly: '#fbe8b8', fin: '#f2c14e', pattern: 'koi' }, x: cx - 190, s: 104 },
    { species: { body: '#4e7d4a', belly: '#e6ecca', fin: '#37593a', pattern: 'stripe' }, x: cx, s: 128 },
    { species: { body: '#b8c4d4', belly: '#eef2f8', fin: '#8a9ab2', pattern: 'moon' }, x: cx + 190, s: 104 },
  ];
  showcase.forEach((f, i) => {
    drawFishShape(ctx, f.x, 428 + Math.sin(g.time * 1.8 + i * 2) * 7, f.s, f.species, i === 2 ? -1 : 1, 1, null, g.time + i);
  });
  text(ctx, 'Golden Koi · Largemouth Bass · Moon Carp', cx, 492, 'italic 14px Georgia, serif', INK_DIM, 'center');
  const bw = 300, bx = cx - bw / 2, by = 528;
  ctx.fillStyle = '#8a5a1e';
  panel(ctx, bx, by, bw, 54, 14); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
  panel(ctx, bx, by, bw, 54, 14); ctx.stroke();
  text(ctx, 'CAST OFF  (Enter)', cx, by + 35, '700 20px "Segoe UI", sans-serif', '#ffe9a8', 'center');
  button(g, 'start', bx, by, bw, 54);
  text(ctx, 'Mouse + keyboard · H for help · no network, just the lake', cx, by + 86, FONT_SMALL, INK_DIM, 'center');
}

function drawCatchCard(ctx, g) {
  const c = g.lastCatch;
  const w = 470, h = 300, x = (LAKE_W - w) / 2, y = 128;
  ctx.fillStyle = 'rgba(16,34,40,0.94)';
  panel(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = RARITY_COLORS[c.species.rarity]; ctx.lineWidth = 2.6;
  panel(ctx, x, y, w, h, 18); ctx.stroke();
  text(ctx, c.trophy ? '★ TROPHY CATCH ★' : 'CAUGHT!', x + w / 2, y + 42, '700 26px Georgia, serif', GOLD, 'center');
  drawFishShape(ctx, x + w / 2, y + 118, 190 + Math.cbrt(c.kg) * 46, c.species, 1, 1, null, g.time * 2);
  text(ctx, c.species.name, x + w / 2, y + 196, '700 30px Georgia, serif', RARITY_COLORS[c.species.rarity], 'center');
  text(ctx, `${RARITY_NAMES[c.species.rarity]} · ${formatWeight(c.kg)} · ${c.lengthCm} cm · ${c.spot} at ${formatClock(c.hour)}`,
    x + w / 2, y + 224, FONT_BODY, INK_DIM, 'center');
  coinIcon(ctx, x + w / 2 - 62, y + 252);
  text(ctx, `+${c.value} coins`, x + w / 2 - 44, y + 259, '700 21px "Segoe UI", sans-serif', GOLD);
  text(ctx, `log: ${g.catches.length} fish · ${g.earnedToday} / ${g.target} target`,
    x + w / 2, y + 286, FONT_SMALL, INK_DIM, 'center');
  button(g, 'dismiss', x, y, w, h);
}

function drawShop(ctx, g) {
  shade(ctx);
  const rows = shopRows(g);
  const w = 560, h = 118 + rows.length * 66, x = (LAKE_W - w) / 2, y = (H - h) / 2;
  ctx.fillStyle = 'rgba(16,34,40,0.97)';
  panel(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2;
  panel(ctx, x, y, w, h, 18); ctx.stroke();
  text(ctx, 'TACKLE SHOP', x + 28, y + 44, '700 27px Georgia, serif', GOLD);
  coinIcon(ctx, x + w - 128, y + 36);
  text(ctx, `${g.coins} coins`, x + w - 110, y + 43, '700 18px "Segoe UI", sans-serif');
  text(ctx, 'Spend the day’s earnings. ↑↓ + Enter, or click. B / Esc to close.', x + 28, y + 68, FONT_SMALL, INK_DIM);
  rows.forEach((row, i) => {
    const ry = y + 86 + i * 66;
    const selected = i === g.shopCursor;
    const afford = g.coins >= row.cost;
    ctx.fillStyle = selected ? 'rgba(242,193,78,0.14)' : 'rgba(255,255,255,0.04)';
    panel(ctx, x + 18, ry, w - 36, 58, 11); ctx.fill();
    if (selected) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; panel(ctx, x + 18, ry, w - 36, 58, 11); ctx.stroke(); }
    text(ctx, row.name, x + 36, ry + 26, '700 17px "Segoe UI", sans-serif', row.owned ? TEAL : INK);
    text(ctx, row.blurb, x + 36, ry + 47, FONT_SMALL, INK_DIM);
    if (row.note) text(ctx, row.note, x + w - 150, ry + 47, FONT_TINY, INK_DIM, 'right');
    if (row.owned) text(ctx, 'OWNED', x + w - 36, ry + 30, '700 15px "Segoe UI", sans-serif', TEAL, 'right');
    else {
      coinIcon(ctx, x + w - 104, ry + 24);
      text(ctx, `${row.cost}`, x + w - 88, ry + 31, '700 18px "Segoe UI", sans-serif', afford ? GOLD : RED);
    }
    button(g, `buy:${i}`, x + 18, ry, w - 36, 58);
  });
}

function drawHelp(ctx, g) {
  shade(ctx);
  const w = 600, h = 470, x = (LAKE_W - w) / 2, y = (H - h) / 2;
  ctx.fillStyle = 'rgba(16,34,40,0.97)';
  panel(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = TEAL; ctx.lineWidth = 2;
  panel(ctx, x, y, w, h, 18); ctx.stroke();
  text(ctx, 'HOW TO FISH', x + 30, y + 46, '700 26px Georgia, serif', GOLD);
  const rows = [
    ['Aim', 'Mouse position or A / D — far casts reach deeper, rarer fish'],
    ['Cast', 'Hold SPACE or mouse to charge power, release to cast'],
    ['Strike', 'When the bobber plunges and ! flashes, hit SPACE / click fast'],
    ['Fight', 'Hold to reel in; release to let tension fall. Red = strain'],
    ['Surge', 'A ! over the fish means it is about to run — ease off!'],
    ['Spots', '1 Reed Shallows · 2 Old Dock · 3 Deep Channel'],
    ['Bait', 'Q / E cycles worm, corn, spinner, glow lure'],
    ['Shop', 'B — better rods cast farther, better lines forgive more'],
    ['Day', '06:00–20:00. Dawn, golden hour and dusk fish best'],
    ['Goal', 'Beat the market target in the ledger before dusk'],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 88 + i * 36;
    text(ctx, k, x + 30, ry, '700 15px "Segoe UI", sans-serif', TEAL);
    text(ctx, v, x + 104, ry, FONT_BODY, INK);
  });
  text(ctx, 'H or Esc to close', x + w / 2, y + h - 22, FONT_SMALL, INK_DIM, 'center');
}

function drawDayEnd(ctx, g) {
  shade(ctx);
  const w = 540, h = 440, x = (LAKE_W - w) / 2, y = (H - h) / 2;
  ctx.fillStyle = 'rgba(16,30,42,0.96)';
  panel(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4;
  panel(ctx, x, y, w, h, 18); ctx.stroke();
  text(ctx, `DUSK — DAY ${g.day} DONE`, x + w / 2, y + 50, '700 28px Georgia, serif', GOLD, 'center');
  text(ctx, g.dayGrade.title, x + w / 2, y + 82, 'italic 18px Georgia, serif', INK_DIM, 'center');
  // The grade, in a laurel ring.
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x + w / 2, y + 152, 42, 0, 6.29); ctx.stroke();
  text(ctx, g.dayGrade.grade, x + w / 2, y + 170, '700 54px Georgia, serif', GOLD, 'center');
  const totalKg = g.catches.reduce((s, c) => s + c.kg, 0);
  const stats = [
    ['Fish caught', `${g.catches.length}  (${totalKg.toFixed(1)} kg)`],
    ['Earned today', `${g.earnedToday} coins  (target ${g.target})`],
    ['Casts / escapes', `${g.casts} / ${g.escapes}`],
    ['Purse', `${g.coins} coins`],
  ];
  if (g.bestCatch) stats.push(['Best catch', `${g.bestCatch.species.name}, ${formatWeight(g.bestCatch.kg)}`]);
  stats.forEach(([k, v], i) => {
    const ry = y + 232 + i * 30;
    text(ctx, k, x + 70, ry, FONT_BODY, INK_DIM);
    text(ctx, v, x + w - 70, ry, '600 15px "Segoe UI", sans-serif', INK, 'right');
  });
  const bw = 320, bx = x + (w - bw) / 2, by = y + h - 66;
  ctx.fillStyle = '#8a5a1e';
  panel(ctx, bx, by, bw, 46, 12); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
  panel(ctx, bx, by, bw, 46, 12); ctx.stroke();
  text(ctx, `FISH DAY ${g.day + 1}  (Enter)`, x + w / 2, by + 30, '700 17px "Segoe UI", sans-serif', '#ffe9a8', 'center');
  button(g, 'nextday', bx, by, bw, 46);
}

export { baitAvailable };
