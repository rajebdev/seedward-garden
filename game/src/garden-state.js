// Core Seedward state: 5x8 garden beds, persistent moisture/fertility, inventory, calendar, and day cycle.

import {
  BOARD_LAYOUT,
  COMPOST_PRICE,
  DAYS_PER_SEASON,
  GRID_COLS,
  GRID_ROWS,
  SOIL_RULES,
  STARTING_DEW,
  STARTING_GOLD,
  WATER_CAN_CAPACITY,
  WATER_PER_POUR,
  getDaySchedule,
  getSeasonConfig,
} from './config.js';
import { CROP_BY_ID, CROPS, computeCropStage, getSeasonalSellPrice } from './crops.js';
import { buildDuskWavePlan, createPestEntity } from './pests.js';

export function createEmptyPlot(row, col) {
  return {
    row,
    col,
    moisture: 22,
    fertility: 20,
    plant: null,
    waterSplashTimer: 0,
    plantBounceTimer: 0,
    harvestGlowPhase: (row * 3 + col) * 0.7,
  };
}

export function createPlantInstance(cropId, growthDays = 0) {
  const spec = CROP_BY_ID[cropId];
  return {
    cropId,
    growthDays,
    vigor: spec.maxVigor,
    maxVigor: spec.maxVigor,
    fireCooldown: 0.4 + Math.random() * 0.7,
    recoilTimer: 0,
    hitFlash: 0,
    harvestedOnce: false,
  };
}

export function getCellCenter(row, col) {
  return {
    x: BOARD_LAYOUT.bedOriginX + col * BOARD_LAYOUT.cellWidth + BOARD_LAYOUT.cellWidth * 0.5,
    y: BOARD_LAYOUT.bedOriginY + row * BOARD_LAYOUT.cellHeight + BOARD_LAYOUT.cellHeight * 0.5,
  };
}

export class GardenState {
  constructor(audio) {
    this.audio = audio;
    this.resetFreshGame();
  }

  resetFreshGame() {
    this.seasonIndex = 0;
    this.day = 1;
    this.year = 1;
    this.phase = 'day'; // 'day' | 'dusk' | 'dawn'
    this.gold = STARTING_GOLD;
    this.dew = STARTING_DEW;
    this.waterCan = WATER_CAN_CAPACITY;
    this.compostBags = 3;

    this.selectedTool = 'water'; // 'seed' | 'water' | 'harvest' | 'compost' | 'shovel'
    this.selectedSeedId = 'snapradish';

    this.seedInventory = {
      sunpetal: 3,
      snapradish: 4,
      brambleberry: 2,
      frostmint: 1,
      lantern_squash: 1,
      moonmelon: 0,
    };

    this.harvestInventory = {
      sunpetal: 2,
      snapradish: 1,
      brambleberry: 0,
      frostmint: 0,
      lantern_squash: 0,
      moonmelon: 0,
    };

    this.plots = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      const rowArr = [];
      for (let c = 0; c < GRID_COLS; c++) {
        rowArr.push(createEmptyPlot(r, c));
      }
      this.plots.push(rowArr);
    }

    // Welcoming starter beds on Day 1 so the garden feels alive immediately
    this.seedPlotDirect(0, 0, 'sunpetal', 1, 74, 35);
    this.seedPlotDirect(1, 1, 'snapradish', 2, 80, 45);
    this.seedPlotDirect(2, 0, 'sunpetal', 2, 72, 40);
    this.seedPlotDirect(2, 2, 'snapradish', 1, 22, 30);
    this.seedPlotDirect(3, 1, 'brambleberry', 2, 65, 35);
    this.seedPlotDirect(4, 0, 'snapradish', 0, 18, 25);

    this.pests = [];
    this.waveQueue = [];
    this.duskElapsed = 0;
    this.duskTotalPests = 0;
    this.duskDefeated = 0;
    this.duskBreaches = 0;
    this.projectiles = [];
    this.dewOrbs = [];
    this.particles = [];
    this.floatingTexts = [];
    this.idCounter = 1;

