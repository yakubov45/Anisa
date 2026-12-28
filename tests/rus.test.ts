import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { JosusHarf, josusSavoli } from "@/components/lang/JosusHarf";
import { langByCode } from "@/lang";
import { ochilganBolak } from "@/lang/kun";
import { command, isThing } from "@/lang/pack";
import { topicOpen } from "@/lang/run";
import { emptyLang, type Task } from "@/lang/types";
import { counts, LEVEL_GOAL, stressed } from "@/lang/validate";
import { sameWords, stripStress } from "@/lib/text";

const ru = langByCode("ru")!;
const mavzular = ru.topics.filter((t) => t.kind !== "letters");

test("rus tili: A1 780, A2 520, B1 1000 ta so‘z, 60 ta mavzu", () => {
  expect(counts(ru)).toEqual(LEVEL_GOAL.ru);
  expect(ru.topics.filter((t) => t.kind === "words")).toHaveLength(60);
  for (const t of mavzular.filter((x) => x.order >= 17)) for (const l of t.lessons) expect([5, 6], t.id).toContain(l.words.length);
});

/** Bolalar o‘ynab turgan mavzular: tartibi va id si o‘zgarsa, saqlangan yutuqlar yo‘qoladi yoki mavzu qulflanadi */
const ESKI = ["tanish", "harflar", "salomlashish", "oila", "kichik-sozlar", "uy", "sonlar-vaqt", "ranglar", "ovqat", "hayvonlar", "harakat-1", "shahar", "maktab-kasb", "tabiat", "tana-kiyim", "harakat-2", "qanday-qachon"];
test("eski mavzular joyida, yangilari ulardan keyin", () => {
  expect(ru.topics.slice(0, ESKI.length).map((t) => t.id)).toEqual(ESKI);
  expect(new Set(ru.topics.map((t) => t.order)).size).toBe(ru.topics.length);
});
test("ochilgan mavzu qulflanib qolmaydi", () => {
  for (let n = 0; n < ESKI.length; n++) {
    const lp = { ...emptyLang(), tests: Object.fromEntries(ESKI.slice(0, n + 1).map((id) => [id, 9])) };
    for (const id of ESKI.slice(0, n + 2)) expect(topicOpen(lp, ru, id), `${n}: ${id}`).toBe(true);
  }
});

test("yozish: ё va е bir xil, lotincha o‘xshash harflar qabul qilinadi", () => {
  expect(sameWords("елка", "ёлка", "ru")).toBe(true);
  expect(sameWords("cок", "сок", "ru")).toBe(true);
  expect(sameWords("cop", "сок", "ru")).toBe(false);
});

test("radio signal: har mavzuga bitta bo‘lak, urg‘usi va tarjimasi bor", () => {
  const s = ru.info.serial!;
  expect(s.parts).toHaveLength(60);
  for (const [matn, uz] of s.parts) {
    expect(uz.trim()).not.toBe("");
    expect(/[а-яё]/i.test(uz), uz).toBe(false);
    expect(/[a-z]/i.test(matn), matn).toBe(false);
    for (const w of matn.split(/\s+/)) expect(stressed(w), w).toBe(true);
  }
  expect(ochilganBolak(ru, { ...emptyLang(), tests: Object.fromEntries(mavzular.map((t) => [t.id, 10])) })).toBe(60);
});

test("kunlik narsalar, hafta mavzulari, bozor va buyruqlar", () => {
  for (const s of ru.info.surprises!) for (const [matn, uz] of [s.q, s.a]) for (const w of matn.split(/\s+/)) expect(uz && stressed(w), w).toBeTruthy();
  for (const h of ru.info.weeks!) for (const w of h.words) expect(ru.words.has(w), `${h.id}: ${w}`).toBe(true);
  for (const w of ru.info.things!.not!) expect(ru.words.has(w), w).toBe(true);
  expect([...ru.words.values()].filter((e) => isThing(ru, e)).length).toBeGreaterThan(60);
  const buyruq = [...ru.words.values()].filter((e) => command(ru, e));
  expect(buyruq.length).toBeGreaterThan(40);
  for (const e of buyruq) expect(stressed(e.cmd!), e.cmd).toBe(true);
});

test("Josus harf: har yozuv va har harf uchun bitta to‘g‘ri javob bor", () => {
  for (const sign of ru.info.signs!)
    for (const id of [...new Set([...sign.s.toLowerCase()])].map((h) => `harf:${h}`).concat("сок")) {
      const task = { game: "josus", kind: "josus", words: [id], sign, options: [], help: 0 } as Task;
      const s = josusSavoli(ru, task);
      const at = `${sign.s} ${id}`;
      if (id.startsWith("harf:")) expect(s.harf.toLowerCase(), at).toBe(id.slice(5));
      expect(s.variantlar, at).toHaveLength(3);
      expect(new Set(s.variantlar).size, at).toBe(3);
      expect(s.variantlar, at).toContain(s.togri);
      expect(s.oxshash, at).not.toBe(s.togri);
      expect(s.bolingan.replaceAll("-", ""), at).toBe(sign.read);
      expect(josusSavoli(ru, task), at).toEqual(s);
      for (const m of s.misollar) expect(stripStress(m), at).toContain(s.harf.toLowerCase());
    }
});

test("tipik xatolar: har qoidada kamida 5 ta mashq va o‘zbekcha solishtirish", () => {
  for (const id of ["rod", "litso", "v-da", "sanoq", "i-y", "oa", "koplik", "ni", "dan", "ga", "bilan", "otgan", "piyoda"]) {
    expect(ru.rule(id)!.items.length, id).toBeGreaterThanOrEqual(5);
  }
});

test("Josus harf ekrani: bitta harf ajratilgan, uchta javob, topilgach “Keyingi harf” ochiladi", () => {
  const sign = ru.info.signs!.find((s) => s.s === "МЕТРО")!;
  const task = { game: "josus", kind: "josus", words: ["harf:р"], sign, options: [sign.read, sign.fake], help: 0 } as Task;
  const chiz = (locked: boolean, tuzat = false) => renderToStaticMarkup(createElement(JosusHarf, { lang: ru, topic: ru.topic("harflar")!, task, locked, tuzat, onDone: () => {}, onNext: () => {} }));
  expect(chiz(false).match(/data-harf-josus/g)).toHaveLength(1);
  expect(chiz(false).match(/data-variant=/g)).toHaveLength(3);
  expect(chiz(false)).toContain("<b>P</b> ga o‘xshaydi. Lekin u josus!");
  expect(chiz(false)).not.toContain("data-keyingi");
  expect(chiz(false, true)).toContain("Shakliga aldanma. Metro so‘zini aytib ko‘r: met-r-o.");
  expect(chiz(true)).toContain("data-keyingi");
});
