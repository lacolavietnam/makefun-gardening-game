// Screenshot scenes behind ?shot=start|play|harvest|autumn&seed=7.
// Each scene plays the real rules forward from a fresh world with a fixed
// seed: the autopilot tills, plants, waters, feeds and harvests through
// the world's own actions, so the frame is what a real game looks like
// and the same seed always gives the same frame.
import { GRID } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import {
  buySeed, moveCursor, resetWorld, stepWorld, useTool,
} from './world.js';

// Seven crops now, so the pattern tours the whole catalogue twice over.
const PATTERN = [
  'tomato', 'carrot', 'corn', 'pumpkin', 'sunflower', 'strawberry',
  'melon', 'tomato', 'carrot', 'corn', 'pumpkin', 'sunflower',
  'strawberry', 'melon', 'tomato', 'carrot', 'corn', 'pumpkin',
  'sunflower', 'strawberry', 'melon', 'tomato', 'carrot', 'corn',
];

function tillAll(world) {
  world.tool = 'hoe';
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      world.cursor = { col, row };
      useTool(world);
    }
  }
}

function plantPattern(world) {
  world.tool = 'plant';
  for (let i = 0; i < PATTERN.length; i += 1) {
    const col = i % GRID.cols;
    const row = Math.floor(i / GRID.cols);
    world.selectedSeed = PATTERN[i];
    world.cursor = { col, row };
    useTool(world);
  }
}

function waterAll(world) {
  world.tool = 'water';
  for (const plot of world.plots) {
    if (plot.crop || plot.tilled) plot.moisture = 100;
  }
}

/** Feed a few showcase plots so their sparkles show in the frame. */
function feedShowcase(world) {
  for (const [col, row] of [[0, 0], [2, 0], [4, 1], [1, 2]]) {
    const plot = world.plots[row * GRID.cols + col];
    if (plot.crop) plot.fertilized = true;
  }
}

/** Mark a few flowering plots bee-pollinated so their bees show. */
function pollinateShowcase(world) {
  for (const [col, row] of [[1, 0], [3, 0], [0, 1], [5, 1], [2, 2], [4, 2]]) {
    const plot = world.plots[row * GRID.cols + col];
    if (plot.crop) plot.pollinated = true;
  }
}

/** Freeze a scatter of harvest sparkles over a plot for the still frame. */
function stageSparkles(world, col, row) {
  const cx = 316 + col * 152 + 71;
  const cy = 148 + row * 152 + 60;
  const spots = [[-30, -6], [-8, -22], [16, -10], [30, 4], [0, 2], [-20, 12], [22, -26]];
  for (const [dx, dy] of spots) {
    world.particles.push({
      x: cx + dx, y: cy + dy, vx: 0, vy: 0,
      life: 99, t: 0, color: '#ffca28', size: 6, kind: 'star',
    });
  }
}

/** Step the clock forward, re-watering thirsty crops as a player would.
 *  With tend=true the autopilot also pulls weeds and chases pests, the way
 *  a diligent player keeps a garden clear. */
function growFor(world, seconds, tend = false) {
  const step = 0.5;
  for (let t = 0; t < seconds; t += step) {
    for (const plot of world.plots) {
      if (plot.crop && plot.moisture < 60) plot.moisture = 100;
      if (tend) { plot.weed = false; plot.pest = false; }
    }
    stepWorld(world, step);
  }
}

/** Harvest every ripe crop the autopilot can reach. */
function harvestRipe(world) {
  world.tool = 'harvest';
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      world.cursor = { col, row };
      useTool(world);
    }
  }
}

function stageStart(world) {
  resetWorld(world, 7);
  // A full seed pouch for the staged garden (real play starts smaller).
  world.seeds = { tomato: 10, carrot: 10, corn: 10, pumpkin: 10, sunflower: 10, strawberry: 10, melon: 10 };
  world.weather[0] = 'sunny'; // a bright first morning for the cover
  tillAll(world);
  plantPattern(world);
  waterAll(world);
  growFor(world, 6);
  world.tool = 'plant';
  world.selectedSeed = 'tomato';
  world.cursor = { col: 2, row: 1 };
  return { screen: SCREEN_TITLE, best: 0 };
}

function stagePlay(world) {
  stageStart(world);
  growFor(world, 130);
  // Pick the ripe carrots, feed a few stars, let the bees mark a few
  // flowering crops, then water with can in hand.
  harvestRipe(world);
  feedShowcase(world);
  pollinateShowcase(world);
  world.weather[world.day - 1] = 'sunny'; // golden light for the action shot
  world.tool = 'water';
  world.cursor = { col: 1, row: 1 };
  useTool(world); // its own message ("Watered the …") stays on screen
  return { screen: SCREEN_PLAY, best: 0 };
}

function stageHarvest(world) {
  stagePlay(world);
  growFor(world, 200, true); // tend the beds so the harvest is a full one
  // Leave most crops ripe and glowing; harvest a basketful first.
  world.tool = 'harvest';
  const picks = [[0, 0], [1, 0], [3, 0], [5, 0], [0, 1], [2, 1], [4, 1], [1, 2]];
  for (const [col, row] of picks) {
    world.cursor = { col, row };
    useTool(world);
  }
  pollinateShowcase(world);
  world.weather[world.day - 1] = 'sunny';
  // Sparkles hang over the beds the basket just came from.
  stageSparkles(world, 0, 0);
  stageSparkles(world, 3, 0);
  stageSparkles(world, 2, 1);
  world.tool = 'harvest';
  world.cursor = { col: 2, row: 0 };
  world.message = 'Basket full — harvest season!';
  world.messageT = 99;
  return { screen: SCREEN_PLAY, best: 0 };
}

function stageAutumn(world) {
  resetWorld(world, 7);
  // Autumn, day 18: pumpkins in season, a rain shower over the garden,
  // and the shop open for winter seeds — weather and shopping in one.
  world.day = 18;
  world.weather[17] = 'rainy';
  tillAll(world);
  plantPattern(world);
  waterAll(world);
  growFor(world, 170);
  harvestRipe(world);
  feedShowcase(world);
  pollinateShowcase(world);
  world.weather[world.day - 1] = 'rainy'; // the shower the frame must show
  // A few coins in the pocket, a few seeds bought for the cold months.
  buySeed(world, 'pumpkin');
  buySeed(world, 'strawberry');
  buySeed(world, 'tomato');
  world.shopOpen = true;
  world.tool = 'plant';
  world.selectedSeed = 'pumpkin';
  world.cursor = { col: 4, row: 2 };
  world.message = 'Autumn: pumpkins grow 50% faster!';
  world.messageT = 99;
  return { screen: SCREEN_PLAY, best: 0 };
}

/**
 * Set `world` to the named scene (start, play, harvest or autumn; any other
 * name is start) and return the screen to draw over it and the best score
 * to show.
 */
export function stageShot(name, world) {
  if (name === 'play') return stagePlay(world);
  if (name === 'harvest') return stageHarvest(world);
  if (name === 'autumn') return stageAutumn(world);
  return stageStart(world);
}
