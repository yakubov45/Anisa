"use client";
import { Rasm } from "../Rasm";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { sentence, type Entry, type Lang } from "@/lang/pack";
import { langByCode } from "@/lang";
import { ruleTopic } from "@/lang/rules";
import { ochilganBolak } from "@/lang/kun";
import { COIN, isLearned, TEST_PASS, TEST_SIZE } from "@/lang/run";
import { listenOnly } from "@/lang/tasks";
import type { Game, Run } from "@/lang/types";
import { sfx } from "@/lib/sfx";
import { langActions, langOf, useProfile } from "@/lib/store";
import { BoredLayer, useBored } from "../Bored";
import { ORQAGA } from "../Ekran";
import { Coin } from "../icons";
import { LessonPlayer } from "../LessonPlayer";
import { Play } from "./Play";
import { Momiq } from "../Momiq";
import { rasm } from "../qismlar";
import { Bottom, Page, Says, TopBar } from "../ui";
import { BalloonGame, GapGame, MatchGame, SnakeGame } from "./games";
import { JosusHarf } from "./JosusHarf";
import { DetectiveGame, TaleGame } from "./oqish";
import { OyinEkrani, type OyinProps } from "./Oyin";
import { Listen, Pic, readAs, WordTag } from "./parts";
import { HAFTA_NOMI, OYINCHI, PoygaYoli } from "./qoshimcha";
import { HouseGame, SuffixGame } from "./RusOyin";
import { CommandGame, MarketGame } from "./tinglash";
import { CrossGame, EchoGame } from "./yozish";

export const GAMES: Record<Game, { name: string; pic: string }> = {
  balon: { name: "Balon", pic: "🎈" },
  juft: { name: "Juftini top", pic: "🃏" },
  ilon: { name: "So‘z iloni", pic: "🐍" },
  poyezd: { name: "Gap poyezdi", pic: "🚂" },
  josus: { name: "Josus ovi", pic: "🕵️" },
  bozor: { name: "Bozor", pic: "🧺" },
  buyruq: { name: "Buyruq", pic: "📣" },
  detektiv: { name: "Detektiv", pic: "🔍" },
  hikoya: { name: "Tanlovli hikoya", pic: "🔀" },
  krossvord: { name: "Krossvord", pic: "🔠" },
  aks: { name: "Aks-sado", pic: "🎤" },
  adashdi: { name: "Qahramon adashdi", pic: "🙃" },
  uylar: { name: "Rangli uylar", pic: "🏠" },
  qoshimcha: { name: "Qo‘shimcha poyezdi", pic: "🚃" },
};
/** Yangi qolipdagi o‘yinlar (Oyin.tsx). Gap yig‘iladigan topshiriqlar Play.tsx da */
const OYIN: Partial<Record<Game, (p: OyinProps) => React.ReactNode>> = {
  balon: BalloonGame,
  juft: MatchGame,
  ilon: SnakeGame,
  poyezd: GapGame,
  josus: JosusHarf,
  uylar: HouseGame,
  qoshimcha: SuffixGame,
  bozor: MarketGame,
  buyruq: CommandGame,
  detektiv: DetectiveGame,
  hikoya: TaleGame,
  krossvord: CrossGame,
  aks: EchoGame,
};
/** Xato so‘z o‘yinning o‘zida tuzatiladigan o‘yinlar. Qolganlarida eslatma ekrani chiqadi */
const JOYIDA: Game[] = ["balon", "josus", "uylar", "qoshimcha", "bozor", "buyruq", "detektiv"];