    this.hoverCell = { row: 2, col: 2 };
    this.pointer = getCellCenter(2, 2);
    this.wateringPourTimer = 0;
    this.lastDawnSummary = null;
    this.statusMessage = 'Water dry beds with [2], plant seeds with [1], and ring Dusk Watch when ready!';
    this.totalHarvests = 3;
    this.totalGoldEarned = 140;
    this.time = 0;
  }

  seedPlotDirect(row, col, cropId, growthDays, moisture, fertility) {
    const plot = this.plots[row]?.[col];
    if (!plot) return;
    plot.moisture = moisture;
    plot.fertility = fertility;
    plot.plant = cropId ? createPlantInstance(cropId, growthDays) : null;
  }

  getSeason() {
    return getSeasonConfig(this.seasonIndex);
  }

  getDayInfo() {
    return getDaySchedule(this.seasonIndex, this.day);
  }

  getPlot(row, col) {
    return this.plots[row]?.[col] ?? null;
  }

  setTool(toolId) {
    this.selectedTool = toolId;
  }

  selectSeed(cropId) {
    if (!CROP_BY_ID[cropId]) return;
    this.selectedSeedId = cropId;
    this.selectedTool = 'seed';
  }

  buySeed(cropId, count = 1) {
    const crop = CROP_BY_ID[cropId];
    if (!crop) return false;
    const cost = crop.seedCost * count;
    if (this.gold < cost) {
      this.statusMessage = `Need ${cost}g to buy ${crop.name} seeds.`;
      return false;
    }
    this.gold -= cost;
    this.seedInventory[cropId] = (this.seedInventory[cropId] ?? 0) + count;
    this.selectedSeedId = cropId;
    this.selectedTool = 'seed';
    this.audio?.playCoin();
    this.statusMessage = `Bought ${crop.name} seed packet (-${cost}g).`;
    return true;
  }

  buyCompost(count = 1) {
    const cost = COMPOST_PRICE * count;
    if (this.gold < cost) {
      this.statusMessage = `Need ${cost}g for a bag of Rich Compost.`;
      return false;
    }
    this.gold -= cost;
    this.compostBags += count;
    this.selectedTool = 'compost';
    this.audio?.playCoin();
    this.statusMessage = `Stocked Rich Compost (+${count} bag, -${cost}g).`;
    return true;
  }

  refillWaterCan() {
    this.waterCan = WATER_CAN_CAPACITY;
    this.audio?.playRefill();
    const b = BOARD_LAYOUT.barrelRect;
    this.spawnSplashParticles(b.x + b.w * 0.5, b.y + 18, '#66d0ff', 14);
    this.spawnFloatingText(b.x + b.w * 0.5, b.y + 6, 'Watering Can Full!', '#59c7ff');
    this.statusMessage = 'Refilled brass watering can at the rain barrel.';
  }

  interactWithPlot(row, col) {
    const plot = this.getPlot(row, col);
    if (!plot) return false;
    const center = getCellCenter(row, col);

    // Clicking a ripe crop with any non-shovel/non-compost tool harvests it smoothly
    if (plot.plant && this.selectedTool !== 'shovel' && this.selectedTool !== 'compost') {
      const spec = CROP_BY_ID[plot.plant.cropId];
      const stage = computeCropStage(spec, plot.plant.growthDays);
      if (stage === 3 && (this.selectedTool === 'harvest' || this.selectedTool === 'seed')) {
        return this.harvestPlot(plot, center);
      }
    }

    if (this.selectedTool === 'seed') {
      return this.plantOnPlot(plot, center);
    }
    if (this.selectedTool === 'water') {
      return this.waterPlot(plot, center);
    }
    if (this.selectedTool === 'harvest') {
      return this.harvestPlot(plot, center);
    }
    if (this.selectedTool === 'compost') {
      return this.compostPlot(plot, center);
    }
    if (this.selectedTool === 'shovel') {
      return this.clearPlot(plot, center);
    }
    return false;
  }

  plantOnPlot(plot, center) {
    if (plot.plant) {
      this.statusMessage = 'That bed already has a plant. Harvest or use the trowel first.';
      return false;
    }
    const crop = CROP_BY_ID[this.selectedSeedId];
    if (!crop) return false;
    const have = this.seedInventory[crop.id] ?? 0;
    if (have <= 0) {
      if (this.gold >= crop.seedCost) {
        this.buySeed(crop.id, 1);
      } else {
        this.statusMessage = `Out of ${crop.name} seeds! Sell harvested crops or pick another seed.`;
        return false;
      }
    }

    this.seedInventory[crop.id] -= 1;
    plot.plant = createPlantInstance(crop.id, 0);
    plot.plantBounceTimer = 0.42;
    this.audio?.playPlant();
    this.spawnSplashParticles(center.x, center.y + 16, '#8b5c34', 10);
    this.spawnFloatingText(center.x, center.y - 14, `Planted ${crop.shortName}`, '#f4f8c4');
    this.statusMessage = `Planted ${crop.name} (${crop.growthDays}d to harvest). Water it so it grows overnight!`;
    return true;
  }

  waterPlot(plot, center) {
    if (this.waterCan < WATER_PER_POUR) {
      this.statusMessage = 'Watering can is empty! Click the Rain Barrel on the porch or press [R].';
      this.spawnFloatingText(center.x, center.y - 16, 'Refill at Barrel [R]', '#7ed5ff');
      return false;
    }
    this.waterCan = Math.max(0, this.waterCan - WATER_PER_POUR);
    plot.moisture = Math.min(SOIL_RULES.maxMoisture, plot.moisture + SOIL_RULES.waterAddAmount);
    plot.waterSplashTimer = 0.55;
    this.wateringPourTimer = 0.52;
    this.audio?.playWater();
    this.spawnSplashParticles(center.x, center.y + 10, '#5ac8fa', 14);
    this.spawnFloatingText(center.x, center.y - 18, `💧 ${Math.round(plot.moisture)}% Wet`, '#78dbff');
    this.statusMessage = `Watered bed (${Math.round(plot.moisture)}% moisture — carries overnight).`;
    return true;
  }

  harvestPlot(plot, center) {
    if (!plot.plant) {
      this.statusMessage = 'No ripe crop in that bed yet.';
      return false;
    }
    const spec = CROP_BY_ID[plot.plant.cropId];
    const stage = computeCropStage(spec, plot.plant.growthDays);
    if (stage < 3) {
      const left = Math.max(1, spec.growthDays - plot.plant.growthDays);
      this.statusMessage = `${spec.name} needs ${left} more watered day${left > 1 ? 's' : ''} to ripen.`;
      return false;
    }

    const fertilityBonus = plot.fertility >= 65 ? 1 : 0;
    const harvestedQty = spec.yieldCount + fertilityBonus;
    this.harvestInventory[spec.id] = (this.harvestInventory[spec.id] ?? 0) + harvestedQty;
    this.totalHarvests += harvestedQty;

    // Fertility decays moderately on harvest but persists in the soil
    plot.fertility = Math.max(10, plot.fertility - SOIL_RULES.harvestFertilityDecay);

    if (spec.regrowDays > 0) {
      plot.plant.growthDays = Math.max(1, spec.growthDays - spec.regrowDays);
      plot.plant.harvestedOnce = true;
      plot.plantBounceTimer = 0.4;
    } else {
      plot.plant = null;
    }

    this.audio?.playHarvest();
    this.spawnSplashParticles(center.x, center.y, spec.palette.primary, 16);
    this.spawnSplashParticles(center.x, center.y - 6, '#ffe56e', 8);
    this.spawnFloatingText(
      center.x,
      center.y - 22,
      `+${harvestedQty} ${spec.shortName}${fertilityBonus ? ' ★' : ''}`,
      '#ffe875',
    );
    this.statusMessage = `Harvested ${harvestedQty}× ${spec.name} into your Market Crate!`;
    return true;
  }

  compostPlot(plot, center) {
    if (this.compostBags <= 0) {
      if (this.gold >= COMPOST_PRICE) {
        this.buyCompost(1);
      } else {
        this.statusMessage = 'No compost bags left. Sell crops to buy Rich Compost.';
        return false;
      }
    }
    this.compostBags -= 1;
    plot.fertility = Math.min(SOIL_RULES.maxFertility, plot.fertility + SOIL_RULES.compostAddAmount);
    plot.plantBounceTimer = 0.32;
    this.audio?.playCompost();
    this.spawnSplashParticles(center.x, center.y + 14, '#c78c3c', 14);
    this.spawnFloatingText(center.x, center.y - 16, `★ Rich Loam (${Math.round(plot.fertility)}%)`, '#ffd36b');
    this.statusMessage = 'Enriched soil with compost (+1 bonus yield & faster moisture retention!).';
    return true;
  }

  clearPlot(plot, center) {
    if (!plot.plant) return false;
    const spec = CROP_BY_ID[plot.plant.cropId];
    plot.plant = null;
    this.audio?.playCompost();
    this.spawnSplashParticles(center.x, center.y + 12, '#7d522f', 10);
    this.spawnFloatingText(center.x, center.y - 14, `Cleared ${spec.shortName}`, '#f0c9a5');
    this.statusMessage = `Cleared ${spec.name} from the bed.`;
    return true;
  }

  sellCrop(cropId, quantity = null) {
    const have = this.harvestInventory[cropId] ?? 0;
    if (have <= 0) return 0;
    const sellQty = quantity === null ? have : Math.min(have, quantity);
    const unitPrice = getSeasonalSellPrice(cropId, this.getSeason(), this.getDayInfo());
    const earned = unitPrice * sellQty;
    this.harvestInventory[cropId] -= sellQty;
    this.gold += earned;
    this.totalGoldEarned += earned;
    this.audio?.playCoin();
    const spec = CROP_BY_ID[cropId];
    this.statusMessage = `Sold ${sellQty}× ${spec.name} for +${earned}g!`;
    return earned;
  }

  sellAllHarvests() {
    let total = 0;
    let totalItems = 0;
    for (const crop of CROPS) {
      const count = this.harvestInventory[crop.id] ?? 0;
      if (count > 0) {
        totalItems += count;
        total += this.sellCrop(crop.id, count);
      }
    }
    if (total > 0) {
      this.statusMessage = `Sold ${totalItems} harvested crops at the Seasonal Market for +${total}g!`;
    } else {
      this.statusMessage = 'Harvest ripe crops first to fill your Market Crate.';
    }
    return total;
  }

  getTotalCrateValue() {
    const season = this.getSeason();
    const dayInfo = this.getDayInfo();
    return CROPS.reduce((sum, crop) => {
      const qty = this.harvestInventory[crop.id] ?? 0;
      return sum + qty * getSeasonalSellPrice(crop.id, season, dayInfo);
    }, 0);
  }

  beginDuskWatch() {
    if (this.phase !== 'day') return;
    const dayInfo = this.getDayInfo();
    const plantedRows = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      if (this.plots[r].some((p) => p.plant !== null)) {
        plantedRows.push(r);
      }
    }

    // Peaceful day with no pests? Only on Day 1 if the player hasn't planted defense, else quick dusk patrol
    const isRaid = dayInfo.event === 'raid';
    this.phase = 'dusk';
    this.duskElapsed = 0;
    this.duskDefeated = 0;
    this.duskBreaches = 0;
    this.pests = [];
    this.projectiles = [];
    this.dewOrbs = [];

    const plan = buildDuskWavePlan(this.seasonIndex, this.day, plantedRows, isRaid);
    this.waveQueue = plan;
    this.duskTotalPests = plan.length;
    this.audio?.playDuskBell();
    this.statusMessage = isRaid
      ? `Dusk Pest Raid! Guard your beds — click pests with the Watering Can to splash them back!`
      : `Golden Dusk Watch — your crops guard the beds before nightfall!`;
  }

  finishDuskAndAdvanceToDawn() {
    const prevSeason = this.getSeason();
    const prevDay = this.day;
    const guardBonus = this.duskBreaches === 0 ? 15 + this.duskDefeated * 3 : Math.max(4, this.duskDefeated * 2);
    this.gold += guardBonus;
    this.totalGoldEarned += guardBonus;

    // Advance calendar first to check tomorrow's weather (rain soaks soil at dawn!)
    let nextDay = this.day + 1;
    let nextSeasonIndex = this.seasonIndex;
    let seasonChanged = false;
    if (nextDay > DAYS_PER_SEASON) {
      nextDay = 1;
      nextSeasonIndex = (this.seasonIndex + 1) % 3;
      if (nextSeasonIndex === 0) this.year += 1;
      seasonChanged = true;
    }

    const nextSeason = getSeasonConfig(nextSeasonIndex);
    const nextDayInfo = getDaySchedule(nextSeasonIndex, nextDay);

    let cropsGrew = 0;
    let cropsRipened = 0;
    let wetPlotsCarried = 0;

    // Compute neighbor auras from Sunpetal & Frostmint
    const auraMap = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(0));
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const plant = this.plots[r][c].plant;
        if (!plant) continue;
        const spec = CROP_BY_ID[plant.cropId];
        const reduction =
          spec.id === 'sunpetal'
            ? SOIL_RULES.sunpetalAuraEvaporationReduction
            : spec.id === 'frostmint'
              ? SOIL_RULES.frostmintAuraEvaporationReduction
              : 0;
        if (reduction > 0) {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (r + dr >= 0 && r + dr < GRID_ROWS && c + dc >= 0 && c + dc < GRID_COLS) {
                auraMap[r + dr][c + dc] += reduction;
              }
            }
          }
        }
      }
    }

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const plot = this.plots[r][c];
        const hadMoisture = plot.moisture >= SOIL_RULES.moistureThresholdToGrow;

        if (plot.plant) {
          const spec = CROP_BY_ID[plot.plant.cropId];
          const prevStage = computeCropStage(spec, plot.plant.growthDays);
          if (hadMoisture && plot.plant.growthDays < spec.growthDays) {
            const seasonMatch = spec.preferredSeasons.includes(prevSeason.id);
            const fertilityBoost = plot.fertility >= 70 && seasonMatch ? 1.35 : 1;
            const step = fertilityBoost > 1 && plot.plant.growthDays + 1 < spec.growthDays ? 1.5 : 1;
            plot.plant.growthDays = Math.min(spec.growthDays, plot.plant.growthDays + step);
            cropsGrew += 1;
            const nextStage = computeCropStage(spec, plot.plant.growthDays);
            if (prevStage < 3 && nextStage === 3) {
              cropsRipened += 1;
            }
          }
          // Heal plant vigor overnight
          plot.plant.vigor = Math.min(plot.plant.maxVigor, plot.plant.vigor + 35);
          plot.plant.hitFlash = 0;
        }

        // Moisture & soil fertility carry cleanly between days
        const mulchSave = plot.fertility >= 55 ? SOIL_RULES.mulchEvaporationReduction : 0;
        const evap = Math.max(
          8,
          SOIL_RULES.baseOvernightEvaporation +
            prevSeason.evaporationDelta +
            (this.getDayInfo().weather === 'heat' ? 12 : 0) -
            mulchSave -
            auraMap[r][c],
        );
        plot.moisture = Math.max(0, plot.moisture - evap);

        if (nextDayInfo.weather === 'rain') {
          plot.moisture = Math.min(SOIL_RULES.maxMoisture, plot.moisture + SOIL_RULES.rainAddAmount);
        }
        if (plot.moisture >= SOIL_RULES.moistureThresholdToGrow) {
          wetPlotsCarried += 1;
        }
        plot.fertility = Math.max(12, plot.fertility - SOIL_RULES.idleFertilityDecay);
      }
    }

    this.day = nextDay;
    this.seasonIndex = nextSeasonIndex;
    this.pests = [];
    this.projectiles = [];
    this.waveQueue = [];
    this.dewOrbs = [];

    if (nextDayInfo.weather === 'rain') {
      this.waterCan = WATER_CAN_CAPACITY;
    }

    this.lastDawnSummary = {
      prevLabel: `${prevSeason.name} Day ${prevDay}`,
      nextLabel: `${nextSeason.name} Day ${nextDay}`,
      nextEvent: nextDayInfo.label,
      isRain: nextDayInfo.weather === 'rain',
      seasonChanged,
      cropsGrew,
      cropsRipened,
      wetPlotsCarried,
      pestsFended: this.duskDefeated,
      guardBonus,
    };

    this.phase = 'dawn';
    this.audio?.playDawnChime();
    this.statusMessage = `Dawn of ${nextSeason.name} Day ${nextDay}: ${cropsGrew} beds grew, ${cropsRipened} ripened!`;
  }

  dismissDawnSummary() {
    if (this.phase === 'dawn') {
      this.phase = 'day';
      this.lastDawnSummary = null;
    }
  }

  spawnSplashParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 35 + Math.random() * 80;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        radius: 2.5 + Math.random() * 3,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  spawnFloatingText(x, y, text, color = '#fff7d0') {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.35,
      maxLife: 1.35,
    });
  }

  updateEffects(dt) {
    this.time += dt;
    if (this.wateringPourTimer > 0) {
      this.wateringPourTimer = Math.max(0, this.wateringPourTimer - dt);
    }

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const plot = this.plots[r][c];
        if (plot.waterSplashTimer > 0) plot.waterSplashTimer = Math.max(0, plot.waterSplashTimer - dt);
        if (plot.plantBounceTimer > 0) plot.plantBounceTimer = Math.max(0, plot.plantBounceTimer - dt);
        if (plot.plant && plot.plant.recoilTimer > 0) {
          plot.plant.recoilTimer = Math.max(0, plot.plant.recoilTimer - dt);
        }
        if (plot.plant && plot.plant.hitFlash > 0) {
          plot.plant.hitFlash = Math.max(0, plot.plant.hitFlash - dt);
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 210 * dt;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      t.y -= 28 * dt;
    }
  }

  // Loads rich playable mid-game states for showcase captures or jumping straight into an era
  loadShowcaseScene(sceneId) {
    this.resetFreshGame();
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        this.plots[r][c] = createEmptyPlot(r, c);
      }
    }

    if (sceneId === 'spring-garden') {
      this.seasonIndex = 0;
      this.day = 5;
      this.gold = 165;
      this.dew = 75;
      this.waterCan = 7;
      this.compostBags = 4;
      this.selectedTool = 'water';
      this.seedInventory = {
        sunpetal: 4,
        snapradish: 5,
        brambleberry: 3,
        frostmint: 2,
        lantern_squash: 2,
        moonmelon: 1,
      };
      this.harvestInventory = {
        sunpetal: 4,
        snapradish: 5,
        brambleberry: 2,
        frostmint: 1,
        lantern_squash: 0,
        moonmelon: 0,
      };
      // Show all 4 stages across the 5x8 beds: sprouts, seedlings, budding, ripe glowing crops
      this.seedPlotDirect(0, 0, 'sunpetal', 2, 86, 55);
      this.seedPlotDirect(0, 1, 'snapradish', 2, 78, 40);
      this.seedPlotDirect(0, 2, 'snapradish', 1, 82, 35);
      this.seedPlotDirect(0, 3, 'brambleberry', 3, 74, 65);
      this.seedPlotDirect(0, 4, 'lantern_squash', 2, 16, 80);

      this.seedPlotDirect(1, 0, 'sunpetal', 2, 90, 50);
      this.seedPlotDirect(1, 1, 'frostmint', 3, 88, 60);
      this.seedPlotDirect(1, 2, 'lantern_squash', 5, 84, 88);
      this.seedPlotDirect(1, 3, 'brambleberry', 2, 70, 50);
      this.seedPlotDirect(1, 4, 'snapradish', 0, 14, 30);

      this.seedPlotDirect(2, 0, 'sunpetal', 1, 82, 48);
      this.seedPlotDirect(2, 1, 'snapradish', 2, 85, 55);
      this.seedPlotDirect(2, 2, 'lantern_squash', 3, 68, 82);
      this.seedPlotDirect(2, 3, 'frostmint', 2, 30, 62);
      this.seedPlotDirect(2, 4, 'brambleberry', 3, 78, 70);
      this.seedPlotDirect(2, 5, 'snapradish', 1, 18, 28);

      this.seedPlotDirect(3, 0, 'sunpetal', 2, 84, 42);
      this.seedPlotDirect(3, 1, 'snapradish', 2, 76, 40);
      this.seedPlotDirect(3, 2, 'frostmint', 1, 74, 52);
      this.seedPlotDirect(3, 3, 'moonmelon', 4, 80, 92);
      this.seedPlotDirect(3, 4, 'brambleberry', 1, 20, 35);

      this.seedPlotDirect(4, 0, 'snapradish', 2, 82, 45);
      this.seedPlotDirect(4, 1, 'lantern_squash', 1, 70, 75);
      this.seedPlotDirect(4, 2, 'sunpetal', 0, 15, 25);
      this.seedPlotDirect(4, 3, 'brambleberry', 3, 76, 60);

      // Position watering can pouring right onto bed (2, 3)
      this.hoverCell = { row: 2, col: 3 };
      this.pointer = getCellCenter(2, 3);
      this.wateringPourTimer = 0.45;
      this.plots[2][3].waterSplashTimer = 0.48;
      this.spawnSplashParticles(this.pointer.x, this.pointer.y + 12, '#5cc9ff', 14);
      this.statusMessage = 'Spring Day 5 · Watering Frostmint bed — soil moisture carries overnight!';
    } else if (sceneId === 'growth-day7') {
      this.seasonIndex = 0;
      this.day = 7;
      this.gold = 248;
      this.dew = 95;
      this.waterCan = 9;
      this.compostBags = 3;
      this.selectedTool = 'harvest';
      this.seedInventory = {
        sunpetal: 3,
        snapradish: 4,
        brambleberry: 2,
        frostmint: 2,
        lantern_squash: 2,
        moonmelon: 1,
      };
      this.harvestInventory = {
        sunpetal: 6,
        snapradish: 9,
        brambleberry: 5,
        frostmint: 3,
        lantern_squash: 2,
        moonmelon: 0,
      };
      // Two days later: earlier sprouts/seedlings visibly progressed to ripe & budding!
      this.seedPlotDirect(0, 0, 'sunpetal', 2, 92, 52);
      this.seedPlotDirect(0, 1, 'snapradish', 2, 88, 42);
      this.seedPlotDirect(0, 2, 'snapradish', 2, 90, 38);
      this.seedPlotDirect(0, 3, 'brambleberry', 3, 86, 62);
      this.seedPlotDirect(0, 4, 'lantern_squash', 4, 84, 76);

      this.seedPlotDirect(1, 0, 'sunpetal', 2, 94, 48);
      this.seedPlotDirect(1, 1, 'frostmint', 3, 91, 58);
      this.seedPlotDirect(1, 2, 'lantern_squash', 5, 88, 86);
      this.seedPlotDirect(1, 3, 'brambleberry', 3, 84, 48);
      this.seedPlotDirect(1, 4, 'snapradish', 2, 82, 32);

      this.seedPlotDirect(2, 0, 'sunpetal', 2, 90, 46);
      this.seedPlotDirect(2, 1, 'snapradish', 2, 86, 52);
      this.seedPlotDirect(2, 2, 'lantern_squash', 5, 85, 78);
      this.seedPlotDirect(2, 3, 'frostmint', 3, 88, 60);
      this.seedPlotDirect(2, 4, 'brambleberry', 3, 84, 68);
      this.seedPlotDirect(2, 5, 'snapradish', 2, 82, 30);

      this.seedPlotDirect(3, 0, 'sunpetal', 2, 90, 40);
      this.seedPlotDirect(3, 1, 'snapradish', 2, 86, 40);
      this.seedPlotDirect(3, 2, 'frostmint', 3, 88, 50);
      this.seedPlotDirect(3, 3, 'moonmelon', 6, 92, 90);
      this.seedPlotDirect(3, 4, 'brambleberry', 3, 84, 34);

      this.seedPlotDirect(4, 0, 'snapradish', 2, 88, 44);
      this.seedPlotDirect(4, 1, 'lantern_squash', 3, 84, 72);
      this.seedPlotDirect(4, 2, 'sunpetal', 2, 86, 28);
      this.seedPlotDirect(4, 3, 'brambleberry', 3, 84, 58);

      this.hoverCell = { row: 1, col: 2 };
      this.pointer = getCellCenter(1, 2);
      const popA = getCellCenter(0, 1);
      const popB = getCellCenter(2, 2);
      this.spawnFloatingText(popA.x, popA.y - 24, '+3 Snapradish ★', '#ffe875');
      this.spawnFloatingText(popB.x, popB.y - 24, '+2 Lantern Squash ★', '#ffd166');
      this.spawnSplashParticles(popB.x, popB.y - 6, '#ffe56e', 14);
      this.statusMessage = 'Spring Day 7 · Root Market +35% active! Crops ripened overnight from Day 5.';
    } else if (sceneId === 'dusk-defense') {
      this.seasonIndex = 0;
      this.day = 8;
      this.phase = 'dusk';
      this.gold = 310;
      this.dew = 115;
      this.waterCan = 8;
      this.compostBags = 3;
      this.selectedTool = 'water';
      this.seedInventory = {
        sunpetal: 3,
        snapradish: 4,
        brambleberry: 3,
        frostmint: 2,
        lantern_squash: 2,
        moonmelon: 1,
      };
      this.harvestInventory = {
        sunpetal: 4,
        snapradish: 6,
        brambleberry: 4,
        frostmint: 2,
        lantern_squash: 2,
        moonmelon: 1,
      };
      // Classic PvZ-style defensive garden layout across all 5 lanes!
      for (let r = 0; r < GRID_ROWS; r++) {
        this.seedPlotDirect(r, 0, 'sunpetal', 2, 78, 52);
        this.seedPlotDirect(r, 1, r % 2 === 0 ? 'snapradish' : 'frostmint', 3, 74, 58);
        this.seedPlotDirect(r, 2, r === 2 ? 'moonmelon' : 'lantern_squash', r === 2 ? 6 : 5, 72, 82);
        this.seedPlotDirect(r, 3, 'snapradish', 2, 68, 45);
        this.seedPlotDirect(r, 4, 'brambleberry', 3, 70, 64);
      }

      // Active garden pests marching down the 5 lanes
      const p0 = getCellCenter(0, 7);
      const p1 = getCellCenter(1, 6);
      const p2 = getCellCenter(2, 7);
      const p3 = getCellCenter(3, 6);
      const p4 = getCellCenter(4, 7);

      const pest0 = createPestEntity('mud_snail', 0, p0.x - 16, p0.y, 101);
      pest0.hp = 46;
      const pest1 = createPestEntity('bramble_beetle', 1, p1.x + 12, p1.y, 102);
      pest1.chillTimer = 3.2;
      pest1.hp = 82;
      const pest2 = createPestEntity('burrow_mole', 2, p2.x - 24, p2.y, 103);
      pest2.hp = 110;
      const pest3 = createPestEntity('bramble_beetle', 3, p3.x + 18, p3.y, 104);
      pest3.hp = 78;
      const pest4 = createPestEntity('thorn_wasp', 4, p4.x - 8, p4.y, 105);
      this.pests = [pest0, pest1, pest2, pest3, pest4];
      this.duskTotalPests = 8;
      this.duskDefeated = 3;

      // Active projectiles flying visibly across open lane beds toward incoming pests!
      const lane0 = getCellCenter(0, 5);
      const lane1 = getCellCenter(1, 5);
      const lane2 = getCellCenter(2, 5);
      const lane3 = getCellCenter(3, 5);
      this.projectiles = [
        { kind: 'seed', row: 0, x: lane0.x + 26, y: lane0.y - 6, vx: 300, damage: 20, splashRadius: 0 },
        { kind: 'frost', row: 1, x: lane1.x + 4, y: lane1.y - 5, vx: 270, damage: 15, splashRadius: 0 },
        { kind: 'star', row: 2, x: lane2.x + 34, y: lane2.y - 8, vx: 320, damage: 28, splashRadius: 0 },
        { kind: 'sap', row: 3, x: lane3.x + 14, y: lane3.y - 16, vx: 250, damage: 36, splashRadius: 68 },
      ];

      // Floating Sun-Dew orb ready to collect
      const orbPos = getCellCenter(0, 0);
      this.dewOrbs = [{ id: 'orb-1', x: orbPos.x + 24, y: orbPos.y - 18, value: 15, life: 9 }];

      this.hoverCell = { row: 1, col: 6 };
      this.pointer = { x: p1.x + 12, y: p1.y };
      this.wateringPourTimer = 0.35;
      this.spawnSplashParticles(p1.x + 12, p1.y, '#7ee8ff', 14);
      this.spawnFloatingText(p1.x + 12, p1.y - 26, 'Splash! -24', '#86e2ff');
      this.statusMessage = 'Spring Day 8 · Beetle Watch! Plants defend the 5 lanes at Golden Dusk!';
    } else if (sceneId === 'summer-market') {
      this.seasonIndex = 1;
      this.day = 3;
      this.gold = 420;
      this.dew = 135;
      this.waterCan = 6;
      this.compostBags = 5;
      this.selectedTool = 'water';
      this.seedInventory = {
        sunpetal: 4,
        snapradish: 3,
        brambleberry: 3,
        frostmint: 4,
        lantern_squash: 4,
        moonmelon: 3,
      };
      this.harvestInventory = {
        sunpetal: 3,
        snapradish: 4,
        brambleberry: 5,
        frostmint: 4,
        lantern_squash: 4,
        moonmelon: 2,
      };
      // Rich Summer garden with heirloom Lantern Squash, Frostmint coolers, and Moonmelons
      this.seedPlotDirect(0, 0, 'sunpetal', 2, 74, 65);
      this.seedPlotDirect(0, 1, 'frostmint', 3, 86, 72);
      this.seedPlotDirect(0, 2, 'lantern_squash', 5, 82, 92);
      this.seedPlotDirect(0, 3, 'lantern_squash', 3, 66, 85);
      this.seedPlotDirect(0, 4, 'brambleberry', 3, 72, 68);

      this.seedPlotDirect(1, 0, 'sunpetal', 2, 78, 60);
      this.seedPlotDirect(1, 1, 'moonmelon', 6, 88, 96);
      this.seedPlotDirect(1, 2, 'frostmint', 3, 84, 70);
      this.seedPlotDirect(1, 3, 'lantern_squash', 5, 76, 88);
      this.seedPlotDirect(1, 4, 'brambleberry', 3, 68, 62);
      this.seedPlotDirect(1, 5, 'snapradish', 1, 18, 40);

      this.seedPlotDirect(2, 0, 'sunpetal', 2, 76, 62);
      this.seedPlotDirect(2, 1, 'lantern_squash', 5, 80, 90);
      this.seedPlotDirect(2, 2, 'moonmelon', 4, 34, 94);
      this.seedPlotDirect(2, 3, 'frostmint', 2, 76, 66);
      this.seedPlotDirect(2, 4, 'brambleberry', 3, 70, 64);

      this.seedPlotDirect(3, 0, 'sunpetal', 1, 74, 54);
      this.seedPlotDirect(3, 1, 'frostmint', 3, 85, 74);
      this.seedPlotDirect(3, 2, 'lantern_squash', 4, 74, 88);
      this.seedPlotDirect(3, 3, 'moonmelon', 6, 86, 95);
      this.seedPlotDirect(3, 4, 'brambleberry', 2, 64, 58);

      this.seedPlotDirect(4, 0, 'snapradish', 2, 66, 52);
      this.seedPlotDirect(4, 1, 'lantern_squash', 2, 22, 82);
      this.seedPlotDirect(4, 2, 'frostmint', 3, 82, 68);
      this.seedPlotDirect(4, 3, 'moonmelon', 2, 72, 84);

      this.hoverCell = { row: 2, col: 2 };
      this.pointer = getCellCenter(2, 2);
      this.wateringPourTimer = 0.48;
      this.plots[2][2].waterSplashTimer = 0.5;
      this.spawnSplashParticles(this.pointer.x, this.pointer.y + 12, '#62d1ff', 14);
      this.statusMessage = 'Summer Day 3 · Gourd Stall +40%! Keep composted beds hydrated in summer heat.';
    }
  }
}
