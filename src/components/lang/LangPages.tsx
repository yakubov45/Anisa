"use client";
import Link from "next/link";
import { dayOf } from "@/engine/profile";
import { langByCode } from "@/lang";
import { lessonWords, topicWords, type Lang } from "@/lang/pack";
import { currentTopic, dueWords, isLearned, lessonOpen, TEST_SIZE, topicOpen } from "@/lang/run";
import { STEPS, type LangTopic } from "@/lang/types";
import { tilOroli } from "@/lib/orollar";
import { langOf, useProfile } from "@/lib/store";
import { MavzuKarta, OrolSahifa } from "../Orol";
import { Daraja, KeyingiIkon, MavzuQator } from "../qismlar";
import { Rasm } from "../Rasm";
import { LangGame } from "./LangGame";
import { Listen } from "./parts";
import { HaftaKarta, JoyKarta, KunKarta, useBoshlash, XatKarta } from "./qoshimcha";
import "./oyin.css";

const BOSQICH: Record<string, string> = { A1: "Birinchi qadamlar", A2: "Kundalik hayot", B1: "Erkin suhbat", B2: "Katta mavzular" };
/** Tanish so‘zlar va harflar oroli birinchi bosqich bilan birga turadi */
const bosqichi = (t: LangTopic) => (t.level === "A0" ? "A1" : t.level);
const YOPIQ = "Yangi mavzu oldingisining sinovidan keyin ochiladi.";

/** Til oroli. topicId berilmasa, bolaning hozirgi mavzusi ochiq turadi */
export function LangOrol({ code, topicId }: { code: string; topicId?: string }) {
  const lang = langByCode(code)!;
  const profile = useProfile();
  const boshla = useBoshlash(lang);
  if (!profile) return null;
  const lp = langOf(profile, code);
  const topic = (topicId && lang.topic(topicId)) || currentTopic(lp, lang);
  const bugun = dayOf(new Date());
  const { id, lessons } = topic;
  const uy = `/til/${code}/${id}`;
  const letters = topic.kind === "letters";
  const ochiq = topicOpen(lp, lang, id);
  const done = lp.lessons[id] ?? 0;
  const ball = lp.tests[id];
  const run = lp.runs[id];
  const boshlangan = run && run.segs[run.at].t !== "end" ? run : null;
  // Tilla tugma bitta: boshlangan o‘yin, bo‘lmasa keyingi dars, bo‘lmasa sinov
  const hozir = !ochiq ? null : boshlangan ? (boshlangan.kind === "dars" ? boshlangan.no : boshlangan.kind === "sinov" ? "sinov" : "takror") : done < lessons.length ? done : ball ? null : "sinov";
  const met = topicWords(topic, lang).filter((w) => lp.words[w]);
  const due = dueWords(lp, bugun).length;

  const darsNomi = (i: number) =>
    lessons[i].title ?? (
      <span lang={code}>
        {lessonWords(lessons[i], lang, letters)
          .slice(0, 2)
          .map((w) => lang.word(w).w)
          .join(", ")}
      </span>
    );
  const izoh = !ochiq ? (
    "Bu mavzu hali yopiq. Avval oldingi mavzu sinovidan o‘tamiz."
  ) : boshlangan ? (
    "Boshlangan darsing kutib turibdi. O‘sha joydan davom etamiz."
  ) : typeof hozir === "number" ? (
    <>
      {hozir + 1}-dars: {darsNomi(hozir)}
    </>
  ) : hozir ? (
    "Hamma dars o‘tildi. Endi katta sinov!"
  ) : (
    "Bu mavzuni o‘tding! Takrorlab tursang, esdan chiqmaydi."
  );

  const qator = (t: LangTopic) => {
    const can = topicOpen(lp, lang, t.id);
    return (
      <MavzuQator
        key={t.id}
        href={can ? `/til/${code}/${t.id}` : undefined}
        nom={t.title}
        izoh={t.lessons[0].words.slice(0, 3).map((w) => w.w).join(", ")}
        lang={code}
        son={can ? `${lp.lessons[t.id] ?? 0} / ${t.lessons.length}` : undefined}
        belgi={{ "data-mavzu": t.id }}
      />
    );
  };

  return (
    <OrolSahifa rasm={tilOroli[code].rasm} nom={lang.info.name} izoh={`A1 dan ${lang.topics.at(-1)!.level} gacha`} fon={code === "ru" ? "yalpiz" : "pushti"}>
      {due > 0 && <p className="eslatma">Bugun {due} ta so‘z seni sog‘indi. Istalgan darsni boshla, isinishda uchrashasiz.</p>}
      <MavzuKarta nom={topic.title} son={`${done} / ${lessons.length}`} izoh={izoh}>
        <ol className="darajalar">
          {lessons.map((_, i) => (
            <Daraja
              key={i}
              href={`${uy}/${i + 1}`}
              yozuv={i + 1}
              nom={`${i + 1}-dars`}
              holat={!lessonOpen(lp, lang, id, i) ? "yopiq" : i === hozir ? "hozir" : i < done ? "tugagan" : "ochiq"}
              belgi={{ "data-dars": i + 1 }}
            />
          ))}
        </ol>
        {typeof hozir === "string" && (
          <Link href={`${uy}/${hozir}`} data-sinov={hozir} className="tugma tugma--tilla">
            {hozir === "sinov" ? "Katta sinov" : boshlangan && boshlangan.kind !== "takror" ? "Davom etamiz" : "Takrorlash o‘yini"}
          </Link>
        )}
      </MavzuKarta>
      <JoyKarta lang={lang} lp={lp} />

      {ochiq && hozir !== "sinov" && (
        <MavzuQator
          href={`${uy}/sinov`}
          nom="Katta sinov"
          izoh={ball ? "Yana bir sinab ko‘ramiz" : letters ? "Harflarni bilaman, sinovdan o‘taman" : "Bularni bilaman, sinovdan o‘taman"}
          son={ball ? `${ball} / ${TEST_SIZE}` : undefined}
          belgi={{ "data-sinov": "sinov" }}
        />
      )}
      {met.length >= 4 && hozir !== "takror" && <MavzuQator href={`${uy}/takror`} nom="Takrorlash o‘yini" izoh="O‘tilgan so‘zlar bilan o‘ynaymiz" belgi={{ "data-takror": "" }} />}
      {met.length >= 4 && !letters && !run && (
        <button type="button" className="mavzu-qator bosiladi w-full text-left" data-poyga onClick={() => boshla(id, "poyga")}>
          <span className="mavzu-nom">
            <b>Poyga</b>
            <span>Ikki kishi bitta qurilmada o‘ynaydi</span>
          </span>
          <KeyingiIkon />
        </button>
      )}
      {met.length > 0 && <Words lang={lang} ids={met} />}
      <KunKarta lang={lang} day={bugun} />
      <HaftaKarta lang={lang} lp={lp} day={bugun} />
      <XatKarta lang={lang} lp={lp} />

      {[...new Set(lang.topics.map(bosqichi))].map((b) => {
        const list = lang.topics.filter((t) => bosqichi(t) === b);
        const boshqa = list.filter((t) => t !== topic);
        const yopiq = boshqa.findIndex((t) => !topicOpen(lp, lang, t.id));
        const bolak = yopiq < 0 ? boshqa.length : yopiq;
        return (
          <details key={b} className="bosqich" data-bosqich={b} open={list.includes(topic)}>
            <summary className="bosiladi">
              <b>{b}</b> {BOSQICH[b]}
              <span className="mavzu-son">
                {list.filter((t) => lp.tests[t.id]).length} / {list.length}
              </span>
              <KeyingiIkon />
            </summary>
            <div className="bosqich-ichi">
              {boshqa.slice(0, bolak).map(qator)}
              {yopiq >= 0 && <p className="mavzu-izoh">{YOPIQ}</p>}
              {boshqa.slice(bolak).map(qator)}
            </div>
          </details>
        );
      })}
    </OrolSahifa>
  );
}

