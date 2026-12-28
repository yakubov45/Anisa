"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LEVELS } from "@/engine/problems";
import { COINS, levelOpen, progressOf } from "@/engine/profile";
import { starsOf, type Session } from "@/engine/session";
import { sfx } from "@/lib/sfx";
import { actions, useProfile } from "@/lib/store";
import { topicById } from "@/lib/topics";
import type { Topic } from "@/lib/types";
import { BoredLayer, useBored } from "./Bored";
import { ORQAGA } from "./Ekran";
import { LessonPlayer } from "./LessonPlayer";
import { Mashq } from "./Mashq";
import { Munchoqlar } from "./qismlar";
import { Bottom, Page, Says, TopBar } from "./ui";
import { Yakun } from "./Yakun";

export function LevelGame({ topic, level }: { topic: Topic; level: number }) {
  const profile = useProfile();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const home = `/mavzu/${topic.id}`;
  const open = !!profile && levelOpen(profile, topic.id, level, topic.guided.length);
  const session = profile ? progressOf(profile, topic.id).sessions[level] : undefined;

  const bored = useBored({ key: `${session?.index}-${session?.phase}-${session?.fix?.stage}-${session?.fix?.step}`, active: !!session && session.phase !== "done" });

  useEffect(() => {
    if (open && !session && !leaving) actions.startLevel(topic.id, level);
  }, [open, session, leaving, topic.id, level]);

  if (!open)
    return (
      <Page>
        <TopBar back={home} />
        <Says text="Bu daraja hali yopiq. Avval oldingisini o‘tamiz." mood="think" />
        <Bottom>
          <button type="button" className="tugma" onClick={() => router.replace(home)}>
            Yo‘lga qaytish
          </button>
        </Bottom>
      </Page>
    );
  if (!session) return <Page>{null}</Page>;

  const leave = (to: string) => {
    setLeaving(true);
    actions.closeLevel(topic.id, level);
    router.push(to, to === home ? { transitionTypes: ORQAGA } : undefined);
  };
  const send = (input: string) => {
    const before = session;
    const ok = actions.answer(topic.id, level, input);
    if (before.phase === "ask") bored.report(ok);
    if (!ok) return sfx("hmm");
    sfx(before.phase === "ask" || before.fix?.stage === "twin" ? "yay" : "coin");
  };

  const lesson = session.phase === "fix" && session.fix?.stage === "lesson";
  if (lesson) return <LessonPlayer topic={topicById(session.fix!.target.topic)!} home={home} onDone={() => actions.proceed(topic.id, level)} doneLabel="Misolga qaytamiz" />;
  if (session.phase === "done")
    return <Finish s={session} topic={topic} onAgain={() => actions.closeLevel(topic.id, level)} onLeave={leave} />;

  return (
    <>
      <Mashq
        s={session}
        topic={topic}
        coins={session.replay ? COINS.replay : session.phase === "right" ? COINS.first : COINS.fixed}
        home={home}
        topicOf={(id) => topicById(id)!}
        onAnswer={send}
        onProceed={() => actions.proceed(topic.id, level)}
        onNext={() => actions.next(topic.id, level)}
      />
      <BoredLayer bored={bored} />
    </>
  );
}

function Finish({ s, topic, onAgain, onLeave }: { s: Session; topic: Topic; onAgain: () => void; onLeave: (to: string) => void }) {
  const stars = starsOf(s);
  const nechta = (r: "first" | "fixed") => s.items.filter((i) => i.result === r).length;
  const [birinchi, tuzatilgan] = [nechta("first"), nechta("fixed")];
  const bonus = !s.replay && stars >= 2;
  const hisob = [
    { rasm: "munchoq-kok", matn: `${birinchi} ta misol birinchi urinishda`, tanga: birinchi * (s.replay ? COINS.replay : COINS.first) },
    { rasm: "munchoq-tilla", matn: `${tuzatilgan} ta xatoni o‘zing tuzatding`, tanga: tuzatilgan * (s.replay ? COINS.replay : COINS.fixed) },
    { rasm: "yulduz", matn: "Daraja uchun", tanga: bonus ? COINS.level : 0 },
    { rasm: "yulduz", matn: "3 ta yulduz uchun", tanga: bonus && stars === 3 ? COINS.threeStars : 0 },
  ].filter((q) => q.tanga > 0);
  useEffect(() => void sfx(stars >= 2 ? "win" : "yay"), [stars]);
  return (
    <Yakun
      orqaga={`/mavzu/${topic.id}`}
      onOrqaga={(e) => (e.preventDefault(), onLeave(`/mavzu/${topic.id}`))}
      yulduz={stars}
      sarlavha={stars >= 2 ? `${s.level}-daraja tugadi!` : "Hamma xatoni tuzatding!"}
      izoh={stars < 2 ? "Yana 10 ta yangi misol bilan mustahkamlaymiz." : undefined}
      hisob={hisob}
      jami={hisob.reduce((n, q) => n + q.tanga, 0)}
      tugmalar={
        <>
          <button type="button" className="tugma tugma--ikkinchi" onClick={() => onLeave("/xona")}>
            Do‘kon
          </button>
          {s.level < LEVELS && stars >= 2 ? (
            <button type="button" data-keyingi className="tugma tugma--tilla" onClick={() => onLeave(`/mavzu/${topic.id}/daraja/${s.level + 1}`)}>
              {s.level + 1}-daraja
            </button>
          ) : (
            <button type="button" data-yana className="tugma tugma--tilla" onClick={onAgain}>
              Yana 10 ta misol
            </button>
          )}
        </>
      }
    >
      <Munchoqlar items={s.items} index={s.index} />
    </Yakun>
  );
}
