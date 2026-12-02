// Original storybook botanical sprites (6 crops x 4 stages), watering can in hand, pests, and projectiles.

import { CROP_BY_ID, computeCropStage } from './crops.js';

export function drawPlantSprite(ctx, plant, x, y, time, bounceTimer = 0) {
  const spec = CROP_BY_ID[plant.cropId];
  if (!spec) return;
  const stage = computeCropStage(spec, plant.growthDays);

  const sway = Math.sin(time * 2.4 + x * 0.03 + y * 0.02) * (stage === 0 ? 0.03 : 0.055);
  const breathe = 1 + Math.sin(time * 3.1 + x * 0.05) * 0.028;
  const bounce = bounceTimer > 0 ? 1 + Math.sin(bounceTimer * Math.PI * 4) * 0.14 : 1;
  const recoilX = plant.recoilTimer > 0 ? -Math.sin((plant.recoilTimer / 0.25) * Math.PI) * 7 : 0;

  ctx.save();
  ctx.translate(x + recoilX, y + 18);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(26, 17, 9, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 14 + stage * 5.5, 5.5 + stage * 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(sway);
  ctx.scale(bounce, breathe * (2 - bounce * 0.9999 + (bounce - 1) * 0.35));

  if (stage === 0) {
    drawStageZeroSprout(ctx, spec);
  } else if (stage === 1) {
    drawStageOneSeedling(ctx, spec);
  } else if (stage === 2) {
    drawStageTwoBudding(ctx, spec, time);
  } else {
    drawStageThreeMature(ctx, spec, time);
  }

  // Hit flash tint if nibbled during dusk
  if (plant.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255, 240, 220, 0.45)';
    ctx.beginPath();
    ctx.arc(0, -18, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Golden ripe halo & floating sparkle so harvest-ready crops read at a glance
  if (stage === 3) {
    drawRipeHarvestGlow(ctx, x, y, time, spec.palette.primary);
  }
}

function drawStageZeroSprout(ctx, spec) {
  // Fresh soil mound
  ctx.fillStyle = '#4e2f19';
  ctx.strokeStyle = '#2d1a0d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 1, 16, 7, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tucked seed shell peek
  ctx.fillStyle = spec.palette.primary;
  ctx.beginPath();
  ctx.ellipse(-4, -2, 4, 2.8, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Tiny emerging twin cotyledon leaves
  ctx.strokeStyle = '#23511b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.quadraticCurveTo(1, -10, 0, -14);
  ctx.stroke();

  ctx.fillStyle = '#7cd14c';
  ctx.beginPath();
  ctx.ellipse(-6, -14, 6.5, 3.6, -0.45, 0, Math.PI * 2);
  ctx.ellipse(6, -14, 6.5, 3.6, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#26591e';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function drawStageOneSeedling(ctx, spec) {
  // Sturdy leafy rosette with species-colored emerging bud
  ctx.strokeStyle = '#224c1b';
  ctx.lineWidth = 1.7;

  const leaves = [
    { x: -13, y: -12, rx: 11, ry: 5.5, rot: -0.55 },
    { x: 13, y: -12, rx: 11, ry: 5.5, rot: 0.55 },
    { x: -7, y: -22, rx: 9, ry: 4.8, rot: -0.95 },
    { x: 7, y: -22, rx: 9, ry: 4.8, rot: 0.95 },
  ];
  for (const lf of leaves) {
    ctx.fillStyle = spec.palette.leaf;
    ctx.beginPath();
    ctx.ellipse(lf.x, lf.y, lf.rx, lf.ry, lf.rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Central stem & colored baby bud
  ctx.strokeStyle = '#2d6c24';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -24);
  ctx.stroke();

  ctx.fillStyle = spec.palette.primary;
  ctx.strokeStyle = '#2b1c12';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -27, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawStageTwoBudding(ctx, spec, time) {
  // Base leafy cluster
  drawLeafCollar(ctx, spec.palette.leaf, 1.0);

  if (spec.id === 'sunpetal') {
    drawStem(ctx, 0, 0, 0, -34, '#3e842c', 4.5);
    // Half-opened golden sun bud
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + time * 0.2;
      ctx.fillStyle = i % 2 === 0 ? '#f6bd2a' : '#f29f1d';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 11, -37 + Math.sin(a) * 11, 6, 3.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7a4218';
    ctx.strokeStyle = '#3d1e0a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -37, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (spec.id === 'snapradish') {
    // Plump crimson bulb emerging from soil + snappy green top
    ctx.fillStyle = '#dc4552';
    ctx.strokeStyle = '#5e1420';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -14, 14, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8d2d5';
    ctx.beginPath();
    ctx.ellipse(0, -5, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCrownLeaves(ctx, 0, -28, '#46a33a', 0.85);
  } else if (spec.id === 'brambleberry') {
    // Mid-size thorny dome with young purple buds
    drawBushDome(ctx, 0, -19, 21, 17, '#34743c', '#1e4a24');
    drawBerries(ctx, [[-8, -22], [6, -24], [0, -13]], '#8e59cf', 4.2);
  } else if (spec.id === 'frostmint') {
    // Layered cool teal mint spikes
    drawMintClusters(ctx, 0, -24, 0.82);
  } else if (spec.id === 'lantern_squash') {
    // Developing ribbed amber-green gourd
    drawSquashBody(ctx, 0, -16, 19, 15, '#c88d2c', '#885916');
  } else if (spec.id === 'moonmelon') {
    // Developing twilight vine with glowing indigo melon bud
    drawMelonBody(ctx, 0, -17, 17, 14, '#5a5fc9', '#b8a8ff');
  }
}

function drawStageThreeMature(ctx, spec, time) {
  drawLeafCollar(ctx, spec.palette.leaf, 1.22);

  if (spec.id === 'sunpetal') {
    drawStem(ctx, 0, 0, 0, -38, '#3f8c2d', 5.4);
    // Warm sunlit halo behind petals
    const pulse = 1 + Math.sin(time * 4) * 0.07;
    ctx.fillStyle = 'rgba(255, 224, 92, 0.3)';
    ctx.beginPath();
    ctx.arc(0, -40, 26 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // 10 original pointed marigold-and-cream sun-lantern petals
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.sin(time * 1.4) * 0.08;
      ctx.save();
      ctx.translate(0, -40);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#ffe052' : '#f59824';
      ctx.strokeStyle = '#8b460c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(7, -4.5);
      ctx.quadraticCurveTo(19, -5.5, 25, 0);
      ctx.quadraticCurveTo(19, 5.5, 7, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Inner glowing amber lantern chalice & seed rosette
    ctx.fillStyle = '#c86014';
    ctx.strokeStyle = '#5c2606';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -40, 12.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffcb47';
    ctx.beginPath();
    ctx.arc(0, -40, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5c2';
    ctx.beginPath();
    ctx.arc(-2.5, -42.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.id === 'snapradish') {
    // Bouncy ruby-crimson root body with bright ivory tip & forward-aimed blossom spout!
    ctx.fillStyle = '#e03e4f';
    ctx.strokeStyle = '#5c121f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-1, -18, 17, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular highlight & cream root base
    ctx.fillStyle = '#ff8590';
    ctx.beginPath();
    ctx.ellipse(-7, -24, 5, 8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde7e2';
    ctx.beginPath();
    ctx.ellipse(0, -5, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Forward-pointing botanical pod-launcher bud on the right
    ctx.fillStyle = '#54ab3a';
    ctx.strokeStyle = '#214d18';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(16, -24, 9.5, 7.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b9f77c';
    ctx.beginPath();
    ctx.arc(21, -24, 3.6, 0, Math.PI * 2);
    ctx.fill();

    drawCrownLeaves(ctx, -2, -36, '#48ad3c', 1.12);
    drawFriendlyEyes(ctx, 3, -20, '#fff8f0');
  } else if (spec.id === 'brambleberry') {
    // Lush protective thorny bush dome packed with glossy violet berries
    drawBushDome(ctx, 0, -23, 27, 23, '#2f7238', '#173e1c');
    // Subtle woody thorns around right perimeter
    ctx.fillStyle = '#795232';
    ctx.strokeStyle = '#3b2413';
    ctx.lineWidth = 1.2;
    for (const [tx, ty, ang] of [[25, -26, 0.2], [26, -15, 0.4], [19, -36, -0.4], [-24, -22, 2.9]]) {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-2, -3);
      ctx.lineTo(7, 0);
      ctx.lineTo(-2, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    drawBerries(
      ctx,
      [
        [-12, -28],
        [10, -30],
        [-3, -36],
        [13, -17],
        [-11, -15],
        [1, -20],
      ],
      '#8448cf',
      5.6,
    );
    drawFriendlyEyes(ctx, 2, -22, '#f5eaff');
  } else if (spec.id === 'frostmint') {
    // Radiant icy-teal herb spires with crystalline dew glow
    ctx.fillStyle = 'rgba(130, 245, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(0, -26, 25, 0, Math.PI * 2);
    ctx.fill();
    drawMintClusters(ctx, 0, -27, 1.15);
    drawFriendlyEyes(ctx, 2, -24, '#e6ffff');
  } else if (spec.id === 'lantern_squash') {
    // Rich heirloom golden-amber pumpkin gourd with glowing ribs & curled vine stem
    drawSquashBody(ctx, 0, -20, 26, 21, '#ee831e', '#8c3d0b');
    // Curled emerald stem
    ctx.strokeStyle = '#336b22';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -39);
    ctx.quadraticCurveTo(4, -50, 12, -46);
    ctx.stroke();
    drawFriendlyEyes(ctx, 2, -20, '#fff5d1');
  } else if (spec.id === 'moonmelon') {
    // Luminescent royal-indigo melon with golden crescent shimmer & curling tendrils
    ctx.fillStyle = 'rgba(148, 134, 255, 0.26)';
    ctx.beginPath();
    ctx.arc(0, -22, 27, 0, Math.PI * 2);
    ctx.fill();
    drawMelonBody(ctx, 0, -21, 25, 20, '#4d4fc7', '#f7da64');
    // Little golden star crest on top
    ctx.fillStyle = '#ffe578';
    ctx.beginPath();
    ctx.arc(0, -42, 4.5, 0, Math.PI * 2);
    ctx.fill();
    drawFriendlyEyes(ctx, 2, -21, '#fff8dc');
  }
}

function drawLeafCollar(ctx, leafColor, scale) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = leafColor;
  ctx.strokeStyle = '#1d4519';
  ctx.lineWidth = 1.6;
  const blades = [
    [-16, -4, 13, 6, -0.35],
    [16, -4, 13, 6, 0.35],
    [-9, -9, 11, 5.2, -0.8],
    [9, -9, 11, 5.2, 0.8],
  ];
  for (const [lx, ly, rx, ry, rot] of blades) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawStem(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = '#204b19';
  ctx.lineWidth = width + 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(x1 - 4, (y1 + y2) * 0.5, x2, y2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(x1 - 4, (y1 + y2) * 0.5, x2, y2);
  ctx.stroke();
}

function drawCrownLeaves(ctx, cx, cy, color, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1f501a';
  ctx.lineWidth = 1.6;
  for (const [dx, dy, rot] of [[-9, -6, -0.6], [0, -10, 0], [9, -6, 0.6]]) {
    ctx.beginPath();
    ctx.ellipse(dx, dy, 5.5, 11, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawBushDome(ctx, cx, cy, rx, ry, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft sunlit leafy bumps
  ctx.fillStyle = '#47944f';
  for (const [bx, by, br] of [[-10, -8, 10], [8, -9, 9], [0, -13, 10]]) {
    ctx.beginPath();
    ctx.arc(cx + bx, cy + by, br, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBerries(ctx, coords, color, radius) {
  for (const [bx, by] of coords) {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#2d144d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(bx, by, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dec4ff';
    ctx.beginPath();
    ctx.arc(bx - radius * 0.3, by - radius * 0.3, radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMintClusters(ctx, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const fronds = [
    [-12, 4, -0.7, '#2d938d'],
    [12, 4, 0.7, '#2d938d'],
    [-8, -7, -0.35, '#46c4c6'],
    [8, -7, 0.35, '#46c4c6'],
    [0, -14, 0, '#8ff5f5'],
  ];
  ctx.strokeStyle = '#185458';
  ctx.lineWidth = 1.6;
  for (const [fx, fy, rot, col] of fronds) {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawSquashBody(ctx, cx, cy, rx, ry, fill, stroke) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.8;
  // Side ribs
  ctx.fillStyle = '#d96e14';
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.42, cy, rx * 0.56, ry * 0.94, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + rx * 0.42, cy, rx * 0.56, ry * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Center golden rib
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.58, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Warm glow highlight
  ctx.fillStyle = '#ffd178';
  ctx.beginPath();
  ctx.ellipse(cx - 4, cy - 6, rx * 0.2, ry * 0.36, -0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawMelonBody(ctx, cx, cy, rx, ry, fill, accent) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#25236e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crescent shimmer stripes
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx - 4, cy, ry * 0.72, -1.0, 1.0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 6, cy, ry * 0.65, -0.9, 0.9);
  ctx.stroke();
}

function drawFriendlyEyes(ctx, cx, cy, highlightColor) {
  ctx.fillStyle = '#1f1610';
  ctx.beginPath();
  ctx.arc(cx - 4.2, cy - 1, 2.3, 0, Math.PI * 2);
  ctx.arc(cx + 4.8, cy - 1, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = highlightColor;
  ctx.beginPath();
  ctx.arc(cx - 4.8, cy - 1.8, 0.9, 0, Math.PI * 2);
  ctx.arc(cx + 4.2, cy - 1.8, 0.9, 0, Math.PI * 2);
  ctx.fill();
}

function drawRipeHarvestGlow(ctx, x, y, time, accentColor) {
  const pulse = 0.55 + Math.sin(time * 4.5 + x * 0.1) * 0.35;
  ctx.save();
  // Crisp floating golden star sparkle above mature crop
  const sx = x + 18 + Math.sin(time * 2.5 + y) * 3;
  const sy = y - 26 + Math.cos(time * 3 + x) * 3;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fff59d';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 7.5 : 2.6;
    const a = (i / 8) * Math.PI * 2 + time * 0.8;
    const px = sx + Math.cos(a) * r;
    const py = sy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// Hand-held hammered-brass & sage-enamel Watering Can drawn right over the active bed!
export function drawWateringCanInHand(ctx, targetX, targetY, pourTimer, waterRatio, time) {
  const isPouring = pourTimer > 0;
  const tilt = isPouring ? -0.58 : -0.18 + Math.sin(time * 3) * 0.04;

  ctx.save();
  ctx.translate(targetX + 46, targetY - 40);
  ctx.rotate(tilt);

  // Soft shadow beneath can
  ctx.fillStyle = 'rgba(20, 14, 8, 0.22)';
  ctx.beginPath();
  ctx.ellipse(-8, 44, 24, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Rear curved brass handle
  ctx.strokeStyle = '#8b5e1a';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.arc(20, 2, 17, -Math.PI * 0.65, Math.PI * 0.55);
  ctx.stroke();
  ctx.strokeStyle = '#eab84b';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(20, 2, 17, -Math.PI * 0.65, Math.PI * 0.55);
  ctx.stroke();

  // Top arch carry handle
  ctx.strokeStyle = '#99691e';
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.arc(2, -16, 17, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.strokeStyle = '#f2c75c';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(2, -16, 17, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Long tapered spout pointing toward the garden bed on the left
  ctx.fillStyle = '#4f9c74';
  ctx.strokeStyle = '#1f4533';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-16, 10);
  ctx.lineTo(-48, -10);
  ctx.lineTo(-44, -18);
  ctx.lineTo(-14, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brass sprinkler rose head
  ctx.fillStyle = '#e5b041';
  ctx.strokeStyle = '#6c4410';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-49, -15, 7, 11, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Enamel canister body
  const bodyGrad = ctx.createLinearGradient(-20, -18, 20, 20);
  bodyGrad.addColorStop(0, '#6bc092');
  bodyGrad.addColorStop(0.55, '#46966d');
  bodyGrad.addColorStop(1, '#2b6b4a');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#1d4430';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.roundRect(-20, -17, 40, 35, 7);
  ctx.fill();
  ctx.stroke();

  // Gloss specular highlight & brass trim band
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.roundRect(-14, -12, 9, 24, 4);
  ctx.fill();

  ctx.fillStyle = '#e7b64a';
  ctx.strokeStyle = '#734a13';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-21, -20, 42, 7, 3);
  ctx.fill();
  ctx.stroke();

  // Live water level indicator window on the canister
  ctx.fillStyle = '#1b382a';
  ctx.beginPath();
  ctx.roundRect(7, -9, 7, 21, 3);
  ctx.fill();
  const fillH = Math.max(0, Math.round(19 * waterRatio));
  ctx.fillStyle = '#5bd2ff';
  ctx.beginPath();
  ctx.roundRect(8, 11 - fillH, 5, fillH, 2);
  ctx.fill();

  // Warm canvas-gloved gardener's hand gripping the brass handle
  ctx.fillStyle = '#e8c488';
  ctx.strokeStyle = '#6b491f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(26, -11, 20, 18, 7);
  ctx.fill();
  ctx.stroke();
  // Knit cuff trim
  ctx.fillStyle = '#c85a3a';
  ctx.beginPath();
  ctx.roundRect(41, -10, 9, 16, 3);
  ctx.fill();
  ctx.stroke();
  // Gripping fingers wrapped around brass rear handle
  ctx.fillStyle = '#f2d39b';
  for (let f = 0; f < 3; f++) {
    ctx.beginPath();
    ctx.ellipse(31, -6 + f * 5.2, 5.5, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Shimmering animated water streams pouring from the rose onto the soil bed!
  if (isPouring) {
    ctx.save();
    const spoutX = targetX - 5;
    const spoutY = targetY - 22;
    const streamCount = 6;
    for (let i = 0; i < streamCount; i++) {
      const spread = (i - (streamCount - 1) * 0.5) * 6.5;
      const phase = (time * 10 + i * 0.5) % 1;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(118, 224, 255, 0.92)' : 'rgba(218, 248, 255, 0.9)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(spoutX + spread * 0.25, spoutY + Math.abs(spread) * 0.15);
      ctx.quadraticCurveTo(
        targetX + spread * 0.85,
        targetY - 6,
        targetX + spread * 1.35,
        targetY + 18 + phase * 6,
      );
      ctx.stroke();

      // Sparkling water droplet bead
      ctx.fillStyle = '#d9f8ff';
      ctx.beginPath();
      ctx.arc(
        targetX + spread * (0.4 + phase * 0.95),
        spoutY + 10 + phase * 32,
        2.5,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawPestSprite(ctx, pest, time) {
  const bob = Math.sin(time * 5.2 + pest.wobbleOffset) * 2.5;
  const chew = pest.blocked ? Math.sin(pest.nibblePhase) * 2.5 : 0;

  ctx.save();
  ctx.translate(pest.x + chew, pest.y + 8 + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(24, 15, 8, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 12 - bob * 0.4, pest.radius * 0.95, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (pest.typeId === 'mud_snail') {
    // Soft olive-cream snail foot + spiraled terracotta shell
    ctx.fillStyle = '#c8bd8c';
    ctx.strokeStyle = '#55492b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-2, 6, 22, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eye stalks facing left
    ctx.strokeStyle = '#55492b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-18, 1);
    ctx.lineTo(-24, -10);
    ctx.moveTo(-13, 0);
    ctx.lineTo(-16, -11);
    ctx.stroke();
    ctx.fillStyle = '#1e1610';
    ctx.beginPath();
    ctx.arc(-24, -11, 2.5, 0, Math.PI * 2);
    ctx.arc(-16, -12, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Swirled shell
    ctx.fillStyle = '#b46a3f';
    ctx.strokeStyle = '#572c14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(5, -5, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#6c381c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(5, -5, 9, 0.3, Math.PI * 1.85);
    ctx.stroke();
  } else if (pest.typeId === 'bramble_beetle') {
    // Glossy mahogany-plum armored garden beetle with pincers
    ctx.strokeStyle = '#2b1620';
    ctx.lineWidth = 2.4;
    // Little scurrying legs
    for (let l = -1; l <= 1; l++) {
      const swing = Math.sin(time * 12 + l) * 3;
      ctx.beginPath();
      ctx.moveTo(l * 9, 8);
      ctx.lineTo(l * 10 + swing, 15);
      ctx.stroke();
    }
    ctx.fillStyle = '#61334d';
    ctx.strokeStyle = '#29121f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(4, -2, 20, 14, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iridescent highlight on carapace
    ctx.fillStyle = '#a8678c';
    ctx.beginPath();
    ctx.ellipse(5, -8, 11, 4.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Head + comical horn
    ctx.fillStyle = '#3d1f30';
    ctx.beginPath();
    ctx.arc(-15, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e5b864';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-22, -2);
    ctx.quadraticCurveTo(-29, -9, -24, -14);
    ctx.stroke();

    ctx.fillStyle = '#ffdf7d';
    ctx.beginPath();
    ctx.arc(-18, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (pest.typeId === 'burrow_mole') {
    // Cozy chubby mole with golden brass gardening goggles!
    ctx.fillStyle = '#6e5445';
    ctx.strokeStyle = '#33231a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(2, -1, 21, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pink snout
    ctx.fillStyle = '#f0a69c';
    ctx.beginPath();
    ctx.ellipse(-18, 1, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass goggles
    ctx.fillStyle = '#e8b93d';
    ctx.strokeStyle = '#5e420b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-10, -7, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8ef0ff';
    ctx.beginPath();
    ctx.arc(-10, -7, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Digging paws
    ctx.fillStyle = '#e6b8a8';
    ctx.beginPath();
    ctx.ellipse(-10, 10, 7, 4.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Thorn Wasp buzzing slightly above the lane
    const buzz = Math.sin(time * 28) * 3;
    ctx.translate(0, -10 + buzz * 0.4);
    ctx.fillStyle = 'rgba(220, 248, 255, 0.8)';
    ctx.strokeStyle = '#6799ad';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(2, -13, 12, 6, -0.35 + buzz * 0.05, 0, Math.PI * 2);
    ctx.ellipse(10, -11, 10, 5, 0.25 - buzz * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f2be2c';
    ctx.strokeStyle = '#3c290c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(2, 0, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stripes
    ctx.strokeStyle = '#332312';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 9);
    ctx.moveTo(8, -8);
    ctx.lineTo(8, 8);
    ctx.stroke();

    ctx.fillStyle = '#23170b';
    ctx.beginPath();
    ctx.arc(-12, -2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Frost chill overlay
  if (pest.chillTimer > 0) {
    ctx.fillStyle = 'rgba(115, 232, 255, 0.36)';
    ctx.beginPath();
    ctx.arc(0, -2, pest.radius + 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hit flash
  if (pest.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(0, -2, pest.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Compact HP bar above damaged pest
  if (pest.hp < pest.maxHp) {
    const bw = 34;
    const ratio = Math.max(0, pest.hp / pest.maxHp);
    ctx.fillStyle = 'rgba(26, 16, 10, 0.72)';
    ctx.fillRect(-bw / 2, -pest.radius - 12, bw, 5);
    ctx.fillStyle = pest.chillTimer > 0 ? '#68e6ff' : '#f26b4e';
    ctx.fillRect(-bw / 2 + 1, -pest.radius - 11, (bw - 2) * ratio, 3);
  }

  ctx.restore();
}

export function drawProjectileSprite(ctx, proj, time) {
  ctx.save();
  ctx.translate(proj.x, proj.y);

  // Crisp glowing motion trail behind every lane projectile
  const trailColor =
    proj.kind === 'frost'
      ? 'rgba(130, 245, 255, 0.45)'
      : proj.kind === 'sap'
        ? 'rgba(255, 184, 68, 0.48)'
        : proj.kind === 'star'
          ? 'rgba(218, 198, 255, 0.55)'
          : 'rgba(155, 242, 92, 0.45)';
  const trailGrad = ctx.createLinearGradient(-34, 0, 0, 0);
  trailGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  trailGrad.addColorStop(1, trailColor);
  ctx.fillStyle = trailGrad;
  ctx.beginPath();
  ctx.moveTo(-34, -2);
  ctx.lineTo(0, -7);
  ctx.lineTo(0, 7);
  ctx.lineTo(-34, 2);
  ctx.closePath();
  ctx.fill();

  if (proj.kind === 'seed') {
    ctx.fillStyle = '#92eb59';
    ctx.strokeStyle = '#245c17';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8ffd0';
    ctx.beginPath();
    ctx.arc(-2, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (proj.kind === 'frost') {
    ctx.fillStyle = '#8ef5ff';
    ctx.strokeStyle = '#1b6d7c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-2.5, -2.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (proj.kind === 'sap') {
    const arcY = Math.sin(time * 9) * 3;
    ctx.translate(0, arcY);
    ctx.fillStyle = '#f8a52c';
    ctx.strokeStyle = '#8a3d0a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe6a3';
    ctx.beginPath();
    ctx.arc(-3, -3, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Starlight bolt from Moonmelon
    ctx.rotate(time * 8);
    ctx.fillStyle = '#f8e67e';
    ctx.strokeStyle = '#4e48b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 10 : 4.2;
      const a = (i / 8) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawDewOrb(ctx, orb, time) {
  const pulse = 1 + Math.sin(time * 5 + orb.x) * 0.08;
  ctx.save();
  ctx.translate(orb.x, orb.y + Math.sin(time * 3.2) * 3);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = 'rgba(255, 234, 118, 0.35)';
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffdf4d';
  ctx.strokeStyle = '#9c5f0b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff9d6';
  ctx.beginPath();
  ctx.arc(-3.5, -3.5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Renders a mini botanical icon onto a small offscreen canvas data URL for HUD seed cards & crate items
const iconCache = new Map();

export function getCropIconDataUrl(cropId) {
  if (iconCache.has(cropId)) return iconCache.get(cropId);
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 56;
  canvas.height = 56;
  const ctx = canvas.getContext('2d');
  const spec = CROP_BY_ID[cropId];
  if (ctx && spec) {
    ctx.save();
    ctx.scale(0.84, 0.84);
    drawPlantSprite(ctx, { cropId, growthDays: spec.growthDays, recoilTimer: 0, hitFlash: 0 }, 33, 41, 0.5, 0);
    ctx.restore();
  }
  const url = canvas.toDataURL('image/png');
  iconCache.set(cropId, url);
  return url;
}
