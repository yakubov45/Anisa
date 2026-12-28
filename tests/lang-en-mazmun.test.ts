/** Ingliz tilining lang.json dagi qo‘shimchalari: sirli xat, kutilmagan savollar, haftalar, hikoyalar, joy topish, poyga */
import { expect, test } from "vitest";
import { langs } from "@/lang";
import { haftaMavzusi, kunlik, ochilganBolak } from "@/lang/kun";
import { plural, topicWords } from "@/lang/pack";
import * as R from "@/lang/run";
import { counts } from "@/lang/validate";
import { emptyLang, type LangProgress } from "@/lang/types";
import { seeded } from "@/lib/rng";
import { tugat } from "./lang-en.yordam";

const lang = langs.find((l) => l.code === "en")!;
const c = (seed: number) => ({ lang, rng: seeded(seed), today: 20816 });
const { serial, surprises, weeks, tales } = lang.info;
const bilgan = (n: number): LangProgress => ({
  ...emptyLang(),
  words: Object.fromEntries(lang.topics.slice(0, n).flatMap((t) => topicWords(t, lang)).map((w) => [w, { s: [true, false, false, false, false], box: -1, due: 0, miss: 0 }])),
  tests: Object.fromEntries(lang.topics.slice(0, n).map((t) => [t.id, 9])),
}) as LangProgress;

test("har darajada kamida 800 so‘z, B2 dan tashqari kamida 60 mavzu", () => {
  const n = counts(lang);
  for (const l of ["A1", "A2", "B1"]) expect(n[l], l).toBeGreaterThanOrEqual(800);
  expect(lang.topics.filter((t) => t.level !== "B2").length).toBeGreaterThanOrEqual(60);
});

test("sirli xat 60 bo‘lak va mavzular hammasini ochishga yetadi", () => {
  expect(serial!.parts).toHaveLength(60);
  for (const [en, uz] of serial!.parts) expect(en && uz, en).toBeTruthy();
  expect(ochilganBolak(lang, emptyLang())).toBe(0);
  expect(ochilganBolak(lang, bilgan(5))).toBe(5);
  expect(ochilganBolak(lang, bilgan(lang.topics.length))).toBe(60);
});

test("kutilmagan savollar: 60 tadan ko‘p, takrorsiz, yosh bo‘yicha ajraladi", () => {
  expect(surprises!.length).toBeGreaterThanOrEqual(60);
  expect(new Set(surprises!.map((s) => s.q[0])).size).toBe(surprises!.length);
  expect(new Set(surprises!.map((s) => s.t))).toEqual(new Set(["topishmoq", "hazil", "mehmon"]));
  for (const katta of [true, false]) {
    const bir = Array.from({ length: 56 }, (_, i) => kunlik(lang, 20816 + i, katta)!);
    expect(new Set(bir.map((s) => s.q[0])).size).toBe(56);
    expect(bir.some((s) => s.kim === (katta ? "kichik" : "katta"))).toBe(false);
  }
});

test("12 haftalik mavzu: hamma so‘z darslarda bor, har biri o‘ynaladi, Navro‘z vaqtida chiqadi", () => {
  expect(weeks).toHaveLength(12);
  weeks!.forEach((w, no) => {
    expect(w.words.filter((id) => !lang.words.has(id)), w.id).toEqual([]);
    const id = lang.topics[0].id;
    const x = c(no);
    const lp = tugat(R.startRun(emptyLang(), id, "hafta", no, x), id, x);
    expect(lp.runs[id].total).toBeGreaterThan(0);
    expect(lp.lessons).toEqual({});
  });
  const kun = Date.UTC(2027, 2, 21) / 86_400_000;
  expect(weeks![haftaMavzusi(lang, kun)!].id).toBe("navroz");
  const yil = new Set(Array.from({ length: 365 }, (_, i) => haftaMavzusi(lang, kun + i)));
  expect(yil.size).toBe(12);
});

test("hikoyalar: har darajada bor, har yo‘l oxiriga olib boradi, ortiqcha sahifa yo‘q", () => {
  for (const l of ["A1", "A2", "B1"]) expect(tales!.filter((t) => t.level === l).length, l).toBeGreaterThanOrEqual(3);
  for (const t of tales!) {
    const kirildi = new Set<number>();
    const yur = (i: number, yol: number[]) => {
      expect(t.nodes[i], `${t.id} ${i}`).toBeDefined();
      expect(yol).not.toContain(i);
      kirildi.add(i);
      const go = t.nodes[i].go ?? [];
      expect(go.length === 0 || go.length === 2, `${t.id} ${i}`).toBe(true);
      go.forEach((g) => yur(g[2], [...yol, i]));
    };
    yur(0, []);
    expect(kirildi.size, t.id).toBe(t.nodes.length);
  }
});

test("joy topish: 12 savol; bilmagan boshidan, bilgan yuqoridan boshlaydi", () => {
  const id = lang.topics[0].id;
  const yur = (ok: boolean) => tugat(R.startRun(emptyLang(), id, "joy", 0, c(3)), id, c(4), () => ok);
  const [past, baland] = [yur(false), yur(true)];
  expect(past.runs[id].total).toBe(12);
  expect(past.start).toBe(id);
  const i = lang.topics.findIndex((t) => t.id === baland.start);
  expect(lang.topics[i].level).toBe("B1");
  expect(R.topicOpen(baland, lang, lang.topics[i].id)).toBe(true);
  expect(R.topicOpen(baland, lang, lang.topics[i + 1].id)).toBe(false);
});

test("poyga ikki kishi bilan tugaydi, mehmonning javobi bolaning so‘zlariga tegmaydi", () => {
  const id = lang.topics[4].id;
  const x = c(9);
  let lp = R.startRun(bilgan(5), id, "poyga", 0, x);
  let mehmon = 0;
  for (let i = 0; i < 200 && lp.runs[id].segs[lp.runs[id].at].t !== "end"; i++) {
    const r = lp.runs[id];
    if (r.phase !== "ask") {
      lp = R.nextTask(lp, id, x).lp;
      continue;
    }
    const oldin = lp.words;
    const o = R.answerWords(lp, id, x.rng() < 0.7 ? [] : [r.queue[0].words[0]], x);
    lp = o.lp;
    if (r.turn === 1) {
      mehmon++;
      expect(lp.words).toEqual(oldin);
      expect(o.coins).toBe(0);
    }
  }
  const end = lp.runs[id];
  expect(end.segs[end.at].t).toBe("end");
  expect(mehmon).toBeGreaterThan(3);
  expect(end.race!.every((n) => n > 0)).toBe(true);
});

test("ko‘plik shakllari to‘g‘ri", () => {
  const k = (w: string) => plural(lang, lang.word(w));
  expect(["snowman", "deer", "jellyfish", "sheep", "mouse", "wolf", "knife", "scarf", "tomato", "puppet"].map(k)).toEqual(["snowmen", "deer", "jellyfish", "sheep", "mice", "wolves", "knives", "scarves", "tomatoes", "puppets"]);
});
