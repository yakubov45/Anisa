"use client";
import { motion } from "framer-motion";
import { useEffect, useId, useState } from "react";
import { BUYUM_RASMI } from "@/lib/buyum";
import type { ItemKind, Visual } from "@/lib/types";
import { sfx } from "@/lib/sfx";
import { rasm, rasmBor, Uylar } from "./qismlar";
import { Rasm, rasmUrl } from "./Rasm";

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

export function Axis({
  from,
  to,
  start,
  hops,
  labels,
  hide,
  at,
  still,
}: {
  from: number;
  to: number;
  start: number;
  hops: number[];
  labels: "all" | "tens";
  hide?: boolean;
  /** Momiq turgan joy */
  at?: number;
  still?: boolean;
}) {
  const x = (n: number) => PAD + ((n - from) / (to - from)) * (W - 2 * PAD);
  const Y = 104;
  const marks = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  let pos = start;
  const arcs = hops.map((h, i) => {
    const a = pos;
    pos += h;
    const height = Math.min(44, 16 + Math.abs(x(pos) - x(a)) * 0.45);
    return { i, big: Math.abs(h) > 1, d: `M${x(a)} ${Y - 6} Q${(x(a) + x(pos)) / 2} ${Y - 6 - height * 1.6} ${x(pos)} ${Y - 6}` };
  });
  const end = pos;
  return (
    <svg viewBox={`0 0 ${W} 142`} className="mx-auto block min-h-0 w-full max-w-xl flex-initial" role="img" aria-label="Son o‘qi">
      <path d={`M${PAD - 10} ${Y}H${W - PAD + 10}`} stroke="var(--siyoh)" strokeWidth="4" strokeLinecap="round" />
      {marks.map((n) => {
        const ten = n % 10 === 0;
        const five = n % 5 === 0;
        const tall = labels === "all" || ten ? 9 : five ? 7 : 4;
        const labelled = labels === "all" ? !(hide && n > start) : ten;
        return (
          <g key={n}>
            <path d={`M${x(n)} ${Y - tall}V${Y + tall}`} stroke="var(--siyoh)" strokeWidth={ten || labels === "all" ? 3.5 : 2} strokeLinecap="round" />
            {labelled && (
              <text x={x(n)} y={Y + 31} textAnchor="middle" fontSize="18" fontWeight={n === start ? 800 : 500} fill={n === start ? "var(--lojuvard)" : "var(--siyoh)"}>
                {n}
              </text>
            )}
          </g>
        );
      })}
      {labels === "tens" && start % 10 !== 0 && at === undefined && (
        <text x={x(start)} y={Y + 31} textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--lojuvard)" stroke="#fff" strokeWidth="6" paintOrder="stroke">
          {start}
        </text>
      )}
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
      {hops.length > 0 && at === undefined && <circle cx={x(end)} cy={Y} r="8" fill="var(--tilla-lab)" stroke="#fff" strokeWidth="3" />}
      <motion.g initial={false} animate={{ x: x(at ?? start) }} transition={{ type: "spring", duration: 0.4, bounce: 0.25 }}>
        <image href={rasm("qoplon-bosh")} x="-20" y={(at === undefined && hops.length ? 34 : Y - 4) - 37} width="40" height="37" />
        {at === undefined && hops.length > 0 && <path d={`M0 36 V${Y - 12}`} stroke="var(--lojuvard)" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" />}
      </motion.g>
    </svg>
  );
}

/* ---------- Ustun ---------- */

/** kataklar: natija o‘rniga javob kataklari turadi (mashqda) */
export function Column({ v, kataklar }: { v: Of<"column">; kataklar?: React.ReactNode }) {
  const len = Math.max(String(v.a).length, String(v.b).length, v.result?.length ?? 0);
  const cells = (s: string) => s.padStart(len, " ").split("");
  const box = `flex w-(--xona) items-center justify-center ${kataklar ? "h-(--xona-boy)" : "h-13"}`;
  const glowAt = v.glow === undefined ? -1 : len - 1 - v.glow;
  return (
    <div className={`ustun mx-auto w-fit self-center rounded-[26px] bg-white px-6 leading-none font-black ${kataklar ? "ustun--javob" : "py-3"}`}>
      {v.borrow && (
        <div className="ml-(--xona) flex text-lg leading-none text-tilla-lab">
          {cells(String(v.a)).map((_, i) => (
            <span key={i} className="flex h-6 w-(--xona) items-center justify-center">
              {i === len - 1 ? 10 + (v.a % 10) : i === len - 2 ? (Math.floor(v.a / 10) % 10) - 1 : ""}
            </span>
          ))}
        </div>
      )}
      {[v.a, v.b].map((n, row) => (
        <div key={row} className="flex">
          <span className={`${box} text-lojuvard`}>{row === 1 ? v.op : ""}</span>
          {cells(String(n)).map((d, i) => (
            <span key={i} className={`${box} ${v.borrow && row === 0 && i >= len - 2 ? "text-siyoh-och line-through decoration-tilla decoration-4" : ""} ${i === glowAt ? "bg-ogoh" : ""}`}>
              {d}
            </span>
          ))}
        </div>
      ))}
      <div className="my-1.5 h-1.5 rounded-full bg-siyoh" />
      {kataklar ? (
        <div className="flex justify-end">{kataklar}</div>
      ) : (
        v.result !== undefined && (
          <div className="flex">
            <span className={box} />
            {cells(v.result).map((d, i) => (
              <span key={i} className={`${box} ${i === glowAt ? "rounded-[18px] border-4 border-tilla bg-ogoh" : ""}`}>
                {d}
              </span>
            ))}
          </div>
        )
      )}
    </div>
  );
}

/* ---------- Lenta sxema ---------- */

const Bar = ({ v }: { v: Of<"bar"> }) => {
  const part = (s: string, color: string) => (
    <div className={`flex h-14 flex-1 items-center justify-center rounded-2xl text-3xl font-black ${s === "?" ? "border-3 border-dashed border-lojuvard bg-white text-lojuvard" : color}`}>{s}</div>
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

/* ---------- Tenglama (dars, do‘kon va til ekranlari) ---------- */

export function Expr({ parts, value, glow = [] }: { parts: string[]; value?: string; glow?: number[] }) {
  return (
    <div className="ifoda flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-4xl font-black sm:text-5xl">
      {parts.map((p, i) =>
        p === "□" ? (
          <span key={i} data-slot className="flex h-16 min-w-20 items-center justify-center rounded-2xl border-4 border-dashed border-lojuvard bg-white px-3 text-siyoh">
            {value || <span className="text-siyoh-och/50">?</span>}
          </span>
        ) : (
          <span key={i} className={`rounded-2xl px-1.5 py-1 ${glow.includes(i) ? "border-4 border-tilla bg-ogoh px-3" : ""}`}>
            {p}
          </span>
        ),
      )}
    </div>
  );
}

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

/** javob: so‘ralayotgan son (uylar uni oshkor qilmaydi). ket: o‘nlik ko‘chishini ekran boshqaradi. olmada: Uylar ga qarang */
export function VisualView({ v, javob, ket, olmada }: { v: Visual; javob?: string; ket?: boolean; olmada?: boolean }) {
  switch (v.t) {
    case "items":
      return <Items v={v} />;
    case "line":
      return (
        <div className="karta-oq">
          <Axis {...v} />
        </div>
      );
    case "blocks":
      return <Uylar v={v} javob={javob} ket={ket} olmada={olmada} />;
    case "column":
      return <Column v={v} />;
    case "bar":
      return <Bar v={v} />;
    case "expr":
      return <Expr parts={v.parts} glow={v.glow} />;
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
