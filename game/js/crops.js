// Sunward Plots crops: four plants on four different schedules.
// A quick bean that pays small and often, a thirsty melon, a plum that
// only grows in well-watered soil, and a slow starroot that the
// season's orders pay a fortune for. Choosing what to plant, and when,
// is the game: a starroot sown on day 11 will never fruit.
const Crops = {
  bean: {
    name: 'Sproutbean', seedCost: 2, growSecs: 9, sell: 7, thirst: 0.55,
    blurb: 'quick and forgiving',
    leaf: '#4caf50', fruit: '#8bc34a',
  },
  melon: {
    name: 'Sunmelon', seedCost: 5, growSecs: 20, sell: 18, thirst: 1.3,
    blurb: 'thirsty, pays well',
    leaf: '#388e3c', fruit: '#ffb300',
  },
  plum: {
    name: 'Moonplum', seedCost: 9, growSecs: 34, sell: 40, thirst: 1.0,
    blurb: 'grows only in wet soil',
    leaf: '#2e7d6b', fruit: '#7e57c2',
  },
  star: {
    name: 'Starroot', seedCost: 14, growSecs: 52, sell: 85, thirst: 0.8,
    blurb: 'slow — orders love it',
    leaf: '#26a69a', fruit: '#ffd54f',
  },
};
const CropKeys = ['bean', 'melon', 'plum', 'star'];

// Growth stage from progress 0..1 (plus the states past ripe).
function growthStage(crop) {
  if (!crop) return 'empty';
  if (crop.wilted) return 'wilted';
  if (crop.progress >= 1) return crop.overripe ? 'overripe' : 'mature';
  if (crop.progress < 0.15) return 'seed';
  if (crop.progress < 0.45) return 'sprout';
  if (crop.progress < 0.8) return 'leafy';
  return 'fruiting';
}

// How fast a crop grows right now, from its bed's moisture.
// Dry soil stalls everything; the moonplum refuses to grow at all
// until the bed is properly wet.
function growthRate(cropKey, moisture) {
  if (moisture <= 4) return 0;
  if (cropKey === 'plum' && moisture < 25) return 0;
  return moisture > 40 ? 1.6 : 1.0;
}
