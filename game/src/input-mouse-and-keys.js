// Mouse and keyboard: aim with the pointer or A/D, one held button
// charges the cast, strikes the hook and works the reel. Panel buttons
// (spots, bait, shop) are hit-tested from the rectangles the HUD drew.

import { W, H, CAST_MIN_X, CAST_MAX_X } from './config-palette-and-tuning.js';
import { pressAction, releaseAction, chooseSpot, cycleBait, startDay, dismissCatch } from './cast-hook-and-tension.js';
import { shopRows, buyRow, startNextDay, say } from './lake-state-and-day.js';
import { clamp } from './seeded-random.js';
import { playSound } from './sound-synth.js';

export function attachInput(canvas, g) {
  const input = { held: false, keys: new Set() };
  const sources = new Set(); // 'mouse' | 'space' — either one reels

  const toLogical = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  };
  const syncHeld = () => { input.held = sources.size > 0; };

  function handleButton(id) {
    if (id === 'start') { startDay(g); return true; }
    if (id === 'dismiss') { dismissCatch(g); return true; }
    if (id === 'nextday') { startNextDay(g); return true; }
    if (id === 'shop') { toggleShop(g); return true; }
    if (id === 'help') { g.helpOpen = !g.helpOpen; return true; }
    if (id === 'bait') { cycleBait(g, 1); return true; }
    if (id.startsWith('spot:')) { chooseSpot(g, Number(id.slice(5))); return true; }
    if (id.startsWith('buy:')) {
      const row = shopRows(g)[Number(id.slice(4))];
      if (row && buyRow(g, row)) playSound(g, 'buy');
      return true;
    }
    return false;
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toLogical(e);
    if (p.x < CAST_MAX_X + 40) {
      g.aim = clamp((p.x - CAST_MIN_X) / (CAST_MAX_X - CAST_MIN_X), 0, 1);
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const p = toLogical(e);
    const hit = [...(g._buttons ?? [])].reverse()
      .find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (hit && handleButton(hit.id)) return;
    if (g.shopOpen || g.helpOpen) return;
    sources.add('mouse'); syncHeld();
    pressAction(g);
  });

  const releaseMouse = () => {
    if (!sources.delete('mouse')) return;
    syncHeld();
    releaseAction(g);
  };
  canvas.addEventListener('pointerup', releaseMouse);
  canvas.addEventListener('pointerleave', releaseMouse);

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(e.code);
    if (e.code === 'Space') {
      if (g.shopOpen || g.helpOpen) return;
      sources.add('space'); syncHeld();
      pressAction(g);
      return;
    }
    if (e.code === 'Enter') {
      if (g.shopOpen) {
        const row = shopRows(g)[g.shopCursor];
        if (row && buyRow(g, row)) playSound(g, 'buy');
      } else if (g.phase === 'title') startDay(g);
      else if (g.phase === 'dayend') startNextDay(g);
      else if (g.phase === 'caught') dismissCatch(g);
      return;
    }
    if (e.code === 'Escape') { g.shopOpen = false; g.helpOpen = false; return; }
    if (e.code === 'KeyB') { toggleShop(g); return; }
    if (e.code === 'KeyH') { g.helpOpen = !g.helpOpen; return; }
    if (e.code === 'KeyM') { g.muted = !g.muted; say(g, g.muted ? 'Sound off' : 'Sound on', '', 1.2); return; }
    if (g.shopOpen) {
      const n = shopRows(g).length;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') g.shopCursor = (g.shopCursor + 1) % n;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') g.shopCursor = (g.shopCursor - 1 + n) % n;
      return;
    }
    if (e.code === 'Digit1') chooseSpot(g, 0);
    if (e.code === 'Digit2') chooseSpot(g, 1);
    if (e.code === 'Digit3') chooseSpot(g, 2);
    if (e.code === 'KeyQ') cycleBait(g, -1);
    if (e.code === 'KeyE') cycleBait(g, 1);
  });

  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    if (e.code === 'Space' && sources.delete('space')) {
      syncHeld();
      releaseAction(g);
    }
  });

  return input;
}

function toggleShop(g) {
  if (g.phase === 'fight' || g.phase === 'bite' || g.phase === 'casting') {
    say(g, 'Not mid-fight!', 'Land it or lose it first.', 1.6);
    return;
  }
  g.shopOpen = !g.shopOpen;
  g.helpOpen = false;
  if (g.shopOpen) g.shopCursor = 0;
}
