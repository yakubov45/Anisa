"use client";
/**
 * Mini-dars ekrani (dizayn/html/MiniDars.html): har ekranda bitta fikr va bitta rasm.
 * Bola javob beradigan ekranlar mashqdagi qismlardan yig‘iladi: katak va klaviatura bir xil ishlaydi.
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { judge } from "@/engine/problems";
import { GAP } from "@/lib/gaplar";
import { sfx } from "@/lib/sfx";
import type { LessonScreen, Step, Topic } from "@/lib/types";
import { ORQAGA } from "./Ekran";
import { gaplar, Qadam } from "./Mashq";
import { rasm, Tanga, Varaq, YopishIkon } from "./qismlar";
import { Matn } from "./Son";
import { Ovoz } from "./Speak";
import { VisualView } from "./visuals";

/** Dars va "Birga yechamiz" uchun umumiy ekran: chiqish, sarlavha, tanga va bosib o‘tilgan qadamlar */
export function DarsEkrani({ nom, mavzu, home, soni, hozir, fon, children }: { nom: string; mavzu: string; home: string; soni: number; hozir: number; fon?: string; children: ReactNode }) {
  return (
    <main className="mashq dars" data-fon={fon}>
      <header className="mashq-tepa">
        <Link href={home} transitionTypes={ORQAGA} className="kichik-tugma kichik-tugma--chiqish bosiladi" aria-label="Darsdan chiqish">
          <YopishIkon />
        </Link>
        <div className="mashq-nom">
          <b>{nom}</b>
          <p>{mavzu}</p>
        </div>
        <div className="dars-yol" role="img" aria-label={`${soni} qadamdan ${hozir + 1}-qadam`}>
          {Array.from({ length: soni }, (_, i) => (
            <span key={i} data-otildi={i <= hozir ? "" : undefined} />
          ))}
        </div>
        <Tanga />
      </header>
      {children}
    </main>
  );
}

/** To‘g‘ri javobdan keyin pastdan chiqadigan varaq */
export const Togri = ({ ochiq, sarlavha, izoh, tugma, onNext }: { ochiq: boolean; sarlavha: string; izoh?: string; tugma: string; onNext: () => void }) => (
  <Varaq ochiq={ochiq} togri>
    <div className="varaq-bosh">
      <div className="varaq-rasm">
        <img src={rasm("qoplon-quvonch")} alt="" width={132} height={142} />
      </div>
      <div className="min-w-0 flex-1">
        <h2>{sarlavha}</h2>
        {izoh && (
          <p>
            <Matn of={izoh} />
          </p>
        )}
      </div>
    </div>
    <button type="button" data-davom className="tugma tugma--yaproq" onClick={onNext}>
      {tugma}
    </button>
  </Varaq>
);

/** Sarlavhasi yozilmagan ekranda birinchi gap sarlavha bo‘ladi, qolganini qahramon aytadi */
function bol({ title, text }: LessonScreen): { sarlavha: string; gap: string } {
  if (title) return { sarlavha: title, gap: text };
  const [bosh, ...qolgani] = gaplar(text);
  return { sarlavha: bosh.replace(/[.]$/, ""), gap: qolgani.join(" ") };
}

interface DarsProps {
  topic: Topic;
  onDone: () => void;
  doneLabel: string;
  /** Chiqish manzili */
  home: string;
  /** Tepadagi ikkinchi qator. Berilmasa, mavzu nomi */
  mavzu?: string;
  fon?: string;
}

export function LessonPlayer({ topic, onDone, doneLabel, home, mavzu = topic.title, fon }: DarsProps) {
  const [i, setI] = useState(0);
  const [tries, setTries] = useState(0);
  const [togri, setTogri] = useState(false);
  const screen = topic.lesson[i];
  const { ask } = screen;
  const last = i === topic.lesson.length - 1;
  useEffect(() => void window.scrollTo(0, 0), [i]);

  const next = () => {
    if (last) return onDone();
    setI(i + 1);
    setTries(0);
    setTogri(false);
  };
  const tugma = last ? doneLabel : "Tushundim";
  const { sarlavha, gap } = bol(screen);

  let ish: ReactNode;
  if (ask) {
    const step: Step = { ...ask, tag: "dars", ask: screen.text, visual: (tries > 0 && ask.visual) || screen.visual };
    ish = (
      <div className="mashq-ish" key={i}>
        <Qadam
          key={tries > 0 && ask.visual ? "oson" : "asl"}
          step={step}
          tries={tries}
          maslahat={GAP.dars}
          bitdi={togri}
          onAnswer={(v) => {
            const { ok } = judge(step, v);
            sfx(ok ? "yay" : "hmm");
            if (ok) setTogri(true);
            else setTries(tries + 1);
          }}
        />
        <Togri ochiq={togri} sarlavha="Barakalla!" izoh="To‘g‘ri topding." tugma={tugma} onNext={next} />
      </div>
    );
  } else
    ish = (
      <div className="dars-ish" key={i}>
        <h1>
          <Matn of={sarlavha} />
        </h1>
        <div className="dars-karta" data-ochiq={screen.visual.t === "blocks" || screen.visual.t === "items" ? "" : undefined}>
          <div className="dars-rasm">
            <VisualView v={screen.visual} />
          </div>
          {screen.label && (
            <p className="dars-yorliq">
              <Matn of={screen.label} />
            </p>
          )}
        </div>
        <div className="dars-past">
          <div className="dars-gap">
            <img src={rasm("qoplon-korsat")} alt="" width={122} height={148} />
            <div className="dars-pufak">
              <p data-savol>
                <Matn of={gap || sarlavha} />
              </p>
              <Ovoz text={gap ? `${sarlavha}. ${gap}` : sarlavha} auto={topic.grade <= 2} kok />
            </div>
          </div>
          <button type="button" data-davom className="tugma" onClick={next}>
            {tugma}
          </button>
        </div>
      </div>
    );
  return (
    <DarsEkrani nom="Mini-dars" mavzu={mavzu} home={home} soni={topic.lesson.length} hozir={i} fon={fon}>
      {ish}
    </DarsEkrani>
  );
}
