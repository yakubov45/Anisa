import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { langs } from "@/lang";
import { sentenceProblem } from "@/lang/rules";
import { counts } from "@/lang/validate";
import { seeded } from "@/lib/rng";
import { normalize } from "@/lib/text";

test("topshiriqdagi namuna xatolar tanib olinadi", () => {
  const find = (code: string, rule: string, given: string) => {
    const lang = langs.find((l) => l.code === code)!;
    const r = lang.rule(rule)!;
    return r.items.some((i) => sentenceProblem(lang, i.t, r, i, seeded(1)).mistakes.some((m) => normalize(m.answer, code) === normalize(given, code)));
  };
  expect(find("en", "he-she-it", "He is my mother.")).toBe(true);
  expect(find("en", "am-is-are", "I a doctor.")).toBe(true);
  expect(find("en", "tartib", "I pizza love.")).toBe(true);
  expect(find("en", "kop-s", "Two banana, please!")).toBe(true);
  expect(find("en", "fel-s", "She love music.")).toBe(true);
  expect(find("en", "a-an", "I have sister.")).toBe(true);
  expect(find("en", "th", "sink")).toBe(true);
  expect(find("ru", "rod", "Это мой мама.")).toBe(true);
  expect(find("ru", "litso", "Я читать слово.")).toBe(true);
  expect(find("ru", "v-da", "Я живу Ташкент.")).toBe(true);
  expect(find("ru", "sanoq", "Вот пять яблоко.")).toBe(true);
  expect(find("ru", "i-y", "мишка")).toBe(true);
  expect(find("ru", "oa", "moloko")).toBe(true);
});

test("so‘zlar soni", () => {
  // Eng kami: mazmun ko‘payishi mumkin, kamaymaydi
  const kamida: Record<string, Record<string, number>> = { en: { A1: 800, A2: 800, B1: 800, B2: 346 }, ru: { A1: 780, A2: 520, B1: 1000 } };
  for (const l of langs) for (const [daraja, n] of Object.entries(kamida[l.code])) expect(counts(l)[daraja], `${l.code} ${daraja}`).toBeGreaterThanOrEqual(n);
});

/* Foydalanuvchi bergan ro‘yxatlar: hamma so‘z darslarda bor */
test.runIf(existsSync("english words.json"))("english words.json dagi har bir so‘z mashqlarda bor", () => {
  const en = langs.find((l) => l.code === "en")!;
  const have = new Set([...en.words.keys()]);
  const list = Object.values(JSON.parse(readFileSync("english words.json", "utf8")).vocabulary as Record<string, { en: string }[]>).flat();
  expect(list.length).toBeGreaterThan(1200);
  expect(list.map((w) => w.en).filter((w) => !have.has(normalize(w, "en")))).toEqual([]);
});
test.runIf(existsSync("russian words.md"))("russian words.md dagi har bir so‘z mashqlarda bor", () => {
  const ru = langs.find((l) => l.code === "ru")!;
  const text = readFileSync("russian words.md", "utf8");
  const words = [...text.matchAll(/\d{1,3}([А-ЯЁ][а-яё\u0301 ]*(?: \/ [А-ЯЁ][а-яё\u0301]*)?)(?=[A-Z‘])/g)].flatMap((m) => m[1].split("/")).map((w) => w.trim());
  expect(words.length).toBeGreaterThan(195);
  const have = new Set([...ru.words.values()].map((w) => normalize(w.w, "ru")));
  expect(words.filter((w) => !have.has(normalize(w, "ru")))).toEqual([]);
});
