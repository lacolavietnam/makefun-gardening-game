// Sunpatch Garden — shared constants: layout, seasons, crops, tools.
// Everything the world, renderer and screenshot stager agree on lives here,
// so a number only ever changes in one place.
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

// One in-game day lasts this long in real seconds; a season is 7 days,
// so a full game (Spring → Winter) is 28 days.
export const DAY_SECONDS = 60;
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', light: '#bfe8a4', sky: '#aee3f5' },
  { name: 'Summer', color: '#f2b705', light: '#ffe08a', sky: '#8fd4ff' },
  { name: 'Autumn', color: '#e07b39', light: '#f7c08a', sky: '#f2c98f' },
  { name: 'Winter', color: '#7fb3d5', light: '#cfe6f5', sky: '#d7e6f2' },
];

// Crop catalogue. growDays = days of good watering from seed to harvest.
// favSeason grows 50% faster; every crop still grows in every season.
export const CROPS = {
  tomato: {
    key: 'tomato', name: 'Tomato', seedPrice: 4, sellPrice: 12, growDays: 3,
    favSeason: 1, color: '#e23b2e', leaf: '#2f7d32', kind: 'vine',
  },
  carrot: {
    key: 'carrot', name: 'Carrot', seedPrice: 3, sellPrice: 9, growDays: 2,
    favSeason: 0, color: '#ef7d1a', leaf: '#3d9950', kind: 'root',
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
};
export const CROP_KEYS = Object.keys(CROPS);

// Tools on the belt, in key order. Planting uses the selected seed.
export const TOOLS = [
  { key: 'hoe', name: 'Hoe', hotkey: '1', hint: 'Till soil' },
  { key: 'plant', name: 'Plant', hotkey: '2', hint: 'Sow seeds' },
  { key: 'water', name: 'Water', hotkey: '3', hint: 'Water crops' },
  { key: 'harvest', name: 'Harvest', hotkey: '4', hint: 'Pick ripe crops' },
  { key: 'weed', name: 'Weed', hotkey: '5', hint: 'Pull weeds & pests' },
];

export const START_COINS = 40;
export const START_SEEDS = { tomato: 3, carrot: 3, pumpkin: 2, sunflower: 2, strawberry: 2 };
export const MOISTURE_NEED = 25; // crops only grow above this moisture
export const MOISTURE_DECAY = 1.6; // moisture lost per second
export const WEED_CHANCE_PER_DAY = 0.22; // per empty/planted plot at dawn
export const PEST_CHANCE_PER_DAY = 0.1; // per planted plot at dawn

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
