/** Ota-onalar sahifasi uchun hisob: bola haqida saqlangan narsalardan xulosa. Faqat o‘qiydi. */
import { LEVELS } from "@/engine/problems";
import { dayOf, type Profile } from "@/engine/profile";
import { langByCode, langs } from "@/lang";
import { topicWords } from "@/lang/pack";
import { ruleTopic } from "@/lang/rules";
import { isLearned } from "@/lang/run";
import { topicById, topics } from "./topics";
import type { Topic } from "./types";
import { hozirgiMavzu, hozirgiSinf } from "./yol";

export const VAQT = { odatiy: 20, eng_kam: 10, eng_kop: 60, qadam: 5 };
export const kunlikVaqt = (p: Profile) => p.vaqt ?? VAQT.odatiy;

export const HAFTA = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

/** Shu haftaning dushanbasi: 1970-yil 1-yanvar payshanba edi */
const dushanba = (kun: number) => kun - ((kun + 3) % 7);
export function hafta(p: Profile, bugun = dayOf(new Date())): { kunlar: number[]; jami: number } {
  const kunlar = HAFTA.map((_, i) => p.faol?.[dushanba(bugun) + i] ?? 0);
  return { kunlar, jami: kunlar.reduce((a, b) => a + b, 0) };
}

export interface KopXato {
  nom: string;
  soni: number;
  /** Shu xil misol keyingi kunlarda yana so‘raladi */
  qaytadi: boolean;
  /** Xato qanday ko‘rinishda bo‘lishi: tenglama va noto‘g‘ri javob */
  misol?: { parts: string[]; javob: string; togri: string; til?: string };
  uyda: string;
}

const mavzu = (id: string): Topic | undefined => {
  const [til, qoida] = id.split(":");
  if (!qoida) return topicById(id);
  const lang = langByCode(til);
  return lang?.rule(qoida) ? ruleTopic(lang, qoida) : undefined;
};
const seeded = (n: number) => () => ((n = (n * 16807) % 2147483647), (n - 1) / 2147483646);

function namuna(t: Topic, tur: string): KopXato["misol"] {
  const rng = seeded(7);
  let zaxira: KopXato["misol"];
  for (let i = 0; i < LEVELS * 6; i++) {
    const p = t.generate((i % LEVELS) + 1, i, rng);
    const m = p.mistakes.find((x) => x.type === tur);
    if (!m) continue;
    const misol = { parts: p.lang ? ["□"] : p.equation, javob: m.answer, togri: p.answer, til: p.lang };
    // Qisqa va javobi oxirida turgan misol ota-onaga eng tushunarli
    if (p.lang || (misol.parts.length <= 5 && misol.parts.at(-1) === "□")) return misol;
    if (misol.parts.length <= 7) zaxira ??= misol;
  }
  return zaxira;
}

const UYDA = "Bolangiz bitta misolni sizga tushuntirib bersin. Birovga tushuntirish eng yaxshi mashq.";
const UYDA_TIL = "Shu qoida bilan bitta gapni bolangiz sizga aytsin. Keyin siz ataylab xato ayting, bolangiz tuzatsin.";

/** Eng ko‘p uchragan xato. Teng bo‘lsa, yaqinda bo‘lgani */
export function kopXato(p: Profile): KopXato | undefined {
  const royxat = Object.entries(p.mistakes).sort(([, a], [, b]) => b.count - a.count || b.day - a.day);
  for (const [kalit, { count }] of royxat) {
    const [id, tur] = [kalit.slice(0, kalit.lastIndexOf("/")), kalit.slice(kalit.lastIndexOf("/") + 1)];
    const t = mavzu(id);
    const nom = t?.mistakeNames[tur];
    if (!t || !nom) continue;
    return { nom, soni: count, qaytadi: p.reviews.some((r) => r.id === kalit), misol: namuna(t, tur), uyda: t.uyda ?? (id.includes(":") ? UYDA_TIL : UYDA) };
  }
}

export interface MavzuHoli {
  nom: string;
  qildi: number;
  jami: number;
  birlik?: string;
}

/** Bola boshlagan mavzular. Hali hech narsa boshlamagan bo‘lsa, navbatdagi matematika mavzusi */
export function mavzular(p: Profile): MavzuHoli[] {
  const out: MavzuHoli[] = topics
    .filter((t) => p.topics[t.id])
    .map((t) => ({ nom: t.title, qildi: Object.values(p.topics[t.id].levels).filter((l) => l.passed).length, jami: LEVELS }));
  for (const lang of langs) {
    const lp = p.langs?.[lang.code];
    if (!lp) continue;
    for (const t of lang.topics) {
      const sozlar = topicWords(t, lang);
      const korgan = sozlar.filter((id) => lp.words[id]);
      if (!korgan.length || !sozlar.length) continue;
      const nom = `${lang.info.name}: ${t.title[0].toLowerCase()}${t.title.slice(1)}`;
      out.push({ nom, qildi: korgan.filter((id) => isLearned(lp.words[id])).length, jami: sozlar.length, birlik: t.kind === "letters" ? "harf" : "so‘z" });
    }
  }
  if (!out.length) out.push({ nom: hozirgiMavzu(p, hozirgiSinf(p)).title, qildi: 0, jami: LEVELS });
  return out;
}
