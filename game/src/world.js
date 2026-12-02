// Sunpatch Garden — world state and rules. Pure game logic: no canvas, no
// audio, no DOM. The renderer reads this state; input and the screenshot
// stager drive it through the exported actions.
import {
  BEE_CHANCE_PER_DAY, CLOUDY_DECAY_FACTOR, COMPOST_PER_FERTILIZER, CROPS,
  CROP_KEYS, DAY_SECONDS, DAYS_PER_SEASON, FERTILIZER_GROWTH_BONUS,
  FERTILIZER_PRICE, FERTILIZER_SELL_BONUS, GRID, MOISTURE_DECAY,
  MOISTURE_NEED, PEST_CHANCE_PER_DAY, POLLINATION_GROWTH_BONUS,
  POLLINATION_SELL_BONUS, RAIN_GAIN, SEASONS, START_COINS, START_FERTILIZER,
  START_SEEDS, TOTAL_DAYS, WEED_CHANCE_PER_DAY, growthClimate, growthRate,
  rankForScore, seasonOf, stageOf,
} from './config.js';
import { int, mulberry32, pick, shuffle } from './random.js';

export const EVENT_DAY_END = 1;
export const EVENT_GAME_OVER = 2;
export const EVENT_ORDER_DONE = 4;

function blankPlot() {
  return { tilled: false, crop: null, growth: 0, moisture: 0, weed: false, pest: false, fertilized: false, pollinated: false };
}

function newOrders(rng) {
  const keys = shuffle(rng, [...CROP_KEYS]).slice(0, 3);
  return keys.map((key) => ({
    crop: key,
    need: int(rng, 3, 5),
    have: 0,
    reward: CROPS[key].sellPrice * 2,
    done: false,
  }));
}

/** The whole year's weather, drawn up front so the forecast never lies. */
function drawWeather(rng) {
  const year = [];
  for (let d = 0; d < TOTAL_DAYS; d += 1) {
    const roll = rng();
    year.push(roll < 0.55 ? 'sunny' : roll < 0.8 ? 'cloudy' : 'rainy');
  }
  return year;
}

/** Fresh world for a seed (7 is the screenshot seed). */
export function createWorld(seed = 7) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) plots.push(blankPlot());
  return {
    seed,
    rng,
    day: 1,
    dayTime: 0,
    weather: drawWeather(rng),
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    fertilizer: START_FERTILIZER,
    compost: 0,
    harvest: Object.fromEntries(CROP_KEYS.map((k) => [k, 0])),
    harvestedTotal: 0,
    earned: 0,
    spent: 0,
    dayEarned: 0,
    daySpent: 0,
    plots,
    cursor: { col: 2, row: 1 },
    tool: 'hoe',
    selectedSeed: 'tomato',
    orders: newOrders(rng),
    shopOpen: false,
    particles: [],
    message: 'Welcome to Sunpatch Garden!',
    messageT: 0,
    stats: { planted: 0, watered: 0, harvested: 0, weeded: 0, fed: 0, pollinated: 0 },
    over: false,
    daySummary: null,
    seasonAnnounced: 0,
  };
}

/** Reset a world in place (used by the screenshot stager). */
export function resetWorld(world, seed = 7) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  return world;
}

export function seasonName(world) {
  return SEASONS[seasonOf(world.day)].name;
}

/** Today's weather key, and tomorrow's (the forecast); null past the year. */
export function weatherToday(world) {
  return world.weather[world.day - 1] ?? 'sunny';
}
export function weatherTomorrow(world) {
  return world.weather[world.day] ?? null;
}

export function score(world) {
  return world.coins + world.harvestedTotal * 5;
}

/** The gardener's current rank title. */
export function rankOf(world) {
  return rankForScore(score(world));
}

function plotAt(world, col, row) {
  if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return null;
  return world.plots[row * GRID.cols + col];
}

function say(world, text) {
  world.message = text;
  world.messageT = 4;
}

function burst(world, x, y, color, n = 10, spread = 60) {
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      x, y,
      vx: (world.rng() - 0.5) * spread,
      vy: -world.rng() * spread * 0.9 - 10,
      life: 0.7 + world.rng() * 0.5,
      t: 0,
      color,
      size: 2 + world.rng() * 3,
      kind: 'dot',
    });
  }
}

/** Golden star sparkles — the little celebration a ripe harvest earns. */
function starburst(world, x, y, n = 7) {
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      x: x + (world.rng() - 0.5) * 56,
      y: y + (world.rng() - 0.5) * 30,
      vx: (world.rng() - 0.5) * 36,
      vy: -world.rng() * 44 - 12,
      life: 0.9 + world.rng() * 0.6,
      t: 0,
      color: '#ffca28',
      size: 4 + world.rng() * 4,
      kind: 'star',
    });
  }
}

