// 截图预设：?shot=cover|plant|harvest|settle&seed=1 时，把一局状态
// 直接摆成指定画面。全部固定值，不用随机数，跑 12 帧后画面定格，
// 两次截图逐字节相同。封面必须四要素同框：多阶段苗床、手持水壶的
// 园丁、种子与收获库存、当季日历。

import { cropById } from './crops.js';
import { spawnCoins } from './particles.js';
import { bedRect } from './render.js';

function setBed(bed, cropId, growth, moisture, fertility, pest) {
  bed.crop = cropId ? cropById(cropId) : null;
  bed.growth = growth;
  bed.moisture = moisture;
  bed.fertility = fertility;
  bed.pest = !!pest;
  bed.flash = 0;
}

function putGardener(state, bedIndex, watering) {
  const r = bedRect(bedIndex);
  const g = state.gardener;
  g.tx = r.x + r.w / 2;
  g.x = g.tx;
  // 上排床站小径，下排床站床脚下
  g.ty = bedIndex < 3 ? 232 : 388;
  g.y = g.ty;
  g.facing = 1;
  g.watering = watering || 0;
}

export function applyShot(state, shot) {
  const inv = state.inv;
  if (shot === 'cover') {
    // 封面：第 3 天春季晴，多阶段同屏 + 园丁正浇水
    state.day = 3;
    state.phase = 'day';
    setBed(state.beds[0], 'radish', 1, 1, 100, false); // 成熟
    setBed(state.beds[1], 'lettuce', 1, 2, 90, false); // 生长中
    setBed(state.beds[2], 'tomato', 1, 1, 100, false); // 发芽（番茄需 3+1 天）
    setBed(state.beds[3], 'pumpkin', 0, 1, 80, false); // 已播种
    setBed(state.beds[4], null, 0, 0, 100, false); // 空地
    setBed(state.beds[5], 'sunflower', 1, 2, 100, false); // 发芽
    inv.coins = 128;
    inv.earned = 128;
    inv.seeds = { radish: 4, lettuce: 2, carrot: 1, sunflower: 2, tomato: 1, pumpkin: 1 };
    inv.basket = { tomato: 2, pumpkin: 1 };
    state.can = 7;
    state.tool = 'water';
    state.selectedSeed = 'radish';
    putGardener(state, 0, 10);
    state.bees = [{ x: bedRect(5).x + 150, y: bedRect(5).y + 30, phase: 0.7 }];
    state.message = '春季第 3 天：萝卜熟了，戴上手套收了吧！';
    state.messageT = 999;
  } else if (shot === 'plant') {
    // 播种进行中：第 1 天春季晴，刚播下两行
    state.day = 1;
    state.phase = 'day';
    setBed(state.beds[0], 'radish', 0, 1, 100, false);
    setBed(state.beds[1], 'lettuce', 0, 1, 100, false);
    setBed(state.beds[2], null, 0, 0, 100, false);
    setBed(state.beds[3], null, 0, 0, 100, false);
    setBed(state.beds[4], null, 0, 0, 100, false);
    setBed(state.beds[5], null, 0, 0, 100, false);
    inv.coins = 18;
    inv.earned = 0;
    inv.seeds = { radish: 2, lettuce: 2, carrot: 0, sunflower: 0, tomato: 0, pumpkin: 0 };
    inv.basket = {};
    state.can = 9;
    state.tool = 'seed';
    state.selectedSeed = 'lettuce';
    putGardener(state, 1, 0);
    state.bees = [];
    state.message = '播种完成，下雨天不用浇水！';
    state.messageT = 999;
  } else if (shot === 'harvest') {
    // 收获时刻：第 9 天夏季晴，南瓜番茄满床，篮子满了
    state.day = 9;
    state.phase = 'day';
    setBed(state.beds[0], 'pumpkin', 5, 1, 70, false);
    setBed(state.beds[1], 'tomato', 3, 2, 70, false);
    setBed(state.beds[2], 'sunflower', 2, 1, 100, false);
    setBed(state.beds[3], 'carrot', 2, 1, 80, false);
    setBed(state.beds[4], 'lettuce', 1, 2, 90, false);
    setBed(state.beds[5], 'radish', 0, 1, 100, false);
    inv.coins = 246;
    inv.earned = 246;
    inv.seeds = { radish: 1, lettuce: 0, carrot: 2, sunflower: 1, tomato: 0, pumpkin: 0 };
    inv.basket = { pumpkin: 2, tomato: 3, carrot: 2 };
    state.can = 6;
    state.tool = 'glove';
    state.selectedSeed = 'pumpkin';
    putGardener(state, 0, 0);
    const r0 = bedRect(0);
    spawnCoins(state.particles, r0.x + r0.w / 2, r0.y + 40, 5);
    state.bees = [{ x: bedRect(2).x + 150, y: bedRect(2).y + 20, phase: 1.9 }];
    state.message = '南瓜熟了！收获后篮子日落自动卖出。';
    state.messageT = 999;
  } else if (shot === 'settle') {
    // 日落结算：第 8 天夏季第 1 天，结算面板
    state.day = 8;
    state.phase = 'settle';
    setBed(state.beds[0], 'pumpkin', 2, 1, 70, false);
    setBed(state.beds[1], 'tomato', 2, 2, 70, false);
    setBed(state.beds[2], 'sunflower', 1, 1, 100, false);
    setBed(state.beds[3], null, 0, 0, 80, false);
    setBed(state.beds[4], 'lettuce', 1, 1, 90, false);
    setBed(state.beds[5], null, 0, 0, 100, false);
    inv.coins = 312;
    inv.earned = 312;
    inv.seeds = { radish: 2, lettuce: 1, carrot: 1, sunflower: 1, tomato: 1, pumpkin: 1 };
    inv.basket = {};
    state.can = 8;
    state.tool = 'seed';
    state.selectedSeed = 'tomato';
    putGardener(state, 1, 0);
    state.bees = [];
    state.settle = {
      lines: [
        { name: '番茄', n: 3, unit: 27, sum: 81, inSeason: true },
        { name: '南瓜', n: 1, unit: 22, sum: 22, inSeason: false },
      ],
      total: 103,
      weatherNote: '明天：晴 · 记得给番茄浇水',
    };
    state.message = '';
    state.messageT = 0;
  }
}
