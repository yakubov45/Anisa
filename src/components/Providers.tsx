"use client";
import { MotionConfig } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { rasmlarniKuzat } from "@/lib/rasm-qayta";
import { reytingniKuzat } from "@/lib/reyting-mijoz";
import { useAppState, useProfile } from "@/lib/store";
import { RestGate } from "./Bored";
import { Momiq, preloadMomiq } from "./Momiq";

/** Profil tanlanmaguncha faqat profil sahifasi ochiladi. */
export function Providers({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  const profile = useProfile();
  const path = usePathname();
  const router = useRouter();
  // 5-sinf va undan katta bolalarga bolalarcha bezak kamayadi (globals.css)
  useEffect(() => {
    document.documentElement.toggleAttribute("data-katta", (profile?.grade ?? 0) >= 5);
  }, [profile?.grade]);
  useEffect(preloadMomiq, []);
  useEffect(reytingniKuzat, []);
  useEffect(rasmlarniKuzat, []);
  const lost = !!state && !profile && path !== "/profil";
  useEffect(() => {
    if (lost) router.replace("/profil");
  }, [lost, router]);
  return (
    <MotionConfig reducedMotion="user">
      {!state || lost ? (
        <div className="flex min-h-dvh items-center justify-center">
          <Momiq className="w-40" />
        </div>
      ) : (
        <>
          {children}
          <RestGate />
        </>
      )}
    </MotionConfig>
  );
}
