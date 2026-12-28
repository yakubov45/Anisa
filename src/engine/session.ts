/**
 * Bitta daraja o‘yini. Faqat sof funksiyalar: holat + harakat -> yangi holat.
 * Ekran bu yerdagi "phase" va "stage" ni ko‘rsatadi, xolos. "Keyingi" faqat
 * phase "right" yoki "fixed" bo‘lganda ishlaydi, boshqa yo‘l yo‘q.
 */
import type { Mistake, Problem, Rng, Step, Topic } from "@/lib/types";
import { diagnose, judge, twinOf } from "./problems";

export type Stage =
  | "explain" // qayerda va nega
  | "redo" // xato qadamni qayta bajarish
  | "probe" // tipik xatoga mos kelmadi: qadamlarga bo‘lib so‘raymiz
  | "steps" // 2-xato: buyumlar bilan qadam-baqadam
  | "solution" // 3-xato: to‘liq yechim
  | "easier" // osonroq misol
  | "lesson" // yana chiqmadi: mini-darsga qaytamiz
  | "retry" // shu misolni boshidan, yordamsiz
  | "twin"; // boshqa sonli egizak misol

export interface Fix {
  stage: Stage;
  /** Hozir ishlanayotgan misol (asl misol yoki xato qilingan egizak) */
  target: Problem;
  given: string;
  mistake: Mistake | null;
  /** Birinchi topilgan xato turi; takrorlash va hisobot uchun */
  type: string | null;
  errors: number;
  step: number;
  /** Shu qadamdagi noto‘g‘ri urinishlar: yordam kuchaytiriladi */
  tries: number;
  easier?: Problem;
  twin?: Problem;
  used: string[];
}

export interface Item {
  problem: Problem;
  /** Oldingi kunlardagi xatodan qaytgan misol: yulduzga hisoblanmaydi */
  review?: string;
  result: null | "first" | "fixed";
}

export interface Session {
  topicId: string;
  level: number;
  /** Oldin o‘tilgan daraja qayta o‘ynalyapti */
  replay: boolean;
  items: Item[];
  index: number;
  phase: "ask" | "right" | "fix" | "fixed" | "done";
  fix: Fix | null;
  /** To‘g‘ri javob qisqarmagan kasr bo‘lsa, qisqa ko‘rinishi */
  reduceTo?: string;
}

export type SessionEvent =
  | { type: "answered"; first: boolean; item: Item }
  | { type: "mistake"; topicId: string; mistake: string; item: Item }
  | { type: "finished"; stars: number };

export interface Ctx {
  topic: (id: string) => Topic;
  rng: Rng;
}
export interface Result {
  session: Session;
  events: SessionEvent[];
  /** Oxirgi yuborilgan javob to‘g‘rimi (ekran ovozi va harakati uchun) */
  ok: boolean;
}

export const currentItem = (s: Session): Item => s.items[Math.min(s.index, s.items.length - 1)];

export function starsOf(s: Session): number {
  const first = s.items.filter((i) => !i.review && i.result === "first").length;
  return first >= 9 ? 3 : first >= 7 ? 2 : 1;
}

/** Shu lahzada bola javob berishi kerak bo‘lgan savol; javob kutilmasa null. */
export function expected(s: Session): { problem: Problem } | { step: Step } | null {
  if (s.phase === "ask") return { problem: currentItem(s).problem };
  if (s.phase !== "fix" || !s.fix) return null;
  const f = s.fix;
  switch (f.stage) {
    case "redo":
      return f.mistake && { step: f.mistake.redo };
    case "probe":
    case "steps":
      return { step: f.target.steps[f.step] };
    case "retry":
      return { problem: f.target };
    case "twin":
      return f.twin ? { problem: f.twin } : null;
    case "easier":
      return f.easier ? { problem: f.easier } : null;
    default:
      return null;
  }
}

const withFix = (s: Session, patch: Partial<Fix>): Session => ({ ...s, fix: { ...s.fix!, ...patch } });

/** Yana xato: yordam bir pog‘ona kuchayadi. */
function escalate(s: Session, patch: Partial<Fix>): Session {
  const errors = s.fix!.errors + 1;
  const stage: Stage = errors === 2 ? "steps" : errors === 3 ? "solution" : "lesson";
  return withFix(s, { ...patch, errors, stage, step: 0, tries: 0 });
}

const stepAsMistake = (step: Step): Mistake => ({
  type: `qadam:${step.tag}`,
  answer: "",
  title: "Mana shu qadamda adashibmiz.",
  why: step.hint,
  where: step.visual,
  visual: step.visual,
  redo: step,
});

