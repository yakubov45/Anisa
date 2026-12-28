"use client";
/**
 * Til o‘yinlari uchun bitta qolip (dizayn/html/BalonOyini.html): tepada munchoqlar, o‘rtada sahna, pastda savol va tugma.
 * O‘yin almashsa ham bu uch joy o‘zgarmaydi. Ko‘rinishi oyin.css da.
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Item } from "@/engine/session";
import type { Entry, Lang } from "@/lang/pack";
import type { LangTopic, Task } from "@/lang/types";
import { say, useVoice } from "@/lang/voice";
import { sfx } from "@/lib/sfx";
import { ORQAGA } from "../Ekran";
import { Munchoqlar, OvozIkon, rasm, rasmBor, Tanga, YopishIkon } from "../qismlar";
import { belgilar, Rasm, rasmUrl } from "../Rasm";
import "./oyin.css";

/** Qahramonning gapi emas, shu o‘yinning umumiy ma’lumoti */
export interface OyinProps {
  lang: Lang;
  topic: LangTopic;
  task: Task;
  /** Javob to‘g‘ri: "Keyingi" ochiladi */
  locked: boolean;
  /** Xato qilingan so‘z hozir tuzatilyapti (sahifa yangilansa ham shu holat qoladi) */
  tuzat: boolean;
  /** Joy topish testi: "Bilmayman" tugmasi bor, natija ko‘rsatilmaydi */
  joy?: boolean;
  onDone: (wrong: string[]) => void;
  onNext: () => void;
}

/* ---------- Rasm ---------- */

/** Dizayn papkasidagi buyumlar 3D to‘plamdagi o‘xshashidan ustun turadi */
const BUYUM: Record<string, string> = { "🪁": "varrak", "🚀": "raketa", "⭐": "yulduz", "🍎": "olma", "🍐": "nok", "🍒": "gilos", "🧣": "sharf", "🍬": "konfet", "🫖": "choynak", "🪙": "tanga", "✉️": "xat", "🧺": "savat" };

/** So‘zning rasmi. Fayli yo‘q bo‘lsa, joyi bo‘sh karta bo‘lib turadi */
export function SozRasm({ of, className = "" }: { of: string; className?: string }) {
  const list = belgilar(of);
  if (list.length === 1) {
    const nom = BUYUM[list[0]];
    return <img src={nom && rasmBor(nom) ? rasm(nom) : rasmUrl(list[0])} alt="" draggable={false} decoding="async" className={`soz-rasm ${className}`} />;
  }
  return (
    <span className={`soz-rasm flex items-center justify-center text-[2em] ${className}`}>
      <Rasm of={of} />
    </span>
  );
}

/* ---------- Topshiriq tili ---------- */

/** A1–A2: o‘zbekcha. B1 boshida o‘zbekcha savol ostida shu tildagisi, keyin aksincha. B2: shu tilda */
export function tilDarajasi(lang: Lang, topic: LangTopic): 0 | 1 | 2 {
  if (!lang.info.ui || topic.level === "A0" || topic.level === "A1" || topic.level === "A2") return 0;
  if (topic.level !== "B1") return 2;
  const b1 = lang.topics.filter((t) => t.level === "B1");
  return b1.indexOf(topic) < b1.length / 3 ? 1 : 2;
}
export function savol({ lang, topic }: Pick<OyinProps, "lang" | "topic">, sarlavha: string, izoh = ""): { sarlavha: string; izoh: string; til?: string } {
  const chet = lang.info.ui?.[sarlavha];
  const d = tilDarajasi(lang, topic);
  if (!d || !chet) return { sarlavha, izoh };
  return d === 1 ? { sarlavha, izoh: chet } : { sarlavha: chet, izoh: sarlavha, til: lang.code };
}

/** Bitta qisqa savol: yuqori darajada shu tilda, bo‘lmasa o‘zbekcha */
export const savolGapi = (p: Pick<OyinProps, "lang" | "topic">, uz: string): string => (tilDarajasi(p.lang, p.topic) ? (p.lang.info.ui?.[uz] ?? uz) : uz);

/* ---------- Ekran ---------- */

interface EkranProps {
  lang: Lang;
  topic: LangTopic;
  home: string;
  nom?: string;
  beads: ("first" | "fixed")[];
  /** Jami nechta topshiriq */
  soni: number;
  /** Munchoqlar o‘rnida turadigan narsa (poyga yo‘li) */
  yol?: ReactNode;
  children: ReactNode;
}

