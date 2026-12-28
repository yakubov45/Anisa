import { expected } from "@/engine/session";
import * as R from "@/lang/run";
import type { LangProgress } from "@/lang/types";

/** Boshlangan darsni oxirigacha o‘ynaydi. togri=false qaytarsa, birinchi javob xato beriladi */
export function tugat(lp: LangProgress, topic: string, ctx: R.LangCtx, togri: () => boolean = () => ctx.rng() < 0.8): LangProgress {
  for (let i = 0; i < 2000; i++) {
    const r = lp.runs[topic];
    const seg = r.segs[r.at];
    if (seg.t === "end") return lp;
    const task = r.queue[0];
    const e = task?.session && expected(task.session);
    if (seg.t !== "game") lp = R.forward(lp, topic, ctx).lp;
    else if (!seg.game) lp = R.chooseGame(lp, topic, seg.choose![0], ctx);
    else if (e) lp = R.answerSentence(lp, topic, togri() ? ("problem" in e ? e.problem.answer : e.step.answer) : "xato", ctx).lp;
    else if (task.session?.phase === "fix") lp = R.proceedSentence(lp, topic, ctx);
    else if (!task.session && r.phase === "ask") lp = R.answerWords(lp, topic, togri() ? [] : [task.words[0]], ctx).lp;
    else lp = R.nextTask(lp, topic, ctx).lp;
  }
  throw new Error("dars tugamadi: " + topic);
}
