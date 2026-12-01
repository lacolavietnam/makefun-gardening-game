// How each crop looks at each growth stage, drawn entirely in code.
// drawCrop(ctx, cropKey, stage, cx, baseY, size) draws the plant rooted at
// (cx, baseY); size is roughly the plant's height in pixels.
import { CROPS } from './config.js';

function leaf(ctx, x, y, rx, ry, rot, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, cx, baseY, h, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, h * 0.07);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + h * 0.08, baseY - h * 0.55, cx, baseY - h);
  ctx.stroke();
}

function fruit(ctx, x, y, r, color, highlight = true) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (highlight) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVine(ctx, crop, stage, cx, baseY, s) {
  if (stage === 0) {
    // A seed mound: three dots in the soil.
    ctx.fillStyle = crop.color;
    for (const [dx, dy, r] of [[-6, -2, 3], [4, -3, 3], [0, -6, 2.5]]) {
      ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    leaf(ctx, cx - 7, baseY - 8, 8, 4, -0.5, crop.leaf);
    leaf(ctx, cx + 7, baseY - 8, 8, 4, 0.5, crop.leaf);
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx, baseY - 10); ctx.stroke();
    return;
  }
  const h = s * (0.45 + stage * 0.14);
  stem(ctx, cx, baseY, h, crop.leaf);
  leaf(ctx, cx - 12, baseY - h * 0.45, 13, 6, -0.6, crop.leaf);
  leaf(ctx, cx + 12, baseY - h * 0.6, 13, 6, 0.6, crop.leaf);
  leaf(ctx, cx - 8, baseY - h * 0.85, 10, 5, -0.4, crop.leaf);
  if (stage >= 3) {
    fruit(ctx, cx - 13, baseY - h * 0.5, s * 0.14, crop.color);
    fruit(ctx, cx + 12, baseY - h * 0.72, s * 0.13, crop.color);
  }
  if (stage >= 4) {
    fruit(ctx, cx, baseY - h - 4, s * 0.17, crop.color);
    fruit(ctx, cx + 16, baseY - h * 0.35, s * 0.13, crop.color);
  }
}

