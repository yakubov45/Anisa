/** Mavzu fayllari va o‘yin dvigateli o‘rtasidagi kelishuv. */

export type ItemKind = "olma" | "nok" | "gilos" | "konfet" | "shar";
export type Place = "ones" | "tens";

/** Rasmlar ma’lumot ko‘rinishida: mavzu fayli React’ni bilmaydi. */
export type Visual =
  | {
      t: "items";
      item: ItemKind;
      groups: { n: number; ghost?: boolean; glow?: boolean }[];
      /** Ikki savat bittaga qo‘shiladi */
      merge?: boolean;
      /** Bola har buyumga tegib sanaydi */
      tap?: boolean;
      /** Buyumlar birma-bir raqamlanadi */
      count?: boolean;
    }
  | {
      t: "line";
      from: number;
      to: number;
      start: number;
      hops: number[];
      /** true: boshlanish nuqtasidan keyingi sonlar yashiriladi */
      hide?: boolean;
      labels: "all" | "tens";
    }
  | {
      t: "blocks";
      tens: number;
      ones: number;
      outTens?: number;
      outOnes?: number;
      /** 1 ta o‘nlik ochilib, 10 ta birlik bo‘ladi */
      split?: boolean;
      glow?: Place;
    }
  | { t: "column"; a: number; b: number; op: "+" | "−"; result?: string; glow?: number; borrow?: boolean }
  | { t: "bar"; whole: string; parts: [string, string] }
  | { t: "expr"; parts: string[]; glow?: number[] }
  /** Gap poyezdi: so‘z yozilgan vagonlar */
  | { t: "train"; tokens: string[]; glow?: number[]; uz?: string; lang: string }
  /** Til uchi tishlar orasida (th tovushi) */
  | { t: "tongue" }
  | { t: "pic"; pic: string; text?: string };

/** Bola o‘zi harakat qiladigan topshiriqlar */
export type Interact =
  | { t: "basket"; item: ItemKind; have: number; spare: number }
  | { t: "take"; tens: number; ones: number }
  | { t: "hop"; from: number; to: number; start: number; steps: number[]; labels: "all" | "tens" }
  | { t: "train"; wagons: string[]; lang: string }
  | { t: "pick"; options: string[]; lang: string; say?: string };

export interface Step {
  /** Qadam qayerda: xato shu yerda bo‘lsa, ota-onaga ham shu nom ko‘rinadi */
  tag: string;
  ask: string;
  answer: string;
  hint: string;
  visual: Visual;
  /** Aynan shu qadamda hisoblanadigan kichik misol: 11 − 3 = □ */
  expr?: string[];
  /** Butun misolning javobi. Bola shuni yozsa, xato emas: hozir faqat shu qadam so‘ralayotgani aytiladi */
  whole?: string;
  /** Til bo‘limida: raqam yozish o‘rniga bitta vagon tanlanadi */
  options?: string[];
  lang?: string;
}

export interface Mistake {
  type: string;
  /** Bola aynan shu javobni yozsa, shu xato qilingan bo‘ladi */
  answer: string;
  title: string;
  why: string;
  /** Bolaning javobi, xato joyi ramkada */
  where: Visual;
  visual: Visual;
  redo: Step;
}

export interface Problem {
  /** Takrorlanmas kalit: savol turi + sonlar */
  key: string;
  topic: string;
  level: number;
  /** Savol turi: buyum-yoz, sakra, masala ... */
  form: string;
  /** Matematik tuzilishi: egizak misol shu bo‘yicha tanlanadi */
  shape: string;
  prompt: string;
  /** Ekrandagi tenglama; "□" o‘rniga bola javobi yoziladi */
  expr: string[];
  /** To‘liq tenglama, "□" noma’lum. Tekshiruv va izoh uchun */
  equation: string[];
  answer: string;
  /** Bo‘lsa, javob son emas, shu tildagi matn sifatida solishtiriladi */
  lang?: string;
  /** Boshqa to‘g‘ri javoblar */
  also?: string[];
  choices?: string[];
  visual?: Visual;
  interact?: Interact;
  /** Harakatli topshiriqda nima qilish kerakligi */
  action?: string;
  /** Javobni ustun ko‘rinishida yozish */
  column?: boolean;
  steps: Step[];
  mistakes: Mistake[];
}

export interface LessonScreen {
  text: string;
  visual: Visual;
  /** Bo‘lsa, bola javob bermaguncha dars davom etmaydi */
  ask?: {
    answer: string;
    hint: string;
    /** Aynan nima hisoblanishi: 11 − 3 = □ */
    expr?: string[];
    whole?: string;
    /** Birinchi xatodan keyin ko‘rinadigan osonroq rasm */
    visual?: Visual;
  };
}

export type Rng = () => number;
export type KeypadExtra = "minus" | "comma" | "frac";

export interface Topic {
  id: string;
  grade: 1 | 2 | 3 | 4 | 5;
  /** Sinf ichidagi tartibi */
  order: number;
  title: string;
  /** Xaritadagi qisqa belgi */
  sign: string;
  keys?: KeypadExtra[];
  /** Kompyuterda qahramon aytadigan umumiy maslahat */
  maslahat?: string;
  /** Xato turlari va ularning ota-ona uchun nomi */
  mistakeNames: Record<string, string>;
  lesson: LessonScreen[];
  guided: Problem[];
  /** slot: darajadagi tartib raqami, savol turlari navbat bilan kelishi uchun */
  generate(level: number, slot: number, rng: Rng): Problem;
  /** 3-xatodan keyin beriladigan osonroq misol */
  easier(problem: Problem, rng: Rng): Problem;
}
