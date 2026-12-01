// Screenshot scenes behind ?shot=start|play|harvest|autumn&seed=7.
// Each scene plays the real rules forward from a fresh world with a fixed
// seed: the autopilot tills, plants, waters and harvests through the
// world's own actions, so the frame is what a real game looks like and the
// same seed always gives the same frame.
import { GRID } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import {
  buySeed, moveCursor, resetWorld, stepWorld, useTool,
} from './world.js';

const PATTERN = [
  'tomato', 'carrot', 'pumpkin', 'sunflower', 'strawberry', 'tomato',
  'carrot', 'pumpkin', 'sunflower', 'strawberry', 'tomato', 'carrot',
  'pumpkin', 'sunflower', 'strawberry', 'tomato', 'carrot', 'pumpkin',
  'sunflower', 'strawberry', 'tomato', 'carrot', 'pumpkin', 'sunflower',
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
  // A full seed pouch for the staged garden (real play starts with 12).
  world.seeds = { tomato: 10, carrot: 10, pumpkin: 10, sunflower: 10, strawberry: 10 };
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
  // Pick the ripe carrots, then go back to watering with can in hand.
  harvestRipe(world);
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
  world.tool = 'harvest';
  world.cursor = { col: 2, row: 0 };
  world.message = 'Basket full — harvest season!';
  world.messageT = 99;
  return { screen: SCREEN_PLAY, best: 0 };
}

function stageAutumn(world) {
  resetWorld(world, 7);
  // Autumn, day 18: pumpkins in season, the shop open for winter seeds.
  world.day = 18;
  tillAll(world);
  plantPattern(world);
  waterAll(world);
  growFor(world, 170);
  harvestRipe(world);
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