function droplets(world, x, y) {
  for (let i = 0; i < 18; i += 1) {
    world.particles.push({
      x: x + (world.rng() - 0.5) * 70,
      y: y - 30 - world.rng() * 50,
      vx: (world.rng() - 0.5) * 14,
      vy: 110 + world.rng() * 80,
      life: 0.7,
      t: 0,
      color: '#4fc3f7',
      size: 3 + world.rng() * 2.5,
      kind: 'drop',
    });
  }
}

// ---- player actions (each returns true when it did something) ----

/** Use the currently selected tool on the cursor plot. Returns a sound key. */
export function useTool(world) {
  const { col, row } = world.cursor;
  const plot = plotAt(world, col, row);
  if (!plot) return null;
  const cx = 316 + col * 152 + 71; // plot centre x in canvas space
  const cy = 148 + row * 152 + 100; // soil line of the plot

  if (world.tool === 'hoe') {
    if (plot.tilled) { say(world, 'Already tilled — plant something!'); return 'error'; }
    if (plot.crop) { say(world, 'A crop grows here already.'); return 'error'; }
    plot.tilled = true;
    plot.weed = false;
    burst(world, cx, cy, '#8d6e63', 8, 40);
    say(world, 'Soil tilled. Ready for seeds!');
    return 'dig';
  }
  if (world.tool === 'plant') {
    if (!plot.tilled) { say(world, 'Till the soil first (Hoe, key 1).'); return 'error'; }
    if (plot.crop) { say(world, 'Something already grows here.'); return 'error'; }
    if (plot.weed) { say(world, 'Pull the weeds first (key 5).'); return 'error'; }
    const key = world.selectedSeed;
    if ((world.seeds[key] ?? 0) <= 0) {
      say(world, `Out of ${CROPS[key].name} seeds — buy more in the shop (B).`);
      return 'error';
    }
    world.seeds[key] -= 1;
    plot.crop = key;
    plot.growth = 0;
    plot.pollinated = false; // a fresh sowing waits for the bees anew
    plot.moisture = Math.max(plot.moisture, 40);
    world.stats.planted += 1;
    burst(world, cx, cy - 20, CROPS[key].leaf, 8, 30);
    say(world, `${CROPS[key].name} planted — keep it watered!`);
    return 'plant';
  }
  if (world.tool === 'water') {
    if (!plot.tilled && !plot.crop) { say(world, 'Nothing to water here.'); return 'error'; }
    plot.moisture = 100;
    world.stats.watered += 1;
    droplets(world, cx, cy - 30);
    say(world, plot.crop ? `Watered the ${CROPS[plot.crop].name}.` : 'Soil soaked.');
    return 'water';
  }
  if (world.tool === 'feed') {
    if (!plot.crop) { say(world, 'Fertilizer feeds a growing crop — plant first.'); return 'error'; }
    if (plot.fertilized) { say(world, 'This crop is already fed and gleaming.'); return 'error'; }
    if (world.fertilizer <= 0) {
      say(world, 'Out of fertilizer — buy a bag in the shop (B), or compost 3 weeds.');
      return 'error';
    }
    world.fertilizer -= 1;
    plot.fertilized = true;
    world.stats.fed += 1;
    burst(world, cx, cy - 30, '#ffd54f', 12, 50);
    say(world, `${CROPS[plot.crop].name} fed — grows faster, sells richer!`);
    return 'feed';
  }
  if (world.tool === 'harvest') {
    if (!plot.crop) { say(world, 'Nothing to harvest here.'); return 'error'; }
    if (stageOf(plot.growth) < 4) {
      say(world, `${CROPS[plot.crop].name} is not ripe yet — ${Math.floor(plot.growth * 100)}% grown.`);
      return 'error';
    }
    const key = plot.crop;
    const fed = plot.fertilized;
    const kissed = plot.pollinated;
    let price = CROPS[key].sellPrice;
    if (fed) price = Math.round(price * FERTILIZER_SELL_BONUS);
    if (kissed) price = Math.round(price * POLLINATION_SELL_BONUS);
    world.harvest[key] += 1;
    world.harvestedTotal += 1;
    world.coins += price;
    world.earned += price;
    world.dayEarned += price;
    world.stats.harvested += 1;
    burst(world, cx, cy - 30, '#ffd54f', 14, 70);
    starburst(world, cx, cy - 44); // a ripe pick always sparkles
    plot.crop = null;
    plot.growth = 0;
    plot.fertilized = false;
    plot.pollinated = false;
    plot.moisture = Math.max(plot.moisture - 20, 0);
    // Orders fill up as the basket does.
    let orderJustDone = false;
    for (const order of world.orders) {
      if (!order.done && order.crop === key) {
        order.have += 1;
        if (order.have >= order.need) {
          order.done = true;
          orderJustDone = true;
          world.coins += order.reward;
          world.earned += order.reward;
          world.dayEarned += order.reward;
        }
      }
    }
    if (orderJustDone) {
      // A full board earns a fresh one at once: there is always a goal.
      if (world.orders.every((o) => o.done)) {
        world.orders = newOrders(world.rng);
        say(world, 'Every order filled — fresh orders posted!');
      } else {
        say(world, `Order complete — bonus coins in the purse!`);
      }
      return 'order';
    }
    say(world, fed && kissed
      ? `Harvested a prize ${CROPS[key].name} (+${price} coins — fed AND bee-pollinated!).`
      : fed
        ? `Harvested a prize ${CROPS[key].name} (+${price} coins, fertilizer bonus!).`
        : kissed
          ? `Harvested a bee-kissed ${CROPS[key].name} (+${price} coins, pollination bonus!).`
          : `Harvested a ${CROPS[key].name} (+${price} coins).`);
    return 'harvest';
  }
  if (world.tool === 'weed') {
    if (!plot.weed && !plot.pest) { say(world, 'No weeds or pests here.'); return 'error'; }
    const hadPest = plot.pest;
    const hadWeed = plot.weed;
    plot.weed = false;
    plot.pest = false;
    world.stats.weeded += 1;
    burst(world, cx, cy - 10, hadPest ? '#8e24aa' : '#558b2f', 10, 50);
    if (hadWeed && !hadPest) {
      // Weeds go on the compost heap; a full heap ripens into fertilizer.
      world.compost += 1;
      if (world.compost >= COMPOST_PER_FERTILIZER) {
        world.compost -= COMPOST_PER_FERTILIZER;
        world.fertilizer += 1;
        say(world, 'The compost heap ripened — +1 fertilizer bag!');
        return 'sparkle';
      }
      say(world, `Weeds pulled — onto the compost heap (${world.compost}/${COMPOST_PER_FERTILIZER}).`);
    } else {
      say(world, hadPest ? 'Pests chased off!' : 'Weeds pulled.');
    }
    return 'weed';
  }
  return null;
}

