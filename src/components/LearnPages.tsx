"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { progressOf } from "@/engine/profile";
import { check } from "@/lib/number";
import { sfx } from "@/lib/sfx";
import { actions, useProfile } from "@/lib/store";
import { topicById } from "@/lib/topics";
import { LessonPlayer } from "./LessonPlayer";
import { LevelGame } from "./LevelGame";
import { StepView } from "./TaskView";
import { Bottom, Page, Says, TopBar } from "./ui";
import { Expr } from "./visuals";

export function LevelPage({ id, level }: { id: string; level: number }) {
  return <LevelGame key={`${id}-${level}`} topic={topicById(id)!} level={level} />;
}

export function LessonPage({ id }: { id: string }) {
  const topic = topicById(id)!;
  const router = useRouter();
  return (
    <Page>
      <TopBar back={`/mavzu/${id}`} />
      <LessonPlayer
        topic={topic}
        doneLabel="Birga yechamiz"
        onDone={() => {
          actions.finishLesson(id);
          sfx("win");
          router.push(`/mavzu/${id}/birga`);
        }}
      />
    </Page>
  );
}

/** 3 ta misol: Momiq yo‘l ko‘rsatadi, har qadamni bola bajaradi. */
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
  const solved = step >= p.steps.length;
  const last = index === topic.guided.length - 1;
  const answer = (v: string) => {
    const { ok } = check(v, p.steps[step].answer);
    sfx(ok ? (step === p.steps.length - 1 ? "yay" : "coin") : "hmm");
    if (!ok) return setTries(tries + 1);
    setTries(0);
    setStep(step + 1);
    if (step + 1 === p.steps.length) actions.finishGuided(id, index + 1);
  };
  return (
    <Page>
      <TopBar back={`/mavzu/${id}`}>
        <div className="flex gap-1.5" role="img" aria-label={`3 ta misoldan ${index + 1}-si`}>
          {topic.guided.map((_, n) => (
            <span key={n} className={`h-3.5 flex-1 rounded-full ${n < index || (n === index && solved) ? "bg-yaproq" : n === index ? "bg-siyoh" : "bg-white"}`} />
          ))}
        </div>
      </TopBar>
      {solved ? (
        <>
          <Says text={last ? "Uchalasini ham yechding! Endi mashqqa tayyorsan." : "Barakalla! Hamma qadamni o‘zing qilding."} mood="happy" />
          <div className="flex flex-1 items-center justify-center py-6">
            <Expr parts={p.equation} value={p.answer} />
          </div>
          <Bottom>
            <button
              type="button"
              data-davom
              className="tugma tugma--yaproq"
              onClick={() => {
                if (last) return router.push(`/mavzu/${id}/daraja/1`);
                setIndex(index + 1);
                setStep(0);
              }}
            >
              {last ? "1-darajani boshlash" : "Yana bitta misol"}
            </button>
          </Bottom>
        </>
      ) : (
        <StepView key={`${index}-${step}`} step={p.steps[step]} tries={tries} equation={p.equation} extras={topic.keys} onAnswer={answer} />
      )}
    </Page>
  );
}
