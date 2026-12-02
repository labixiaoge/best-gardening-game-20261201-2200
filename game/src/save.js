// 整局状态：开局、快照与恢复。状态全部放在内存里，不依赖 localStorage
// （托管站不保证它）；截图预设直接改写这份状态。

import { TOTAL_DAYS, CAN_CAPACITY } from './config.js';
import { buildWeatherSeq } from './calendar.js';
import { makeBed } from './garden.js';
import { makeInventory } from './inventory.js';
import { makeAudio } from './audio.js';
import { makeParticles } from './particles.js';

export function createRun(seed) {
  const beds = [];
  for (let i = 0; i < 6; i++) beds.push(makeBed());
  return {
    seed,
    day: 1,
    phase: 'title', // title | day | settle | over
    weatherSeq: buildWeatherSeq(seed),
    beds,
    inv: makeInventory(),
    can: CAN_CAPACITY,
    tool: 'seed', // seed | water | glove | compost
    selectedSeed: 'radish',
    gardener: { x: 640, y: 300, tx: 640, ty: 300, watering: 0, facing: 1 },
    particles: makeParticles(),
    bees: [],
    frame: 0,
    audio: makeAudio(),
    message: '欢迎来到晨光小院！选一种子，点一块空地播种吧。',
    messageT: 240,
    settle: null, // { lines, total, weatherNote }
    stats: { planted: 0, watered: 0, harvested: 0, pests: 0, composts: 0 },
    shot: null,
    won: false,
    hoverBed: -1,
    mouse: { x: 0, y: 0 },
  };
}

export function weatherToday(state) {
  return state.weatherSeq[state.day - 1];
}

export function snapshot(state) {
  return JSON.parse(JSON.stringify({
    day: state.day, phase: state.phase, beds: state.beds,
    inv: state.inv, can: state.can, tool: state.tool,
    selectedSeed: state.selectedSeed, stats: state.stats,
  }));
}

export function restore(state, snap) {
  state.day = snap.day;
  state.phase = snap.phase;
  state.beds = snap.beds;
  state.inv = snap.inv;
  state.can = snap.can;
  state.tool = snap.tool;
  state.selectedSeed = snap.selectedSeed;
  state.stats = snap.stats;
}
