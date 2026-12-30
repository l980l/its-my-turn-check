import { EVENTS, on } from "../core/events.js";
import { audio, noise, tone } from "./engine.js";

function playSound(kind, chain = 1) {
  if (!audio.ctx) return;
  if (kind === "move") tone(330, 0.07, "triangle", 0.13, 1.35);
  if (kind === "capture") {
    // Half a semitone per chain, capped at a clean fifth above the base sound.
    const pitch = Math.pow(2, Math.min(12, Math.max(0, chain - 1)) / 24);
    tone(180 * pitch, 0.12, "sawtooth", 0.22, 0.55);
    tone(620 * pitch, 0.09, "square", 0.11, 0.72);
    noise(0.07, 0.12);
  }
  if (kind === "enemy") {
    tone(95, 0.11, "square", 0.1, 0.78);
    noise(0.045, 0.04);
  }
  if (kind === "upgrade") {
    tone(440, 0.13, "triangle", 0.16, 1.5);
    tone(660, 0.23, "sine", 0.13, 1.5);
  }
  if (kind === "death") {
    tone(180, 0.6, "sawtooth", 0.25, 0.18);
    noise(0.28, 0.14);
  }
  if (kind === "shockwave") tone(105, 0.2, "sawtooth", 0.12, 0.45);
  if (kind === "magnet") tone(250, 0.2, "sine", 0.1, 1.9);
  if (kind === "echo") tone(720, 0.16, "square", 0.09, 0.55);
  if (kind === "spark") tone(820, 0.09, "triangle", 0.09, 1.6);
}

export function initSoundEffects() {
  on(EVENTS.sound, ({ kind, chain }) => playSound(kind, chain));
}
