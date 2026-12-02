// Dusk Watch lane-defense simulation: plant volleys, frost chill, bramble thorns, and pest waves.

import { BOARD_LAYOUT, CANVAS_WIDTH, GRID_COLS, GRID_ROWS } from './config.js';
import { CROP_BY_ID, computeCropStage } from './crops.js';
import { getCellCenter } from './garden-state.js';
import { createPestEntity } from './pests.js';

export function updateDuskCombat(state, dt) {
  if (state.phase !== 'dusk') return;
  state.duskElapsed += dt;

  // 1. Spawn scheduled pests from the meadow edge
  for (let i = state.waveQueue.length - 1; i >= 0; i--) {
    const entry = state.waveQueue[i];
    if (state.duskElapsed >= entry.spawnDelay) {
      const laneCenter = getCellCenter(entry.row, GRID_COLS - 1);
      const spawnX = CANVAS_WIDTH - 24;
      state.pests.push(createPestEntity(entry.typeId, entry.row, spawnX, laneCenter.y, state.idCounter++));
      state.waveQueue.splice(i, 1);
    }
  }

  // 2. Plant actions across all 5 lanes
  for (let r = 0; r < GRID_ROWS; r++) {
    const lanePests = state.pests.filter((p) => p.row === r);
    const hasThreat = lanePests.length > 0;

    for (let c = 0; c < GRID_COLS; c++) {
      const plot = state.plots[r][c];
      if (!plot.plant) continue;
      const spec = CROP_BY_ID[plot.plant.cropId];
      const stage = computeCropStage(spec, plot.plant.growthDays);
      if (stage < 1) continue; // Sprouts don't attack yet

      plot.plant.fireCooldown -= dt;
      const center = getCellCenter(r, c);

      if (spec.role === 'dew' && plot.plant.fireCooldown <= 0) {
        plot.plant.fireCooldown = spec.fireInterval;
        plot.plant.recoilTimer = 0.25;
        state.dewOrbs.push({
          id: `orb-${state.idCounter++}`,
          x: center.x + (Math.random() - 0.5) * 24,
          y: center.y - 16,
          value: stage >= 3 ? 15 : 10,
          life: 10,
        });
        continue;
      }

      if (hasThreat && spec.projectileKind && plot.plant.fireCooldown <= 0) {
        const ahead = lanePests.some((p) => p.x >= center.x - 10);
        if (ahead) {
          const stagePower = stage >= 3 ? 1.15 : stage === 2 ? 0.9 : 0.65;
          plot.plant.fireCooldown = spec.fireInterval;
          plot.plant.recoilTimer = 0.22;
          state.audio?.playShot();

          const baseShot = {
            kind: spec.projectileKind,
            row: r,
            x: center.x + 24,
            y: center.y - 8,
            vx: spec.projectileKind === 'sap' ? 255 : spec.projectileKind === 'frost' ? 275 : 315,
            damage: Math.round(spec.damage * stagePower),
            splashRadius: spec.splashRadius ?? 0,
            slowFactor: spec.slowFactor ?? 1,
          };
          state.projectiles.push(baseShot);

          // Moonmelon fires a twin starlight bolt when mature
          if (spec.role === 'starburst' && stage >= 3) {
            state.projectiles.push({ ...baseShot, x: center.x + 6, y: center.y - 16 });
          }
        }
      }
    }
  }

  // 3. Move projectiles and resolve collisions
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const proj = state.projectiles[i];
    proj.x += proj.vx * dt;
    if (proj.x > CANVAS_WIDTH + 30) {
      state.projectiles.splice(i, 1);
      continue;
    }

    let hitPest = null;
    for (const pest of state.pests) {
      if (pest.row === proj.row && Math.abs(pest.x - proj.x) <= pest.radius + 10) {
        hitPest = pest;
        break;
      }
    }

    if (hitPest) {
      applyProjectileImpact(state, proj, hitPest);
      state.projectiles.splice(i, 1);
    }
  }

  // 4. Advance pests, handle Brambleberry blocking & plant nibbling
  for (let i = state.pests.length - 1; i >= 0; i--) {
    const pest = state.pests[i];
    if (pest.hitFlash > 0) pest.hitFlash = Math.max(0, pest.hitFlash - dt);
    if (pest.chillTimer > 0) pest.chillTimer = Math.max(0, pest.chillTimer - dt);

    // Check if pest meets a plant in its row
    let blockingPlot = null;
    for (let c = GRID_COLS - 1; c >= 0; c--) {
      const plot = state.plots[pest.row][c];
      if (!plot.plant) continue;
      const cellCenter = getCellCenter(pest.row, c);
      if (pest.x <= cellCenter.x + 34 && pest.x >= cellCenter.x - 24) {
        blockingPlot = plot;
        break;
      }
    }

    if (blockingPlot && blockingPlot.plant) {
      pest.blocked = true;
      pest.nibblePhase += dt * 7;
      const spec = CROP_BY_ID[blockingPlot.plant.cropId];
      blockingPlot.plant.vigor -= pest.nibbleDps * dt;
      blockingPlot.plant.hitFlash = 0.12;

      if (spec.thornsDamage) {
        pest.hp -= spec.thornsDamage * dt;
      }

      if (blockingPlot.plant.vigor <= 0) {
        const cellCenter = getCellCenter(blockingPlot.row, blockingPlot.col);
        state.spawnSplashParticles(cellCenter.x, cellCenter.y, '#7b9c46', 12);
        state.spawnFloatingText(cellCenter.x, cellCenter.y - 18, `${spec.shortName} nibbled!`, '#ffb09c');
        // Trim back growth instead of punishingly wiping mature perennials
        if (blockingPlot.plant.growthDays >= 2) {
          blockingPlot.plant.growthDays = Math.max(0, blockingPlot.plant.growthDays - 1);
          blockingPlot.plant.vigor = Math.round(blockingPlot.plant.maxVigor * 0.6);
        } else {
          blockingPlot.plant = null;
        }
      }
    } else {
      pest.blocked = false;
      const moveMult = pest.chillTimer > 0 ? 0.48 : 1;
      pest.x -= pest.speed * moveMult * dt;
    }

    if (pest.hp <= 0) {
      defeatPest(state, pest, i);
      continue;
    }

    // Reached the cottage porch
    if (pest.x <= BOARD_LAYOUT.porchWidth + 6) {
      state.duskBreaches += 1;
      state.spawnFloatingText(pest.x + 18, pest.y - 14, 'Shooed off porch!', '#ffc49b');
      state.pests.splice(i, 1);
    }
  }

  // 5. Decay uncollected Sun-Dew orbs (auto-collect before disappearing so dusk feels generous)
  for (let i = state.dewOrbs.length - 1; i >= 0; i--) {
    const orb = state.dewOrbs[i];
    orb.life -= dt;
    if (orb.life <= 0) {
      collectDewOrb(state, orb, i);
    }
  }

  // 6. Complete dusk watch once wave is cleared
  if (state.waveQueue.length === 0 && state.pests.length === 0) {
    // Collect any remaining dew orbs cleanly
    for (let i = state.dewOrbs.length - 1; i >= 0; i--) {
      collectDewOrb(state, state.dewOrbs[i], i);
    }
    state.finishDuskAndAdvanceToDawn();
  }
}

