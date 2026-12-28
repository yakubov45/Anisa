/** Mavzu fayllari uchun umumiy asboblar. Mavzuning o‘zi src/topics/ da, har biri alohida faylda. */
import { judge } from "@/engine/problems";
import { sameText } from "./number";
import { shuffle } from "./rng";
import type { Mistake, Problem, Rng, Step, Topic, Visual } from "./types";

type Soz = string | number;

/** Manfiy sonni ham to‘g‘ri belgi bilan yozadi: −3 */
export const yoz = (x: Soz) => (typeof x === "number" ? String(x).replace("-", "−") : x);
/** Butun sondan o‘nli kasr: (25, 2) -> 0,25; (50, 2) -> 0,5 */
export function onli(n: number, xona: number): string {
  const s = String(Math.abs(n)).padStart(xona + 1, "0");
  const kasr = s.slice(s.length - xona).replace(/0+$/, "");
  return (n < 0 ? "−" : "") + s.slice(0, s.length - xona) + (kasr && xona ? `,${kasr}` : "");
}

/** Shart bajarilguncha tasodifiy tanlaydi. Shartlar keng, tez topiladi */
export function top<T>(yasa: () => T, mos: (x: T) => boolean): T {
  for (let i = 0; i < 100_000; i++) {
    const x = yasa();
    if (mos(x)) return x;
  }
  throw new Error("Shartga mos son topilmadi");
}

/* ---------- Bir xil yordam gaplari ---------- */

/** Jadvaldagi oldingi ko‘paytmadan bitta qadam: javobning o‘zini aytmaydi */
export const kopYordam = (a: number, b: number) => (b < 2 ? `${a} ni bir marta olamiz.` : `${a} · ${b - 1} = ${a * (b - 1)}. Yana ${a} ni qo‘sh.`);
export const bolYordam = (c: number, b: number) => `${b} ni nechaga ko‘paytirsak, ${c} chiqadi?`;
export const KASR_YORDAM = "Avval surat, keyin kasr chizig‘i, keyin maxraj.";
export const kasr = (surat: Soz, maxraj: number) => `${surat}/${maxraj}`;

/* ---------- Bo‘laklar ---------- */

export const ifoda = (parts: Soz[], glow?: number[], tartib?: number[]): Visual => ({
  t: "expr",
  parts: parts.map(yoz),
  ...(glow && { glow }),
  ...(tartib && { tartib }),
});

export const qadam = (tag: string, ask: string, answer: Soz, hint: string, visual: Visual, expr?: Soz[], extra?: Partial<Step>): Step => ({
  tag,
  ask,
  answer: yoz(answer),
  hint,
  visual,
  ...(expr && { expr: expr.map(yoz) }),
  ...extra,
});

export const xato = (type: string, answer: Soz, title: string, why: string, where: Visual, visual: Visual, redo: Step): Mistake => ({
  type,
  answer: yoz(answer),
  title,
  why,
  where,
  visual,
  redo,
});

/* ---------- Misol ---------- */

interface Yasama extends Pick<Problem, "form" | "shape" | "prompt" | "answer" | "steps" | "mistakes">, Partial<Pick<Problem, "visual" | "interact" | "action" | "column" | "shakl">> {
  equation: Soz[];
  expr?: Soz[];
  /** Masala matnining raqami: bir xil sonli ikki xil masala ikki xil misol */
  no?: number;
  /** Tenglamasi yo‘q (rasmdan o‘qiladigan) misolning o‘ziga xos belgisi */
  id?: string;
}

/** To‘g‘ri javobga, oldingi xatoga teng kelgan yoki son bo‘lmagan javoblar olib tashlanadi */
function toza(list: Mistake[], p: Pick<Problem, "answer" | "shakl">): Mistake[] {
  const out: Mistake[] = [];
  for (const m of list) {
    if (/NaN|Infinity|undefined/.test(m.answer) || /\/0$/.test(m.answer) || judge(p, m.answer).ok) continue;
    const teng = sameText(m.answer, p.answer);
    if (!out.some((o) => o.answer === m.answer || (!teng && sameText(o.answer, m.answer)))) out.push(m);
  }
  return out;
}

export function misol(topic: string, level: number, m: Yasama): Problem {
  const { no, id, equation, expr, steps, mistakes, ...qolgan } = m;
  // Bola qadamda butun misolning javobini yozsa, xato sanalmaydi
  const bilan = (s: Step): Step => (s.answer === m.answer || s.whole ? s : { ...s, whole: m.answer });
  const teng = equation.map(yoz);
  return {
    ...qolgan,
    key: `${m.form}${no ?? ""}|${id ?? teng.join("")}`,
    topic,
    level,
    equation: teng,
    expr: expr?.map(yoz) ?? teng,
    steps: steps.map(bilan),
    mistakes: toza(mistakes, m).map((x) => ({ ...x, redo: bilan(x.redo) })),
  };
}

/** To‘g‘ri javob, tipik xatolar, kamlik qilsa yaqin sonlar */
export function variantlar(rng: Rng, p: Problem, yaqin: Soz[] = [], soni = 4): string[] {
  const out = [p.answer];
  for (const v of [...p.mistakes.map((m) => m.answer), ...yaqin.map(yoz)]) {
    if (out.length >= soni) break;
    if (!out.some((o) => sameText(o, v))) out.push(v);
  }
  return shuffle(rng, out);
}

/* ---------- Mavzu ---------- */

interface MavzuTavsifi<F extends string, P> extends Omit<Topic, "guided" | "generate" | "easier"> {
  yasa(form: F, son: P, level: number, rng: Rng): Problem;
  /** 10 ta daraja: savol turlari navbat bilan keladi, sonlar har safar yangi */
  darajalar: { turlar: readonly F[]; son: (rng: Rng, form: F) => P }[];
  /** "Birga yechamiz": 3 ta misol */
  birga: [F, P][];
  /** 3-xatodan keyingi osonroq misol */
  oson(problem: Problem, rng: Rng): [F, P];
}

export function mavzu<F extends string, P>({ yasa, darajalar, birga, oson, ...tavsif }: MavzuTavsifi<F, P>): Topic {
  return {
    ...tavsif,
    guided: birga.map(([form, son]) => yasa(form, son, 1, () => 0)),
    generate(level, slot, rng) {
      const { turlar, son } = darajalar[level - 1];
      const form = turlar[slot % turlar.length];
      return yasa(form, son(rng, form), level, rng);
    },
    easier: (problem, rng) => yasa(...oson(problem, rng), 1, rng),
  };
}
