// 绘制：全部 Canvas 手绘，原创扁平晨光风。图标全部用路径画，
// 不依赖 emoji 字体；文字用系统 CJK 字体。

import {
  W, H, TOP_BAR, BOTTOM_BAR, TOOLBAR, GARDEN, WELL_STRIP,
  BED_W, BED_H, BED_GAP_X, BED_GAP_Y, PATH_H,
  TOTAL_DAYS, GOAL_COINS, CAN_CAPACITY, PALETTE,
} from './config.js';
import { CROPS, cropById, STAGE_NAMES, sellPriceFor } from './crops.js';
import { SEASONS, seasonForDay, dayInSeason, WEATHER } from './calendar.js';
import { bedStage } from './garden.js';
import { basketCount } from './inventory.js';
import { drawParticles } from './particles.js';

export function bedRect(i) {
  const col = i % 3;
  const row = Math.floor(i / 3);
  return {
    x: GARDEN.x + col * (BED_W + BED_GAP_X),
    y: GARDEN.y + row * (BED_H + BED_GAP_Y + PATH_H),
    w: BED_W,
    h: BED_H,
  };
}

const TOOL_DEFS = [
  { id: 'seed', key: '1', name: '播种', color: '#7BC950' },
  { id: 'water', key: '2', name: '浇水', color: '#3FA7E8' },
  { id: 'glove', key: '3', name: '收获', color: '#F2B705' },
  { id: 'compost', key: '4', name: '堆肥', color: '#8A5A2B' },
];

export function render(ctx, state) {
  const season = seasonForDay(state.day);
  drawBackground(ctx, season, state);
  drawBeds(ctx, state, season);
  drawWellStrip(ctx, state);
  drawGardener(ctx, state);
  drawBees(ctx, state);
  drawParticles(ctx, state.particles);
  drawToolbar(ctx, state);
  drawTopBar(ctx, state, season);
  drawBottomBar(ctx, state, season);
  drawMessage(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'settle') drawSettle(ctx, state, season);
  if (state.phase === 'over') drawOver(ctx, state);
}

// ---------- 背景 ----------

function drawBackground(ctx, season, state) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, season.sky[0]);
  g.addColorStop(1, season.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // 太阳（按帧轻微呼吸，截图模式帧数固定所以画面确定）
  const sx = 1120;
  const sy = 34 + Math.sin(state.frame * 0.02) * 1.5;
  ctx.fillStyle = '#FFD94D';
  ctx.beginPath();
  ctx.arc(sx, sy, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.7)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + state.frame * 0.002;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 26, sy + Math.sin(a) * 26);
    ctx.lineTo(sx + Math.cos(a) * 34, sy + Math.sin(a) * 34);
    ctx.stroke();
  }
  // 云
  drawCloud(ctx, 180 + (state.frame % 400) * 0.05, 26, 1);
  drawCloud(ctx, 700, 40, 0.8);
  // 远山
  ctx.fillStyle = season.hill;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.quadraticCurveTo(320, 30, 640, 58);
  ctx.quadraticCurveTo(960, 84, 1280, 52);
  ctx.lineTo(1280, 64);
  ctx.lineTo(0, 64);
  ctx.closePath();
  ctx.fill();
  // 木栅栏
  ctx.fillStyle = PALETTE.fence;
  for (let x = 90; x < 1280; x += 46) {
    ctx.fillRect(x, 44, 6, 20);
  }
  ctx.fillRect(0, 52, W, 4);
  ctx.fillRect(0, 60, W, 3);
}

function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, 12 * s, 0, Math.PI * 2);
  ctx.arc(x + 14 * s, y - 4 * s, 10 * s, 0, Math.PI * 2);
  ctx.arc(x + 28 * s, y, 11 * s, 0, Math.PI * 2);
  ctx.fill();
}

// ---------- 苗床 ----------

