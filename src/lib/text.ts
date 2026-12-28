/** Matnli javobni solishtirish. Harf kattaligi va tinish belgisi xato emas. */

const EN_SHORT: [RegExp, string][] = [
  [/\bcan't\b/g, "can not"],
  [/\bcannot\b/g, "can not"],
  [/\bwon't\b/g, "will not"],
  [/n't\b/g, " not"],
  [/\b(i)'m\b/g, "$1 am"],
  [/'re\b/g, " are"],
  [/'ll\b/g, " will"],
  [/'ve\b/g, " have"],
  [/\b(he|she|it|what|who|where|how|that|here|there|name)'s\b/g, "$1 is"],
  [/\blet's\b/g, "let us"],
];
/** Britan va Amerika yozilishi bir xil hisoblanadi */
const EN_SPELL: Record<string, string> = {
  colour: "color", colours: "colors", favourite: "favorite", favourites: "favorites", grey: "gray", mum: "mom", mums: "moms", mummy: "mommy",
  neighbour: "neighbor", neighbours: "neighbors", centre: "center", theatre: "theater", metre: "meter", litre: "liter", travelling: "traveling",
  programme: "program", jewellery: "jewelry", pyjamas: "pajamas", organise: "organize", realise: "realize", practise: "practice", okay: "ok",
};
/** Ko‘rinishi bir xil lotin harflari -> kirill */
const LOOKALIKE: Record<string, string> = { a: "а", b: "в", c: "с", e: "е", h: "н", k: "к", m: "м", o: "о", p: "р", t: "т", x: "х", y: "у" };

export const stripStress = (s: string) => s.replace(/\u0301/g, "");

/** Kompyuterda lotincha terilgan o‘xshash harflar kirillga o‘giriladi. Kichik harfda "b", "h", "m", "t", "k" kirillga o‘xshamaydi, shuning uchun ular faqat bosh harfda almashadi. */
export function toCyrillic(s: string): string {
  return [...s]
    .map((c) => {
      const low = c.toLowerCase();
      if (!(low in LOOKALIKE)) return c;
      if (c === low && !"aceopxy".includes(c)) return c;
      return c === low ? LOOKALIKE[low] : LOOKALIKE[low].toUpperCase();
    })
    .join("");
}

export function normalize(text: string, lang: string): string {
  let s = stripStress(text.normalize("NFC").replace(/[‘’ʼ`]/g, "'"));
  if (lang === "ru") s = toCyrillic(s).toLowerCase().replace(/ё/g, "е");
  else {
    s = s.toLowerCase();
    for (const [re, to] of EN_SHORT) s = s.replace(re, to);
  }
  s = s.replace(/[^\p{L}\p{N}\s'-]/gu, " ").replace(/\s+/g, " ").trim();
  return lang === "en" ? s.split(" ").map((w) => EN_SPELL[w] ?? w).join(" ") : s;
}

export const sameWords = (a: string, b: string, lang: string) => normalize(a, lang) === normalize(b, lang) && normalize(a, lang) !== "";
