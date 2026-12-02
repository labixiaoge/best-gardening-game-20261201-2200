// 四季菜圃 · 晨光小院 — 全局常量：画布尺寸、布局、配色、目标。
// 画布固定 1280×480，与截图尺寸一致；所有布局坐标都从这里算出。

export const W = 1280;
export const H = 480;

// 顶部栏：季节日历 + 天气 + 目标进度 + 金币
export const TOP_BAR = { x: 0, y: 0, w: W, h: 56 };
// 底部栏：种子库存 + 收获篮 + 按钮
export const BOTTOM_BAR = { x: 0, y: 392, w: W, h: 88 };
// 左侧工具栏
export const TOOLBAR = { x: 8, y: 64, w: 56, h: 316 };
// 菜圃区（不含水井条）
export const GARDEN = { x: 76, y: 64, w: 1074, h: 316 };
// 水井条（右）
export const WELL_STRIP = { x: 1160, y: 64, w: 112, h: 316 };

// 苗床：3 列 × 2 行，中间一条石子小径
export const BED_COLS = 3;
export const BED_ROWS = 2;
export const BED_W = 346;
export const BED_H = 140;
export const BED_GAP_X = 18;
export const BED_GAP_Y = 16;
export const PATH_H = 20; // 两行苗床之间的石子小径高度

export const TOTAL_DAYS = 28;
export const DAYS_PER_SEASON = 7;
export const GOAL_COINS = 500; // 攒够 500 金币修好温室 = 通关
export const CAN_CAPACITY = 10; // 水壶容量
export const START_COINS = 20;
export const COMPOST_COST = 3;
export const COMPOST_FERTILITY = 100;
export const FERTILITY_PER_HARVEST = 30; // 每收获一次掉的肥力
export const FERTILITY_MIN_GROW = 40; // 肥力低于此值不生长

// 晨光配色：暖绿 + 土壤棕 + 作物亮色
export const PALETTE = {
  skyTop: '#FFE9A8',
  skyBottom: '#CDEED6',
  hill: '#A8D88A',
  hillFar: '#C4E6A8',
  fence: '#B08954',
  soilDry: '#9C6B43',
  soilMoist: '#6E4526',
  soilWet: '#4E2F18',
  soilEdge: '#7A4E2B',
  path: '#E8D9B0',
  pathStone: '#CBB98A',
  panel: '#FFF8E6',
  panelEdge: '#D9B36A',
  ink: '#3B2A18',
  inkSoft: '#6B4E2E',
  leaf: '#3E9B4F',
  leafDark: '#2C7A3A',
  stem: '#2F7A33',
  gold: '#F2B705',
  water: '#3FA7E8',
  red: '#E4572E',
};