function drawBeds(ctx, state, season) {
  // 石子小径（两行苗床之间 + 左侧竖道）
  const pathY = GARDEN.y + BED_H + BED_GAP_Y;
  ctx.fillStyle = PALETTE.path;
  ctx.fillRect(GARDEN.x, pathY, GARDEN.w, PATH_H);
  ctx.fillStyle = PALETTE.pathStone;
  for (let x = GARDEN.x + 8; x < GARDEN.x + GARDEN.w; x += 34) {
    ctx.beginPath();
    ctx.ellipse(x, pathY + PATH_H / 2, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  state.beds.forEach((bed, i) => {
    const r = bedRect(i);
    drawBed(ctx, state, bed, r, season, i);
  });
}

function soilColor(moisture) {
  if (moisture >= 2) return PALETTE.soilWet;
  if (moisture === 1) return PALETTE.soilMoist;
  return PALETTE.soilDry;
}

function drawBed(ctx, state, bed, r, season, idx) {
  // 床沿
  ctx.fillStyle = PALETTE.soilEdge;
  roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10);
  ctx.fill();
  // 土壤（干湿变色）
  ctx.fillStyle = soilColor(bed.moisture);
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // 土壤纹理：横向垄沟
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let k = 1; k < 3; k++) {
    const y = r.y + (r.h / 3) * k;
    ctx.beginPath();
    ctx.moveTo(r.x + 8, y);
    ctx.lineTo(r.x + r.w - 8, y);
    ctx.stroke();
  }
  // 悬停高亮
  if (state.hoverBed === idx && state.phase === 'day') {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
    ctx.stroke();
  }
  // 闪光（刚操作过）
  if (bed.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${bed.flash / 18})`;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
  }
  // 作物
  if (bed.crop) {
    const stage = bedStage(bed, season.id);
    const spots = [
      { x: r.x + 72, y: r.y + r.h - 26 },
      { x: r.x + r.w / 2, y: r.y + r.h - 26 },
      { x: r.x + r.w - 72, y: r.y + r.h - 26 },
    ];
    for (const s of spots) drawPlant(ctx, bed.crop, stage, s.x, s.y, state.frame);
    // 阶段标签
    ctx.fillStyle = 'rgba(255,248,230,0.92)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${bed.crop.name} · ${STAGE_NAMES[stage]}`, r.x + 10, r.y + 20);
    // 湿度水滴
    for (let d = 0; d < bed.moisture; d++) drawDrop(ctx, r.x + r.w - 22 - d * 18, r.y + 16);
    // 害虫
    if (bed.pest) drawPest(ctx, r.x + r.w - 30, r.y + r.h - 30, state.frame);
  } else {
    ctx.fillStyle = 'rgba(255,248,230,0.75)';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('空 地 — 选种子点这里播种', r.x + r.w / 2, r.y + r.h / 2 + 5);
  }
  // 肥力条
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(r.x + 10, r.y + r.h - 12, 90, 6);
  ctx.fillStyle = bed.fertility >= 70 ? '#7BC950' : bed.fertility >= 40 ? '#F2B705' : '#E4572E';
  ctx.fillRect(r.x + 10, r.y + r.h - 12, 90 * (bed.fertility / 100), 6);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('肥力', r.x + 104, r.y + r.h - 6);
}

function drawDrop(ctx, x, y) {
  ctx.fillStyle = '#3FA7E8';
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.quadraticCurveTo(x + 5, y + 2, x, y + 5);
  ctx.quadraticCurveTo(x - 5, y + 2, x, y - 6);
  ctx.fill();
}

