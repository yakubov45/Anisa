"use client";
import { motion } from "framer-motion";
import { useEffect, useId, useState, type CSSProperties } from "react";
import { BUYUM_RASMI } from "@/lib/buyum";
import { onli as onliYoz } from "@/lib/mavzu";
import type { ItemKind, Oq, Visual } from "@/lib/types";
import { sfx } from "@/lib/sfx";
import { Burchak, Guruh, Kasrlar, Katak, Lenta, Tarozi, Termo, ToplamRasm, Xona, Yozuv, Yuza } from "./chizma";
import { rasm, rasmBor, Uylar } from "./qismlar";
import { Rasm, rasmUrl } from "./Rasm";
import { eni, Matn, Son } from "./Son";

type Of<K extends Visual["t"]> = Extract<Visual, { t: K }>;

/* ---------- Buyumlar ---------- */

export function Buyum({ kind, xira, son = 0, i }: { kind: ItemKind; xira?: boolean; son?: number; i?: number }) {
  const nom = BUYUM_RASMI[kind];
  return (
    <span className="buyum" data-i={i}>
      <span className="buyum" data-xira={xira ? "" : undefined}>
        {rasmBor(nom) ? <img src={rasm(nom)} alt="" width={44} height={44} draggable={false} data-shar={kind === "shar" ? "" : undefined} /> : <span className="rasm-yoq" />}
      </span>
      {son > 0 && <span className="buyum-son">{son}</span>}
    </span>
  );
}

/** Bir qatorda nechta narsa: 4 ta — ikkitadan, 6 ta — uchtadan, 10 ta — beshtadan. Shunday sanash oson */
const qatorda = (n: number) => (n <= 3 ? Math.max(1, n) : n === 4 ? 2 : n <= 6 || n === 9 ? 3 : n <= 8 ? 4 : 5);

/** Narsalar savat ustida to‘planib turadi. katta: yonidagi savatdagi soni ham hisobga olinadi, shunda narsalar bir xil kattalikda chiqadi. yigiladi: bola solib boradi, joylar siljimaydi */
export const Savat = ({ n, katta = n, nur, shart, yigiladi, children }: { n: number; katta?: number; nur?: boolean; shart?: string; yigiladi?: boolean; children?: React.ReactNode }) => (
  <div className="savat" data-nur={nur ? "" : undefined}>
    {shart && <p className="shart">{shart}</p>}
    <div className="savat-ichi">
      <div
        className="savat-uyum"
        data-yigiladi={yigiladi ? "" : undefined}
        style={{ "--ustun": qatorda(n), "--eng-ustun": Math.max(2, qatorda(katta)), "--eng-qator": Math.ceil(katta / qatorda(katta)) } as React.CSSProperties}
      >
        {children}
      </div>
    </div>
    {rasmBor("savat") ? <img src={rasm("savat")} alt="" width={384} height={144} className="savat-rasm" /> : <span className="savat-joy" />}
  </div>
);

