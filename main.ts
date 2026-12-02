// 四季菜圃 · 晨光小院 — 参赛入口（Node 22，标准库 only）。
// 把本目录的 game/ 与 screenshots/ 交到 /output，并用 kit 自带的
// buildDossier 写出 /output/dossier.json（评委读的摘要）。
// 本地调试：mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// 两次运行的输出必须逐字节相同：这里只做文件复制与摘要生成，
// 不写时间戳、不读随机源、不遍历未排序的目录。

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// 与 gate 相同的上限：截图 4 张、每张 ≤256 KiB；game/ ≤993 项、≤48 MiB。
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier 拒绝：${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
