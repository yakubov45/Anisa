/** Har mavzuda xato ustida ishlash oqimi. mavzu-1 … mavzu-6 testlaridan chaqiriladi. */
import { describe, expect, test } from "vitest";
import * as P from "@/engine/profile";
import { misolId } from "@/engine/problems";
import { currentItem, expected, type Ctx, type Session } from "@/engine/session";
import { seeded } from "@/lib/rng";
import { topicById } from "@/lib/topics";
import type { Topic } from "@/lib/types";

export const ctxOf = (seed: number): Ctx => ({ topic: (id) => topicById(id)!, rng: seeded(seed) });
export const DAY = 20000;

export function ready(topicId: string, passed = 0): P.Profile {
  let p = P.newProfile("a", "Ali", "a1", 1);
  p = P.finishGuided(P.finishLesson(p, topicId), topicId, 3);
  const levels = Object.fromEntries(Array.from({ length: passed }, (_, i) => [i + 1, { stars: 2, passed: true }]));
  return { ...p, topics: { ...p.topics, [topicId]: { ...p.topics[topicId], levels } } };
}
export const sess = (p: P.Profile, id: string, level = 1): Session => p.topics[id].sessions[level];
export const rightAnswer = (s: Session) => {
  const e = expected(s)!;
  return "problem" in e ? e.problem.answer : e.step.answer;
};
/** Hech qachon to‘g‘ri kelmaydigan va tipik xatolarga ham o‘xshamaydigan javob */
const NONSENSE = "99999999";

export const xatoSharti = (topics: Topic[]) =>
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
      expect(misolId(sess(p, id).fix!.twin!)).not.toBe(misolId(problem));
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
      expect(misolId(sess(p, id).fix!.twin!)).not.toBe(misolId(twin));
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
