// Sunpatch Garden — all canvas drawing. One draw() per frame; the world is
// the only state it reads. Nothing here touches the network or the DOM.
// The side panel's sections come from config's panelSections(), and the
// hit tests at the bottom use the same numbers, so what you click is
// always what you see.
import {
  COMPOST_PER_FERTILIZER, CROPS, CROP_KEYS, DAY_SECONDS, DAYS_PER_SEASON,
  FERTILIZER_PRICE, GRID, MOISTURE_NEED, PANEL, PANEL_LAYOUT, SEASONS, TOOLS,
  TOPBAR, dayInSeason, panelSections, plotRect, seasonOf, stageOf,
  STAGE_NAMES, weatherByKey,
} from './config.js';
import { drawCrop, drawSeedPacket } from './crops.js';
import { rankOf, score, seasonName, weatherToday, weatherTomorrow } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_DAY = 'day';
export const SCREEN_OVER = 'over';

const INK = '#2d2a1e';
const PANEL_BG = 'rgba(255,250,235,0.94)';
const PANEL_EDGE = '#b8a06a';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color = INK, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.fillStyle = PANEL_BG;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.fillStyle = '#6d4c1f';
    ctx.fillRect(x + 10, y + 8, 4, 18);
    text(ctx, title, x + 22, y + 23, 14, '#6d4c1f');
  }
  ctx.restore();
}

