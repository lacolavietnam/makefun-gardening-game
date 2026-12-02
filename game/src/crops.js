// How each crop looks at each growth stage, drawn entirely in code.
// drawCrop(ctx, cropKey, stage, cx, baseY, size) draws the plant rooted at
// (cx, baseY); size is roughly the plant's height in pixels. Seven crops,
// seven silhouettes, so a bed reads at a glance at every stage.
import { CROPS } from './config.js';

function leaf(ctx, x, y, rx, ry, rot, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // A pale vein down the middle — the little line that makes a leaf a leaf.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.8, 0);
  ctx.lineTo(rx * 0.8, 0);
  ctx.stroke();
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
  // A shaded crescent along the bottom gives the fruit its roundness.
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.arc(x, y + r * 0.14, r * 0.98, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // A dark rim so the fruit keeps its edge when the frame shrinks.
  ctx.strokeStyle = 'rgba(60,30,0,0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r - 0.75, 0, Math.PI * 2);
  ctx.stroke();
  if (highlight) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.arc(x + r * 0.1, y - r * 0.5, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The little seed dots every crop starts as (colour varies by crop). */
function seedDots(ctx, color, cx, baseY) {
  ctx.fillStyle = color;
  for (const [dx, dy, r] of [[-6, -2, 3.8], [4, -3, 3.8], [0, -6, 3.2]]) {
    ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawVine(ctx, crop, stage, cx, baseY, s) {
  if (stage === 0) { seedDots(ctx, crop.color, cx, baseY); return; }
  if (stage === 1) {
    // A chunky sprout: two fat leaves that still read when shrunk.
    leaf(ctx, cx - 9, baseY - 10, 11, 5.5, -0.5, crop.leaf);
    leaf(ctx, cx + 9, baseY - 10, 11, 5.5, 0.5, crop.leaf);
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx, baseY - 14); ctx.stroke();
    return;
  }
  const h = s * (0.45 + stage * 0.14);
  stem(ctx, cx, baseY, h, crop.leaf);
  leaf(ctx, cx - 12, baseY - h * 0.45, 13, 6, -0.6, crop.leaf);
  leaf(ctx, cx + 12, baseY - h * 0.6, 13, 6, 0.6, crop.leaf);
  leaf(ctx, cx - 8, baseY - h * 0.85, 10, 5, -0.4, crop.leaf);
  leaf(ctx, cx + 9, baseY - h * 0.28, 11, 5, 0.9, crop.leaf);
  leaf(ctx, cx - 15, baseY - h * 0.68, 9, 4.5, -1.0, crop.leaf);
  // A curling tendril reaching off the top leaf — vines wander.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - 8, baseY - h * 0.85);
  ctx.quadraticCurveTo(cx - 20, baseY - h * 0.95, cx - 16, baseY - h * 1.04);
  ctx.quadraticCurveTo(cx - 13, baseY - h * 1.08, cx - 11, baseY - h * 1.02);
  ctx.stroke();
  if (stage >= 3) {
    // Little yellow blossoms among the leaves — the flowers the bees
    // come for, open just before the fruit sets.
    ctx.fillStyle = '#ffeb3b';
    for (const [dx, dy] of [[-20, 0.62], [4, 0.78], [19, 0.45]]) {
      const fx = cx + dx;
      const fy = baseY - h * dy;
      for (const [ox, oy] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) {
        ctx.beginPath(); ctx.arc(fx + ox, fy + oy, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f9a825';
      ctx.beginPath(); ctx.arc(fx, fy, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffeb3b';
    }
    fruit(ctx, cx - 13, baseY - h * 0.5, s * 0.14, crop.color);
    fruit(ctx, cx + 12, baseY - h * 0.72, s * 0.13, crop.color);
  }
  if (stage >= 4) {
    fruit(ctx, cx, baseY - h - 4, s * 0.17, crop.color);
    fruit(ctx, cx + 16, baseY - h * 0.35, s * 0.13, crop.color);
    fruit(ctx, cx - 19, baseY - h * 0.3, s * 0.11, crop.color);
    fruit(ctx, cx + 3, baseY - h * 0.58, s * 0.1, crop.color);
  }
}

function drawRoot(ctx, crop, stage, cx, baseY, s) {
  if (stage === 0) { seedDots(ctx, crop.color, cx, baseY); return; }
  const h = s * (0.3 + stage * 0.12);
  // A little mound of soil the root is shouldering its way out of.
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  ctx.beginPath(); ctx.ellipse(cx, baseY + 1, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  for (const [dx, rot] of [[-13, -0.9], [-5, -0.35], [4, 0.3], [12, 0.85]]) {
    leaf(ctx, cx + dx, baseY - h * 0.55, 7.5, h * 0.48, rot, crop.leaf);
  }
  leaf(ctx, cx, baseY - h * 0.72, 6.5, h * 0.4, 0, crop.leaf);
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
  if (stage === 0) { seedDots(ctx, crop.color, cx, baseY); return; }
  const h = s * (0.35 + stage * 0.13);
  stem(ctx, cx, baseY, h, crop.leaf);
  leaf(ctx, cx - 16, baseY - h * 0.5, 15, 7, -0.5, crop.leaf);
  leaf(ctx, cx + 16, baseY - h * 0.55, 15, 7, 0.5, crop.leaf);
  leaf(ctx, cx, baseY - h * 0.9, 12, 6, 0, crop.leaf);
  if (stage >= 2) fruit(ctx, cx + 14, baseY - 8, s * (0.12 + stage * 0.05), crop.color);
  if (stage >= 3) {
    fruit(ctx, cx - 15, baseY - 6, s * 0.16, crop.color);
    // One open blossom at the crown while the fruit swells.
    ctx.fillStyle = '#fff59d';
    const fx = cx + 6;
    const fy = baseY - h - 2;
    for (const [ox, oy] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) {
      ctx.beginPath(); ctx.arc(fx + ox, fy + oy, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f9a825';
    ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  if (stage >= 4) {
    fruit(ctx, cx, baseY - 10, s * 0.24, crop.color);
    // Pumpkin ribs.
    ctx.strokeStyle = 'rgba(120,50,0,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, baseY - 10, s * 0.24, -1.2, 1.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, baseY - 10, s * 0.24, Math.PI - 1.2, Math.PI + 1.2); ctx.stroke();
    // A curly stem on top and a younger pumpkin alongside.
    ctx.strokeStyle = '#6d4c1f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 10 - s * 0.24);
    ctx.quadraticCurveTo(cx + 5, baseY - 16 - s * 0.24, cx + 10, baseY - 12 - s * 0.24);
    ctx.stroke();
    fruit(ctx, cx + s * 0.34, baseY - 6, s * 0.13, crop.color);
  }
}

function drawFlower(ctx, crop, stage, cx, baseY, s) {
  if (stage === 0) { seedDots(ctx, '#8a6d3b', cx, baseY); return; }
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
  // Open sunflower: two rings of petals around a brown centre — a
  // shorter, deeper-gold inner ring tucked inside the long outer one.
  const petals = 12;
  ctx.fillStyle = crop.color;
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2;
    const px = cx + Math.cos(a) * s * 0.22;
    const py = headY + Math.sin(a) * s * 0.22;
    ctx.beginPath(); ctx.ellipse(px, py, s * 0.13, s * 0.07, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#f9a825';
  for (let i = 0; i < petals; i += 1) {
    const a = ((i + 0.5) / petals) * Math.PI * 2;
    const px = cx + Math.cos(a) * s * 0.15;
    const py = headY + Math.sin(a) * s * 0.15;
    ctx.beginPath(); ctx.ellipse(px, py, s * 0.08, s * 0.045, a, 0, Math.PI * 2); ctx.fill();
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
  if (stage === 0) { seedDots(ctx, crop.color, cx, baseY); return; }
  const h = s * (0.3 + stage * 0.1);
  // Low bushy strawberry plant: three leafy mounds.
  for (const [dx, dy] of [[-14, -4], [0, -h * 0.5], [14, -4]]) {
    leaf(ctx, cx + dx, baseY + dy, 15, 8, dx * 0.02, crop.leaf);
  }
  if (stage >= 2) {
    ctx.fillStyle = '#ffffff';
    for (const [dx, dy] of [[-10, -h], [10, -h * 0.9], [0, -h - 4]]) {
      ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (stage >= 3) fruit(ctx, cx - 12, baseY - 6, s * 0.09, crop.color);
  if (stage >= 4) {
    // A runner reaching out with a baby plant at its tip.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + 12, baseY - 2);
    ctx.quadraticCurveTo(cx + 24, baseY + 2, cx + 30, baseY - 4);
    ctx.stroke();
    leaf(ctx, cx + 31, baseY - 7, 6, 3.5, 0.4, crop.leaf);
    fruit(ctx, cx + 11, baseY - 5, s * 0.12, crop.color);
    fruit(ctx, cx - 2, baseY - 8, s * 0.13, crop.color);
    fruit(ctx, cx - 19, baseY - 4, s * 0.1, crop.color);
    fruit(ctx, cx + 18, baseY - 9, s * 0.09, crop.color);
    // Strawberry seeds.
    ctx.fillStyle = '#ffe082';
    for (const [dx, dy] of [[-4, -10], [0, -6], [3, -11]]) {
      ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, 1.1, 0, Math.PI * 2); ctx.fill();
    }
  }
}

/** Corn: a tall jointed stalk with long drooping leaves and golden ears. */
function drawStalk(ctx, crop, stage, cx, baseY, s) {
  if (stage === 0) { seedDots(ctx, crop.color, cx, baseY); return; }
  if (stage === 1) {
    // Two bold blades, tall enough to spot across the contact sheet.
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx - 10, baseY - 16, cx - 15, baseY - 23); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx + 10, baseY - 16, cx + 15, baseY - 23); ctx.stroke();
    return;
  }
  const h = s * (0.62 + stage * 0.16);
  stem(ctx, cx, baseY, h, crop.leaf);
  // Stalk joints.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1.5;
  for (const f of [0.3, 0.55, 0.8]) {
    ctx.beginPath(); ctx.moveTo(cx - 4, baseY - h * f); ctx.lineTo(cx + 5, baseY - h * f); ctx.stroke();
  }
  // Long drooping leaves.
  for (const [f, dir] of [[0.35, -1], [0.55, 1], [0.75, -1]]) {
    const ly = baseY - h * f;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, ly);
    ctx.quadraticCurveTo(cx + dir * s * 0.28, ly - 4, cx + dir * s * 0.34, ly + s * 0.14);
    ctx.stroke();
  }
  if (stage >= 3) {
    // One golden ear in its husk, low on the stalk — kernels dotted
    // down its face and pale silk spilling from the tip.
    ctx.save();
    ctx.translate(cx + 9, baseY - h * 0.42);
    ctx.rotate(0.5);
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 7.5, 15.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8a90c';
    for (const [kx, ky] of [[-3, -7], [3, -7], [0, -1], [-3, 5], [3, 5]]) {
      ctx.beginPath(); ctx.arc(kx, ky, 1.7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#f3e2a0';
    ctx.lineWidth = 1.4;
    for (const dx of [-3, 0, 3]) {
      ctx.beginPath(); ctx.moveTo(dx * 0.4, -12); ctx.lineTo(dx, -19); ctx.stroke();
    }
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(0, 16); ctx.lineTo(6, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (stage >= 4) {
    // Second ear, and the tassel on top.
    ctx.save();
    ctx.translate(cx - 9, baseY - h * 0.6);
    ctx.rotate(-0.5);
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.ellipse(0, 0, 7.5, 15.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(0, 16); ctx.lineTo(6, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#d7a94f';
    ctx.lineWidth = 2.5;
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(cx, baseY - h); ctx.lineTo(cx + dx, baseY - h - 9); ctx.stroke();
    }
  }
}

/** Melon: a sprawling ground vine whose striped fruit swells on the soil. */
function drawMelon(ctx, crop, stage, cx, baseY, s) {
  if (stage === 0) { seedDots(ctx, '#a1887f', cx, baseY); return; }
  // Sprawling leaves hug the ground at every stage past the seed.
  for (const [dx, dy, rot] of [[-20, -3, -0.4], [-7, -6, 0.2], [8, -5, -0.2], [21, -3, 0.5]]) {
    leaf(ctx, cx + dx, baseY + dy, 10 + stage, 6, rot, crop.leaf);
  }
  if (stage === 1) return;
  // A curling tendril.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 14, baseY - 4);
  ctx.quadraticCurveTo(cx + 24, baseY - 14, cx + 19, baseY - 18);
  ctx.stroke();
  if (stage === 2) {
    fruit(ctx, cx - 8, baseY - 6, s * 0.1, '#aed581', false);
    // A yellow melon blossom open beside the young fruit.
    ctx.fillStyle = '#ffeb3b';
    for (const [ox, oy] of [[-3.5, 0], [3.5, 0], [0, -3.5], [0, 3.5]]) {
      ctx.beginPath(); ctx.arc(cx + 16 + ox, baseY - 8 + oy, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f9a825';
    ctx.beginPath(); ctx.arc(cx + 16, baseY - 8, 1.8, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // The melon itself: a striped green oval resting on the soil.
  const r = s * (stage >= 4 ? 0.3 : 0.22);
  ctx.save();
  ctx.translate(cx - 4, baseY - r * 0.55);
  ctx.fillStyle = crop.color;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.25, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(30,60,20,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.25 - 0.75, r * 0.8 - 0.75, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#33691e';
  ctx.lineWidth = 2.5;
  for (const f of [-0.55, 0, 0.55]) {
    ctx.beginPath(); ctx.ellipse(f * r, 0, r * 0.32, r * 0.78, 0, -1.1, 1.1); ctx.stroke();
  }
  ctx.restore();
  if (stage >= 4) fruit(ctx, cx + s * 0.3, baseY - 5, s * 0.11, '#aed581', false);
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
  else if (crop.kind === 'stalk') drawStalk(ctx, crop, stage, cx, baseY, size);
  else if (crop.kind === 'melon') drawMelon(ctx, crop, stage, cx, baseY, size);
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
  ctx.font = `bold ${Math.max(8, h * 0.2)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(crop.name.slice(0, 6), x + w / 2, y + h - 3);
  ctx.restore();
}
