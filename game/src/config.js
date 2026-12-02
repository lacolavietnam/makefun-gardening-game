// Sunpatch Garden — shared constants: layout, seasons, weather, crops,
// tools, fertilizer and gardener ranks. Everything the world, renderer and
// screenshot stager agree on lives here, so a number only ever changes in
// one place.
export const VIEW = { width: 1280, height: 800 };

// Garden grid: 6 beds across, 4 down. The gardener walks this grid.
export const GRID = {
  cols: 6,
  rows: 4,
  x: 316,
  y: 148,
  cell: 142,
  gap: 10,
};

// Left panel (inventories + orders) and top bar geometry.
export const PANEL = { x: 16, y: 116, width: 280 };
export const TOPBAR = { height: 104 };

// Side-panel section layout, shared by the renderer and its hit tests so a
// row can never drift away from the box that draws it. Heights in pixels.
export const PANEL_LAYOUT = {
  backingH: 672,
  seedTop: 30, // offset of the first seed row inside the pouch section
  seedRowH: 34,
  seedPacketW: 26,
  seedPacketH: 28,
  suppliesH: 22, // the fertilizer / compost strip under the seed rows
  basketRowH: 22,
  ordersRowH: 24,
  sectionGap: 8,
  beltH: 66,
  toolBtnW: 40,
  toolBtnGap: 5,
};

/** Y of each side-panel section, derived from the layout numbers above. */
export function panelSections() {
  const seedsY = PANEL.y;
  const seedsH = PANEL_LAYOUT.seedTop + CROP_KEYS.length * PANEL_LAYOUT.seedRowH + PANEL_LAYOUT.suppliesH + 6;
  const basketY = seedsY + seedsH + PANEL_LAYOUT.sectionGap;
  const basketH = PANEL_LAYOUT.seedTop + CROP_KEYS.length * PANEL_LAYOUT.basketRowH + 6;
  const ordersY = basketY + basketH + PANEL_LAYOUT.sectionGap;
  const ordersH = PANEL_LAYOUT.seedTop + 3 * PANEL_LAYOUT.ordersRowH + 6;
  const beltY = ordersY + ordersH + PANEL_LAYOUT.sectionGap;
  return { seedsY, seedsH, basketY, basketH, ordersY, ordersH, beltY };
}

// One in-game day lasts this long in real seconds; a season is 7 days,
// so a full game (Spring → Winter) is 28 days.
export const DAY_SECONDS = 60;
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;

// The four seasons, each with its own face: sky and calendar colour, the
// garden's grass (field, hills and the untilled beds themselves), a light
// tint washed over the whole scene, and a climate factor that speeds or
// slows every crop — long summer days hurry the garden along, and the
// winter frost puts the brakes on everything still in the ground.
// favSeason (per crop, below) stacks on top of the climate.
export const SEASONS = [
  {
    name: 'Spring', icon: '🌸', color: '#7ec850', light: '#bfe8a4', sky: '#9fdcf7',
    field: '#79bd58', hill1: '#8fd07a', hill2: '#a9e091',
    tree: '#4e9a3e', treeDark: '#3a7d2e',
    plotA: '#6db353', plotB: '#63a84b',
    tint: 'rgba(190,240,170,0.07)', climate: 1.1,
  },
  {
    name: 'Summer', icon: '☀️', color: '#f2b705', light: '#ffe08a', sky: '#74c7ff',
    field: '#6db84e', hill1: '#84cc68', hill2: '#9bda80',
    tree: '#3f8f33', treeDark: '#2f7026',
    plotA: '#5da244', plotB: '#54963e',
    tint: 'rgba(255,214,90,0.08)', climate: 1.25,
  },
  {
    name: 'Autumn', icon: '🍂', color: '#e07b39', light: '#f7c08a', sky: '#f6ba74',
    field: '#b08a44', hill1: '#c2944a', hill2: '#d1a95c',
    tree: '#c47b33', treeDark: '#a35f24',
    plotA: '#97913f', plotB: '#8a8438',
    tint: 'rgba(230,140,50,0.16)', climate: 1.0,
  },
  {
    name: 'Winter', icon: '❄️', color: '#7fb3d5', light: '#cfe6f5', sky: '#cfe2f6',
    field: '#a9c6a4', hill1: '#c3d8bd', hill2: '#d8e8d2',
    tree: '#8fae94', treeDark: '#74937b',
    plotA: '#9fbf9a', plotB: '#94b48e',
    tint: 'rgba(190,215,240,0.16)', climate: 0.6,
  },
];

