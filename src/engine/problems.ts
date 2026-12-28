import type { Mistake, Problem, Rng, Shakl, Topic } from "@/lib/types";
import { check, sameText, shakliMos } from "@/lib/number";
import { sameWords } from "@/lib/text";

export const LEVELS = 10;
export const PER_LEVEL = 10;

/** Misolning o‘zi, savol turisiz. Rasmdan o‘qiladigan misolda tenglama yo‘q, shuning uchun kalitdan olinadi */
export const misolId = (p: Problem) => p.key.slice(p.key.indexOf("|") + 1);

/** Darajaga 10 ta misol: oldin ko‘rilmagan va bir-birini takrorlamaydigan. */
export function levelProblems(topic: Topic, level: number, seen: ReadonlySet<string>, rng: Rng): Problem[] {
  const out: Problem[] = [];
  const keys = new Set<string>();
  const equations = new Set<string>();
  const eq = misolId;

  for (let slot = 0; slot < PER_LEVEL; slot++) {
    let best: Problem | null = null;
    let bestScore = -1;
    for (let tries = 0; tries < 400 && bestScore < 2; tries++) {
      // Shu savol turida yangi misol qolmagan bo‘lsa, navbatdagi turga o‘tamiz.
      const p = topic.generate(level, slot + Math.floor(tries / 120), rng);
      if (keys.has(p.key)) continue;
      const score = (seen.has(p.key) ? 0 : 1) + (equations.has(eq(p)) ? 0 : 0.5) + (seen.has(p.key) ? 0 : 0.5);
      if (score > bestScore) {
        best = p;
        bestScore = score;
      }
    }
    if (!best) throw new Error(`${topic.id}: ${level}-darajada misol yetmadi`);
    keys.add(best.key);
    equations.add(eq(best));
    out.push(best);
  }
  return out;
}

/** Son yoki matn: javob o‘z turiga qarab tekshiriladi. */
export function judge(target: { answer: string; lang?: string; also?: string[]; shakl?: Shakl }, input: string): { ok: boolean; reduceTo?: string } {
  if (!target.lang) return target.shakl && !shakliMos(input, target.shakl) ? { ok: false } : check(input, target.answer);
  return { ok: [target.answer, ...(target.also ?? [])].some((a) => sameWords(a, input, target.lang!)) };
}

/** Javob mavzuning tipik xatolaridan biriga aynan mos kelsagina topiladi. */
export function diagnose(problem: Problem, given: string): Mistake | null {
  // Avval aynan yozilgani: ko‘rinishi muhim misolda 7/3 va 1 4/3 ning qiymati teng, xatosi esa har xil
  return problem.mistakes.find((m) => m.answer === given) ?? problem.mistakes.find((m) => (problem.lang ? sameWords(m.answer, given, problem.lang) : sameText(m.answer, given))) ?? null;
}

/** Boshqa sonli, lekin xuddi shu turdagi misol. */
export function twinOf(topic: Topic, problem: Problem, type: string | null, avoid: readonly string[], rng: Rng): Problem {
  const old = new Set([...avoid, misolId(problem)]);
  const fits = (p: Problem, strict: number) =>
    !old.has(misolId(p)) &&
    p.answer !== problem.answer &&
    p.shape === problem.shape &&
    (strict < 1 || !type || type.startsWith("qadam:") || p.mistakes.some((m) => m.type === type)) &&
    (strict < 2 || p.form === problem.form);
  for (let strict = 2; strict >= 0; strict--) {
    for (let i = 0; i < 400; i++) {
      const p = topic.generate(problem.level, i, rng);
      if (fits(p, strict)) return p;
    }
  }
  // Daraja juda tor bo‘lsa, qo‘shni darajalardan olamiz.
  for (let i = 0; i < 4000; i++) {
    const p = topic.generate(1 + (i % LEVELS), i, rng);
    if (!old.has(misolId(p)) && p.shape === problem.shape) return p;
  }
  // Hammasi ishlatib bo‘lingan bo‘lsa, eskisi qaytadi, faqat hozirgisi emas.
  for (let i = 0; i < 4000; i++) {
    const p = topic.generate(1 + (i % LEVELS), i, rng);
    if (p.key !== problem.key && p.shape === problem.shape) return p;
  }
  throw new Error(`${topic.id}: egizak misol topilmadi (${problem.key})`);
}
