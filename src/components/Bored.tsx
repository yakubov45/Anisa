"use client";
/** Zerikish belgilarini sezadi: 20 soniya jimlik, 3 ta shoshqaloq javob, 3 ta ketma-ket xato. Matematika va til uchun bitta. */
import { useCallback, useEffect, useRef, useState } from "react";
import { VAQT } from "@/lib/ota";
import { sfx } from "@/lib/sfx";
import { actions, useProfile } from "@/lib/store";
import { Momiq } from "./Momiq";
import { Rasm } from "./Rasm";

const IDLE = 20_000;
const FAST = 1_000;
const MOVES = [
  ["Joyingda 5 marta sakra!", "🦘"],
  ["5 marta o‘tirib tur!", "🏋️"],
  ["Qo‘llaringni 5 marta silkit!", "🦅"],
  ["Bir oyoqda 5 marta sakra!", "🦩"],
  ["5 marta qarsak chal!", "👏"],
  ["Oyoq uchida 5 marta ko‘taril!", "🦒"],
] as const;
const UZ = ["bir", "ikki", "uch", "to‘rt", "besh"];

export function useBored({ key, active, onSwitch }: { key: string; active: boolean; onSwitch?: () => void }) {
  const [idle, setIdle] = useState(false);
  const [move, setMove] = useState(false);
  const shown = useRef(0);
  const fast = useRef(0);
  const wrong = useRef(0);

  useEffect(() => {
    shown.current = Date.now();
    setIdle(false);
    if (!active) return;
    let id = setTimeout(() => setIdle(true), IDLE);
    const again = () => {
      clearTimeout(id);
      id = setTimeout(() => setIdle(true), IDLE);
    };
    window.addEventListener("pointerdown", again);
    window.addEventListener("keydown", again);
    return () => {
      clearTimeout(id);
      window.removeEventListener("pointerdown", again);
      window.removeEventListener("keydown", again);
    };
  }, [key, active]);

  /** Har javobdan keyin chaqiriladi */
  const report = useCallback(
    (ok: boolean) => {
      fast.current = Date.now() - shown.current < FAST ? fast.current + 1 : 0;
      wrong.current = ok ? 0 : wrong.current + 1;
      if (fast.current >= 3) {
        fast.current = 0;
        setMove(true);
      } else if (wrong.current >= 3) {
        wrong.current = 0;
        if (onSwitch) onSwitch();
        else setMove(true);
      }
    },
    [onSwitch],
  );
  return { idle, move, report, startMove: () => (setIdle(false), setMove(true)), endMove: () => setMove(false), dismiss: () => setIdle(false) };
}

export function BoredLayer({ bored, onSwitch, numbers = UZ, langName }: { bored: ReturnType<typeof useBored>; onSwitch?: () => void; numbers?: string[]; langName?: string }) {
  const [pick, setPick] = useState(0);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!bored.move) return;
    setN(0);
    setPick(Math.floor(Math.random() * MOVES.length));
  }, [bored.move]);
  if (bored.move)
    return (
      <div role="dialog" aria-modal aria-label="Harakatli tanaffus" className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-5 bg-fon-osmon p-5 text-center">
        <Momiq mood="happy" className="w-32" />
        <p className="text-6xl" aria-hidden>
          <Rasm of={MOVES[pick][1]} />
        </p>
        <p className="text-3xl font-extrabold text-balance">{MOVES[pick][0]}</p>
        <p className="text-xl font-medium">{langName ? `Har safar ${langName}cha sana va tugmani bos.` : "Har safar sana va tugmani bos."}</p>
        <button
          type="button"
          data-sakradim
          autoFocus
          className="tugma tugma--tilla !min-h-24 w-full max-w-sm !text-4xl"
          onClick={() => {
            sfx(n >= 4 ? "yay" : "pop");
            if (n >= 5) bored.endMove();
            else setN(n + 1);
          }}
        >
          {n >= 5 ? "Davom etamiz!" : n === 0 ? "Boshladik!" : `${numbers[n - 1]}!`}
        </button>
      </div>
    );
  if (bored.idle)
    return (
      <div role="status" className="fixed inset-x-0 top-0 z-30 mx-auto flex max-w-2xl flex-col gap-2 rounded-b-3xl bg-ogoh p-3 shadow-[0_4px_0_var(--tilla-lab)]">
        <p className="text-center text-lg font-semibold">O‘ylayapsanmi? Yoki biroz harakat qilamizmi?</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="tugma tugma--oq flex-auto !px-3 !text-lg" onClick={bored.dismiss}>
            O‘ylayapman
          </button>
          {onSwitch && (
            <button type="button" className="tugma flex-auto !px-3 !text-lg" onClick={onSwitch}>
              Boshqa o‘yin
            </button>
          )}
          <button type="button" className="tugma tugma--tilla flex-auto !px-3 !text-lg" onClick={bored.startMove}>
            Tanaffus
          </button>
        </div>
      </div>
    );
  return null;
}

/** Ota-ona belgilagan vaqtdan (odatda 20 daqiqa) keyin Qoplonvoy dam olishni taklif qiladi. */
export function RestGate() {
  const [open, setOpen] = useState(false);
  const vaqt = useRef<number>(undefined);
  vaqt.current = useProfile()?.vaqt;
  useEffect(() => {
    let active = Date.now();
    const touch = () => (active = Date.now());
    window.addEventListener("pointerdown", touch);
    window.addEventListener("keydown", touch);
    const id = setInterval(() => {
      if (document.hidden || Date.now() - active > 60_000) return;
      const n = actions.daqiqa();
      if (n && n % (vaqt.current ?? VAQT.odatiy) === 0) setOpen(true);
    }, 60_000);
    return () => {
      clearInterval(id);
      window.removeEventListener("pointerdown", touch);
      window.removeEventListener("keydown", touch);
    };
  }, []);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal aria-label="Dam olish vaqti" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-fon-osmon p-5 text-center">
      <Momiq mood="think" className="w-40" />
      <p className="text-3xl font-extrabold text-balance">Men biroz charchadim. Dam olaylikmi?</p>
      <p className="max-w-sm text-xl font-medium">Suv ich, derazadan uzoqqa qara. Hamma yutug‘ing joyida turadi.</p>
      <a href="/" className="tugma w-full max-w-sm">
        Dam olaman
      </a>
      <button type="button" className="tugma tugma--oq w-full max-w-sm" onClick={() => setOpen(false)}>
        Yana ozgina o‘ynayman
      </button>
    </div>
  );
}
