// Entry module for Seedward: wires audio, state, HUD, dusk combat, input, and the 60fps render loop.

import { GardenAudio } from './audio.js';
import { updateDuskCombat } from './combat.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { GardenState } from './garden-state.js';
import { GardenHud } from './hud.js';
import { bindGardenInput } from './input.js';
import { renderGardenCanvas } from './renderer.js';

function startSeedwardGame() {
  const canvas = document.getElementById('garden-canvas');
  if (!canvas) return;
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const audio = new GardenAudio();
  const state = new GardenState(audio);

  const params = new URLSearchParams(window.location.search);
  const sceneParam = params.get('scene');
  const freezeMode = params.get('freeze') === '1';
  if (sceneParam) {
    state.loadShowcaseScene(sceneParam);
  }

  const hud = new GardenHud(state, audio);
  bindGardenInput(canvas, state, hud, audio);

  let lastTimestamp = performance.now();
  let hudRefreshAccum = 0;

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;

    if (!freezeMode) {
      state.updateEffects(dt);
      if (state.phase === 'dusk') {
        updateDuskCombat(state, dt);
        hudRefreshAccum += dt;
        if (hudRefreshAccum >= 0.25) {
          hudRefreshAccum = 0;
          hud.sync();
        }
      }
    }

    renderGardenCanvas(ctx, state);
    requestAnimationFrame(frame);
  }

  renderGardenCanvas(ctx, state);
  requestAnimationFrame(frame);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startSeedwardGame);
} else {
  startSeedwardGame();
}
