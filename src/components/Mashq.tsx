"use client";
/**
 * Mashq ekrani (dizayn/html/MashqOyini.html, MashqKompyuter.html).
 * Qaysi holat ko‘rinishini engine/session.ts hal qiladi, bu yerda faqat ko‘rinish:
 *   ask = savol, explain = xato, redo = qadam, probe = birlik, retry = qayta, twin = egizak, right/fixed = togri.
 */
import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { preload } from "react-dom";
import { currentItem, type Session } from "@/engine/session";
import { GAP } from "@/lib/gaplar";
import { sfx } from "@/lib/sfx";
import { useProfile } from "@/lib/store";
import type { KeypadExtra, Mistake, Problem, Step, Topic, Visual } from "@/lib/types";
import { ORQAGA } from "./Ekran";
import { Klaviatura } from "./Keypad";
import { Kataklar, Munchoqlar, oraliq, rasm, Tanga, Tenglama, Varaq, YopishIkon, type KatakHolat } from "./qismlar";
import { eni, guruhla, Matn, Son } from "./Son";
import { Ovoz } from "./Speak";
import { Vidjet } from "./Vidjet";
import { Column, VisualView } from "./visuals";

const MAQTOV = ["Barakalla!", "Zo‘r topding!", "Qoyil!", "Juda to‘g‘ri!", "Ofarin!"];
const NONE: KeypadExtra[] = [];
const KOCHISH = 760;
/** Varaq ochilganda qahramon kechikib chiqmasligi uchun */
const OLDINDAN = ["olma", "onlik-quti", "qoplon-lupa", "qoplon-quvonch", "qoplon-oyla", "munchoq-kok", "munchoq-tilla"];

export const gaplar = (s: string) => s.match(/[^.!?]+[.!?]+/g)?.map((g) => g.trim()) ?? [s];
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

