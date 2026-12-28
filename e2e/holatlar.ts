import { levelProblems } from "@/engine/problems";
import { proceed, submit, type Ctx, type Session } from "@/engine/session";
import { topicById } from "@/lib/topics";
import type { Problem } from "@/lib/types";

const seeded = (n: number) => () => ((n = (n * 16807) % 2147483647), (n - 1) / 2147483646);

/** Bitta darajaning hamma holati: savol, to‘g‘ri, har tipik xato va uning qadami, birlik, egizak, yordamlar, yechim */
export function holatlar(topicId: string, level: number): [string, Session][] {
  const rng = seeded(level * 97 + topicId.length);
  const ctx: Ctx = { topic: (id) => topicById(id)!, rng };
  const problems = levelProblems(topicById(topicId)!, level, new Set(), rng);
  // Har xil ko‘rinishdagi misollardan bittadan
  const turlar = [...new Map(problems.map((p) => [`${p.form}${p.interact?.t}${!!p.choices}`, p])).values()];
  const out: [string, Session][] = [];
  // Hech bir tipik xatoga o‘xshamaydigan, lekin bola yozishi mumkin bo‘lgan javob
  const bema = (p: Problem) => (/^[<=>]$/.test(p.answer) ? ["<", "=", ">"] : ["987", "986", "985"]).find((x) => p.mistakes.every((m) => m.answer !== x) && x !== p.answer);
  for (const p of turlar) {
    const nom = (s: string) => `${topicId}-${level} ${p.form} ${p.equation.join(" ")}: ${s}`;
    const add = (s: string, x: Session) => (out.push([nom(s), x]), x);
    const go = (s: Session, javob: string) => submit(s, javob, ctx).session;
    const s0: Session = { topicId, level, replay: false, items: problems.map((_, i) => ({ problem: i === 4 ? p : problems[i], result: i < 4 ? (i % 2 ? "fixed" : "first") : null })), index: 4, phase: "ask", fix: null };
    add("savol", s0);
    add("birinchi urinishda to‘g‘ri", go(s0, p.answer));
    for (const m of new Map(p.mistakes.map((m) => [m.type, m])).values()) {
      const x = add(`xato ${m.type} ${m.answer}`, go(s0, m.answer));
      add(`qadam ${m.type}`, proceed(x, ctx));
    }
    // Tipik xatoga o‘xshamaydi: qadamlarga bo‘linadi, keyin yordam kuchayadi
    let begona = "9".repeat(Math.max(3, p.answer.length + (/\D/.test(p.answer) ? 2 : 0)));
    while (p.mistakes.some((m) => m.answer === begona)) begona += "9";
    let s = go(s0, /^[<=>]$/.test(p.answer) ? "?" : begona);
    add("birlik", s);
    add("birlik xato", go(s, "987"));
    while (s.fix?.stage === "probe") s = add(`birlik ${s.fix.step}`, go(s, p.steps[s.fix.step].answer));
    const qayta = s;
    const egizak = add("egizak", go(qayta, p.answer));
    add("tuzatildi", go(egizak, egizak.fix!.twin!.answer));
    const yomon = bema(p);
    if (yomon) add("qayta yechganda ham xato", go(qayta, yomon));
    s = add("qadamlar", go(qayta, "987"));
    for (const n of [1, 2, 3]) s = add(`qadamlar ${n}-yordam`, go(s, "987"));
    while (s.fix?.stage === "steps") s = go(s, p.steps[s.fix.step].answer);
    s = add("yechim", go(s, bema(p) ?? "987"));
    s = add("osonroq", proceed(s, ctx));
  }
  return out;
}