function Items({ v }: { v: Of<"items"> }) {
  const [merged, setMerged] = useState(false);
  const [tapped, setTapped] = useState<number[]>([]);
  const [sanoq, setSanoq] = useState(0);
  const total = v.groups.reduce((n, g) => n + g.n, 0);
  useEffect(() => {
    if (!v.merge) return;
    const id = setTimeout(() => setMerged(true), 900);
    return () => clearTimeout(id);
  }, [v.merge]);
  useEffect(() => {
    if (!v.count || sanoq >= total) return;
    const id = setTimeout(() => setSanoq(sanoq + 1), sanoq ? 450 : 1500);
    return () => clearTimeout(id);
  }, [v.count, sanoq, total]);

  // Belgi faqat shu rasm ichida yagona: bo‘lmasa, mevalar oldingi misoldan uchib keladi
  const oila = useId();
  const katta = Math.max(...v.groups.map((g) => g.n));
  let at = 0;
  const cells = v.groups.flatMap((g, gi) => Array.from({ length: g.n }, () => ({ i: at++, gi, ghost: g.ghost })));
  const cell = (c: (typeof cells)[number]) => (
    <motion.span key={c.i} layoutId={`${oila}${c.i}`} transition={{ type: "spring", duration: 0.5, bounce: 0.2 }}>
      <Buyum kind={v.item} i={c.i} xira={c.ghost} son={v.count ? (c.i < sanoq ? c.i + 1 : 0) : tapped.indexOf(c.i) + 1} />
    </motion.span>
  );
  /** Buyumning o‘ziga tegsa, o‘sha sanaladi. Yoniga tegsa, navbatdagisi: kichik barmoq adashmasin */
  const sana = (e: React.MouseEvent, own: typeof cells) => {
    const teg = (e.target as HTMLElement).closest<HTMLElement>("[data-i]")?.dataset.i;
    const free = own.filter((c) => !tapped.includes(c.i));
    const next = free.find((c) => String(c.i) === teg) ?? free[0];
    if (!next) return;
    sfx("pop");
    setTapped([...tapped, next.i]);
  };
  // Ikki savatdagi narsalar bir xil kattalikda: soni ko‘zga to‘g‘ri ko‘rinsin
  const savat = (own: typeof cells, nur?: boolean, key = 0) => {
    const ichi = (
      <Savat key={key} n={own.length} katta={merged ? own.length : katta} nur={nur}>
        {own.map(cell)}
      </Savat>
    );
    if (!v.tap) return ichi;
    return (
      <button key={key} type="button" data-sana aria-label="Sanash uchun teg" className="grid" onClick={(e) => sana(e, own)}>
        {ichi}
      </button>
    );
  };
  if (v.groups.length === 1 || merged) return <div className="savatlar">{savat(cells, v.groups[0].glow)}</div>;
  return (
    <div className="savatlar grid-cols-2">
      {v.groups.map((g, gi) =>
        savat(
          cells.filter((c) => c.gi === gi),
          g.glow,
          gi,
        ),
      )}
    </div>
  );
}

/* ---------- Son o‘qi ---------- */

const W = 340;
const PAD = 16;

