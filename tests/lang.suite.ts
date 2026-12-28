/** Har til uchun bitta to‘plam: lang-en va lang-ru testlari parallel yuradi. */
import { describe, expect, test } from "vitest";
import { langs } from "@/lang";
import { clash, isThing, lessonWords, phrase, topicWords, type Lang } from "@/lang/pack";
import { ruleTopic, sentenceProblem } from "@/lang/rules";
import * as R from "@/lang/run";
import { kindsFor } from "@/lang/tasks";
import { DAYS, emptyLang, type LangProgress, type Run, type Task } from "@/lang/types";
import { validate } from "@/lang/validate";
import { currentItem, expected } from "@/engine/session";
import { judge } from "@/engine/problems";
import { seeded } from "@/lib/rng";
import { normalize } from "@/lib/text";

const run = (lp: LangProgress, id: string): Run => lp.runs[id];
const lpOf = (r: LangProgress | R.Out) => ("lp" in r ? r.lp : r);

/** Bir qadam: right=false bo‘lsa, ataylab xato javob beradi */
function step(lp: LangProgress, topic: string, c: R.LangCtx, right: () => boolean, watch?: (t: Task, r: Run) => void): LangProgress {
  const r = run(lp, topic);
  const seg = r.segs[r.at];
  if (seg.t !== "game") return lpOf(R.forward(lp, topic, c));
  if (!seg.game) return R.chooseGame(lp, topic, seg.choose![Math.floor(c.rng() * 2)], c);
  const task = r.queue[0];
  if (task.session) {
    const s = task.session;
    const e = expected(s);
    if (e) {
      if (s.phase === "ask") watch?.(task, r);
      const good = "problem" in e ? e.problem.answer : e.step.answer;
      return lpOf(R.answerSentence(lp, topic, right() ? good : "xato", c));
    }
    return s.phase === "fix" ? R.proceedSentence(lp, topic, c) : lpOf(R.nextTask(lp, topic, c));
  }
  if (r.phase === "ask") {
    watch?.(task, r);
    return lpOf(R.answerWords(lp, topic, right() ? [] : [task.words[0]], c));
  }
  return lpOf(R.nextTask(lp, topic, c));
}
function playOut(lp: LangProgress, topic: string, c: R.LangCtx, right: () => boolean, watch?: (t: Task, r: Run) => void): LangProgress {
  for (let i = 0; i < 3000; i++) {
    const r = run(lp, topic);
    if (r.segs[r.at].t === "end") return lp;
    lp = step(lp, topic, c, right, watch);
  }
  throw new Error("dars tugamadi");
}

function checkTask(lang: Lang, t: Task) {
  if (t.game === "detektiv") {
    // Hamma ishoraga faqat bitta odam to‘g‘ri keladi va u aynan javob
    const clue = (s: string) => t.suspects!.filter((p) => p.has.some((id) => phrase(lang, lang.info.detective![p.she ? "she" : "he"], lang.word(id)) === s)).map((p) => p.id);
    expect(t.suspects!.map((p) => p.id).filter((id) => t.say!.every((s) => clue(s).includes(id)))).toEqual([t.words[0]]);
    expect(new Set(t.suspects!.map((p) => p.pic)).size).toBe(t.suspects!.length);
    return;
  }
  if (t.game === "krossvord") {
    const cells = new Map<string, string>();
    for (const w of t.cross!)
      [...w.text].forEach((l, i) => {
        const key = w.down ? `${w.x},${w.y + i}` : `${w.x + i},${w.y}`;
        expect(cells.get(key) ?? l, key).toBe(l);
        cells.set(key, l);
        for (const n of key.split(",").map(Number)) expect(n >= 0 && n < 8, key).toBe(true);
      });
    expect(cells.size).toBeLessThan(t.cross!.reduce((n, w) => n + w.text.length, 0));
    return;
  }
  if (t.game === "bozor") {
    expect(t.options!.every((id) => isThing(lang, lang.word(id)))).toBe(true);
    expect(t.count).toBeGreaterThan(0);
    expect(t.count).toBeLessThan(8);
  }
  if (t.game === "balon") expect(t.options!.length).toBeLessThanOrEqual(4);
  if (t.kind === "josus") {
    expect(t.options!.filter((o) => o === t.sign!.read)).toHaveLength(1);
    expect(new Set(t.options).size).toBe(t.options!.length);
    return;
  }
  if (!t.options) return;
  expect(t.options.length).toBeGreaterThanOrEqual(2);
  expect(new Set(t.options).size).toBe(t.options.length);
  const es = t.options.map((id) => lang.word(id));
  for (let i = 0; i < es.length; i++)
    for (let j = i + 1; j < es.length; j++) expect(clash(es[i], es[j], lang.code), `${es[i].w} va ${es[j].w}`).toBe(false);
  for (const id of t.words) expect(t.options).toContain(id);
  if (t.show === "pic") for (const e of es) expect(e.pic, e.w).toBeTruthy();
}

