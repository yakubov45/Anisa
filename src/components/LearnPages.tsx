"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { progressOf } from "@/engine/profile";
import { judge } from "@/engine/problems";
import { sfx } from "@/lib/sfx";
import { actions, useProfile } from "@/lib/store";
import { topicById } from "@/lib/topics";
import { DarsEkrani, LessonPlayer, Togri } from "./LessonPlayer";
import { LevelGame } from "./LevelGame";
import { misolMatni, Qadam } from "./Mashq";
import { Bottom, Page, Says, TopBar } from "./ui";

export function LevelPage({ id, level }: { id: string; level: number }) {
  return <LevelGame key={`${id}-${level}`} topic={topicById(id)!} level={level} />;
}

export function LessonPage({ id }: { id: string }) {
  const router = useRouter();
  return (
    <LessonPlayer
      topic={topicById(id)!}
      home={`/mavzu/${id}`}
      doneLabel="Birga yechamiz"
      onDone={() => {
        actions.finishLesson(id);
        sfx("win");
        router.push(`/mavzu/${id}/birga`);
      }}
    />
  );
}

/** 3 ta misol: qahramon yo‘l ko‘rsatadi, har qadamni bola bajaradi. Mashqdagi qadam ekranining o‘zi ishlaydi */
export function GuidedPage({ id }: { id: string }) {
  const topic = topicById(id)!;
  const router = useRouter();
  const profile = useProfile();
  const progress = profile ? progressOf(profile, id) : null;
  const done = progress?.guided ?? 0;
  const [index, setIndex] = useState(() => (done >= topic.guided.length ? 0 : done));
  const [step, setStep] = useState(0);
  const [tries, setTries] = useState(0);
  if (!progress?.lessonDone)
    return (
      <Page>
        <TopBar back={`/mavzu/${id}`} />
        <Says text="Avval mini-darsni ko‘ramiz." mood="help" />
        <Bottom>
          <button type="button" className="tugma" onClick={() => router.replace(`/mavzu/${id}/dars`)}>
            Mini-darsga o‘tish
          </button>
        </Bottom>
      </Page>
    );

  const p = topic.guided[index];
  const oxirgi = p.steps.length - 1;
  const solved = step > oxirgi;
  const last = index === topic.guided.length - 1;
  const answer = (v: string) => {
    const { ok } = judge(p.steps[step], v);
    sfx(ok ? (step === oxirgi ? "yay" : "coin") : "hmm");
    if (!ok) return setTries(tries + 1);
    setTries(0);
    setStep(step + 1);
    if (step === oxirgi) actions.finishGuided(id, index + 1);
  };
  return (
    <DarsEkrani nom="Birga yechamiz" mavzu={p.equation.length > 1 ? `Misol: ${misolMatni(p)}` : topic.title} home={`/mavzu/${id}`} soni={topic.guided.length} hozir={index}>
      <div className="mashq-ish">
        <Qadam key={`${index}-${Math.min(step, oxirgi)}`} step={p.steps[Math.min(step, oxirgi)]} tries={tries} bitdi={solved} onAnswer={answer} />
        <Togri
          ochiq={solved}
          sarlavha={last ? "Uchalasini ham yechding!" : "Barakalla!"}
          izoh={last ? "Endi mashqqa tayyorsan." : "Hamma qadamni o‘zing qilding."}
          tugma={last ? "1-darajani boshlash" : "Yana bitta misol"}
          onNext={() => {
            if (last) return router.push(`/mavzu/${id}/daraja/1`);
            setIndex(index + 1);
            setStep(0);
          }}
        />
      </div>
    </DarsEkrani>
  );
}