function drawPest(ctx, x, y, frame) {
  const wob = Math.sin(frame * 0.2) * 2;
  ctx.fillStyle = '#3B2A18';
  ctx.beginPath();
  ctx.ellipse(x + wob, y, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3B2A18';
  ctx.lineWidth = 1.5;
  for (let l = -1; l <= 1; l++) {
    ctx.beginPath();
    ctx.moveTo(x + wob + l * 4, y - 4);
    ctx.lineTo(x + wob + l * 6, y - 9);
    ctx.stroke();
  }
  ctx.fillStyle = '#E4572E';
  ctx.beginPath();
  ctx.arc(x + wob + 12, y - 14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', x + wob + 12, y - 10);
}

// 每种作物的 4 个生长阶段：外形明显不同，不只改颜色
function drawPlant(ctx, crop, stage, x, y, frame) {
  const sway = Math.sin(frame * 0.05 + x * 0.01) * 1.5;
  if (stage === 1) {
    // 已播种：三粒种子 + 一点嫩芽
    ctx.fillStyle = '#5A3A22';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(x + dx, y - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = crop.leafColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 2);
    ctx.quadraticCurveTo(x - 2, y - 10, x - 5, y - 12);
    ctx.stroke();
    return;
  }
  if (stage === 2) {
    // 发芽：两片小叶
    ctx.strokeStyle = crop.leafColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 3, y - 10, x - 8, y - 14);
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 3, y - 10, x + 8, y - 14);
    ctx.stroke();
    drawLeaf(ctx, x - 9, y - 15, -0.6, 7, crop.leafColor);
    drawLeaf(ctx, x + 9, y - 15, 0.6, 7, crop.leafColor);
    return;
  }
  // 生长中与成熟：先画茎叶
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = 3;
  const top = stage === 3 ? y - 26 : y - 34;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway, (y + top) / 2, x + sway, top);
  ctx.stroke();
  drawLeaf(ctx, x - 8 + sway * 0.5, y - 14, -0.7, 11, crop.leafColor);
  drawLeaf(ctx, x + 8 + sway * 0.5, y - 18, 0.7, 11, crop.leafColor);
  if (stage === 3) {
    drawLeaf(ctx, x - 6, y - 24, -0.4, 9, crop.leafColor);
    drawLeaf(ctx, x + 6, y - 24, 0.4, 9, crop.leafColor);
    return;
  }
  // 成熟：按作物画果实
  drawFruit(ctx, crop, x + sway, top, y);
}

function drawLeaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.45, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFruit(ctx, crop, x, top, baseY) {
  if (crop.id === 'radish') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(x, baseY - 8, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.arc(x, baseY - 2, 7, 0, Math.PI);
    ctx.fill();
  } else if (crop.id === 'lettuce') {
    ctx.fillStyle = crop.color;
    for (const [dx, dy, r] of [[-7, -4, 8], [7, -4, 8], [0, -10, 10]]) {
      ctx.beginPath();
      ctx.arc(x + dx, baseY + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(x - 8, baseY - 14);
    ctx.lineTo(x + 8, baseY - 14);
    ctx.lineTo(x, baseY + 2);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'sunflower') {
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 11, top - 6 + Math.sin(a) * 11, 7, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6B3A12';
    ctx.beginPath();
    ctx.arc(x, top - 6, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'tomato') {
    ctx.fillStyle = crop.color;
    for (const [dx, dy] of [[-10, -6], [10, -8], [0, -14]]) {
      ctx.beginPath();
      ctx.arc(x + dx, baseY + dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(x, baseY - 12, 18, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D96A10';
    ctx.lineWidth = 2;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, baseY - 24);
      ctx.quadraticCurveTo(x + dx * 1.4, baseY - 12, x + dx, baseY - 1);
      ctx.stroke();
    }
    ctx.strokeStyle = crop.stem;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 24);
    ctx.quadraticCurveTo(x + 2, baseY - 30, x + 7, baseY - 30);
    ctx.stroke();
  }
}

// ---------- 水井条 ----------

function drawWellStrip(ctx, state) {
  const r = WELL_STRIP;
  ctx.fillStyle = 'rgba(255,248,230,0.55)';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  // 水井：石圈 + 辘轳 + 桶
  const cx = r.x + r.w / 2;
  const cy = r.y + 70;
  ctx.fillStyle = '#8A8F98';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 26, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6E737C';
  ctx.fillRect(cx - 34, cy + 8, 68, 18);
  ctx.fillStyle = '#3FA7E8';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 24, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7A4E2B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 30, cy + 8);
  ctx.lineTo(cx - 30, cy - 26);
  ctx.moveTo(cx + 30, cy + 8);
  ctx.lineTo(cx + 30, cy - 26);
  ctx.stroke();
  ctx.fillStyle = '#B08954';
  ctx.fillRect(cx - 36, cy - 32, 72, 8);
  ctx.fillStyle = '#3B2A18';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('水 井', cx, r.y + 22);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '12px sans-serif';
  ctx.fillText('点一下补满水壶', cx, r.y + 132);
  // 水壶水量
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  roundRect(ctx, cx - 40, r.y + 148, 80, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#3FA7E8';
  roundRect(ctx, cx - 40, r.y + 148, 80 * (state.can / CAN_CAPACITY), 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`水量 ${state.can}/${CAN_CAPACITY}`, cx, r.y + 182);
  // 蜂箱
  const bx = cx;
  const by = r.y + 230;
  ctx.fillStyle = '#E8A93D';
  roundRect(ctx, bx - 26, by - 18, 52, 36, 6);
  ctx.fill();
  ctx.strokeStyle = '#B07E22';
  ctx.lineWidth = 2;
  for (const dy of [-6, 6]) {
    ctx.beginPath();
    ctx.moveTo(bx - 26, by + dy);
    ctx.lineTo(bx + 26, by + dy);
    ctx.stroke();
  }
  ctx.fillStyle = '#3B2A18';
  ctx.beginPath();
  ctx.arc(bx, by + 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('蜂 箱', cx, by + 34);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '11px sans-serif';
  ctx.fillText('向日葵熟了蜜蜂来', cx, by + 50);
}

// ---------- 园丁 ----------

function drawGardener(ctx, state) {
  const g = state.gardener;
  const x = g.x;
  const y = g.y; // 脚底
  const bob = Math.sin(state.frame * 0.06) * 1.5;
  const watering = g.watering > 0;
  ctx.save();
  ctx.translate(x, y + bob * 0.3);
  ctx.scale(g.facing, 1);
  // 影子
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // 腿（工装裤）
  ctx.fillStyle = '#4A6FA5';
  ctx.fillRect(-11, -30, 9, 30);
  ctx.fillRect(2, -30, 9, 30);
  // 鞋
  ctx.fillStyle = '#6B3A12';
  ctx.fillRect(-13, -4, 12, 5);
  ctx.fillRect(2, -4, 12, 5);
  // 身体（格子衬衫 + 背带裤）
  ctx.fillStyle = '#E4572E';
  roundRect(ctx, -14, -58, 28, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#4A6FA5';
  ctx.fillRect(-14, -46, 28, 18);
  // 手臂 + 水壶（右手提壶）
  ctx.strokeStyle = '#E8A87C';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const armAngle = watering ? -0.9 : -0.3;
  ctx.beginPath();
  ctx.moveTo(10, -52);
  ctx.lineTo(10 + Math.cos(armAngle) * 16, -52 + Math.sin(armAngle) * 16);
  ctx.stroke();
  // 水壶
  const kx = 10 + Math.cos(armAngle) * 16 + 8;
  const ky = -52 + Math.sin(armAngle) * 16 + 4;
  ctx.save();
  ctx.translate(kx, ky);
  ctx.rotate(watering ? -0.7 : 0.15);
  ctx.fillStyle = '#3FA7E8';
  roundRect(ctx, -12, -8, 24, 16, 5);
  ctx.fill();
  ctx.fillStyle = '#2B7AB8';
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(24, 2);
  ctx.lineTo(12, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2B7AB8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-12, 0, 7, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
  // 左臂
  ctx.beginPath();
  ctx.moveTo(-10, -52);
  ctx.lineTo(-18, -38);
  ctx.stroke();
  // 头 + 草帽
  ctx.fillStyle = '#F2C29B';
  ctx.beginPath();
  ctx.arc(0, -68, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E8C86A';
  ctx.beginPath();
  ctx.ellipse(0, -74, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -76, 9, Math.PI, 0);
  ctx.fill();
  // 眼睛
  ctx.fillStyle = '#3B2A18';
  ctx.beginPath();
  ctx.arc(4, -69, 1.6, 0, Math.PI * 2);
  ctx.arc(9, -69, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------- 蜜蜂 ----------

function drawBees(ctx, state) {
  for (const b of state.bees) {
    const x = b.x + Math.sin(state.frame * 0.15 + b.phase) * 8;
    const y = b.y + Math.cos(state.frame * 0.11 + b.phase) * 5;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(x - 3, y - 4, 4, 2.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 3, y - 4, 4, 2.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2B705';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B2A18';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 1.5, y - 3);
    ctx.lineTo(x - 1.5, y + 3);
    ctx.moveTo(x + 1.5, y - 3);
    ctx.lineTo(x + 1.5, y + 3);
    ctx.stroke();
  }
}

// ---------- 工具栏 ----------

function drawToolbar(ctx, state) {
  const t = TOOLBAR;
  ctx.fillStyle = 'rgba(255,248,230,0.85)';
  roundRect(ctx, t.x, t.y, t.w, t.h, 12);
  ctx.fill();
  TOOL_DEFS.forEach((def, i) => {
    const y = t.y + 10 + i * 76;
    const selected = state.tool === def.id;
    ctx.fillStyle = selected ? def.color : 'rgba(255,255,255,0.9)';
    roundRect(ctx, t.x + 6, y, t.w - 12, 64, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#FFF';
      ctx.lineWidth = 3;
      roundRect(ctx, t.x + 6, y, t.w - 12, 64, 10);
      ctx.stroke();
    }
    drawToolIcon(ctx, def.id, t.x + t.w / 2, y + 26, selected ? '#FFF' : def.color);
    ctx.fillStyle = selected ? '#FFF' : PALETTE.ink;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.name, t.x + t.w / 2, y + 52);
    ctx.fillStyle = selected ? 'rgba(255,255,255,0.85)' : PALETTE.inkSoft;
    ctx.font = '10px sans-serif';
    ctx.fillText(`[${def.key}]`, t.x + t.w / 2, y + 62 - 8);
  });
}

function drawToolIcon(ctx, id, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;
  if (id === 'seed') {
    // 种子：两片叶 + 一粒种
    drawLeaf(ctx, -5, 2, -0.6, 10, color);
    drawLeaf(ctx, 5, 2, 0.6, 10, color);
    ctx.beginPath();
    ctx.arc(0, 6, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'water') {
    // 水壶
    roundRect(ctx, -9, -4, 18, 11, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9, -2);
    ctx.lineTo(16, 2);
    ctx.lineTo(9, 4);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'glove') {
    // 手套
    roundRect(ctx, -7, -8, 14, 16, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-4, -10, 3, 0, Math.PI * 2);
    ctx.arc(0, -11, 3, 0, Math.PI * 2);
    ctx.arc(4, -10, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 堆肥：扁土堆 + 两侧小叶
    ctx.beginPath();
    ctx.arc(0, 7, 10, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-10, 5, 20, 3);
    drawLeaf(ctx, -8, 0, -0.9, 8, color);
    drawLeaf(ctx, 8, 0, 0.9, 8, color);
  }
  ctx.restore();
}

// ---------- 顶栏 ----------

function drawTopBar(ctx, state, season) {
  const t = TOP_BAR;
  ctx.fillStyle = 'rgba(59,42,24,0.82)';
  ctx.fillRect(t.x, t.y, t.w, t.h);
  // 季节图标 + 日历
  drawSeasonIcon(ctx, 28, 28, season.id);
  ctx.fillStyle = '#FFF';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${season.name} 第 ${dayInSeason(state.day)} 天`, 52, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '13px sans-serif';
  ctx.fillText(`第 ${state.day} / ${TOTAL_DAYS} 天 · ${season.note}`, 52, 44);
  // 天气
  const w = WEATHER[state.weatherSeq[state.day - 1]];
  ctx.fillStyle = '#FFF';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(`${w.name} · ${w.note}`, 300, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px sans-serif';
  const tomorrow = state.day < TOTAL_DAYS ? WEATHER[state.weatherSeq[state.day]].name : '最后一夜';
  ctx.fillText(`明天：${tomorrow}`, 300, 44);
  // 标题 + 目标进度
  ctx.fillStyle = '#FFE9A8';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('四季菜圃 · 晨光小院', 700, 25);
  const goalW = 220;
  const gx = 590;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, gx, 36, goalW, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#F2B705';
  roundRect(ctx, gx, 36, goalW * Math.min(1, state.inv.earned / GOAL_COINS), 10, 5);
  ctx.fill();
  ctx.fillStyle = '#FFF';
  ctx.font = '12px sans-serif';
  ctx.fillText(`修温室 ${Math.min(state.inv.earned, GOAL_COINS)}/${GOAL_COINS} 金币`, 700, 44 + 14);
  // 金币
  drawCoin(ctx, 1060, 28, 13);
  ctx.fillStyle = '#FFE9A8';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${state.inv.coins}`, 1080, 35);
  // 静音
  ctx.fillStyle = state.audio.muted ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.audio.muted ? '静音 M' : '声音 M', 1225, 33);
}

function drawSeasonIcon(ctx, x, y, seasonId) {
  ctx.save();
  ctx.translate(x, y);
  if (seasonId === 'spring') {
    ctx.fillStyle = '#F7A8C4';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 8, Math.sin(a) * 8, 6, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#F2B705';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (seasonId === 'summer') {
    ctx.fillStyle = '#FFD94D';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFD94D';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
      ctx.stroke();
    }
  } else if (seasonId === 'autumn') {
    ctx.fillStyle = '#E8862E';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 11, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8A5A2B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(4, 16);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#D6E4F0';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -11, Math.sin(a) * -11);
      ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#F2B705';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF0B4';
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#B07E22';
  ctx.font = `bold ${Math.round(r)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('币', x, y + r * 0.35);
}

// ---------- 底栏 ----------

function drawBottomBar(ctx, state, season) {
  const b = BOTTOM_BAR;
  ctx.fillStyle = 'rgba(59,42,24,0.88)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  // 种子库存
  ctx.fillStyle = '#FFF';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('种子', 16, b.y + 22);
  let sx = 66;
  for (const crop of CROPS) {
    const n = state.inv.seeds[crop.id] || 0;
    const selected = state.tool === 'seed' && state.selectedSeed === crop.id;
    const w = 96;
    ctx.fillStyle = selected ? 'rgba(242,183,5,0.9)' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, sx, b.y + 10, w, 66, 8);
    ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(sx + 18, b.y + 30, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = selected ? '#3B2A18' : '#FFF';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(crop.name, sx + 32, b.y + 28);
    ctx.fillStyle = selected ? '#3B2A18' : 'rgba(255,255,255,0.8)';
    ctx.font = '12px sans-serif';
    ctx.fillText(`×${n} · ${crop.seedPrice}币`, sx + 32, b.y + 46);
    const price = sellPriceFor(crop, season.id);
    ctx.fillStyle = selected ? '#3B2A18' : '#FFE9A8';
    ctx.font = '11px sans-serif';
    ctx.fillText(`卖 ${price}币${crop.seasons.includes(season.id) ? ' 当季' : ''}`, sx + 10, b.y + 64);
    sx += w + 8;
  }
  // 收获篮
  const bx = 700;
  ctx.fillStyle = '#FFF';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('收获篮', bx, b.y + 22);
  ctx.fillStyle = '#FFE9A8';
  ctx.font = '13px sans-serif';
  const parts = [];
  for (const [id, n] of Object.entries(state.inv.basket)) {
    if (n) parts.push(`${cropById(id).name}×${n}`);
  }
  ctx.fillText(parts.length ? parts.join('  ') : '空空如也', bx, b.y + 46);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '12px sans-serif';
  ctx.fillText(`共 ${basketCount(state.inv)} 个 · 日落自动卖出`, bx, b.y + 64);
  // 按钮：补水 / 结束一天
  drawButton(ctx, 990, b.y + 16, 120, 56, state.can >= CAN_CAPACITY ? '水壶已满' : '水井补水 [R]', '#3FA7E8');
  drawButton(ctx, 1122, b.y + 16, 140, 56, '结束一天 [N]', '#E4572E');
}

function drawButton(ctx, x, y, w, h, label, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = '#FFF';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 5);
}

// ---------- 提示 ----------

function drawMessage(ctx, state) {
  if (state.messageT <= 0 || !state.message) return;
  const a = Math.min(1, state.messageT / 40);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(59,42,24,0.85)';
  const w = Math.min(720, ctx.measureText(state.message).width + 40);
  roundRect(ctx, (W - w) / 2, 372, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#FFF8E6';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, W / 2, 390);
  ctx.restore();
}

// ---------- 面板 ----------

function dimOverlay(ctx) {
  ctx.fillStyle = 'rgba(30,20,8,0.55)';
  ctx.fillRect(0, 0, W, H);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

function drawTitle(ctx, state) {
  dimOverlay(ctx);
  panel(ctx, 290, 66, 700, 348);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('四季菜圃 · 晨光小院', 640, 138);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '17px sans-serif';
  ctx.fillText('28 天 · 6 种作物 · 4 个季节 · 1 座等你修好的温室', 640, 170);
  const lines = [
    '① 选一种子，点一块空地播种；② 拿起水壶浇水，土壤湿度跨天保留；',
    '③ 成熟了戴上手套收获，篮子里的菜日落自动卖出；',
    '④ 当季作物卖价 +50%，非当季长得慢还便宜——种什么要看日历；',
    '⑤ 雨天不用浇水，害虫要点掉，向日葵熟了蜜蜂会来送金币；',
    '⑥ 28 天攒够 500 金币，修好温室就通关！',
  ];
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '15px sans-serif';
  lines.forEach((l, i) => ctx.fillText(l, 640, 208 + i * 26));
  drawButton(ctx, 540, 352, 200, 48, '开始种菜', '#3E9B4F');
}

function drawSettle(ctx, state, season) {
  dimOverlay(ctx);
  const s = state.settle;
  panel(ctx, 390, 76, 500, 328);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`第 ${state.day} 天 · 日落结算`, 640, 122);
  ctx.font = '16px sans-serif';
  let y = 158;
  if (!s || s.lines.length === 0) {
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText('今天篮子是空的——明天多种点！', 640, y);
    y += 30;
  } else {
    for (const l of s.lines) {
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(`${l.name} ×${l.n}  @ ${l.unit}币${l.inSeason ? '（当季+50%）' : ''}  = ${l.sum}币`, 640, y);
      y += 28;
    }
  }
  ctx.fillStyle = '#B07E22';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`今日收入 ${s ? s.total : 0} 金币`, 640, y + 8);
  y += 42;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '15px sans-serif';
  ctx.fillText(s ? s.weatherNote : '', 640, y);
  y += 30;
  ctx.fillText(`累计已赚 ${state.inv.earned} / ${GOAL_COINS} 金币`, 640, y);
  drawButton(ctx, 540, 352, 200, 48, state.day >= TOTAL_DAYS ? '查看结果' : `开始第 ${state.day + 1} 天`, '#E4572E');
}

function drawOver(ctx, state) {
  dimOverlay(ctx);
  panel(ctx, 340, 76, 600, 328);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.won ? '温室修好啦！' : '一季结束了', 640, 138);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(
    state.won
      ? '28 天里你攒够了金币，晨光小院的温室重新亮起了灯。'
      : '金币还差一点——换个种法，下个春天再来！',
    640, 172,
  );
  const st = state.stats;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '16px sans-serif';
  const rows = [
    `累计收入 ${state.inv.earned} 金币 · 卖出 ${state.inv.soldCount} 个作物`,
    `播种 ${st.planted} 次 · 浇水 ${st.watered} 次 · 收获 ${st.harvested} 次 · 除虫 ${st.pests} 次`,
    `手头还剩 ${state.inv.coins} 金币`,
  ];
  rows.forEach((r, i) => ctx.fillText(r, 640, 214 + i * 30));
  drawButton(ctx, 540, 352, 200, 48, '再来一季 [R]', '#3E9B4F');
}

// ---------- 工具 ----------

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