export function LangGame({ code, topicId, run: wanted }: { code: string; topicId: string; run: string }) {
  const lang = langByCode(code)!;
  const profile = useProfile();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const home = `/til/${code}/${topicId}`;
  const lp = langOf(profile, code);
  const run = lp.runs[topicId];
  const kind: Run["kind"] = wanted === "sinov" || wanted === "takror" ? wanted : "dars";
  const [tried, setTried] = useState(false);

  // Boshlangan dars bo‘lsa, qaysi manzildan kirilmasin, o‘sha davom etadi.
  useEffect(() => {
    if (run || leaving) return;
    langActions.start(code, topicId, kind, kind === "dars" ? Number(wanted) - 1 : 0);
    setTried(true);
  }, [run, leaving, code, topicId, kind, wanted]);

  const seg = run?.segs[run.at];
  const task = run?.queue[0];
  const where = run ? `${run.at}-${run.total}-${run.queue.length}-${run.played.length}-${seg?.t === "learn" ? seg.i : ""}` : "";
  const busy = !!task?.session && task.session.phase === "fix";
  const canSwitch = seg?.t === "game" && !!seg.game && run?.kind !== "sinov" && run?.kind !== "joy" && !run?.race && !busy && (run?.phase === "ask" || run?.phase === undefined);
  const change = () => {
    sfx("pop");
    langActions.switchGame(code, topicId);
  };
  const bored = useBored({ key: `${where}-${run?.phase}-${task?.session?.phase}`, active: seg?.t === "game", onSwitch: change });
  useEffect(() => void window.scrollTo(0, 0), [where]);

  if (!run || !seg)
    return (
      <Page>
        <TopBar back={home} />
        {tried && !leaving && (
          <>
            <Says text="Bu dars hali yopiq. Avval oldingisini tugatamiz." mood="think" />
            <Bottom>
              <button type="button" className="tugma" onClick={() => router.replace(home)}>
                Darslarga qaytish
              </button>
            </Bottom>
          </>
        )}
      </Page>
    );

  const leave = (to: string) => {
    setLeaving(true);
    langActions.close(code, topicId);
    router.push(to, to === home ? { transitionTypes: ORQAGA } : undefined);
  };
  const next = () => langActions.next(code, topicId);
  const forward = () => langActions.forward(code, topicId);

  // Qoida darsi butun ekranni egallaydi: yangi qoida yoki xatodan keyin eslash
  const eslash = busy && task!.session!.fix?.stage === "lesson";
  if (seg.t === "rule" || eslash) {
    const qoida = seg.t === "rule" ? seg.rule : task!.session!.fix!.target.topic.split(":")[1];
    return (
      <LessonPlayer
        key={qoida}
        topic={ruleTopic(lang, qoida)}
        mavzu={lang.info.name}
        fon={code === "ru" ? "yalpiz" : "pushti"}
        home={home}
        doneLabel={eslash ? "Misolga qaytamiz" : "O‘yinda sinaymiz"}
        onDone={eslash ? () => langActions.proceed(code, topicId) : forward}
      />
    );
  }

  const topic = lang.topic(topicId)!;
  const OyinTuri = seg.t === "game" && seg.game && task && !task.session ? OYIN[task.game] : undefined;
  if (OyinTuri && task && seg.t === "game" && (run.phase !== "help" || JOYIDA.includes(task.game))) {
    const joy = run.kind === "joy";
    const javob = (wrong: string[]) => {
      langActions.words(code, topicId, wrong);
      sfx(joy || !task.words.length ? "pop" : wrong.length ? "hmm" : "yay");
      bored.report(wrong.length === 0);
    };
    const beads = run.beads ?? [];
    const soni = run.kind === "sinov" ? Math.max(TEST_SIZE, beads.length + run.queue.length) : joy ? seg.count : beads.length + run.queue.length;
    return (
      <>
        <OyinEkrani lang={lang} topic={topic} home={home} nom={joy ? "Qayerdan boshlaymiz?" : run.kind === "hafta" ? HAFTA_NOMI(lang, run.no) : task.game === "josus" ? "Josus harflar" : undefined} beads={beads} soni={soni} yol={run.race && <PoygaYoli race={run.race} turn={run.turn!} />}>
          <OyinTuri
            // Javobdan keyin ham o‘sha ekran qoladi: faqat savol almashganda yangisi chiziladi
            key={`${run.at}-${run.played.length}-${beads.length}-${task.kind}${task.hol ?? ""}-${task.words.join()}`}
            lang={lang}
            topic={topic}
            task={task}
            locked={run.phase === "right"}
            tuzat={run.phase === "help"}
            joy={joy}
            onDone={javob}
            onNext={next}
          />
        </OyinEkrani>
        <BoredLayer bored={bored} onSwitch={canSwitch ? change : undefined} numbers={lang.info.numbers} langName={lang.info.short} />
      </>
    );
  }

  const body = () => {
    if (seg.t === "learn") return <Learn key={seg.words[seg.i]} lang={lang} e={lang.word(seg.words[seg.i])} no={seg.i + 1} of={seg.words.length} onNext={forward} />;
    if (seg.t === "story") return <Story lang={lang} lines={seg.lines} last={run.no + 1 >= topic.lessons.length} onNext={forward} />;
    if (seg.t === "end") return <End lang={lang} run={run} onLeave={leave} />;
    if (!seg.game)
      return (
        <>
          <Says text="Endi o‘yinni o‘zing tanla!" mood="happy" />
          <div className="grid flex-1 grid-cols-2 content-center gap-4">
            {seg.choose!.map((g) => (
              <button key={g} type="button" data-oyin={g} className="tugma tugma--oq !min-h-44 flex-col !px-2" onClick={() => (sfx("pop"), langActions.choose(code, topicId, g))}>
                <span className="text-7xl"><Rasm of={GAMES[g].pic} /></span>
                {GAMES[g].name}
              </button>
            ))}
          </div>
        </>
      );
    if (!task) return null;
    if (task.session)
      return (
        <Play
          s={task.session}
          coins={COIN.task}
          topicOf={(id) => ruleTopic(lang, id.split(":")[1])}
          onAnswer={(v) => {
            const first = task.session!.phase === "ask";
            const ok = !!langActions.sentence(code, topicId, v);
            sfx(ok ? "yay" : "hmm");
            // Gap tuzatilayotganda o‘yin almashmaydi, faqat harakatli tanaffus bo‘lishi mumkin
            if (first && ok) bored.report(true);
          }}
          onProceed={() => langActions.proceed(code, topicId)}
          onNext={next}
        />
      );
    if (run.phase === "help") return <Remember key={where} lang={lang} ids={run.help} onNext={next} />;
    return null;
  };

  return (
    <Page>
      <TopBar back={home}>
        <Bar run={run} />
      </TopBar>
      {body()}
      <BoredLayer bored={bored} onSwitch={canSwitch ? change : undefined} numbers={lang.info.numbers} langName={lang.info.short} />
    </Page>
  );
}