/** at: Qoplonvoy hozir turgan joy (bola sakratganda). still: yoylar birdan ko‘rinadi */
export function Axis({ from, to, start, hops, labels, hide, qadam = 1, belgi = labels === "tens" ? 10 : 1, bol = 1, onli, nuqta, nishon, at, still }: Oq & { at?: number; still?: boolean }) {
  const x = (n: number) => PAD + ((n - from) / (to - from)) * (W - 2 * PAD);
  const Y = 104;
  const yozuv = (n: number) => {
    const s = onli ? onliYoz(n, Math.round(Math.log10(bol))) : n % bol === 0 ? String(n / bol) : `${n}/${bol}`;
    return s.replace("-", "−");
  };
  const marks = Array.from({ length: Math.floor((to - from) / qadam) + 1 }, (_, i) => from + i * qadam);
  let pos = start;
  const arcs = hops.map((h, i) => {
    const a = pos;
    pos += h;
    const height = Math.min(44, 16 + Math.abs(x(pos) - x(a)) * 0.45);
    return { i, big: Math.abs(h) > qadam, d: `M${x(a)} ${Y - 6} Q${(x(a) + x(pos)) / 2} ${Y - 6 - height * 1.6} ${x(pos)} ${Y - 6}` };
  });
  const end = pos;
  const yon = Math.sign(end - start) || 1;
  const nishonlar = (nishon === undefined ? [] : [nishon].flat()).sort((a, b) => a - b);
  // Yonma-yon belgilarning yozuvlari ustma-ust tushmasin: ikki tomonga suriladi
  const yarim = (n: number) => yozuv(n).length * 7;
  const joylar = nishonlar.map(x);
  for (let k = 0; k < 20; k++)
    for (let i = 1; i < joylar.length; i++) {
      const kam = (yarim(nishonlar[i - 1]) + yarim(nishonlar[i]) + 6 - joylar[i] + joylar[i - 1]) / 2;
      if (kam > 0) {
        joylar[i - 1] -= kam;
        joylar[i] += kam;
      }
    }
  const yozilgan = (n: number) => n % belgi === 0 && n !== nuqta && !nishonlar.some((m, i) => Math.abs(joylar[i] - x(n)) < yarim(m) + yozuv(n).length * 6 + 4) && !(hide && labels === "all" && (n - start) * yon > 0);
  // Boshlanish soni belgisiz joyda tursa, alohida yoziladi. Qo‘shni yozuvga tegib qolsa, bir qator pastda
  const alohida = labels === "tens" && start % belgi !== 0 && at === undefined && nuqta === undefined && !nishonlar.length;
  const tor = alohida && marks.some((n) => yozilgan(n) && Math.abs(x(n) - x(start)) < 11 + 5 * (yozuv(n).length + yozuv(start).length));
  const kasrli = !onli && bol > 1;
  // Yoylar bo‘lmasa, tepadagi bo‘sh joy kesiladi: o‘q karta o‘rtasida turadi
  const tepa = at !== undefined || hops.length ? 0 : nuqta !== undefined ? 16 : Array.isArray(nishon) ? 72 : 52;
  return (
    <svg viewBox={`0 ${tepa} ${W} ${(kasrli && tor ? 172 : kasrli || tor ? 160 : 142) - tepa}`} className="chizma mx-auto max-w-xl" role="img" aria-label="Son o‘qi">
      <path d={`M${PAD - 10} ${Y}H${W - PAD + 10}`} stroke="var(--siyoh)" strokeWidth="4" strokeLinecap="round" />
      {marks.map((n) => {
        const katta = n % belgi === 0;
        const tall = katta ? 9 : n % (5 * qadam) === 0 ? 7 : 4;
        return (
          <g key={n}>
            <path d={`M${x(n)} ${Y - tall}V${Y + tall}`} stroke="var(--siyoh)" strokeWidth={katta ? 3.5 : 2} strokeLinecap="round" />
            {yozilgan(n) && <Yozuv x={x(n)} y={Y + (kasrli && n % bol ? 34 : 25)} of={yozuv(n)} katta={kasrli ? 19 : 18} rang={n === start ? "var(--lojuvard)" : undefined} />}
          </g>
        );
      })}
      {alohida && <Yozuv x={x(start)} y={Y + (tor ? 45 : 25)} of={yozuv(start)} katta={18} rang="var(--lojuvard)" />}
      {arcs.map((a) => (
        <motion.path
          key={a.i}
          d={a.d}
          fill="none"
          stroke={a.big ? "var(--anor)" : "var(--tilla-lab)"}
          strokeWidth="4"
          strokeLinecap="round"
          initial={still ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: still ? 0 : 0.4 + a.i * 0.35, duration: 0.3 }}
        />
      ))}
      {nishonlar.map((n, i) => (
        <g key={n}>
          <circle cx={x(n)} cy={Y} r="8" fill="var(--karta)" stroke="var(--lojuvard)" strokeWidth="4" />
          <Yozuv x={joylar[i]} y={Y + 26} of={yozuv(n)} katta={22} rang="var(--lojuvard)" />
        </g>
      ))}
      {hops.length > 0 && at === undefined && <circle cx={x(end)} cy={Y} r="8" fill="var(--tilla-lab)" stroke="#fff" strokeWidth="3" />}
      {nuqta !== undefined ? (
        <>
          <circle cx={x(nuqta)} cy={Y} r="9" fill="var(--tilla)" stroke="var(--siyoh)" strokeWidth="3" />
          <Yozuv x={x(nuqta)} y={Y - 66} of="?" katta={30} rang="var(--lojuvard)" />
          <path d={`M${x(nuqta)} ${Y - 46}v24m-9-9l9 9l9-9`} fill="none" stroke="var(--tilla-lab)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : Array.isArray(nishon) ? null : (
        <motion.g initial={false} animate={{ x: x(at ?? start) }} transition={{ type: "spring", duration: 0.4, bounce: 0.25 }}>
          <image href={rasm("qoplon-bosh")} x="-20" y={(at === undefined && hops.length ? 34 : Y - 4) - 37} width="40" height="37" />
          {at === undefined && hops.length > 0 && <path d={`M0 36 V${Y - 12}`} stroke="var(--lojuvard)" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" />}
        </motion.g>
      )}
    </svg>
  );
}

