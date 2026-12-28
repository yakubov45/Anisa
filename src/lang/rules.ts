/**
 * Gap va grammatika mashqlarini matematikadagi Problem/Topic ko‘rinishiga
 * o‘giradi. Shu tufayli "qanday, qayerda, nega, o‘zi tuzatadi, egizak"
 * tartibi uchun alohida kod yozilmaydi: engine/session.ts ishlaydi.
 */
import { shuffle, pick } from "@/lib/rng";
import { normalize } from "@/lib/text";
import type { Mistake, Problem, Rng, Step, Topic } from "@/lib/types";
import type { Session } from "@/engine/session";
import { sentence, wagons, type Entry, type Lang } from "./pack";
import type { Rule, RuleItem } from "./types";

export const ORDER = "tartib";
export const ruleTopicId = (code: string, rule: string) => `${code}:${rule}`;

function sentenceSteps(tokens: string[], extra: string[], code: string, uz: string): Step[] {
  return tokens.map((token, i): Step => {
    const rest = [...tokens.slice(i), ...extra];
    const options = [...new Map(rest.map((t) => [normalize(t, code), t])).values()].sort((a, b) => normalize(a, code).localeCompare(normalize(b, code)));
    return {
      tag: "vagonlar tartibi",
      ask: i === 0 ? "Gap qaysi vagondan boshlanadi?" : i === tokens.length - 1 ? "Oxirgi vagon qaysi?" : `${i + 1}-vagon qaysi?`,
      answer: token,
      hint: i === 0 ? "Birinchi vagon bosh harf bilan yozilgan." : i === tokens.length - 1 ? "Oxirgi vagonda tinish belgisi bor." : `Tarjimasiga qara: ${uz}`,
      visual: { t: "train", tokens: [...tokens.slice(0, i), "□"], uz, lang: code, glow: [i] },
      options,
      lang: code,
    };
  });
}

export function sentenceProblem(lang: Lang, key: string, rule: Rule, item: RuleItem, rng: Rng, level = 1): Problem {
  const code = lang.code;
  const tokens = wagons(item.t);
  const bad = Object.entries(item.bad ?? {}).flatMap(([i, list]) => list.map((t) => ({ i: Number(i), t })));
  const extra = bad.map((b) => b.t);
  const steps = sentenceSteps(tokens, extra, code, item.uz);
  const why = item.why ?? rule.why;
  const make = (answer: string[], glow: number[], redo: Step): Mistake => ({
    type: rule.id,
    answer: answer.join(" "),
    title: rule.title,
    why,
    where: { t: "train", tokens: answer, glow, lang: code },
    visual: rule.visual ?? rule.lesson[0].visual,
    redo,
  });
  const redoAt = (i: number): Step => ({
    tag: rule.name,
    ask: item.ask,
    answer: tokens[i],
    hint: why,
    visual: { t: "train", tokens: tokens.map((t, j) => (j === i ? "□" : t)), uz: item.uz, glow: [i], lang: code },
    options: shuffle(rng, [...new Set([tokens[i], ...bad.filter((b) => b.i === i).map((b) => b.t), ...tokens.filter((_, j) => j !== i).slice(0, bad.some((b) => b.i === i) ? 0 : 2)])]),
    lang: code,
  });

  const mistakes: Mistake[] = [];
  for (const b of bad) mistakes.push(make(tokens.map((t, j) => (j === b.i ? b.t : t)), [b.i], redoAt(b.i)));
  for (const d of item.drop ?? []) {
    const left = tokens.filter((_, j) => j !== d);
    mistakes.push(make(left, [Math.max(0, d - 1), Math.min(d, left.length - 1)], redoAt(d)));
    // Vagon tushib qolgan va yonidagisi ham noto‘g‘ri tanlangan
    for (const b of bad) if (b.i !== d) mistakes.push(make(tokens.map((t, j) => (j === b.i ? b.t : t)).filter((_, j) => j !== d), [b.i > d ? b.i - 1 : b.i], redoAt(d)));
  }
  for (const w of item.wrong ?? []) {
    const parts = wagons(w);
    const at = parts.findIndex((p, i) => normalize(p, code) !== normalize(tokens[i] ?? "", code));
    const i = Math.min(Math.max(at, 0), tokens.length - 1);
    mistakes.push(make(parts, [Math.max(at, 0)], { ...steps[i], ask: item.ask }));
  }
  const used = new Set([normalize(item.t, code)]);
  const unique = mistakes.filter((m) => !used.has(normalize(m.answer, code)) && used.add(normalize(m.answer, code)));

  if (item.pick) {
    const options = shuffle(rng, item.pick);
    const redo: Step = {
      tag: rule.name,
      ask: item.ask,
      answer: item.t,
      hint: why,
      visual: rule.visual ?? rule.lesson[0].visual,
      options,
      lang: code,
    };
    return {
      ...base(),
      prompt: item.uz,
      interact: { t: "pick", options, lang: code },
      steps: [redo],
      mistakes: item.pick.filter((o) => normalize(o, code) !== normalize(item.t, code)).map((o) => ({ ...make([o], [0], redo) })),
    };
  }
  return { ...base(), interact: { t: "train", wagons: mix(rng, [...tokens, ...extra]), lang: code } };

  function base(): Problem {
    return {
      key,
      topic: ruleTopicId(code, rule.id),
      level,
      form: item.pick ? "tanla" : "poyezd",
      shape: rule.id,
      prompt: `Gapni yig‘: “${item.uz}”`,
      expr: [item.t],
      equation: [item.t],
      answer: item.t,
      lang: code,
      steps,
      mistakes: unique,
    };
  }
}

