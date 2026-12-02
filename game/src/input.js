// Pointer and keyboard controller: garden plot interactions, rain barrel refills, dusk splashes, and hotkeys.

import { BOARD_LAYOUT, CANVAS_HEIGHT, CANVAS_WIDTH, GRID_COLS, GRID_ROWS } from './config.js';
import { trySplashPestWithWaterCan } from './combat.js';
import { CROPS } from './crops.js';

export function bindGardenInput(canvas, state, hud, audio) {
  let pointerDown = false;
  let lastDragCellKey = null;

  function toCanvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((ev.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  }

  function cellAtPoint(x, y) {
    const col = Math.floor((x - BOARD_LAYOUT.bedOriginX) / BOARD_LAYOUT.cellWidth);
    const row = Math.floor((y - BOARD_LAYOUT.bedOriginY) / BOARD_LAYOUT.cellHeight);
    if (row >= 0 && row < GRID_ROWS && col >= 0 && col < GRID_COLS) {
      return { row, col };
    }
    return null;
  }

  function isInsideBarrel(x, y) {
    const b = BOARD_LAYOUT.barrelRect;
    return x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 10 && y <= b.y + b.h + 12;
  }

  canvas.addEventListener('pointermove', (ev) => {
    const pt = toCanvasCoords(ev);
    state.pointer = pt;
    const cell = cellAtPoint(pt.x, pt.y);
    const changed =
      cell?.row !== state.hoverCell?.row || cell?.col !== state.hoverCell?.col;
    state.hoverCell = cell;

    if (pointerDown && cell && state.phase === 'day') {
      const key = `${cell.row},${cell.col}`;
      if (key !== lastDragCellKey && (state.selectedTool === 'water' || state.selectedTool === 'harvest')) {
        lastDragCellKey = key;
        state.interactWithPlot(cell.row, cell.col);
        hud.sync();
      }
    } else if (changed) {
      hud.renderBedInspector();
    }
  });

  canvas.addEventListener('pointerdown', (ev) => {
    audio.unlock();
    pointerDown = true;
    const pt = toCanvasCoords(ev);
    state.pointer = pt;

    if (state.phase === 'dawn') {
      state.dismissDawnSummary();
      hud.sync();
      return;
    }

    if (isInsideBarrel(pt.x, pt.y)) {
      state.refillWaterCan();
      hud.sync();
      return;
    }

    if (state.phase === 'dusk') {
      if (trySplashPestWithWaterCan(state, pt.x, pt.y)) {
        hud.sync();
        return;
      }
    }

    const cell = cellAtPoint(pt.x, pt.y);
    if (cell) {
      state.hoverCell = cell;
      lastDragCellKey = `${cell.row},${cell.col}`;
      state.interactWithPlot(cell.row, cell.col);
      hud.sync();
    }
  });

  window.addEventListener('pointerup', () => {
    pointerDown = false;
    lastDragCellKey = null;
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.target && ['INPUT', 'TEXTAREA'].includes(ev.target.tagName)) return;
    audio.unlock();

    if (ev.key === '1') {
      state.setTool('seed');
      hud.sync();
    } else if (ev.key === '2') {
      state.setTool('water');
      hud.sync();
    } else if (ev.key === '3') {
      state.setTool('harvest');
      hud.sync();
    } else if (ev.key === '4') {
      state.setTool('compost');
      hud.sync();
    } else if (ev.key === '5') {
      state.setTool('shovel');
      hud.sync();
    } else if (ev.key === 'r' || ev.key === 'R') {
      state.refillWaterCan();
      hud.sync();
    } else if (ev.key === 'm' || ev.key === 'M') {
      audio.toggleMute();
      hud.sync();
    } else if (ev.key === ' ' || ev.key === 'Enter') {
      ev.preventDefault();
      if (state.phase === 'day') state.beginDuskWatch();
      else if (state.phase === 'dawn') state.dismissDawnSummary();
      hud.sync();
    } else if (ev.key === 'q' || ev.key === 'Q' || ev.key === 'e' || ev.key === 'E') {
      const idx = CROPS.findIndex((c) => c.id === state.selectedSeedId);
      const dir = ev.key === 'q' || ev.key === 'Q' ? -1 : 1;
      const next = CROPS[(idx + dir + CROPS.length) % CROPS.length];
      state.selectSeed(next.id);
      hud.sync();
    }
  });
}
