// 合成音效：全部 WebAudio 现场合成，不加载任何音频文件。
// 播种“噗”、浇水“哗”、收获“啵”、金币“叮”、点击、错误各一小段。

export function makeAudio() {
  return { ctx: null, muted: false };
}

function ensureCtx(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (audio.muted) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(audio, dur, vol, freq) {
  if (audio.muted) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq || 1200;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export const sfx = {
  plant(audio) { tone(audio, 300, 0.12, 'sine', 0.18, 140); noise(audio, 0.08, 0.1, 900); },
  water(audio) { noise(audio, 0.35, 0.16, 2400); tone(audio, 900, 0.25, 'sine', 0.05, 500); },
  harvest(audio) { tone(audio, 520, 0.1, 'triangle', 0.2, 780); tone(audio, 780, 0.14, 'triangle', 0.16, 1040); },
  coin(audio) { tone(audio, 1320, 0.09, 'square', 0.07); setTimeout(() => tone(audio, 1760, 0.16, 'square', 0.07), 70); },
  click(audio) { tone(audio, 700, 0.05, 'sine', 0.1); },
  error(audio) { tone(audio, 180, 0.15, 'sawtooth', 0.08, 120); },
  bee(audio) { tone(audio, 220, 0.2, 'sine', 0.05, 330); },
  pest(audio) { tone(audio, 440, 0.08, 'square', 0.08, 220); },
};
