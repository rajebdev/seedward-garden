// Canvas 2D garden scene renderer: striped lawn lanes, raised soil beds, porch rain barrel, weather & dusk lighting.

import {
  BOARD_LAYOUT,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GRID_COLS,
  GRID_ROWS,
  SOIL_RULES,
  WATER_CAN_CAPACITY,
} from './config.js';
import { CROP_BY_ID, computeCropStage } from './crops.js';
import { getCellCenter } from './garden-state.js';
import {
  drawDewOrb,
  drawPestSprite,
  drawPlantSprite,
  drawProjectileSprite,
  drawWateringCanInHand,
} from './plant-sprites.js';

export function renderGardenCanvas(ctx, state) {
  const season = state.getSeason();
  const dayInfo = state.getDayInfo();

  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 1. Lush striped horizontal garden lawn lanes (PvZ-inspired visual readability)
  drawMeadowBackdrop(ctx, season, state.time);

  // 2. Left stone cottage porch, Rain Barrel, potted herbs & garden lantern
  drawCottagePorch(ctx, state);

  // 3. Right meadow picket border & wildflowers
  drawMeadowBorder(ctx, season, state.time);

  // 4. Timber-framed 5x8 raised soil beds with moisture & compost richness
  drawAllGardenBeds(ctx, state);

  // 5. Crops, pests, projectiles, and Sun-Dew orbs sorted row-by-row for crisp overlap
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const plot = state.plots[r][c];
      if (plot.plant) {
        const center = getCellCenter(r, c);
        drawPlantSprite(ctx, plot.plant, center.x, center.y, state.time, plot.plantBounceTimer);
      }
    }

    for (const pest of state.pests) {
      if (pest.row === r) {
        drawPestSprite(ctx, pest, state.time);
      }
    }

    for (const proj of state.projectiles) {
      if (proj.row === r) {
        drawProjectileSprite(ctx, proj, state.time);
      }
    }
  }

  for (const orb of state.dewOrbs) {
    drawDewOrb(ctx, orb, state.time);
  }

  // 6. Weather & time-of-day atmosphere (rain streaks or warm golden dusk tint)
  drawWeatherAtmosphere(ctx, season, dayInfo, state.phase, state.time);

  // 7. Watering Can in Hand (always rendered clearly when Water tool is active, or pouring!)
  if (state.selectedTool === 'water' || state.wateringPourTimer > 0) {
    const target = state.hoverCell
      ? getCellCenter(state.hoverCell.row, state.hoverCell.col)
      : state.pointer;
    drawWateringCanInHand(
      ctx,
      target.x,
      target.y,
      state.wateringPourTimer,
      state.waterCan / WATER_CAN_CAPACITY,
      state.time,
    );
  } else if (state.hoverCell && state.selectedTool === 'seed') {
    drawSeedGhostPreview(ctx, state);
  }

  // 8. Particles & floating popups drawn crisp on top
  drawParticlesAndPopups(ctx, state);

  // 9. Dusk wave progress pill on the top-center of the garden during Golden Dusk Watch
  if (state.phase === 'dusk') {
    drawDuskWaveBanner(ctx, state);
  }
}

