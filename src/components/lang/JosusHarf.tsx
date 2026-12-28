"use client";
/**
 * Josus ovi (dizayn/html/JosusHarf.html): ko‘cha yozuvidagi bitta harf ajratib ko‘rsatiladi, bola uning o‘qilishini topadi.
 * Ko‘rinishi josus-harf.css da, qolgan qismi umumiy o‘yin qolipidan (Oyin.tsx).
 */
import { useMemo, type CSSProperties } from "react";
import type { Lang } from "@/lang/pack";
import type { Task } from "@/lang/types";
import { seeded, shuffle } from "@/lib/rng";
import { stripStress } from "@/lib/text";
import { rasm } from "../qismlar";
import { bosh, Keyingi, OvozTugma, useTanlov, type OyinProps } from "./Oyin";
import "./josus-harf.css";

const TOVUSH: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "ye", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p",
  р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh", щ: "shsh", ы: "i", э: "e", ю: "yu", я: "ya",
};
/** Josus bo‘lmagan harflar ham shakli bilan aldashi mumkin */
const SHAKL: Record<string, string> = { г: "r", и: "n", п: "n", ф: "q", ц: "u", ч: "y", ш: "w", ы: "b", я: "r" };

/** Е so‘z boshida "ye", undoshdan keyin "e" */
const tovush = (yozuv: string, i: number) => {
  const h = yozuv[i].toLowerCase();
  return h === "е" && i > 0 ? "e" : (TOVUSH[h] ?? h);
};

export interface JosusSavoli {
  harf: string;
  /** Yozuvda shu harf turgan joylar */
  joylar: number[];
  togri: string;
  oxshash: string;
  variantlar: string[];
  /** Lotinchada nimaga o‘xshaydi; josus bo‘lmasa, null */
  lotin: string | null;
  /** met-r-o */
  bolingan: string;
  /** Shu harf bor tanish so‘zlar */
  misollar: string[];
}

export function josusSavoli(lang: Lang, task: Task): JosusSavoli {
  const yozuv = task.sign!.s;
  const josuslar = lang.info.spies ?? {};
  const harflar = [...yozuv];
  const ozi = task.words[0].startsWith("harf:") ? task.words[0].slice(5).toUpperCase() : "";
  // Avval so‘ralayotgan harf, bo‘lmasa yozuvdagi haqiqiy josus (Е har doim ham aldamaydi, shuning uchun oxirida)
  const harf = (harflar.includes(ozi) && ozi) || harflar.find((h) => h in josuslar && h !== "Е") || harflar.find((h) => h in josuslar) || harflar[0];
  const joylar = harflar.flatMap((h, i) => (h === harf ? [i] : []));
  const [joy] = joylar;
  const togri = tovush(yozuv, joy);
  const lotin = josuslar[harf] ?? null;
  const rng = seeded([...`${yozuv}${harf}`].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7));
  const boshqa = shuffle(rng, ["v", "n", "r", "s", "u", "t", "k", "m"]);
  const e = harf === "Е";
  const shakli = e ? (togri === "e" ? "ye" : "e") : (lotin?.toLowerCase() ?? SHAKL[harf.toLowerCase()]);
  const oxshash = shakli && shakli !== togri ? shakli : boshqa.find((b) => b !== togri)!;
  const uchinchi = boshqa.find((b) => b !== togri && b !== oxshash)!;
  const qism = (a: number, b?: number) => harflar.slice(a, b).map((_, i) => tovush(yozuv, a + i)).join("");
  const kichik = harf.toLowerCase();
  const tanish = lang.topics.filter((t) => t.kind === "starter").flatMap((t) => t.lessons.flatMap((l) => l.words.map((w) => stripStress(w.w))));
  return {
    harf,
    joylar,
    togri,
    oxshash,
    variantlar: shuffle(rng, [togri, oxshash, uchinchi]),
    lotin,
    bolingan: [qism(0, joy), togri, qism(joy + 1)].filter(Boolean).join("-"),
    // "е" boshqa so‘zlarda boshqacha o‘qilishi mumkin: faqat undoshdan keyingilari olinadi
    misollar: tanish.filter((s) => s !== yozuv.toLowerCase() && (e ? /[бвгджзклмнпрстфхцчшщ]е/.test(s) && !s.startsWith("е") : s.includes(kichik))).sort((a, b) => a.length - b.length).slice(0, 3),
  };
}

