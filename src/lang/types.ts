/** Til bo‘limi: so‘zlar JSON’da, o‘yin va takrorlash kodi hamma til uchun bitta. */
import type { LessonScreen } from "@/lib/types";
import type { Session } from "@/engine/session";

export interface Word {
  /** So‘zning o‘zi; ruschada urg‘u belgisi bilan */
  w: string;
  ipa: string;
  pos: string;
  uz: string;
  /** Shu tildagi sinonimlar: variantlarda birga chiqmaydi, yozishda ham qabul qilinadi */
  syn?: string[];
  /** Ma’nosi yaqin so‘zlar: faqat bir savolda variant bo‘lib uchrashmaydi */
  near?: string[];
  /** Misol gap, so‘zning o‘zi *yulduzcha* ichida */
  ex: string;
  exUz: string;
  /** Aniq narsa uchun rasm, mavhum so‘z uchun kichik vaziyat. Ikkalasi ham bo‘lmasa, misol gapning tarjimasi ko‘rsatiladi */
  pic?: string;
  scene?: string;
  /** Kulgili bog‘lanish: so‘z esdan chiqqanda ko‘rsatiladi */
  hook?: string;
  /** Fe’l bo‘lsa, bola qiladigan harakat */
  act?: string;
  /** Tarjimasini o‘qituvchi tekshirsin: sababi */
  check?: string;
  /* Ruscha otlar */
  g?: "m" | "f" | "n" | "pl";
  pl?: string;
  /** Fe’lning juftligi */
  pair?: string;
  /* Harflar oroli */
  read?: { w: string; uz: string; pic: string };
  spy?: boolean;
}

export interface LangLesson {
  title?: string;
  words: Word[];
  /** Yangi so‘z bo‘lmagan darsda mashq qilinadigan eski so‘zlar */
  focus?: string[];
  rule?: string;
  story: [string, string][];
}
export interface LangTopic {
  id: string;
  level: "A0" | "A1" | "A2" | "B1" | "B2";
  order: number;
  title: string;
  pic: string;
  kind: "letters" | "starter" | "words";
  lessons: LangLesson[];
}

export interface RuleItem {
  t: string;
  uz: string;
  /** Vagon raqami -> chalg‘ituvchi vagonlar */
  bad?: Record<string, string[]>;
  /** Tushib qolishi mumkin bo‘lgan vagonlar */
  drop?: number[];
  /** Boshqa tipik xato gaplar */
  wrong?: string[];
  /** Xato qadamni qayta bajarish uchun savol */
  ask: string;
  why?: string;
  /** Gap emas, bitta so‘z tanlanadigan mashq */
  pick?: string[];
}
export interface Rule {
  id: string;
  title: string;
  why: string;
  /** Ota-onalar sahifasidagi nomi */
  name: string;
  lesson: LessonScreen[];
  visual?: LessonScreen["visual"];
  items: RuleItem[];
}
export interface Sign {
  s: string;
  read: string;
  /** Josus harflarni lotincha o‘qisa chiqadigan xato o‘qilish */
  fake: string;
  uz: string;
  pic: string;
}
export interface LangInfo {
  code: string;
  name: string;
  /** "ingliz", "rus" */
  short: string;
  pic: string;
  voices: string[];
  keyboard: string[];
  helpers: string[];
  /** Misol gaplarda uchraydigan shakllar -> asosiy so‘z */
  forms?: Record<string, string>;
  numbers: string[];
  signs?: Sign[];
  /** Josus harf -> lotinchada nimaga o‘xshaydi */
  spies?: Record<string, string>;
}
export interface LangPack {
  info: LangInfo;
  rules: Rule[];
  topics: LangTopic[];
}

export type Game = "balon" | "juft" | "ilon" | "poyezd" | "josus";
export type Kind =
  | "eshit" | "oqi" | "soz" | "harf-bosh" // balon
  | "juft" | "juft-uz"
  | "ilon" | "ilon-eshit" | "yoz"
  | "gap" | "bosh-joy" | "qoida" // poyezd
  | "josus";

export interface Task {
  game: Game;
  kind: Kind;
  /** Shu topshiriq tekshiradigan so‘zlar */
  words: string[];
  options?: string[];
  /** Ma’no rasm bilanmi yoki o‘zbekcha yozuv bilanmi; bir savolda aralashmaydi */
  show?: "pic" | "uz";
  letters?: string[];
  sign?: Sign;
  /** 0 dan boshlab: xatolar ko‘paygan sari yordam ortadi */
  help: number;
  /** Qayta so‘ralgan yoki oraga qo‘yilgan topshiriq: sinov bahosiga kirmaydi */
  extra?: boolean;
  /** Gap topshiriqlari matematikadagi xato tartibi bilan o‘tadi */
  session?: Session;
}

export type Seg =
  | { t: "learn"; words: string[]; i: number }
  | { t: "rule"; rule: string }
  | { t: "game"; role: "isinish" | "oyin" | "sinov"; words: string[]; game: Game | null; choose?: Game[]; count: number }
  | { t: "story"; lines: [string, string][] }
  | { t: "end" };

export interface Run {
  topicId: string;
  kind: "dars" | "sinov" | "takror";
  no: number;
  segs: Seg[];
  at: number;
  queue: Task[];
  owed: { id: string; left: number; miss: number }[];
  phase: "ask" | "right" | "help";
  help: string[];
  played: Game[];
  right: number;
  total: number;
  coins: number;
  wrongRow: number;
}

/** 5 pog‘ona: ko‘rdim, tanidim, eshitib topdim, yozdim, gapda ishlatdim */
export const STEPS = ["Ko‘rdim", "Tanidim", "Eshitib topdim", "Yozdim", "Gapda ishlatdim"];
/** O‘rganilgan so‘z shuncha kundan keyin qaytadi */
export const DAYS = [1, 3, 7, 16, 35];

export interface WordState {
  s: boolean[];
  /** Nechanchi takrorda; -1 — hali o‘rganilmagan */
  box: number;
  due: number;
  miss: number;
}
export interface LangProgress {
  words: Record<string, WordState>;
  rules: Record<string, { seen: boolean; miss: number; due: number }>;
  lessons: Record<string, number>;
  tests: Record<string, number>;
  runs: Record<string, Run>;
  lastGame: Game | null;
  recent: boolean[];
  diff: number;
}
export const emptyLang = (): LangProgress => ({
  words: {},
  rules: {},
  lessons: {},
  tests: {},
  runs: {},
  lastGame: null,
  recent: [],
  diff: 0,
});
