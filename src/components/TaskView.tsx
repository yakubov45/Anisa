"use client";
import { useState } from "react";
import { topicById } from "@/lib/topics";
import { sfx } from "@/lib/sfx";
import type { KeypadExtra, Problem, Step } from "@/lib/types";
import { Keypad } from "./Keypad";
import type { Mood } from "./Momiq";
import { Bottom, Says } from "./ui";
import { Expr, VisualView } from "./visuals";
import { Widget } from "./widgets";

const NONE: KeypadExtra[] = [];

/** Bitta misol. plain: xato ustida ishlashda variant yo‘q, javobni bola o‘zi yozadi. */
export function TaskView({ problem: p, plain, note, mood, onAnswer }: { problem: Problem; plain?: boolean; note?: string; mood?: Mood; onAnswer: (v: string) => void }) {
  const [value, setValue] = useState("");
  // Til bo‘limida vagonlar doim turadi: telefonda butun gapni yozib bo‘lmaydi
  const widget = plain && !p.lang ? undefined : p.interact;
  const choices = plain ? undefined : p.choices;
  const send = () => value && onAnswer(value);
  const showExpr = !p.lang && (p.expr.length > 1 || (!widget && !choices));
  return (
    <>
      <Says text={p.prompt} mood={mood} small={note ?? (widget ? p.action : undefined)} />
      <div className="flex flex-1 flex-col justify-center gap-4 py-3">
        {widget ? <Widget it={widget} onChange={setValue} /> : p.visual && <VisualView v={p.visual} />}
        {showExpr && <Expr parts={p.expr} value={value} />}
      </div>
      <Bottom>
        {choices ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              {choices.map((c) => (
                <button key={c} type="button" data-variant={c} aria-pressed={value === c} className={`tugma !min-h-16 !text-3xl ${value === c ? "tugma--tilla" : "tugma--oq"}`} onClick={() => setValue(c)}>
                  {c}
                </button>
              ))}
            </div>
            <button type="button" data-tayyor className="tugma" disabled={!value} onClick={send}>
              Tayyor
            </button>
          </>
        ) : widget ? (
          <button type="button" data-tayyor className="tugma" disabled={!value} onClick={send}>
            Tayyor
          </button>
        ) : (
          <Keypad value={value} onChange={setValue} onSubmit={send} extras={topicById(p.topic)?.keys ?? NONE} />
        )}
      </Bottom>
    </>
  );
}

/** Bitta yechim qadami. tries oshgan sari yordam kuchayadi. */
export function StepView({ step, tries, equation, note, extras = NONE, onAnswer }: { step: Step; tries: number; equation?: string[]; note?: string; extras?: KeypadExtra[]; onAnswer: (v: string) => void }) {
  const [value, setValue] = useState("");
  const [early, setEarly] = useState(false);
  const send = () => {
    if (!value) return;
    const whole = value === step.whole && value !== step.answer;
    setEarly(whole);
    setValue("");
    // Butun javob yozildi: xato sanalmaydi, lekin qadam ham o‘tmaydi
    if (whole) return sfx("pop");
    onAnswer(value);
  };
  const help = early ? `${step.whole} — butun misolning javobi. Hozir faqat shu qadamni hisobla.` : tries === 0 ? note : tries >= 3 ? `Birga sanadik: ${step.answer}. Shu sonni yoz.` : step.hint;
  return (
    <>
      <Says text={step.ask} mood={tries > 0 ? "think" : "help"} small={help} />
      <div className="flex flex-1 flex-col justify-center gap-3 py-2">
        {equation && !step.options && <p className="text-center text-xl font-bold text-siyoh-och tabular-nums">{step.expr ? "Katta misol: " : ""}{equation.join(" ").replace("□", "?")}</p>}
        <VisualView v={step.visual} javob={step.answer} />
        {step.expr && <Expr parts={step.expr} value={value} />}
        <div className={step.options || step.expr ? "hidden" : "flex justify-center"}>
          <span data-slot className="flex h-14 min-w-24 items-center justify-center rounded-2xl border-4 border-dashed border-lojuvard bg-white px-3 text-3xl font-bold">
            {value || <span className="text-siyoh-och/50">?</span>}
          </span>
        </div>
      </div>
      <Bottom>
        {step.options ? (
          <div className="flex flex-wrap justify-center gap-3">
            {step.options.map((o) => (
              <button key={o} type="button" data-variant={o} className="tugma tugma--oq !min-h-16 !text-2xl" onClick={() => (sfx("pop"), onAnswer(o))}>
                {o}
              </button>
            ))}
          </div>
        ) : (
          <Keypad value={value} onChange={setValue} onSubmit={send} extras={extras} />
        )}
      </Bottom>
    </>
  );
}
