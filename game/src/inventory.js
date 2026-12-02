// 种子、收获篮与金币：买种子花钱，收进篮子，日落结算按当季价卖出。

import { CROPS, cropById, sellPriceFor } from './crops.js';
import { START_COINS } from './config.js';

export function makeInventory() {
  const seeds = {};
  for (const c of CROPS) seeds[c.id] = 0;
  seeds.radish = 3;
  seeds.lettuce = 2;
  return { coins: START_COINS, seeds, basket: {}, earned: 0, soldCount: 0 };
}

export function buySeed(inv, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (inv.coins < crop.seedPrice) return false;
  inv.coins -= crop.seedPrice;
  inv.seeds[cropId] += 1;
  return true;
}

export function addHarvest(inv, cropId) {
  inv.basket[cropId] = (inv.basket[cropId] || 0) + 1;
}

export function basketCount(inv) {
  return Object.values(inv.basket).reduce((a, b) => a + b, 0);
}

// 日落结算：篮子按当季价全部卖出，返回结算行（用于结算面板展示）
export function sellBasket(inv, seasonId) {
  const lines = [];
  let total = 0;
  for (const [id, n] of Object.entries(inv.basket)) {
    if (!n) continue;
    const crop = cropById(id);
    const unit = sellPriceFor(crop, seasonId);
    const sum = unit * n;
    total += sum;
    lines.push({ name: crop.name, n, unit, sum, inSeason: crop.seasons.includes(seasonId) });
  }
  inv.basket = {};
  inv.coins += total;
  inv.earned += total;
  inv.soldCount += lines.reduce((a, l) => a + l.n, 0);
  return { lines, total };
}
