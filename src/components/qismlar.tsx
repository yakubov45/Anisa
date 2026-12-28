"use client";
/** Umumiy qismlar: dizayn/DIZAYN.md, 3-bo‘lim. Ko‘rinishi src/app/qismlar.css da. */
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Item } from "@/engine/session";
import { useProfile } from "@/lib/store";
import type { Visual } from "@/lib/types";
import { rasmlar } from "@/rasmlar.generated";
import { eni, Son } from "./Son";

export const rasm = (nom: string) => `/rasmlar/${nom}.webp`;
/** Rasm papkada bormi. Yo‘qlari kerak-rasmlar.md da, joyi bo‘sh turadi */
export const rasmBor = (nom: string) => rasmlar.includes(nom);

/* ---------- Ikonkalar: chiziqli SVG ---------- */

const chiziq = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const YopishIkon = () => (
  <svg {...chiziq} width={24} height={24}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
export const OvozIkon = () => (
  <svg {...chiziq} width={23} height={23}>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" />
    <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
    <path d="M18.2 6.4a8 8 0 0 1 0 11.2" />
  </svg>
);
export const OchirIkon = () => (
  <svg {...chiziq} width={28} height={28} strokeWidth={2.2}>
    <path d="M9 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-6-6 6-6z" />
    <path d="M12.5 10l4 4M16.5 10l-4 4" />
  </svg>
);
export const TasdiqIkon = () => (
  <svg {...chiziq} width={30} height={30} strokeWidth={3.4}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
/** Klaviaturadagi kasr tugmasi: ikki katak, orasida chiziq */
export const KasrIkon = () => (
  <svg {...chiziq} width={28} height={32} viewBox="0 0 28 32">
    <path d="M10 3h8v7h-8zM4 16h20M10 22h8v7h-8z" />
  </svg>
);
export const OrqagaIkon = () => (
  <svg {...chiziq} width={24} height={24}>
    <path d="M14.5 5.5L8 12l6.5 6.5" />
  </svg>
);
export const KeyingiIkon = () => (
  <svg {...chiziq} width={22} height={22} strokeWidth={2.8}>
    <path d="M9.5 5.5L16 12l-6.5 6.5" />
  </svg>
);
export const QulfIkon = () => (
  <svg {...chiziq} width={22} height={22} strokeWidth={2.4}>
    <path d="M6.5 11h11v8.5h-11z" />
    <path d="M9 11V8a3 3 0 0 1 6 0v3" />
  </svg>
);
const XaritaIkon = () => (
  <svg {...chiziq} width={25} height={25}>
    <path d="M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2v-13z" />
    <path d="M9 4.5v13M15 6.5v13" />
  </svg>
);
const DokonIkon = () => (
  <svg {...chiziq} width={25} height={25}>
    <path d="M5 9h14l-1 10.5H6L5 9z" />
    <path d="M8.5 9V7.5a3.5 3.5 0 0 1 7 0V9" />
  </svg>
);

/* ---------- Tanga va munchoqlar ---------- */

export function Tanga() {
  const tanga = useProfile()?.coins ?? 0;
  return (
    <div className="tanga">
      <img src={rasm("tanga")} alt="Tanga:" width={28} height={30} />
      <span data-tanga>{tanga}</span>
    </div>
  );
}

const MUNCHOQ = { first: "munchoq-kok", fixed: "munchoq-tilla", yoq: "munchoq-bosh" } as const;

export function Munchoqlar({ items, index }: { items: Item[]; index: number }) {
  const soni = items.filter((i) => i.result).length;
  return (
    <div className="munchoqlar" role="img" aria-label={`${items.length} ta misoldan ${soni} tasi yechildi`}>
      {items.map((it, i) => (
        <span key={i} className="munchoq" data-hozir={i === index && !it.result ? "" : undefined}>
          <img key={it.result} src={rasm(MUNCHOQ[it.result ?? "yoq"])} alt="" width={30} height={30} className={i === index && it.result ? "toldi" : undefined} />
        </span>
      ))}
    </div>
  );
}

/* ---------- Ikki uy ---------- */

type Uylik = Extract<Visual, { t: "blocks" }>;
const nta = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i);

interface UyProps {
  tur: "onlik" | "birlik";
  nur?: boolean;
  kochadi?: boolean;
  /** Uydagi quti yoki olma soni. Berilsa, bu nechta olma ekani ham yoziladi */
  nechta?: number;
  /** Berilsa, butun uy bitta katta tugma bo‘ladi */
  teg?: { label: string; faol: boolean; bos: () => void };
  children: ReactNode;
}

export function Uy({ tur, nur, kochadi, nechta, teg, children }: UyProps) {
  const ichi = (
    <>
      <span className="uy-tom" aria-hidden>
        <svg viewBox="0 0 174 31" preserveAspectRatio="none">
          <path d="M3 31 23 7Q28 1 36 1H138Q146 1 151 7L171 31Z" />
        </svg>
      </span>
      <span className="uy-tana">
        <span className="uy-nom">{tur === "onlik" ? "O‘nliklar uyi" : "Birliklar uyi"}</span>
        {children}
        {nechta !== undefined && <span className="uy-olma">{tur === "onlik" ? `${nechta} quti = ${nechta * 10} olma` : `${nechta} olma`}</span>}
      </span>
    </>
  );
  const attr = { className: "uy", "data-tur": tur, "data-nur": nur ? "" : undefined, "data-kochadi": kochadi ? "" : undefined };
  if (!teg) return <div {...attr}>{ichi}</div>;
  return (
    <button type="button" {...attr} aria-label={teg.label} disabled={!teg.faol} onClick={teg.bos}>
      {ichi}
    </button>
  );
}

/** Oldida soni yozilgan qator. xira: olib qo‘yilganlari. eng: ko‘pi bilan nechta bo‘ladi, rasm o‘lchami shunga qarab turadi */
export function Qator({ tur, n, eng = n, xira = 0, son = n, chiqdi, wrap = (x) => x }: { tur: "onlik" | "birlik"; n: number; eng?: number; xira?: number; son?: number | string; chiqdi?: boolean; wrap?: (rasm: ReactNode, i: number) => ReactNode }) {
  const onlik = tur === "onlik";
  const qator = Math.max(1, Math.ceil(eng / (onlik ? 2 : 5)));
  return (
    <div className="uy-qator" style={{ "--qator": qator } as CSSProperties} data-katta-son={String(son).length > 1 ? "" : undefined}>
      <span className="uy-son" data-yangi={son === "?" ? "" : undefined}>
        {son}
      </span>
      <div className={onlik ? "qutilar" : "olmalar"}>
        {nta(n).map((i) => (
          <span key={i} data-xira={i >= n - xira ? "" : undefined} className={chiqdi ? "chiqdi" : undefined}>
            {wrap(<img src={rasm(onlik ? "onlik-quti" : "olma")} alt="" width={onlik ? 54 : 21} height={onlik ? 20 : 21} draggable={false} />, i)}
          </span>
        ))}
      </div>
    </div>
  );
}

const QUTI_MS = 760;

/**
 * O‘nliklar va birliklar uyi. javob: shu qadamda so‘ralayotgan son, uni qator oldida oshkor qilmaymiz.
 * split: 1 ta o‘nlik Birliklar uyiga ko‘chib ochiladi. ket berilsa, ko‘chishni ota komponent boshlaydi.
 * olmada: savol olmalar haqida (60 − 20), shuning uchun quti nechta olma ekani ham yoziladi.
 */
export function Uylar({ v, javob, ket, olmada }: { v: Uylik; javob?: string; ket?: boolean; olmada?: boolean }) {
  const [holat, setHolat] = useState<"oldin" | "ketyapti" | "ochildi">("oldin");
  const quti = useRef<HTMLDivElement>(null);
  const uya = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!v.split || ket === false) return;
    let id = setTimeout(
      () => {
        const [a, b] = [quti.current, uya.current].map((e) => e?.getBoundingClientRect());
        if (a && b) quti.current!.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width})`;
        setHolat("ketyapti");
        if (ket === undefined) id = setTimeout(() => setHolat("ochildi"), QUTI_MS);
      },
      ket ? 0 : 1000,
    );
    return () => clearTimeout(id);
  }, [v.split, ket]);

  const son = (uy: "tens" | "ones", n: number) => (v.glow === uy && javob === String(n) ? "?" : n);
  if (v.split && holat !== "ochildi")
    return (
      <div className="uylar">
        <Uy tur="onlik" kochadi>
          <Qutilar n={v.tens - 1} son={holat === "oldin" ? v.tens : v.tens - 1} />
          <div className="quti-joy">
            <div ref={quti} className="quti-katta">
              <img src={rasm("onlik-quti")} alt="" width={108} height={40} />
            </div>
          </div>
        </Uy>
        <Uy tur="birlik">
          <Qator tur="birlik" n={v.ones} />
          <div className="uy-qator">
            <span className="uy-son" data-yangi>
              {holat === "oldin" ? "?" : 1}
            </span>
            <span ref={uya} className="quti-uyasi" />
          </div>
        </Uy>
      </div>
    );
  const ochiq = v.split ? 1 : 0;
  const nechta = (n: number) => (olmada && !ochiq ? n : undefined);
  return (
    <div className="uylar">
      <Uy tur="onlik" nur={v.glow === "tens"} nechta={nechta(v.tens)}>
        <Qator tur="onlik" n={v.tens} son={son("tens", v.tens)} xira={ochiq || v.outTens} />
      </Uy>
      <Uy tur="birlik" nur={v.glow === "ones"} nechta={nechta(v.ones)}>
        <Qator tur="birlik" n={v.ones} son={son("ones", v.ones)} xira={v.outOnes} />
        {!!ochiq && <Qator tur="birlik" n={10} chiqdi />}
      </Uy>
    </div>
  );
}

/** Ochiladigan quti ostida joy kam: 4 tadan oshsa, qutilar 3 talik qatorda */
const Qutilar = ({ n, son }: { n: number; son: number }) => (
  <div className="uy-qator" data-katta-son={son > 9 ? "" : undefined}>
    <span className="uy-son">{son}</span>
    <div className="qutilar" data-uchta={n > 4 ? "" : undefined}>
      {nta(n).map((i) => (
        <img key={i} src={rasm("onlik-quti")} alt="" width={54} height={20} />
      ))}
    </div>
  </div>
);

/* ---------- Tenglama va javob kataklari ---------- */

export type KatakHolat = "navbat" | "xato" | "togri" | undefined;

interface KataklarProps {
  value: string;
  soni: number;
  holat?: KatakHolat[];
  /** Kasr, manfiy yoki katta son: raqamlar bitta keng katakda */
  keng?: boolean;
  savol?: boolean;
  /** Ustun usuli: birliklar xonasidan boshlab to‘ladi */
  chapga?: boolean;
  /** Qoldiqli bo‘linma: "3q2" ikki katakda */
  juft?: boolean;
}

export function Kataklar({ value, soni, holat, keng, savol, chapga, juft }: KataklarProps) {
  if (juft) {
    const [b, q] = value.split("q");
    const katak = (matn: string | undefined, i: number, navbat: boolean) => (
      <span className="katak" data-holat={holat ? holat[i] : navbat ? "navbat" : undefined}>
        {matn}
      </span>
    );
    return (
      <span className="kataklar" data-slot data-juft>
        {katak(b, 0, q === undefined)}
        <small>qoldiq</small>
        {katak(q, 1, q !== undefined)}
      </span>
    );
  }
  const n = keng ? 1 : Math.max(soni, value.length);
  const raqam = (i: number) => value[chapga ? i - (n - value.length) : i]?.trim();
  const navbat = keng ? 0 : chapga ? n - 1 - value.length : value.length;
  return (
    <span className="kataklar" data-slot data-soni={n}>
      {nta(n).map((i) => (
        <span key={i} className="katak" data-keng={keng ? "" : undefined} data-holat={holat ? holat[i] : !savol && i === navbat ? "navbat" : undefined}>
          {keng ? <Son of={value} /> : savol ? "?" : raqam(i)}
        </span>
      ))}
    </span>
  );
}

interface TenglamaProps {
  parts: string[];
  /** Tilla rangda ko‘rsatiladigan bo‘laklar */
  xato?: number[];
  /** Kataklarga yoziladigan matn: qator eniga sig‘ishi shunga qarab hisoblanadi */
  javob: string;
  keng?: boolean;
  juft?: boolean;
  children: ReactNode;
}

/** "( 2 + 3 )" emas, "(2 + 3)": qavsning ichki tomonida bo‘sh joy bo‘lmaydi */
export const oraliq = (oldin: string | undefined, p: string) => (oldin === undefined || oldin === "(" || p === ")" ? "" : " ");

/** parts ichidagi "□" o‘rnida kataklar turadi. Uzun misol kichrayadi: hech qachon ikki qatorga tushmaydi */
export function Tenglama({ parts, xato = [], javob, keng, juft, children }: TenglamaProps) {
  const joy = parts.indexOf("□");
  const uzunlik = javob.length;
  const belgilar = parts.reduce((n, p) => n + (p === "□" ? 0 : p.length), 0) + 2 * uzunlik;
  const matn = (from: number, to: number) => {
    // Yonma-yon turgan xato bo‘laklar bitta ramkada: −(−2)
    const guruh: number[][] = [];
    for (let i = from; i < to; i++) {
      if (i > from && xato.includes(i) && xato.includes(i - 1)) guruh.at(-1)!.push(i);
      else guruh.push([i]);
    }
    return (
      to > from && (
        <span>
          {guruh.map((g) => (
            <span key={g[0]}>
              {g[0] > from && oraliq(parts[g[0] - 1], parts[g[0]])}
              <span className={xato.includes(g[0]) ? "belgi-xato" : undefined}>
                {g.map((i) => (
                  <span key={i}>
                    {i > g[0] && oraliq(parts[i - 1], parts[i])}
                    <Son of={parts[i]} />
                  </span>
                ))}
              </span>
            </span>
          ))}
        </span>
      )
    );
  };
  // Harflar eni (shrift o‘lchamiga nisbatan) va kataklar eni (px)
  const kengi = keng ? eni(javob) : 0;
  // Uch xonali son uzun tenglamada eng kichik katakka sig‘adi, kattarog‘i katakni kengaytiradi
  const kengayadi = kengi > (belgilar > 12 ? 3.2 : 2.6);
  const katakPx = juft ? 188 : keng ? (kengayadi ? 34 : belgilar > 12 ? 96 : 110) : uzunlik * (uzunlik > 2 ? 50 : 60);
  const em = parts.reduce((n, p) => n + (p === "□" ? 0 : eni(p) * 0.63 + 0.26), 0) + (kengayadi ? kengi * 0.72 : 0);
  return (
    <div className="tenglama" data-uzun={belgilar > 12 ? 2 : belgilar > 10 ? 1 : undefined}>
      <div className="tenglama-ichi" style={{ "--em": Math.max(em, 0.5).toFixed(2), "--joy": `${katakPx + 14}px` } as CSSProperties}>
        {joy < 0 ? (
          matn(0, parts.length)
        ) : (
          <>
            {matn(0, joy)}
            {children}
            {matn(joy + 1, parts.length)}
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Varaq ---------- */

/** Pastdan chiqadi. Yopilayotganda ichidagi matn ko‘rinib turadi, keyin o‘chadi. */
export function Varaq({ ochiq, togri, children, ...rest }: { ochiq: boolean; togri?: boolean; children: ReactNode }) {
  const [bosh, setBosh] = useState(true);
  const ref = useRef<HTMLElement>(null);
  const oxirgi = useRef(children);
  const birinchi = useRef(true);
  if (ochiq) oxirgi.current = children;
  useEffect(() => {
    if (ochiq) {
      setBosh(false);
      // Sahifa yangilanganda emas, faqat javobdan keyin: Enter bilan davom etish mumkin
      if (!birinchi.current) ref.current?.querySelector<HTMLElement>(".tugma")?.focus({ preventScroll: true });
      birinchi.current = false;
      return;
    }
    birinchi.current = false;
    const id = setTimeout(() => setBosh(true), 260);
    return () => clearTimeout(id);
  }, [ochiq]);
  return (
    <section ref={ref} className={`varaq ${togri ? "varaq--togri" : ""}`} data-ochiq={ochiq} aria-live="polite" {...rest}>
      <div className="contents" inert={!ochiq}>
        {ochiq ? children : bosh ? null : oxirgi.current}
      </div>
    </section>
  );
}

/* ---------- Orol, daraja tugmasi, mavzu qatori ---------- */

/** Orolning tayyor rasmi, ostida ikki ellips ko‘pik. children rasm ustida turadi */
export const OrolRasm = ({ nom, children }: { nom: string; children?: ReactNode }) => (
  <span className="orol-rasm">
    <img src={rasm(nom)} alt="" width={798} height={820} draggable={false} />
    {children}
  </span>
);

const Yulduzlar = ({ n }: { n: number }) => (
  <span className="daraja-yulduz" aria-hidden>
    {[1, 2, 3].map((i) => (
      <svg key={i} viewBox="0 0 24 24" width={16} height={16} data-yoq={i > n ? "" : undefined}>
        <path d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4L2.8 9.3l6.4-.8z" strokeWidth={2} strokeLinejoin="round" />
      </svg>
    ))}
  </span>
);

interface DarajaProps {
  href: string;
  /** Tugmadagi yozuv: 4 yoki Mini-dars */
  yozuv: ReactNode;
  /** Ekran o‘qigich aytadigan nom: 4-daraja */
  nom: string;
  /** ochiq: bossa bo‘ladi, lekin hozir boshqa ish navbatda */
  holat: "tugagan" | "hozir" | "ochiq" | "yopiq";
  yulduz?: number;
  /** Test uchun belgi */
  belgi?: Record<`data-${string}`, string | number>;
}

export function Daraja({ href, yozuv, nom, holat, yulduz, belgi }: DarajaProps) {
  if (holat === "yopiq")
    return (
      <li className="daraja">
        <span className="daraja-tugma" data-holat={holat} role="img" aria-label={`${nom}, hali yopiq`}>
          {typeof yozuv === "string" && yozuv}
          <QulfIkon />
        </span>
      </li>
    );
  const izoh = { tugagan: ", tugagan", hozir: ", hozirgi", ochiq: "" }[holat] + (holat === "tugagan" && yulduz ? `, ${yulduz} yulduz` : "");
  return (
    <li className="daraja">
      <Link href={href} className="daraja-tugma bosiladi" data-holat={holat} aria-label={nom + izoh} {...belgi}>
        {yozuv}
      </Link>
      {holat === "hozir" ? <span className="daraja-hozir">Hozir</span> : yulduz !== undefined && <Yulduzlar n={yulduz} />}
    </li>
  );
}

interface QatorProps {
  /** Berilmasa, qator yopiq */
  href?: string;
  nom: string;
  izoh?: string;
  /** izoh o‘zbekcha bo‘lmasa: en, ru */
  lang?: string;
  son?: string;
  belgi?: Record<`data-${string}`, string | number>;
}

export function MavzuQator({ href, nom, izoh, lang, son, belgi }: QatorProps) {
  const ichi = (
    <>
      <span className="mavzu-nom">
        <b>{nom}</b>
        {izoh && <span lang={lang}>{izoh}</span>}
      </span>
      {son && <span className="mavzu-son">{son}</span>}
      {href ? <KeyingiIkon /> : <QulfIkon />}
    </>
  );
  if (!href)
    return (
      <div className="mavzu-qator" data-yopiq>
        {ichi}
      </div>
    );
  return (
    <Link href={href} className="mavzu-qator bosiladi" {...belgi}>
      {ichi}
    </Link>
  );
}

const OtaIkon = () => (
  <svg {...chiziq} width={25} height={25}>
    <path d="M12 11.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z" />
    <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
  </svg>
);

/* ---------- Menyu: telefonda pastda, kompyuterda tepada ---------- */

const MENYU = [
  { joy: "xarita", nom: "Xarita", href: "/", Ikon: XaritaIkon },
  { joy: "dokon", nom: "Do‘kon", href: "/xona", Ikon: DokonIkon },
  { joy: "ota", nom: "Ota-onalar", href: "/ota-onalar", Ikon: OtaIkon },
] as const;

export const Menyu = ({ joy }: { joy: (typeof MENYU)[number]["joy"] }) => (
  <nav className="menyu" aria-label="Asosiy menyu">
    {MENYU.map((m) => (
      <Link key={m.joy} href={m.href} className="bosiladi" aria-current={m.joy === joy ? "page" : undefined}>
        <m.Ikon />
        {m.nom}
      </Link>
    ))}
  </nav>
);
