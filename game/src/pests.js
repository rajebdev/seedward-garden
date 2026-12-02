// Original dusk garden pests and seasonal wave composition for lane defense.

export const PEST_TYPES = {
  mud_snail: {
    id: 'mud_snail',
    name: 'Mud Snail',
    maxHp: 68,
    speed: 22,
    nibbleDps: 11,
    rewardGold: 5,
    radius: 21,
    palette: { shell: '#a6633c', swirl: '#5e311a', body: '#c7b888' },
  },
  bramble_beetle: {
    id: 'bramble_beetle',
    name: 'Bramble Beetle',
    maxHp: 118,
    speed: 26,
    nibbleDps: 15,
    rewardGold: 8,
    radius: 22,
    palette: { shell: '#573046', sheen: '#985c7e', body: '#36222c' },
  },
  burrow_mole: {
    id: 'burrow_mole',
    name: 'Burrow Mole',
    maxHp: 156,
    speed: 31,
    nibbleDps: 18,
    rewardGold: 11,
    radius: 24,
    palette: { fur: '#685042', snout: '#e5a49c', goggles: '#e3b53c' },
  },
  thorn_wasp: {
    id: 'thorn_wasp',
    name: 'Thorn Wasp',
    maxHp: 88,
    speed: 38,
    nibbleDps: 14,
    rewardGold: 9,
    radius: 19,
    palette: { body: '#e8b32a', stripe: '#35261a', wing: 'rgba(225, 248, 255, 0.8)' },
  },
};

export function buildDuskWavePlan(seasonIndex, dayNumber, plantedRows, isRaidDay) {
  const difficulty = seasonIndex * 4 + Math.floor(dayNumber / 2);
  const count = isRaidDay
    ? Math.min(11, 5 + Math.floor(difficulty * 0.7))
    : Math.min(6, 2 + Math.floor(difficulty * 0.4));

  const preferredRows = plantedRows.length > 0 ? plantedRows : [0, 1, 2, 3, 4];
  const entries = [];

  for (let i = 0; i < count; i++) {
    const row = preferredRows[(i * 2 + dayNumber) % preferredRows.length];
    let typeId = 'mud_snail';
    if (seasonIndex >= 2 && i % 3 === 2) {
      typeId = 'thorn_wasp';
    } else if (dayNumber >= 7 && i % 3 === 1) {
      typeId = 'burrow_mole';
    } else if (dayNumber >= 4 && i % 2 === 1) {
      typeId = 'bramble_beetle';
    } else if (seasonIndex >= 1 && i === count - 1) {
      typeId = 'thorn_wasp';
    }

    entries.push({
      typeId,
      row,
      spawnDelay: 0.7 + i * (isRaidDay ? 1.85 : 2.2),
    });
  }

  return entries;
}

export function createPestEntity(typeId, row, spawnX, spawnY, idSeed) {
  const spec = PEST_TYPES[typeId] ?? PEST_TYPES.mud_snail;
  return {
    id: `pest-${idSeed}`,
    typeId: spec.id,
    name: spec.name,
    row,
    x: spawnX,
    y: spawnY,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    speed: spec.speed,
    nibbleDps: spec.nibbleDps,
    rewardGold: spec.rewardGold,
    radius: spec.radius,
    chillTimer: 0,
    hitFlash: 0,
    nibblePhase: 0,
    wobbleOffset: (idSeed % 7) * 0.9,
    blocked: false,
  };
}