/* ---------- Ustun ---------- */

/** kataklar: natija o‘rniga javob kataklari turadi (mashqda). uzunlik: javobdagi raqamlar soni */
export function Column({ v, kataklar, uzunlik = 0 }: { v: Of<"column">; kataklar?: React.ReactNode; uzunlik?: number }) {
  const xona = v.onli ?? 0;
  const yoz = (n: number) => String(n).padStart(xona + 1, "0");
  const [a, b] = [yoz(v.a), yoz(v.b)];
  const oraliq = v.qatorlar ?? [];
  const len = Math.max(uzunlik, ...[a, b, v.result ?? "", ...oraliq].map((s) => s.length));
  const cells = (s: string) => s.padStart(len, " ").split("");
  const glowAt = v.glow === undefined ? -1 : len - 1 - v.glow;
  const tepa = v.tepa ?? (v.borrow ? [...Array(a.length - 2).fill(""), String((Math.floor(v.a / 10) % 10) - 1), String(10 + (v.a % 10))] : null);
  const boshi = len - (tepa?.length ?? 0);
  const ochgan = (i: number) => !!tepa?.[i - boshi] && (v.borrow || v.ochirilgan);
  const qator = (s: string, key: string, sinf: (i: number) => string = () => "", belgi = "") => (
    <div key={key} className="ustun-qator">
      <span className="text-lojuvard">{belgi}</span>
      {cells(s).map((d, i) => (
        <span key={i} className={`${i === glowAt && d !== " " ? "bg-ogoh" : ""} ${sinf(i)}`} data-vergul={xona && i === len - 1 - xona ? "" : undefined}>
          {d}
        </span>
      ))}
    </div>
  );
  const chiziq = (key: string) => <div key={key} className="ustun-chiziq" />;
  return (
    <div className="ustun-joy">
      <div
        className={`ustun ${kataklar ? "ustun--javob" : ""}`}
        style={{ "--ustunlar": len + 1, "--qatorlar": 2 + (tepa ? 0.6 : 0) + oraliq.length + (oraliq.length ? 0.4 : 0) + (kataklar || v.result !== undefined ? 1.25 : 0) } as React.CSSProperties}
      >
        {tepa && (
          <div className="ustun-qator ustun-tepa">
            <span />
            {Array.from({ length: len }, (_, i) => (
              <span key={i}>{tepa[i - boshi]}</span>
            ))}
          </div>
        )}
        {qator(a, "a", (i) => (ochgan(i) ? "ustun-ochgan" : ""))}
        {qator(b, "b", undefined, v.op)}
        {oraliq.length > 0 && chiziq("c1")}
        {oraliq.map((s, i) => qator(s, `q${i}`, (j) => (s === "?" && j === len - 1 ? "ustun-nur" : ""), i > 0 ? "+" : ""))}
        {(kataklar || v.result !== undefined || !oraliq.length) && chiziq("c2")}
        {kataklar ? <div className="flex justify-end">{kataklar}</div> : v.result !== undefined && qator(v.result, "r", (i) => (i === glowAt ? "ustun-nur" : ""))}
      </div>
    </div>
  );
}

/* ---------- Lenta sxema ---------- */

const Bar = ({ v }: { v: Of<"bar"> }) => {
  const part = (s: string, color: string) => (
    <div className={`flex h-14 flex-1 items-center justify-center rounded-2xl text-3xl font-black ${s === "?" ? "border-3 border-dashed border-lojuvard bg-white text-lojuvard" : color}`}>
      <Son of={s} />
    </div>
  );
  return (
    <div className="karta-oq mx-auto w-full max-w-md self-center">
      <div className="flex">{part(v.whole, "bg-siyoh text-white")}</div>
      <div className="flex gap-2">
        {part(v.parts[0], "bg-tilla")}
        {part(v.parts[1], "bg-ikkinchi")}
      </div>
    </div>
  );
};

/* ---------- Tenglama (ko‘rgazma, do‘kon va til ekranlari) ---------- */

