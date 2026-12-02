// Core layout constants, season definitions, 12-day event calendars, and soil physics.

export const GRID_ROWS = 5;
export const GRID_COLS = 8;
export const DAYS_PER_SEASON = 12;

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 632;

export const BOARD_LAYOUT = {
  porchWidth: 118,
  meadowWidth: 112,
  topMargin: 44,
  bottomMargin: 34,
  cellWidth: 88,
  cellHeight: 106,
  bedOriginX: 126,
  bedOriginY: 50,
  barrelRect: { x: 20, y: 206, w: 78, h: 108 },
};

export const WATER_CAN_CAPACITY = 10;
export const WATER_PER_POUR = 1;
export const COMPOST_PRICE = 14;
export const STARTING_GOLD = 90;
export const STARTING_DEW = 40;

export const SOIL_RULES = {
  maxMoisture: 100,
  waterAddAmount: 65,
  rainAddAmount: 85,
  moistureThresholdToGrow: 28,
  baseOvernightEvaporation: 24,
  mulchEvaporationReduction: 8,
  sunpetalAuraEvaporationReduction: 6,
  frostmintAuraEvaporationReduction: 8,
  maxFertility: 100,
  compostAddAmount: 70,
  harvestFertilityDecay: 22,
  idleFertilityDecay: 4,
};

export const SEASONS = [
  {
    id: 'spring',
    name: 'Spring',
    badge: 'Blossom Season',
    evaporationDelta: -4,
    accentColor: '#4e9434',
    bannerBg: 'linear-gradient(135deg, #4b8f33, #2f6b23)',
    grassLight: '#8cc450',
    grassDark: '#7bb541',
    meadowEdge: '#6ca639',
    skyTint: 'rgba(255, 248, 224, 0.06)',
    duskTint: 'rgba(218, 114, 52, 0.24)',
    featuredCrop: 'snapradish',
    demandBonus: { snapradish: 1.35, sunpetal: 1.2, brambleberry: 1.15 },
    calendar: [
      { day: 1, weather: 'sunny', event: null, label: 'Opening Thaw' },
      { day: 2, weather: 'sunny', event: null, label: 'Mild Breeze' },
      { day: 3, weather: 'rain', event: 'rain', label: 'Spring Shower' },
      { day: 4, weather: 'sunny', event: 'raid', label: 'Snail Dusk' },
      { day: 5, weather: 'sunny', event: null, label: 'Warm Sun' },
      { day: 6, weather: 'rain', event: 'rain', label: 'Soft Drizzle' },
      { day: 7, weather: 'sunny', event: 'market', label: 'Root Market +35%' },
      { day: 8, weather: 'sunny', event: 'raid', label: 'Beetle Watch' },
      { day: 9, weather: 'sunny', event: null, label: 'Clear Morning' },
      { day: 10, weather: 'rain', event: 'rain', label: 'April Mist' },
      { day: 11, weather: 'sunny', event: 'raid', label: 'Mole Twilight' },
      { day: 12, weather: 'sunny', event: 'festival', label: 'Blossom Fair +45%' },
    ],
  },
  {
    id: 'summer',
    name: 'Summer',
    badge: 'High Sun',
    evaporationDelta: 12,
    accentColor: '#d4821c',
    bannerBg: 'linear-gradient(135deg, #d78a1f, #a45613)',
    grassLight: '#9bc448',
    grassDark: '#8ab43a',
    meadowEdge: '#7ca332',
    skyTint: 'rgba(255, 226, 130, 0.09)',
    duskTint: 'rgba(196, 84, 38, 0.28)',
    featuredCrop: 'lantern_squash',
    demandBonus: { lantern_squash: 1.4, brambleberry: 1.3, frostmint: 1.35 },
    calendar: [
      { day: 1, weather: 'sunny', event: null, label: 'Solstice Dawn' },
      { day: 2, weather: 'heat', event: 'heat', label: 'Dry Heatwave' },
      { day: 3, weather: 'sunny', event: 'market', label: 'Gourd Stall +40%' },
      { day: 4, weather: 'sunny', event: 'raid', label: 'Beetle Swarm' },
      { day: 5, weather: 'rain', event: 'rain', label: 'Warm Cloudburst' },
      { day: 6, weather: 'heat', event: 'heat', label: 'High Noon Sun' },
      { day: 7, weather: 'sunny', event: 'raid', label: 'Wasp Dusk' },
      { day: 8, weather: 'sunny', event: null, label: 'Golden Afternoon' },
      { day: 9, weather: 'rain', event: 'rain', label: 'Summer Storm' },
      { day: 10, weather: 'heat', event: 'heat', label: 'Parched Wind' },
      { day: 11, weather: 'sunny', event: 'raid', label: 'Grand Pest Watch' },
      { day: 12, weather: 'sunny', event: 'festival', label: 'Sunburst Fair +50%' },
    ],
  },
  {
    id: 'autumn',
    name: 'Autumn',
    badge: 'Harvest Moon',
    evaporationDelta: -2,
    accentColor: '#a85428',
    bannerBg: 'linear-gradient(135deg, #b55827, #7d3316)',
    grassLight: '#b3ab4d',
    grassDark: '#a09840',
    meadowEdge: '#8b8234',
    skyTint: 'rgba(235, 178, 110, 0.08)',
    duskTint: 'rgba(148, 62, 74, 0.30)',
    featuredCrop: 'moonmelon',
    demandBonus: { moonmelon: 1.5, lantern_squash: 1.35, frostmint: 1.25 },
    calendar: [
      { day: 1, weather: 'sunny', event: null, label: 'Crisp Equinox' },
      { day: 2, weather: 'rain', event: 'rain', label: 'Amber Rain' },
      { day: 3, weather: 'sunny', event: 'raid', label: 'Mole Burrow' },
      { day: 4, weather: 'sunny', event: null, label: 'Rustling Leaves' },
      { day: 5, weather: 'sunny', event: 'market', label: 'Melon Market +50%' },
      { day: 6, weather: 'rain', event: 'rain', label: 'Cool Mist' },
      { day: 7, weather: 'sunny', event: 'raid', label: 'Dusk Beetles' },
      { day: 8, weather: 'sunny', event: null, label: 'Mellow Glow' },
      { day: 9, weather: 'sunny', event: 'raid', label: 'Wasp Flurry' },
      { day: 10, weather: 'rain', event: 'rain', label: 'Dewy Eve' },
      { day: 11, weather: 'sunny', event: 'raid', label: 'Harvest Eve Raid' },
      { day: 12, weather: 'sunny', event: 'festival', label: 'Moon Festival +60%' },
    ],
  },
];

export function getSeasonConfig(seasonIndex) {
  return SEASONS[seasonIndex % SEASONS.length];
}

export function getDaySchedule(seasonIndex, dayNumber) {
  const season = getSeasonConfig(seasonIndex);
  return season.calendar[Math.max(0, Math.min(DAYS_PER_SEASON - 1, dayNumber - 1))];
}
