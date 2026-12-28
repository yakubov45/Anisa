/** Bola profili: tanga, yulduz, xarid, takrorlanadigan xatolar. Sof funksiyalar. */
import type { Rng } from "@/lib/types";
import { LEVELS, levelProblems, twinOf } from "./problems";
import { next, proceed, submit, type Ctx, type Item, type Session, type SessionEvent } from "./session";
import type { LangProgress } from "@/lang/types";
import type { Rozilik } from "@/lib/reyting";
import type { Slot } from "@/shop/items";

export interface LevelResult {
  stars: number;
  passed: boolean;
}
export interface TopicProgress {
  lessonDone: boolean;
  /** Birga yechilgan misollar soni (0–3) */
  guided: number;
  levels: Record<number, LevelResult>;
  sessions: Record<number, Session>;
  /** Ko‘rilgan misollar: takror chiqmasligi uchun */
  seen: string[];
}
/** Xato turi keyingi kunlarda 1–2 marta qaytadi */
export interface Review {
  id: string;
  topicId: string;
  type: string;
  problem: Item["problem"];
  /** Qaysi kundan boshlab so‘raladi (kun raqami) */
  due: number;
  stage: 1 | 2;
}
export interface Profile {
  id: string;
  name: string;
  avatar: string;
  grade: number;
  coins: number;
  owned: string[];
  worn: Partial<Record<Slot, string>>;
  topics: Record<string, TopicProgress>;
  /** Ota-onalar sahifasi uchun: "mavzu/xato" -> necha marta */
  mistakes: Record<string, { count: number; day: number }>;
  reviews: Review[];
  /** Til bo‘limlari: "en", "ru" */
  langs?: Record<string, LangProgress>;
  /** Reytingga qo‘shilish haqidagi javobi. Hali so‘ralmagan bo‘lsa, yo‘q */
  reyting?: Rozilik;
  /** Qaysi kuni necha daqiqa mashq qilgani: kun raqami -> daqiqa. Oxirgi ikki hafta turadi */
  faol?: Record<number, number>;
  /** Shuncha daqiqadan keyin dam olish taklif qilinadi (ota-onalar sahifasida o‘zgaradi) */
  vaqt?: number;
}

export const COINS = { first: 3, fixed: 2, replay: 1, level: 10, threeStars: 10 };

export const newProfile = (id: string, name: string, avatar: string, grade: number): Profile => ({
  id,
  name,
  avatar,
  grade,
  coins: 0,
  owned: [],
  worn: {},
  topics: {},
  mistakes: {},
  reviews: [],
});

const emptyTopic = (): TopicProgress => ({ lessonDone: false, guided: 0, levels: {}, sessions: {}, seen: [] });
export const progressOf = (p: Profile, topicId: string): TopicProgress => p.topics[topicId] ?? emptyTopic();
const setTopic = (p: Profile, id: string, patch: Partial<TopicProgress>): Profile => ({
  ...p,
  topics: { ...p.topics, [id]: { ...progressOf(p, id), ...patch } },
});

/** Mahalliy vaqt bo‘yicha kun raqami */
export const dayOf = (d: Date) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);

export function levelOpen(p: Profile, topicId: string, level: number, guidedCount: number): boolean {
  if (!Number.isInteger(level) || level < 1 || level > LEVELS) return false;
  const t = progressOf(p, topicId);
  if (!t.lessonDone || t.guided < guidedCount) return false;
  return level === 1 || !!t.levels[level - 1]?.passed;
}

export const finishLesson = (p: Profile, topicId: string) => setTopic(p, topicId, { lessonDone: true });
export const finishGuided = (p: Profile, topicId: string, count: number) =>
  setTopic(p, topicId, { guided: Math.max(progressOf(p, topicId).guided, count) });

/** Boshlangan o‘yin bo‘lsa, aynan o‘sha joyidan davom etadi. */
export function startLevel(p: Profile, topicId: string, level: number, ctx: Ctx, today: number): Profile {
  const t = progressOf(p, topicId);
  if (t.sessions[level]) return p;
  const topic = ctx.topic(topicId);
  if (!levelOpen(p, topicId, level, topic.guided.length)) return p;

  const problems = levelProblems(topic, level, new Set(t.seen), ctx.rng);
  const due = p.reviews.filter((r) => r.due <= today).slice(0, 2);
  const warmup: Item[] = due.map((r) => ({
    problem: twinOf(ctx.topic(r.topicId), r.problem, r.type, [], ctx.rng),
    review: r.id,
    result: null,
  }));
  const session: Session = {
    topicId,
    level,
    replay: !!t.levels[level]?.passed,
    items: [...warmup, ...problems.map((problem): Item => ({ problem, result: null }))],
    index: 0,
    phase: "ask",
    fix: null,
  };
  const withSession = setTopic(p, topicId, {
    sessions: { ...t.sessions, [level]: session },
    seen: [...t.seen, ...problems.map((x) => x.key)].slice(-400),
  });
  // Shu misol bugun boshqa darajada yana chiqmasin.
  return { ...withSession, reviews: p.reviews.map((r) => (due.includes(r) ? { ...r, due: today + 1 } : r)) };
}

