/** Mavzu fayllari va o‘yin dvigateli o‘rtasidagi kelishuv. */

export type ItemKind = "olma" | "nok" | "gilos" | "konfet" | "shar" | "koptok" | "xat" | "tanga" | "yulduz";
/** "onlik": 10 ta olmali quti */
export type Narsa = ItemKind | "onlik";
export type Place = "ones" | "tens";

export interface Toplam {
  item: Narsa;
  n: number;
  /** Oxirgi nechtasi xira: olib qo‘yilgan */
  xira?: number;
}

/** Bitta kasr rasmi: d ta teng bo‘lak, n tasi bo‘yalgan */
export interface KasrRasm {
  d: number;
  n: number;
  /** Ikkinchi rangda bo‘yalganlari: qo‘shilayotgan kasr */
  yana?: number;
  /** Bo‘yalganlarning oxirgi nechtasi xira: ayirilgan */
  xira?: number;
  yozuv?: string;
}

/** Son o‘qi. Hamma son butun: bol berilsa, bitta birlik 1/bol ga teng */
export interface Oq {
  from: number;
  to: number;
  start: number;
  hops: number[];
  /** true: boshlanish nuqtasidan keyingi sonlar yashiriladi */
  hide?: boolean;
  labels: "all" | "tens";
  /** Chiziqchalar orasi va yozuvlar orasi (katta sonlar uchun) */
  qadam?: number;
  belgi?: number;
  bol?: number;
  onli?: boolean;
  /** So‘ralayotgan nuqta: yozuvi o‘rnida "?" turadi */
  nuqta?: number;
  /** Alohida belgilangan son yoki sonlar: yetib borilishi kerak bo‘lgani, solishtirilayotganlari */
  nishon?: number | number[];
}

/** Lentaning bitta bo‘lagi. en: nisbiy kengligi */
export interface LentaQismi {
  yozuv?: string;
  en?: number;
  rang?: 1 | 2;
  xira?: boolean;
}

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
  | ({ t: "line" } & Oq)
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
  /**
   * Ustun usuli. glow: ajratilgan xona, o‘ngdan sanaladi. tepa: raqamlar ustidagi kichik sonlar (dildagi yoki qarz).
   * qatorlar: ko‘paytirishdagi oraliq natijalar. onli: verguldan keyingi xonalar soni
   */
  | { t: "column"; a: number; b: number; op: "+" | "−" | "·"; result?: string; glow?: number; borrow?: boolean; tepa?: string[]; ochirilgan?: boolean; qatorlar?: string[]; onli?: number }
  | { t: "bar"; whole: string; parts: [string, string] }
  /** tartib: amal belgilarining o‘rni, bajarilish tartibida (belgi ustiga 1, 2 yoziladi) */
  | { t: "expr"; parts: string[]; glow?: number[]; tartib?: number[] }
  /** Bir xil buyumlar to‘plami, 5 talik qatorda */
  | { t: "toplam"; narsa: Toplam }
  /** Teng guruhlar: 3 ta savatda 4 tadan olma. yon: guruhga kirmaganlari */
  | { t: "guruh"; soni: number; ichida: Toplam[]; yon?: Toplam[]; glow?: "ichida" | "yon" }
  /** Xona jadvali: har qatorda yuzlik, o‘nlik, birlik soni (chapdan kattasi). xira: birinchi qatordan olinganlari */
  | { t: "xona"; qator: number[][]; xira?: number[]; glow?: number }
  /** Ko‘paytirish yuzasi: tomonlari bo‘laklarga ajratilgan to‘rtburchak. ichi: kataklardagi yozuv, qatorma-qator */
  | { t: "yuza"; eni: number[]; boyi: number[]; ichi: string[]; glow?: number }
  /**
   * Birlik kataklardan to‘rtburchak. boya: nechta katak bo‘yalgan; ustma: [ustun, qator] kesishgan bo‘yoq (kasr · kasr).
   * tomon: yozuvlari. chet: atrofi ajratilgan (perimetr). toza: kataksiz chizma. bolik: 10 lik chegarasi
   */
  | { t: "katak"; eni: number; boyi: number; boya?: number; ustma?: [number, number]; tomon?: [string, string]; chet?: boolean; toza?: boolean; bolik?: boolean; ichi?: string }
  | { t: "kasr"; shakl: "doira" | "lenta"; bor: KasrRasm[]; orada?: string[] }
  /** Tarozidagi sirli quti: chapda qutilar va sharlar, o‘ngda sharlar. xira: ikkala tomondan olinganlari */
  | { t: "tarozi"; quti: number; chap: number; ong: number; xiraChap?: number; xiraOng?: number; guruh?: number }
  /** Lenta sxema: butuni ustida, bo‘laklari yonma-yon. ostida: har bo‘lak tagidagi yozuv. kim: yo‘l boshida turgan rasm (emoji) */
  | { t: "lenta"; qism: LentaQismi[]; ustida?: string; ostida?: string[]; kim?: string }
  /** Burchak usulida bo‘lish. qadam: nechta raqam topilgani; so‘ralayotgani natijada "?" turadi */
  | { t: "burchak"; a: number; b: number; qadam: number; qoldiq?: boolean; natija?: string }
  /** Termometr: at daraja. start berilsa, undan at gacha yurilgani ko‘rinadi. lift: daraja o‘rniga qavatlar */
  | { t: "termo"; from: number; to: number; at: number; start?: number; savol?: boolean; lift?: boolean }
  /** bosh bo‘sh bo‘lsa, shunchaki yirik sonlar */
  | { t: "jadval"; bosh: string[]; qator: string[][] }
  /** Oldin va keyin: ikkita rasm orasida pastga strelka */
  | { t: "otish"; dan: Visual; ga: Visual }
  /** Gap poyezdi: so‘z yozilgan vagonlar */
  | { t: "train"; tokens: string[]; glow?: number[]; uz?: string; lang: string }
  /** Til uchi tishlar orasida (th tovushi) */
  | { t: "tongue" }
  | { t: "pic"; pic: string; text?: string };

