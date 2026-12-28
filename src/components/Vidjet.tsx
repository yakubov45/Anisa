"use client";
/** Matematikada bola o‘zi harakat qiladigan topshiriqlar: ko‘rgazma tepada, boshqaruv pastda turadi. */
import { motion, type PanInfo } from "framer-motion";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { sfx } from "@/lib/sfx";
import { onli } from "@/lib/mavzu";
import type { Interact } from "@/lib/types";
import { Bolaklar, Guruh, Tarozi } from "./chizma";
import { Qator, rasm, Uy } from "./qismlar";
import { Matn, Son } from "./Son";
import { Axis, Buyum, Savat } from "./visuals";

type Of<K extends Interact["t"]> = Extract<Interact, { t: K }>;
type Props<K extends Interact["t"]> = {
  it: Of<K>;
  /** Savol oldidagi gap: "Qoplonvoy 4 da turibdi." */
  shart: string;
  onChange: (value: string) => void;
  /** yon: "Tekshirish" yonidagi qo‘shimcha tugma */
  children: (korgazma: ReactNode, past: ReactNode, yon?: ReactNode) => ReactNode;
};

/** Sursa ham, shunchaki tegsa ham ishlaydi. Tegishni atrofidagi tugma qabul qiladi. */
function Surma({ onMove, target, dragged, children }: { onMove: () => void; target: RefObject<HTMLElement | null>; dragged: RefObject<boolean>; children: ReactNode }) {
  const end = (_: unknown, info: PanInfo) => {
    // Qo‘yib yuborilganda keladigan "click" ikkinchi marta olmasin
    setTimeout(() => (dragged.current = false), 50);
    const box = target.current?.getBoundingClientRect();
    if (!box) return;
    const x = info.point.x - window.scrollX;
    const y = info.point.y - window.scrollY;
    if (x > box.left - 20 && x < box.right + 20 && y > box.top - 20 && y < box.bottom + 20) onMove();
  };
  return (
    <motion.span className="surma" drag dragSnapToOrigin dragMomentum={false} whileDrag={{ scale: 1.15, zIndex: 20 }} onDragStart={() => (dragged.current = true)} onDragEnd={end}>
      {children}
    </motion.span>
  );
}

function SavatVidjet({ it, shart, onChange, children }: Props<"basket">) {
  const [moved, setMoved] = useState(0);
  const savat = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const set = (n: number) => {
    sfx("pop");
    setMoved(n);
    onChange(n > 0 ? String(n) : "");
  };
  const bor = Array.from({ length: it.have }, (_, i) => <Buyum key={`b${i}`} kind={it.item} />);
  const yangi = Array.from({ length: moved }, (_, i) => (
    <button key={`y${i}`} type="button" aria-label="Savatdan qaytarish" className="rounded-xl bg-ogoh" onClick={() => set(moved - 1)}>
      <Buyum kind={it.item} />
    </button>
  ));
  return children(
    <div ref={savat} className="savatlar" data-vidjet="savat">
      <Savat n={it.have + it.spare} shart={shart} yigiladi>
        {bor}
        {yangi}
      </Savat>
    </div>,
    <div className="patnis">
      {Array.from({ length: it.spare - moved }, (_, i) => (
        <button key={i} type="button" aria-label="Savatga solish" onClick={() => !dragged.current && set(moved + 1)}>
          <Surma target={savat} dragged={dragged} onMove={() => set(moved + 1)}>
            <span className="block w-10">
              <Buyum kind={it.item} />
            </span>
          </Surma>
        </button>
      ))}
    </div>,
  );
}