/** Vagonlar tasodifan to‘g‘ri tartibda chiqib qolmasin */
function mix(rng: Rng, list: string[]): string[] {
  for (let i = 0; i < 20; i++) {
    const out = shuffle(rng, list);
    if (out.join(" ") !== list.join(" ")) return out;
  }
  return [...list].reverse();
}

/** Qoida — matematika mavzusi bilan bir xil kelishuvda: dars, egizak, osonroq misol. */
export function ruleTopic(lang: Lang, id: string): Topic {
  const rule = lang.rule(id);
  if (!rule) throw new Error(`Qoida topilmadi: ${lang.code}:${id}`);
  const make = (item: RuleItem, rng: Rng) => sentenceProblem(lang, `${id}|${item.t}`, rule, item, rng);
  const short = [...rule.items].sort((a, b) => a.t.length - b.t.length);
  return {
    id: ruleTopicId(lang.code, id),
    grade: 1,
    order: 0,
    title: rule.title,
    sign: "",
    mistakeNames: { [id]: rule.name },
    lesson: rule.lesson,
    guided: [],
    generate: (_level, _slot, rng) => make(pick(rng, rule.items), rng),
    easier: (problem, rng) => make(short.find((i) => i.t !== problem.answer)!, rng),
  };
}

export const oneItem = (problem: Problem): Session => ({
  topicId: problem.topic,
  level: 1,
  replay: false,
  items: [{ problem, result: null }],
  index: 0,
  phase: "ask",
  fix: null,
});

/** So‘zning misol gapi — "Gap poyezdi" topshirig‘i */
export function exampleSession(lang: Lang, word: Entry, rng: Rng, extra: string[]): Session {
  const { plain } = sentence(word.ex);
  const p = sentenceProblem(lang, `gap|${plain}`, lang.rule(ORDER)!, { t: plain, uz: word.exUz, ask: "" }, rng);
  if (extra.length && p.interact?.t === "train") p.interact.wagons = shuffle(rng, [...p.interact.wagons, ...extra]);
  return oneItem(p);
}

/** "Qahramon adashdi": qahramon xato gapiradi, bola shu gapni to‘g‘ri yig‘adi. Bola ham adashsa, odatdagi xato tartibi ishlaydi. */
export function mistakenSession(lang: Lang, rule: Rule, item: RuleItem, said: string, rng: Rng): Session {
  const p = sentenceProblem(lang, `adashdi|${item.t}`, rule, item, rng);
  return oneItem({ ...p, prompt: `Men “${said}” dedim. Xatomni topib, to‘g‘ri gapni yig‘: “${item.uz}”` });
}
