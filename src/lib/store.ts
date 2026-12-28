"use client";
import { useSyncExternalStore } from "react";
import * as P from "@/engine/profile";
import type { Ctx } from "@/engine/session";
import { langByCode } from "@/lang";
import * as R from "@/lang/run";
import { emptyLang, type Game, type LangProgress, type Run } from "@/lang/types";
import type { ShopItem } from "@/shop/items";
import type { Rozilik } from "./reyting";
import { load, onExternalChange, save, type AppState } from "./storage";
import { topicById } from "./topics";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function update(fn: (s: AppState) => AppState) {
  const before = load();
  const after = fn(before);
  if (after !== before) {
    save(after);
    emit();
  }
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const off = onExternalChange(cb);
  return () => {
    listeners.delete(cb);
    off();
  };
}

/** React’dan tashqarida kuzatish (reyting-mijoz.ts) */
export const kuzat = subscribe;

/** Server va birinchi chizishda null: saqlangan holat faqat brauzerda bor. */
export const useAppState = (): AppState | null => useSyncExternalStore(subscribe, load, () => null);
export function useProfile(): P.Profile | null {
  const s = useAppState();
  return s?.profiles.find((p) => p.id === s.activeId) ?? null;
}

const ctx: Ctx = {
  topic: (id) => {
    const t = topicById(id);
    if (!t) throw new Error(`Mavzu topilmadi: ${id}`);
    return t;
  },
  rng: Math.random,
};
const today = () => P.dayOf(new Date());
const editProfile = (fn: (p: P.Profile) => P.Profile) =>
  update((s) => {
    const i = s.profiles.findIndex((p) => p.id === s.activeId);
    if (i < 0) return s;
    const p = fn(s.profiles[i]);
    return p === s.profiles[i] ? s : { ...s, profiles: s.profiles.map((x, j) => (j === i ? p : x)) };
  });

export const langOf = (p: P.Profile | null, code: string): LangProgress => p?.langs?.[code] ?? emptyLang();
function editLang(code: string, fn: (lp: LangProgress, c: R.LangCtx) => LangProgress | R.Out): boolean | undefined {
  const lang = langByCode(code);
  if (!lang) return;
  let ok: boolean | undefined;
  editProfile((p) => {
    const r = fn(langOf(p, code), { lang, rng: Math.random, today: today() });
    const full: R.Out = "lp" in r ? r : { lp: r, coins: 0, mistakes: [] };
    ok = full.ok;
    return P.applyLang(p, code, full, today());
  });
  return ok;
}

export const langActions = {
  start: (code: string, topic: string, kind: Run["kind"], no: number) => editLang(code, (lp, c) => R.startRun(lp, topic, kind, no, c)),
  forward: (code: string, topic: string) => editLang(code, (lp, c) => R.forward(lp, topic, c)),
  choose: (code: string, topic: string, game: Game) => editLang(code, (lp, c) => R.chooseGame(lp, topic, game, c)),
  words: (code: string, topic: string, wrong: string[]) => editLang(code, (lp, c) => R.answerWords(lp, topic, wrong, c)),
  sentence: (code: string, topic: string, input: string) => editLang(code, (lp, c) => R.answerSentence(lp, topic, input, c)),
  proceed: (code: string, topic: string) => editLang(code, (lp, c) => R.proceedSentence(lp, topic, c)),
  next: (code: string, topic: string) => editLang(code, (lp, c) => R.nextTask(lp, topic, c)),
  switchGame: (code: string, topic: string) => editLang(code, (lp, c) => R.switchGame(lp, topic, c)),
  close: (code: string, topic: string) => editLang(code, (lp) => R.closeRun(lp, topic)),
};

export const actions = {
  addProfile(name: string, avatar: string, grade: number) {
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    update((s) => ({ ...s, profiles: [...s.profiles, P.newProfile(id, name, avatar, grade)], activeId: id }));
  },
  chooseProfile: (id: string | null) => update((s) => ({ ...s, activeId: id })),
  setGrade: (grade: number) => editProfile((p) => ({ ...p, grade })),
  /** Reyting javobi. Server javob berguncha boshqa bola kirgan bo‘lishi mumkin, shuning uchun raqami bilan */
  setReyting: (id: string, reyting: Rozilik | undefined) => update((s) => ({ ...s, profiles: s.profiles.map((p) => (p.id === id ? { ...p, reyting } : p)) })),
  toggleSound: () => update((s) => ({ ...s, sound: !s.sound })),

  finishLesson: (topicId: string) => editProfile((p) => P.finishLesson(p, topicId)),
  finishGuided: (topicId: string, count: number) => editProfile((p) => P.finishGuided(p, topicId, count)),
  startLevel: (topicId: string, level: number) => editProfile((p) => P.startLevel(p, topicId, level, ctx, today())),
  answer(topicId: string, level: number, input: string): boolean {
    let ok = false;
    editProfile((p) => {
      const r = P.answer(p, topicId, level, input, ctx, today());
      ok = r.ok;
      return r.profile;
    });
    return ok;
  },
  proceed: (topicId: string, level: number) => editProfile((p) => P.proceedLevel(p, topicId, level, ctx)),
  next: (topicId: string, level: number) => editProfile((p) => P.nextProblem(p, topicId, level, today())),
  closeLevel: (topicId: string, level: number) => editProfile((p) => P.closeLevel(p, topicId, level)),

  /** Bugun jami necha daqiqa bo‘lganini qaytaradi */
  daqiqa(): number {
    let n = 0;
    editProfile((p) => {
      const q = P.daqiqa(p, today());
      n = q.faol![today()];
      return q;
    });
    return n;
  },
  setVaqt: (vaqt: number) => editProfile((p) => ({ ...p, vaqt })),

  buy: (item: ShopItem) => editProfile((p) => P.buy(p, item)),
  toggleWear: (item: ShopItem) => editProfile((p) => P.toggleWear(p, item)),
};
