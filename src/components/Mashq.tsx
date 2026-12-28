"use client";
/**
 * Mashq ekrani (dizayn/html/MashqOyini.html, MashqKompyuter.html).
 * Qaysi holat ko‘rinishini engine/session.ts hal qiladi, bu yerda faqat ko‘rinish:
 *   ask = savol, explain = xato, redo = qadam, probe = birlik, retry = qayta, twin = egizak, right/fixed = togri.
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { preload } from "react-dom";
import { currentItem, type Session } from "@/engine/session";
import { GAP } from "@/lib/gaplar";
import { sfx } from "@/lib/sfx";
import { useProfile } from "@/lib/store";
import type { KeypadExtra, Mistake, Problem, Step, Topic, Visual } from "@/lib/types";
import { ORQAGA } from "./Ekran";
import { Klaviatura } from "./Keypad";
import { Kataklar, Munchoqlar, rasm, Tanga, Tenglama, Varaq, YopishIkon, type KatakHolat } from "./qismlar";
import { Ovoz } from "./Speak";
import { Vidjet } from "./Vidjet";
import { Column, VisualView } from "./visuals";

const MAQTOV = ["Barakalla!", "Zo‘r topding!", "Qoyil!", "Juda to‘g‘ri!", "Ofarin!"];
const NONE: KeypadExtra[] = [];
const KOCHISH = 760;
/** Varaq ochilganda qahramon kechikib chiqmasligi uchun */
const OLDINDAN = ["olma", "onlik-quti", "qoplon-lupa", "qoplon-quvonch", "qoplon-oyla", "munchoq-kok", "munchoq-tilla"];

const gaplar = (s: string) => s.match(/[^.!?]+[.!?]+/g)?.map((g) => g.trim()) ?? [s];
/** Uzun shart ko‘rgazma ustiga chiqadi, savolning o‘zi tenglama tepasida qoladi */
const savolBol = (s: string, doim: boolean): [string, string] => {
  const g = gaplar(s);
  return g.length < 2 || (!doim && s.length <= 48) ? ["", s] : [g.slice(0, -1).join(" "), g.at(-1)!];
};

/* ---------- Umumiy joylashuv ---------- */

interface MaydonProps {
  korgazma: ReactNode;
  savol: string;
  /** Ovoz chiqarib o‘qiladigan to‘liq matn */
  matn?: string;
  tenglama?: ReactNode;
  past?: ReactNode;
  maslahat: string;
  /** Varaq ochiq: pastdagi tugmalar bosilmaydi */
  yopiq?: boolean;
  /** O‘zi ovoz chiqarib o‘qimaydi */
  jim?: boolean;
}

function Maydon({ korgazma, savol, matn = savol, tenglama, past, maslahat, yopiq, jim }: MaydonProps) {
  const oqi = (useProfile()?.grade ?? 1) <= 2;
  return (
    <>
      <div className="min-w-0">
        <div className="korgazma" inert={yopiq}>
          {korgazma}
        </div>
        <div className="maslahat" data-yashirin={yopiq ? "" : undefined}>
          <img src={rasm("qoplon-oyla")} alt="" width={136} height={162} />
          <div>
            <p>{maslahat}</p>
            {/* Kompyuterda savol yonida tugma yo‘q, shuning uchun savolni ham shu o‘qiydi */}
            <Ovoz text={`${matn} ${maslahat}`} kok />
          </div>
        </div>
      </div>
      <div className="mashq-ong">
        <div className="savol">
          <h2 data-savol data-uzun={savol.length > 50 ? 2 : savol.length > 26 ? 1 : undefined}>
            {savol}
          </h2>
          <Ovoz text={matn} auto={oqi && !jim} />
        </div>
        {tenglama ?? <div className="tenglama" />}
        <div className="mashq-past" inert={yopiq}>
          {past}
        </div>
      </div>
    </>
  );
}

/** Matn va ko‘rgazma: uzun shart yoki masala matni rasm tepasida turadi */
const Kartada = ({ matn, belgi, children }: { matn?: string; belgi?: string; children?: ReactNode }) => (
  <div className="karta-oq">
    {belgi && <p className="shart">{belgi}</p>}
    {matn && <p className={children ? "shart" : "masala"}>{matn}</p>}
    {children}
  </div>
);
/** Faqat sonlardan iborat misolda ko‘rgazma yo‘q: o‘rnida o‘ylayotgan Qoplonvoy turadi */
const Oylayapti = () => <img src={rasm("qoplon-oyla")} alt="" width={136} height={162} className="oylayapti" />;
const tekis = (v: Visual) => v.t === "line" || v.t === "bar";