/** Bola o‘zi harakat qiladigan topshiriqlar */
export type Interact =
  | { t: "basket"; item: ItemKind; have: number; spare: number }
  | { t: "take"; tens: number; ones: number }
  | ({ t: "hop"; steps: number[] } & Omit<Oq, "hops" | "hide" | "nuqta">)
  /** Bo‘laklarga tegib bo‘yash. n: oldindan bo‘yalgani. Javob: hamma bo‘yalgani. yozuv: 3/10 o‘rniga 30 yoki 0,3 */
  | { t: "boya"; shakl: "doira" | "lenta"; d: number; n: number; yozuv?: "foiz" | "onli" }
  /** Buyumlarni guruhlarga bittadan teng ulashish. onlik: 10 talik qutilar ham bor, ular ochiladi, qoldiq so‘ralmaydi */
  | { t: "ulash"; item: ItemKind; jami: number; guruh: number; onlik?: boolean }
  /** Tarozining ikkala tomonidan bittadan shar olish. quti ko‘p bo‘lsa, oxirida qolgani qutilarga bo‘linadi */
  | { t: "olib"; chap: number; ong: number; quti?: number }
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
  shakl?: Shakl;
}

/** Javob qaysi ko‘rinishda bo‘lishi shart: 7/3 = 2 1/3 da qiymati teng bo‘lsa ham, ko‘chirib yozish javob emas */
export type Shakl = "aralash" | "kasr";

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
  shakl?: Shakl;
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
  /** Ekran sarlavhasi: bitta fikr. Bo‘lmasa, sarlavha o‘rnida mavzu nomi turadi */
  title?: string;
  /** Qahramonning gapi */
  text: string;
  visual: Visual;
  /** Rasm ostidagi xulosa: 1 ta quti = 1 ta o‘nlik */
  label?: string;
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
export type KeypadExtra = "minus" | "comma" | "frac" | "butun" | "qoldiq";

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
  /** Ota-onalar sahifasida: uyda 2 daqiqada qilinadigan mashq */
  uyda?: string;
  lesson: LessonScreen[];
  guided: Problem[];
  /** slot: darajadagi tartib raqami, savol turlari navbat bilan kelishi uchun */
  generate(level: number, slot: number, rng: Rng): Problem;
  /** 3-xatodan keyin beriladigan osonroq misol */
  easier(problem: Problem, rng: Rng): Problem;
}
