// 四季菜圃 · 晨光小院 — 启动与主循环。
// 一天循环：白天种/浇/收 → 日落结算 → 下一天；28 天攒够 500 金币修好温室。
// 动画全部按帧计数推进，不读墙钟；截图模式跑满 12 帧后定格，画面确定。

import {
  W, H, TOP_BAR, BOTTOM_BAR, TOOLBAR, GARDEN, WELL_STRIP,
  BED_W, BED_H, BED_GAP_X, BED_GAP_Y, PATH_H,
  TOTAL_DAYS, GOAL_COINS, CAN_CAPACITY, COMPOST_COST,
} from './config.js';
import { CROPS, cropById, sellPriceFor } from './crops.js';
import { seasonForDay, WEATHER } from './calendar.js';
import {
  bedStage, plantBed, waterBed, harvestBed, compostBed, endDayBed, rainSoak,
} from './garden.js';
import { buySeed, addHarvest, sellBasket, basketCount } from './inventory.js';
import { sfx } from './audio.js';
import { spawnWater, spawnCoins, spawnStars, updateParticles } from './particles.js';
import { createRun, weatherToday } from './save.js';
import { attachInput, TOOL_KEYS } from './input.js';
import { render, bedRect } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10);
const state = createRun(seed);
const shot = params.get('shot');
if (shot) {
  state.shot = shot;
  applyShot(state, shot);
}

