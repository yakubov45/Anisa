/**
 * Bolalarning eski yozuvi yangi mazmun bilan ishlaydi.
 * eski-en.json ni saytning 2026-yil 28-dekabrdagi kodi yozgan: 4 bola, tugamagan dars, takror va sinovlar bilan.
 */
import { readFileSync } from "node:fs";
import { expect, test, vi } from "vitest";
import { langs } from "@/lang";
import { lessonWords } from "@/lang/pack";
import * as R from "@/lang/run";
import type { LangProgress } from "@/lang/types";
import { seeded } from "@/lib/rng";
import type { AppState } from "@/lib/storage";
import { tugat } from "./lang-en.yordam";

const eski = JSON.parse(readFileSync("tests/eski-en.json", "utf8")) as { holat: AppState; mavzular: Record<string, string[][]> };
const TARTIB = Object.keys(eski.mavzular);
const lang = langs.find((l) => l.code === "en")!;
const lpOf = (id: string): LangProgress => eski.holat.profiles.find((p) => p.id === id)!.langs!.en;
const c = (seed: number) => ({ lang, rng: seeded(seed), today: 20816 });

test("eski yozuv storage.ts orqali o‘zgarmay o‘qiladi", async () => {
  const matn = JSON.stringify(eski.holat);
  const quti = new Map([["momiq-matematika", matn]]);
  vi.stubGlobal("localStorage", { getItem: (k: string) => quti.get(k) ?? null, setItem: (k: string, v: string) => quti.set(k, v) });
  const { load } = await import("@/lib/storage");
  expect(load()).toEqual(eski.holat);
  expect([...quti.keys()]).toEqual(["momiq-matematika"]);
  vi.unstubAllGlobals();
});

test("eski mavzu, dars va so‘zlarning nomi, soni va tartibi o‘zgarmagan", () => {
  for (const [id, darslar] of Object.entries(eski.mavzular)) expect(lang.topic(id)!.lessons.map((l) => lessonWords(l, lang, false)), id).toEqual(darslar);
  expect(lang.topics.map((t) => t.id).filter((id) => TARTIB.includes(id))).toEqual(TARTIB);
});

test("eski tartibda ochiq bo‘lgan birorta mavzu yopilmaydi", () => {
  for (const p of eski.holat.profiles) {
    const lp = p.langs!.en;
    TARTIB.forEach((id, i) => {
      const ochiqEdi = i === 0 || !!lp.tests[TARTIB[i - 1]] || !!lp.tests[id];
      if (ochiqEdi) expect(R.topicOpen(lp, lang, id), `${p.name}: ${id}`).toBe(true);
      for (let no = 0; no < (lp.lessons[id] ?? 0); no++) expect(R.lessonOpen(lp, lang, id, no), `${id} ${no}`).toBe(true);
    });
  }
  // Har bir eski nuqtada to‘xtagan bola davom eta oladi
  for (let n = 1; n < TARTIB.length; n++) {
    const lp = { ...lpOf("d"), runs: {}, tests: Object.fromEntries(TARTIB.slice(0, n).map((id) => [id, 8])) };
    expect(R.topicOpen(lp, lang, TARTIB[n]), TARTIB[n]).toBe(true);
    expect(R.startRun(lp, TARTIB[n], "dars", 0, c(n)).runs[TARTIB[n]]).toBeDefined();
  }
});

test("tugamagan dars, takror va sinov o‘z joyidan davom etib, oxiriga yetadi", () => {
  let soni = 0;
  for (const p of eski.holat.profiles) {
    let lp = p.langs!.en;
    for (const id of Object.keys(lp.runs)) {
      const oldin = lp.runs[id];
      expect(R.startRun(lp, id, "dars", 0, c(1)).runs[id]).toBe(oldin);
      lp = tugat(lp, id, c(soni));
      expect(lp.runs[id].coins).toBeGreaterThanOrEqual(oldin.coins);
      if (oldin.kind === "dars") expect(lp.lessons[id]).toBeGreaterThan(oldin.no);
      lp = R.closeRun(lp, id);
      expect(lp.runs[id]).toBeUndefined();
      soni++;
    }
    for (const id of Object.keys(p.langs!.en.words)) expect(lp.words[id], id).toBeDefined();
    for (const [id, ball] of Object.entries(p.langs!.en.tests)) expect(lp.tests[id]).toBeGreaterThanOrEqual(ball);
  }
  expect(soni).toBeGreaterThanOrEqual(8);
});