function Bar({ run }: { run: Run }) {
  const seg = run.segs[run.at];
  const part = seg.t === "learn" ? seg.i / seg.words.length : seg.t === "game" ? (seg.game ? Math.max(0, 1 - run.queue.length / Math.max(seg.count, run.queue.length)) : 0) : 0;
  const pct = Math.round(((run.at + part) / (run.segs.length - 1)) * 100);
  return (
    <div className="h-4 overflow-hidden rounded-full bg-white" role="progressbar" aria-label="Dars" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full origin-left rounded-full bg-yaproq transition-transform duration-300" style={{ transform: `scaleX(${pct / 100})` }} />
    </div>
  );
}

/** Yangi so‘z: avval eshitadi va rasmini ko‘radi, keyin yozilishini */
function Learn({ lang, e, no, of, onNext }: { lang: Lang; e: Entry; no: number; of: number; onNext: () => void }) {
  const [open, setOpen] = useState(false);
  const code = lang.code;
  const s = e.ex ? sentence(e.ex) : null;
  return (
    <>
      <p className="text-center text-lg font-semibold text-siyoh-och">
        {e.letter ? "Yangi harf" : "Yangi so‘z"}: {of} tadan {no}-si
      </p>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-4 text-center">
        {e.letter ? (
          <>
            <WordTag e={e} code={code} />
            <p className="text-3xl font-extrabold">“{e.uz}”</p>
            <p className="max-w-md text-xl font-medium text-balance">{e.scene}</p>
            {open && (
              <div className="flex flex-wrap items-center justify-center gap-4 rounded-3xl bg-white p-4">
                <span className="text-6xl"><Rasm of={e.read!.pic} /></span>
                <span>
                  <span lang={code} className="block text-4xl font-extrabold">
                    {[...e.read!.w].map((c, i) => (
                      <span key={i} className={c.toLowerCase() === e.w.toLowerCase() ? "text-tilla" : ""}>
                        {c}
                      </span>
                    ))}
                  </span>
                  <span className="text-xl font-medium">{e.read!.uz}</span>
                </span>
                <Listen text={e.read!.w} code={code} auto />
              </div>
            )}
            {open && <p className="max-w-md text-lg font-medium text-balance text-siyoh-och">{e.hook}</p>}
          </>
        ) : (
          <>
            <Pic e={e} />
            {!open && <p className="text-3xl font-extrabold">{e.uz}</p>}
            <Listen text={e.w} code={code} auto big={!open} />
            {open && (
              <>
                <WordTag e={e} code={code} />
                <p className="text-lg text-siyoh-och">[{listenOnly(lang, e) ? readAs(e.w) : e.ipa}]</p>
                <p className="text-3xl font-extrabold">{e.uz}</p>
                {e.act ? (
                  <p className="max-w-md rounded-2xl bg-ogoh px-4 py-3 text-xl font-semibold text-balance">Harakat qil: {e.act}</p>
                ) : (
                  s && (
                    <div className="max-w-md">
                      <p lang={code} className="text-xl font-semibold">
                        {s.before}
                        <span className="text-lojuvard">{s.target}</span>
                        {s.after}
                      </p>
                      <p className="text-lg text-siyoh-och">{e.exUz}</p>
                    </div>
                  )
                )}
              </>
            )}
          </>
        )}
      </div>
      <Bottom>
        <button type="button" data-davom className="tugma" onClick={() => (sfx("pop"), open ? onNext() : setOpen(true))}>
          {open ? (e.act ? "Bajardim!" : "Bilib oldim") : e.letter ? "So‘zda ko‘ramiz" : "Yozilishini ko‘rish"}
        </button>
      </Bottom>
    </>
  );
}