function OlishVidjet({ it, onChange, children }: Props<"take">) {
  const [s, setS] = useState({ tens: it.tens, ones: it.ones, outTens: 0, outOnes: 0 });
  const patnis = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const set = (patch: Partial<typeof s>) => {
    const n = { ...s, ...patch };
    sfx("pop");
    setS(n);
    onChange(n.outTens + n.outOnes > 0 ? String(n.tens * 10 + n.ones) : "");
  };
  const onlik = () => set({ tens: s.tens - 1, outTens: s.outTens + 1 });
  const birlik = () => set({ ones: s.ones - 1, outOnes: s.outOnes + 1 });
  const olindi = s.outTens * 10 + s.outOnes;
  const uy = (tur: "onlik" | "birlik", n: number, ol: () => void, label: string) => (
    <Uy tur={tur} nechta={n} teg={{ label, faol: n > 0, bos: () => !dragged.current && ol() }}>
      <Qator
        tur={tur}
        n={n}
        eng={tur === "onlik" ? it.tens : n}
        wrap={(img) => (
          <Surma target={patnis} dragged={dragged} onMove={ol}>
            {img}
          </Surma>
        )}
      />
    </Uy>
  );
  return children(
    <div className="uylar" data-vidjet="olish">
      {uy("onlik", s.tens, onlik, "1 ta o‘nlikni olish")}
      {uy("birlik", s.ones, birlik, "1 ta olmani olish")}
    </div>,
    <div ref={patnis} className="patnis">
      {olindi > 0 ? <b className="patnis-son">{olindi} ta olma olindi</b> : <span>Olinganlar shu yerga tushadi</span>}
      {Array.from({ length: s.outTens }, (_, i) => (
        <button key={`t${i}`} type="button" data-quti aria-label="O‘nlikni qaytarish" onClick={() => set({ tens: s.tens + 1, outTens: s.outTens - 1 })}>
          <img src={rasm("onlik-quti")} alt="" width={68} height={25} />
        </button>
      ))}
      {Array.from({ length: s.outOnes }, (_, i) => (
        <button key={`o${i}`} type="button" aria-label="Olmani qaytarish" onClick={() => set({ ones: s.ones + 1, outOnes: s.outOnes - 1 })}>
          <img src={rasm("olma")} alt="" width={34} height={34} />
        </button>
      ))}
    </div>,
    <button type="button" className="tugma tugma--ikkinchi" disabled={s.tens === 0 || s.ones > 9} onClick={() => set({ tens: s.tens - 1, ones: s.ones + 10 })}>
      1 ta qutini och
    </button>,
  );
}

/** Ko‘rgazma kartasi: shart tepada, rasm ostida */
const Karta = ({ nom, shart, children }: { nom: string; shart: string; children: ReactNode }) => (
  <div className="karta-oq" data-vidjet={nom}>
    {shart && (
      <p className="shart">
        <Matn of={shart} />
      </p>
    )}
    {children}
  </div>
);

function SakrashVidjet({ it, shart, onChange, children }: Props<"hop">) {
  const [hops, setHops] = useState<number[]>([]);
  const at = it.start + hops.reduce((a, b) => a + b, 0);
  const { bol = 1 } = it;
  const yoz = (n: number) => (it.onli ? onli(n, Math.round(Math.log10(bol))) : bol > 1 && n % bol ? `${n}/${bol}` : String(n / bol)).replace("-", "−");
  const jump = (step: number) => {
    sfx("pop");
    // Teskari sakrash oxirgi yoyni o‘chiradi
    const next = hops.at(-1) === -step ? hops.slice(0, -1) : [...hops, step];
    setHops(next);
    onChange(next.length ? yoz(at + step) : "");
  };
  const { steps, t: _, ...oq } = it;
  return children(
    <Karta nom="sakrash" shart={shart}>
      <Axis {...oq} hops={hops} at={at} still />
    </Karta>,
    <div className="flex gap-2">
      {steps.map((s) => (
        <button key={s} type="button" data-sakra={s} aria-label={s < 0 ? `${yoz(-s)} orqaga` : `${yoz(s)} oldinga`} disabled={at + s < it.from || at + s > it.to} className={`tugma tugma--ikkinchi flex-1 !px-1 ${yoz(s).includes("/") ? "!text-3xl" : yoz(steps[0]).length > 4 ? "!text-lg" : "!text-2xl"}`} onClick={() => jump(s)}>
          <span className="aralash">
            {s < 0 ? "−" : "+"}
            <Son of={yoz(Math.abs(s))} />
          </span>
        </button>
      ))}
    </div>,
  );
}

