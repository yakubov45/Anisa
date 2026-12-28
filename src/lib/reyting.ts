/** Reyting: har bola qayerga yetgani. Sof funksiyalar: brauzer ham, server ham shu fayldan foydalanadi. */
import { LEVELS } from "@/engine/problems";
import type { Profile } from "@/engine/profile";
import { langByCode, langs } from "@/lang";
import { topicById, topics } from "./topics";
import { yulduzSoni } from "./yol";

/** Reyting vaqtincha to‘xtatilgan. Qaytarish: NEXT_PUBLIC_REYTING=1 qo‘yib, saytni qayta chiqarish kifoya */
export const REYTING_YOQ = process.env.NEXT_PUBLIC_REYTING === "1";

/** Profil rasmlari va sinflar. Server boshqasini qabul qilmaydi */
export const AVATARLAR = [
  ["🦊", "Tulki"],
  ["🐼", "Panda"],
  ["🦉", "Boyo‘g‘li"],
  ["🐬", "Delfin"],
  ["🦁", "Sher"],
  ["🐢", "Toshbaqa"],
  ["🦄", "Yakkashox"],
  ["🤖", "Robot"],
] as const;
export const SINFLAR = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Bolaning javobi, o‘z profilida turadi. Hali so‘ralmagan bo‘lsa, yo‘q */
export type Rozilik = { rozi: false } | Azo;
export interface Azo {
  rozi: true;
  /** Reytingdagi qatorning tasodifiy raqami */
  id: string;
  /** Maxfiy kalit: qatorni faqat shu qurilma o‘zgartira oladi */
  kalit: string;
  /** Reytingda ko‘rinadigan taxallus */
  nom: string;
}

/** Bitta fanda yetib borilgan eng uzoq mavzu */
export interface Joyi {
  mavzu: string;
  /** Shu mavzuda o‘tilgan darajalar (tillarda darslar) soni */
  otgan: number;
  /** Mavzu to‘liq o‘tildi: tillarda katta sinov ham */
  tugadi: boolean;
}
/** Brauzerdan ketadigan narsa shu, boshqa hech nima emas */
export interface Qator {
  nom: string;
  rasm: string;
  sinf: number;
  yulduz: number;
  /** Fan kodi -> joyi. Boshlanmagan fan yozilmaydi */
  joy: Record<string, Joyi>;
}
export interface RoyxatQatori extends Qator {
  men?: boolean;
}

const MATEMATIKA = "mat";
export const fanlar = [{ kod: MATEMATIKA, nom: "Matematika" }, ...langs.map((l) => ({ kod: l.code, nom: l.info.name }))];
/** Mavzudagi darajalar soni. Bunday fan yoki mavzu bo‘lmasa, yo‘q */
export const bosqichlar = (fan: string, mavzu: string): number | undefined => (fan === MATEMATIKA ? topicById(mavzu) && LEVELS : langByCode(fan)?.topic(mavzu)?.lessons.length);
export const engKopYulduz = topics.length * LEVELS * 3;

/* ---------- Taxallus ---------- */

