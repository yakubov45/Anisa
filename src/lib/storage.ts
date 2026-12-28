/**
 * Saqlashning yagona joyi. Bazaga o‘tganda faqat shu fayldagi load/save
 * almashtiriladi; qolgan kod localStorage borligini bilmaydi.
 */
import type { Profile } from "@/engine/profile";

const KEY = "momiq-matematika";
export const VERSION = 1;

export interface AppState {
  version: number;
  profiles: Profile[];
  activeId: string | null;
  sound: boolean;
}
export const emptyState = (): AppState => ({ version: VERSION, profiles: [], activeId: null, sound: true });

const isState = (x: unknown): x is AppState =>
  !!x && typeof x === "object" && Array.isArray((x as AppState).profiles) && (x as AppState).version === VERSION;

let lastText: string | null = null;
let lastState: AppState | null = null;
/** Brauzer saqlashga ruxsat bermasa, o‘yin shu oynada xotirada davom etadi. */
let memoryOnly = false;

export function load(): AppState {
  if (memoryOnly && lastState) return lastState;
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
  } catch {
    memoryOnly = true;
  }
  if (lastState && text === lastText) return lastState;
  lastText = text;
  lastState = emptyState();
  if (text) {
    try {
      const data: unknown = JSON.parse(text);
      if (isState(data)) lastState = data;
      else throw new Error("format");
    } catch {
      // Buzilgan yozuv yo‘qolib ketmasin: nusxasini saqlab, toza boshlaymiz.
      try {
        localStorage.setItem(`${KEY}-buzilgan`, text);
      } catch {}
    }
  }
  return lastState;
}

export function save(state: AppState): void {
  lastState = state;
  try {
    lastText = JSON.stringify(state);
    localStorage.setItem(KEY, lastText);
    memoryOnly = false;
  } catch {
    memoryOnly = true;
  }
}

/** Boshqa oynada o‘zgarsa, xabar beradi. */
export function onExternalChange(cb: () => void): () => void {
  const handler = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) cb();
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}
