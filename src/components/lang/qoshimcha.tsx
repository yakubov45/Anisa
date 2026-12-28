"use client";
/** Til orolidagi qo‘shimchalar: joy topish testi, sirli xat, kunlik kutilmagan narsa, hafta mavzusi, poyga yo‘li. Matnlari lang.json da. */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { hafta, haftaMavzusi, kunlik, ochilganBolak } from "@/lang/kun";
import type { Lang } from "@/lang/pack";
import { currentTopic, RACE } from "@/lang/run";
import type { Gap, LangProgress, Run } from "@/lang/types";
import { langActions, useProfile } from "@/lib/store";
import { KeyingiIkon, rasm } from "../qismlar";
import { OvozTugma, SozRasm } from "./Oyin";
import { pop } from "./parts";

interface Props {
  lang: Lang;
  lp: LangProgress;
}

/** Alohida manzili yo‘q o‘yinlar: dars avval boshlanadi, dars sahifasi uni o‘zi davom ettiradi */
export function useBoshlash(lang: Lang) {
  const router = useRouter();
  return (topicId: string, kind: Run["kind"], no = 0) => {
    pop();
    langActions.start(lang.code, topicId, kind, no);
    router.push(`/til/${lang.code}/${topicId}/takror`);
  };
}

const Ikkitilli = ({ gap: [matn, uz], lang }: { gap: Gap; lang: Lang }) => (
  <>
    <span lang={lang.code} className="block font-extrabold">
      {matn}
    </span>
    <span className="block text-[16px] text-siyoh-och">{uz}</span>
  </>
);

/* ---------- Boshlash joyi ---------- */

export function JoyKarta({ lang, lp }: Props) {
  const boshla = useBoshlash(lang);
  const birinchi = lang.topics[0].id;
  if (lp.start || lp.runs[birinchi] || Object.keys(lp.tests).length || Object.keys(lp.lessons).length || !lang.topics.some((t) => t.level === "A2")) return null;
  return (
    <section className="mavzu-karta qoshimcha">
      <div className="qoshimcha-bosh">
        <img src={rasm("qoplon-lupa")} alt="" />
        <div>
          <h2>{lang.info.name}ni bilasanmi?</h2>
          <p data-izoh>12 ta tez savol senga mos boshlash joyini topadi. Bilmasang, “Bilmayman” deysan.</p>
        </div>
      </div>
      <button type="button" data-joy className="tugma tugma--ikkinchi" onClick={() => boshla(birinchi, "joy")}>
        O‘zimni sinab ko‘raman
      </button>
    </section>
  );
}

/* ---------- Sirli xat ---------- */

export function XatKarta({ lang, lp }: Props) {
  const xat = lang.info.serial;
  if (!xat) return null;
  const n = ochilganBolak(lang, lp);
  const jami = xat.parts.length;
  return (
    <details className="mavzu-karta sozlar" data-xat={n}>
      <summary className="bosiladi">
        <img src={rasm(xat.rasm)} alt="" className="size-11 object-contain" />
        {xat.title}
        <span className="mavzu-son">
          {n} / {jami}
        </span>
        <KeyingiIkon />
      </summary>
      <div className="flex flex-col gap-3 pb-4">
        <div className="xat-yol" aria-hidden>
          <span style={{ transform: `scaleX(${n / jami})` }} />
        </div>
        <p className="mavzu-izoh">{xat.intro}</p>
        {n > 0 && (
          <ol className="xat-matn">
            {xat.parts.slice(0, n).map(([matn, uz], i) => (
              <li key={i}>
                <span lang={lang.code}>{matn}</span>
                <small>{uz}</small>
              </li>
            ))}
          </ol>
        )}
        <p className="mavzu-izoh">{n === jami ? xat.end : `${n + 1}-bo‘lak keyingi katta sinovdan keyin ochiladi.`}</p>
      </div>
    </details>
  );
}

/* ---------- Bugungi kutilmagan narsa ---------- */