function drawRoot(ctx, crop, stage, cx, baseY, s) {
  if (stage === 0) {
    ctx.fillStyle = crop.color;
    for (const [dx, dy, r] of [[-5, -2, 3], [5, -3, 3], [0, -6, 2.5]]) {
      ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const h = s * (0.3 + stage * 0.12);
  for (const [dx, rot] of [[-9, -0.7], [0, 0], [9, 0.7]]) {
    leaf(ctx, cx + dx, baseY - h * 0.6, 7, h * 0.45, rot, crop.leaf);
  }
  if (stage >= 2) {
    // Carrot top poking out of the soil.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(cx - 7, baseY - 2);
    ctx.lineTo(cx + 7, baseY - 2);
    ctx.lineTo(cx + 3, baseY + 9);
    ctx.lineTo(cx - 3, baseY + 9);
    ctx.closePath();
    ctx.fill();
  }
  if (stage >= 4) {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(cx - 9, baseY - 2);
    ctx.lineTo(cx + 9, baseY - 2);
    ctx.lineTo(cx + 4, baseY + 14);
    ctx.lineTo(cx - 4, baseY + 14);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRound(ctx, crop, stage, cx, baseY, s) {
  if (stage === 0) {
    ctx.fillStyle = crop.color;
    for (const [dx, dy, r] of [[-5, -2, 3], [5, -3, 3], [0, -6, 2.5]]) {
      ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const h = s * (0.35 + stage * 0.13);
  stem(ctx, cx, baseY, h, crop.leaf);
  leaf(ctx, cx - 16, baseY - h * 0.5, 15, 7, -0.5, crop.leaf);
  leaf(ctx, cx + 16, baseY - h * 0.55, 15, 7, 0.5, crop.leaf);
  leaf(ctx, cx, baseY - h * 0.9, 12, 6, 0, crop.leaf);
  if (stage >= 2) fruit(ctx, cx + 14, baseY - 8, s * (0.12 + stage * 0.05), crop.color);
  if (stage >= 3) fruit(ctx, cx - 15, baseY - 6, s * 0.16, crop.color);
  if (stage >= 4) {
    fruit(ctx, cx, baseY - 10, s * 0.24, crop.color);
    // Pumpkin ribs.
    ctx.strokeStyle = 'rgba(120,50,0,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, baseY - 10, s * 0.24, -1.2, 1.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, baseY - 10, s * 0.24, Math.PI - 1.2, Math.PI + 1.2); ctx.stroke();
  }
}

function drawFlower(ctx, crop, stage, cx, baseY, s) {
  if (stage === 0) {
    ctx.fillStyle = '#8a6d3b';
    for (const [dx, dy, r] of [[-5, -2, 3], [5, -3, 3], [0, -6, 2.5]]) {
      ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const h = s * (0.5 + stage * 0.16);
  stem(ctx, cx, baseY, h, crop.leaf);
  leaf(ctx, cx - 12, baseY - h * 0.4, 12, 6, -0.6, crop.leaf);
  leaf(ctx, cx + 12, baseY - h * 0.55, 12, 6, 0.6, crop.leaf);
  const headY = baseY - h;
  if (stage <= 2) {
    // Closed bud.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(cx, headY, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // Open sunflower: yellow petals around a brown centre.
  const petals = 12;
  ctx.fillStyle = crop.color;
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2;
    const px = cx + Math.cos(a) * s * 0.22;
    const py = headY + Math.sin(a) * s * 0.22;
    ctx.beginPath(); ctx.ellipse(px, py, s * 0.13, s * 0.07, a, 0, Math.PI * 2); ctx.fill();
  }
  fruit(ctx, cx, headY, s * (stage >= 4 ? 0.17 : 0.13), '#6d4c1f', false);
  if (stage >= 4) {
    ctx.fillStyle = '#3d2a10';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath(); ctx.arc(cx - 4 + (i % 3) * 4, headY - 3 + Math.floor(i / 3) * 6, 1.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawBerry(ctx, crop, stage, cx, baseY, s) {
  if (stage === 0) {
    ctx.fillStyle = crop.color;
    for (const [dx, dy, r] of [[-5, -2, 3], [5, -3, 3], [0, -6, 2.5]]) {
      ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const h = s * (0.3 + stage * 0.1);
  // Low bushy strawberry plant: three leafy mounds.
  for (const [dx, dy] of [[-14, -4], [0, -h * 0.5], [14, -4]]) {
    leaf(ctx, cx + dx, baseY + dy, 13, 7, dx * 0.02, crop.leaf);
  }
  if (stage >= 2) {
    ctx.fillStyle = '#ffffff';
    for (const [dx, dy] of [[-10, -h], [10, -h * 0.9], [0, -h - 4]]) {
      ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (stage >= 3) fruit(ctx, cx - 12, baseY - 6, s * 0.09, crop.color);
  if (stage >= 4) {
    fruit(ctx, cx + 11, baseY - 5, s * 0.12, crop.color);
    fruit(ctx, cx - 2, baseY - 8, s * 0.13, crop.color);
    // Strawberry seeds.
    ctx.fillStyle = '#ffe082';
    for (const [dx, dy] of [[-4, -10], [0, -6], [3, -11]]) {
      ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, 1.1, 0, Math.PI * 2); ctx.fill();
    }
  }
}

/** Draw one crop plant, rooted at (cx, baseY). */
export function drawCrop(ctx, cropKey, stage, cx, baseY, size) {
  const crop = CROPS[cropKey];
  if (!crop) return;
  ctx.save();
  if (crop.kind === 'vine') drawVine(ctx, crop, stage, cx, baseY, size);
  else if (crop.kind === 'root') drawRoot(ctx, crop, stage, cx, baseY, size);
  else if (crop.kind === 'round') drawRound(ctx, crop, stage, cx, baseY, size);
  else if (crop.kind === 'flower') drawFlower(ctx, crop, stage, cx, baseY, size);
  else drawBerry(ctx, crop, stage, cx, baseY, size);
  ctx.restore();
}

/** Small seed-packet icon used in the inventory and shop. */
export function drawSeedPacket(ctx, cropKey, x, y, w, h) {
  const crop = CROPS[cropKey];
  ctx.save();
  ctx.fillStyle = '#fff8e1';
  ctx.strokeStyle = crop.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = crop.color;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 3);
  ctx.lineTo(x + w - 4, y + h * 0.55);
  ctx.lineTo(x + 4, y + h * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.font = `bold ${Math.max(9, h * 0.22)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(crop.name.slice(0, 6), x + w / 2, y + h - 4);
  ctx.restore();
}
