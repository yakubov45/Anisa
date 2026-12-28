/** So‘zlar to‘plamini tekshirish: `npm run sozlar` va testlar shu qoidalarni ishlatadi. */
import { normalize, stripStress } from "@/lib/text";
import { sentence, type Lang } from "./pack";
import type { LangTopic } from "./types";

const NAMES = ["ali", "laylo", "tom", "anna", "momiq", "momiqs", "bolt", "sara", "tashkent", "samarkand", "london", "али", "лайло", "анна", "тимур", "мадина", "момик", "ташкент", "ташкента", "ташкенте", "самарканд", "самарканда"];
export const VOWELS = /[аеёиоуыэюя]/gi;

/** Ko‘p bo‘g‘inli so‘zda urg‘u yoki ё bormi */
export const stressed = (w: string) => (stripStress(w).match(VOWELS) ?? []).length < 2 || /\u0301|ё/i.test(w);
const mixed = (w: string) => /[a-z]/i.test(w) && /[а-яё]/i.test(w);

export function validate(lang: Lang): string[] {
  const bad: string[] = [];
  const code = lang.code;
  const n = (s: string) => normalize(s, code);
  const seen = new Map<string, string>();
  const known = new Set([...lang.info.helpers, ...lang.info.numbers, ...NAMES].flatMap((w) => n(w).split(" ")));
  const forms = new Map(Object.entries(lang.info.forms ?? {}).map(([f, base]) => [n(f), n(base)]));

  /** Shu yoki oldingi mavzuning so‘zimi (inglizchada muntazam qo‘shimchalar bilan) */
  const allowed = (token: string): boolean => {
    if (known.has(token)) return true;
    const base = forms.get(token);
    if (base) return known.has(base);
    if (code === "ru") {
      // Kelishik va shaxs qo‘shimchalari: o‘zak bir xil bo‘lsa, so‘z tanish
      return [...known].some((k) => {
        const need = Math.max(3, Math.min(k.length, token.length) - 2);
        return k.length >= 3 && k.slice(0, need) === token.slice(0, need) && Math.abs(k.length - token.length) <= 4;
      });
    }
    const cut = (re: RegExp, to = "") => (re.test(token) ? [token.replace(re, to)] : []);
    const stems = [
      ...cut(/'s$/), ...cut(/s$/), ...cut(/es$/), ...cut(/ies$/, "y"),
      ...cut(/ed$/), ...cut(/d$/), ...cut(/ied$/, "y"), ...cut(/(.)\1ed$/, "$1"),
      ...cut(/ing$/), ...cut(/ing$/, "e"), ...cut(/(.)\1ing$/, "$1"), ...cut(/ly$/),
    ];
    return stems.some((x) => known.has(x));
  };

  const learn = (t: LangTopic) => {
    if (t.kind !== "letters") for (const l of t.lessons) for (const w of l.words) for (const f of [w.w, w.pl ?? "", w.pair ?? ""]) n(f).split(" ").forEach((x) => x && known.add(x));
  };
  for (const topic of lang.topics) {
    // Dastlabki mavzular qat’iy: faqat o‘tilgan so‘zlar. Keyin misolda shu darajaning istalgan so‘zi uchrashi mumkin (tarjimasi yonida turadi)
    if (topic.order >= (code === "ru" ? 4 : 3)) lang.topics.filter((t) => t.level === topic.level).forEach(learn);
    // Mavzu ichidagi so‘zlar bir-birining misolida uchrashi mumkin
    learn(topic);
    topic.lessons.forEach((lesson, li) => {
      const at = `${code}/${topic.id}/${li + 1}-dars`;
      for (const w of lesson.words) {
        const letter = topic.kind === "letters";
        const here = `${at} “${w.w}”`;
        const key = (letter ? "harf:" : "") + n(w.w);
        // ё va е alohida harf, lekin so‘zlarda bir xil
        const dup = letter ? "harf:" + w.w.toLowerCase() : key;
        if (seen.has(dup)) bad.push(`${here}: takror (${seen.get(dup)})`);
        seen.set(dup, at);
        for (const f of ["w", "ipa", "pos", "uz"] as const) if (!w[f]?.trim()) bad.push(`${here}: “${f}” bo‘sh`);
        if (!w.pic && !w.scene && !w.exUz) bad.push(`${here}: rasm ham, vaziyat ham yo‘q`);
        if (/[а-яё]/i.test(w.uz + w.exUz)) bad.push(`${here}: o‘zbekcha matnda kirill harfi`);
        if (letter) {
          if (!w.read) bad.push(`${here}: o‘qish so‘zi yo‘q`);
          else if (!stripStress(w.read.w).toLowerCase().includes(w.w.toLowerCase())) bad.push(`${here}: “${w.read.w}” da bu harf yo‘q`);
        } else {
          if (!w.ex || !w.exUz) bad.push(`${here}: misol gap yoki tarjimasi yo‘q`);
          const s = sentence(w.ex);
          if (n(s.target) !== n(w.w)) bad.push(`${here}: misolda *${s.target}* so‘zning o‘zi emas`);
          if (s.tokens.length < 3) bad.push(`${here}: misol gap juda qisqa`);
          if (s.tokens.length > 8) bad.push(`${here}: misol gap juda uzun`);
        }
        if (code === "ru") {
          for (const f of [w.w, w.pl ?? "", w.pair ?? "", w.ex, w.read?.w ?? ""])
            for (const t of f.replaceAll("*", "").split(/[\s—-]+/)) {
              if (mixed(t)) bad.push(`${here}: lotin harfi aralashgan “${t}”`);
              if (!stressed(t)) bad.push(`${here}: urg‘u yo‘q “${t}”`);
            }
          if (w.pos === "n" && !w.g) bad.push(`${here}: otning jinsi yo‘q`);
          if (w.pos === "v" && !w.pair) bad.push(`${here}: fe’lning juftligi yo‘q`);
          if (/[a-z]/i.test(w.w)) bad.push(`${here}: so‘zda lotin harfi bor`);
        }
      }
      for (const [text, uz] of [...lesson.words.filter((w) => w.ex).map((w) => [w.ex, w.exUz]), ...lesson.story]) {
        if (!uz?.trim()) bad.push(`${at}: tarjima yo‘q “${text}”`);
        for (const raw of text.replaceAll("*", "").split(/[\s—]+/)) {
          const parts = n(raw).split(" ").filter(Boolean);
          for (const p of parts) if (!allowed(p)) bad.push(`${at}: “${p}” hali o‘tilmagan (${text})`);
          if (code === "ru" && !stressed(raw)) bad.push(`${at}: urg‘u yo‘q “${raw}”`);
        }
      }
      if (lesson.story.length && (lesson.story.length < 3 || lesson.story.length > 5)) bad.push(`${at}: hikoya 3–5 gap bo‘lsin`);
      if (lesson.rule && !lang.rule(lesson.rule)) bad.push(`${at}: “${lesson.rule}” qoidasi yo‘q`);
    });
  }
  for (const r of lang.rules) {
    if (r.items.length < 5) bad.push(`${code}/${r.id}: kamida 5 ta mashq kerak`);
    for (const i of r.items) if (!i.ask || !i.uz || !i.t) bad.push(`${code}/${r.id}: bo‘sh maydon`);
  }
  return bad;
}

export const LEVEL_GOAL: Record<string, Record<string, number>> = { en: { A1: 800, A2: 800, B1: 800 }, ru: { A1: 780, A2: 520, B1: 1000 } };
export function counts(lang: Lang): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of lang.topics) if (t.kind !== "letters") out[t.level] = (out[t.level] ?? 0) + t.lessons.reduce((a, l) => a + l.words.length, 0);
  return out;
}