/** Kulgili bog‘lanish yozilmagan so‘z misol gap bilan eslatiladi */
function Example({ e, code }: { e: Entry; code: string }) {
  const s = sentence(e.ex);
  return (
    <>
      <span lang={code} className="block">
        {s.before}
        <span className="text-lojuvard">{s.target}</span>
        {s.after}
      </span>
      <span className="block text-lg font-medium text-siyoh-och">{e.exUz}</span>
    </>
  );
}

/** So‘z esdan chiqdi: rasm, ovoz va kulgili bog‘lanish. 3 savoldan keyin yana so‘raladi. */
function Remember({ lang, ids, onNext }: { lang: Lang; ids: string[]; onNext: () => void }) {
  const [i, setI] = useState(0);
  const e = lang.word(ids[i]);
  const last = i === ids.length - 1;
  return (
    <>
      <Says text="Qani, birga eslaymiz!" mood="help" small="Bu so‘z birozdan keyin yana keladi." />
      <div key={e.id} data-eslatma={e.id} className="flex flex-1 flex-col items-center justify-center gap-3 py-3 text-center">
        {e.letter ? <span className="text-6xl"><Rasm of={e.read!.pic} /></span> : <Pic e={e} size="text-7xl" />}
        <WordTag e={e} code={lang.code} />
        {listenOnly(lang, e) && <p className="text-lg text-siyoh-och">[{readAs(e.w)}]</p>}
        <p className="text-3xl font-extrabold">{e.uz}</p>
        <Listen text={e.letter ? e.read!.w : e.w} code={lang.code} auto />
        <p className="max-w-md rounded-3xl bg-ogoh px-5 py-4 text-xl font-semibold text-balance">{e.hook ?? <Example e={e} code={lang.code} />}</p>
      </div>
      <Bottom>
        <button type="button" data-esladim className="tugma" onClick={() => (last ? onNext() : setI(i + 1))}>
          Esladim
        </button>
      </Bottom>
    </>
  );
}

function Story({ lang, lines, last, onNext }: { lang: Lang; lines: [string, string][]; last: boolean; onNext: () => void }) {
  const [i, setI] = useState(0);
  const [uz, setUz] = useState(false);
  const end = i === lines.length - 1;
  const kid = lang.code === "ru" && lines.length > 0;
  return (
    <>
      <Says text={end ? (last ? "Hikoyaning shu qismi tugadi!" : "Eng qiziq joyi! Davomi keyingi darsda.") : "Hikoya vaqti!"} mood={end ? "happy" : "idle"} />
      <ol className="flex flex-1 flex-col justify-center gap-3 py-4">
        {lines.slice(0, i + 1).map(([text, tr], n) => (
          <li key={n} className={`flex items-center gap-3 rounded-3xl p-4 ${n === i ? "bg-white" : "bg-white/60"}`}>
            <div className="min-w-0 flex-1">
              <p lang={lang.code} className="text-xl leading-snug font-bold sm:text-2xl">
                {text}
              </p>
              {(uz || n < i) && <p className="mt-1 text-lg text-siyoh-och">{tr}</p>}
            </div>
            {n === i && <Listen text={text} code={lang.code} auto={!kid || n > 0} />}
          </li>
        ))}
      </ol>
      <Bottom>
        {!uz && (
          <button type="button" className="tugma tugma--oq" onClick={() => setUz(true)}>
            Tarjimasini ko‘rish
          </button>
        )}
        <button type="button" data-davom className="tugma" onClick={() => (end ? onNext() : (setI(i + 1), setUz(false)))}>
          {end ? "Darsni tugatish" : "Keyin nima bo‘ldi?"}
        </button>
      </Bottom>
    </>
  );
}