// The day's weather, drawn for the whole year at dawn of day 1 so the
// forecast is honest: rain soaks every tilled bed for free, cloud cover
// slows the soil's drying, sun is the plain gardening day.
export const WEATHERS = [
  { key: 'sunny', name: 'Sunny', icon: '☀️' },
  { key: 'cloudy', name: 'Cloudy', icon: '☁️' },
  { key: 'rainy', name: 'Rain', icon: '🌧️' },
];
export function weatherByKey(key) {
  return WEATHERS.find((w) => w.key === key) ?? WEATHERS[0];
}

// Crop catalogue. growDays = days of good watering from seed to harvest.
// favSeason grows 50% faster; every crop still grows in every season.
// The seven crops pay off on different schedules on purpose: carrot is the
// quick coin, melon the slow fortune, and corn bridges the two.
export const CROPS = {
  tomato: {
    key: 'tomato', name: 'Tomato', seedPrice: 4, sellPrice: 12, growDays: 3,
    favSeason: 1, color: '#e23b2e', leaf: '#2f7d32', kind: 'vine',
  },
  carrot: {
    key: 'carrot', name: 'Carrot', seedPrice: 3, sellPrice: 9, growDays: 2,
    favSeason: 0, color: '#ef7d1a', leaf: '#3d9950', kind: 'root',
  },
  corn: {
    key: 'corn', name: 'Corn', seedPrice: 5, sellPrice: 16, growDays: 3,
    favSeason: 1, color: '#ffd54f', leaf: '#558b2f', kind: 'stalk',
  },
  pumpkin: {
    key: 'pumpkin', name: 'Pumpkin', seedPrice: 6, sellPrice: 20, growDays: 4,
    favSeason: 2, color: '#f08c1e', leaf: '#2e7d32', kind: 'round',
  },
  sunflower: {
    key: 'sunflower', name: 'Sunflower', seedPrice: 5, sellPrice: 15, growDays: 3,
    favSeason: 1, color: '#ffc400', leaf: '#4a7c2f', kind: 'flower',
  },
  strawberry: {
    key: 'strawberry', name: 'Strawberry', seedPrice: 7, sellPrice: 22, growDays: 4,
    favSeason: 0, color: '#e91e63', leaf: '#2f8f3a', kind: 'berry',
  },
  melon: {
    key: 'melon', name: 'Melon', seedPrice: 8, sellPrice: 26, growDays: 4,
    favSeason: 1, color: '#7cb342', leaf: '#33691e', kind: 'melon',
  },
};
export const CROP_KEYS = Object.keys(CROPS);

// Tools on the belt, in key order. Planting uses the selected seed;
// feeding uses one bag of fertilizer from the supplies.
export const TOOLS = [
  { key: 'hoe', name: 'Hoe', hotkey: '1', hint: 'Till soil' },
  { key: 'plant', name: 'Plant', hotkey: '2', hint: 'Sow seeds' },
  { key: 'water', name: 'Water', hotkey: '3', hint: 'Water crops' },
  { key: 'harvest', name: 'Harvest', hotkey: '4', hint: 'Pick ripe crops' },
  { key: 'weed', name: 'Weed', hotkey: '5', hint: 'Pull weeds & pests' },
  { key: 'feed', name: 'Feed', hotkey: '6', hint: 'Fertilize a crop' },
];

