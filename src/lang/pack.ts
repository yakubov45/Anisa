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

/* ---------- Narsalar, sanoq va qolip gaplar ---------- */

const VOWEL_START = /^(?!uni|use|eu|one)[aeiou]|^hour|^honest/i;
/** Ko‘plik: avval so‘zning o‘zidagi pl, keyin istisnolar, keyin inglizcha umumiy qoida */
export function plural(lang: Lang, e: Entry): string {
  const own = e.pl ?? lang.info.plurals?.[e.w];
  if (own) return own;
  if (/(s|x|z|ch|sh)$/.test(e.w)) return `${e.w}es`;
  if (/[^aeiou]y$/.test(e.w)) return `${e.w.slice(0, -1)}ies`;
  return `${e.w}s`;
}
/** Sanalmaydigan yoki doim ko‘plikdagi so‘z: "milk", "jeans" */
export const isMass = (lang: Lang, e: Entry) => !!lang.info.things?.mass?.includes(e.id);
/** Savatga solish yoki qo‘lda ushlab turish mumkin bo‘lgan, bitta rasmi bor narsa */
export function isThing(lang: Lang, e: Entry, pets = false): boolean {
  const t = lang.info.things;
  if (!t || e.pos !== "n" || !e.pic || t.not?.includes(e.id)) return false;
  return t.topics.includes(e.topicId) || (pets && !!t.pets?.includes(e.topicId));
}

/** Qolipni to‘ldiradi: "{n} {ws}, please!" -> "Two apples, please!" */
export function phrase(lang: Lang, tpl: string, e: Entry, n = 1): string {
  const a = isMass(lang, e) ? "" : VOWEL_START.test(e.w) ? "an" : "a";
  const text = tpl.replaceAll("{ws}", plural(lang, e)).replaceAll("{w}", e.w).replaceAll("{n}", lang.info.numbers[n - 1] ?? String(n)).replaceAll("{a} ", a && `${a} `);
  return text[0].toUpperCase() + text.slice(1);
}

/** So‘zga mos buyruq: "Jump!" yoki "Touch your nose!". Mos bo‘lmasa, null */
export function command(lang: Lang, e: Entry): string | null {
  const c = lang.info.command;
  if (!c || !e.pic || c.not?.includes(e.id)) return null;
  if (e.pos === "v" && e.act) return e.cmd ?? (c.verb ? phrase(lang, c.verb, e) : null);
  return c.noun && c.nouns?.includes(e.id) ? phrase(lang, c.noun, e) : null;
}

/**
 * Qahramonning xato gapi: fe’l o‘zbekchadagidek oxiriga tushadi ("I pizza love.") yoki
 * ot aniqlovchisidan oldinga o‘tadi ("This is mother my."). Aniq xato chiqmasa, null.
 */
export function wrongOrder(lang: Lang, e: Entry): string | null {
  const o = lang.info.order;
  if (!o || !e.ex || e.w.includes(" ")) return null;
  const { tokens, target } = sentence(e.ex);
  const low = tokens.map((t) => normalize(t, lang.code));
  const at = low.indexOf(normalize(target, lang.code));
  const end = /[.!?]+$/.exec(tokens.at(-1)!)?.[0] ?? "";
  if (end.includes("?") || tokens.slice(0, -1).some((t) => /[,.!?;:]$/.test(t))) return null;
  const bare = tokens.map((t, i) => (i === tokens.length - 1 ? t.slice(0, t.length - end.length) : t));
  if (e.pos === "v" && at === 1 && o.subjects.includes(low[0]) && at < tokens.length - 1) return [...bare.filter((_, i) => i !== at), bare[at]].join(" ") + end;
  if (e.pos === "n" && at > 1 && o.determiners.includes(low[at - 1])) {
    const out = [...bare];
    [out[at - 1], out[at]] = [out[at], out[at - 1]];
    return out.join(" ") + end;
  }
  return null;
}
