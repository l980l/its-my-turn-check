import { EVENTS, emit } from "../core/events.js";
import { COMBO_COLORS } from "../core/palette.js";
import { state } from "../core/state.js";

export function addGrowthEffect(kind, x, y, color = "#ffd166") {
  if (state.effects.length < 80) state.effects.push({ type: "hiddenGrowth", kind, x, y, color, life: 0.6, max: 0.6 });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const count = kind === "mastery" ? 20 : 10;
  for (let i = 0; i < count && state.particles.length < 280; i++) {
    const angle = (i * Math.PI * 2) / count;
    const speed = 1.6 + (i % 3) * 0.5;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      life: 0.35 + (i % 3) * 0.06,
      size: 2 + (i % 3),
      metal: true,
      drag: 0.92,
      angle,
      spin: i % 2 ? 7 : -7,
    });
  }
}

export function addBurst(x, y, color = "#53f0e4", n = 12) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 0.18 + Math.random() * 0.7;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.35 + Math.random() * 0.45,
      color,
      size: 4 + Math.random() * 3,
    });
  }
}

export function addTraitEffect(type, x, y, extra = {}) {
  state.effects.push({ type, x, y, life: extra.life || 0.42, max: extra.life || 0.42, ...extra });
  if (["shockwave", "magnet", "echo", "spark", "fork", "cross"].includes(type))
    emit(EVENTS.sound, { kind: type === "fork" || type === "cross" ? "echo" : type });
}

export function addCaptureBurst(x, y, combo) {
  const color = COMBO_COLORS[(combo - 1) % COMBO_COLORS.length];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 2.6 + Math.random() * 5.7;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.3 + Math.random() * 0.32,
      color,
      size: 3 + Math.random() * 7,
      drag: 0.95,
      metal: true,
      spin: (Math.random() - 0.5) * 20,
      angle: Math.random() * 6.28,
    });
  }
}

export function addHitBurst(x, y, combo) {
  const color = COMBO_COLORS[(combo - 1) % COMBO_COLORS.length];
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 1.2 + Math.random() * 2.5;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.2 + Math.random() * 0.18,
      color,
      size: 2 + Math.random() * 4,
      drag: 0.9,
      metal: true,
      spin: (Math.random() - 0.5) * 15,
      angle: Math.random() * 6.28,
    });
  }
}

export function addDeathBurst(x, y) {
  for (let i = 0; i < 34; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 0.6 + Math.random() * 2.3;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.72 + Math.random() * 0.55,
      color: i % 3 ? "#ff315d" : "#fff1f5",
      size: 7 + Math.random() * 13,
      shard: true,
      spin: (Math.random() - 0.5) * 18,
      angle: Math.random() * 6.28,
    });
  }
}

// Both lists are compacted in place: they are read and shortened on every frame.
function keepLiving(list, advance) {
  let kept = 0;
  for (let i = 0; i < list.length; i++) {
    const entry = list[i];
    advance(entry);
    if (entry.life > 0) list[kept++] = entry;
  }
  list.length = kept;
}

export function advanceParticles(dt) {
  keepLiving(state.particles, (particle) => {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= particle.drag || 0.93;
    particle.vy *= particle.drag || 0.93;
    particle.angle = (particle.angle || 0) + (particle.spin || 0) * dt;
    particle.life -= dt;
  });
}

export function advanceEffects(dt) {
  keepLiving(state.effects, (effect) => {
    effect.life -= dt;
  });
}
