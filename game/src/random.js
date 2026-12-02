// 确定性随机数：mulberry32。游戏内一切随机（天气序列、害虫、蜜蜂）
// 都走这里，种子固定则整局完全相同；截图模式用 seed=1。
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 从一个 rng 派生一个子 rng（不同系统用不同子流，互不干扰）
export function childRng(rng, salt) {
  return mulberry32(Math.floor(rng() * 0xffffffff) ^ (salt * 2654435761));
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function chance(rng, p) {
  return rng() < p;
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function intRange(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