function End({ lang, run, onLeave }: { lang: Lang; run: Run; onLeave: (to: string) => void }) {
  const profile = useProfile();
  const lp = langOf(profile, lang.code);
  const known = Object.values(lp.words).filter(isLearned).length;
  const met = Object.keys(lp.words).length;
  const topic = lang.topic(run.topicId)!;
  const home = `/til/${lang.code}/${topic.id}`;
  const test = run.kind === "sinov";
  const passed = run.right >= TEST_PASS;
  useEffect(() => void sfx("win"), []);
  const joy = run.kind === "joy" ? lang.topic(lp.start!)! : null;
  const [bir, ikki] = run.race ?? [0, 0];
  const text = joy
    ? `Senga mos joy: “${joy.title}”. Undan oldingi mavzular ham ochiq turadi.`
    : run.race
      ? bir === ikki
        ? "Ikkala mashina marraga birga keldi. Do‘stlik yutdi!"
        : `${OYINCHI[bir > ikki ? 0 : 1]} marraga birinchi keldi. Ikkalangiz ham zo‘r o‘ynadingiz!`
      : test
        ? passed
          ? `${TEST_SIZE} tadan ${run.right} ta. Sinovdan o‘tding!`
          : `${TEST_SIZE} tadan ${run.right} ta. ${TEST_PASS} ta bo‘lsa, sinovdan o‘tasan. Yana mashq qilamiz!`
        : topic.kind === "starter" && run.kind === "dars"
          ? `Ko‘rdingmi? Sen allaqachon ${met} ta ${lang.info.short}cha so‘zni taniysan!`
          : `Sen ${met} ta so‘z bilan tanishding. ${known > 0 ? `${known} tasi butunlay o‘rganildi.` : "Ular ertaga ham isinishda qaytadi."}`;
  // Birinchi marta o‘tilgan mavzu sirli xatning navbatdagi bo‘lagini ochadi
  const bolak = test && passed && run.coins > 0 ? ochilganBolak(lang, lp) : 0;
  const xat = bolak ? lang.info.serial?.parts[bolak - 1] : undefined;
  const more = run.kind === "dars" && run.no + 1 < topic.lessons.length;
  return (
    <>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center" data-tugadi={test ? passed : true}>
        <Momiq mood="happy" worn={profile?.worn} className="w-40" />
        <h1 className="text-3xl font-extrabold text-balance">{test && !passed ? "Yaxshi urinish!" : "Barakalla!"}</h1>
        <p className="max-w-md text-xl font-medium text-balance">{text}</p>
        {xat && (
          <div className="flex w-full max-w-md items-center gap-3 rounded-3xl bg-white p-4 text-left" data-xat-bolak={bolak}>
            <img src={rasm(lang.info.serial!.rasm)} alt="" className="w-16" />
            <p className="min-w-0 flex-1 text-lg leading-snug">
              <span className="block text-base text-siyoh-och">
                {lang.info.serial!.title}, {bolak}-bo‘lak
              </span>
              <b lang={lang.code}>{xat[0]}</b>
              <span className="block text-base text-siyoh-och">{xat[1]}</span>
            </p>
          </div>
        )}
        {!joy && (
          <p className="flex items-center gap-2 rounded-3xl bg-ogoh px-6 py-3 text-2xl font-bold">
            <Coin size={32} />+{run.coins}
          </p>
        )}
      </div>
      <Bottom>
        {more && (
          <button type="button" data-keyingi className="tugma tugma--yaproq" onClick={() => onLeave(`${home}/${run.no + 2}`)}>
            {topic.lessons[run.no].story.length > 0 ? "Hikoyaning davomi" : "Keyingi dars"}
          </button>
        )}
        <button type="button" data-yopish className={`tugma ${more ? "tugma--oq" : ""}`} onClick={() => onLeave(joy ? `/til/${lang.code}/${joy.id}` : home)}>
          {joy ? "Shu mavzuni ochamiz" : "Darslarga qaytish"}
        </button>
      </Bottom>
    </>
  );
}