export function OyinEkrani({ lang, topic, home, nom, beads, soni, yol, children }: EkranProps) {
  const items = Array.from({ length: Math.max(soni, beads.length) }, (_, i) => ({ result: beads[i] ?? null }) as Item);
  // Bir qatorga 12 ta munchoq sig‘adi: ko‘p bo‘lsa, hozirgisi atrofidagilar turadi
  const dan = Math.max(0, Math.min(beads.length - 10, items.length - 12));
  return (
    <main className="oyin" data-fon={lang.code === "ru" ? "yalpiz" : "pushti"}>
      <div className="oyin-osmon" aria-hidden />
      <header className="oyin-tepa">
        <Link href={home} transitionTypes={ORQAGA} className="kichik-tugma bosiladi" aria-label="Darsdan chiqish">
          <YopishIkon />
        </Link>
        <div className="mashq-nom oyin-nom">
          <h2 className="text-[17px] leading-tight font-extrabold">{nom ?? topic.title}</h2>
          <p>
            {lang.info.name}, {topic.level}
          </p>
        </div>
        <Tanga />
        {yol ?? (
          <div className="contents" data-kop={items.length > 10 ? "" : undefined}>
            <Munchoqlar items={items.slice(dan, dan + 12)} index={beads.length - dan} />
          </div>
        )}
      </header>
      {children}
    </main>
  );
}

/** Katta pushti ovoz tugmasi. Ovozi yo‘q qurilmada ko‘rinmaydi */
export function OvozTugma({ text, code, auto, kichik }: { text: string; code: string; auto?: boolean; kichik?: boolean }) {
  const voice = useVoice(code);
  useEffect(() => {
    if (auto && voice === "yes") say(text, code);
  }, [auto, voice, text, code]);
  if (voice !== "yes") return null;
  return (
    <button type="button" data-ovoz data-kichik={kichik ? "" : undefined} className="oyin-ovoz bosiladi" aria-label="Yana eshitish" onClick={() => say(text, code)}>
      <OvozIkon />
    </button>
  );
}

interface VaraqProps {
  sarlavha: string;
  izoh?: string;
  /** Sarlavha tili o‘zbekcha bo‘lmasa */
  til?: string;
  /** Sarlavha oldidagi ovoz tugmasi yoki rasm */
  yon?: ReactNode;
  children?: ReactNode;
}
export function OyinVaraq({ sarlavha, izoh, til, yon, children }: VaraqProps) {
  return (
    <section className="oyin-varaq">
      <div className="oyin-gap" aria-live="polite">
        {yon}
        <div>
          <h1 data-savol lang={til} data-uzun={sarlavha.length > 24 ? "" : undefined}>
            {sarlavha}
          </h1>
          {izoh && <p>{izoh}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Doim joyida turadi, faqat javob to‘g‘ri bo‘lgach yashil bo‘lib ochiladi */
export function Keyingi({ bitdi, tuzat, yozuv = "Keyingi so‘z", onNext }: { bitdi: boolean; tuzat?: boolean; yozuv?: string; onNext: () => void }) {
  return (
    <button type="button" {...(bitdi ? { [tuzat ? "data-esladim" : "data-keyingi"]: "" } : {})} disabled={!bitdi} className="tugma tugma--yaproq" onClick={onNext}>
      {yozuv}
    </button>
  );
}

/**
 * Bitta to‘g‘ri javobli o‘yinlar uchun: birinchi xato darrov yoziladi (so‘z 3 savoldan keyin qaytadi),
 * lekin o‘yin to‘g‘risi topilmaguncha ochiq turadi.
 */
export function useTanlov({ locked, tuzat, onDone }: Pick<OyinProps, "locked" | "tuzat" | "onDone">) {
  const [bosildi, setBosildi] = useState<string | null>(null);
  const [topdi, setTopdi] = useState(false);
  return {
    bosildi,
    bitdi: locked || topdi,
    tanla(id: string, ok: boolean, xato: string[]) {
      setBosildi(id);
      if (!tuzat) return onDone(ok ? [] : xato);
      if (ok) setTopdi(true);
      sfx(ok ? "yay" : "hmm");
    },
  };
}

export const bosh = (s: string) => s && s[0].toUpperCase() + s.slice(1);
/** Eslab qolish uchun: kulgili bog‘lanish, bo‘lmasa misol gap */
export const eslatma = (e: Entry) => e.hook ?? `${e.ex.replaceAll("*", "")} ${e.exUz}`;
