// Screenshot scenes behind ?shot=spring|summer|autumn|winter&seed=7.
// The four frames tell the year as a story: spring planting, summer
// lushness, the autumn harvest, and the frosty winter garden. Each scene
// plays the real rules forward from a fresh world with a fixed seed —
// the autopilot tills, plants, waters, feeds and harvests through the
// world's own actions — so the frame is what a real game looks like and
// the same seed always gives the same frame.
import { GRID, stageOf } from './config.js';
import { SCREEN_PLAY } from './render.js';
import {
  resetWorld, stepWorld, useTool,
} from './world.js';

// Seven crops, so the pattern tours the whole catalogue twice over.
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

function plantPattern(world, count = PATTERN.length) {
  world.tool = 'plant';
  for (let i = 0; i < count; i += 1) {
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

/** Harvest just the listed plots (a basketful, not a clear-out). */
function harvestPicks(world, picks) {
  world.tool = 'harvest';
  for (const [col, row] of picks) {
    world.cursor = { col, row };
    useTool(world);
  }
}

/**
 * A staged garden on a given day of the year: full seed pouch (real play
 * starts smaller), every bed tilled and sown with the pattern, all watered.
 */
function stageBase(world, day) {
  resetWorld(world, 7);
  world.seeds = { tomato: 10, carrot: 10, corn: 10, pumpkin: 10, sunflower: 10, strawberry: 10, melon: 10 };
  world.day = day;
  world.weather[day - 1] = 'sunny';
  tillAll(world);
  plantPattern(world);
  waterAll(world);
}

/** Spring (day 2) — THE COVER. The contact sheet shows this frame
 *  large, so it is staged as the year's hero shot: every bed planted
 *  and the whole growth story on one screen — seeds, sprouts, flowering
 *  vines and the first ripe fruit — with fed sparkles, bees on the open
 *  flowers, a basket already started, and the gardener mid-watering,
 *  droplet arc and all, under drifting blossom.
 *  Season seven sharpens the hero moment: the bed under her can is no
 *  longer nearly ripe — it is READY, ringed by its golden halo on
 *  warmed soil, fed and bee-kissed, dead centre of the frame — and the
 *  basket she has already filled stands at five crops, not four. */
function stageSpring(world) {
  stageBase(world, 2);
  // One bed in four at a different age: the full arc from seed to ripe.
  // The carrot at (2,1) — the bed the gardener is about to water —
  // stands at a full 1.0, the frame's one standing READY bed.
  const mix = [
    1, 0.82, 0.5, 0.3, 0.92, 1,
    0.34, 0.58, 1, 0.16, 1, 0.44,
    0.72, 1, 0.22, 0.62, 1, 0.38,
    0.52, 0.9, 0.14, 0.78, 0.26, 0.66,
  ];
  world.plots.forEach((plot, i) => { if (plot.crop) plot.growth = mix[i]; });
  // Pick the five ripe beds so the basket has a start on the year…
  harvestPicks(world, [[0, 0], [5, 0], [4, 1], [4, 2], [1, 2]]);
  // …and sow them straight back, as the youngest sprouts in the frame.
  world.tool = 'plant';
  for (const [col, row, seed, g] of [[0, 0, 'tomato', 0.18], [5, 0, 'strawberry', 0.22], [4, 1, 'pumpkin', 0.15], [4, 2, 'corn', 0.2], [1, 2, 'melon', 0.2]]) {
    world.selectedSeed = seed;
    world.cursor = { col, row };
    useTool(world);
    const plot = world.plots[row * GRID.cols + col];
    if (plot.crop) plot.growth = g;
  }
  // Fed sparkles on the lush beds — the hero carrot among them, so its
  // stars crown the bed she is watering; bees only where flowers open.
  for (const [col, row] of [[1, 0], [2, 1], [3, 2], [5, 2]]) {
    const plot = world.plots[row * GRID.cols + col];
    if (plot.crop) plot.fertilized = true;
  }
  for (const [col, row] of [[1, 0], [4, 0], [2, 1], [0, 2]]) {
    const plot = world.plots[row * GRID.cols + col];
    if (plot.crop && stageOf(plot.growth) >= 2) plot.pollinated = true;
  }
  // Season eight moves the staged hour to late afternoon: at half-run
  // the sun's road left the disc half behind the score panel, where it
  // read as a yellow smudge at contact-sheet size. At 55 the disc sits
  // in open sky at the top right, clear of panel and calendar alike.
  world.dayTime = 55;
  world.tool = 'water';
  world.cursor = { col: 2, row: 1 };
  useTool(world); // droplets in the air, and its own message on screen
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Summer (day 9→11): the garden at full stretch — lush beds at every
 *  stage, bees on the flowers, butterflies, golden light, can in hand. */
function stageSummer(world) {
  stageBase(world, 9);
  growFor(world, 150, true);
  // Pick what ripened, feed a few stars, let the bees mark the flowers,
  // then sow the gaps again so young sprouts stand among the ripe.
  harvestRipe(world);
  feedShowcase(world);
  pollinateShowcase(world);
  plantPattern(world);
  growFor(world, 25);
  // A second wind for the laggards, so the beds read lush, not patchy:
  // every surviving sprout is lifted into clear growth, deterministically.
  // Season six lifts them past the sprout stage altogether — a stage-2
  // stalk or bush fills its bed in a way a stage-1 sprout never does.
  world.plots.forEach((plot, i) => {
    if (plot.crop && plot.growth < 0.46) plot.growth = 0.46 + (i % 4) * 0.07;
  });
  stageSparkles(world, 4, 0);
  world.weather[world.day - 1] = 'sunny'; // golden light for the action shot
  // Season eight gives summer the cover's hero structure: the gardener
  // and her can belong on the one bed standing READY — the big pumpkin
  // at (4,1), already fed and bee-kissed by the showcase passes above —
  // not on a half-grown tomato beds away from the gold. The ripe bed
  // is found, not assumed: the first stage-4 plot in reading order.
  let hero = null;
  for (const plot of world.plots) {
    if (plot.crop && stageOf(plot.growth) === 4) { hero = plot; break; }
  }
  if (!hero) {
    // Nothing ripened this run of the rules: ripen the pumpkin bed
    // outright, the way spring's cover stages its carrot.
    hero = world.plots[GRID.cols + 4];
    if (hero.crop) { hero.growth = 1; hero.fertilized = true; hero.pollinated = true; }
  }
  const heroIdx = world.plots.indexOf(hero);
  world.tool = 'water';
  world.cursor = { col: heroIdx % GRID.cols, row: Math.floor(heroIdx / GRID.cols) };
  useTool(world); // its own message ("Watered the …") stays on screen
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Autumn (day 16→19): the harvest — golden beds, pumpkins in their
 *  season, a full basket, sparkles, and leaves letting go overhead. */
function stageAutumn(world) {
  stageBase(world, 16);
  growFor(world, 200, true); // tend the beds so the harvest is a full one
  // Leave most crops ripe and glowing; harvest a basketful first — six
  // beds picked, not ten, so the frame stays full of standing produce.
  harvestPicks(world, [[0, 0], [1, 0], [3, 0], [0, 1], [2, 1], [4, 1]]);
  // Three of the picked beds are already re-sown with autumn pumpkins,
  // swelling nicely — a working garden never sits empty for long.
  world.tool = 'plant';
  for (const [col, row, g] of [[3, 0, 0.85], [2, 1, 0.8], [1, 0, 0.82]]) {
    world.selectedSeed = 'pumpkin';
    world.cursor = { col, row };
    useTool(world);
    const plot = world.plots[row * GRID.cols + col];
    if (plot.crop) plot.growth = g;
  }
  feedShowcase(world);
  pollinateShowcase(world);
  world.weather[world.day - 1] = 'sunny';
  // Sparkles hang over the beds the basket just came from.
  stageSparkles(world, 0, 0);
  stageSparkles(world, 3, 0);
  stageSparkles(world, 2, 1);
  world.tool = 'harvest';
  // She stands on the bed she has just picked — basket in hand, its
  // sparkles still hanging — instead of hiding a READY label mid-frame.
  world.cursor = { col: 0, row: 0 };
  world.message = 'Autumn — pumpkins in season, and the basket is full!';
  world.messageT = 99;
  // Season eight: the long grow leaves the clock at 20, where the sun
  // sits dead behind the score panel and vanishes. Close the day at
  // the same late hour as the cover, disc in open sky top-right.
  world.dayTime = 55;
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Winter (day 19→22): crops sown in late autumn stand frosty in the
 *  snow, the fence is bare, and the last harvests come in under a pale
 *  sky. Every bed was planted this year — the back row simply went in
 *  latest, so it stands youngest and frostiest in the snow. */
function stageWinter(world) {
  resetWorld(world, 7);
  world.seeds = { tomato: 10, carrot: 10, corn: 10, pumpkin: 10, sunflower: 10, strawberry: 10, melon: 10 };
  world.day = 19;
  world.weather[18] = 'sunny';
  tillAll(world);
  plantPattern(world);
  waterAll(world);
  growFor(world, 185, true); // autumn growing weather, into winter's dawn
  // The back row went in last: hold it young and frosty, never bare —
  // and, since season six, a touch fuller, so the row reads as young
  // plants under the snow rather than dark soil with specks on it.
  for (let col = 0; col < GRID.cols; col += 1) {
    const plot = world.plots[3 * GRID.cols + col];
    if (plot.crop) plot.growth = Math.min(plot.growth, 0.38 + col * 0.05);
  }
  // A few last picks for the basket; the rest stand frosty in the snow.
  harvestPicks(world, [[1, 0], [4, 0], [2, 1]]);
  // Two of the picked beds are already re-sown — hardy carrots standing
  // young in the snow — so season seven leaves just one bed in the
  // frame sitting empty: a resting bed reads as winter, three read as
  // a garden given up on.
  world.tool = 'plant';
  world.selectedSeed = 'carrot';
  for (const [col, row, g] of [[2, 1, 0.5], [1, 0, 0.44]]) {
    world.cursor = { col, row };
    useTool(world);
    const resown = world.plots[row * GRID.cols + col];
    if (resown.crop) resown.growth = g;
  }
  for (const plot of world.plots) plot.pollinated = false; // bees are home
  world.weather[world.day - 1] = 'cloudy'; // pale winter light
  world.tool = 'harvest';
  // Beside the ripe tomatoes, not on top of a READY label.
  world.cursor = { col: 0, row: 1 };
  world.message = 'Winter — frost slows the last crops. Nearly the year\'s end.';
  world.messageT = 99;
  // Season eight: the grow leaves the clock at 5, the pale winter sun
  // smeared behind the score panel's corner. Set the same late hour
  // as the other frames — a clean disc on the pale sky, top right.
  world.dayTime = 55;
  return { screen: SCREEN_PLAY, best: 0 };
}

/**
 * Set `world` to the named scene (spring, summer, autumn or winter; any
 * other name is spring) and return the screen to draw over it and the
 * best score to show.
 */
export function stageShot(name, world) {
  if (name === 'summer') return stageSummer(world);
  if (name === 'autumn') return stageAutumn(world);
  if (name === 'winter') return stageWinter(world);
  return stageSpring(world);
}