export const NOM_ENG = 14;
/** O‘, g‘ va tutuq belgisi qaysi klaviaturada terilmasin, bir xil bo‘ladi */
export const nomniTozala = (s: string) =>
  s
    .replace(/[ʻʼ`´'‘’]/g, "'")
    .normalize("NFKC")
    .trim()
    .replace(/([og])'/gi, "$1‘")
    .replace(/'/g, "’");
/** Bitta so‘z, faqat lotin yoki kirill harflari */
export const nomTogri = (s: string) => s.length >= 2 && s.length <= NOM_ENG && /^[A-Za-zÀ-ÖØ-öø-ɏЀ-ҁҊ-ԯ][A-Za-zÀ-ÖØ-öø-ɏЀ-ҁҊ-ԯ‘’]+$/.test(s);
/** Profildagi nom reytingga to‘g‘ri kelsa, tayyor turadi. Ikki so‘z bo‘lsa, biri familiya bo‘lishi mumkin: bola o‘zi yozadi */
export function taklifNom(nom: string): string {
  const n = nomniTozala(nom);
  return nomTogri(n) ? n : "";
}

/* ---------- Bola qayerga yetgan ---------- */

function matematika(p: Profile): Joyi | undefined {
  const otgan = (id: string) => Object.values(p.topics[id].levels).filter((l) => l.passed).length;
  const boshlangan = topics.filter((t) => p.topics[t.id]);
  // Shunchaki ochib ko‘rilgan mavzu emas, darajasi o‘tilgan eng uzoq mavzu
  const t = boshlangan.filter((x) => otgan(x.id) > 0).at(-1) ?? boshlangan.filter((x) => p.topics[x.id].lessonDone).at(-1);
  if (!t) return;
  const n = Math.min(otgan(t.id), LEVELS);
  return { mavzu: t.id, otgan: n, tugadi: n === LEVELS };
}

function til(p: Profile, kod: string): Joyi | undefined {
  const lp = p.langs?.[kod];
  // Boshlangan dars yoki sinov ham hisob. Poyga, takrorlash va joy topish testi mavzuga yetgani emas
  const boshlagan = (id: string) => ["dars", "sinov"].includes(lp?.runs[id]?.kind ?? "");
  const t = lp && langByCode(kod)!.topics.filter((x) => lp.lessons[x.id] || lp.tests[x.id] || boshlagan(x.id)).at(-1);
  return t && { mavzu: t.id, otgan: Math.min(lp.lessons[t.id] ?? 0, t.lessons.length), tugadi: !!lp.tests[t.id] };
}

export function qatorOf(p: Profile, nom: string): Qator {
  const joy = fanlar.map(({ kod }) => [kod, kod === MATEMATIKA ? matematika(p) : til(p, kod)] as const).filter(([, j]) => j);
  return {
    nom,
    rasm: AVATARLAR.some(([a]) => a === p.avatar) ? p.avatar : AVATARLAR[0][0],
    sinf: p.grade,
    yulduz: yulduzSoni(p),
    joy: Object.fromEntries(joy) as Qator["joy"],
  };
}

/** "3-sinf, Qoldiqli bo‘lish, 4-daraja": xaritadagi karta bilan bir xil, navbatdagi daraja aytiladi */
export function joyMatni(fan: string, j: Joyi | undefined): string {
  if (!j) return "hali boshlanmagan";
  const mat = fan === MATEMATIKA ? topicById(j.mavzu) : undefined;
  const dars = langByCode(fan)?.topic(j.mavzu);
  // Sahifa eskiroq bo‘lsa, yangi qo‘shilgan mavzuni hali tanimaydi
  if (!mat && !dars) return "yangi mavzuda";
  const bosh = mat ? `${mat.grade}-sinf` : dars!.level === "A0" ? "A1" : dars!.level;
  const oxiri = j.tugadi ? "to‘liq o‘tildi" : mat ? `${Math.min(j.otgan + 1, LEVELS)}-daraja` : j.otgan >= dars!.lessons.length ? "katta sinov" : `${j.otgan + 1}-dars`;
  return `${bosh}, ${(mat ?? dars!).title.replace(/[!?.]+$/, "")}, ${oxiri}`;
}

/* ---------- O‘rinlar ---------- */

/** Yulduz olgan yoki tillarda bitta dars tugatgan bola ko‘rinadi. Hali boshlamagani ro‘yxatni ko‘ra oladi, xolos */
export const korinadi = (q: Pick<Qator, "yulduz" | "joy">) => q.yulduz > 0 || Object.values(q.joy).some((j) => j.otgan > 0 || j.tugadi);

/** Yulduzi tenglar bitta o‘rinda turadi: 1, 1, 3 */
export function tartibla<Q extends Qator>(list: Q[]): (Q & { orin: number })[] {
  const saf = list.filter(korinadi).sort((a, b) => b.yulduz - a.yulduz || a.nom.localeCompare(b.nom, "uz"));
  return saf.map((q) => ({ ...q, orin: saf.findIndex((x) => x.yulduz === q.yulduz) + 1 }));
}