function drawMeadowBackdrop(ctx, season, time) {
  // Base meadow fill
  ctx.fillStyle = season.grassDark;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Top & bottom warm hedgerow borders
  ctx.fillStyle = '#3f6e27';
  ctx.fillRect(0, 0, CANVAS_WIDTH, BOARD_LAYOUT.bedOriginY - 12);
  ctx.fillRect(0, BOARD_LAYOUT.bedOriginY + GRID_ROWS * BOARD_LAYOUT.cellHeight + 10, CANVAS_WIDTH, 60);

  // Alternating horizontal lane grass strips
  for (let r = 0; r < GRID_ROWS; r++) {
    const y = BOARD_LAYOUT.bedOriginY + r * BOARD_LAYOUT.cellHeight;
    ctx.fillStyle = r % 2 === 0 ? season.grassLight : season.grassDark;
    ctx.fillRect(BOARD_LAYOUT.porchWidth - 10, y - 4, CANVAS_WIDTH - BOARD_LAYOUT.porchWidth + 10, BOARD_LAYOUT.cellHeight + 4);

    // Subtle sunlit grass blades along lane dividers
    ctx.fillStyle = 'rgba(255, 255, 230, 0.14)';
    for (let g = 0; g < 16; g++) {
      const gx = BOARD_LAYOUT.bedOriginX + g * 52 + ((r * 19) % 27);
      const gy = y + 3;
      ctx.fillRect(gx, gy, 3, 6);
    }
  }

  // Subtle decorative hedgerow blossoms along top border
  const flowerColors = season.id === 'autumn' ? ['#f2a33a', '#e06338'] : ['#fff6c2', '#f7b2c4', '#ffd85c'];
  for (let i = 0; i < 18; i++) {
    const fx = 128 + i * 48 + Math.sin(i * 2.1) * 10;
    const fy = 17 + (i % 2) * 11;
    const sway = Math.sin(time * 2 + i) * 1.5;
    ctx.fillStyle = '#2d541b';
    ctx.beginPath();
    ctx.arc(fx, fy + 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e8a30';
    ctx.beginPath();
    ctx.arc(fx - 2, fy - 2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.beginPath();
    ctx.arc(fx + sway, fy - 3, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCottagePorch(ctx, state) {
  const pw = BOARD_LAYOUT.porchWidth;

  // Warm flagstone porch planks
  const porchGrad = ctx.createLinearGradient(0, 0, pw, 0);
  porchGrad.addColorStop(0, '#8d745a');
  porchGrad.addColorStop(0.75, '#a89074');
  porchGrad.addColorStop(1, '#7a634b');
  ctx.fillStyle = porchGrad;
  ctx.fillRect(0, 0, pw, CANVAS_HEIGHT);

  // Stone paver mortar lines
  ctx.strokeStyle = 'rgba(65, 48, 34, 0.42)';
  ctx.lineWidth = 2;
  for (let y = 26; y < CANVAS_HEIGHT; y += 54) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(pw - 6, y);
    ctx.stroke();
    const splitX = 42 + ((y / 54) % 2) * 28;
    ctx.beginPath();
    ctx.moveTo(splitX, y);
    ctx.lineTo(splitX, y + 54);
    ctx.stroke();
  }

  // Timber porch edge curb
  ctx.fillStyle = '#5e3c24';
  ctx.fillRect(pw - 10, 0, 10, CANVAS_HEIGHT);
  ctx.fillStyle = '#7e5334';
  ctx.fillRect(pw - 8, 0, 3, CANVAS_HEIGHT);

  // Cozy cottage lantern at top of porch (glows warmly at dusk!)
  const lanternX = 56;
  const lanternY = 82;
  if (state.phase === 'dusk') {
    const glow = ctx.createRadialGradient(lanternX, lanternY, 6, lanternX, lanternY, 64);
    glow.addColorStop(0, 'rgba(255, 212, 102, 0.65)');
    glow.addColorStop(1, 'rgba(255, 160, 48, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lanternX, lanternY, 64, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#473020';
  ctx.strokeStyle = '#26170d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(lanternX - 16, lanternY - 20, 32, 36, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = state.phase === 'dusk' ? '#ffe078' : '#f7d89c';
  ctx.beginPath();
  ctx.roundRect(lanternX - 10, lanternY - 12, 20, 22, 3);
  ctx.fill();

  // Interactive Rain Barrel for refilling the watering can
  const b = BOARD_LAYOUT.barrelRect;
  const barrelPulse = state.waterCan <= 2 ? 1 + Math.sin(state.time * 6) * 0.04 : 1;
  ctx.save();
  ctx.translate(b.x + b.w * 0.5, b.y + b.h * 0.5);
  ctx.scale(barrelPulse, barrelPulse);

  // Barrel shadow
  ctx.fillStyle = 'rgba(22, 14, 7, 0.32)';
  ctx.beginPath();
  ctx.ellipse(2, 46, 36, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cedar staves
  const barrelGrad = ctx.createLinearGradient(-34, 0, 34, 0);
  barrelGrad.addColorStop(0, '#5d381e');
  barrelGrad.addColorStop(0.45, '#8c5a34');
  barrelGrad.addColorStop(1, '#54321a');
  ctx.fillStyle = barrelGrad;
  ctx.strokeStyle = '#2e1a0d';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-34, -36, 68, 78, 16);
  ctx.fill();
  ctx.stroke();

  // Iron hoops
  ctx.fillStyle = '#4b4e57';
  ctx.fillRect(-35, -14, 70, 7);
  ctx.fillRect(-35, 18, 70, 7);

  // Shimmering rainwater pool at top of barrel
  ctx.fillStyle = '#3ea8e8';
  ctx.strokeStyle = '#3a2210';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -34, 31, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(218, 248, 255, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-4, -35, 16 + Math.sin(state.time * 3) * 2, 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Label plate beneath barrel
  ctx.fillStyle = state.waterCan <= 2 ? '#e67e22' : 'rgba(42, 26, 14, 0.86)';
  ctx.beginPath();
  ctx.roundRect(-38, 46, 76, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#fff5dc';
  ctx.font = 'bold 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.waterCan <= 2 ? 'REFILL [R]!' : 'RAIN BARREL', 0, 60);
  ctx.restore();

  // Rustic wooden seed crate & potted herb at bottom of porch
  ctx.fillStyle = '#865732';
  ctx.strokeStyle = '#3b2412';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(18, 434, 76, 54, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#a56e41';
  ctx.fillRect(22, 444, 68, 12);
  ctx.fillRect(22, 464, 68, 12);

  // Terracotta pot on porch
  ctx.fillStyle = '#c46338';
  ctx.strokeStyle = '#5c2912';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(36, 558);
  ctx.lineTo(74, 558);
  ctx.lineTo(68, 594);
  ctx.lineTo(42, 594);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4ea138';
  ctx.beginPath();
  ctx.arc(46, 548, 11, 0, Math.PI * 2);
  ctx.arc(62, 546, 12, 0, Math.PI * 2);
  ctx.arc(54, 538, 10, 0, Math.PI * 2);
  ctx.fill();
}

function drawMeadowBorder(ctx, season, time) {
  const x0 = BOARD_LAYOUT.bedOriginX + GRID_COLS * BOARD_LAYOUT.cellWidth + 10;
  ctx.fillStyle = season.meadowEdge;
  ctx.fillRect(x0, BOARD_LAYOUT.bedOriginY - 12, CANVAS_WIDTH - x0, GRID_ROWS * BOARD_LAYOUT.cellHeight + 24);

  // White garden picket fence posts along far right edge
  const fenceX = CANVAS_WIDTH - 24;
  ctx.fillStyle = '#e9dec6';
  ctx.strokeStyle = '#8b7a5e';
  ctx.lineWidth = 1.4;
  ctx.fillRect(fenceX - 2, BOARD_LAYOUT.bedOriginY - 6, 8, GRID_ROWS * BOARD_LAYOUT.cellHeight + 12);

  for (let y = BOARD_LAYOUT.bedOriginY + 8; y < BOARD_LAYOUT.bedOriginY + GRID_ROWS * BOARD_LAYOUT.cellHeight; y += 34) {
    ctx.beginPath();
    ctx.roundRect(fenceX - 8, y, 18, 18, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Swaying meadow tufts & wildflowers
  const wildColors = season.id === 'autumn' ? ['#f5b841', '#e87846', '#fff2c2'] : ['#fff8d6', '#f7a8c4', '#c9a4ff', '#ffe052'];
  for (let i = 0; i < 12; i++) {
    const mx = x0 + 18 + (i % 3) * 24;
    const my = BOARD_LAYOUT.bedOriginY + 26 + i * 44;
    const sw = Math.sin(time * 2.5 + i) * 3;
    ctx.strokeStyle = '#3d6f22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx - 4 + sw, my - 11);
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + 4 + sw, my - 9);
    ctx.stroke();

    if (i % 2 === 0) {
      ctx.fillStyle = wildColors[i % wildColors.length];
      ctx.beginPath();
      ctx.arc(mx - 4 + sw, my - 12, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e89d22';
      ctx.beginPath();
      ctx.arc(mx - 4 + sw, my - 12, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawAllGardenBeds(ctx, state) {
  for (let r = 0; r < GRID_ROWS; r++) {
    // Timber raised-bed frame wrapping each horizontal lane
    const laneX = BOARD_LAYOUT.bedOriginX - 5;
    const laneY = BOARD_LAYOUT.bedOriginY + r * BOARD_LAYOUT.cellHeight + 6;
    const laneW = GRID_COLS * BOARD_LAYOUT.cellWidth + 10;
    const laneH = BOARD_LAYOUT.cellHeight - 12;

    ctx.fillStyle = 'rgba(32, 20, 10, 0.25)';
    ctx.beginPath();
    ctx.roundRect(laneX + 3, laneY + 5, laneW, laneH, 10);
    ctx.fill();

    ctx.fillStyle = '#7c5130';
    ctx.strokeStyle = '#442a16';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(laneX, laneY, laneW, laneH, 9);
    ctx.fill();
    ctx.stroke();

    // Sunlit timber top bevel highlight & brass corner bolts
    ctx.fillStyle = 'rgba(255, 224, 170, 0.22)';
    ctx.fillRect(laneX + 8, laneY + 1.5, laneW - 16, 2.5);
    ctx.fillStyle = '#d4a348';
    for (const [bx, by] of [
      [laneX + 6, laneY + 6],
      [laneX + laneW - 6, laneY + 6],
      [laneX + 6, laneY + laneH - 6],
      [laneX + laneW - 6, laneY + laneH - 6],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let c = 0; c < GRID_COLS; c++) {
      const plot = state.plots[r][c];
      const cellX = BOARD_LAYOUT.bedOriginX + c * BOARD_LAYOUT.cellWidth + 4;
      const cellY = laneY + 5;
      const cellW = BOARD_LAYOUT.cellWidth - 8;
      const cellH = laneH - 10;

      const wetRatio = Math.min(1, plot.moisture / SOIL_RULES.maxMoisture);
      const isWet = plot.moisture >= SOIL_RULES.moistureThresholdToGrow;
      const isRich = plot.fertility >= 60;

      // Interpolate rich soil color from dry amber-brown to glossy wet chocolate loam
      const soilR = Math.round(145 - wetRatio * 75 - (isRich ? 10 : 0));
      const soilG = Math.round(100 - wetRatio * 56 - (isRich ? 8 : 0));
      const soilB = Math.round(62 - wetRatio * 36 - (isRich ? 6 : 0));

      ctx.fillStyle = `rgb(${soilR}, ${soilG}, ${soilB})`;
      ctx.strokeStyle = isWet ? '#2b1a0e' : '#6c492a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cellX, cellY, cellW, cellH, 6);
      ctx.fill();
      ctx.stroke();

      // Subtle tilled soil furrow rows
      ctx.strokeStyle = isWet ? 'rgba(20, 11, 5, 0.34)' : 'rgba(92, 59, 32, 0.34)';
      ctx.lineWidth = 1.4;
      for (let f = 1; f <= 3; f++) {
        const fy = cellY + (cellH * f) / 4;
        ctx.beginPath();
        ctx.moveTo(cellX + 8, fy);
        ctx.lineTo(cellX + cellW - 8, fy);
        ctx.stroke();
      }

      // Golden compost/humus flecks on rich mulched beds
      if (isRich) {
        ctx.fillStyle = 'rgba(232, 186, 86, 0.52)';
        for (let k = 0; k < 5; k++) {
          const fx = cellX + 12 + ((k * 17 + r * 7 + c * 11) % (cellW - 22));
          const fy = cellY + 11 + ((k * 23 + c * 9) % (cellH - 22));
          ctx.beginPath();
          ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Glistening water ripple ring right after watering
      if (plot.waterSplashTimer > 0) {
        const p = 1 - plot.waterSplashTimer / 0.55;
        ctx.strokeStyle = `rgba(130, 228, 255, ${(1 - p) * 0.85})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(cellX + cellW / 2, cellY + cellH / 2 + 6, 12 + p * 22, 6 + p * 11, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Compact soil moisture bar at bottom of every bed so hydration is visible at a glance
      const barW = cellW - 14;
      ctx.fillStyle = 'rgba(22, 14, 8, 0.5)';
      ctx.beginPath();
      ctx.roundRect(cellX + 7, cellY + cellH - 8, barW, 4.5, 2);
      ctx.fill();

      ctx.fillStyle = isWet ? '#53c8ff' : '#d6994b';
      ctx.beginPath();
      ctx.roundRect(cellX + 7, cellY + cellH - 8, Math.max(3, barW * wetRatio), 4.5, 2);
      ctx.fill();

      // Tiny thirsty droplet badge if a planted bed is dry
      if (plot.plant && !isWet) {
        const spec = CROP_BY_ID[plot.plant.cropId];
        const stage = computeCropStage(spec, plot.plant.growthDays);
        if (stage < 3) {
          ctx.fillStyle = 'rgba(34, 24, 16, 0.78)';
          ctx.beginPath();
          ctx.arc(cellX + cellW - 11, cellY + 11, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#6ad4ff';
          ctx.beginPath();
          ctx.moveTo(cellX + cellW - 11, cellY + 5);
          ctx.quadraticCurveTo(cellX + cellW - 6, cellY + 12, cellX + cellW - 11, cellY + 16);
          ctx.quadraticCurveTo(cellX + cellW - 16, cellY + 12, cellX + cellW - 11, cellY + 5);
          ctx.fill();
        }
      }

      // Active hover highlight ring
      if (state.hoverCell && state.hoverCell.row === r && state.hoverCell.col === c) {
        ctx.strokeStyle = state.selectedTool === 'water' ? '#7ce0ff' : '#ffe67c';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(cellX - 1, cellY - 1, cellW + 2, cellH + 2, 7);
        ctx.stroke();
      }
    }
  }
}

function drawSeedGhostPreview(ctx, state) {
  const { row, col } = state.hoverCell;
  const plot = state.getPlot(row, col);
  if (!plot || plot.plant) return;
  const center = getCellCenter(row, col);
  const spec = CROP_BY_ID[state.selectedSeedId];
  if (!spec) return;

  ctx.save();
  ctx.globalAlpha = 0.55;
  drawPlantSprite(
    ctx,
    { cropId: spec.id, growthDays: spec.growthDays, recoilTimer: 0, hitFlash: 0 },
    center.x,
    center.y,
    state.time,
    0,
  );
  ctx.restore();
}

function drawWeatherAtmosphere(ctx, season, dayInfo, phase, time) {
  if (phase === 'dusk') {
    const grad = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    grad.addColorStop(0, 'rgba(245, 140, 56, 0.22)');
    grad.addColorStop(0.55, 'rgba(182, 82, 54, 0.16)');
    grad.addColorStop(1, 'rgba(64, 42, 92, 0.26)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  } else {
    ctx.fillStyle = season.skyTint;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  if (dayInfo.weather === 'rain' && phase !== 'dusk') {
    ctx.save();
    ctx.strokeStyle = 'rgba(195, 238, 255, 0.45)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 48; i++) {
      const rx = ((i * 79 + time * 120) % (CANVAS_WIDTH + 60)) - 30;
      const ry = ((i * 113 + time * 420) % (CANVAS_HEIGHT + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 18);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawParticlesAndPopups(ctx, state) {
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  for (const t of state.floatingTexts) {
    ctx.globalAlpha = Math.min(1, t.life / (t.maxLife * 0.55));
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(32, 18, 8, 0.85)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}

function drawDuskWaveBanner(ctx, state) {
  const remaining = state.waveQueue.length + state.pests.length;
  const total = Math.max(1, state.duskTotalPests);
  const progress = Math.min(1, state.duskDefeated / total);

  ctx.save();
  ctx.fillStyle = 'rgba(42, 23, 14, 0.9)';
  ctx.strokeStyle = '#f2b84b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(CANVAS_WIDTH * 0.5 - 196, 8, 392, 34, 17);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffdf8c';
  ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`GOLDEN DUSK WATCH · ${remaining} pests left`, CANVAS_WIDTH * 0.5 - 178, 29);

  // Mini progress bar with clean breathing room
  const barX = CANVAS_WIDTH * 0.5 + 92;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.roundRect(barX, 19, 86, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#8be655';
  ctx.beginPath();
  ctx.roundRect(barX, 19, Math.max(8, 86 * progress), 12, 6);
  ctx.fill();
  ctx.restore();
}