/** Top bar: title, weather + forecast, coins/score/rank, season calendar. */
function drawTopBar(ctx, world) {
  const season = SEASONS[seasonOf(world.day)];
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, 1280, TOPBAR.height);
  // Sun that tracks the day's progress.
  const sunX = 60 + (world.dayTime / DAY_SECONDS) * 1100;
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath(); ctx.arc(sunX, 34, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,213,79,0.7)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 24, 34 + Math.sin(a) * 24);
    ctx.lineTo(sunX + Math.cos(a) * 32, 34 + Math.sin(a) * 32);
    ctx.stroke();
  }
  text(ctx, '☀ Sunpatch Garden', 110, 42, 30, '#3e5a1e');
  const today = weatherByKey(weatherToday(world));
  const tomorrow = weatherTomorrow(world);
  const forecast = tomorrow ? ` · tomorrow ${weatherByKey(tomorrow).icon} ${weatherByKey(tomorrow).name}` : '';
  text(ctx, `Today: ${today.icon} ${today.name}${forecast}`, 112, 66, 13, '#5d7a3a', 'normal');
  text(ctx, `Gardener rank: ${rankOf(world)}`, 112, 88, 12, '#8d6e63', 'normal');

  // Coins, score, harvests.
  const statsX = 470;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundRect(ctx, statsX, 14, 300, 62, 10); ctx.fill();
  text(ctx, `🪙 ${world.coins} coins`, statsX + 16, 40, 18);
  text(ctx, `★ Score ${score(world)}`, statsX + 160, 40, 18);
  text(ctx, `🧺 Harvested ${world.harvestedTotal}`, statsX + 16, 66, 14, '#6d4c1f', 'normal');
  text(ctx, `🧪 Fertilizer ×${world.fertilizer}`, statsX + 160, 66, 14, '#6d4c1f', 'normal');

  // Season calendar: label + a 28-day strip, current day highlighted.
  const calX = 800;
  text(ctx, `${season.icon} ${season.name}  ·  Day ${world.day} of 28`, calX, 30, 17, '#3e5a1e');
  text(ctx, `Day ${dayInSeason(world.day)} of ${DAYS_PER_SEASON} in ${season.name}`, calX, 50, 12, '#5d7a3a', 'normal');
  const cell = 15;
  const gap = 2;
  for (let d = 1; d <= 28; d += 1) {
    const s = seasonOf(d);
    const x = calX + (d - 1) * (cell + gap);
    const y = 58;
    ctx.fillStyle = d === world.day ? '#ffffff' : SEASONS[s].color;
    ctx.strokeStyle = d === world.day ? '#c62828' : 'rgba(0,0,0,0.25)';
    ctx.lineWidth = d === world.day ? 2.5 : 1;
    roundRect(ctx, x, y, cell, cell, 3);
    ctx.fill();
    ctx.stroke();
    if (d === world.day) {
      ctx.fillStyle = '#c62828';
      ctx.beginPath(); ctx.arc(x + cell / 2, y + cell / 2, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  text(ctx, 'Season calendar — red dot is today', calX, 94, 11, '#5d7a3a', 'normal');
}

/** Left panel: seed pouch, supplies, harvest basket, orders, toolbelt. */
function drawSidePanel(ctx, world) {
  const { x, y, width: w } = PANEL;
  const sec = panelSections();
  panel(ctx, x, y, w, PANEL_LAYOUT.backingH, '');

  panel(ctx, x, sec.seedsY, w, sec.seedsH, '🌱 SEED POUCH');
  let rowY = sec.seedsY + PANEL_LAYOUT.seedTop;
  for (const key of CROP_KEYS) {
    const crop = CROPS[key];
    const selected = world.tool === 'plant' && world.selectedSeed === key;
    if (selected) {
      ctx.fillStyle = 'rgba(255,213,79,0.55)';
      roundRect(ctx, x + 6, rowY, w - 12, PANEL_LAYOUT.seedRowH - 2, 8); ctx.fill();
    }
    drawSeedPacket(ctx, key, x + 12, rowY + 3, PANEL_LAYOUT.seedPacketW, PANEL_LAYOUT.seedPacketH);
    text(ctx, crop.name, x + 46, rowY + 15, 13);
    text(ctx, `${crop.growDays}d · ${seasonOf(world.day) === crop.favSeason ? '★ in season' : ''}`, x + 46, rowY + 29, 10, '#7a6a4a', 'normal');
    text(ctx, `×${world.seeds[key]}`, x + w - 52, rowY + 18, 15, selected ? '#b71c1c' : INK);
    text(ctx, `${crop.seedPrice}c`, x + w - 52, rowY + 30, 10, '#8d6e63', 'normal');
    rowY += PANEL_LAYOUT.seedRowH;
  }
  // Supplies strip: fertilizer bags and the compost heap that makes them.
  text(ctx, `🧪 Fertilizer ×${world.fertilizer}   ♻️ Compost ${world.compost}/${COMPOST_PER_FERTILIZER}`,
    x + 12, rowY + 16, 12, '#6d4c1f', 'normal');

  panel(ctx, x, sec.basketY, w, sec.basketH, '🧺 HARVEST BASKET');
  let bY = sec.basketY + PANEL_LAYOUT.seedTop;
  for (const key of CROP_KEYS) {
    const crop = CROPS[key];
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(x + 22, bY + 5, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, x + 36, bY + 9, 12, INK, 'normal');
    text(ctx, `×${world.harvest[key]}`, x + 128, bY + 9, 12);
    text(ctx, `sells ${crop.sellPrice}c`, x + 176, bY + 9, 11, '#8d6e63', 'normal');
    bY += PANEL_LAYOUT.basketRowH;
  }

  panel(ctx, x, sec.ordersY, w, sec.ordersH, '📋 ORDERS');
  let oY = sec.ordersY + PANEL_LAYOUT.seedTop;
  for (const order of world.orders) {
    const crop = CROPS[order.crop];
    ctx.fillStyle = order.done ? '#9e9e9e' : crop.color;
    ctx.beginPath(); ctx.arc(x + 22, oY + 5, 6, 0, Math.PI * 2); ctx.fill();
    const label = order.done ? '✓ done' : `${order.have}/${order.need} ${crop.name}  +${order.reward}c`;
    text(ctx, label, x + 36, oY + 9, 12, order.done ? '#9e9e9e' : INK, 'normal');
    oY += PANEL_LAYOUT.ordersRowH;
  }

  // Toolbelt: six tools now, the Feed bag on the end.
  panel(ctx, x, sec.beltY, w, PANEL_LAYOUT.beltH, '');
  const bw = PANEL_LAYOUT.toolBtnW;
  const gap = PANEL_LAYOUT.toolBtnGap;
  TOOLS.forEach((tool, i) => {
    const bx = x + 10 + i * (bw + gap);
    const selected = world.tool === tool.key;
    ctx.fillStyle = selected ? '#ffd54f' : '#efe6c8';
    ctx.strokeStyle = selected ? '#b71c1c' : '#b8a06a';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, bx, sec.beltY + 8, bw, 46, 8); ctx.fill(); ctx.stroke();
    text(ctx, tool.hotkey, bx + bw / 2, sec.beltY + 24, 11, '#8d6e63', 'normal', 'center');
    text(ctx, toolIcon(tool.key), bx + bw / 2, sec.beltY + 44, 16, INK, 'normal', 'center');
  });
  text(ctx, '1–6 tools · Q seed · B shop · M mute · P pause', x + 6, sec.beltY + 62, 10, '#7a6a4a', 'normal');
}

function toolIcon(key) {
  return { hoe: '⛏', plant: '🌱', water: '💧', harvest: '🧺', weed: '🌿', feed: '🧪' }[key] ?? '?';
}

// ---- garden ----

function drawPlot(ctx, world, col, row, hover) {
  const plot = world.plots[row * GRID.cols + col];
  const r = plotRect(col, row);
  const isCursor = world.cursor.col === col && world.cursor.row === row;
  const seasonIdx = seasonOf(world.day);
  const season = SEASONS[seasonIdx];

  // Grass base in the season's greens, then tilled soil.
  ctx.fillStyle = (col + row) % 2 === 0 ? season.plotA : season.plotB;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  if (seasonIdx === 3 && !plot.tilled) {
    // Winter snow settles on the untouched beds: soft white drifts.
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (const [dx, dy, rx, ry] of [[30, 34, 34, 12], [86, 84, 40, 13], [52, 118, 30, 10]]) {
      ctx.beginPath(); ctx.ellipse(r.x + dx, r.y + dy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (plot.tilled) {
    const wet = plot.moisture > MOISTURE_NEED;
    ctx.fillStyle = wet ? '#5d4037' : '#8d6e63';
    roundRect(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 9);
    ctx.fill();
    if (seasonIdx === 3) {
      // A frosty rim crusts the edges of the worked soil.
      ctx.strokeStyle = 'rgba(235,245,255,0.65)';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 8);
      ctx.stroke();
    }
    ctx.strokeStyle = wet ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      const fy = r.y + 6 + (i * (r.h - 12)) / 4;
      ctx.beginPath(); ctx.moveTo(r.x + 12, fy); ctx.lineTo(r.x + r.w - 12, fy); ctx.stroke();
    }
  } else {
    // Grass blades on untilled plots.
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const gx = r.x + 18 + i * 24 + ((col * 7 + row * 3 + i) % 9);
      const gy = r.y + r.h - 14 - ((i * 13 + col * 5) % 30);
      ctx.beginPath(); ctx.moveTo(gx, gy + 10); ctx.lineTo(gx + 3, gy); ctx.stroke();
    }
  }

  // The crop itself.
  if (plot.crop) {
    const stage = stageOf(plot.growth);
    if (stage === 4) {
      // Golden glow on ripe crops.
      ctx.save();
      ctx.strokeStyle = 'rgba(255,213,79,0.95)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10);
      ctx.stroke();
      ctx.restore();
    }
    drawCrop(ctx, plot.crop, stage, r.x + r.w / 2, r.y + r.h - 26, 62);
    if (seasonIdx === 3) {
      // Frost dusts the leaves of anything still growing in winter.
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (const [dx, dy] of [[-26, 44], [-8, 30], [12, 40], [26, 52], [0, 58], [-18, 66], [18, 26]]) {
        ctx.beginPath(); ctx.arc(r.x + r.w / 2 + dx, r.y + dy, 2.1, 0, Math.PI * 2); ctx.fill();
      }
    }
    // A fed crop sparkles: three gold stars that say "prize produce".
    if (plot.fertilized) {
      ctx.fillStyle = '#ffd54f';
      for (const [dx, dy] of [[-52, 22], [52, 18], [0, 12]]) {
        const sx = r.x + r.w / 2 + dx;
        const sy = r.y + dy;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 5); ctx.lineTo(sx + 1.6, sy - 1.6); ctx.lineTo(sx + 5, sy);
        ctx.lineTo(sx + 1.6, sy + 1.6); ctx.lineTo(sx, sy + 5); ctx.lineTo(sx - 1.6, sy + 1.6);
        ctx.lineTo(sx - 5, sy); ctx.lineTo(sx - 1.6, sy - 1.6);
        ctx.closePath(); ctx.fill();
      }
    }
    // A pollinated crop wears a bee: the bees have been, and it shows.
    if (plot.pollinated) {
      const bob = Math.sin(Date.now() / 260 + col * 1.3 + row) * 2;
      drawBee(ctx, r.x + r.w - 20, r.y + 18 + bob, 8, Math.sin(Date.now() / 30) * 0.5 + 0.5);
    }
    // Growth label under the plant.
    text(ctx, stage === 4 ? 'READY!' : `${STAGE_NAMES[stage]} ${Math.floor(plot.growth * 100)}%`,
      r.x + r.w / 2, r.y + r.h - 8, 11, stage === 4 ? '#ffd54f' : '#ffffff', 'bold', 'center');
  } else if (plot.tilled) {
    text(ctx, 'tilled', r.x + r.w / 2, r.y + r.h - 10, 11, 'rgba(255,255,255,0.6)', 'normal', 'center');
  }

  // Weeds: spiky tufts. Pests: purple aphids with a warning mark.
  if (plot.weed) {
    ctx.strokeStyle = '#33691e';
    ctx.lineWidth = 3;
    for (const [dx, dy] of [[-34, -30], [30, -34], [-28, 26], [34, 28]]) {
      const wx = r.x + r.w / 2 + dx;
      const wy = r.y + r.h / 2 + dy;
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx - 6, wy - 14); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy - 16); ctx.moveTo(wx, wy); ctx.lineTo(wx + 6, wy - 14); ctx.stroke();
    }
  }
  if (plot.pest) {
    ctx.fillStyle = '#8e24aa';
    for (const [dx, dy] of [[-20, -18], [18, -22], [0, 14]]) {
      ctx.beginPath(); ctx.arc(r.x + r.w / 2 + dx, r.y + r.h / 2 + dy, 5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, '🐛 pests!', r.x + r.w / 2, r.y + 20, 12, '#f3e5f5', 'bold', 'center');
  }

  // Moisture meter along the plot's bottom edge.
  if (plot.tilled) {
    const mw = r.w - 24;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(r.x + 12, r.y + r.h - 24, mw, 6);
    ctx.fillStyle = plot.moisture > MOISTURE_NEED ? '#4fc3f7' : '#ef5350';
    ctx.fillRect(r.x + 12, r.y + r.h - 24, (mw * plot.moisture) / 100, 6);
  }

  // Cursor + hover outlines.
  if (isCursor) {
    ctx.save();
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 4;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
    ctx.stroke();
    ctx.restore();
  } else if (hover && hover.col === col && hover.row === row) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 10);
    ctx.stroke();
    ctx.restore();
  }
}

