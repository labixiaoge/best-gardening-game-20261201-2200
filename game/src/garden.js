// 苗床状态机：每块床独立的状态——空地 / 播种 / 发芽 / 生长 / 成熟。
// 土壤湿度与肥力跨天保留：湿度每天 -1，浇水 +1；收获一次肥力 -30，
// 肥力低于 40 不生长，堆肥恢复到 100。

import { FERTILITY_MIN_GROW, FERTILITY_PER_HARVEST } from './config.js';
import { daysToMature } from './crops.js';

export function makeBed() {
  return { crop: null, growth: 0, moisture: 0, fertility: 100, pest: false, flash: 0 };
}

export function bedStage(bed, seasonId) {
  if (!bed.crop) return 0;
  const need = daysToMature(bed.crop, seasonId);
  if (bed.growth >= need) return 4;
  if (bed.growth === 0) return 1;
  // 按进度比例分发芽/生长两档，1 天作物跳过中间态
  return bed.growth / need < 0.5 ? 2 : 3;
}

export function plantBed(bed, crop) {
  if (bed.crop) return false;
  bed.crop = crop;
  bed.growth = 0;
  bed.moisture = Math.max(bed.moisture, 0);
  bed.pest = false;
  return true;
}

// 浇水：湿度 +1（上限 2），返回是否成功
export function waterBed(bed) {
  if (!bed.crop) return false;
  if (bed.moisture >= 2) return false;
  bed.moisture += 1;
  bed.flash = 6;
  return true;
}

// 收获：成熟才可收，返回作物对象；肥力下降
export function harvestBed(bed, seasonId) {
  if (!bed.crop) return null;
  if (bedStage(bed, seasonId) < 4) return null;
  const crop = bed.crop;
  bed.crop = null;
  bed.growth = 0;
  bed.moisture = 0;
  bed.fertility = Math.max(0, bed.fertility - FERTILITY_PER_HARVEST);
  bed.pest = false;
  return crop;
}

export function compostBed(bed) {
  if (!bed.crop && bed.fertility >= 100) return false;
  bed.fertility = 100;
  bed.flash = 6;
  return true;
}

// 一天结束：有湿度且肥力够就长 1 天，湿度 -1；雨天白天已把湿度拉满。
export function endDayBed(bed) {
  if (bed.crop) {
    if (bed.moisture > 0 && bed.fertility >= FERTILITY_MIN_GROW && !bed.pest) {
      bed.growth += 1;
    }
    bed.moisture = Math.max(0, bed.moisture - 1);
  }
  if (bed.flash > 0) bed.flash -= 1;
}

// 雨天清晨：全部苗床湿度拉满
export function rainSoak(beds) {
  for (const b of beds) if (b.crop) b.moisture = 2;
}
