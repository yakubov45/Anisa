"use client";
/** Faqat rus tilida: Rangli uylar (он, она, оно) va Qo‘shimcha poyezdi (maktabda = в школе) */
import { useMemo, type CSSProperties } from "react";
import { casesOf } from "@/lang/tasks";
import { seeded, shuffle } from "@/lib/rng";
import { stripStress } from "@/lib/text";
import { rasm } from "../qismlar";
import { Keyingi, OvozTugma, OyinVaraq, savol, SozRasm, useTanlov, type OyinProps } from "./Oyin";
import { GENDER } from "./parts";
import "./rus-oyin.css";

/* ---------- Rangli uylar ---------- */

const UYLAR = ["m", "f", "n"] as const;
type Uy = (typeof UYLAR)[number];
const OXIRI: Record<Uy, RegExp> = { m: /[^аяоеёь]$/, f: /[ая]$/, n: /[оеё]$/ };
const BELGI: Record<Uy, string> = { m: "Undosh harf bilan tugagan so‘z он uyida yashaydi.", f: "-а yoki -я bilan tugagan so‘z она uyida yashaydi.", n: "-о yoki -е bilan tugagan so‘z оно uyida yashaydi." };

export function HouseGame(p: OyinProps) {
  const { lang, task, tuzat, onNext } = p;
  const { bosildi, bitdi, tanla } = useTanlov(p);
  const w = lang.word(task.words[0]);
  const uy = w.g as Uy;
  // папа, такси, конь: oxirgi harfi boshqa uyni ko‘rsatadi yoki hech narsa demaydi
  const sabab = OXIRI[uy].test(stripStress(w.w)) ? BELGI[uy] : "Bu so‘z qoidadan tashqari. Uni uyi bilan birga eslab qol.";
  const s = bitdi
    ? { sarlavha: `${w.w} — ${GENDER[uy].he}`, izoh: sabab, til: lang.code }
    : bosildi || tuzat
      ? { sarlavha: "Oxirgi harfiga qara", izoh: sabab }
      : savol(p, "Bu so‘z qaysi uyda yashaydi?", "Oxirgi harfiga qarab top.");
  return (
    <>
      <div className="oyin-sahna" data-vidjet="uylar" data-eslatma={tuzat ? w.id : undefined}>
        <div className="uy-soz">
          {w.pic && <SozRasm of={w.pic} />}
          <b lang={lang.code}>{w.w}</b>
          <span>{w.uz}</span>
        </div>
        <div className="oyin-kartalar" style={{ "--ustun": 3 } as CSSProperties}>
          {UYLAR.map((g) => (
            <button
              key={g}
              type="button"
              data-variant={g === uy ? w.id : g}
              data-uy={g}
              data-esladim={tuzat && !bitdi && g === uy ? "" : undefined}
              data-holat={bitdi && g === uy ? "togri" : bosildi === g ? "bosildi" : undefined}
              className="oyin-karta uy"
              disabled={bitdi}
              onClick={() => tanla(g, g === uy, [w.id])}
            >
              <SozRasm of="🏠" />
              <span lang={lang.code}>{GENDER[g].he}</span>
            </button>
          ))}
        </div>
      </div>
      <OyinVaraq {...s} yon={<OvozTugma text={w.w} code={lang.code} auto />}>
        <Keyingi bitdi={bitdi} tuzat={tuzat} onNext={onNext} />
      </OyinVaraq>
    </>
  );
}

/* ---------- Qo‘shimcha poyezdi ---------- */

const HOL = [
  { savol: "qayerda?", izoh: "-da: so‘z oldiga в qo‘yiladi, oxiri ham o‘zgaradi." },
  { savol: "qayerga?", izoh: "-ga: so‘z oldida в turadi, oxiri esa -da dagidan boshqacha." },
  { savol: "qayerdan?", izoh: "-dan: so‘z oldiga из qo‘yiladi." },
];
/** maktabda -> maktab + da, bankka -> bank + ka */
const bol = (uz: string): [string, string] => {
  const [, asos, qoshimcha] = uz.match(/^(.*)(dan|da|ga|ka|qa)$/)!;
  return [asos, qoshimcha];
};

export function SuffixGame(p: OyinProps) {
  const { lang, task, tuzat, onNext } = p;
  const { bosildi, bitdi, tanla } = useTanlov(p);
  const w = lang.word(task.words[0]);
  const c = casesOf(lang, w.id)!;
  const hol = task.hol ?? 0;
  const vagonlar = useMemo(() => shuffle(seeded(w.id.length * 7 + hol), [0, 1, 2]), [w.id, hol]);
  const [asos, qoshimcha] = bol(c.uz[hol]);
  const xato = bosildi !== null && !bitdi ? Number(bosildi) : null;
  const s = bitdi
    ? { sarlavha: `${c.uz[hol]} = ${c.ru[hol]}`, izoh: HOL[hol].izoh }
    : xato !== null
      ? { sarlavha: `${c.ru[xato]} = ${c.uz[xato]}`, izoh: `Bizga ${c.uz[hol]} kerak: ${HOL[hol].savol}` }
      : tuzat
        ? { sarlavha: "Birga eslaymiz", izoh: HOL[hol].izoh }
        : savol(p, "Qaysi vagonni ulaymiz?", `${c.uz[hol]}: ${HOL[hol].savol}`);
  return (
    <>
      <div className="oyin-sahna" data-vidjet="qoshimcha" data-eslatma={tuzat ? w.id : undefined}>
        <div className="uy-soz">
          {w.pic && <SozRasm of={w.pic} />}
          <b>
            {asos}
            <mark>{qoshimcha}</mark>
          </b>
        </div>
        <div className="qosh-poyezd">
          <SozRasm of="🚂" />
          <span lang={lang.code} data-ulandi={bitdi ? "" : undefined}>
            {bitdi ? c.ru[hol] : "?"}
          </span>
        </div>
        <div className="oyin-kartalar" style={{ "--ustun": 1 } as CSSProperties}>
          {vagonlar.map((i) => (
            <button
              key={i}
              type="button"
              lang={lang.code}
              data-variant={i === hol ? w.id : `hol-${i}`}
              data-esladim={tuzat && !bitdi && i === hol ? "" : undefined}
              data-holat={bitdi && i === hol ? "togri" : bosildi === String(i) ? "bosildi" : undefined}
              className="oyin-karta vagon"
              disabled={bitdi}
              onClick={() => tanla(String(i), i === hol, [w.id])}
            >
              {c.ru[i]}
            </button>
          ))}
        </div>
      </div>
      <OyinVaraq {...s} yon={bitdi ? <OvozTugma text={c.ru[hol]} code={lang.code} auto /> : <img src={rasm("qoplon-oyla")} alt="" className="soz-rasm" />}>
        <Keyingi bitdi={bitdi} tuzat={tuzat} yozuv="Keyingi vagon" onNext={onNext} />
      </OyinVaraq>
    </>
  );
}
