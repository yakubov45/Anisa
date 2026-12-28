"use client";
import { motion } from "framer-motion";
import { itemById, type Slot } from "@/shop/items";
import { rasmUrl } from "./Rasm";

export type Mood = "idle" | "happy" | "think" | "help";

/** Yuz va tana rasmlari: help — idle bilan bir xil yuz, yonida chiroq */
const face = (mood: Mood) => (mood === "help" ? "idle" : mood);
const Layer = ({ src }: { src: string }) => <image href={`/rasm/momiq/${src}.webp`} x="20" y="0" width="230" height="262" />;

/** Kayfiyat almashganda yuz miltillamasligi uchun oldindan yuklanadi */
export const preloadMomiq = () => {
  for (const m of ["idle", "happy", "think"]) for (const p of ["tana", "bosh"]) new Image().src = `/rasm/momiq/${p}-${m}.webp`;
};

/** Momiq — qor qoploni bolasi. Hamma joyda bolaga hamroh. */
export function MomiqArt({ mood = "idle", worn = {}, sign = false }: { mood?: Mood; worn?: Partial<Record<Slot, string>>; sign?: boolean }) {
  return (
    <g>
      <Layer src={`tana-${face(mood)}`} />
      {itemById(worn.boyin)?.art}
      <Layer src={`bosh-${face(mood)}`} />
      <g transform={mood === "think" ? "rotate(-5 120 91)" : undefined}>
        {itemById(worn.koz)?.art}
        {itemById(worn.bosh)?.art}
      </g>
      {sign && (mood === "help" || mood === "think") && <image href={rasmUrl(mood === "help" ? "💡" : "💭")} x="196" y="0" width="54" height="54" />}
    </g>
  );
}

export function Momiq({
  mood = "idle",
  worn,
  className = "",
}: {
  mood?: Mood;
  worn?: Partial<Record<Slot, string>>;
  className?: string;
}) {
  return (
    <motion.svg
      viewBox="20 0 230 262"
      className={className}
      aria-hidden
      key={mood === "happy" ? "happy" : "calm"}
      animate={mood === "happy" ? { y: [0, -14, 0, -8, 0] } : { y: 0 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
    >
      <MomiqArt mood={mood} worn={worn} sign />
    </motion.svg>
  );
}
