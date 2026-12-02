// Sunward Plots rendering: a sunlit garden on one canvas — cream
// panels, rich soil beds as the hero, and every crop drawn distinctly
// at every stage so growth reads at a glance.
const Render = (() => {
  const W = 960, H = 720;
  const BED = { x: 158, y: 108, w: 152, h: 112, gap: 12, cols: 4 };
  const bedXY = (i) => ({
    x: BED.x + (i % BED.cols) * (BED.w + BED.gap),
    y: BED.y + Math.floor(i / BED.cols) * (BED.h + BED.gap),
  });

  function panel(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  }

  function drawBackground(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#8fce62'); g.addColorStop(1, '#69a844');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // mown stripes
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 6; i++) ctx.fillRect(i * 172, 0, 86, H);
    // a few soft flowers in the grass margins
    ctx.fillStyle = 'rgba(255,240,170,0.8)';
    for (const [x, y] of [[30, 660], [70, 690], [900, 668], [862, 694], [500, 700], [420, 692]]) {
      ctx.beginPath(); ctx.arc(x, y, 3, 0, 6.2832); ctx.fill();
    }
  }

  function drawCalendar(ctx, v) {
    const x0 = 566, y = 18;
    ctx.fillStyle = '#6d4c1e';
    ctx.font = '700 12px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('THE LONG SPRING — SEASON CALENDAR', x0, y + 2);
    for (let d = 1; d <= Season.days; d++) {
      const x = x0 + (d - 1) * 32, yy = y + 10;
      const isToday = d === v.g.day, isPast = d < v.g.day;
      ctx.fillStyle = isToday ? '#ffd54f' : isPast ? '#cdbb96' : '#fff7e0';
      ctx.strokeStyle = isToday ? '#8a5a2b' : 'rgba(109,76,30,0.5)';
      ctx.lineWidth = isToday ? 2.5 : 1;
      ctx.beginPath(); ctx.roundRect(x, yy, 28, 30, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4a3512';
      ctx.font = '700 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(d), x + 14, yy + 14);
      const w = Season.forecast[d - 1];
      ctx.fillStyle = w === 'rain' ? '#3d7bd6' : w === 'sunny' ? '#f09c00' : '#7cb342';
      ctx.beginPath(); ctx.arc(x + 14, yy + 23, 3.4, 0, 6.2832); ctx.fill();
      if (isPast) {
        ctx.strokeStyle = 'rgba(90,60,20,0.65)';
        ctx.beginPath(); ctx.moveTo(x + 6, yy + 8); ctx.lineTo(x + 12, yy + 14); ctx.lineTo(x + 23, yy + 4); ctx.stroke();
      }
    }
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = '#6d4c1e';
    ctx.textAlign = 'left';
    ctx.fillText('dot = the day’s weather: amber dry · green fair · blue rain', x0, y + 56);
  }

  function drawTopBar(ctx, v) {
    panel(ctx, 10, 8, 940, 88, '#fdf3d8');
    // day + weather, left
    ctx.fillStyle = '#4a3512';
    ctx.font = '700 25px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Day ' + v.g.day + ' of ' + Season.days, 26, 44);
    ctx.font = 'italic 14.5px Georgia, serif';
    ctx.fillStyle = '#7a5c22';
    ctx.fillText(Season.weatherFx[Season.forecast[v.g.day - 1]].label, 26, 68);
    // the sun's arc: daylight left
    const frac = Math.max(0, v.g.dayT / Season.dayLength);
    ctx.strokeStyle = '#d9b96a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(222, 84, 30, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffb300';
    const sa = Math.PI + (1 - frac) * Math.PI;
    ctx.beginPath(); ctx.arc(222 + Math.cos(sa) * 30, 84 + Math.sin(sa) * 30, 7, 0, 6.2832); ctx.fill();
    // coins, centre
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4a3512';
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText('PURSE', 330, 32);
    ctx.font = '800 32px Georgia, serif';
    ctx.fillStyle = '#b57e00';
    ctx.fillText(v.g.coins + ' coins', 330, 66);
    ctx.font = 'italic 12.5px Georgia, serif';
    ctx.fillStyle = '#7a5c22';
    ctx.fillText('earned this season: ' + v.g.lifetimeEarned, 330, 86);
    drawCalendar(ctx, v);
  }

  function toolCard(ctx, x, y, w, h, selected, title, sub) {
    ctx.fillStyle = selected ? '#ffe9a8' : '#fdf3d8';
    ctx.strokeStyle = selected ? '#b57e00' : '#8a5a2b';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4a3512';
    ctx.font = '700 13.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 34, y + 21);
    ctx.font = '11.5px Georgia, serif';
    ctx.fillStyle = '#7a5c22';
    ctx.fillText(sub, x + 34, y + 38);
  }

  function drawSeedIcon(ctx, key, x, y, s) {
    const c = Crops[key];
    ctx.fillStyle = c.fruit;
    ctx.strokeStyle = 'rgba(74,53,18,0.6)';
    ctx.lineWidth = 1;
    if (key === 'bean') { ctx.beginPath(); ctx.ellipse(x, y, s * 0.55, s * 0.34, 0.5, 0, 6.2832); ctx.fill(); ctx.stroke(); }
    else if (key === 'melon') { ctx.beginPath(); ctx.arc(x, y, s * 0.55, 0, 6.2832); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(120,70,0,0.55)'; ctx.beginPath(); ctx.arc(x, y, s * 0.34, 0, 6.2832); ctx.stroke(); }
    else if (key === 'plum') { ctx.beginPath(); ctx.arc(x, y, s * 0.5, 0, 6.2832); ctx.fill(); ctx.stroke(); ctx.fillStyle = c.leaf; ctx.fillRect(x - 1, y - s * 0.75, 2.5, s * 0.3); }
    else { // star: a little star
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.3 : s * 0.62;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }

  function drawToolbar(ctx, v) {
    ctx.fillStyle = '#4a3512';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('IN HAND', 16, 126);
    let y = 134;
    CropKeys.forEach((key, i) => {
      const c = Crops[key];
      toolCard(ctx, 12, y, 134, 46, v.tool === 'seed:' + key, c.name, '');
      drawSeedIcon(ctx, key, 29, y + 23, 15);
      ctx.fillStyle = '#7a5c22';
      ctx.font = '11.5px Georgia, serif';
      ctx.fillText('seed ' + c.seedCost + ' · ' + c.growSecs + 's · sells ' + c.sell, 46, y + 38);
      ctx.fillStyle = '#a8894a';
      ctx.font = '700 11px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(i + 1), 140, y + 16);
      ctx.textAlign = 'left';
      y += 52;
    });
    // watering can card
    toolCard(ctx, 12, y, 134, 46, v.tool === 'can', 'Watering can', '');
    drawCan(ctx, 29, y + 24, 1);
    ctx.fillStyle = '#7a5c22';
    ctx.font = '11.5px Georgia, serif';
    let pips = '';
    for (let i = 0; i < 6; i++) pips += i < v.g.canCharges ? '●' : '○';
    ctx.fillText(pips + '  (W)', 46, y + 38);
    y += 52;
    // glove card
    toolCard(ctx, 12, y, 134, 46, v.tool === 'glove', 'Harvest glove', '');
    ctx.font = '16px serif';
    ctx.fillText('🧤', 20, y + 29);
    ctx.fillStyle = '#7a5c22';
    ctx.font = '11.5px Georgia, serif';
    ctx.fillText('pick ripe crops (H)', 46, y + 38);
    y += 58;
    // well + end day buttons
    ctx.fillStyle = '#7fb2d9';
    ctx.strokeStyle = '#3d6d99'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(12, y, 134, 34, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#123c5e';
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⛲ REFILL AT WELL', 79, y + 22);
    y += 42;
    ctx.fillStyle = '#8a5a2b';
    ctx.strokeStyle = '#5d3a1a';
    ctx.beginPath(); ctx.roundRect(12, y, 134, 40, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '800 15px Georgia, serif';
    ctx.fillText('END DAY (E)', 79, y + 26);
    ctx.textAlign = 'left';
  }

  function drawCan(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = '#5b8fd6';
    ctx.strokeStyle = '#2c4f7c'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(-9, -6, 17, 13, 3); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(15, -8); ctx.lineTo(17, -5); ctx.lineTo(10, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-2, -9, 5, Math.PI, 0); ctx.stroke();
    ctx.restore();
  }

  function leaf(ctx, x, y, r, angle, color) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, -r, r * 0.55, r, 0, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  function drawPlant(ctx, bed, cx, cy, t) {
    const crop = bed.crop;
    if (!crop) return;
    const def = Crops[crop.key];
    const stage = growthStage(crop);
    const sway = Math.sin(t * 1.6 + cx) * 2;
    ctx.save();
    ctx.translate(cx, cy);
    if (stage === 'wilted') {
      ctx.strokeStyle = '#8d8577'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(4, 0, 10, -8); ctx.stroke();
      leaf(ctx, -6, 2, 7, 1.9, '#9a927f'); leaf(ctx, 8, 6, 6, 2.4, '#8d8577');
      ctx.restore(); return;
    }
    if (stage === 'seed') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(0, 14, 16, 5, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#3e2712';
      for (const dx of [-7, 0, 7]) { ctx.beginPath(); ctx.arc(dx, 12, 2.4, 0, 6.2832); ctx.fill(); }
      ctx.restore(); return;
    }
    const h = stage === 'sprout' ? 14 : stage === 'leafy' ? 30 : 40;
    ctx.strokeStyle = '#2f7a33'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(sway, 0, sway * 1.4, 16 - h); ctx.stroke();
    const topX = sway * 1.4, topY = 16 - h;
    if (crop.key === 'bean') {
      // trellis poles + curling vine + pods
      ctx.strokeStyle = '#9c6b30'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-16, 18); ctx.lineTo(-16, -26); ctx.moveTo(16, 18); ctx.lineTo(16, -26); ctx.moveTo(-16, -24); ctx.lineTo(16, -24); ctx.stroke();
      leaf(ctx, topX - 6, topY + 6, 8, -0.7, def.leaf); leaf(ctx, topX + 7, topY + 2, 7, 0.8, def.leaf);
      if (stage !== 'sprout') { leaf(ctx, -8, -6, 8, -1.1, def.leaf); leaf(ctx, 9, -12, 8, 1.1, def.leaf); }
      if (stage === 'fruiting' || stage === 'mature' || stage === 'overripe') {
        ctx.fillStyle = stage === 'overripe' ? '#a8a04a' : def.fruit;
        for (const [px, py] of [[-11, -14], [2, -20], [12, -8]]) {
          ctx.beginPath(); ctx.ellipse(px, py, 3.4, 7.5, 0.4, 0, 6.2832); ctx.fill();
        }
      }
    } else if (crop.key === 'melon') {
      leaf(ctx, -14, 10, 11, -1.2, def.leaf); leaf(ctx, 14, 10, 11, 1.2, def.leaf);
      if (stage !== 'sprout') { leaf(ctx, -6, 0, 12, -0.4, def.leaf); leaf(ctx, 8, -2, 12, 0.5, def.leaf); leaf(ctx, topX, topY, 9, 0, def.leaf); }
      if (stage === 'fruiting' || stage === 'mature' || stage === 'overripe') {
        const r = stage === 'fruiting' ? 7 : 11;
        ctx.fillStyle = stage === 'overripe' ? '#c9a227' : def.fruit;
        ctx.beginPath(); ctx.arc(6, 10, r, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = 'rgba(120,70,0,0.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(6, 10, r * 0.62, 0, 6.2832); ctx.stroke();
      }
    } else if (crop.key === 'plum') {
      if (stage !== 'sprout') {
        ctx.fillStyle = def.leaf;
        ctx.beginPath(); ctx.arc(topX, topY - 2, stage === 'leafy' ? 15 : 19, 0, 6.2832); ctx.fill();
        ctx.beginPath(); ctx.arc(topX - 13, topY + 5, 11, 0, 6.2832); ctx.fill();
        ctx.beginPath(); ctx.arc(topX + 13, topY + 5, 11, 0, 6.2832); ctx.fill();
      }
      leaf(ctx, topX - 5, topY + 8, 7, -0.8, def.leaf);
      if (stage === 'fruiting' || stage === 'mature' || stage === 'overripe') {
        ctx.fillStyle = stage === 'overripe' ? '#5e4a7a' : def.fruit;
        for (const [px, py] of [[-10, -8], [4, -14], [12, -2], [-2, -2]]) {
          ctx.beginPath(); ctx.arc(topX + px, topY + py, 4.6, 0, 6.2832); ctx.fill();
        }
      }
    } else { // starroot: teal star leaves, golden star fruit
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
        leaf(ctx, Math.cos(a) * 9, 6 + Math.sin(a) * 7, stage === 'sprout' ? 6 : 9.5, a + Math.PI / 2, def.leaf);
      }
      if (stage === 'fruiting' || stage === 'mature' || stage === 'overripe') {
        ctx.fillStyle = stage === 'overripe' ? '#c9a227' : def.fruit;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4 : 10;
          const px = topX + Math.cos(a) * r, py = topY - 4 + Math.sin(a) * r;
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
    if (stage === 'mature') {
      // ripe glow + sparkle so readiness reads instantly
      ctx.save();
      ctx.strokeStyle = `rgba(255,215,80,${0.65 + 0.3 * Math.sin(t * 5 + cx)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy - 4, 30, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }
  }

  function drawBeds(ctx, v) {
    v.g.beds.forEach((bed, i) => {
      const { x, y } = bedXY(i);
      const wet = bed.moisture / 100;
      // soil: dry is pale tan, wet is deep brown
      const soil = `rgb(${Math.round(138 - 45 * wet)},${Math.round(90 - 34 * wet)},${Math.round(48 - 18 * wet)})`;
      ctx.fillStyle = soil;
      ctx.strokeStyle = '#5d3a1a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x, y, BED.w, BED.h, 9); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 2;
      for (let r = 1; r <= 3; r++) {
        ctx.beginPath(); ctx.moveTo(x + 10, y + r * 27); ctx.lineTo(x + BED.w - 10, y + r * 27); ctx.stroke();
      }
      if (v.hoverBed === i) {
        ctx.strokeStyle = 'rgba(255,240,170,0.9)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(x - 2, y - 2, BED.w + 4, BED.h + 4, 10); ctx.stroke();
      }
      drawPlant(ctx, bed, x + BED.w / 2, y + BED.h / 2 - 4, v.time);
      // moisture bar
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(x + 10, y + BED.h - 14, BED.w - 20, 6);
      ctx.fillStyle = bed.moisture < 25 ? '#e05252' : '#4da3e0';
      ctx.fillRect(x + 10, y + BED.h - 14, (BED.w - 20) * wet, 6);
      if (bed.crop && growthStage(bed.crop) === 'mature') {
        ctx.fillStyle = '#ffd54f';
        ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 1;
        const label = 'READY';
        ctx.font = '800 11px Georgia, serif';
        const tw = ctx.measureText(label).width + 12;
        ctx.beginPath(); ctx.roundRect(x + BED.w / 2 - tw / 2, y + 6, tw, 16, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4a3512'; ctx.textAlign = 'center';
        ctx.fillText(label, x + BED.w / 2, y + 18);
        ctx.textAlign = 'left';
      } else if (bed.crop && bed.moisture < 25 && !bed.crop.wilted) {
        ctx.font = '15px serif';
        ctx.fillText('💧', x + BED.w - 24, y + 22);
      }
      if (bed.grub) {
        ctx.font = '17px serif';
        ctx.fillText('🐛', x + BED.w / 2 + 12 + Math.sin(v.time * 7 + i) * 3, y + 34);
      }
    });
  }

  function drawBottomPanel(ctx, v) {
    panel(ctx, 158, 482, 792, 128, '#fdf3d8');
    // crate
    ctx.fillStyle = '#4a3512';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('HARVEST CRATE', 174, 508);
    let cx = 174;
    let crateValue = 0;
    for (const key of CropKeys) {
      const n = v.g.crate[key] + v.g.crateOver[key];
      crateValue += v.g.crate[key] * Crops[key].sell + v.g.crateOver[key] * Math.ceil(Crops[key].sell / 2);
      drawSeedIcon(ctx, key, cx + 12, 536, 17);
      ctx.fillStyle = '#4a3512';
      ctx.font = '700 16px Georgia, serif';
      ctx.fillText('× ' + n, cx + 26, 542);
      cx += 76;
    }
    ctx.font = '12.5px Georgia, serif';
    ctx.fillStyle = '#7a5c22';
    ctx.fillText('crate sells for ' + crateValue + ' coins', 174, 570);
    ctx.fillStyle = crateValue > 0 ? '#4c9a3f' : '#b8a888';
    ctx.strokeStyle = '#2f6b26'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(174, 578, 128, 24, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('SELL CRATE (S)', 238, 594);
    ctx.textAlign = 'left';
    // orders
    ctx.fillStyle = '#4a3512';
    ctx.font = '700 14px Georgia, serif';
    ctx.fillText('MARKET ORDERS — deliver from the crate for a bonus', 486, 508);
    v.g.orders.forEach((order, i) => {
      const y = 532 + i * 26;
      drawSeedIcon(ctx, order.crop, 498, y - 4, 12);
      ctx.fillStyle = '#4a3512';
      ctx.font = '13.5px Georgia, serif';
      ctx.fillText(order.n + ' × ' + Crops[order.crop].name, 516, y + 1);
      // progress pips
      for (let p = 0; p < order.n; p++) {
        ctx.fillStyle = p < v.g.crate[order.crop] ? '#4c9a3f' : 'rgba(109,76,30,0.25)';
        ctx.beginPath(); ctx.arc(660 + p * 15, y - 3, 5, 0, 6.2832); ctx.fill();
      }
      ctx.fillStyle = '#b57e00';
      ctx.font = '700 13.5px Georgia, serif';
      ctx.fillText('bonus +' + order.bonus, 800, y + 1);
    });
  }

  function drawFloaters(ctx, v) {
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    for (const f of v.floaters) {
      ctx.fillStyle = f.color;
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    for (const p of v.particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawHeldTool(ctx, v) {
    if (!v.pointer || v.mode !== 'play') return;
    const { x, y } = v.pointer;
    if (v.tool === 'can') drawCan(ctx, x + 16, y + 14, 1.55);
    else if (v.tool === 'glove') { ctx.font = '20px serif'; ctx.fillText('🧤', x + 2, y + 22); }
    else if (v.tool.startsWith('seed:')) drawSeedIcon(ctx, v.tool.slice(5), x + 10, y + 12, 15);
  }

  function overlayTitle(ctx, v) {
    ctx.fillStyle = 'rgba(38,54,20,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '800 62px Georgia, serif';
    ctx.shadowColor = 'rgba(255,190,60,0.7)'; ctx.shadowBlur = 24;
    ctx.fillText('SUNWARD PLOTS', W / 2, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fdf3d8';
    ctx.font = '19px Georgia, serif';
    ctx.fillText('One spring, twelve days, twelve beds. The calendar shows the weather ahead —', W / 2, 252);
    ctx.fillText('sow thirsty melons into the wet days and a starroot early enough to fruit.', W / 2, 280);
    ctx.fillText('Water faithfully: dry soil stalls growth, and the moonplum refuses a dry bed.', W / 2, 308);
    ctx.fillStyle = '#ffd54f';
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText('Fill market orders for bonuses. Sell the crate. End rich by the last sunset.', W / 2, 352);
    if (Math.sin(v.time * 4) > -0.2) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 23px Georgia, serif';
      ctx.fillText('CLICK OR PRESS ENTER TO OPEN THE GATE', W / 2, 448);
    }
    ctx.fillStyle = '#cfe0b8';
    ctx.font = '15px Georgia, serif';
    ctx.fillText('Keys 1–4 seeds · W watering can · H harvest glove · S sell crate · E end day', W / 2, 492);
  }

  function overlayDayBanner(ctx, v) {
    ctx.fillStyle = `rgba(30,40,16,${0.55 * v.bannerT})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = Math.min(1, v.bannerT * 1.4);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '800 52px Georgia, serif';
    ctx.fillText('DAY ' + v.g.day, W / 2, H / 2 - 10);
    ctx.fillStyle = '#fdf3d8';
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillText(Season.weatherFx[Season.forecast[v.g.day - 1]].label, W / 2, H / 2 + 30);
    ctx.globalAlpha = 1;
  }

  function overlaySeasonEnd(ctx, v) {
    ctx.fillStyle = 'rgba(38,54,20,0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '800 54px Georgia, serif';
    ctx.shadowColor = 'rgba(255,190,60,0.7)'; ctx.shadowBlur = 22;
    ctx.fillText('SEASON COMPLETE', W / 2, 216);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fdf3d8';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText('Final purse: ' + v.g.coins + ' coins', W / 2, 292);
    ctx.font = '19px Georgia, serif';
    ctx.fillText('Earned across the season: ' + v.g.lifetimeEarned + ' coins', W / 2, 336);
    ctx.fillText('Crops harvested: ' + v.g.harvestedTotal + ' · Market orders filled: ' + v.g.ordersDone, W / 2, 372);
    ctx.fillStyle = '#ffd54f';
    ctx.font = 'italic 700 21px Georgia, serif';
    const verdict = v.g.lifetimeEarned >= 700 ? 'A season the whole valley talks about.'
      : v.g.lifetimeEarned >= 420 ? 'A fine, full barn and a heavier purse.'
      : v.g.lifetimeEarned >= 220 ? 'The garden fed you — next spring, feed the market too.'
      : 'A lean season. The soil remembers every dry day.';
    ctx.fillText(verdict, W / 2, 424);
    if (Math.sin(v.time * 4) > -0.2) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 21px Georgia, serif';
      ctx.fillText('PRESS R OR CLICK FOR A NEW SPRING', W / 2, 492);
    }
  }

  function draw(ctx, v) {
    drawBackground(ctx);
    drawBeds(ctx, v);
    drawToolbar(ctx, v);
    drawTopBar(ctx, v);
    drawBottomPanel(ctx, v);
    drawFloaters(ctx, v);
    drawHeldTool(ctx, v);
    if (v.message) {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(38,54,20,0.75)';
      ctx.font = '600 15px Georgia, serif';
      const tw2 = ctx.measureText(v.message).width + 34;
      ctx.beginPath(); ctx.roundRect(W / 2 - tw2 / 2, 648, tw2, 30, 15); ctx.fill();
      ctx.fillStyle = '#fdf3d8';
      ctx.fillText(v.message, W / 2, 668);
      ctx.textAlign = 'left';
    }
    if (v.mode === 'title') overlayTitle(ctx, v);
    if (v.mode === 'daybanner') overlayDayBanner(ctx, v);
    if (v.mode === 'seasonend') overlaySeasonEnd(ctx, v);
  }

  return { draw, bedXY, BED };
})();
