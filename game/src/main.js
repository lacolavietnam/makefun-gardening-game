// Sunpatch Garden — entry point: game loop, screens, input wiring.
// Screenshot mode (?shot=spring|summer|autumn|winter&seed=7) stages one
// fixed scene and renders it once, with no sound and no clock.
import { VIEW, plotAt } from './config.js';
import { createInput, drain, hoverPlot } from './input.js';
import { ensureAudio, isMuted, playSound, toggleMute } from './audio.js';
import {
  SCREEN_DAY, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE,
  draw, seedRowAt, shopRowAt, toolButtonAt,
} from './render.js';
import { stageShot } from './shots.js';
import {
  EVENT_DAY_END, EVENT_GAME_OVER, buyFertilizer, buySeed, createWorld,
  cycleSeed, moveCursor, rankOf, score, stepWorld, useTool,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const BEST_KEY = 'sunpatch-garden-best';
let best = 0;
try { best = Number(localStorage.getItem(BEST_KEY) ?? 0) || 0; } catch { best = 0; }

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? 7) || 7;

const world = createWorld(shotSeed);
const input = createInput(canvas);

let screen = SCREEN_TITLE;
let ui = { hover: null, best, muted: false };
let lastTime = performance.now();
let lastRank = rankOf(world);

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function saveBest() {
  const s = score(world);
  if (s > best) {
    best = s;
    ui.best = best;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
  }
}

/** Apply one tool-use and play its sound. */
function act() {
  const sound = useTool(world);
  if (sound) playSound(sound);
  announce(world.message);
}

/** Handle a click at canvas coordinates (1280x800 space). */
function handleClick(p) {
  ensureAudio();
  if (screen === SCREEN_TITLE) { screen = SCREEN_PLAY; playSound('chime'); return; }
  if (screen === SCREEN_DAY) { screen = SCREEN_PLAY; playSound('chime'); return; }
  if (screen === SCREEN_OVER) return; // R restarts
  if (screen !== SCREEN_PLAY) return;

  if (world.shopOpen) {
    const bought = shopRowAt(p.x, p.y);
    if (bought === 'fertilizer') {
      const sound = buyFertilizer(world);
      if (sound) playSound(sound);
      announce(world.message);
      return;
    }
    if (bought) {
      const sound = buySeed(world, bought);
      if (sound) playSound(sound);
      announce(world.message);
      return;
    }
    world.shopOpen = false;
    return;
  }
  const tool = toolButtonAt(p.x, p.y);
  if (tool) { world.tool = tool; playSound('click'); return; }
  const seed = seedRowAt(p.x, p.y);
  if (seed) { world.selectedSeed = seed; world.tool = 'plant'; playSound('click'); return; }
  const plot = plotAt(p.x, p.y);
  if (plot) {
    world.cursor = plot;
    act();
  }
}

function handleKey(code) {
  ensureAudio();
  if (code === 'KeyM') {
    ui.muted = toggleMute();
    announce(ui.muted ? 'Sound off' : 'Sound on');
    return;
  }
  if (screen === SCREEN_TITLE) {
    if (code === 'Enter' || code === 'Space') { screen = SCREEN_PLAY; playSound('chime'); }
    return;
  }
  if (screen === SCREEN_OVER) {
    if (code === 'KeyR' || code === 'Enter') {
      const seed = world.seed;
      Object.assign(world, createWorld(seed));
      screen = SCREEN_TITLE;
      playSound('chime');
    }
    return;
  }
  if (screen === SCREEN_DAY) {
    if (code === 'Enter' || code === 'Space') { screen = SCREEN_PLAY; playSound('chime'); }
    return;
  }
  if (code === 'KeyP' || code === 'Escape') {
    if (world.shopOpen) { world.shopOpen = false; return; }
    screen = screen === SCREEN_PAUSE ? SCREEN_PLAY : SCREEN_PAUSE;
    playSound('click');
    return;
  }
  if (screen === SCREEN_PAUSE) return;
  if (screen !== SCREEN_PLAY) return;

  switch (code) {
    case 'Digit1': world.tool = 'hoe'; playSound('click'); break;
    case 'Digit2': world.tool = 'plant'; playSound('click'); break;
    case 'Digit3': world.tool = 'water'; playSound('click'); break;
    case 'Digit4': world.tool = 'harvest'; playSound('click'); break;
    case 'Digit5': world.tool = 'weed'; playSound('click'); break;
    case 'Digit6': world.tool = 'feed'; playSound('click'); break;
    case 'KeyQ': cycleSeed(world, 1); playSound('click'); break;
    case 'KeyB': world.shopOpen = !world.shopOpen; playSound('click'); break;
    case 'KeyW': case 'ArrowUp': moveCursor(world, 0, -1); break;
    case 'KeyS': case 'ArrowDown': moveCursor(world, 0, 1); break;
    case 'KeyA': case 'ArrowLeft': moveCursor(world, -1, 0); break;
    case 'KeyD': case 'ArrowRight': moveCursor(world, 1, 0); break;
    case 'Space': case 'Enter': act(); break;
    case 'KeyR': {
      const seed = world.seed;
      Object.assign(world, createWorld(seed));
      screen = SCREEN_TITLE;
      playSound('chime');
      break;
    }
    default: break;
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  const { pressed, clicks } = drain(input);
  for (const code of pressed) handleKey(code);
  for (const click of clicks) handleClick(click);
  ui.hover = screen === SCREEN_PLAY ? hoverPlot(input) : null;
  ui.muted = isMuted();

  if (screen === SCREEN_PLAY && !world.shopOpen) {
    const events = stepWorld(world, dt);
    if (events & EVENT_DAY_END) {
      saveBest();
      // A rank earned overnight is worth a little fanfare at dawn.
      const rank = rankOf(world);
      if (rank !== lastRank) {
        lastRank = rank;
        announce(`Rank up! You are now a ${rank}.`);
        playSound('sparkle');
      }
      if (events & EVENT_GAME_OVER) {
        screen = SCREEN_OVER;
        playSound('season');
      } else {
        screen = SCREEN_DAY;
        playSound(world.seasonAnnounced === world.day ? 'season' : 'chime');
      }
    }
  }

  draw(ctx, world, screen, ui);
  requestAnimationFrame(frame);
}

// ---- boot ----
if (shotName) {
  // Screenshot mode: stage the scene, render it, and stop.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  ui.best = staged.best;
  ui.hover = null;
  draw(ctx, world, screen, ui);
  document.title = `Sunpatch Garden — shot ${shotName}`;
  window.__shotReady = true;
} else {
  announce('Sunpatch Garden loaded. Press Enter to start planting.');
  requestAnimationFrame(frame);
}
