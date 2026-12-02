// Sunward Plots game state: tools in hand, planting, watering,
// harvesting, selling, orders, grubs, and the turning of the days.
(() => {
  const canvas = document.getElementById('garden');
  const ctx = canvas.getContext('2d');

  const view = {
    mode: 'title', time: 0,
    g: makeGarden(),
    tool: 'seed:bean',
    pointer: null, hoverBed: -1,
    particles: [], floaters: [],
    bannerT: 0, message: '', messageT: 0,
  };
  fillOrders(view.g, Math.random);

  const rng = Math.random;

  function say(text) { view.message = text; view.messageT = 3.2; }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2, v = (0.3 + rng() * 0.7) * speed;
      view.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: 1.5 + rng() * 2.2, color, life: 0.6, maxLife: 0.6 });
    }
  }

  function floater(x, y, text, color) {
    view.floaters.push({ x, y, text, color, life: 1.1 });
  }

  function startSeason() {
    view.g = makeGarden();
    fillOrders(view.g, rng);
    view.tool = 'seed:bean';
    view.particles = []; view.floaters = [];
    beginDay();
  }

  function beginDay() {
    view.mode = 'daybanner';
    view.bannerT = 1;
    Sound.dawn();
    // a grub moves in on some mornings, onto a growing crop
    const growing = view.g.beds.map((b, i) => (b.crop && b.crop.progress < 1 && !b.crop.wilted) ? i : -1).filter(i => i >= 0);
    if (growing.length && rng() < 0.4) {
      const i = growing[Math.floor(rng() * growing.length)];
      view.g.beds[i].grub = true;
      say('A grub is munching a crop — click it off before it eats the day’s growth!');
    }
  }

  function endDay() {
    if (view.g.day >= Season.days) {
      view.mode = 'seasonend';
      Sound.harvest();
      return;
    }
    overnight(view.g);
    view.g.day += 1;
    beginDay();
  }

  function plantAt(bed, key) {
    const def = Crops[key];
    if (view.g.coins < def.seedCost) { say('Not enough coins for ' + def.name + ' seed (' + def.seedCost + ').'); return; }
    view.g.coins -= def.seedCost;
    bed.crop = { key, progress: 0, overripe: false, wilted: false, ripeT: 0, wiltT: 0 };
    Sound.plant();
  }

  function waterBed(bed, i) {
    if (view.g.canCharges <= 0) { say('The watering can is empty — refill it at the well.'); return; }
    view.g.canCharges -= 1;
    bed.moisture = Math.min(100, bed.moisture + 45);
    const { x, y } = Render.bedXY(i);
    burst(x + Render.BED.w / 2, y + 26, '#7ec3f2', 14, 130);
    Sound.water();
  }

  function harvestBed(bed, i) {
    const crop = bed.crop;
    const { x, y } = Render.bedXY(i);
    const cx = x + Render.BED.w / 2, cy = y + Render.BED.h / 2;
    if (crop.wilted) {
      bed.crop = null;
      floater(cx, cy - 20, 'cleared', '#8d8577');
      Sound.shoo();
      return;
    }
    if (crop.overripe) view.g.crateOver[crop.key] += 1; else view.g.crate[crop.key] += 1;
    view.g.harvestedTotal += 1;
    burst(cx, cy, Crops[crop.key].fruit, 16, 150);
    floater(cx, cy - 26, '+1 ' + Crops[crop.key].name, '#2f6b26');
    bed.crop = null;
    Sound.harvest();
    settleOrders(view.g, (order) => {
      floater(560, 520, 'ORDER FILLED! +' + order.bonus + ' coins', '#b57e00');
      burst(560, 520, '#ffd54f', 22, 170);
      Sound.coin();
    });
  }

  function clickBed(i) {
    const bed = view.g.beds[i];
    if (bed.grub) {
      bed.grub = false;
      const { x, y } = Render.bedXY(i);
      floater(x + Render.BED.w / 2, y + 20, 'shooed!', '#7a5c22');
      Sound.shoo();
      return;
    }
    if (!bed.crop) {
      if (view.tool.startsWith('seed:')) plantAt(bed, view.tool.slice(5));
      else if (view.tool === 'can') waterBed(bed, i);
      else say('Choose a seed, then click a bed to sow it.');
      return;
    }
    const stage = growthStage(bed.crop);
    if (stage === 'mature' || stage === 'overripe' || stage === 'wilted') { harvestBed(bed, i); return; }
    if (view.tool === 'can') { waterBed(bed, i); return; }
    say(bed.moisture < 25
      ? Crops[bed.crop.key].name + ' is thirsty — dry soil stalls its growth.'
      : Crops[bed.crop.key].name + ' is growing (' + Math.round(bed.crop.progress * 100) + '%). Water speeds it up.');
  }

  function sellCrate() {
    let total = 0;
    for (const key of CropKeys) {
      total += view.g.crate[key] * Crops[key].sell;
      total += view.g.crateOver[key] * Math.ceil(Crops[key].sell / 2);
    }
    if (total <= 0) { say('The crate is empty — harvest something ripe first.'); return; }
    view.g.coins += total;
    view.g.lifetimeEarned += total;
    for (const key of CropKeys) { view.g.crate[key] = 0; view.g.crateOver[key] = 0; }
    floater(238, 560, '+' + total + ' coins', '#b57e00');
    burst(238, 560, '#ffd54f', 18, 140);
    Sound.coin();
  }

  function update(dt) {
    const g = view.g;
    const drainFx = Season.weatherFx[Season.forecast[g.day - 1]].drain;
    g.dayT -= dt;
    if (g.dayT <= 0) { endDay(); return; }
    for (const bed of g.beds) {
      const thirst = bed.crop ? Crops[bed.crop.key].thirst : 0.4;
      bed.moisture = Math.max(0, bed.moisture - dt * 1.05 * drainFx * thirst);
      const crop = bed.crop;
      if (!crop || crop.wilted) continue;
      if (crop.progress < 1) {
        if (!bed.grub) crop.progress = Math.min(1, crop.progress + dt * growthRate(crop.key, bed.moisture) / Crops[crop.key].growSecs);
      } else if (!crop.overripe) {
        crop.ripeT += dt;
        if (crop.ripeT > 12) { crop.overripe = true; }
      } else {
        crop.wiltT += dt;
        if (crop.wiltT > 14) { crop.wilted = true; Sound.wilt(); say('A crop left standing too long has wilted — click to clear the bed.'); }
      }
    }
  }

  function updateFx(dt) {
    for (const p of view.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;
    }
    view.particles = view.particles.filter(p => p.life > 0);
    for (const f of view.floaters) { f.y -= 30 * dt; f.life -= dt * 0.8; }
    view.floaters = view.floaters.filter(f => f.life > 0);
    if (view.messageT > 0) { view.messageT -= dt; if (view.messageT <= 0) view.message = ''; }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    view.time += dt;
    if (view.mode === 'play') { update(dt); updateFx(dt); }
    else if (view.mode === 'daybanner') {
      view.bannerT -= dt / 1.6;
      updateFx(dt);
      if (view.bannerT <= 0) view.mode = 'play';
    } else {
      updateFx(dt);
    }
    Render.draw(ctx, view);
    requestAnimationFrame(frame);
  }

  // ---------- input ----------
  function canvasPoint(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }

  function bedAt(p) {
    for (let i = 0; i < 12; i++) {
      const { x, y } = Render.bedXY(i);
      if (p.x >= x && p.x <= x + Render.BED.w && p.y >= y && p.y <= y + Render.BED.h) return i;
    }
    return -1;
  }

  canvas.addEventListener('mousemove', e => {
    view.pointer = canvasPoint(e);
    view.hoverBed = view.mode === 'play' ? bedAt(view.pointer) : -1;
  });

  canvas.addEventListener('mousedown', e => {
    Sound.unlock();
    const p = canvasPoint(e);
    view.pointer = p;
    if (view.mode === 'title') { startSeason(); return; }
    if (view.mode === 'seasonend') { startSeason(); return; }
    if (view.mode !== 'play') return;
    // toolbar: seed cards, can, glove, well, end day
    if (p.x >= 12 && p.x <= 146) {
      let y = 134;
      for (let i = 0; i < 4; i++) {
        if (p.y >= y && p.y <= y + 46) { view.tool = 'seed:' + CropKeys[i]; return; }
        y += 52;
      }
      if (p.y >= y && p.y <= y + 46) { view.tool = 'can'; return; }
      y += 52;
      if (p.y >= y && p.y <= y + 46) { view.tool = 'glove'; return; }
      y += 58;
      if (p.y >= y && p.y <= y + 34) {
        view.g.canCharges = 6; Sound.refill();
        floater(79, y - 6, 'can refilled', '#3d6d99');
        return;
      }
      y += 42;
      if (p.y >= y && p.y <= y + 40) { endDay(); return; }
    }
    // sell crate button
    if (p.x >= 174 && p.x <= 302 && p.y >= 578 && p.y <= 602) { sellCrate(); return; }
    const i = bedAt(p);
    if (i >= 0) clickBed(i);
  });

  window.addEventListener('keydown', e => {
    if (view.mode === 'title' && e.code === 'Enter') { Sound.unlock(); startSeason(); return; }
    if (view.mode === 'seasonend' && e.code === 'KeyR') { startSeason(); return; }
    if (view.mode !== 'play') return;
    if (e.code.startsWith('Digit')) {
      const n = Number(e.code.slice(5));
      if (n >= 1 && n <= 4) view.tool = 'seed:' + CropKeys[n - 1];
    }
    else if (e.code === 'KeyW') view.tool = 'can';
    else if (e.code === 'KeyH') view.tool = 'glove';
    else if (e.code === 'KeyS') sellCrate();
    else if (e.code === 'KeyE') endDay();
    else if (e.code === 'KeyM') Sound.toggleMute();
  });

  // Demo hooks: the maker's screenshot script stages real states
  // through these, so every screenshot is a true render of this code.
  window.Sunward = {
    demo(day, coins) {
      view.g = makeGarden();
      const g = view.g;
      g.day = day; g.coins = coins; g.dayT = 31;
      g.lifetimeEarned = 236; g.harvestedTotal = 21; g.ordersDone = 2;
      const plant = (i, key, progress, moisture, extra = {}) => {
        g.beds[i].crop = { key, progress, overripe: false, wilted: false, ripeT: 0, wiltT: 0, ...extra };
        g.beds[i].moisture = moisture;
      };
      plant(0, 'bean', 1, 62);
      plant(1, 'melon', 0.85, 74);
      plant(2, 'plum', 0.5, 88);
      plant(3, 'star', 0.06, 45);
      plant(4, 'melon', 0.3, 18);
      plant(5, 'star', 1, 55);
      plant(6, 'bean', 0.62, 70);
      plant(7, 'plum', 0.92, 81);
      g.beds[8].moisture = 22;
      plant(9, 'melon', 1, 40, { overripe: true });
      plant(10, 'bean', 0.18, 66);
      g.beds[11].moisture = 58;
      g.beds[4].grub = true;
      g.crate = { bean: 2, melon: 1, plum: 0, star: 1 };
      g.orders = [
        { crop: 'melon', n: 3, bonus: 32, id: 1 },
        { crop: 'star', n: 2, bonus: 102, id: 2 },
        { crop: 'bean', n: 4, bonus: 17, id: 3 },
      ];
      g.canCharges = 4;
      view.tool = 'can';
      view.pointer = { x: 560, y: 300 };
      view.mode = 'play';
    },
    seasonEnd() {
      view.g = makeGarden();
      const g = view.g;
      g.day = 12; g.coins = 486; g.lifetimeEarned = 812;
      g.harvestedTotal = 63; g.ordersDone = 7;
      view.mode = 'seasonend';
    },
    view,
  };

  requestAnimationFrame(frame);
})();