function applyEvents(p: Profile, s: Session, events: SessionEvent[], today: number): Profile {
  let out = p;
  for (const e of events) {
    if (e.type === "mistake") {
      const key = `${e.topicId}/${e.mistake}`;
      out = { ...out, mistakes: { ...out.mistakes, [key]: { count: (out.mistakes[key]?.count ?? 0) + 1, day: today } } };
    }
    if (e.type === "answered") {
      out = { ...out, coins: out.coins + (s.replay ? COINS.replay : e.first ? COINS.first : COINS.fixed) };
      out = { ...out, reviews: nextReviews(out.reviews, e.item, e.first, s.fix?.type ?? null, today) };
    }
    if (e.type === "finished") {
      const t = progressOf(out, s.topicId);
      const old = t.levels[s.level];
      const passed = e.stars >= 2;
      const bonus = !s.replay && passed ? COINS.level + (e.stars === 3 ? COINS.threeStars : 0) : 0;
      out = {
        ...setTopic(out, s.topicId, {
          levels: { ...t.levels, [s.level]: { stars: Math.max(old?.stars ?? 0, e.stars), passed: passed || !!old?.passed } },
        }),
        coins: out.coins + bonus,
      };
    }
  }
  return out;
}

function nextReviews(list: Review[], item: Item, first: boolean, type: string | null, today: number): Review[] {
  if (item.review) {
    const r = list.find((x) => x.id === item.review);
    if (!r) return list;
    if (!first) return list.map((x) => (x === r ? { ...x, stage: 1, due: today + 1 } : x));
    // 1-qaytish to‘g‘ri bo‘lsa, 3 kundan keyin yana bir marta; 2-si ham to‘g‘ri bo‘lsa, tamom.
    return r.stage === 1 ? list.map((x) => (x === r ? { ...x, stage: 2, due: today + 3 } : x)) : list.filter((x) => x !== r);
  }
  if (first || !type) return list;
  const id = `${item.problem.topic}/${type}`;
  const fresh: Review = { id, topicId: item.problem.topic, type, problem: item.problem, due: today + 1, stage: 1 };
  return [...list.filter((x) => x.id !== id), fresh].slice(-20);
}

const putSession = (p: Profile, s: Session): Profile =>
  setTopic(p, s.topicId, { sessions: { ...progressOf(p, s.topicId).sessions, [s.level]: s } });

export function answer(p: Profile, topicId: string, level: number, input: string, ctx: Ctx, today: number) {
  const s = progressOf(p, topicId).sessions[level];
  if (!s) return { profile: p, ok: false };
  const r = submit(s, input, ctx);
  return { profile: applyEvents(putSession(p, r.session), r.session, r.events, today), ok: r.ok };
}

export function proceedLevel(p: Profile, topicId: string, level: number, ctx: Ctx): Profile {
  const s = progressOf(p, topicId).sessions[level];
  return s ? putSession(p, proceed(s, ctx)) : p;
}

export function nextProblem(p: Profile, topicId: string, level: number, today: number): Profile {
  const s = progressOf(p, topicId).sessions[level];
  if (!s) return p;
  const r = next(s);
  return applyEvents(putSession(p, r.session), r.session, r.events, today);
}

/** Natija ekrani yopilgandagina tugagan o‘yin o‘chadi. */
export function closeLevel(p: Profile, topicId: string, level: number): Profile {
  const t = progressOf(p, topicId);
  if (t.sessions[level]?.phase !== "done") return p;
  const sessions = { ...t.sessions };
  delete sessions[level];
  return setTopic(p, topicId, { sessions });
}

/** Til darsidagi harakat natijasini profilga yozadi: tanga va xatolar hammasi bitta joyda. */
export function applyLang(p: Profile, code: string, r: { lp: LangProgress; coins: number; mistakes: string[] }, today: number): Profile {
  if (r.lp === p.langs?.[code]) return p;
  const mistakes = { ...p.mistakes };
  for (const key of r.mistakes) mistakes[key] = { count: (mistakes[key]?.count ?? 0) + 1, day: today };
  return { ...p, coins: p.coins + r.coins, mistakes, langs: { ...p.langs, [code]: r.lp } };
}

/** Yana bir daqiqa mashq qildi */
export const daqiqa = (p: Profile, today: number): Profile => ({
  ...p,
  faol: { ...Object.fromEntries(Object.entries(p.faol ?? {}).filter(([kun]) => Number(kun) > today - 14)), [today]: (p.faol?.[today] ?? 0) + 1 },
});

/* ---------- Do‘kon ---------- */

export function buy(p: Profile, item: { id: string; price: number; slot: Slot }): Profile {
  if (p.owned.includes(item.id) || p.coins < item.price) return p;
  return {
    ...p,
    coins: p.coins - item.price,
    owned: [...p.owned, item.id],
    worn: { ...p.worn, [item.slot]: item.id },
  };
}

export function toggleWear(p: Profile, item: { id: string; slot: Slot }): Profile {
  if (!p.owned.includes(item.id)) return p;
  const worn = { ...p.worn };
  if (worn[item.slot] === item.id) delete worn[item.slot];
  else worn[item.slot] = item.id;
  return { ...p, worn };
}

export type { Rng };