export const langSuite = (code: string) =>
  describe.each(langs.filter((l) => l.code === code))("til: $code", (lang) => {
  const all = () => true;

  test("so‘zlar to‘plami to‘g‘ri", () => expect(validate(lang)).toEqual([]));

  test("mavzuda 200 dan ortiq mashq, har so‘z kamida 6 xil mashqda", () => {
    for (const t of lang.topics) {
      const kinds = topicWords(t, lang).map((id) => kindsFor(lang.word(id)).length);
      for (const k of kinds) expect(k).toBeGreaterThanOrEqual(6);
      if (t.kind !== "starter") expect(kinds.reduce((a, b) => a + b, 0), t.id).toBeGreaterThanOrEqual(t.kind === "letters" ? 190 : 200);
    }
  });

  test("50 ta dars ketma-ket: bir o‘yin ikki marta ketma-ket chiqmaydi, ikkita to‘g‘ri variant yo‘q", () => {
    let lp = emptyLang();
    const rng = seeded(11);
    let day = 20000;
    let done = 0;
    let last: string | null = null;
    const right = () => rng() < 0.8;
    const games: string[] = [];
    while (done < 50) {
      for (const t of lang.topics) {
        for (let no = 0; no <= t.lessons.length && done < 50; no++) {
          const c = { lang, rng, today: day };
          const kind = no < t.lessons.length ? "dars" : done % 2 ? "sinov" : "takror";
          lp = R.startRun(lp, t.id, kind, no, c);
          expect(run(lp, t.id), `${t.id} ${kind} ${no}`).toBeDefined();
          lp = playOut(lp, t.id, c, right, (task) => checkTask(lang, task));
          games.push(...run(lp, t.id).played);
          lp = R.closeRun(lp, t.id);
          if (!lp.tests[t.id] && no === t.lessons.length) lp = { ...lp, tests: { ...lp.tests, [t.id]: 8 } };
          done++;
          day += done % 3 === 0 ? 1 : 0;
        }
      }
    }
    for (const g of games) {
      expect(g).not.toBe(last);
      last = g;
    }
    expect(done).toBe(50);
  });

  test("darsda isinish, yangi so‘zlar, 3 o‘yin (bittasini bola tanlaydi) va hikoya bor", () => {
    const c = { lang, rng: seeded(2), today: 20000 };
    const t = lang.topics[0];
    let lp = R.startRun(emptyLang(), t.id, "dars", 0, c);
    lp = R.closeRun(playOut(lp, t.id, c, all), t.id);
    lp = R.startRun(lp, t.id, "dars", 1, c);
    const kinds = run(lp, t.id).segs.map((s) => (s.t === "game" ? s.role : s.t));
    expect(kinds).toEqual(["isinish", "learn", "oyin", "oyin", "oyin", "story", "end"]);
    expect(run(lp, t.id).segs.filter((s) => s.t === "game" && s.choose)).toHaveLength(1);
  });

  test("xato so‘z 3 savoldan keyin qaytadi va tuzatilmaguncha dars tugamaydi (yangilansa ham)", () => {
    const rng = seeded(5);
    const c = { lang, rng, today: 20000 };
    const t = lang.topics[0];
    for (let game = 0; game < 25; game++) {
      let lp = R.startRun(emptyLang(), t.id, "dars", 0, c);
      let gap = -1;
      let owedId = "";
      for (let i = 0; i < 3000; i++) {
        const r = run(lp, t.id);
        if (r.segs[r.at].t === "end") break;
        const wasOwed = r.owed.map((o) => o.id);
        lp = JSON.parse(JSON.stringify(step(lp, t.id, c, () => rng() < 0.7, (task) => {
          if (owedId) {
            if (task.words[0] === owedId || (task.game === "juft" && task.words.includes(owedId))) {
              expect(gap, owedId).toBeLessThanOrEqual(4);
              owedId = "";
            } else gap++;
          }
        })));
        const now = run(lp, t.id);
        const fresh = now.owed.find((o) => !wasOwed.includes(o.id));
        if (!owedId && fresh && now.owed.length === 1) [owedId, gap] = [fresh.id, 0];
        if (now.at !== r.at) {
          expect(r.owed.filter((o) => !now.owed.some((n) => n.id === o.id)).length + now.owed.length, "qarz bilan o‘tib ketdi").toBe(r.owed.length);
          expect(now.owed).toEqual([]);
        }
      }
      expect(run(lp, t.id).segs.at(-1)!.t).toBe("end");
      expect(run(lp, t.id).at).toBe(run(lp, t.id).segs.length - 1);
    }
  });

  test("Keyingi javobsiz ishlamaydi", () => {
    const c = { lang, rng: seeded(3), today: 20000 };
    const t = lang.topics[0];
    let lp = R.startRun(emptyLang(), t.id, "dars", 0, c);
    while (run(lp, t.id).segs[run(lp, t.id).at].t !== "game") lp = R.forward(lp, t.id, c).lp;
    expect(R.nextTask(lp, t.id, c).lp).toBe(lp);
    expect(R.forward(lp, t.id, c).lp).toBe(lp);
    expect(R.closeRun(lp, t.id)).toBe(lp);
    expect(R.startRun(lp, t.id, "sinov", 0, c)).toBe(lp);
  });

  test("zerikkanda o‘yin almashadi, qarzdagi so‘z yo‘qolmaydi", () => {
    const c = { lang, rng: seeded(4), today: 20000 };
    const t = lang.topics[0];
    let lp = R.startRun(emptyLang(), t.id, "dars", 0, c);
    while (run(lp, t.id).segs[run(lp, t.id).at].t !== "game") lp = R.forward(lp, t.id, c).lp;
    const wrong = run(lp, t.id).queue[0].words[0];
    lp = R.answerWords(lp, t.id, [wrong], c).lp;
    lp = R.nextTask(lp, t.id, c).lp;
    const before = lp.lastGame;
    lp = R.switchGame(lp, t.id, c);
    expect(lp.lastGame).not.toBe(before);
    expect(run(lp, t.id).owed.map((o) => o.id)).toContain(wrong);
    playOut(lp, t.id, c, all);
  });

  test("5 pog‘onadan keyin o‘rganildi; 1, 3, 7, 16, 35 kundan keyin qaytadi; unutilsa boshidan", () => {
    const t = lang.topics.at(-1)!;
    const id = lessonWords(t.lessons[0], lang, false)[0];
    let day = 20000;
    const c = () => ({ lang, rng: seeded(1), today: day });
    const ask = (lp: LangProgress, kind: Task["kind"], ok: boolean) => {
      const task = { game: "balon", kind, words: [id], help: 0 } as Task;
      const fake: Run = { topicId: t.id, kind: "dars", no: 0, segs: [{ t: "end" }], at: 0, queue: [task], owed: [], phase: "ask", help: [], played: [], right: 0, total: 0, coins: 0, wrongRow: 0 };
      return R.answerWords({ ...lp, runs: { [t.id]: fake } }, t.id, ok ? [] : [id], c()).lp;
    };
    let lp = emptyLang();
    for (const k of ["oqi", "eshit", "ilon"] as const) lp = ask(lp, k, true);
    expect(R.isLearned(lp.words[id])).toBe(false);
    lp = ask(lp, "bosh-joy", true);
    expect(R.isLearned(lp.words[id])).toBe(true);
    for (const d of DAYS) {
      expect(lp.words[id].due - day).toBe(d);
      day += d;
      expect(R.dueWords(lp, day - 1)).toEqual([]);
      expect(R.dueWords(lp, day)).toEqual([id]);
      if (d === 16) break;
      lp = ask(lp, "oqi", true);
    }
    lp = ask(lp, "oqi", false);
    expect(lp.words[id]).toMatchObject({ box: -1, s: [true, false, false, false, false] });
  });

  test("qiyinlik moslashadi", () => {
    const c = { lang, rng: seeded(6), today: 20000 };
    const t = lang.topics[0];
    let lp = playOut(R.startRun(emptyLang(), t.id, "dars", 0, c), t.id, c, all);
    expect(lp.diff).toBeGreaterThan(0);
    lp = R.closeRun({ ...lp, recent: [] }, t.id);
    const top = lp.diff;
    lp = R.startRun(lp, t.id, "dars", 1, c);
    let n = 0;
    lp = playOut(lp, t.id, c, () => n++ > 14);
    expect(Math.min(lp.diff, top - 1)).toBeLessThan(top);
  });

  test("sinov: 10 ta topshiriq, 8 tasi to‘g‘ri bo‘lsa keyingi mavzu ochiladi", () => {
    const c = { lang, rng: seeded(7), today: 20000 };
    const i = lang.topics.findIndex((t) => t.kind === "words");
    const [prev, t] = [lang.topics[i - 1], lang.topics[i]];
    expect(R.topicOpen(emptyLang(), lang, t.id)).toBe(false);
    expect(R.startRun(emptyLang(), t.id, "dars", 0, c).runs).toEqual({});
    let asked = 0;
    let lp = playOut(R.startRun(emptyLang(), prev.id, "sinov", 0, c), prev.id, c, all, () => asked++);
    expect(asked).toBe(10);
    expect(run(lp, prev.id)).toMatchObject({ right: 10, total: 10 });
    expect(R.topicOpen(lp, lang, t.id)).toBe(true);
    // Dastlabki 6 savolning birinchi javobi xato; tuzatish qadamlari to‘g‘ri
    let k = 0;
    let yangi = false;
    const olti = () => {
      const xato = yangi && k <= 6;
      yangi = false;
      return !xato;
    };
    lp = playOut(R.startRun(emptyLang(), prev.id, "sinov", 0, c), prev.id, c, olti, () => ((yangi = true), k++));
    expect(R.topicOpen(lp, lang, t.id)).toBe(false);
  });

  test("har grammatik xato aynan o‘z tushuntirishini beradi; egizak va osonroq misol bor", () => {
    const rng = seeded(8);
    for (const rule of lang.rules) {
      expect(rule.items.length).toBeGreaterThanOrEqual(5);
      const topic = ruleTopic(lang, rule.id);
      for (const item of rule.items) {
        const p = sentenceProblem(lang, item.t, rule, item, rng);
        expect(p.mistakes.length, item.t).toBeGreaterThan(0);
        for (const m of p.mistakes) {
          expect(judge(p, m.answer).ok, m.answer).toBe(false);
          const o: Task = { game: "poyezd", kind: "qoida", words: [], help: 0, session: { topicId: p.topic, level: 1, replay: false, items: [{ problem: p, result: null }], index: 0, phase: "ask", fix: null } };
          const fake = { topicId: "x", kind: "dars", no: 0, segs: [{ t: "end" }], at: 0, queue: [o], owed: [], phase: "ask", help: [], played: [], right: 0, total: 0, coins: 0, wrongRow: 0 } as Run;
          let lp: LangProgress = { ...emptyLang(), runs: { x: fake } };
          const c = { lang, rng, today: 1 };
          const r = R.answerSentence(lp, "x", m.answer, c);
          expect(r.mistakes).toEqual([`${lang.code}:${rule.id}/${rule.id}`]);
          const s = () => run(lp, "x").queue[0].session!;
          lp = r.lp;
          expect(s().fix!.mistake!.why).toBe(item.why ?? rule.why);
          expect(R.nextTask(lp, "x", c).lp).toBe(lp);
          lp = R.proceedSentence(lp, "x", c);
          expect(m.redo.options!.some((x) => normalize(x, lang.code) === normalize(m.redo.answer, lang.code))).toBe(true);
          lp = R.answerSentence(lp, "x", m.redo.answer, c).lp;
          lp = R.answerSentence(lp, "x", currentItem(s()).problem.answer, c).lp;
          expect(s().fix!.twin!.shape).toBe(rule.id);
          expect(s().fix!.twin!.answer).not.toBe(p.answer);
          lp = R.answerSentence(lp, "x", s().fix!.twin!.answer, c).lp;
          expect(s().phase).toBe("fixed");
        }
        expect(topic.easier(p, rng).answer).not.toBe(p.answer);
      }
    }
  });
});
