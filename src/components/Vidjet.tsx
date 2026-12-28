"use client";
/** Matematikada bola o‘zi harakat qiladigan topshiriqlar: ko‘rgazma tepada, boshqaruv pastda turadi. */
import { motion, type PanInfo } from "framer-motion";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { sfx } from "@/lib/sfx";
import type { Interact } from "@/lib/types";
import { Qator, rasm, Uy } from "./qismlar";
import { Axis, Buyum, Savat } from "./visuals";

type Of<K extends Interact["t"]> = Extract<Interact, { t: K }>;
type Props<K extends Interact["t"]> = {
  it: Of<K>;
  /** Savol oldidagi gap: "Momiq 4 da turibdi." */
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

function SakrashVidjet({ it, shart, onChange, children }: Props<"hop">) {
  const [hops, setHops] = useState<number[]>([]);
  const at = it.start + hops.reduce((a, b) => a + b, 0);
  const jump = (step: number) => {
    sfx("pop");
    // Teskari sakrash oxirgi yoyni o‘chiradi
    const next = hops.at(-1) === -step ? hops.slice(0, -1) : [...hops, step];
    setHops(next);
    onChange(next.length ? String(at + step) : "");
  };
  return children(
    <div className="karta-oq" data-vidjet="sakrash">
      {shart && <p className="shart">{shart}</p>}
      <Axis from={it.from} to={it.to} start={it.start} hops={hops} labels={it.labels} at={at} still />
    </div>,
    <div className="flex gap-2">
      {it.steps.map((s) => (
        <button key={s} type="button" data-sakra={s} aria-label={s < 0 ? `${-s} orqaga` : `${s} oldinga`} disabled={at + s < it.from || at + s > it.to} className="tugma tugma--ikkinchi flex-1 !px-1 !text-2xl" onClick={() => jump(s)}>
          {s < 0 ? `−${-s}` : `+${s}`}
        </button>
      ))}
    </div>,
  );
}

export function Vidjet({ it, ...rest }: Omit<Props<"take">, "it"> & { it: Interact }) {
  if (it.t === "basket") return <SavatVidjet it={it} {...rest} />;
  if (it.t === "take") return <OlishVidjet it={it} {...rest} />;
  if (it.t === "hop") return <SakrashVidjet it={it} {...rest} />;
  return null;
}
