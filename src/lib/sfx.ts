"use client";
import { load } from "./storage";

let ctx: AudioContext | null = null;

function tone(freq: number, at: number, len: number, volume: number, type: OscillatorType = "triangle") {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + len + 0.02);
}

/** Qisqa yumshoq tovushlar. Xatoda qo‘rqinchli ovoz yo‘q: "hmm" past va mayin. */
export function sfx(name: "pop" | "yay" | "hmm" | "win" | "coin") {
  if (!load().sound || typeof AudioContext === "undefined") return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    if (name === "pop") tone(520, 0, 0.09, 0.08, "sine");
    if (name === "hmm") {
      tone(330, 0, 0.18, 0.07, "sine");
      tone(392, 0.16, 0.24, 0.07, "sine");
    }
    if (name === "yay") [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.28, 0.12));
    if (name === "coin") [988, 1319].forEach((f, i) => tone(f, i * 0.08, 0.3, 0.09));
    if (name === "win") [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.4, 0.12));
  } catch {
    // Tovush chiqmasa ham o‘yin davom etadi.
  }
}
