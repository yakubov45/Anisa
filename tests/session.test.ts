import { describe, expect, test } from "vitest";
import * as P from "@/engine/profile";
import { currentItem, expected, next, submit, type Ctx, type Session } from "@/engine/session";
import { seeded } from "@/lib/rng";
import { topicById, topics } from "@/lib/topics";

const ctxOf = (seed: number): Ctx => ({ topic: (id) => topicById(id)!, rng: seeded(seed) });
const DAY = 20000;

function ready(topicId: string, passed = 0): P.Profile {
  let p = P.newProfile("a", "Ali", "a1", 1);
  p = P.finishGuided(P.finishLesson(p, topicId), topicId, 3);
  const levels = Object.fromEntries(Array.from({ length: passed }, (_, i) => [i + 1, { stars: 2, passed: true }]));
  return { ...p, topics: { ...p.topics, [topicId]: { ...p.topics[topicId], levels } } };
}
const sess = (p: P.Profile, id: string, level = 1): Session => p.topics[id].sessions[level];
const rightAnswer = (s: Session) => {
  const e = expected(s)!;
  return "problem" in e ? e.problem.answer : e.step.answer;
};
/** Hech qachon to‘g‘ri kelmaydigan va tipik xatolarga ham o‘xshamaydigan javob */
const NONSENSE = "987";

