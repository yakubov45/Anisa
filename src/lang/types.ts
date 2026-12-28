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
  /** Buyruq shakli ("Пры́гни!"). Bo‘lmasa, LangInfo.command.verb qolipi ishlaydi */
  cmd?: string;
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
/** Ikki tilli gap: shu tilda va o‘zbekcha */
export type Gap = [string, string];

/** Tanlovli hikoya. go: ikki yo‘l, uchinchi qiymat — keyingi tugun raqami. go bo‘lmasa, hikoya tugaydi */
export interface Tale {
  id: string;
  title: Gap;
  level: LangTopic["level"];
  pic: string;
  nodes: { t: Gap[]; pic?: string; go?: [string, string, number][] }[];
}
/** Kunlik kutilmagan narsa. mehmon: sirli mehmon o‘zi haqida gapiradi, bola kimligini topadi */
export interface Surprise {
  t: "topishmoq" | "hazil" | "mehmon";
  q: Gap;
  a: Gap;
  pic?: string;
  /** Faqat kattalarga (5-sinfdan) yoki faqat kichiklarga */
  kim?: "katta" | "kichik";
}
/** Hafta mavzusi: bezagi va o‘z so‘zlari bilan o‘yini */
export interface Week {
  id: string;
  title: string;
  pic: string;
  /** Sahifada sochilib turadigan rasmlar */
  decor: string[];
  task: string;
  words: string[];
  /** Bayram: faqat shu kunlarda chiqadi, "03-15" dan "03-28" gacha */
  vaqt?: [string, string];
}
/** Sirli xat yoki radio signal: har o‘tilgan mavzu bitta bo‘lak ochadi */
export interface Serial {
  title: string;
  /** public/rasmlar dagi rasm nomi */
  rasm: string;
  intro: string;
  parts: Gap[];
  end: string;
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

  /* ---- Quyidagilar ixtiyoriy: berilmagan o‘yin yoki bo‘lim shu tilda ko‘rinmaydi ---- */

  /**
   * Narsalar bilan o‘yinlar (Bozor, Detektiv). topics: narsa nomlari turgan mavzular, not: ulardan mos kelmaydigan so‘zlar,
   * mass: sanalmaydigan yoki doim ko‘plikdagi so‘zlar (milk, jeans).
   */
  things?: { topics: string[]; pets?: string[]; not?: string[]; mass?: string[] };
  /** Bozor gaplari: {w} — so‘z, {n} — son, {ws} — ko‘pligi. many bo‘lmasa, har narsadan bittadan so‘raladi */
  market?: { one: string; many?: string; thanks: string };
  /** Muntazam bo‘lmagan ko‘pliklar: knife -> knives */
  plurals?: Record<string, string>;
  /** Detektiv ishoralari: {a} — artikl, {w} — so‘z. hint: "u" ning ikki xilini tushuntiradi */
  detective?: { he: string; she: string; hint: string };
  /**
   * So‘z tartibi qat’iy til ("Qahramon adashdi" o‘yini): fe’l oxiriga surilsa yoki ot aniqlovchisidan oldin tursa, gap aniq xato bo‘ladi.
   * Ruschada tartib erkin, shuning uchun u yerda bu maydon yo‘q va o‘yin faqat qoidalar bilan ishlaydi.
   */
  order?: { subjects: string[]; determiners: string[] };
  /** Buyruqlar: {w} — so‘z. noun: tana a’zolari kabi otlar uchun ("Touch your {w}!"), nouns: ularning ro‘yxati, not: buyruq bo‘lib aytilmaydigan fe’llar (know) */
  command?: { verb?: string; noun?: string; nouns?: string[]; not?: string[] };
  tales?: Tale[];
  serial?: Serial;
  surprises?: Surprise[];
  /** Qo‘shimcha poyezdi: o‘zbekcha -da, -ga, -dan shakllari va shu tartibda ruschasi */
  cases?: { w: string; uz: string[]; ru: string[] }[];
  weeks?: Week[];
  /** Yuqori darajada topshiriq tili shu tilga o‘tadi: o‘zbekcha matn -> tarjimasi */
  ui?: Record<string, string>;
}
export interface LangPack {
  info: LangInfo;
  rules: Rule[];
  topics: LangTopic[];
}

export type Game = "balon" | "juft" | "ilon" | "poyezd" | "josus" | "bozor" | "buyruq" | "detektiv" | "hikoya" | "krossvord" | "aks" | "adashdi" | "uylar" | "qoshimcha";
export type Kind =
  | "eshit" | "oqi" | "soz" | "harf-bosh" // balon
  | "juft" | "juft-uz"
  | "ilon" | "ilon-eshit" | "yoz"
  | "gap" | "bosh-joy" | "qoida" // poyezd
  | "josus" | "bozor" | "buyruq" | "detektiv" | "hikoya" | "krossvord" | "aks"
  | "tuzat" // qahramon adashdi
  | "uylar" | "qoshimcha"; // faqat rus tilida

/** Detektivdagi gumonlanuvchi. id: to‘g‘risida so‘zning o‘zi, qolganlarida x1, x2, x3 */
export interface Suspect {
  id: string;
  pic: string;
  she: boolean;
  /** Qo‘lidagi narsalar: so‘z id lari */
  has: string[];
}
export interface CrossWord {
  id: string;
  text: string;
  x: number;
  y: number;
  down: boolean;
}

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
  /** Eshitiladigan yoki o‘qiladigan gaplar: buyurtma, buyruq, ishoralar */
  say?: string[];
  /** Bozor: nechta kerak */
  count?: number;
  suspects?: Suspect[];
  /** Qo‘shimcha poyezdi: 0 = -da, 1 = -ga, 2 = -dan */
  hol?: number;
  cross?: CrossWord[];
  /** Tanlovli hikoyaning id si */
  tale?: string;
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
  | { t: "game"; role: "isinish" | "oyin" | "sinov" | "joy" | "poyga"; words: string[]; game: Game | null; choose?: Game[]; count: number }
  | { t: "story"; lines: [string, string][] }
  | { t: "end" };

export interface Run {
  topicId: string;
  /** joy: boshlash joyini topadigan test, poyga: ikki kishilik o‘yin, hafta: hafta mavzusi */
  kind: "dars" | "sinov" | "takror" | "joy" | "poyga" | "hafta";
  no: number;
  segs: Seg[];
  at: number;
  queue: Task[];
  /** by: poygada qaysi o‘yinchi adashgani */
  owed: { id: string; left: number; miss: number; by?: 0 | 1 }[];
  phase: "ask" | "right" | "help";
  help: string[];
  played: Game[];
  right: number;
  total: number;
  coins: number;
  wrongRow: number;
  /** Shu o‘yinda yechilgan topshiriqlar (munchoqlar) */
  beads?: ("first" | "fixed")[];
  /** Joy topish testi: hozir tekshirilayotgan mavzu raqami */
  joy?: number;
  /** Poyga: mashinalar bosgan qadam, 1- va 2-o‘yinchi */
  race?: [number, number];
  /** Poyga: hozir kim javob beradi */
  turn?: 0 | 1;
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
  /** Joy topish testi topgan mavzu: shungacha hammasi ochiq */
  start?: string;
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
