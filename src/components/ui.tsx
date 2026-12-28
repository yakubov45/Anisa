"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { actions, useAppState, useProfile } from "@/lib/store";
import { ORQAGA } from "./Ekran";
import { Momiq, type Mood } from "./Momiq";
import { OrqagaIkon, OvozIkon, Tanga } from "./qismlar";
import { Rasm } from "./Rasm";
import { Speak } from "./Speak";

export function SoundToggle() {
  const on = useAppState()?.sound ?? true;
  return (
    <button type="button" className="kichik-tugma bosiladi" aria-pressed={on} aria-label={on ? "Tovushni o‘chirish" : "Tovushni yoqish"} onClick={actions.toggleSound}>
      <span className="ovoz-holati" data-ochiq={on ? undefined : ""}>
        <OvozIkon />
      </span>
    </button>
  );
}

export function TopBar({ back, children }: { back?: string; children?: ReactNode }) {
  return (
    <header className="sahifa-tepa">
      {back && (
        <Link href={back} transitionTypes={ORQAGA} className="kichik-tugma bosiladi" aria-label="Orqaga">
          <OrqagaIkon />
        </Link>
      )}
      <div className="min-w-0 flex-1">{children}</div>
      <SoundToggle />
      <Tanga />
    </header>
  );
}

/** Qoplonvoy va uning gapi. Ekrandagi asosiy matn shu yerda. */
export function Says({ text, mood = "idle", small }: { text: string; mood?: Mood; small?: string }) {
  const p = useProfile();
  return (
    <div className="flex items-end gap-2">
      <span data-momiq className="block w-20 shrink-0 sm:w-28">
        <Momiq mood={mood} worn={p?.worn} className="w-full" />
      </span>
      <div className="relative mb-3 min-w-0 flex-1 rounded-[26px] rounded-bl-md bg-white px-4 py-3 shadow-[0_5px_0_var(--karta-lab)] sm:px-5">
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
  <div className="sahifa-past">{children}</div>
);

export type SahifaFoni = "osmon" | "pushti" | "yalpiz";
/** Bitta sahifa. Fon rangi fanniki: matematika osmon, ingliz tili pushti, rus tili yalpiz */
export const Page = ({ children, fon = "osmon" }: { children: ReactNode; fon?: SahifaFoni }) => (
  <main className="sahifa" data-fon={fon}>
    <div className="sahifa-ustun">{children}</div>
  </main>
);