/** Kasrni bo‘yash: bo‘lakka tegsa bo‘yaladi, yana tegsa o‘chadi. Javob — bo‘yalgan qismi */
function BoyaVidjet({ it, shart, onChange, children }: Props<"boya">) {
  const [n, setN] = useState(it.n);
  const set = (yangi: number) => {
    const m = Math.min(it.d, Math.max(it.n, yangi));
    if (m === n) return;
    sfx("pop");
    setN(m);
    const javob = it.yozuv === "foiz" ? String((m * 100) / it.d) : it.yozuv === "onli" ? onli(m, 1) : `${m}/${it.d}`;
    onChange(m > it.n ? javob : "");
  };
  // Bo‘laklar ketma-ket bo‘yaladi: qaysi biriga tegsa ham, navbatdagisi to‘ladi
  const bos = (i: number) => set(i < n ? n - 1 : n + 1);
  return children(
    <Karta nom="boyash" shart={shart}>
      <svg viewBox="0 0 340 160" className="chizma" role="group" aria-label={`${it.d} ta bo‘lak, ${n} tasi bo‘yalgan`}>
        <Bolaklar k={{ d: it.d, n: it.n, yana: n - it.n }} shakl={it.shakl} x={it.shakl === "doira" ? 90 : 6} y={it.shakl === "doira" ? 0 : 45} en={it.shakl === "doira" ? 160 : 328} boy={it.shakl === "doira" ? 160 : 70} bos={bos} />
      </svg>
    </Karta>,
    <div className="flex gap-2">
      {([["Bittasini o‘chir", n - 1, n <= it.n], ["Bittasini bo‘ya", n + 1, n >= it.d]] as const).map(([nom, k, yopiq]) => (
        <button key={nom} type="button" data-boya={k > n ? 1 : -1} disabled={yopiq} className="tugma tugma--ikkinchi flex-1" onClick={() => set(k)}>
          {nom}
        </button>
      ))}
    </div>,
  );
}

const ORQAGA = (
  <svg viewBox="0 0 24 24" width={26} height={26} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M8 5L4 9l4 4M4 9h9.5a5.5 5.5 0 0 1 0 11H9" />
  </svg>
);

interface Holat {
  /** Hali ulashilmagan qutilar va buyumlar */
  quti: number;
  dona: number;
  /** Har guruhga tekkani */
  harQuti: number;
  harDona: number;
}