const Tekshirish = ({ value, onClick }: { value: string; onClick: () => void }) => (
  <button type="button" data-tayyor className="tugma flex-1" disabled={!value} onClick={onClick}>
    Tekshirish
  </button>
);

/* ---------- Butun misol ---------- */

interface MisolProps {
  p: Problem;
  /** Xato ustida ishlash: variant va vidjet yo‘q, javobni bola o‘zi yozadi */
  yordamsiz?: boolean;
  /** Holat gapi: "Yana bitta shunday misol" */
  holat?: string;
  bitdi?: boolean;
  maslahat: string;
  extras?: KeypadExtra[];
  onAnswer: (v: string) => void;
}

function Misol({ p, yordamsiz, holat, bitdi, maslahat, extras = NONE, onAnswer }: MisolProps) {
  const [value, setValue] = useState("");
  const vidjet = yordamsiz ? undefined : p.interact;
  const variantlar = yordamsiz ? undefined : p.choices;
  const masala = p.expr.length === 1;
  const v = p.visual;
  // Uylar va savatlar butun joyni egallaydi: u yerda savol bo‘linmaydi
  const kartada = masala || (vidjet ? vidjet.t !== "take" : !v || tekis(v));
  const [shart, savol] = kartada ? savolBol(p.prompt, masala) : ["", p.prompt];
  const send = () => value && !bitdi && onAnswer(value);

  const olish = vidjet?.t === "take" && !bitdi;
  const kataklar = (
    <Kataklar
      value={bitdi ? value || p.answer : olish ? "" : value}
      soni={olish ? 1 : p.answer.length}
      savol={olish}
      keng={extras.length > 0}
      holat={bitdi ? [...p.answer, "", ""].map(() => "togri" as const) : vidjet || variantlar ? [] : undefined}
    />
  );
  const uzunlik = olish ? 1 : Math.max(p.answer.length, value.length);
  const umumiy = {
    savol: holat && !masala ? holat : savol,
    matn: holat && !masala ? holat : p.prompt,
    maslahat,
    yopiq: bitdi,
    jim: bitdi,
    tenglama: p.column ? undefined : (
      <Tenglama parts={p.expr} uzunlik={uzunlik}>
        {kataklar}
      </Tenglama>
    ),
  };
  const belgi = masala ? holat : undefined;

  if (vidjet)
    return (
      <Vidjet it={vidjet} shart={shart} onChange={setValue}>
        {(tepa, past, yon) => (
          <Maydon
            {...umumiy}
            korgazma={tepa}
            past={
              <div className="vidjet-past">
                {p.action && <p>{p.action}</p>}
                {past}
                <div className="flex gap-2">
                  {yon}
                  <Tekshirish value={value} onClick={send} />
                </div>
              </div>
            }
          />
        )}
      </Vidjet>
    );
  return (
    <Maydon
      {...umumiy}
      korgazma={
        p.column ? (
          <div className="grid">
            <Column v={{ t: "column", a: Number(p.equation[0]), b: Number(p.equation[2]), op: "−" }} kataklar={kataklar} />
          </div>
        ) : v && !shart ? (
          <VisualView v={v} olmada />
        ) : !v && !shart && !belgi ? (
          <Oylayapti />
        ) : (
          <Kartada matn={shart} belgi={belgi}>
            {v && <VisualView v={v} />}
          </Kartada>
        )
      }
      past={
        variantlar ? (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              {variantlar.map((c) => (
                <button key={c} type="button" data-variant={c} aria-pressed={value === c} className="raqam bosiladi" onClick={() => setValue(c)}>
                  {c}
                </button>
              ))}
            </div>
            <Tekshirish value={value} onClick={send} />
          </div>
        ) : (
          <Klaviatura value={value} onChange={setValue} onSubmit={send} extras={extras} max={extras.length ? undefined : 3} faol={!bitdi} />
        )
      }
    />
  );
}

/* ---------- Bitta qadam ---------- */

function Qadam({ step, tries, extras = NONE, onAnswer }: { step: Step; tries: number; extras?: KeypadExtra[]; onAnswer: (v: string) => void }) {
  const [value, setValue] = useState("");
  const [erta, setErta] = useState(false);
  const send = () => {
    const butun = value === step.whole && value !== step.answer;
    setErta(butun);
    setValue("");
    // Butun javob yozildi: xato sanalmaydi, lekin qadam ham o‘tmaydi
    if (butun) return sfx("pop");
    onAnswer(value);
  };
  const savol = erta ? GAP.erta(step.whole!) : tries >= 3 ? GAP.birga(step.answer) : tries > 0 ? step.hint : step.ask;
  return (
    <Maydon
      korgazma={<VisualView v={step.visual} javob={step.answer} />}
      savol={savol}
      maslahat={GAP.qadam}
      tenglama={
        <Tenglama parts={step.expr ?? ["□"]} uzunlik={Math.max(step.answer.length, value.length)}>
          <Kataklar value={value} soni={step.answer.length} keng={extras.length > 0} />
        </Tenglama>
      }
      past={<Klaviatura value={value} onChange={setValue} onSubmit={send} extras={extras} max={extras.length ? undefined : 3} />}
    />
  );
}