export function submit(s: Session, input: string, ctx: Ctx): Result {
  const target = expected(s);
  if (!target) return { session: s, events: [], ok: false };
  const { ok, reduceTo } = judge("problem" in target ? target.problem : target.step, input);

  /* Birinchi urinish */
  if (s.phase === "ask") {
    const item = currentItem(s);
    if (ok) return finishItem({ ...s, reduceTo }, "first");
    const mistake = diagnose(item.problem, input);
    const fix: Fix = {
      stage: mistake ? "explain" : "probe",
      target: item.problem,
      given: input,
      mistake,
      type: mistake?.type ?? null,
      errors: 1,
      step: 0,
      tries: 0,
      used: [],
    };
    const events: SessionEvent[] = mistake
      ? [{ type: "mistake", topicId: item.problem.topic, mistake: mistake.type, item }]
      : [];
    return { session: { ...s, phase: "fix", fix }, events, ok: false };
  }

  /* Xato ustida ishlash */
  const f = s.fix!;
  const done = (session: Session, isOk: boolean, events: SessionEvent[] = []): Result => ({ session, events, ok: isOk });

  switch (f.stage) {
    case "redo":
      return ok ? done(withFix(s, { stage: "retry" }), true) : done(escalate(s, {}), false);

    case "probe": {
      if (ok) {
        const last = f.step + 1 >= f.target.steps.length;
        return done(withFix(s, last ? { stage: "retry", type: "shoshilgan" } : { step: f.step + 1 }), true);
      }
      // Birinchi noto‘g‘ri qadam — xato joyi.
      const mistake = stepAsMistake(f.target.steps[f.step]);
      return done(withFix(s, { stage: "explain", mistake, type: mistake.type }), false, [
        { type: "mistake", topicId: f.target.topic, mistake: mistake.type, item: currentItem(s) },
      ]);
    }

    case "steps": {
      if (!ok) return done(withFix(s, { tries: f.tries + 1 }), false);
      const last = f.step + 1 >= f.target.steps.length;
      return done(withFix(s, last ? { stage: "retry", tries: 0 } : { step: f.step + 1, tries: 0 }), true);
    }

    case "easier":
      return ok ? done(withFix(s, { stage: "retry" }), true) : done(escalate(s, {}), false);

    case "retry": {
      if (!ok) return done(escalate(s, { given: input }), false);
      const used = [...f.used, f.target.equation.join(""), currentItem(s).problem.equation.join("")];
      const twin = twinOf(ctx.topic(f.target.topic), f.target, f.type, used, ctx.rng);
      return done(withFix(s, { stage: "twin", twin, used }), true);
    }

    case "twin":
      if (ok) return finishItem({ ...s, reduceTo }, "fixed");
      return done(escalate(s, { target: f.twin!, given: input, mistake: diagnose(f.twin!, input) }), false);
  }
  return done(s, false);
}

function finishItem(s: Session, result: "first" | "fixed"): Result {
  const items = s.items.map((it, i) => (i === s.index ? { ...it, result } : it));
  const session: Session = { ...s, items, phase: result === "first" ? "right" : "fixed" };
  return { session, events: [{ type: "answered", first: result === "first", item: items[s.index] }], ok: true };
}

/** Javob talab qilinmaydigan ekranlardagi "Davom etamiz" tugmasi. */
export function proceed(s: Session, ctx: Ctx): Session {
  if (s.phase !== "fix" || !s.fix) return s;
  const f = s.fix;
  if (f.stage === "explain") return withFix(s, { stage: "redo" });
  if (f.stage === "solution") {
    return withFix(s, { stage: "easier", easier: ctx.topic(f.target.topic).easier(f.target, ctx.rng) });
  }
  // Mini-dars qayta ko‘rildi: yana qadam-baqadam boshlaymiz.
  if (f.stage === "lesson") return withFix(s, { stage: "steps", errors: 1, step: 0, tries: 0 });
  return s;
}

export function next(s: Session): Result {
  if (s.phase !== "right" && s.phase !== "fixed") return { session: s, events: [], ok: false };
  const clean: Session = { ...s, fix: null, reduceTo: undefined };
  if (s.index + 1 < s.items.length) return { session: { ...clean, index: s.index + 1, phase: "ask" }, events: [], ok: true };
  return { session: { ...clean, phase: "done" }, events: [{ type: "finished", stars: starsOf(s) }], ok: true };
}