const KUN = { topishmoq: "Bugungi topishmoq", hazil: "Bugungi hazil", mehmon: "Sirli mehmon keldi" };

export function KunKarta({ lang, day }: { lang: Lang; day: number }) {
  const katta = (useProfile()?.grade ?? 0) >= 5;
  const [ochiq, setOchiq] = useState(false);
  const s = kunlik(lang, day, katta);
  if (!s) return null;
  return (
    <section className="mavzu-karta qoshimcha" data-kunlik={s.t}>
      <div className="qoshimcha-bosh">
        {ochiq && s.pic ? <SozRasm of={s.pic} /> : <img src={rasm(s.t === "mehmon" ? "qoplon-salom" : "qoplon-oyla")} alt="" />}
        <div>
          <h2>{KUN[s.t]}</h2>
          <p data-izoh>{s.t === "hazil" ? "O‘qi va do‘stingga aytib ber." : "O‘ylab top, keyin javobini och."}</p>
        </div>
        <OvozTugma text={ochiq ? s.a[0] : s.q[0]} code={lang.code} kichik />
      </div>
      <p>
        <Ikkitilli gap={s.q} lang={lang} />
      </p>
      {ochiq ? (
        <p className="ogohlantirish rounded-[20px] bg-ogoh px-4 py-3">
          <Ikkitilli gap={s.a} lang={lang} />
        </p>
      ) : (
        <button type="button" data-javob className="tugma tugma--ikkinchi" onClick={() => (pop(), setOchiq(true))}>
          {s.t === "hazil" ? "Keyin-chi?" : "Javobini ochish"}
        </button>
      )}
    </section>
  );
}

/* ---------- Hafta mavzusi ---------- */

export const HAFTA_NOMI = (lang: Lang, no: number) => hafta(lang, no)?.title;

export function HaftaKarta({ lang, lp, day }: Props & { day: number }) {
  const boshla = useBoshlash(lang);
  const no = haftaMavzusi(lang, day);
  if (no === null) return null;
  const w = hafta(lang, no)!;
  const topic = currentTopic(lp, lang);
  const band = !!lp.runs[topic.id];
  return (
    <section className="mavzu-karta qoshimcha" data-hafta={w.id}>
      <div className="hafta-bezak" aria-hidden>
        {w.decor.map((d) => (
          <SozRasm key={d} of={d} />
        ))}
      </div>
      <div className="qoshimcha-bosh">
        <SozRasm of={w.pic} />
        <div>
          <h2>Hafta mavzusi: {w.title}</h2>
          <p data-izoh>{w.task}</p>
        </div>
      </div>
      <button type="button" data-hafta-oyin className="tugma tugma--ikkinchi" disabled={band} onClick={() => boshla(topic.id, "hafta", no)}>
        {band ? "Avval boshlangan darsni tugatamiz" : "Hafta o‘yini"}
      </button>
    </section>
  );
}

/* ---------- Poyga ---------- */

const MASHINA = ["🏎️", "🚙"];
export const OYINCHI = ["1-o‘yinchi", "2-o‘yinchi"];

/** Mashina vaqtga emas, to‘g‘ri javobga qarab yuradi */
export function PoygaYoli({ race, turn }: { race: [number, number]; turn: 0 | 1 }) {
  return (
    <div className="poyga" role="img" aria-label={`${OYINCHI[turn]} navbati. ${OYINCHI[0]}: ${race[0]} qadam, ${OYINCHI[1]}: ${race[1]} qadam`}>
      {race.map((n, i) => (
        <div key={i} className="poyga-yol" data-navbat={i === turn ? "" : undefined}>
          <b>{OYINCHI[i]}</b>
          <span>
            <span style={{ transform: `translateX(${(n / RACE.finish) * 100}%)` }}>
              <SozRasm of={MASHINA[i]} />
            </span>
          </span>
          <SozRasm of="🏁" />
        </div>
      ))}
    </div>
  );
}
