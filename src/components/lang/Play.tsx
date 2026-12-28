"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { currentItem, type Session } from "@/engine/session";
import type { Topic } from "@/lib/types";
import { wagons } from "@/lang/pack";
import { Coin } from "../icons";
import { LessonPlayer } from "../LessonPlayer";
import { StepView, TaskView } from "../TaskView";
import { Bottom, Says } from "../ui";
import { Expr, VisualView } from "../visuals";

const PRAISE = ["Barakalla!", "Zo‘r topding!", "Qoyil!", "Juda to‘g‘ri!", "Ofarin!"];

interface PlayProps {
  s: Session;
  coins: number;
  topicOf: (id: string) => Topic;
  onAnswer: (v: string) => void;
  onProceed: () => void;
  onNext: () => void;
}

/** Misol va xato ustida ishlash ekranlari. Til bo‘limi uchun; matematikada Mashq.tsx ishlaydi. */
export function Play({ s, coins, topicOf, onAnswer, onProceed: proceed, onNext }: PlayProps) {
  const item = currentItem(s);
  const [panel, setPanel] = useState(0);
  const f = s.fix;
  const where = `${s.index}-${s.phase}-${f?.stage}-${f?.errors}`;
  useEffect(() => {
    setPanel(0);
    window.scrollTo(0, 0);
  }, [where]);
  const topic = topicOf(item.problem.topic);

  if (s.phase === "ask")
    return <TaskView key={where} problem={item.problem} note={item.review ? "Eski tanish misol! Esingdami?" : undefined} onAnswer={onAnswer} />;

  if (s.phase === "right" || s.phase === "fixed") {
    const p = s.phase === "fixed" ? f!.twin! : item.problem;
    const text = s.phase === "fixed" ? "Xatoni topding va tuzatding. Qoyil!" : PRAISE[s.index % PRAISE.length];
    return (
      <>
        <Says text={text} mood="happy" small={s.reduceTo ? `Yanada qisqasi: ${s.reduceTo}` : undefined} />
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6">
          {p.lang ? <VisualView v={{ t: "train", tokens: wagons(p.answer), lang: p.lang }} /> : <Expr parts={p.equation} value={p.answer} />}
          <motion.p initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", duration: 0.5, bounce: 0.4, delay: 0.15 }} className="flex items-center gap-2 rounded-3xl bg-ogoh px-6 py-3 text-3xl font-bold">
            <Coin size={36} />+{coins}
          </motion.p>
        </div>
        <Bottom>
          <button type="button" data-keyingi className="tugma tugma--yaproq" autoFocus onClick={onNext}>
            Keyingi
          </button>
        </Bottom>
      </>
    );
  }

  if (!f) return null;
  switch (f.stage) {
    case "explain": {
      const m = f.mistake!;
      const own = m.type.startsWith("qadam:");
      const first = panel === 0 && !own;
      return (
        <>
          <div key={panel}>
            <Says text={first ? `Qani, birga ko‘ramiz! ${m.title}` : own ? `Qani, birga ko‘ramiz! ${m.title} ${m.why}` : m.why} mood="help" />
          </div>
          <div key={`v${panel}`} className="flex flex-1 flex-col items-center justify-center gap-4 py-4" data-xato={m.type}>
            {first && !f.target.lang && <p className="text-lg font-semibold text-siyoh-och">Sening javobing: {f.given}</p>}
            <div className="w-full">
              <VisualView v={first ? m.where : m.visual} />
            </div>
          </div>
          <Bottom>
            <button type="button" data-davom className="tugma" onClick={() => (first ? setPanel(1) : proceed())}>
              {first ? "Nega bunday?" : "Tushundim, o‘zim qilaman"}
            </button>
          </Bottom>
        </>
      );
    }
    case "redo":
      return <StepView key={where} step={f.mistake!.redo} tries={0} equation={f.target.equation} note="Endi shu qadamni o‘zing bajar." extras={topic.keys} onAnswer={onAnswer} />;
    case "probe":
      return <StepView key={`${where}-${f.step}`} step={f.target.steps[f.step]} tries={0} equation={f.target.equation} note={f.step === 0 ? "Qani, birga ko‘ramiz! Qadamma-qadam boramiz." : undefined} extras={topic.keys} onAnswer={onAnswer} />;
    case "steps":
      return <StepView key={`${where}-${f.step}`} step={f.target.steps[f.step]} tries={f.tries} equation={f.target.equation} note={f.step === 0 ? "Birga, qadam-baqadam qilamiz." : undefined} extras={topic.keys} onAnswer={onAnswer} />;
    case "solution": {
      const step = f.target.steps[Math.min(panel, f.target.steps.length - 1)];
      const last = panel >= f.target.steps.length - 1;
      return (
        <>
          <div key={panel}>
            <Says text={step.ask} mood="help" small={panel === 0 ? "Bu safar men yechaman. Sen kuzatib tur." : undefined} />
          </div>
          <div key={`v${panel}`} className="flex flex-1 flex-col items-center justify-center gap-4 py-4">
            {!f.target.lang && <p className="text-2xl font-bold text-siyoh-och">{f.target.equation.join(" ").replace("□", "?")}</p>}
            <div className="w-full">
              <VisualView v={step.visual} />
            </div>
            <motion.p initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.2, duration: 0.25 }} className="rounded-2xl bg-yaproq px-6 py-2 text-4xl font-bold text-white">
              {step.answer}
            </motion.p>
          </div>
          <Bottom>
            <button type="button" data-davom className="tugma" onClick={() => (last ? proceed() : setPanel(panel + 1))}>
              {last ? "Osonroq misolni yechaman" : "Keyingi qadam"}
            </button>
          </Bottom>
        </>
      );
    }
    case "easier":
      return <TaskView key={where} plain problem={f.easier!} note="Avval osonroq misol." onAnswer={onAnswer} />;
    case "lesson":
      return <LessonPlayer key={where} topic={topicOf(f.target.topic)} onDone={proceed} doneLabel="Misolga qaytamiz" />;
    case "retry":
      return <TaskView key={where} plain problem={f.target} note="Endi shu misolni boshidan o‘zing yech." onAnswer={onAnswer} />;
    case "twin":
      return <TaskView key={`${where}-${f.twin!.key}`} plain problem={f.twin!} note="Bu egizak misol. Faqat sonlari boshqa." onAnswer={onAnswer} />;
  }
}
