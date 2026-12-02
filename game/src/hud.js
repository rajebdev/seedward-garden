// HUD manager: PvZ-style seed packet tray, toolbelt, 12-day Season Calendar, Harvest Inventory, and Dawn Summary.

import { COMPOST_PRICE, WATER_CAN_CAPACITY } from './config.js';
import {
  CROP_BY_ID,
  CROPS,
  computeCropStage,
  getPriceMultiplierTag,
  getSeasonalSellPrice,
  getStageLabel,
} from './crops.js';
import { getCropIconDataUrl } from './plant-sprites.js';

const WEATHER_GLYPHS = {
  sunny: '☀',
  rain: '🌧',
  heat: '🔥',
  raid: '🪲',
  market: '⚖',
  festival: '★',
};

export class GardenHud {
  constructor(state, audio) {
    this.state = state;
    this.audio = audio;
    this.el = {
      gold: document.getElementById('stat-gold'),
      dew: document.getElementById('stat-dew'),
      water: document.getElementById('stat-water'),
      seedTray: document.getElementById('seed-tray'),
      toolBelt: document.getElementById('tool-belt'),
      endDayBtn: document.getElementById('btn-end-day'),
      muteBtn: document.getElementById('btn-mute'),
      seasonBanner: document.getElementById('season-banner'),
      seasonTitle: document.getElementById('season-title'),
      seasonSub: document.getElementById('season-sub'),
      calendarGrid: document.getElementById('calendar-grid'),
      harvestList: document.getElementById('harvest-list'),
      sellAllBtn: document.getElementById('btn-sell-all'),
      compostCount: document.getElementById('compost-count'),
      buyCompostBtn: document.getElementById('btn-buy-compost'),
      inspector: document.getElementById('bed-inspector'),
      statusBar: document.getElementById('status-bar'),
      dawnModal: document.getElementById('dawn-modal'),
      dawnBody: document.getElementById('dawn-body'),
      dawnContinueBtn: document.getElementById('btn-dawn-continue'),
    };

    this.buildStaticControls();
    this.sync();
  }