/** Buy one seed of a crop (shop). Returns a sound key or null. */
export function buySeed(world, key) {
  const crop = CROPS[key];
  if (!crop) return null;
  if (world.coins < crop.seedPrice) {
    say(world, `Not enough coins for ${crop.name} seeds (${crop.seedPrice}).`);
    return 'error';
  }
  world.coins -= crop.seedPrice;
  world.spent += crop.seedPrice;
  world.daySpent += crop.seedPrice;
  world.seeds[key] = (world.seeds[key] ?? 0) + 1;
  say(world, `Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`);
  return 'coin';
}

/** Buy one bag of fertilizer (shop). Returns a sound key or null. */
export function buyFertilizer(world) {
  if (world.coins < FERTILIZER_PRICE) {
    say(world, `Not enough coins for fertilizer (${FERTILIZER_PRICE}).`);
    return 'error';
  }
  world.coins -= FERTILIZER_PRICE;
  world.spent += FERTILIZER_PRICE;
  world.daySpent += FERTILIZER_PRICE;
  world.fertilizer += 1;
  say(world, `Bought 1 fertilizer bag for ${FERTILIZER_PRICE} coins.`);
  return 'coin';
}

/** Cycle the selected seed (Q key or clicking the inventory). */
export function cycleSeed(world, dir = 1) {
  const i = CROP_KEYS.indexOf(world.selectedSeed);
  world.selectedSeed = CROP_KEYS[(i + dir + CROP_KEYS.length) % CROP_KEYS.length];
  world.tool = 'plant';
}

/** Move the gardener cursor one plot. */
export function moveCursor(world, dcol, drow) {
  world.cursor.col = Math.max(0, Math.min(GRID.cols - 1, world.cursor.col + dcol));
  world.cursor.row = Math.max(0, Math.min(GRID.rows - 1, world.cursor.row + drow));
}

// ---- simulation ----