/** Ifoda bitta qatorda turadi: eni yetmasa, harflar kichrayadi (--em: harflar eni, --joy: hoshiyalar eni) */
export function Expr({ parts, value, glow = [], tartib = [] }: { parts: string[]; value?: string; glow?: number[]; tartib?: number[] }) {
  const uzun = parts.length > 5;
  // Yonma-yon ajratilganlari bitta halqada turadi: 3 · 5 bir butun
  const guruhlar: number[][] = [];
  parts.forEach((p, i) => {
    const nur = p !== "□" && glow.includes(i);
    if (nur && i > 0 && parts[i - 1] !== "□" && glow.includes(i - 1)) guruhlar.at(-1)!.push(i);
    else guruhlar.push([i]);
  });
  const em = parts.reduce((n, p) => n + (p === "□" ? 0 : eni(p) * 0.64), 0.3);
  const joy = parts.reduce((n, p) => n + (p === "□" ? (uzun ? 72 : 88) : 16), 0) + guruhlar.filter((g) => glow.includes(g[0])).length * 20;
  const bolak = (i: number) => (
    <span key={i} data-qavs={parts[i] === "(" || parts[i] === ")" ? parts[i] : undefined} className="relative px-1 py-1">
      {tartib.includes(i) && <b className="ifoda-tartib">{tartib.indexOf(i) + 1}</b>}
      <Son of={parts[i]} />
    </span>
  );
  return (
    <div className="ifoda" data-tartib={tartib.length ? "" : undefined}>
      <div className="ifoda-ichi" style={{ "--em": em.toFixed(2), "--joy": `${joy}px` } as CSSProperties}>
        {guruhlar.map((g) =>
          parts[g[0]] === "□" ? (
            <span key={g[0]} data-slot className={`flex h-16 items-center justify-center rounded-2xl border-4 border-dashed border-lojuvard bg-white text-siyoh ${uzun ? "min-w-16 px-2" : "min-w-20 px-3"}`}>
              {value ? <Son of={value} /> : <span className="text-siyoh-och">?</span>}
            </span>
          ) : glow.includes(g[0]) ? (
            <span key={g[0]} className="ifoda-nur">
              {g.map(bolak)}
            </span>
          ) : (
            bolak(g[0])
          ),
        )}
      </div>
    </div>
  );
}

/* ---------- Jadval, oldin va keyin ---------- */

