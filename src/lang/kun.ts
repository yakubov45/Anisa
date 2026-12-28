/** Kun va haftaga qarab o‘zgaradigan narsalar. Hech narsa saqlanmaydi: kun raqamidan hisoblanadi, shuning uchun hammada bir xil. */
import type { Lang } from "./pack";
import type { LangProgress, Surprise, Week } from "./types";

/** "03-15" ko‘rinishidagi sana (kun raqami mahalliy vaqtda hisoblangan) */
const sana = (day: number) => new Date(day * 86_400_000).toISOString().slice(5, 10);
/** Dushanbadan boshlanadigan hafta raqami */
export const haftaRaqami = (day: number) => Math.floor((day + 3) / 7);

/** Bayram mavzusi o‘z vaqtida chiqadi, qolganlari navbat bilan aylanadi. Natija: weeks ichidagi raqam */
export function haftaMavzusi(lang: Lang, day: number): number | null {
  const all = lang.info.weeks ?? [];
  if (!all.length) return null;
  const bugun = sana(day);
  // Yangi yil haftasi dekabrdan yanvarga o‘tadi: unda boshlanishi oxiridan katta
  const ichida = ([a, b]: [string, string]) => (a <= b ? bugun >= a && bugun <= b : bugun >= a || bugun <= b);
  const bayram = all.findIndex((w) => w.vaqt && ichida(w.vaqt));
  if (bayram >= 0) return bayram;
  const oddiy = all.flatMap((w, i) => (w.vaqt ? [] : [i]));
  return oddiy[haftaRaqami(day) % oddiy.length];
}
export const hafta = (lang: Lang, no: number): Week | undefined => lang.info.weeks?.[no];

/** Har kuni bitta kutilmagan narsa. Kattalarga juda bolalarchasi, kichiklarga qiyini chiqmaydi */
export function kunlik(lang: Lang, day: number, katta: boolean): Surprise | null {
  const list = (lang.info.surprises ?? []).filter((s) => !s.kim || s.kim === (katta ? "katta" : "kichik"));
  return list.length ? list[day % list.length] : null;
}

/** Sirli xatning ochilgan bo‘laklari: har o‘tilgan mavzu bittadan ochadi */
export const ochilganBolak = (lang: Lang, lp: LangProgress): number =>
  Math.min(lang.info.serial?.parts.length ?? 0, lang.topics.filter((t) => t.kind !== "letters" && lp.tests[t.id]).length);
