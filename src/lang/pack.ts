/** JSON to‘plamini o‘yin uchun qulay ko‘rinishga keltiradi. */
import { normalize, stripStress } from "@/lib/text";
import type { LangLesson, LangPack, LangTopic, Rule, Word } from "./types";

export interface Entry extends Word {
  id: string;
  topicId: string;
  letter: boolean;
}
export interface Lang extends LangPack {
  code: string;
  word: (id: string) => Entry;
  words: Map<string, Entry>;
  topic: (id: string) => LangTopic | undefined;
  rule: (id: string) => Rule | undefined;
}

export const wordId = (w: string, code: string) => (code === "ru" ? stripStress(w).toLowerCase() : normalize(w, code));

export function makeLang(pack: LangPack): Lang {
  const code = pack.info.code;
  const words = new Map<string, Entry>();
  const topics = [...pack.topics].sort((a, b) => a.order - b.order);
  for (const t of topics)
    for (const l of t.lessons)
      for (const w of l.words) {
        const id = wordId(w.w, code);
        // Harflar orolidagi "а" bilan "а" bog‘lovchisi adashmasin
        const key = t.kind === "letters" && [...w.w].length === 1 ? `harf:${id}` : id;
        words.set(key, { ...w, id: key, topicId: t.id, letter: key.startsWith("harf:") });
      }
  return {
    ...pack,
    topics,
    code,
    words,
    word: (id) => words.get(id)!,
    topic: (id) => topics.find((t) => t.id === id),
    rule: (id) => pack.rules.find((r) => r.id === id),
  };
}

export const lessonWords = (l: LangLesson, lang: Lang, letters: boolean): string[] =>
  l.words.map((w) => {
    const id = wordId(w.w, lang.code);
    return letters && lang.words.has(`harf:${id}`) && [...w.w].length === 1 ? `harf:${id}` : id;
  });
export const topicWords = (t: LangTopic, lang: Lang): string[] => t.lessons.flatMap((l) => lessonWords(l, lang, t.kind === "letters"));

/** Gapni vagonlarga ajratadi; chiziqcha oldingi vagonga yopishadi. */
export const wagons = (text: string): string[] =>
  text.split(" ").reduce<string[]>((out, t) => {
    if (out.length && !/[\p{L}\p{N}]/u.test(t)) out[out.length - 1] += ` ${t}`;
    else out.push(t);
    return out;
  }, []);

/** "This is my *mother*." -> vagonlar va so‘z turgan joy */
export function sentence(ex: string): { tokens: string[]; plain: string; before: string; target: string; after: string } {
  const [before, target = "", after = ""] = ex.split("*");
  const plain = ex.replaceAll("*", "");
  return { tokens: wagons(plain), plain, before, target, after };
}

/** Ikkalasi bir savolda variant bo‘lib chiqsa, ikkita to‘g‘ri javob bo‘lib qoladimi */
export function clash(a: Entry, b: Entry, code: string): boolean {
  const n = (s: string) => normalize(s, code);
  if (a.id === b.id || n(a.w) === n(b.w)) return true;
  // "rad etmoq" va "rad qilmoq" bir xil: yordamchi fe’l hisobga olinmaydi
  const uz = (e: Entry) =>
    e.uz.toLowerCase().replace(/\(.*?\)/g, "").split(/[,;/]/).map((x) => x.trim().replace(/ (etmoq|qilmoq)$/, "")).filter(Boolean);
  if (uz(a).some((x) => uz(b).includes(x))) return true;
  const near = (x: Entry, y: Entry) => (x.near ?? []).some((s) => n(s) === n(y.w));
  if (near(a, b) || near(b, a)) return true;
  if (a.pic && a.pic === b.pic) return true;
  const syn = (x: Entry, y: Entry) => (x.syn ?? []).some((s) => n(s) === n(y.w));
  return syn(a, b) || syn(b, a);
}