export function JosusHarf(p: OyinProps) {
  const { lang, task, onNext } = p;
  const sign = task.sign!;
  const { bosildi, bitdi, tanla } = useTanlov(p);
  const s = useMemo(() => josusSavoli(lang, task), [lang, task]);
  const harf = <span lang={lang.code}>{s.harf}</span>;
  const xato = bosildi !== null && bosildi !== s.togri;

  const pufak = () => {
    if (bitdi)
      return (
        <>
          Yozuvda <b>{sign.read}</b> deyilgan. Bu {sign.uz}.
        </>
      );
    if (s.harf === "Е")
      return (
        <>
          Bu harf so‘z boshida <b>ye</b> bo‘ladi. Bu yerda-chi?
        </>
      );
    if (s.lotin)
      return (
        <>
          Bu harf lotincha <b>{s.lotin}</b> ga o‘xshaydi. Lekin u josus!
        </>
      );
    return "АКМОТХ".includes(s.harf) ? <>Bu do‘st harf. U lotinchadagidek o‘qiladi.</> : <>Bu yangi harf. Tovushini eslab ko‘r.</>;
  };
  const izoh = () => {
    if (bitdi)
      return (
        <>
          Topding! {harf} = {s.togri}
          {s.misollar.length > 0 && (
            <>
              : <span lang={lang.code}>{s.misollar.join(", ")}</span>
            </>
          )}
          .
        </>
      );
    if (xato || p.tuzat)
      return (
        <>
          Shakliga aldanma. {bosh(sign.read)} so‘zini aytib ko‘r: {s.bolingan}.
        </>
      );
    return "Yozuvni ovoz chiqarib o‘qib ko‘r.";
  };

  return (
    <>
      <div className="oyin-sahna josus-sahna" data-vidjet="josus">
        <div className="josus-yozuv" lang={lang.code} role="img" aria-label={sign.s} style={{ "--soni": [...sign.s].length } as CSSProperties}>
          {[...sign.s].map((h, i) => (
            <span key={i} data-harf-josus={s.joylar.includes(i) ? "" : undefined}>
              {h}
            </span>
          ))}
        </div>
        <div className="josus-gap">
          <img src={rasm("qoplon-lupa")} alt="Qoplonvoy lupa bilan harfni ko‘ryapti" width={160} height={182} />
          <p>{pufak()}</p>
        </div>
      </div>
      <section className="oyin-varaq josus-varaq" data-eslatma={p.tuzat ? task.words[0] : undefined}>
        <h1 data-savol>
          {harf} qanday o‘qiladi?
        </h1>
        <div className="josus-javoblar">
          {s.variantlar.map((v) => (
            <button
              key={v}
              type="button"
              className="bosiladi"
              // Butun yozuvning to‘g‘ri va xato o‘qilishi: sinov dasturi shu nomlar bilan topadi
              data-variant={v === s.togri ? sign.read : v === s.oxshash ? sign.fake : v}
              data-esladim={p.tuzat && !bitdi && v === s.togri ? "" : undefined}
              data-holat={bitdi ? (v === s.togri ? "togri" : undefined) : bosildi === v ? "bosildi" : undefined}
              disabled={bitdi}
              onClick={() => tanla(v, v === s.togri, [...task.words])}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="josus-izoh" aria-live="polite">
          <p>{izoh()}</p>
          {bitdi && <OvozTugma text={sign.s.toLowerCase()} code={lang.code} auto kichik />}
        </div>
        <Keyingi bitdi={bitdi} tuzat={p.tuzat} yozuv="Keyingi harf" onNext={onNext} />
      </section>
    </>
  );
}