/** Teng ulashish: har bosishda hammaga bittadan tegadi. Qachon to‘xtashni bola o‘zi hal qiladi */
function UlashVidjet({ it, shart, onChange, children }: Props<"ulash">) {
  const boshi: Holat = it.onlik ? { quti: Math.floor(it.jami / 10), dona: it.jami % 10, harQuti: 0, harDona: 0 } : { quti: 0, dona: it.jami, harQuti: 0, harDona: 0 };
  const [tarix, setTarix] = useState([boshi]);
  const h = tarix.at(-1)!;
  const qoy = (t: Holat[]) => {
    sfx("pop");
    setTarix(t);
    const { harQuti, harDona, dona } = t.at(-1)!;
    const har = harQuti * 10 + harDona;
    onChange(har ? (it.onlik ? String(har) : `${har}q${dona}`) : "");
  };
  const add = (patch: Partial<Holat>) => qoy([...tarix, { ...h, ...patch }]);
  const nom = { olma: "Olma", konfet: "Konfet", nok: "Nok" }[it.item as string] ?? "Bittadan";
  return children(
    <Karta nom="ulashish" shart={shart}>
      <Guruh v={{ t: "guruh", soni: it.guruh, ichida: [{ item: "onlik", n: h.harQuti }, { item: it.item, n: h.harDona }], yon: [{ item: "onlik", n: h.quti }, { item: it.item, n: h.dona }] }} />
    </Karta>,
    <div className="flex gap-2">
      <button type="button" data-ulash="orqaga" aria-label="Orqaga qaytarish" disabled={tarix.length < 2} className="tugma tugma--ikkinchi !px-4" onClick={() => qoy(tarix.slice(0, -1))}>
        {ORQAGA}
      </button>
      {it.onlik && (
        <button type="button" data-ulash="quti" disabled={h.quti < it.guruh} className="tugma tugma--ikkinchi flex-1 !px-2" onClick={() => add({ quti: h.quti - it.guruh, harQuti: h.harQuti + 1 })}>
          Quti ulash
        </button>
      )}
      <button type="button" data-ulash="dona" disabled={h.dona < it.guruh} className="tugma tugma--ikkinchi flex-1 !px-2" onClick={() => add({ dona: h.dona - it.guruh, harDona: h.harDona + 1 })}>
        {it.onlik ? `${nom} ulash` : "Hammaga bittadan"}
      </button>
    </div>,
    it.onlik && (
      <button type="button" data-ulash="och" className="tugma tugma--ikkinchi !px-3" disabled={!h.quti} onClick={() => add({ quti: h.quti - 1, dona: h.dona + 10 })}>
        Qutini och
      </button>
    ),
  );
}

/** Tarozi: ikkala tomondan birdan bittadan shar olinadi, shuning uchun tenglik buzilmaydi */
function OlibVidjet({ it, shart, onChange, children }: Props<"olib">) {
  const { quti = 1, chap, ong } = it;
  const [n, setN] = useState(0);
  const [bolindi, setBolindi] = useState(false);
  const set = (k: number, bol = false) => {
    sfx("pop");
    setN(k);
    setBolindi(bol);
    onChange(k ? String(bol ? (ong - k) / quti : ong - k) : "");
  };
  // Yolg‘iz qutilar qoldi: sharlarni ularga teng bo‘lish mumkin
  const tayyor = quti > 1 && n === chap;
  return children(
    <Karta nom="tarozi" shart={shart}>
      <Tarozi v={bolindi ? { t: "tarozi", quti, chap: 0, ong: ong - chap, guruh: quti } : { t: "tarozi", quti, chap, ong, xiraChap: n, xiraOng: n }} />
    </Karta>,
    <div className="flex gap-2">
      <button type="button" data-olib="orqaga" aria-label="Orqaga qaytarish" disabled={!n} className="tugma tugma--ikkinchi !px-4" onClick={() => (bolindi ? set(n) : set(n - 1))}>
        {ORQAGA}
      </button>
      {tayyor ? (
        <button type="button" data-olib="bol" disabled={bolindi} className="tugma tugma--ikkinchi flex-1 !px-2" onClick={() => set(n, true)}>
          {quti} ta qutiga teng bo‘l
        </button>
      ) : (
        <button type="button" data-olib="ol" disabled={n >= chap} className="tugma tugma--ikkinchi flex-1 !px-2" onClick={() => set(n + 1)}>
          Ikkala yoqdan 1 ta ol
        </button>
      )}
    </div>,
  );
}

export function Vidjet({ it, ...rest }: Omit<Props<"take">, "it"> & { it: Interact }) {
  switch (it.t) {
    case "basket":
      return <SavatVidjet it={it} {...rest} />;
    case "take":
      return <OlishVidjet it={it} {...rest} />;
    case "hop":
      return <SakrashVidjet it={it} {...rest} />;
    case "boya":
      return <BoyaVidjet it={it} {...rest} />;
    case "ulash":
      return <UlashVidjet it={it} {...rest} />;
    case "olib":
      return <OlibVidjet it={it} {...rest} />;
    default:
      return null;
  }
}
