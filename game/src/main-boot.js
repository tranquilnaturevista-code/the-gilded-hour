// Boot: size the canvas, run the frame loop, and wire the modules
// together. ?seed=N makes a run reproducible; ?shot=NAME stages one of
// the screenshot scenes and flags window.__shotReady when painted.

import { W, H } from './config-palette-and-tuning.js';
import { makeRng, clamp } from './seeded-random.js';
import { createGame, updateAmbient, advanceClock } from './lake-state-and-day.js';
import { updateGame } from './cast-hook-and-tension.js';
import { drawScene } from './render-lake-and-angler.js';
import { drawHud, drawOverlays } from './render-hud-panels.js';
import { attachInput } from './input-mouse-and-keys.js';
import { setupShot } from './screenshot-scenes.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const g = createGame(makeRng(seed));
if (shot) setupShot(g, shot);
const input = attachInput(canvas, g);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

let last = performance.now();
let frames = 0;
let lastStatus = '';

function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  g.time += dt;
  // A/D nudges the aim when the mouse is not driving it.
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) g.aim = clamp(g.aim - dt * 0.7, 0, 1);
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) g.aim = clamp(g.aim + dt * 0.7, 0, 1);
  // Screenshot scenes hold their staged moment (a leaping fish, a loaded
  // tension meter) while the water and sky keep living around them.
  if (!shot) {
    advanceClock(g, dt);
    updateGame(g, dt, input.held);
  }
  updateAmbient(g, dt);

  // Letterbox the logical 1280×720 lake into the window.
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0a1a22';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  drawScene(ctx, g);
  drawHud(ctx, g);
  drawOverlays(ctx, g);

  // Screen-reader status, updated only when it changes.
  const line = `${g.phase}, day ${g.day}, ${g.catches.length} fish caught, ${g.coins} coins`;
  if (line !== lastStatus) { lastStatus = line; status.textContent = line; }

  frames++;
  if (shot && frames === 12) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for playtests and curious consoles.
window.__gilded = { game: g, input };