/* ---------- Xato joyi ---------- */

/** Bolaning javobi raqamma-raqam: xato raqam tilla, to‘g‘risi yashil */
function xatoJoyi(p: Problem, given: string, where?: Visual) {
  const n = Math.max(given.length, p.answer.length);
  const [g, r] = [given.padStart(n), p.answer.padStart(n)];
  const teng = p.equation;
  const joy = teng.indexOf("□");
  const nuqta = where?.t === "column" && where.glow !== undefined ? n - 1 - where.glow : null;
  const belgi = where?.t === "expr" ? (where.glow ?? []) : null;
  const holat = [...g].map((c, i): KatakHolat => {
    const aybdor = nuqta !== null ? i === nuqta : belgi ? belgi.includes(joy) : c !== r[i];
    return aybdor ? "xato" : c === r[i] ? "togri" : undefined;
  });
  return { g, holat, belgilar: belgi?.filter((i) => i !== joy) ?? [] };
}

function Xato({ p, m, given, ket }: { p: Problem; m: Mistake; given: string; ket: boolean }) {
  const qadamda = m.type.startsWith("qadam:");
  const { g, holat, belgilar } = xatoJoyi(p, given, qadamda ? undefined : m.where);
  return (
    <Maydon
      // Savolda uylar qanday tursa, shunday qoladi: qutilar joyidan siljimaydi
      korgazma={<VisualView v={m.visual} ket={ket} olmada={!qadamda} />}
      savol={ket ? GAP.quti : m.title}
      // Varaqda ovoz tugmasi yo‘q: o‘qishni bilmaydigan bola sababini ham shu yerdan eshitadi
      matn={ket ? GAP.quti : `${m.title} ${m.why}`}
      maslahat=""
      yopiq
      tenglama={
        <Tenglama parts={p.equation} xato={belgilar} uzunlik={g.length}>
          <Kataklar value={g} soni={g.length} holat={holat} />
        </Tenglama>
      }
      past={<Klaviatura value="" onChange={() => {}} onSubmit={() => {}} faol={false} />}
    />
  );
}

/* ---------- Ekran ---------- */

export interface MashqProps {
  s: Session;
  topic: Topic;
  coins: number;
  /** Chiqish manzili */
  home: string;
  topicOf: (id: string) => Topic;
  onAnswer: (v: string) => void;
  onProceed: () => void;
  onNext: () => void;
}