export const START_COINS = 40;
export const START_SEEDS = { tomato: 3, carrot: 3, corn: 2, pumpkin: 2, sunflower: 2, strawberry: 2, melon: 1 };
export const MOISTURE_NEED = 25; // crops only grow above this moisture
export const MOISTURE_DECAY = 1.6; // moisture lost per second on a sunny day
export const CLOUDY_DECAY_FACTOR = 0.55; // cloud cover keeps the soil damp
export const RAIN_GAIN = 5; // moisture a rainy day adds per second
export const WEED_CHANCE_PER_DAY = 0.22; // per empty/planted plot at dawn
export const PEST_CHANCE_PER_DAY = 0.1; // per planted plot at dawn

// Fertilizer: one bag feeds one crop. A fed crop grows half again as fast
// and sells for half again as much. Bags come from the shop, or free from
// the compost heap: every weed pulled is compost, and three compost ripen
// into one bag.
export const FERTILIZER_PRICE = 6;
export const FERTILIZER_GROWTH_BONUS = 1.5;
export const FERTILIZER_SELL_BONUS = 1.5;
export const COMPOST_PER_FERTILIZER = 3;
export const START_FERTILIZER = 1;

// Bees: a crop that has opened its flowers (growth stage 2 or beyond) can
// be pollinated by the garden's bees during their dawn rounds. A
// pollinated crop grows a quarter faster again and sells for a quarter
// more — and it stacks with fertilizer, so a fed, bee-kissed crop is the
// garden's prize produce. The bee icon on a bed means the bees have been.
export const BEE_CHANCE_PER_DAY = 0.55; // per flowering crop at dawn
export const POLLINATION_GROWTH_BONUS = 1.25;
export const POLLINATION_SELL_BONUS = 1.25;

// Gardener ranks, earned by score: a little ladder to climb across the year.
export const RANKS = [
  { min: 0, name: 'Seedling' },
  { min: 150, name: 'Sprout Keeper' },
  { min: 300, name: 'Green Thumb' },
  { min: 500, name: 'Harvest Hand' },
  { min: 750, name: 'Garden Master' },
];

/** The gardener's rank title for a score. */
export function rankForScore(value) {
  let rank = RANKS[0].name;
  for (const r of RANKS) if (value >= r.min) rank = r.name;
  return rank;
}

// ---- derived helpers (still config: pure functions of the constants) ----

/** Season index (0..3) for a 1-based day number. */
export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** Day within its season, 1-based. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Growth multiplier for a crop on a given day (favourite season = faster). */
export function growthRate(cropKey, day) {
  const crop = CROPS[cropKey];
  return seasonOf(day) === crop.favSeason ? 1.5 : 1.0;
}

/** The season's climate: how fast EVERY crop grows that day, favoured or
 *  not. Summer's long days hurry the whole garden; winter frost slows it. */
export function growthClimate(day) {
  return SEASONS[seasonOf(day)].climate;
}

/** Growth stage 0..4: 0 seed, 1 sprout, 2 growing, 3 nearly ripe, 4 harvestable. */
export function stageOf(growth) {
  if (growth >= 1) return 4;
  if (growth >= 0.72) return 3;
  if (growth >= 0.42) return 2;
  if (growth >= 0.14) return 1;
  return 0;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Almost ripe', 'Ready!'];

/** Pixel rectangle of one plot, given its column/row. */
export function plotRect(col, row) {
  return {
    x: GRID.x + col * (GRID.cell + GRID.gap),
    y: GRID.y + row * (GRID.cell + GRID.gap),
    w: GRID.cell,
    h: GRID.cell,
  };
}

/** Which plot (if any) a canvas point falls on. */
export function plotAt(px, py) {
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const r = plotRect(col, row);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return { col, row };
    }
  }
  return null;
}
