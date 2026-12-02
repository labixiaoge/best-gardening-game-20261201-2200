// 作物表：6 种作物，回报周期拉开，季节决定售价与生长速度。
// stage: 0 空地 1 已播种 2 发芽 3 生长 4 成熟可收。

export const CROPS = [
  {
    id: 'radish', name: '萝卜', days: 1, seedPrice: 2, sellPrice: 6,
    seasons: ['spring', 'autumn'], color: '#E4572E', leafColor: '#3E9B4F',
    blurb: '1 天就熟，快钱之选',
  },
  {
    id: 'lettuce', name: '生菜', days: 2, seedPrice: 3, sellPrice: 10,
    seasons: ['spring', 'summer'], color: '#7BC950', leafColor: '#5DA83F',
    blurb: '2 天脆生菜，稳赚不赔',
  },
  {
    id: 'carrot', name: '胡萝卜', days: 2, seedPrice: 3, sellPrice: 10,
    seasons: ['summer', 'autumn'], color: '#F08A1D', leafColor: '#3E9B4F',
    blurb: '2 天橙胡萝卜，夏秋当季',
  },
  {
    id: 'sunflower', name: '向日葵', days: 2, seedPrice: 4, sellPrice: 12,
    seasons: ['summer'], color: '#F2B705', leafColor: '#3E9B4F',
    blurb: '2 天开花，蜜蜂来访 +2 金币',
  },
  {
    id: 'tomato', name: '番茄', days: 3, seedPrice: 5, sellPrice: 18,
    seasons: ['summer', 'autumn'], color: '#D62828', leafColor: '#2C7A3A',
    blurb: '3 天红番茄，需多浇水',
  },
  {
    id: 'pumpkin', name: '南瓜', days: 4, seedPrice: 6, sellPrice: 30,
    seasons: ['autumn'], color: '#F4841D', leafColor: '#2C7A3A',
    blurb: '4 天大南瓜，秋天最值钱',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function inSeason(crop, seasonId) {
  return crop.seasons.includes(seasonId);
}

// 当季售价 +50%，非当季 -25%（向下取整）
export function sellPriceFor(crop, seasonId) {
  if (inSeason(crop, seasonId)) return Math.floor(crop.sellPrice * 1.5);
  return Math.floor(crop.sellPrice * 0.75);
}

// 非当季生长多花 1 天；冬季所有作物再多花 1 天（冻土）
export function daysToMature(crop, seasonId) {
  let d = crop.days;
  if (!inSeason(crop, seasonId)) d += 1;
  if (seasonId === 'winter') d += 1;
  return d;
}

export const STAGE_NAMES = ['空地', '已播种', '发芽', '生长中', '成熟可收'];