describe.each(topics)("xato ustida ishlash: $title", ({ id }) => {
  const start = (seed = 1, level = 1) => {
    const ctx = ctxOf(seed);
    const p = P.startLevel(ready(id, level - 1), id, level, ctx, DAY);
    return { ctx, p };
  };
  const say = (p: P.Profile, input: string, ctx: Ctx, level = 1) => P.answer(p, id, level, input, ctx, DAY).profile;

  test("to‘liq tartib: tushuntirish → qadam → shu misol → egizak → Keyingi", () => {
    let { p, ctx } = start();
    const problem = currentItem(sess(p, id)).problem;
    p = say(p, problem.mistakes[0].answer, ctx);
    expect(sess(p, id).fix).toMatchObject({ stage: "explain", errors: 1 });
    expect(sess(p, id).fix!.mistake!.type).toBe(problem.mistakes[0].type);

    p = P.proceedLevel(p, id, 1, ctx);
    expect(sess(p, id).fix!.stage).toBe("redo");
    p = say(p, rightAnswer(sess(p, id)), ctx);
    expect(sess(p, id).fix!.stage).toBe("retry");
    expect(expected(sess(p, id))).toEqual({ problem });
    p = say(p, problem.answer, ctx);
    expect(sess(p, id).fix!.stage).toBe("twin");
    expect(sess(p, id).fix!.twin!.equation).not.toEqual(problem.equation);
    p = say(p, sess(p, id).fix!.twin!.answer, ctx);
    expect(sess(p, id).phase).toBe("fixed");
    expect(p.coins).toBe(2);
    p = P.nextProblem(p, id, 1, DAY);
    expect(sess(p, id).index).toBe(1);
  });

  test("noma’lum xato: qadamlarga bo‘linadi, birinchi noto‘g‘ri qadam tushuntiriladi", () => {
    let { p, ctx } = start(2);
    p = say(p, NONSENSE, ctx);
    expect(sess(p, id).fix).toMatchObject({ stage: "probe", mistake: null });
    p = say(p, rightAnswer(sess(p, id)), ctx);
    const second = sess(p, id).fix!.target.steps[1];
    p = say(p, NONSENSE, ctx);
    const f = sess(p, id).fix!;
    expect(f.stage).toBe("explain");
    expect(f.mistake!.redo).toEqual(second);
    expect(f.type).toBe(`qadam:${second.tag}`);
  });

  test("yordam kuchayadi: 2-xato qadamlar, 3-xato to‘liq yechim va osonroq misol, keyin mini-dars", () => {
    let { p, ctx } = start(3);
    const f = () => sess(p, id).fix!;
    p = say(p, currentItem(sess(p, id)).problem.mistakes[0].answer, ctx);
    p = P.proceedLevel(p, id, 1, ctx);
    p = say(p, NONSENSE, ctx);
    expect(f()).toMatchObject({ stage: "steps", errors: 2, step: 0 });
    p = say(p, NONSENSE, ctx);
    expect(f()).toMatchObject({ stage: "steps", tries: 1 });
    while (f().stage === "steps") p = say(p, rightAnswer(sess(p, id)), ctx);
    expect(f().stage).toBe("retry");
    p = say(p, NONSENSE, ctx);
    expect(f().stage).toBe("solution");
    p = P.proceedLevel(p, id, 1, ctx);
    expect(f().stage).toBe("easier");
    p = say(p, NONSENSE, ctx);
    expect(f().stage).toBe("lesson");
    p = P.proceedLevel(p, id, 1, ctx);
    expect(f()).toMatchObject({ stage: "steps", errors: 1 });
  });

  test("egizak xato bo‘lsa, egizakning o‘zi tuzatiladi va yangi egizak beriladi", () => {
    let { p, ctx } = start(4);
    p = say(p, currentItem(sess(p, id)).problem.mistakes[0].answer, ctx);
    p = P.proceedLevel(p, id, 1, ctx);
    p = say(p, rightAnswer(sess(p, id)), ctx);
    p = say(p, rightAnswer(sess(p, id)), ctx);
    const twin = sess(p, id).fix!.twin!;
    p = say(p, NONSENSE, ctx);
    expect(sess(p, id).fix).toMatchObject({ stage: "steps", target: twin });
    while (sess(p, id).fix!.stage !== "twin") p = say(p, rightAnswer(sess(p, id)), ctx);
    expect(sess(p, id).fix!.twin!.equation).not.toEqual(twin.equation);
  });

  test("tuzatilmaguncha keyingi misolga yo‘l yo‘q: 20 000 ta tasodifiy harakat", () => {
    const rng = seeded(77);
    const ctx = ctxOf(5);
    for (let game = 0; game < 40; game++) {
      const level = 1 + (game % 10);
      let p = P.startLevel(ready(id, 9), id, level, ctx, DAY);
      for (let i = 0; i < 500; i++) {
        const before = sess(p, id, level);
        if (before.phase === "done") break;
        const roll = rng();
        if (roll < 0.35) p = say(p, String(Math.floor(rng() * 110)), ctx, level);
        else if (roll < 0.6 && expected(before)) p = say(p, rightAnswer(before), ctx, level);
        else if (roll < 0.75) p = P.proceedLevel(p, id, level, ctx);
        else if (roll < 0.9) p = P.nextProblem(p, id, level, DAY);
        else if (roll < 0.95) p = P.startLevel(p, id, level, ctx, DAY); // orqaga chiqib, qayta kirish
        else p = P.closeLevel(JSON.parse(JSON.stringify(p)), id, level); // sahifani yangilash
        const after = sess(p, id, level);
        expect(after, "o‘yin yo‘qolib qolmasin").toBeDefined();
        if (after.index !== before.index || after.phase === "done") {
          expect(["right", "fixed"]).toContain(before.phase);
          expect(before.items[before.index].result).not.toBeNull();
        }
        // Xatodan keyin faqat egizakka to‘g‘ri javob "fixed" beradi
        if (after.phase === "fixed" && before.phase !== "fixed") expect(before.fix!.stage).toBe("twin");
      }
    }
  });

  test("har qanday holatda bola oldinga yura oladi (tiqilib qolmaydi)", () => {
    const rng = seeded(8);
    const ctx = ctxOf(6);
    for (let level = 1; level <= 10; level++) {
      let p = P.startLevel(ready(id, 9), id, level, ctx, DAY);
      for (let i = 0; i < 60; i++) {
        if (expected(sess(p, id, level))) p = say(p, String(Math.floor(rng() * 99)), ctx, level);
        else p = P.proceedLevel(p, id, level, ctx);
      }
      for (let i = 0; i < 400 && sess(p, id, level).phase !== "done"; i++) {
        const s = sess(p, id, level);
        if (expected(s)) p = say(p, rightAnswer(s), ctx, level);
        else if (s.phase === "fix") p = P.proceedLevel(p, id, level, ctx);
        else p = P.nextProblem(p, id, level, DAY);
      }
      expect(sess(p, id, level).phase).toBe("done");
    }
  });
});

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
