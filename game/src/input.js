// 输入：鼠标点击与键盘。把画布坐标换算回逻辑坐标（画布固定 1280×480），
// 点击与按键都以回调交给 main.js 处理。

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(canvas, e);
    handlers.onMove(p.x, p.y);
  });
  canvas.addEventListener('click', (e) => {
    const p = toLogical(canvas, e);
    handlers.onClick(p.x, p.y);
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    handlers.onKey(e.key.toLowerCase());
  });
}

function toLogical(canvas, e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * canvas.width,
    y: ((e.clientY - r.top) / r.height) * canvas.height,
  };
}

// 工具栏：1 种子 2 水壶 3 手套 4 堆肥；N 结束一天；R 水井补水；M 静音
export const TOOL_KEYS = { 1: 'seed', 2: 'water', 3: 'glove', 4: 'compost' };