export function Mashq({ s, topic, coins, home, topicOf, onAnswer, onProceed, onNext }: MashqProps) {
  const item = currentItem(s);
  const f = s.phase === "ask" || s.phase === "right" ? null : s.fix;
  const bitdi = s.phase === "right" || s.phase === "fixed";
  // Javobdan keyin ekran almashmaydi: faqat kataklar yashil bo‘ladi va varaq chiqadi
  const kalit = f ? `${s.index}-${f.stage}-${f.errors}-${f.step}-${f.stage === "twin" ? f.twin?.key : ""}` : `${s.index}`;
  const [panel, setPanel] = useState(0);
  const [ket, setKet] = useState(false);
  useEffect(() => {
    setPanel(0);
    setKet(false);
    window.scrollTo(0, 0);
  }, [kalit]);
  useEffect(() => {
    if (!ket) return;
    const tinch = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setTimeout(onProceed, tinch ? 0 : KOCHISH);
    return () => clearTimeout(id);
    // onProceed har chizishda yangi, lekin ishi bitta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ket]);

  for (const nom of OLDINDAN) preload(rasm(nom), { as: "image" });
  const xato = f?.stage === "explain" ? f.mistake : null;
  const yechim = f?.stage === "solution" ? f.target.steps[Math.min(panel, f.target.steps.length - 1)] : null;
  const oxirgi = !!f && panel >= f.target.steps.length - 1;
  const kochadi = xato?.visual.t === "blocks" && !!xato.visual.split;
  const izoh = xato ? gaplar(xato.why) : [];

  const qadamda = f?.stage === "redo" || f?.stage === "probe" || f?.stage === "steps" || f?.stage === "solution";
  const kichik = qadamda ? `Misol: ${f.target.equation.join(" ").replace("□", "?")}` : item.review && !f ? "Eski tanish misol" : `${s.level}-daraja`;
  const maslahat = item.problem.action ?? topic.maslahat ?? GAP.maslahat;
  const misol = { extras: topicOf(item.problem.topic).keys, maslahat, onAnswer };

  let ish: ReactNode;
  if (!f) ish = <Misol key={kalit} p={item.problem} bitdi={bitdi} {...misol} />;
  else if (xato) ish = <Xato key={kalit} p={f.target} m={xato} given={f.given} ket={ket} />;
  else if (yechim)
    ish = (
      <Maydon
        key={`${kalit}-${panel}`}
        korgazma={<VisualView v={yechim.visual} />}
        savol={yechim.ask}
        maslahat=""
        yopiq
        tenglama={
          <Tenglama parts={yechim.expr ?? ["□"]} uzunlik={yechim.answer.length}>
            <Kataklar value={yechim.answer} soni={yechim.answer.length} holat={[...yechim.answer].map(() => "togri")} />
          </Tenglama>
        }
        past={<Klaviatura value="" onChange={() => {}} onSubmit={() => {}} faol={false} />}
      />
    );
  else if (f.stage === "easier") ish = <Misol key={kalit} p={f.easier!} yordamsiz holat={GAP.oson} {...misol} />;
  else if (f.stage === "retry") ish = <Misol key={kalit} p={f.target} yordamsiz holat={GAP.qayta} {...misol} />;
  else if (f.stage === "twin") ish = <Misol key={kalit} p={f.twin!} yordamsiz bitdi={bitdi} holat={GAP.egizak} {...misol} />;
  else ish = <Qadam key={kalit} step={f.stage === "redo" ? f.mistake!.redo : f.target.steps[f.step]} tries={f.tries} extras={misol.extras} onAnswer={onAnswer} />;

  const xatoVaraq = !!yechim || (!!xato && !ket);
  return (
    <main className="mashq">
      <header className="mashq-tepa">
        <Link href={home} transitionTypes={ORQAGA} className="kichik-tugma kichik-tugma--chiqish bosiladi" aria-label="Darsdan chiqish">
          <YopishIkon />
        </Link>
        <div className="mashq-nom">
          <h1>{topic.title}</h1>
          <p>{kichik}</p>
        </div>
        <Munchoqlar items={s.items} index={s.index} />
        <Tanga />
      </header>
      <div className="mashq-ish">
        {ish}
        <Varaq ochiq={xatoVaraq} data-xato={xato?.type}>
          <div className="varaq-bosh">
            <div className="varaq-rasm">
              <img src={rasm(yechim ? "qoplon-korsat" : "qoplon-lupa")} alt="" width={132} height={150} />
            </div>
            <div className="min-w-0 flex-1">
              <h2>{yechim ? "Bu safar men yechaman." : "Qani, birga ko‘ramiz!"}</h2>
              {yechim ? <p>Sen kuzatib tur.</p> : izoh.length > 1 && <p>{izoh.slice(0, -1).join(" ")}</p>}
            </div>
          </div>
          {!yechim && <p className="ogohlantirish">{izoh.at(-1)}</p>}
          <button type="button" data-davom className="tugma" onClick={() => (yechim ? (oxirgi ? onProceed() : setPanel(panel + 1)) : kochadi ? setKet(true) : onProceed())}>
            {yechim ? (oxirgi ? "Osonroq misolni yechaman" : "Keyingi qadam") : kochadi ? "Birliklar uyiga olib boraman" : "Tushundim, o‘zim qilaman"}
          </button>
        </Varaq>
        <Varaq ochiq={bitdi} togri>
          <div className="varaq-bosh">
            <div className="varaq-rasm">
              <img src={rasm("qoplon-quvonch")} alt="" width={132} height={142} />
            </div>
            <div className="min-w-0 flex-1">
              <h2>{s.phase === "fixed" ? "Tushunding!" : MAQTOV[s.index % MAQTOV.length]}</h2>
              <p>
                {s.phase === "fixed" ? "Xatoni o‘zing topib, o‘zing tuzatding." : "Birinchi urinishda topding."}
                {s.reduceTo && ` Yanada qisqasi: ${s.reduceTo}`}
              </p>
            </div>
          </div>
          <div className="yorliqlar">
            <span className="yorliq">
              <img src={rasm("tanga")} alt="" width={28} height={30} />+{coins} tanga
            </span>
            {s.phase === "fixed" && (
              <span className="yorliq">
                <img src={rasm("munchoq-tilla")} alt="" width={31} height={30} />
                Tilla munchoq
              </span>
            )}
          </div>
          <button type="button" data-keyingi className="tugma tugma--yaproq" onClick={onNext}>
            {s.index + 1 < s.items.length ? "Keyingi misol" : "Natijamni ko‘raman"}
          </button>
        </Varaq>
      </div>
    </main>
  );
}