  buildStaticControls() {
    // Build Seed Packet Tray (PvZ-style top cards with botanical icon, satchel count, growth days & quick buy)
    this.el.seedTray.innerHTML = '';
    this.seedCardEls = new Map();

    for (const crop of CROPS) {
      const card = document.createElement('div');
      card.className = 'seed-card';
      card.dataset.cropId = crop.id;
      card.title = `${crop.name} (${crop.growthDays}d) — ${crop.description}`;

      const iconUrl = getCropIconDataUrl(crop.id);
      card.innerHTML = `
        <div class="seed-card-top">
          <span class="seed-days">${crop.growthDays}d</span>
          <span class="seed-count" data-role="count">×0</span>
        </div>
        <img class="seed-icon" src="${iconUrl}" alt="${crop.name}" draggable="false" />
        <div class="seed-name">${crop.shortName}</div>
        <button class="seed-buy-btn" type="button" data-role="buy">+${crop.seedCost}g</button>
      `;

      card.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-role="buy"]')) {
          ev.stopPropagation();
          this.state.buySeed(crop.id, 1);
        } else {
          this.state.selectSeed(crop.id);
        }
        this.sync();
      });

      this.el.seedTray.appendChild(card);
      this.seedCardEls.set(crop.id, card);
    }

    // Bind toolbelt buttons
    this.el.toolBelt.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.setTool(btn.dataset.tool);
        this.sync();
      });
    });

    this.el.endDayBtn.addEventListener('click', () => {
      if (this.state.phase === 'day') {
        this.state.beginDuskWatch();
      } else if (this.state.phase === 'dusk') {
        this.state.finishDuskAndAdvanceToDawn();
      } else if (this.state.phase === 'dawn') {
        this.state.dismissDawnSummary();
      }
      this.sync();
    });

    this.el.muteBtn.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.el.muteBtn.textContent = muted ? 'MUTE' : 'SFX';
    });

    this.el.sellAllBtn.addEventListener('click', () => {
      this.state.sellAllHarvests();
      this.sync();
    });

    this.el.buyCompostBtn.addEventListener('click', () => {
      this.state.buyCompost(1);
      this.sync();
    });

    this.el.dawnContinueBtn.addEventListener('click', () => {
      this.state.dismissDawnSummary();
      this.sync();
    });
  }

  sync() {
    const s = this.state;
    const season = s.getSeason();
    const dayInfo = s.getDayInfo();

    // Top resource pills
    this.el.gold.textContent = `${s.gold}g`;
    this.el.dew.textContent = `${s.dew}`;
    this.el.water.textContent = `${s.waterCan}/${WATER_CAN_CAPACITY}`;

    // Seed packet cards
    for (const crop of CROPS) {
      const card = this.seedCardEls.get(crop.id);
      if (!card) continue;
      const count = s.seedInventory[crop.id] ?? 0;
      const active = s.selectedTool === 'seed' && s.selectedSeedId === crop.id;
      const inSeason = crop.preferredSeasons.includes(season.id);
      card.classList.toggle('active', active);
      card.classList.toggle('empty', count === 0);
      card.classList.toggle('in-season', inSeason);
      card.querySelector('[data-role="count"]').textContent = `×${count}`;
      const buyBtn = card.querySelector('[data-role="buy"]');
      buyBtn.disabled = s.gold < crop.seedCost;
    }

    // Toolbelt selection
    this.el.toolBelt.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === s.selectedTool);
    });

    // End Day / Dusk button text
    if (s.phase === 'day') {
      this.el.endDayBtn.textContent = dayInfo.event === 'raid' ? 'Dusk Raid 🪲' : 'End Day 🌅';
      this.el.endDayBtn.classList.toggle('raid-alert', dayInfo.event === 'raid');
    } else if (s.phase === 'dusk') {
      this.el.endDayBtn.textContent = 'Finish Dusk ⏩';
      this.el.endDayBtn.classList.remove('raid-alert');
    } else {
      this.el.endDayBtn.textContent = 'Start Day ☀';
      this.el.endDayBtn.classList.remove('raid-alert');
    }

    // Season Calendar Header & 12-day Grid
    this.el.seasonBanner.style.background = season.bannerBg;
    this.el.seasonTitle.textContent = `${season.name.toUpperCase()} · Day ${s.day} / 12`;
    this.el.seasonSub.textContent = `${dayInfo.label} · Year ${s.year}`;
    this.renderCalendarGrid(season, s.day);

    // Harvest Inventory & Market Crate
    this.renderHarvestCrate(season, dayInfo);

    // Compost count
    this.el.compostCount.textContent = `Compost ×${s.compostBags}`;
    this.el.buyCompostBtn.textContent = `Buy (${COMPOST_PRICE}g)`;
    this.el.buyCompostBtn.disabled = s.gold < COMPOST_PRICE;

    // Selected Bed Inspector
    this.renderBedInspector();

    // Status message
    this.el.statusBar.textContent = s.statusMessage;

    // Dawn Summary Modal
    this.renderDawnModal();
  }

  renderCalendarGrid(season, currentDay) {
    let html = '';
    for (const entry of season.calendar) {
      const isToday = entry.day === currentDay;
      const isPast = entry.day < currentDay;
      const glyph = entry.event
        ? WEATHER_GLYPHS[entry.event]
        : WEATHER_GLYPHS[entry.weather] ?? '☀';
      const eventClass = entry.event ? `cal-ev-${entry.event}` : '';
      html += `
        <div class="cal-day ${isToday ? 'today' : ''} ${isPast ? 'past' : ''} ${eventClass}" title="Day ${entry.day}: ${entry.label}">
          <span class="cal-num">${entry.day}</span>
          <span class="cal-glyph">${glyph}</span>
        </div>
      `;
    }
    this.el.calendarGrid.innerHTML = html;
  }

  renderHarvestCrate(season, dayInfo) {
    let html = '';
    for (const crop of CROPS) {
      const qty = this.state.harvestInventory[crop.id] ?? 0;
      const unitPrice = getSeasonalSellPrice(crop.id, season, dayInfo);
      const bonusTag = getPriceMultiplierTag(crop.id, season, dayInfo);
      const iconUrl = getCropIconDataUrl(crop.id);

      html += `
        <div class="crate-row ${qty > 0 ? 'has-stock' : 'no-stock'}">
          <img class="crate-icon" src="${iconUrl}" alt="${crop.name}" />
          <div class="crate-meta">
            <div class="crate-name">
              ${crop.shortName}
              ${bonusTag ? `<span class="demand-pill">${bonusTag}</span>` : ''}
            </div>
            <div class="crate-price">${unitPrice}g ea · In Crate: <strong>×${qty}</strong></div>
          </div>
          <button class="crate-sell-btn" type="button" data-sell-crop="${crop.id}" ${qty === 0 ? 'disabled' : ''}>
            Sell${qty > 0 ? ` +${qty * unitPrice}g` : ''}
          </button>
        </div>
      `;
    }
    this.el.harvestList.innerHTML = html;

    this.el.harvestList.querySelectorAll('[data-sell-crop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.sellCrop(btn.dataset.sellCrop);
        this.sync();
      });
    });

    const totalVal = this.state.getTotalCrateValue();
    this.el.sellAllBtn.textContent = totalVal > 0 ? `Sell Crate (+${totalVal}g)` : 'Crate Empty';
    this.el.sellAllBtn.disabled = totalVal === 0;
  }

  renderBedInspector() {
    const hover = this.state.hoverCell;
    const plot = hover ? this.state.getPlot(hover.row, hover.col) : null;
    if (!plot) {
      this.el.inspector.innerHTML = `<div class="insp-empty">Hover any garden bed to inspect crop stage, soil moisture & compost richness.</div>`;
      return;
    }

    const moisturePct = Math.round(plot.moisture);
    const fertilityPct = Math.round(plot.fertility);
    if (!plot.plant) {
      this.el.inspector.innerHTML = `
        <div class="insp-title">Empty Soil Bed (Lane ${plot.row + 1} · Plot ${plot.col + 1})</div>
        <div class="insp-bars">
          <span>💧 Moisture: <strong>${moisturePct}%</strong></span>
          <span>★ Soil: <strong>${fertilityPct}%</strong></span>
        </div>
      `;
      return;
    }

    const spec = CROP_BY_ID[plot.plant.cropId];
    const stage = computeCropStage(spec, plot.plant.growthDays);
    const daysLeft = Math.max(0, Math.ceil(spec.growthDays - plot.plant.growthDays));

    this.el.inspector.innerHTML = `
      <div class="insp-title">${spec.name} · <span class="stage-tag">${getStageLabel(stage)} (${stage}/3)</span></div>
      <div class="insp-sub">${daysLeft === 0 ? 'Ready to harvest! Click with Basket [3].' : `${daysLeft} watered day${daysLeft > 1 ? 's' : ''} to harvest · ${spec.roleLabel}`}</div>
      <div class="insp-bars">
        <span>💧 Moisture: <strong>${moisturePct}%</strong></span>
        <span>★ Fertility: <strong>${fertilityPct}%</strong></span>
      </div>
    `;
  }

  renderDawnModal() {
    const summary = this.state.lastDawnSummary;
    const visible = this.state.phase === 'dawn' && summary !== null;
    this.el.dawnModal.classList.toggle('hidden', !visible);
    if (!visible) return;

    this.el.dawnBody.innerHTML = `
      <div class="dawn-header">${summary.nextLabel}</div>
      <div class="dawn-sub">${summary.nextEvent}${summary.isRain ? ' — Rain soaked all beds & refilled your can!' : ''}</div>
      <div class="dawn-stats">
        <div><span>🌱 Beds Grew Overnight</span><strong>${summary.cropsGrew}</strong></div>
        <div><span>✨ Newly Ripe Crops</span><strong>${summary.cropsRipened}</strong></div>
        <div><span>💧 Wet Beds Carried Over</span><strong>${summary.wetPlotsCarried}</strong></div>
        <div><span>🛡 Pests Fended Off</span><strong>${summary.pestsFended} (+${summary.guardBonus}g)</strong></div>
      </div>
    `;
  }
}
