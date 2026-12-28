import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { HouseGame, SuffixGame } from "@/components/lang/RusOyin";
import { langs, langByCode } from "@/lang";
import { casesOf, gameQueue, gamesFor, hasHouse } from "@/lang/tasks";
import { topicWords } from "@/lang/pack";
import { emptyLang, type Task } from "@/lang/types";
import { seeded } from "@/lib/rng";

const ru = langByCode("ru")!;
const chiz = (O: typeof HouseGame, task: Task, locked: boolean, tuzat = false) =>
  renderToStaticMarkup(createElement(O, { lang: ru, topic: ru.topics[2], task, locked, tuzat, onDone: () => {}, onNext: () => {} }));

test("Rangli uylar: har bir ot uchun uchta uy, bittasi to‘g‘ri", () => {
  for (const e of [...ru.words.values()].filter(hasHouse))
    for (const h of [chiz(HouseGame, { game: "uylar", kind: "uylar", words: [e.id], help: 0 }, false), chiz(HouseGame, { game: "uylar", kind: "uylar", words: [e.id], help: 0 }, true)]) {
      expect(h.match(/data-uy=/g), e.w).toHaveLength(3);
      expect(h.split(`data-variant="${e.id}"`), e.w).toHaveLength(2);
    }
});
test("Qo‘shimcha poyezdi: uch shakl uch xil, so‘zi bor, navbat -da, -ga, -dan", () => {
  for (const c of ru.info.cases!) {
    expect(ru.words.has(c.w), c.w).toBe(true);
    expect(new Set(c.ru).size, c.w).toBe(3);
    for (let hol = 0; hol < 3; hol++)
      for (const [l, t] of [[false, false], [true, false], [false, true]]) expect(chiz(SuffixGame, { game: "qoshimcha", kind: "qoshimcha", words: [c.w], hol, help: 0 }, l, t)).toContain(`data-variant="${c.w}"`);
  }
  const q = gameQueue(ru, "qoshimcha", ["город", "аптека"], 6, emptyLang(), 1, seeded(1));
  expect(q.map((t) => t.hol)).toEqual([0, 1, 2, 0, 1, 2]);
});
test("o‘yinlar faqat rus tilida chiqadi", () => {
  for (const l of langs) for (const t of l.topics) {
    const g = gamesFor(t, l, emptyLang());
    if (l.code !== "ru") expect(g.includes("uylar") || g.includes("qoshimcha")).toBe(false);
    else if (g.includes("qoshimcha")) expect(topicWords(t, l).filter((id) => casesOf(l, id)).length).toBeGreaterThanOrEqual(2);
  }
  console.log(ru.topics.filter((t) => gamesFor(t, ru, emptyLang()).includes("qoshimcha")).map((t) => t.id).join(), ru.topics.filter((t) => gamesFor(t, ru, emptyLang()).includes("uylar")).length);
});
