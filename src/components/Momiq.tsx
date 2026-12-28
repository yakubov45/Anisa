import type { Slot } from "@/shop/items";
import { rasm } from "./qismlar";

export type Mood = "idle" | "happy" | "think" | "help";

const HOLAT = { idle: "qoplon-salom", happy: "qoplon-quvonch", think: "qoplon-oyla", help: "qoplon-korsat" } as const;

/** Kayfiyat almashganda rasm miltillamasligi uchun oldindan yuklanadi */
export const preloadMomiq = () => {
  for (const nom of Object.values(HOLAT)) new Image().src = rasm(nom);
};

/** Qoplonvoy: hamma joyda bolaga hamroh. Do‘ppi va ko‘zoynak qo‘l silkigan rasmida ko‘rinadi, boshqa turishlari uchun kiyimli rasm hali yo‘q */
export function Momiq({ mood = "idle", worn, className = "" }: { mood?: Mood; worn?: Partial<Record<Slot, string>>; className?: string }) {
  const kiyingan = mood === "idle";
  return (
    <span className={`qoplon ${className}`} aria-hidden>
      <img src={rasm(kiyingan && worn?.bosh === "doppi" ? "qoplon-doppi" : HOLAT[mood])} alt="" width={160} height={179} draggable={false} />
      {kiyingan && worn?.koz === "kozoynak" && <img src="/rasm/kozoynak.webp" alt="" className="qoplon-kozoynak" />}
    </span>
  );
}
