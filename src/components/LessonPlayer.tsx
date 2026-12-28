"use client";
import { useState } from "react";
import { check } from "@/lib/number";
import { sfx } from "@/lib/sfx";
import type { Topic } from "@/lib/types";
import { Keypad } from "./Keypad";
import { Bottom, Says } from "./ui";
import { Expr, VisualView } from "./visuals";

/** Mini-dars: har ekranda bitta fikr va bitta rasm. */
export function LessonPlayer({ topic, onDone, doneLabel }: { topic: Topic; onDone: () => void; doneLabel: string }) {
  const [i, setI] = useState(0);
  const [value, setValue] = useState("");
  const [state, setState] = useState<"ask" | "hint" | "ok">("ask");
  const [tries, setTries] = useState(0);
  const [early, setEarly] = useState(false);
  const screen = topic.lesson[i];
  const last = i === topic.lesson.length - 1;
  const waiting = !!screen.ask && state !== "ok";

  const go = (n: number) => {
    setI(n);
    setValue("");
    setState("ask");
    setTries(0);
    setEarly(false);
  };
  const send = () => {
    if (!screen.ask || !value) return;
    const { ok } = check(value, screen.ask.answer);
    const whole = !ok && value === screen.ask.whole;
    setEarly(whole);
    if (!ok && !whole) setTries(tries + 1);
    sfx(ok ? "yay" : whole ? "pop" : "hmm");
    setState(ok ? "ok" : "hint");
    if (!ok) setValue("");
  };
  const ask = screen.ask;
  const help = !ask ? undefined : early ? `${ask.whole} — butun misolning javobi. Hozir faqat shu qadamni hisobla.` : tries >= 3 ? `Birga sanadik: ${ask.answer}. Shu sonni yoz.` : ask.hint;
  return (
    <>
      <div className="flex gap-1.5" role="img" aria-label={`Dars: ${topic.lesson.length} ekrandan ${i + 1}-si`}>
        {topic.lesson.map((_, n) => (
          <span key={n} className={`h-3 flex-1 rounded-full ${n <= i ? "bg-lojuvard" : "bg-white"}`} />
        ))}
      </div>
      <div className="mt-4" key={`s${i}`}>
        <Says text={state === "ok" ? "Barakalla! To‘g‘ri topding." : screen.text} mood={state === "ok" ? "happy" : state === "hint" ? "think" : "help"} small={state === "hint" ? help : undefined} />
      </div>
      <div key={`v${i}`} className="flex flex-1 flex-col justify-center gap-4 py-4">
        <VisualView key={tries > 0 && ask?.visual ? "oson" : "asl"} v={tries > 0 && ask?.visual ? ask.visual : screen.visual} />
        {ask?.expr && <Expr parts={ask.expr} value={value} />}
        {ask && !ask.expr && (
          <div className="flex justify-center">
            <span className="flex h-16 min-w-24 items-center justify-center rounded-2xl border-4 border-dashed border-lojuvard bg-white px-3 text-4xl font-bold">{value || "?"}</span>
          </div>
        )}
      </div>
      <Bottom>
        {waiting ? (
          <Keypad value={value} onChange={setValue} onSubmit={send} extras={topic.keys} />
        ) : (
          <div className="flex gap-3">
            {i > 0 && (
              <button type="button" className="tugma tugma--oq" onClick={() => go(i - 1)}>
                Oldingi
              </button>
            )}
            <button type="button" data-davom className="tugma flex-1" onClick={() => (last ? onDone() : go(i + 1))}>
              {last ? doneLabel : "Tushundim"}
            </button>
          </div>
        )}
      </Bottom>
    </>
  );
}
