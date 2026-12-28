"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { actions, useAppState, useProfile } from "@/lib/store";
import { ORQAGA } from "./Ekran";
import { BackIcon, Coin, SpeakerIcon } from "./icons";
import { Momiq, type Mood } from "./Momiq";
import { Fon, Rasm, type FonNomi } from "./Rasm";
import { Speak } from "./Speak";

export function CoinBadge() {
  const p = useProfile();
  return (
    <span className="flex min-h-12 items-center gap-1.5 rounded-2xl bg-white px-3 text-xl font-bold tabular-nums" aria-label={`${p?.coins ?? 0} tanga`}>
      <Coin />
      <span data-tanga>{p?.coins ?? 0}</span>
    </span>
  );
}

export function SoundToggle() {
  const on = useAppState()?.sound ?? true;
  return (
    <button type="button" className="tugma tugma--oq !px-3" aria-pressed={on} aria-label={on ? "Tovushni o‘chirish" : "Tovushni yoqish"} onClick={actions.toggleSound}>
      <SpeakerIcon off={!on} />
    </button>
  );
}

export function TopBar({ back, children }: { back?: string; children?: ReactNode }) {
  return (
    <header className="flex items-center gap-2 py-3">
      {back && (
        <Link href={back} transitionTypes={ORQAGA} className="tugma tugma--oq !px-3" aria-label="Orqaga">
          <BackIcon />
        </Link>
      )}
      <div className="min-w-0 flex-1">{children}</div>
      <CoinBadge />
      <SoundToggle />
    </header>
  );
}

/** Momiq va uning gapi. Ekrandagi asosiy matn shu yerda. */
export function Says({ text, mood = "idle", small }: { text: string; mood?: Mood; small?: string }) {
  const p = useProfile();
  return (
    <div className="flex items-end gap-2">
      <span data-momiq className="block w-20 shrink-0 sm:w-28">
        <Momiq mood={mood} worn={p?.worn} className="w-full" />
      </span>
      <div className="relative mb-3 min-w-0 flex-1 rounded-3xl rounded-bl-md bg-white px-4 shadow-[0_5px_0_var(--karta-lab)] py-3 sm:px-5">
        <p data-savol className="text-xl font-semibold leading-snug sm:text-2xl">
          <Rasm of={text} />
        </p>
        {small && <p className="mt-1 text-base font-medium leading-snug text-siyoh-och">{small}</p>}
      </div>
      <div className="mb-3 empty:hidden">
        <Speak text={text} auto={(p?.grade ?? 1) <= 2} />
      </div>
    </div>
  );
}

/** Pastda turadigan asosiy tugma */
export const Bottom = ({ children }: { children: ReactNode }) => (
  <div className="mt-auto flex flex-col items-stretch gap-3 pt-4 pb-5">{children}</div>
);

export const Page = ({ children, fon = "sokin", jonli }: { children: ReactNode; fon?: FonNomi; jonli?: boolean }) => (
  <>
    <Fon nom={fon} jonli={jonli} />
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4">{children}</main>
  </>
);
