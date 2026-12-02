// 粒子：浇水的水花、金币弹出、收获星星、蜜蜂。全部按帧数推进，
// 与帧计数挂钩，截图模式跑固定帧数后画面逐字节可复现。

export function makeParticles() {
  return [];
}

// 水花：从壶嘴向下洒 6 滴（数量克制，画面是水线不是水团）
export function spawnWater(particles, x, y) {
  for (let i = 0; i < 6; i++) {
    particles.push({
      kind: 'drop',
      x: x + (i % 3) * 7 - 7,
      y: y + Math.floor(i / 3) * 4,
      vx: (i % 3) * 0.9 - 0.9,
      vy: 2.0 + (i % 3) * 0.6,
      life: 16,
      max: 16,
      size: 2 + (i % 2),
    });
  }
}

// 金币弹出：金色圆 + 上升
export function spawnCoins(particles, x, y, n) {
  for (let i = 0; i < n; i++) {
    particles.push({
      kind: 'coin',
      x: x + (i - (n - 1) / 2) * 14,
      y,
      vx: 0,
      vy: -1.6 - (i % 2) * 0.5,
      life: 30,
      max: 30,
      size: 7,
    });
  }
}

// 收获星星
export function spawnStars(particles, x, y) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    particles.push({
      kind: 'star',
      x, y,
      vx: Math.cos(a) * 1.6,
      vy: Math.sin(a) * 1.6 - 0.6,
      life: 18,
      max: 18,
      size: 3 + (i % 2),
    });
  }
}

export function updateParticles(particles) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    if (p.kind === 'drop') p.vy += 0.12;
    if (p.kind === 'coin' || p.kind === 'star') p.vy += 0.03;
    p.life -= 1;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.max);
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(63,167,232,${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'coin') {
      ctx.fillStyle = `rgba(242,183,5,${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,240,180,${a})`;
      ctx.beginPath();
      ctx.arc(p.x - 2, p.y - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255,214,64,${a})`;
      drawStarShape(ctx, p.x, p.y, p.size);
    }
  }
}

function drawStarShape(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const a2 = a + Math.PI / 5;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a2) * r * 0.45, y + Math.sin(a2) * r * 0.45);
  }
  ctx.closePath();
  ctx.fill();
}