const Jadval = ({ v }: { v: Of<"jadval"> }) => (
  <div className="karta-oq">
    <table className="jadval" data-sonlar={v.bosh.length ? undefined : ""} data-birlik={v.qator.flat().some((s) => s.length > 7) ? "" : undefined}>
      {v.bosh.length > 0 && (
        <thead>
          <tr>
            {v.bosh.map((b) => (
              <th key={b}>{b}</th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {v.qator.map((q, i) => (
          <tr key={i}>
            {q.map((s, j) => (
              <td key={j} data-sorov={s === "?" ? "" : undefined}>
                <Matn of={s} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Otish = ({ v }: { v: Of<"otish"> }) => (
  <div className="karta-oq otish">
    <VisualView v={v.dan} />
    <svg viewBox="0 0 24 24" width={38} height={38} fill="none" stroke="var(--tilla-lab)" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 5v13M6.5 12.5L12 18l5.5-5.5" />
    </svg>
    <VisualView v={v.ga} />
  </div>
);

/* ---------- Gap poyezdi ---------- */

export const Wagon = ({ text, glow, lang }: { text: string; glow?: boolean; lang?: string }) => (
  <span className="flex flex-col items-center">
    <span lang={lang} className={`flex min-h-13 min-w-13 items-center justify-center rounded-xl px-3 text-2xl font-bold ${glow ? "border-4 border-tilla bg-ogoh" : "vagon"}`}>
      {text === "□" ? "?" : text}
    </span>
    <span className="flex w-full justify-around px-1.5">
      <span className="-mt-1 size-3.5 rounded-full border-3 border-siyoh bg-white" />
      <span className="-mt-1 size-3.5 rounded-full border-3 border-siyoh bg-white" />
    </span>
  </span>
);
export const Train = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-wrap items-end gap-x-1.5 gap-y-3 border-b-4 border-dashed border-siyoh/40 pb-1">
    <img src={rasmUrl("🚂")} alt="" className="-mb-2 size-20 shrink-0" />
    {children}
  </div>
);

/** th tovushi: til uchi tishlar orasida, havo chiqadi */
const Tongue = () => (
  <svg viewBox="0 0 260 180" className="mx-auto block w-full max-w-xs" role="img" aria-label="Til uchi yuqori va pastki tishlar orasida turibdi">
    <path d="M20 90 Q70 14 130 34 Q190 14 240 90 Q190 172 130 168 Q70 172 20 90Z" fill="#DC3F59" />
    <path d="M46 88 Q90 46 130 54 Q170 46 214 88 Q170 142 130 142 Q90 142 46 88Z" fill="#5E1529" />
    <path d="M78 58 H182 V84 Q169 92 156 84 Q143 92 130 84 Q117 92 104 84 Q91 92 78 84Z" fill="#fff" />
    <path d="M92 134 H168 V116 Q155 108 142 116 Q130 108 118 116 Q105 108 92 116Z" fill="#fff" />
    <path d="M92 104 Q92 88 130 88 Q168 88 168 104 Q168 128 130 128 Q92 128 92 104Z" fill="#F58CA0" />
    <path d="M130 96 V118" stroke="#DC3F59" strokeWidth="4" strokeLinecap="round" />
    <path d="M196 98 q14 -8 26 0 t26 0 M190 118 q14 -8 26 0 t26 0" stroke="#07808E" strokeWidth="5" fill="none" strokeLinecap="round" />
  </svg>
);

const Karta = ({ children }: { children: React.ReactNode }) => <div className="karta-oq">{children}</div>;

/** javob: so‘ralayotgan son (uylar uni oshkor qilmaydi). ket: o‘nlik ko‘chishini ekran boshqaradi. olmada: Uylar ga qarang */
export function VisualView({ v, javob, ket, olmada }: { v: Visual; javob?: string; ket?: boolean; olmada?: boolean }) {
  switch (v.t) {
    case "items":
      return <Items v={v} />;
    case "line":
      return <Karta><Axis {...v} /></Karta>;
    case "blocks":
      return <Uylar v={v} javob={javob} ket={ket} olmada={olmada} />;
    case "column":
      return <Column v={v} />;
    case "bar":
      return <Bar v={v} />;
    case "expr":
      return <Expr parts={v.parts} glow={v.glow} tartib={v.tartib} />;
    case "toplam":
      return <Karta><ToplamRasm v={v} /></Karta>;
    case "guruh":
      return <Karta><Guruh v={v} /></Karta>;
    case "xona":
      return <Karta><Xona v={v} /></Karta>;
    case "yuza":
      return <Karta><Yuza v={v} /></Karta>;
    case "katak":
      return <Karta><Katak v={v} /></Karta>;
    case "kasr":
      return <Karta><Kasrlar v={v} /></Karta>;
    case "tarozi":
      return <Karta><Tarozi v={v} /></Karta>;
    case "lenta":
      return <Karta><Lenta v={v} /></Karta>;
    case "burchak":
      return <Karta><Burchak v={v} /></Karta>;
    case "termo":
      return <Karta><Termo v={v} /></Karta>;
    case "jadval":
      return <Jadval v={v} />;
    case "otish":
      return <Otish v={v} />;
    case "train":
      return (
        <div>
          <Train>
            {v.tokens.map((t, i) => (
              <Wagon key={i} text={t} glow={v.glow?.includes(i)} lang={v.lang} />
            ))}
          </Train>
          {v.uz && <p className="mt-2 text-center text-lg font-medium text-siyoh-och">{v.uz}</p>}
        </div>
      );
    case "tongue":
      return <Tongue />;
    case "pic":
      return (
        <div className="text-center">
          <p className="text-7xl" aria-hidden>
            <Rasm of={v.pic} />
          </p>
          {v.text && <p className="mt-2 text-4xl font-bold">{v.text}</p>}
        </div>
      );
  }
}
