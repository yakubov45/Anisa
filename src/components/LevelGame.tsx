"use client";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { COINS, levelOpen, progressOf } from "@/engine/profile";
import { starsOf, type Session } from "@/engine/session";
import { sfx } from "@/lib/sfx";
import { actions, useProfile } from "@/lib/store";
import { topicById } from "@/lib/topics";
import type { Topic } from "@/lib/types";
import { BoredLayer, useBored } from "./Bored";
import { ORQAGA } from "./Ekran";
import { Coin, Star } from "./icons";
import { LessonPlayer } from "./LessonPlayer";
import { Mashq } from "./Mashq";
import { Momiq } from "./Momiq";
import { Bottom, Page, Says, TopBar } from "./ui";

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
  if (session.phase === "done" || lesson)
    return (
      <Page>
        <TopBar back={home} />
        {lesson ? (
          <LessonPlayer topic={topicById(session.fix!.target.topic)!} onDone={() => actions.proceed(topic.id, level)} doneLabel="Misolga qaytamiz" />
        ) : (
          <Finish s={session} topic={topic} onAgain={() => actions.closeLevel(topic.id, level)} onLeave={leave} />
        )}
      </Page>
    );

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
  const profile = useProfile();
  const stars = starsOf(s);
  const graded = s.items.filter((i) => !i.review);
  const first = graded.filter((i) => i.result === "first").length;
  const bonus = s.replay || stars < 2 ? 0 : COINS.level + (stars === 3 ? COINS.threeStars : 0);
  const next = s.level < 10 && stars >= 2;
  useEffect(() => void sfx(stars >= 2 ? "win" : "yay"), [stars]);
  const title = stars === 3 ? "Ajoyib natija!" : stars === 2 ? "Yaxshi natija!" : "Hamma xatoni tuzatding!";
  return (
    <>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-3 text-center">
        <Momiq mood="happy" worn={profile?.worn} className="w-32 sm:w-44" />
        <h1 className="text-3xl font-extrabold text-balance">{title}</h1>
        <div className="flex gap-2" role="img" aria-label={`${stars} yulduz`} data-yulduz={stars}>
          {[1, 2, 3].map((n) => (
            <motion.span key={n} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 + n * 0.2, type: "spring", duration: 0.5, bounce: 0.4 }}>
              <Star on={n <= stars} size={60} />
            </motion.span>
          ))}
        </div>
        <p className="max-w-sm text-xl font-medium text-pretty">
          {graded.length} ta misoldan {first} tasi birinchi urinishda chiqdi.
          {stars < 2 && " Yana 10 ta yangi misol bilan mustahkamlaymiz."}
        </p>
        {bonus > 0 && (
          <p className="flex items-center gap-2 rounded-3xl bg-ogoh px-6 py-3 text-2xl font-bold">
            <Coin size={32} />+{bonus} sovg‘a tanga
          </p>
        )}
      </div>
      <Bottom>
        {next ? (
          <button type="button" data-keyingi className="tugma tugma--yaproq" onClick={() => onLeave(`/mavzu/${topic.id}/daraja/${s.level + 1}`)}>
            {s.level + 1}-darajaga o‘tish
          </button>
        ) : (
          <button type="button" data-yana className="tugma tugma--yaproq" onClick={onAgain}>
            Yangi 10 ta misol
          </button>
        )}
        <div className="flex gap-3">
          <button type="button" className="tugma tugma--oq flex-1 !px-3" onClick={() => onLeave(`/mavzu/${topic.id}`)}>
            Yo‘lga qaytish
          </button>
          <button type="button" className="tugma tugma--tilla flex-1 !px-3" onClick={() => onLeave("/xona")}>
            Do‘kon
          </button>
        </div>
      </Bottom>
    </>
  );
}
