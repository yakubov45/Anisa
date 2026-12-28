import { describe, expect, test } from "vitest";
import * as P from "@/engine/profile";
import { currentItem, expected, next, submit } from "@/engine/session";
import { ctxOf, DAY, ready, rightAnswer, sess } from "./session.suite";

describe("tanga, yulduz, daraja", () => {
  const id = "add10";
  /** first: nechta misol birinchi urinishda to‘g‘ri */
  function play(p: P.Profile, level: number, first: number, day = DAY, seed = 1): P.Profile {
    const ctx = ctxOf(seed);
    p = P.startLevel(p, id, level, ctx, day);
    let n = 0;
    for (;;) {
      const s = sess(p, id, level);
      if (s.phase === "done") return p;
      if (s.phase === "ask") {
        const wrong = !currentItem(s).review && n++ >= first;
        p = P.answer(p, id, level, wrong ? currentItem(s).problem.mistakes[0].answer : rightAnswer(s), ctx, day).profile;
      } else if (expected(s)) p = P.answer(p, id, level, rightAnswer(s), ctx, day).profile;
      else if (s.phase === "fix") p = P.proceedLevel(p, id, level, ctx);
      else p = P.nextProblem(p, id, level, day);
    }
  }

  test.each([
    [10, 3, 50, true],
    [9, 3, 49, true],
    [8, 2, 38, true],
    [7, 2, 37, true],
    [6, 1, 26, false],
    [0, 1, 20, false],
  ])("%i ta to‘g‘ri: %i yulduz, %i tanga", (first, stars, coins, opens) => {
    const p = play(ready(id), 1, first);
    expect(p.topics[id].levels[1].stars).toBe(stars);
    expect(p.coins).toBe(coins);
    expect(P.levelOpen(p, id, 2, 3)).toBe(opens);
  });

  test("qayta o‘ynalganda har misolga 1 tanga, bonus yo‘q, yulduz kamaymaydi", () => {
    let p = P.closeLevel(play(ready(id), 1, 8), id, 1);
    const before = p.coins;
    p = P.closeLevel(play(p, 1, 10, DAY, 2), id, 1);
    expect(p.coins - before).toBe(10);
    expect(p.topics[id].levels[1].stars).toBe(3);
    p = play(p, 1, 0, DAY, 3);
    expect(p.topics[id].levels[1]).toEqual({ stars: 3, passed: true });
  });

  test("1 yulduzdan keyin shu darajadan yangi 10 ta misol", () => {
    let p = play(ready(id), 1, 3);
    const old = new Set(sess(p, id).items.map((i) => i.problem.key));
    p = P.startLevel(P.closeLevel(p, id, 1), id, 1, ctxOf(5), DAY);
    expect(sess(p, id).items.filter((i) => old.has(i.problem.key))).toEqual([]);
  });

  test("yopiq darajaga kirib bo‘lmaydi", () => {
    const fresh = P.newProfile("a", "Ali", "a1", 1);
    expect(P.startLevel(fresh, id, 1, ctxOf(1), DAY)).toBe(fresh);
    const p = ready(id);
    for (const l of [2, 10, 0, 11, 1.5, NaN]) expect(P.startLevel(p, id, l, ctxOf(1), DAY)).toBe(p);
  });

  test("xato turi ertaga, keyin yana bir marta qaytadi; yulduzga ta’sir qilmaydi", () => {
    let p = P.closeLevel(play(ready(id), 1, 9), id, 1);
    expect(p.reviews).toHaveLength(1);
    const { type } = p.reviews[0];

    const sameDay = P.startLevel(p, id, 2, ctxOf(1), DAY);
    expect(sess(sameDay, id, 2).items).toHaveLength(10);

    const day2 = P.startLevel(p, id, 2, ctxOf(1), DAY + 1);
    const items = sess(day2, id, 2).items;
    expect(items).toHaveLength(11);
    expect(items[0].problem.mistakes.some((m) => m.type === type)).toBe(true);

    p = play(p, 2, 10, DAY + 1);
    expect(p.topics[id].levels[2].stars).toBe(3);
    expect(p.reviews[0]).toMatchObject({ stage: 2, due: DAY + 4 });
    p = play(P.closeLevel(p, id, 2), 3, 10, DAY + 4);
    expect(p.reviews).toEqual([]);
  });

  test("xarid: tanga yetsa olinadi va darrov kiyiladi, ikki marta olinmaydi", () => {
    const item = { id: "sharf", price: 30, slot: "boyin" as const };
    let p: P.Profile = { ...ready(id), coins: 45 };
    p = P.buy(p, item);
    expect(p).toMatchObject({ coins: 15, owned: ["sharf"], worn: { boyin: "sharf" } });
    expect(P.buy(p, item)).toBe(p);
    expect(P.buy({ ...ready(id), coins: 29 }, item).owned).toEqual([]);
    expect(P.toggleWear(p, item).worn).toEqual({});
  });

  test("next faqat ochiq holatda ishlaydi, tugagan o‘yinga javob ta’sir qilmaydi", () => {
    const p = play(ready(id), 1, 10);
    const s = sess(p, id);
    expect(next(s).session).toBe(s);
    expect(submit(s, "5", ctxOf(1)).session).toBe(s);
  });
});
