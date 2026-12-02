// Sunward Plots garden state: twelve beds, a twelve-day season with a
// forecast you can plan around, market orders, and the overnight rules
// that carry soil and crops from one day to the next.
const Season = {
  days: 12,
  dayLength: 50, // seconds of daylight per day

  // The season's weather, fixed in advance and shown on the calendar:
  // plan thirsty crops into the wet days, hardy ones into the dry.
  forecast: ['fair', 'sunny', 'fair', 'rain', 'sunny', 'fair',
             'rain', 'fair', 'sunny', 'fair', 'rain', 'sunny'],
  weatherFx: {
    sunny: { drain: 1.35, label: 'Sunny — soil dries fast' },
    fair:  { drain: 1.0,  label: 'Fair — a kind day' },
    rain:  { drain: 0.7,  label: 'Rain — the beds drink deep' },
  },
};

function makeBed() {
  return { crop: null, moisture: 55, grub: false };
}

function makeGarden() {
  return {
    beds: Array.from({ length: 12 }, makeBed),
    day: 1,
    dayT: Season.dayLength, // daylight left, seconds
    coins: 20,
    canCharges: 6,
    crate: { bean: 0, melon: 0, plum: 0, star: 0 },
    crateOver: { bean: 0, melon: 0, plum: 0, star: 0 }, // overripe pickings, half price
    harvestedTotal: 0,
    ordersDone: 0,
    lifetimeEarned: 0,
    orders: [],
  };
}

// An order: deliver n of a crop (from the crate) for a bonus on top of
// its sale price. Orders are how the season rewards planning — the
// late-season orders ask for starroot, which takes days to grow.
function makeOrder(day, rng) {
  const table = day <= 3
    ? [['bean', 3], ['bean', 4], ['melon', 2]]
    : day <= 7
      ? [['melon', 3], ['plum', 2], ['bean', 5], ['melon', 2]]
      : [['star', 2], ['plum', 3], ['star', 1], ['melon', 4]];
  const [crop, n] = table[Math.floor(rng() * table.length)];
  const bonus = Math.round(n * Crops[crop].sell * 0.6);
  return { crop, n, bonus, id: Math.floor(rng() * 1e9) };
}

function fillOrders(g, rng) {
  while (g.orders.length < 3) g.orders.push(makeOrder(g.day, rng));
}

// If the crate now covers an order, it is delivered at once and pays.
function settleOrders(g, onDeliver) {
  for (const order of [...g.orders]) {
    if (g.crate[order.crop] >= order.n) {
      g.crate[order.crop] -= order.n;
      g.coins += order.bonus;
      g.lifetimeEarned += order.bonus;
      g.ordersDone += 1;
      g.orders = g.orders.filter(o => o !== order);
      onDeliver(order);
    }
  }
  fillOrders(g, Math.random);
}

// Overnight: soil keeps a little over half its moisture (rain tops the
// beds up at dawn), crops grow a touch in the dark, ripe crops left
// standing turn overripe, and the watering can is refilled.
function overnight(g) {
  // g.day is still the day that just ended, so forecast[g.day] is tomorrow.
  const weather = Season.forecast[g.day];
  for (const bed of g.beds) {
    bed.moisture = Math.round(bed.moisture * 0.55);
    if (weather === 'rain') bed.moisture = Math.min(100, bed.moisture + 60);
    if (bed.crop && !bed.crop.wilted) {
      if (bed.crop.progress >= 1) bed.crop.overripe = true;
      else bed.crop.progress = Math.min(1, bed.crop.progress + 0.08);
    }
    bed.grub = false;
  }
  g.canCharges = 6;
  g.dayT = Season.dayLength;
}