/** Har so‘z 5 pog‘onadan qayerga yetgani */
function Words({ lang, ids }: { lang: Lang; ids: string[] }) {
  const lp = langOf(useProfile(), lang.code);
  return (
    <details className="mavzu-karta sozlar">
      <summary className="bosiladi">
        Mening so‘zlarim
        <span className="mavzu-son">{ids.length} ta</span>
        <KeyingiIkon />
      </summary>
      <p className="mavzu-izoh">5 pog‘ona: {STEPS.join(", ").toLowerCase()}. Hammasi to‘lsa, so‘z o‘rganildi.</p>
      <ul className="flex flex-col gap-2">
        {ids.map((id) => {
          const e = lang.word(id);
          const w = lp.words[id];
          return (
            <li key={id} className="flex items-center gap-3 rounded-2xl bg-fon-osmon/60 px-3 py-2">
              <span className="w-10 text-center text-3xl"><Rasm of={e.pic ?? "💭"} /></span>
              <span className="min-w-0 flex-1">
                <span lang={lang.code} className="block text-lg font-bold break-words">
                  {e.w}
                </span>
                <span className="block text-base text-siyoh-och">{e.uz}</span>
              </span>
              <span className="flex gap-1" role="img" aria-label={isLearned(w) ? "O‘rganildi" : `5 pog‘onadan ${w.s.filter(Boolean).length} tasi`}>
                {STEPS.map((_, i) => (
                  <span key={i} className={`size-3.5 rounded-full ${isLearned(w) || w.s[i] ? "bg-yaproq" : "bg-white"}`} />
                ))}
              </span>
              {!e.letter && <Listen text={e.w} code={lang.code} />}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

export const LangRunPage = (p: { code: string; topicId: string; run: string }) => <LangGame key={`${p.code}-${p.topicId}-${p.run}`} {...p} />;