export function Maydon({ korgazma, savol, matn = savol, tenglama, past, maslahat, yopiq, jim }: MaydonProps) {
  const oqi = (useProfile()?.grade ?? 1) <= 2;
  return (
    <>
      <div className="mashq-chap">
        <div className="korgazma" inert={yopiq}>
          {korgazma}
        </div>
        <div className="maslahat" data-yashirin={yopiq ? "" : undefined}>
          <img src={rasm("qoplon-oyla")} alt="" width={136} height={162} />
          <div>
            <p>
              <Matn of={maslahat} />
            </p>
            {/* Kompyuterda savol yonida tugma yo‘q, shuning uchun savolni ham shu o‘qiydi */}
            <Ovoz text={`${matn} ${maslahat}`} kok />
          </div>
        </div>
      </div>
      <div className="mashq-ong">
        <div className="savol">
          <h2 data-savol data-uzun={savol.length > 50 ? 2 : savol.length > 24 ? 1 : undefined}>
            <Matn of={savol} />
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
    {matn && (
      <p className={children ? "shart" : "masala"} data-uzun={matn.length > 95 ? "" : undefined}>
        <Matn of={matn} />
      </p>
    )}
    {children}
  </div>
);
/** Faqat sonlardan iborat misolda ko‘rgazma yo‘q: o‘rnida o‘ylayotgan Qoplonvoy turadi */
const Oylayapti = () => <img src={rasm("qoplon-oyla")} alt="" width={136} height={162} className="oylayapti" />;
/** Uylar va savatlarning o‘z kartasi bor, qolgan rasm shart bilan bitta kartada turadi */
const tekis = (v: Visual) => v.t !== "blocks" && v.t !== "items";

/* ---------- Javob joyi ---------- */

const BELGI = /^[<=>]$/;
const TUGMA_BELGISI: [KeypadExtra, RegExp][] = [["minus", /−/], ["comma", /,/], ["frac", /\//], ["butun", / /], ["qoldiq", /q/]];
/** Qadamda faqat shu javobga kerakli tugmalar turadi: oddiy son so‘ralsa, kasr chizig‘i chalg‘itmaydi */
const kerakli = (javob: string): KeypadExtra[] => TUGMA_BELGISI.filter(([, re]) => re.test(javob)).map(([e]) => e);
/** Butun misolda mavzuning hamma belgisi turadi (minus javobni oshkor qilmasin). Faqat qoldiq so‘ralmasa, tugmasi ham yo‘q */
const mavzuniki = (keys: KeypadExtra[] = NONE, javob: string) => (javob.includes("q") || !keys.includes("qoldiq") ? keys : keys.filter((k) => k !== "qoldiq"));

interface JavobProps {
  parts: string[];
  value: string;
  /** To‘g‘ri javob: kataklarning turi va soni shundan olinadi */
  javob: string;
  extras?: KeypadExtra[];
  holat?: KatakHolat[];
  xato?: number[];
  /** Kataklar hali bo‘sh, ichida "?" */
  savol?: boolean;
}

/** Tenglama va ichidagi kataklar. Oddiy son raqamma-raqam, kasr va katta son bitta keng katakda yoziladi */
export function Javob({ parts, value, javob, extras = NONE, holat, xato, savol }: JavobProps) {
  const juft = javob.includes("q");
  // Uzun tenglamada ham bitta katak: 249 · 4 = 800 + □ + 36 yozuvi mayda bo‘lib ketmasin
  const uzun = parts.length > 7 && javob.length > 2;
  const keng = !juft && !savol && !BELGI.test(javob) && (extras.length > 0 || uzun || Math.max(javob.length, value.length) > 3 || /\D/.test(javob));
  return (
    <Tenglama parts={parts} javob={savol ? "?" : eni(value) > eni(javob) ? value : javob} xato={xato} keng={keng} juft={juft}>
      <Kataklar value={value} soni={savol ? 1 : javob.length} savol={savol} keng={keng} juft={juft} holat={holat} />
    </Tenglama>
  );
}
const yashil = (n: number): KatakHolat[] => Array.from({ length: n + 2 }, () => "togri");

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

function Misol({ p, yordamsiz, holat, bitdi, maslahat, extras: hammasi, onAnswer }: MisolProps) {
  const [value, setValue] = useState("");
  const extras = mavzuniki(hammasi, p.answer);
  const vidjet = yordamsiz ? undefined : p.interact;
  const variantlar = yordamsiz ? undefined : p.choices;
  const masala = p.expr.length === 1;
  const v = p.visual;
  // Uylar va savatlar butun joyni egallaydi: u yerda savol bo‘linmaydi
  const kartada = masala || (vidjet ? vidjet.t !== "take" : !v || tekis(v));
  const [shart, savol] = kartada ? savolBol(p.prompt, masala) : ["", p.prompt];
  const send = () => value && !bitdi && onAnswer(value);

  const olish = vidjet?.t === "take" && !bitdi;
  const javob = { value: bitdi ? value || p.answer : olish ? "" : value, holat: bitdi ? yashil(p.answer.length) : vidjet || variantlar ? [] : undefined };
  const belgili = BELGI.test(p.answer);
  const umumiy = {
    savol: holat && !masala ? holat : savol,
    matn: holat && !masala ? holat : p.prompt,
    maslahat,
    yopiq: bitdi,
    jim: bitdi,
    tenglama: p.column ? undefined : <Javob parts={p.expr} javob={p.answer} extras={extras} savol={olish} {...javob} />,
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
          <Column
            v={{ t: "column", a: Number(p.equation[0]), b: Number(p.equation[2]), op: p.equation[1] as "+" }}
            uzunlik={Math.max(p.answer.length, value.length)}
            kataklar={<Kataklar soni={p.answer.length} chapga {...javob} />}
          />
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
            <div className="variantlar" data-qisqa={variantlar.every((c) => c.length < 4) ? "" : undefined}>
              {variantlar.map((c) => (
                <button key={c} type="button" data-variant={c} aria-pressed={value === c} className="raqam bosiladi" onClick={() => setValue(c)}>
                  <Son of={c} />
                </button>
              ))}
            </div>
            <Tekshirish value={value} onClick={send} />
          </div>
        ) : (
          <Klaviatura
            value={value}
            onChange={setValue}
            onSubmit={send}
            extras={belgili || p.column ? NONE : extras}
            belgi={belgili}
            chapga={p.column}
            max={Math.max(3, p.answer.length + (extras.length ? 2 : 0), ...p.mistakes.map((m) => m.answer.length))}
            faol={!bitdi}
          />
        )
      }
    />
  );
}

/** Tepadagi eslatma: qadamlar qaysi misolniki ekani ko‘rinib tursin */
export const misolMatni = (p: Problem) => p.equation.reduce((s, x, i) => s + oraliq(p.equation[i - 1], x) + guruhla(x), "").replace("□", p.expr[0] === "x" ? "x" : "?").replace(/^(\d+ \+ )?(\d+) · x(?= [+−=])/, p.equation.length > 5 ? "$1$2x" : "$&");

/* ---------- Bitta qadam ---------- */

/** maslahat: kompyuterda qahramonning gapi. bitdi: javob to‘g‘ri, kataklar yashil turadi */
export function Qadam({ step, tries, maslahat = GAP.qadam, bitdi, onAnswer }: { step: Step; tries: number; maslahat?: string; bitdi?: boolean; onAnswer: (v: string) => void }) {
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
  const extras = kerakli(step.answer);
  const savol = erta ? GAP.erta(step.whole!) : tries >= 3 ? GAP.birga(step.answer) : tries > 0 ? step.hint : step.ask;
  return (
    <Maydon
      korgazma={<VisualView v={step.visual} javob={step.answer} />}
      savol={savol}
      maslahat={maslahat}
      yopiq={bitdi}
      jim={bitdi}
      tenglama={<Javob parts={step.expr ?? ["□"]} value={bitdi ? step.answer : value} javob={step.answer} extras={extras} holat={bitdi ? yashil(step.answer.length) : undefined} />}
      past={
        <Klaviatura
          value={value}
          onChange={setValue}
          onSubmit={send}
          extras={extras}
          belgi={BELGI.test(step.answer)}
          max={Math.max(3, step.answer.length + (extras.length ? 2 : 0), step.whole?.length ?? 0)}
          faol={!bitdi}
        />
      }
    />
  );
}

/* ---------- Xato joyi ---------- */

/** Bolaning javobi raqamma-raqam: xato raqam tilla, to‘g‘risi yashil. Bo‘linmaydigan javobda (kasr, belgi) butun katak */
function xatoJoyi(p: Problem, given: string, where: Visual | undefined, keng: boolean) {
  const teng = p.equation;
  const joy = teng.indexOf("□");
  const belgi = where?.t === "expr" && where.parts.length === teng.length ? (where.glow ?? []) : null;
  const belgilar = belgi?.filter((i) => i !== joy) ?? [];
  if (p.answer.includes("q")) {
    const [r, g] = [p.answer, given].map((s) => s.split("q"));
    return { g: given, holat: r.map((x, i): KatakHolat => (g[i] === x ? "togri" : "xato")), belgilar };
  }
  const n = Math.max(given.length, p.answer.length);
  if (keng || n > 3 || /\D/.test(p.answer + given)) return { g: given, holat: ["xato" as const], belgilar };
  const [g, r] = [given.padStart(n), p.answer.padStart(n)];
  const nuqta = where?.t === "column" && where.glow !== undefined ? n - 1 - where.glow : null;
  const holat = [...g].map((c, i): KatakHolat => {
    const aybdor = nuqta !== null ? i === nuqta : belgi ? belgi.includes(joy) : c !== r[i];
    return aybdor ? "xato" : c === r[i] ? "togri" : undefined;
  });
  return { g, holat, belgilar };
}

function Xato({ p, m, given, ket, extras: hammasi }: { p: Problem; m: Mistake; given: string; ket: boolean; extras?: KeypadExtra[] }) {
  const extras = mavzuniki(hammasi, p.answer);
  const qadamda = m.type.startsWith("qadam:");
  const { g, holat, belgilar } = xatoJoyi(p, given, qadamda ? undefined : m.where, extras.length > 0);
  return (
    <Maydon
      // Savolda uylar qanday tursa, shunday qoladi: qutilar joyidan siljimaydi
      korgazma={<VisualView v={m.visual} ket={ket} olmada={!qadamda} />}
      savol={ket ? GAP.quti : m.title}
      // Varaqda ovoz tugmasi yo‘q: o‘qishni bilmaydigan bola sababini ham shu yerdan eshitadi
      matn={ket ? GAP.quti : `${m.title} ${m.why}`}
      maslahat=""
      yopiq
      tenglama={<Javob parts={p.equation} value={g} javob={p.answer.includes("q") ? p.answer : g} extras={extras} holat={holat} xato={belgilar} />}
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
  const asli = qadamda && f.target.equation.some((x) => /\d/.test(x)) ? misolMatni(f.target) : "";
  const kichik = asli ? (asli.length > 17 ? asli : `Misol: ${asli}`) : item.review && !f ? "Eski tanish misol" : `${s.level}-daraja`;
  const maslahat = item.problem.action ?? topic.maslahat ?? GAP.maslahat;
  const misol = { extras: topicOf(item.problem.topic).keys, maslahat, onAnswer };

  let ish: ReactNode;
  if (!f) ish = <Misol key={kalit} p={item.problem} bitdi={bitdi} {...misol} />;
  else if (xato) ish = <Xato key={kalit} p={f.target} m={xato} given={f.given} ket={ket} extras={misol.extras} />;
  else if (yechim)
    ish = (
      <Maydon
        key={`${kalit}-${panel}`}
        korgazma={<VisualView v={yechim.visual} />}
        savol={yechim.ask}
        maslahat=""
        yopiq
        tenglama={<Javob parts={yechim.expr ?? ["□"]} value={yechim.answer} javob={yechim.answer} holat={yashil(yechim.answer.length)} />}
        past={<Klaviatura value="" onChange={() => {}} onSubmit={() => {}} faol={false} />}
      />
    );
  else if (f.stage === "easier") ish = <Misol key={kalit} p={f.easier!} yordamsiz holat={GAP.oson} {...misol} />;
  else if (f.stage === "retry") ish = <Misol key={kalit} p={f.target} yordamsiz holat={GAP.qayta} {...misol} />;
  else if (f.stage === "twin") ish = <Misol key={kalit} p={f.twin!} yordamsiz bitdi={bitdi} holat={GAP.egizak} {...misol} />;
  else ish = <Qadam key={kalit} step={f.stage === "redo" ? f.mistake!.redo : f.target.steps[f.step]} tries={f.tries} onAnswer={onAnswer} />;

  const xatoVaraq = !!yechim || (!!xato && !ket);
  return (
    <main className="mashq">
      <header className="mashq-tepa">
        <Link href={home} transitionTypes={ORQAGA} className="kichik-tugma kichik-tugma--chiqish bosiladi" aria-label="Darsdan chiqish">
          <YopishIkon />
        </Link>
        <div className="mashq-nom">
          <h1 style={{ "--harflar": topic.title.length } as CSSProperties}>{topic.title}</h1>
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
              {yechim ? <p>Sen kuzatib tur.</p> : izoh.length > 1 && (
                <p>
                  <Matn of={izoh.slice(0, -1).join(" ")} />
                </p>
              )}
            </div>
          </div>
          {!yechim && izoh.length > 0 && (
            <p className="ogohlantirish">
              <Matn of={izoh.at(-1)!} />
            </p>
          )}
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
                {s.reduceTo && (
                  <>
                    {" "}
                    Yanada qisqasi: <Son of={s.reduceTo} />
                  </>
                )}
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
