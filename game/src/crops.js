// Original botanical crop catalog: growth schedules, perennial regrow, lane defense roles, and pricing.

export const CROPS = [
  {
    id: 'sunpetal',
    name: 'Sunpetal',
    shortName: 'Sunpetal',
    seedCost: 14,
    baseSellPrice: 18,
    growthDays: 2,
    regrowDays: 2,
    yieldCount: 2,
    maxVigor: 70,
    preferredSeasons: ['spring', 'summer'],
    role: 'dew',
    roleLabel: 'Produces Dew & holds soil moisture',
    fireInterval: 4.8,
    projectileKind: null,
    damage: 0,
    palette: { primary: '#f6bd2a', secondary: '#e87d1e', leaf: '#4d9835', core: '#7a4218' },
    description: 'Radiant 2-day bloom. Keeps nearby beds moist and drops golden Sun-Dew at dusk.',
  },
  {
    id: 'snapradish',
    name: 'Snapradish',
    shortName: 'Snapradish',
    seedCost: 16,
    baseSellPrice: 28,
    growthDays: 2,
    regrowDays: 0,
    yieldCount: 2,
    maxVigor: 75,
    preferredSeasons: ['spring', 'autumn'],
    role: 'shooter',
    roleLabel: 'Fires crisp Dew-Seeds down its lane',
    fireInterval: 1.55,
    projectileKind: 'seed',
    damage: 20,
    palette: { primary: '#dc4552', secondary: '#f7c5c8', leaf: '#3e8d34', core: '#9f2331' },
    description: 'Fast 2-day cash root. Snaps brisk dew-seed volleys at garden pests down its row.',
  },
  {
    id: 'brambleberry',
    name: 'Brambleberry',
    shortName: 'Bramble',
    seedCost: 22,
    baseSellPrice: 24,
    growthDays: 3,
    regrowDays: 2,
    yieldCount: 3,
    maxVigor: 220,
    preferredSeasons: ['spring', 'summer'],
    role: 'wall',
    roleLabel: 'Thorny hedge blocks & pokes pests',
    fireInterval: 0,
    projectileKind: null,
    thornsDamage: 12,
    damage: 12,
    palette: { primary: '#6c42a3', secondary: '#a46fe0', leaf: '#306d38', core: '#43206f' },
    description: 'Sturdy 3-day perennial bush. Anchors the front of a lane and regrows berries every 2 days.',
  },
  {
    id: 'frostmint',
    name: 'Frostmint',
    shortName: 'Frostmint',
    seedCost: 26,
    baseSellPrice: 38,
    growthDays: 3,
    regrowDays: 0,
    yieldCount: 2,
    maxVigor: 80,
    preferredSeasons: ['summer', 'autumn'],
    role: 'chill',
    roleLabel: 'Chills lane pests & cools dry beds',
    fireInterval: 1.85,
    projectileKind: 'frost',
    damage: 15,
    slowFactor: 0.48,
    palette: { primary: '#4bc6c9', secondary: '#b2f4f5', leaf: '#2d8a84', core: '#1d5d63' },
    description: 'Cool 3-day aromatic herb. Slows snails & beetles and shields neighbors from summer heat.',
  },
  {
    id: 'lantern_squash',
    name: 'Lantern Squash',
    shortName: 'Squash',
    seedCost: 34,
    baseSellPrice: 82,
    growthDays: 5,
    regrowDays: 0,
    yieldCount: 1,
    maxVigor: 110,
    preferredSeasons: ['summer', 'autumn'],
    role: 'lobber',
    roleLabel: 'Lobs heavy Amber Sap splash globes',
    fireInterval: 2.35,
    projectileKind: 'sap',
    damage: 36,
    splashRadius: 68,
    palette: { primary: '#e97c22', secondary: '#ffbe55', leaf: '#457a29', core: '#a94810' },
    description: 'Heirloom 5-day gourd. Loves composted loam, sells for high gold, and splashes pest groups.',
  },
  {
    id: 'moonmelon',
    name: 'Moonmelon',
    shortName: 'Moonmelon',
    seedCost: 48,
    baseSellPrice: 132,
    growthDays: 6,
    regrowDays: 0,
    yieldCount: 1,
    maxVigor: 105,
    preferredSeasons: ['autumn', 'summer'],
    role: 'starburst',
    roleLabel: 'Starlight double-volley & festival prize',
    fireInterval: 2.0,
    projectileKind: 'star',
    damage: 28,
    palette: { primary: '#5659c9', secondary: '#e4d6ff', leaf: '#2e6f6e', core: '#f6d458' },
    description: 'Prize 6-day twilight vine. Huge Harvest Fair payoff and twin starlight lane bolts.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((crop) => [crop.id, crop]));

export function computeCropStage(crop, growthProgress) {
  if (!crop) return 0;
  if (growthProgress >= crop.growthDays) return 3;
  const ratio = growthProgress / crop.growthDays;
  if (ratio >= 0.62) return 2;
  if (ratio >= 0.28) return 1;
  return 0;
}

export function getStageLabel(stage) {
  switch (stage) {
    case 0:
      return 'Sprout';
    case 1:
      return 'Seedling';
    case 2:
      return 'Budding';
    case 3:
      return 'Ripe!';
    default:
      return 'Seed';
  }
}

export function getSeasonalSellPrice(cropId, seasonConfig, daySchedule) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return 0;
  let multiplier = seasonConfig.demandBonus[cropId] ?? 1.0;
  if (daySchedule?.event === 'market' && seasonConfig.featuredCrop === cropId) {
    multiplier += 0.15;
  }
  if (daySchedule?.event === 'festival') {
    multiplier += 0.25;
  }
  return Math.round(crop.baseSellPrice * multiplier);
}

export function getPriceMultiplierTag(cropId, seasonConfig, daySchedule) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return null;
  const price = getSeasonalSellPrice(cropId, seasonConfig, daySchedule);
  const pct = Math.round(((price - crop.baseSellPrice) / crop.baseSellPrice) * 100);
  return pct > 0 ? `+${pct}%` : null;
}
