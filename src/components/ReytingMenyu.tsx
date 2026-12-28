"use client";
import Link from "next/link";
import { cloneElement } from "react";
import { useReytingBor } from "@/lib/reyting-mijoz";
import { Menyu } from "./qismlar";

const ReytingIkon = () => (
  <svg viewBox="0 0 24 24" width={25} height={25} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M9 20V5h6v15M9 11H3.5v9h17v-6H15" />
  </svg>
);

/** Xarita menyusi. Reyting ulangan bo‘lsa, menyuga uchinchi joy qo‘shiladi, ulanmagan bo‘lsa menyu avvalgidek */
export function ReytingMenyu() {
  const bor = useReytingBor();
  const menyu = Menyu({ joy: "xarita" });
  if (!bor) return menyu;
  return cloneElement(
    menyu,
    undefined,
    menyu.props.children,
    <Link href="/reyting" className="bosiladi" data-reyting>
      <ReytingIkon />
      Reyting
    </Link>,
  );
}