/** Advance the world by dt seconds. Returns an event bitmask. */
export function stepWorld(world, dt) {
  let events = 0;
  if (world.over) return events;

  world.dayTime += dt;
  if (world.messageT > 0) world.messageT -= dt;

  // Weather works the soil all day: rain soaks tilled beds for free, and
  // cloud cover slows the drying that a sunny day brings.
  const weather = weatherToday(world);
  for (const plot of world.plots) {
    if (plot.tilled || plot.crop) {
      if (weather === 'rainy') plot.moisture = Math.min(100, plot.moisture + RAIN_GAIN * dt);
      else if (plot.moisture > 0) {
        const decay = weather === 'cloudy' ? MOISTURE_DECAY * CLOUDY_DECAY_FACTOR : MOISTURE_DECAY;
        plot.moisture = Math.max(0, plot.moisture - decay * dt);
      }
    }
    // Growth: only when watered, unweeded and pest-free; fed crops hurry,
    // and a pollinated crop hurries a little more on top of that. The
    // season's climate scales the whole garden: summer hurries every bed,
    // winter frost slows every bed, favoured crop or not.
    if (plot.crop && plot.growth < 1 && !plot.weed && !plot.pest && plot.moisture > MOISTURE_NEED) {
      const crop = CROPS[plot.crop];
      const fed = plot.fertilized ? FERTILIZER_GROWTH_BONUS : 1;
      const kissed = plot.pollinated ? POLLINATION_GROWTH_BONUS : 1;
      plot.growth = Math.min(1, plot.growth + (dt * growthRate(plot.crop, world.day) * growthClimate(world.day) * fed * kissed) / (crop.growDays * DAY_SECONDS));
    }
  }

  // Particles.
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.t += dt;
    if (p.t >= p.life) { world.particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'dot') p.vy += 160 * dt; // sparkles fall
  }

  // Day's end: summary, new day, dawn events.
  if (world.dayTime >= DAY_SECONDS) {
    world.dayTime = 0;
    const summary = {
      day: world.day,
      season: seasonName(world),
      earned: world.dayEarned,
      spent: world.daySpent,
      harvested: world.stats.harvested,
    };
    world.dayEarned = 0;
    world.daySpent = 0;
    world.day += 1;
    if (world.day > TOTAL_DAYS) {
      world.over = true;
      world.daySummary = summary;
      return events | EVENT_DAY_END | EVENT_GAME_OVER;
    }
    // Dawn: weeds and pests appear, fresh orders each season change.
    for (const plot of world.plots) {
      if (world.rng() < WEED_CHANCE_PER_DAY) plot.weed = true;
      if (plot.crop && world.rng() < PEST_CHANCE_PER_DAY) plot.pest = true;
    }
    // The bees make their dawn rounds: any crop in flower (stage 2 or
    // beyond) that the bees reach wakes up pollinated.
    let beesVisited = 0;
    for (const plot of world.plots) {
      if (plot.crop && !plot.pollinated && stageOf(plot.growth) >= 2
        && world.rng() < BEE_CHANCE_PER_DAY) {
        plot.pollinated = true;
        world.stats.pollinated += 1;
        beesVisited += 1;
      }
    }
    // Note the bees on the toast unless bigger dawn news (a new season,
    // or the weather lines just below) is about to claim it instead.
    if (beesVisited > 0 && (world.day - 1) % DAYS_PER_SEASON !== 0) {
      say(world, beesVisited === 1
        ? 'The bees visited a flowering crop at dawn — pollinated!'
        : `The bees were busy at dawn — ${beesVisited} crops pollinated!`);
    }
    if ((world.day - 1) % DAYS_PER_SEASON === 0) {
      world.orders = newOrders(world.rng);
      world.seasonAnnounced = world.day;
      say(world, `A new season begins: ${seasonName(world)}! Fresh orders posted.`);
    } else if (weatherToday(world) === 'rainy') {
      say(world, 'Rain today — the beds drink for free!');
    } else if (weatherToday(world) === 'cloudy') {
      say(world, 'Cloudy today — the soil stays damp longer.');
    }
    world.daySummary = summary;
    events |= EVENT_DAY_END;
  }
  return events;
}

/** Skip the clock to just before day's end (debug / staging helper). */
export function fastForwardToDusk(world) {
  world.dayTime = DAY_SECONDS - 2;
}

/** Count plots in each growth stage — handy for the stager and the HUD. */
export function stageCounts(world) {
  const counts = [0, 0, 0, 0, 0];
  for (const plot of world.plots) {
    if (plot.crop) counts[stageOf(plot.growth)] += 1;
  }
  return counts;
}