function applyProjectileImpact(state, proj, primaryPest) {
  state.audio?.playPestHit();
  const hitColor =
    proj.kind === 'frost'
      ? '#8df7ff'
      : proj.kind === 'sap'
        ? '#ffbe55'
        : proj.kind === 'star'
          ? '#d6c6ff'
          : '#98eb6f';

  state.spawnSplashParticles(primaryPest.x, primaryPest.y - 4, hitColor, 8);

  if (proj.splashRadius > 0) {
    for (const pest of state.pests) {
      const dist = Math.hypot(pest.x - primaryPest.x, pest.y - primaryPest.y);
      if (dist <= proj.splashRadius) {
        pest.hp -= proj.damage;
        pest.hitFlash = 0.16;
      }
    }
  } else {
    primaryPest.hp -= proj.damage;
    primaryPest.hitFlash = 0.16;
    if (proj.kind === 'frost') {
      primaryPest.chillTimer = 3.6;
    }
  }
}

function defeatPest(state, pest, index) {
  state.duskDefeated += 1;
  state.gold += pest.rewardGold;
  state.totalGoldEarned += pest.rewardGold;
  state.spawnSplashParticles(pest.x, pest.y, '#ffe484', 14);
  state.spawnFloatingText(pest.x, pest.y - 16, `+${pest.rewardGold}g`, '#ffe875');
  state.pests.splice(index, 1);
}

export function trySplashPestWithWaterCan(state, canvasX, canvasY) {
  if (state.phase !== 'dusk') return false;

  // First check if clicking a Sun-Dew orb
  for (let i = state.dewOrbs.length - 1; i >= 0; i--) {
    const orb = state.dewOrbs[i];
    if (Math.hypot(orb.x - canvasX, orb.y - canvasY) <= 28) {
      collectDewOrb(state, orb, i);
      return true;
    }
  }

  // Splash a nearby pest with the watering can for knockback + chip damage
  for (let i = state.pests.length - 1; i >= 0; i--) {
    const pest = state.pests[i];
    if (Math.hypot(pest.x - canvasX, pest.y - canvasY) <= pest.radius + 22) {
      if (state.waterCan <= 0) {
        state.statusMessage = 'Watering can empty! Refill at the Rain Barrel [R] to splash pests.';
        return true;
      }
      state.waterCan = Math.max(0, state.waterCan - 1);
      state.wateringPourTimer = 0.45;
      pest.hp -= 24;
      pest.x = Math.min(CANVAS_WIDTH - 36, pest.x + 34);
      pest.chillTimer = Math.max(pest.chillTimer, 1.8);
      pest.hitFlash = 0.2;
      state.audio?.playWater();
      state.spawnSplashParticles(pest.x, pest.y, '#59ccff', 14);
      state.spawnFloatingText(pest.x, pest.y - 20, 'Splash! -24', '#86e2ff');
      if (pest.hp <= 0) {
        defeatPest(state, pest, i);
      }
      return true;
    }
  }
  return false;
}

function collectDewOrb(state, orb, index) {
  state.dew += orb.value;
  state.gold += Math.round(orb.value * 0.6);
  state.audio?.playCoin();
  state.spawnSplashParticles(orb.x, orb.y, '#ffe873', 10);
  state.spawnFloatingText(orb.x, orb.y - 12, `+${orb.value} Dew`, '#ffef85');
  state.dewOrbs.splice(index, 1);
}
