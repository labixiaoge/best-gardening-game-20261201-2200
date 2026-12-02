// 季节与天气：四季各 7 天，共 28 天；每天天气由种子预先算出，
// 雨天全场土壤湿润免浇水，晴天正常，阴天不变。

import { DAYS_PER_SEASON, TOTAL_DAYS } from './config.js';
import { mulberry32 } from './random.js';

export const SEASONS = [
  { id: 'spring', name: '春季', icon: '🌸', sky: ['#FFE9A8', '#CDEED6'], hill: '#A8D88A', note: '万物发芽' },
  { id: 'summer', name: '夏季', icon: '☀️', sky: ['#FFF3B0', '#BFE8C0'], hill: '#7CC46A', note: '阳光正好' },
  { id: 'autumn', name: '秋季', icon: '🍂', sky: ['#FFD9A0', '#E8D9A8'], hill: '#C9A86A', note: '丰收季节' },
  { id: 'winter', name: '冬季', icon: '❄️', sky: ['#E8F0FF', '#D6E4F0'], hill: '#B9C9D6', note: '冻土难种' },
];

export function seasonForDay(day) {
  const idx = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[idx];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// 天气序列：种子固定则 28 天天气完全确定；雨天约 20%。
export function buildWeatherSeq(seed) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const seq = [];
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const r = rng();
    if (r < 0.2) seq.push('rain');
    else if (r < 0.3) seq.push('cloudy');
    else seq.push('sunny');
  }
  return seq;
}

export const WEATHER = {
  sunny: { icon: '☀️', name: '晴', note: '晴天：记得浇水' },
  cloudy: { icon: '⛅', name: '多云', note: '多云：水分蒸发慢' },
  rain: { icon: '🌧️', name: '雨', note: '下雨：土壤已湿润，免浇水' },
};