/** The gardener, standing on the cursor plot, tool in hand. */
function drawGardener(ctx, world) {
  const r = plotRect(world.cursor.col, world.cursor.row);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 8;
  const bob = Math.sin(Date.now() / 300) * 1.5;
  ctx.save();
  ctx.translate(cx, baseY + bob);

  // Legs + overalls.
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(-14, -34, 10, 34);
  ctx.fillRect(4, -34, 10, 34);
  ctx.fillStyle = '#3f51b5';
  ctx.beginPath(); ctx.roundRect(-16, -62, 32, 32, 6); ctx.fill();
  // Arms.
  ctx.strokeStyle = '#f9c784';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, -56); ctx.lineTo(-26, -38); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -56); ctx.lineTo(26, -40); ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#f9c784';
  ctx.beginPath(); ctx.arc(0, -74, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath(); ctx.ellipse(0, -82, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -84, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(-11, -86, 22, 3);
  // Eyes.
  ctx.fillStyle = '#2d2a1e';
  ctx.beginPath(); ctx.arc(-5, -75, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(5, -75, 1.8, 0, Math.PI * 2); ctx.fill();

  // Tool in hand: watering can, hoe, basket, seed pouch, or fertilizer bag.
  if (world.tool === 'water') {
    ctx.fillStyle = '#78909c';
    ctx.beginPath(); ctx.roundRect(18, -52, 22, 16, 5); ctx.fill();
    ctx.fillStyle = '#546e7a';
    ctx.fillRect(36, -58, 14, 5);
    ctx.fillRect(40, -62, 5, 8);
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath(); ctx.arc(52, -54, 3, 0, Math.PI * 2); ctx.fill();
  } else if (world.tool === 'hoe') {
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(24, -38); ctx.lineTo(40, -66); ctx.stroke();
    ctx.fillStyle = '#b0bec5';
    ctx.beginPath(); ctx.moveTo(40, -66); ctx.lineTo(52, -60); ctx.lineTo(46, -52); ctx.lineTo(38, -58); ctx.closePath(); ctx.fill();
  } else if (world.tool === 'harvest') {
    ctx.fillStyle = '#a1887f';
    ctx.beginPath(); ctx.ellipse(30, -38, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath(); ctx.arc(26, -42, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef7d1a';
    ctx.beginPath(); ctx.arc(35, -42, 5, 0, Math.PI * 2); ctx.fill();
  } else if (world.tool === 'feed') {
    ctx.fillStyle = '#8bc34a';
    ctx.beginPath(); ctx.roundRect(20, -54, 19, 24, 4); ctx.fill();
    ctx.fillStyle = '#558b2f';
    ctx.fillRect(20, -54, 19, 5);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('F', 29.5, -36);
  } else {
    ctx.fillStyle = '#fff8e1';
    ctx.beginPath(); ctx.roundRect(20, -52, 18, 22, 4); ctx.fill();
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(20, -52, 18, 4);
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = 1 - p.t / p.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = p.color;
    if (p.kind === 'star') {
      // A four-point harvest sparkle.
      const s = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s * 0.28, p.y - s * 0.28);
      ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x + s * 0.28, p.y + s * 0.28);
      ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s * 0.28, p.y + s * 0.28);
      ctx.lineTo(p.x - s, p.y); ctx.lineTo(p.x - s * 0.28, p.y - s * 0.28);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** One bee, body striped and wings mid-flap, centred on (x, y). */
function drawBee(ctx, x, y, s, flap) {
  ctx.save();
  ctx.translate(x, y);
  // Wings first, behind the body.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.rotate(dir * (0.5 + flap * 0.35));
    ctx.beginPath(); ctx.ellipse(dir * s * 0.35, -s * 0.55, s * 0.5, s * 0.24, dir * 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Striped body.
  ctx.fillStyle = '#ffca28';
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.85, s * 0.58, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#37474f';
  ctx.fillRect(-s * 0.28, -s * 0.52, s * 0.2, s * 1.04);
  ctx.fillRect(s * 0.22, -s * 0.5, s * 0.18, s);
  ctx.beginPath(); ctx.arc(s * 0.8, -s * 0.08, s * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** One butterfly: two pairs of wings around a slim body. */
function drawButterfly(ctx, x, y, s, flap, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  for (const dir of [-1, 1]) {
    const spread = 0.55 + flap * 0.4;
    ctx.save();
    ctx.rotate(dir * spread * 0.5);
    ctx.beginPath(); ctx.ellipse(dir * s * 0.62, -s * 0.18, s * 0.62, s * 0.4, dir * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(dir * s * 0.5, s * 0.42, s * 0.45, s * 0.3, dir * -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#37474f';
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.16, s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/**
 * The garden's ambient life: bees working the beds and butterflies
 * drifting over them. Pure decoration — positions are a function of the
 * clock, never of the world's seed, so the simulation stays untouched.
 * Bees stay home in the rain; butterflies only come out in fair weather.
 */
function drawCritters(ctx, world) {
  const key = weatherToday(world);
  if (key === 'rainy' || world.over) return;
  if (seasonOf(world.day) === 3) return; // the bees winter in the hive
  const t = Date.now() / 1000;
  const flap = Math.sin(t * 34) * 0.5 + 0.5;
  // Two bees on wide loops over the beds.
  for (let i = 0; i < 2; i += 1) {
    const ph = i * 2.4;
    const bx = 774 + Math.sin(t * 0.45 + ph) * 400;
    const by = 440 + Math.sin(t * 1.15 + ph * 1.7) * 230 + Math.sin(t * 7 + ph) * 4;
    drawBee(ctx, bx, by, 11, flap);
  }
  if (key === 'sunny') {
    const wings = Math.sin(t * 9) * 0.5 + 0.5;
    const drift = [
      ['#ab47bc', 0.23, 0.0], ['#ff7043', 0.17, 3.1],
    ];
    for (const [color, speed, ph] of drift) {
      const bx = 774 + Math.sin(t * speed + ph) * 430;
      const by = 400 + Math.cos(t * speed * 1.6 + ph) * 250 + Math.sin(t * 2.2 + ph) * 10;
      drawButterfly(ctx, bx, by, 12, wings, color);
    }
  }
}

/**
 * The garden fence: wooden rails and posts around the beds. It dresses
 * for the season — a flower border along its base in spring, summer and
 * autumn (pink blossom first, mixed colour later, amber at the end), and
 * in winter it stands bare with snow settled on every post and rail.
 */
function drawFence(ctx, world) {
  const seasonIdx = seasonOf(world.day);
  const x0 = GRID.x - 14;
  const y0 = GRID.y - 14;
  const w = GRID.cols * (GRID.cell + GRID.gap) + 18;
  const h = GRID.rows * (GRID.cell + GRID.gap) + 18;
  ctx.save();
  // Rails.
  ctx.fillStyle = '#a1887f';
  ctx.fillRect(x0, y0 + 8, w, 7);
  ctx.fillRect(x0, y0 + h - 15, w, 7);
  ctx.fillRect(x0 + 8, y0, 7, h);
  ctx.fillRect(x0 + w - 15, y0, 7, h);
  // Posts, evenly spaced, with darker caps.
  ctx.fillStyle = '#8d6e63';
  const step = 93;
  for (let x = x0; x <= x0 + w - 12; x += step) {
    ctx.fillRect(x, y0 - 3, 12, 20);
    ctx.fillRect(x, y0 + h - 17, 12, 20);
  }
  for (let y = y0 + step; y <= y0 + h - 12; y += step) {
    ctx.fillRect(x0 - 3, y, 20, 12);
    ctx.fillRect(x0 + w - 17, y, 20, 12);
  }
  ctx.fillStyle = '#6d4c41';
  for (let x = x0; x <= x0 + w - 12; x += step) {
    ctx.fillRect(x, y0 - 3, 12, 4);
    ctx.fillRect(x, y0 + h - 17, 12, 4);
  }
  if (seasonIdx === 3) {
    // Winter: the fence stands bare, snow settled on posts and rails.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(x0, y0 + 6, w, 3);
    ctx.fillRect(x0, y0 + h - 17, w, 3);
    for (let x = x0; x <= x0 + w - 12; x += step) {
      ctx.fillRect(x - 1, y0 - 5, 14, 4);
      ctx.fillRect(x - 1, y0 + h - 19, 14, 4);
    }
    ctx.restore();
    return;
  }
  // Flower border along the fence base, in the season's colours:
  // spring leads with blossom pink, autumn closes in amber and rust.
  const petals = seasonIdx === 0
    ? ['#f8bbd0', '#f48fb1', '#ffffff', '#f8bbd0', '#ce93d8']
    : seasonIdx === 2
      ? ['#e07b39', '#f2b705', '#c65a2e', '#e8a34f', '#a34a28']
      : ['#f48fb1', '#fff59d', '#ce93d8', '#ffffff', '#ffab91'];
  const count = seasonIdx === 2 ? 18 : 26; // the border thins as autumn ends
  for (let i = 0; i < count; i += 1) {
    const fx = x0 + 18 + i * (seasonIdx === 2 ? 50 : 36) + ((i * 29) % 13);
    const fy = y0 + h + 4 + ((i * 17) % 5);
    ctx.strokeStyle = seasonIdx === 2 ? '#8a8438' : '#558b2f';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx, fy + 6); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.fillStyle = petals[i % petals.length];
    for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) {
      ctx.beginPath(); ctx.arc(fx + dx, fy + dy, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffb300';
    ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/** Weather and season over the garden: rain streaks, drifting cloud
 *  shade, spring blossom on the wind, autumn leaves, or winter snow. */
function drawWeather(ctx, world) {
  const key = weatherToday(world);
  const t = Date.now() / 1000;
  const seasonIdx = seasonOf(world.day);
  if (seasonIdx === 0 && key !== 'rainy') {
    // Spring blossom: pale pink petals riding the breeze over the beds.
    ctx.save();
    ctx.fillStyle = 'rgba(248,187,208,0.8)';
    for (let i = 0; i < 22; i += 1) {
      const x = ((i * 211) % 1280 + t * 22 + Math.sin(t * 0.9 + i * 1.7) * 26 + 1280) % 1280;
      const y = ((i * 157) % 800 + t * 17) % 800;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 0.7 + i);
      ctx.beginPath(); ctx.ellipse(0, 0, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  if (seasonIdx === 2 && key !== 'rainy') {
    // Autumn leaves let go: amber and rust, tumbling as they fall.
    ctx.save();
    for (let i = 0; i < 20; i += 1) {
      const x = ((i * 181) % 1280 + Math.sin(t * 0.8 + i * 2.1) * 34 + 1280) % 1280;
      const y = ((i * 139) % 800 + t * 30) % 800;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 1.3 + i * 0.9);
      ctx.fillStyle = ['#e07b39', '#f2b705', '#c65a2e'][i % 3];
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  if (key === 'rainy') {
    ctx.save();
    ctx.strokeStyle = 'rgba(160,210,245,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 46; i += 1) {
      const x = ((i * 173) % 1280 + t * 130) % 1280;
      const y = ((i * 211) % 800 + t * 420) % 800;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16); ctx.stroke();
    }
    ctx.restore();
  } else if (key === 'cloudy') {
    ctx.save();
    ctx.fillStyle = 'rgba(90,100,110,0.13)';
    for (let i = 0; i < 3; i += 1) {
      const x = ((i * 480 + t * 14) % 1500) - 120;
      ctx.beginPath(); ctx.ellipse(x, 130 + i * 210, 210, 52, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  if (seasonIdx === 3) {
    // Winter snow specks drift over everything.
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 46; i += 1) {
      const x = ((i * 149) % 1280 + Math.sin(t + i) * 9);
      const y = ((i * 173) % 800 + t * 26) % 800;
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

// ---- overlays ----

function dim(ctx, alpha = 0.55) {
  ctx.fillStyle = `rgba(20,30,15,${alpha})`;
  ctx.fillRect(0, 0, 1280, 800);
}

function centreCard(ctx, w, h, title) {
  const x = (1280 - w) / 2;
  const y = (800 - h) / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(255,250,235,0.97)';
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
  if (title) text(ctx, title, 640, y + 52, 34, '#3e5a1e', 'bold', 'center');
  ctx.restore();
  return { x, y, w, h };
}

function drawTitle(ctx, world, best) {
  dim(ctx, 0.45);
  const card = centreCard(ctx, 760, 520, '☀ Sunpatch Garden');
  text(ctx, 'Four Seasons Garden — grow, water, harvest, repeat', 640, card.y + 92, 18, '#5d7a3a', 'normal', 'center');
  text(ctx, 'Till the soil, sow seeds, watch the weather,', 640, card.y + 150, 17, INK, 'normal', 'center');
  text(ctx, 'and harvest before the season turns.', 640, card.y + 176, 17, INK, 'normal', 'center');
  text(ctx, '🍅 7 crops · 🌦 weather & forecast · 🧪 fertilizer · ♻️ compost · 🐝 bees · 📋 orders', 640, card.y + 220, 15, '#6d4c1f', 'normal', 'center');
  text(ctx, 'Flowering crops the bees pollinate grow faster and sell for more', 640, card.y + 244, 13, '#8d6e63', 'normal', 'center');
  text(ctx, 'Move: WASD / arrows / mouse click a plot', 640, card.y + 268, 15, INK, 'normal', 'center');
  text(ctx, 'Tools: 1 Hoe · 2 Plant · 3 Water · 4 Harvest · 5 Weed · 6 Feed', 640, card.y + 294, 15, INK, 'normal', 'center');
  text(ctx, 'Q cycle seed · B shop · Space use tool · P pause · M mute', 640, card.y + 320, 15, INK, 'normal', 'center');
  text(ctx, '▶ Press Enter or click to start planting', 640, card.y + 386, 20, '#b71c1c', 'bold', 'center');
  if (best > 0) text(ctx, `Best score: ${best}`, 640, card.y + 424, 15, '#8d6e63', 'normal', 'center');
  text(ctx, '28 days · Spring → Summer → Autumn → Winter', 640, card.y + 458, 14, '#8d6e63', 'normal', 'center');
}

function drawPause(ctx) {
  dim(ctx, 0.5);
  const card = centreCard(ctx, 460, 220, '⏸ Paused');
  text(ctx, 'Take a breath — the garden waits.', 640, card.y + 110, 16, INK, 'normal', 'center');
  text(ctx, 'P or Enter to keep gardening', 640, card.y + 150, 16, '#b71c1c', 'bold', 'center');
}

function drawDaySummary(ctx, world) {
  dim(ctx, 0.5);
  const s = world.daySummary;
  const title = world.over ? '🌻 Season\'s End' : `🌙 Day ${s.day} — ${s.season} ends`;
  const card = centreCard(ctx, 560, 330, title);
  text(ctx, `Coins earned today:  +${s.earned}`, 640, card.y + 104, 18, INK, 'normal', 'center');
  text(ctx, `Coins spent today:  −${s.spent}`, 640, card.y + 134, 18, INK, 'normal', 'center');
  text(ctx, `Total harvests:  ${world.harvestedTotal}   ·   Coins: ${world.coins}`, 640, card.y + 164, 18, INK, 'normal', 'center');
  text(ctx, `Score: ${score(world)}   ·   Rank: ${rankOf(world)}`, 640, card.y + 196, 19, '#3e5a1e', 'bold', 'center');
  if (!world.over) {
    const tomorrow = weatherTomorrow(world);
    const fc = tomorrow ? `  ·  Tomorrow: ${weatherByKey(tomorrow).icon} ${weatherByKey(tomorrow).name}` : '';
    text(ctx, `Tomorrow: Day ${world.day} of ${seasonName(world)}${fc}`, 640, card.y + 232, 15, '#5d7a3a', 'normal', 'center');
    text(ctx, '▶ Press Enter for the next day', 640, card.y + 282, 18, '#b71c1c', 'bold', 'center');
  }
}

function drawGameOver(ctx, world, best) {
  dim(ctx, 0.6);
  const card = centreCard(ctx, 620, 400, '🌻 Winter has come');
  text(ctx, 'The year in the garden is over.', 640, card.y + 96, 18, INK, 'normal', 'center');
  text(ctx, `Final rank: ${rankOf(world)}`, 640, card.y + 132, 22, '#6d4c1f', 'bold', 'center');
  text(ctx, `Final score: ${score(world)}`, 640, card.y + 168, 26, '#3e5a1e', 'bold', 'center');
  text(ctx, `Coins: ${world.coins}   ·   Harvests: ${world.harvestedTotal}   ·   Planted: ${world.stats.planted}   ·   🐝 Pollinated: ${world.stats.pollinated}`, 640, card.y + 204, 16, INK, 'normal', 'center');
  text(ctx, `Watered: ${world.stats.watered}   ·   Weeds pulled: ${world.stats.weeded}   ·   Crops fed: ${world.stats.fed}`, 640, card.y + 230, 16, INK, 'normal', 'center');
  if (score(world) >= best && best > 0) text(ctx, '★ New best score!', 640, card.y + 266, 18, '#b71c1c', 'bold', 'center');
  text(ctx, 'Press R to plant a new year', 640, card.y + 316, 18, '#b71c1c', 'bold', 'center');
}

// Shop geometry, shared by drawShop and its hit test.
const SHOP_CARD = { w: 620, h: 616, top: 104, rowH: 52, rowGap: 8 };

function drawShop(ctx, world) {
  dim(ctx, 0.45);
  const card = centreCard(ctx, SHOP_CARD.w, SHOP_CARD.h, '🛒 Seed Shop');
  text(ctx, `Your coins: ${world.coins}  —  click a row to buy, B or Esc to close`, 640, card.y + 84, 15, INK, 'normal', 'center');
  let y = card.y + SHOP_CARD.top;
  for (const key of CROP_KEYS) {
    const crop = CROPS[key];
    const afford = world.coins >= crop.seedPrice;
    ctx.fillStyle = afford ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.06)';
    roundRect(ctx, card.x + 40, y, card.w - 80, SHOP_CARD.rowH, 10); ctx.fill();
    drawSeedPacket(ctx, key, card.x + 56, y + 8, 36, 36);
    text(ctx, crop.name, card.x + 108, y + 23, 17);
    text(ctx, `grows in ${crop.growDays} days · sells for ${crop.sellPrice}c`, card.x + 108, y + 42, 13, '#7a6a4a', 'normal');
    text(ctx, `${crop.seedPrice} coins`, card.x + card.w - 120, y + 30, 16, afford ? '#2e7d32' : '#b71c1c');
    text(ctx, `own ×${world.seeds[key]}`, card.x + card.w - 60, y + 30, 13, '#8d6e63', 'normal');
    y += SHOP_CARD.rowH + SHOP_CARD.rowGap;
  }
  // The fertilizer row: the shop's second shelf.
  const afford = world.coins >= FERTILIZER_PRICE;
  ctx.fillStyle = afford ? 'rgba(220,240,200,0.75)' : 'rgba(0,0,0,0.06)';
  roundRect(ctx, card.x + 40, y, card.w - 80, SHOP_CARD.rowH, 10); ctx.fill();
  text(ctx, '🧪', card.x + 74, y + 36, 26, INK, 'normal', 'center');
  text(ctx, 'Fertilizer bag', card.x + 108, y + 23, 17);
  text(ctx, 'fed crops grow 50% faster and sell for 50% more', card.x + 108, y + 42, 13, '#7a6a4a', 'normal');
  text(ctx, `${FERTILIZER_PRICE} coins`, card.x + card.w - 120, y + 30, 16, afford ? '#2e7d32' : '#b71c1c');
  text(ctx, `own ×${world.fertilizer}`, card.x + card.w - 60, y + 30, 13, '#8d6e63', 'normal');
}

/** Bottom toast for the world's message, plus the day clock. */
function drawToast(ctx, world) {
  // Day clock bar under the top bar.
  const bx = GRID.x;
  const bw = GRID.cols * (GRID.cell + GRID.gap) - GRID.gap;
  text(ctx, '☀ day', bx - 8, 118, 11, '#ffffff', 'normal', 'right');
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(bx, 110, bw, 8);
  ctx.fillStyle = '#ffd54f';
  ctx.fillRect(bx, 110, (bw * world.dayTime) / DAY_SECONDS, 8);

  if (world.messageT > 0 && world.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.messageT);
    const w = ctx.measureText(world.message).width + 36;
    ctx.fillStyle = 'rgba(45,42,30,0.88)';
    roundRect(ctx, 640 - w / 2, 756, w, 32, 16);
    ctx.fill();
    text(ctx, world.message, 640, 778, 15, '#ffffff', 'normal', 'center');
    ctx.restore();
  }
}

// ---- hit tests (mirror the drawing geometry above) ----

/** Which shop row a canvas point falls on: a crop key, 'fertilizer', or null. */
export function shopRowAt(px, py) {
  const card = { x: (1280 - SHOP_CARD.w) / 2, y: (800 - SHOP_CARD.h) / 2 };
  let y = card.y + SHOP_CARD.top;
  for (const key of CROP_KEYS) {
    if (px >= card.x + 40 && px < card.x + card.w - 40 && py >= y && py < y + SHOP_CARD.rowH) return key;
    y += SHOP_CARD.rowH + SHOP_CARD.rowGap;
  }
  if (px >= card.x + 40 && px < card.x + card.w - 40 && py >= y && py < y + SHOP_CARD.rowH) return 'fertilizer';
  return null;
}

/** Seed-row hit test in the side panel (click a seed to select it). */
export function seedRowAt(px, py) {
  const { x, width: w } = PANEL;
  const sec = panelSections();
  let rowY = sec.seedsY + PANEL_LAYOUT.seedTop;
  for (const key of CROP_KEYS) {
    if (px >= x && px < x + w && py >= rowY && py < rowY + PANEL_LAYOUT.seedRowH) return key;
    rowY += PANEL_LAYOUT.seedRowH;
  }
  return null;
}

/** Toolbelt button hit test in the side panel. */
export function toolButtonAt(px, py) {
  const { x } = PANEL;
  const sec = panelSections();
  const bw = PANEL_LAYOUT.toolBtnW;
  const gap = PANEL_LAYOUT.toolBtnGap;
  for (let i = 0; i < TOOLS.length; i += 1) {
    const bx = x + 10 + i * (bw + gap);
    if (px >= bx && px < bx + bw && py >= sec.beltY + 8 && py < sec.beltY + 54) return TOOLS[i].key;
  }
  return null;
}

// ---- frame ----

/** Draw one frame. screen is one of the SCREEN_* constants. */
export function draw(ctx, world, screen, ui) {
  const season = SEASONS[seasonOf(world.day)];
  // Grass field background in the season's own greens (or winter pale).
  ctx.fillStyle = season.field;
  ctx.fillRect(0, 0, 1280, 800);
  // Soft hills at the back of the garden, in the season's shades too.
  ctx.fillStyle = season.hill1;
  ctx.beginPath(); ctx.ellipse(360, 150, 300, 60, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = season.hill2;
  ctx.beginPath(); ctx.ellipse(980, 150, 340, 70, 0, Math.PI, 0); ctx.fill();
  // The season's light: a tint washed over the whole garden — spring
  // freshness, summer warmth, autumn gold, winter's pale frost.
  ctx.fillStyle = season.tint;
  ctx.fillRect(0, TOPBAR.height, 1280, 800 - TOPBAR.height);

  // Golden-hour warmth on a sunny day: a soft glow pooled over the beds.
  if (weatherToday(world) === 'sunny' && seasonOf(world.day) !== 3) {
    const glow = ctx.createRadialGradient(700, 130, 80, 700, 130, 760);
    glow.addColorStop(0, 'rgba(255,183,77,0.20)');
    glow.addColorStop(1, 'rgba(255,183,77,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(GRID.x - 20, TOPBAR.height, 1280 - GRID.x + 20, 800 - TOPBAR.height);
  }

  drawFence(ctx, world);

  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      drawPlot(ctx, world, col, row, ui.hover);
    }
  }
  drawParticles(ctx, world);
  drawCritters(ctx, world);
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSE) drawGardener(ctx, world);

  drawSidePanel(ctx, world);
  drawTopBar(ctx, world);
  drawWeather(ctx, world);
  drawToast(ctx, world);

  if (world.shopOpen && screen === SCREEN_PLAY) drawShop(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, ui.best);
  else if (screen === SCREEN_PAUSE) drawPause(ctx);
  else if (screen === SCREEN_DAY) drawDaySummary(ctx, world);
  else if (screen === SCREEN_OVER) drawGameOver(ctx, world, ui.best);
}