// 每天的害虫与蜜蜂：用 (seed, day) 的确定性哈希决定，不用 Math.random
function dayHash(a, b) {
  let h = (Math.imul(seed ^ 0x9e3779b9, 2654435761) ^ Math.imul(a + 1, 40503) ^ Math.imul(b + 7, 889523)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function setMessage(text) {
  state.message = text;
  state.messageT = 240;
}

function gardenerToBed(i) {
  const r = bedRect(i);
  const g = state.gardener;
  g.tx = r.x + r.w / 2;
  g.ty = i < 3 ? 232 : 388;
  g.facing = g.x <= g.tx ? 1 : -1;
}

function canTip() {
  const g = state.gardener;
  return { x: g.x + g.facing * 46, y: g.y - 56 };
}

// ---------- 一天结束与新的一天 ----------

function endDay() {
  if (state.phase !== 'day') return;
  const season = seasonForDay(state.day);
  const result = sellBasket(state.inv, season.id);
  for (const bed of state.beds) endDayBed(bed);
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.phase = 'over';
    state.won = state.inv.earned >= GOAL_COINS;
    if (state.won) sfx.coin(state.audio);
    return;
  }
  const nextWeather = weatherToday(state);
  if (nextWeather === 'rain') rainSoak(state.beds);
  // 害虫：约 25% 的日子随机一块有作物的床长虫
  const h = dayHash(state.day, 3);
  if (h < 0.25) {
    const withCrop = state.beds.map((b, i) => (b.crop ? i : -1)).filter((i) => i >= 0);
    if (withCrop.length) {
      const pick = withCrop[Math.floor(dayHash(state.day, 11) * withCrop.length)];
      state.beds[pick].pest = true;
    }
  }
  // 蜜蜂：有成熟向日葵就飞来一只（最多 3 只）
  const sunny = state.beds.filter((b) => b.crop && b.crop.id === 'sunflower' && bedStage(b, season.id) === 4);
  if (sunny.length && state.bees.length < 3) {
    const r = bedRect(state.beds.indexOf(sunny[0]));
    state.bees.push({ x: r.x + r.w / 2, y: r.y + 30, phase: dayHash(state.day, 23) * 6 });
  }
  state.settle = {
    lines: result.lines,
    total: result.total,
    weatherNote: `明天：${WEATHER[nextWeather].name} · ${WEATHER[nextWeather].note}`,
  };
  state.phase = 'settle';
  if (result.total > 0) sfx.coin(state.audio);
}

function nextDay() {
  state.phase = 'day';
  state.settle = null;
  const w = WEATHER[weatherToday(state)];
  setMessage(`第 ${state.day} 天 · ${w.name}：${w.note}`);
}

// ---------- 点击 ----------

function hitBed(x, y) {
  for (let i = 0; i < 6; i++) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function hitToolbar(x, y) {
  if (x < TOOLBAR.x || x > TOOLBAR.x + TOOLBAR.w) return -1;
  for (let i = 0; i < 4; i++) {
    const ty = TOOLBAR.y + 10 + i * 76;
    if (y >= ty && y <= ty + 64) return i;
  }
  return -1;
}

function hitSeedSlot(x, y) {
  if (y < BOTTOM_BAR.y + 10 || y > BOTTOM_BAR.y + 76) return -1;
  let sx = 66;
  for (let i = 0; i < CROPS.length; i++) {
    if (x >= sx && x <= sx + 96) return i;
    sx += 104;
  }
  return -1;
}

function onClick(x, y) {
  // 标题 / 结算 / 结束面板
  if (state.phase === 'title') {
    state.phase = 'day';
    setMessage('第 1 天 · 春季：先播几颗萝卜，1 天就熟！');
    sfx.click(state.audio);
    return;
  }
  if (state.phase === 'settle') {
    if (y >= 352 && y <= 400 && x >= 540 && x <= 740) {
      if (state.day > TOTAL_DAYS) { state.phase = 'over'; return; }
      nextDay();
      sfx.click(state.audio);
    }
    return;
  }
  if (state.phase === 'over') {
    if (y >= 352 && y <= 400 && x >= 540 && x <= 740) location.reload();
    return;
  }
  // 顶栏静音
  if (y < TOP_BAR.h && x > 1180) {
    state.audio.muted = !state.audio.muted;
    sfx.click(state.audio);
    return;
  }
  // 工具栏
  const toolIdx = hitToolbar(x, y);
  if (toolIdx >= 0) {
    state.tool = ['seed', 'water', 'glove', 'compost'][toolIdx];
    sfx.click(state.audio);
    return;
  }
  // 种子槽：点已选中的再买一颗，点别的切换选择
  const slot = hitSeedSlot(x, y);
  if (slot >= 0) {
    const crop = CROPS[slot];
    if (state.tool === 'seed' && state.selectedSeed === crop.id) {
      if (buySeed(state.inv, crop.id)) {
        sfx.coin(state.audio);
        setMessage(`买了 1 颗${crop.name}种子（${crop.seedPrice}金币）`);
      } else {
        sfx.error(state.audio);
        setMessage('金币不够买种子，先卖点菜吧！');
      }
    } else {
      state.tool = 'seed';
      state.selectedSeed = crop.id;
      sfx.click(state.audio);
      setMessage(`${crop.name}：${crop.blurb}，种子 ${crop.seedPrice}金币`);
    }
    return;
  }
  // 水井：补满水壶
  if (x >= WELL_STRIP.x && x <= WELL_STRIP.x + WELL_STRIP.w && y >= WELL_STRIP.y && y <= WELL_STRIP.y + WELL_STRIP.h) {
    if (state.can < CAN_CAPACITY) {
      state.can = CAN_CAPACITY;
      sfx.water(state.audio);
      setMessage('水壶在井边补满了！');
    } else {
      setMessage('水壶已经是满的。');
    }
    return;
  }
  // 结束一天
  if (y >= BOTTOM_BAR.y + 16 && y <= BOTTOM_BAR.y + 72 && x >= 1122 && x <= 1262) {
    endDay();
    return;
  }
  // 补水按钮
  if (y >= BOTTOM_BAR.y + 16 && y <= BOTTOM_BAR.y + 72 && x >= 990 && x <= 1110) {
    if (state.can < CAN_CAPACITY) {
      state.can = CAN_CAPACITY;
      sfx.water(state.audio);
      setMessage('水壶在井边补满了！');
    }
    return;
  }
  // 苗床
  const bedIdx = hitBed(x, y);
  if (bedIdx >= 0) {
    const bed = state.beds[bedIdx];
    // 害虫优先：任何工具点一下都能赶走
    if (bed.pest) {
      bed.pest = false;
      state.stats.pests += 1;
      sfx.pest(state.audio);
      setMessage('赶走了害虫，这块地保住了！');
      return;
    }
    gardenerToBed(bedIdx);
    if (state.tool === 'seed') {
      const crop = cropById(state.selectedSeed);
      if (!bed.crop && (state.inv.seeds[crop.id] || 0) > 0) {
        plantBed(bed, crop);
        state.inv.seeds[crop.id] -= 1;
        state.stats.planted += 1;
        sfx.plant(state.audio);
        setMessage(`种下了${crop.name}，${crop.days}天后成熟，记得浇水！`);
      } else if (bed.crop) {
        sfx.error(state.audio);
        setMessage('这块地已经种了东西，换块空地吧。');
      } else {
        sfx.error(state.audio);
        setMessage(`没有${crop.name}种子了——点种子槽再买一颗。`);
      }
    } else if (state.tool === 'water') {
      if (!bed.crop) {
        sfx.error(state.audio);
        setMessage('空地不用浇水，先播种。');
      } else if (state.can <= 0) {
        sfx.error(state.audio);
        setMessage('水壶空了，点水井补水！');
      } else if (bed.moisture >= 2) {
        sfx.error(state.audio);
        setMessage('这块地已经够湿了。');
      } else {
        waterBed(bed);
        state.can -= 1;
        state.stats.watered += 1;
        state.gardener.watering = 12;
        sfx.water(state.audio);
        setMessage('浇透了！水分会留到明天。');
      }
    } else if (state.tool === 'glove') {
      const season = seasonForDay(state.day);
      if (!bed.crop) {
        sfx.error(state.audio);
        setMessage('空地没东西可收。');
      } else if (bedStage(bed, season.id) < 4) {
        sfx.error(state.audio);
        setMessage('还没熟，再等一等。');
      } else {
        const crop = harvestBed(bed, season.id);
        addHarvest(state.inv, crop.id);
        state.stats.harvested += 1;
        const r = bedRect(bedIdx);
        spawnStars(state.particles, r.x + r.w / 2, r.y + 50);
        spawnCoins(state.particles, r.x + r.w / 2, r.y + 40, 3);
        sfx.harvest(state.audio);
        if (crop.id === 'sunflower') {
          state.inv.coins += 2;
          state.inv.earned += 2;
          setMessage('收了向日葵！蜜蜂来访 +2 金币。');
          sfx.bee(state.audio);
        } else {
          setMessage(`收了 1 个${crop.name}，放进篮子了！`);
        }
      }
    } else if (state.tool === 'compost') {
      if (state.inv.coins < COMPOST_COST) {
        sfx.error(state.audio);
        setMessage('堆肥要 3 金币，金币不够。');
      } else if (bed.fertility >= 100) {
        sfx.error(state.audio);
        setMessage('这块地肥力已满，不用堆肥。');
      } else {
        compostBed(bed);
        state.inv.coins -= COMPOST_COST;
        state.stats.composts += 1;
        sfx.plant(state.audio);
        setMessage('堆了肥，肥力恢复到 100！');
      }
    }
  }
}

function onMove(x, y) {
  state.mouse.x = x;
  state.mouse.y = y;
  state.hoverBed = hitBed(x, y);
}

function onKey(key) {
  if (TOOL_KEYS[key]) {
    state.tool = TOOL_KEYS[key];
    sfx.click(state.audio);
    return;
  }
  if (key === 'm') {
    state.audio.muted = !state.audio.muted;
    return;
  }
  if (key === 'enter') {
    if (state.phase === 'title') {
      state.phase = 'day';
      setMessage('第 1 天 · 春季：先播几颗萝卜，1 天就熟！');
    } else if (state.phase === 'settle') {
      if (state.day > TOTAL_DAYS) state.phase = 'over';
      else nextDay();
    } else if (state.phase === 'over') {
      location.reload();
    }
    return;
  }
  if (state.phase !== 'day') return;
  if (key === 'n') endDay();
  if (key === 'r') {
    if (state.can < CAN_CAPACITY) {
      state.can = CAN_CAPACITY;
      sfx.water(state.audio);
      setMessage('水壶在井边补满了！');
    }
  }
  if (key === 'q') {
    const i = CROPS.findIndex((c) => c.id === state.selectedSeed);
    const next = CROPS[(i + 1) % CROPS.length];
    state.tool = 'seed';
    state.selectedSeed = next.id;
    setMessage(`${next.name}：${next.blurb}`);
  }
}

// ---------- 主循环 ----------

function update() {
  const g = state.gardener;
  // 园丁走向目标床
  g.x += (g.tx - g.x) * 0.2;
  g.y += (g.ty - g.y) * 0.2;
  if (Math.abs(g.tx - g.x) < 1) g.x = g.tx;
  if (Math.abs(g.ty - g.y) < 1) g.y = g.ty;
  // 浇水时壶嘴持续洒水（每帧一小股）
  if (g.watering > 0) {
    g.watering -= 1;
    const tip = canTip();
    spawnWater(state.particles, tip.x, tip.y);
  }
  updateParticles(state.particles);
  if (state.messageT > 0) state.messageT -= 1;
}

function frame() {
  state.frame += 1;
  update();
  render(ctx, state);
  if (state.shot) {
    // 截图模式：跑满 12 帧后停住，画面固定、可复现
    if (state.frame >= 12) {
      window.__shotReady = true;
      return;
    }
  }
  requestAnimationFrame(frame);
}

attachInput(canvas, { onClick, onMove, onKey });
requestAnimationFrame(frame);
