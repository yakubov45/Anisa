"use client";
/**
 * Til ovozining yagona joyi. mp3 fayllarga o‘tilganda faqat say() almashtiriladi:
 * masalan, new Audio(`/audio/${code}/${text}.mp3`).play().
 */
import { useEffect, useSyncExternalStore } from "react";
import { stripStress } from "@/lib/text";
import { langByCode } from "./index";

const listeners = new Set<() => void>();
let waited = false;
let started = false;

/** Ovozlar ro‘yxati kech yuklanadi: voiceschanged hodisasini kutamiz, 2,5 soniyadan keyin "ovoz yo‘q" deymiz. */
function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  const tell = () => listeners.forEach((l) => l());
  if (!("speechSynthesis" in window)) {
    waited = true;
    return;
  }
  speechSynthesis.getVoices();
  speechSynthesis.addEventListener("voiceschanged", tell);
  setTimeout(() => {
    waited = true;
    tell();
  }, 2500);
}

function voiceFor(code: string): SpeechSynthesisVoice | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const all = speechSynthesis.getVoices();
  const same = (v: SpeechSynthesisVoice, want: string) => v.lang.replace("_", "-").toLowerCase() === want.toLowerCase();
  for (const want of langByCode(code)?.info.voices ?? []) {
    const hit = all.find((v) => same(v, want) && v.localService) ?? all.find((v) => same(v, want));
    if (hit) return hit;
  }
}

/** So‘z yoki gapni aytadi. Ovoz bo‘lmasa false. */
export function say(text: string, code: string, slow = false): boolean {
  const voice = voiceFor(code);
  if (!voice) return false;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(stripStress(text).replaceAll("*", ""));
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = slow ? 0.6 : 0.85;
    speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function useVoice(code: string): "wait" | "yes" | "no" {
  useEffect(start, []);
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => (voiceFor(code) ? "yes" : waited ? "no" : "wait"),
    () => "wait",
  );
}
