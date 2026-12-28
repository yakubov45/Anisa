/** Hamma rasmlar tayyor 3D to‘plamdan: public/rasm (manbasi va litsenziyasi: public/rasm/MANBA.md). */
const EMOJI = /(?:[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*)/gu;

/** Matndagi hamma emojilar */
export const belgilar = (text: string) => text.match(EMOJI) ?? [];

export const rasmUrl = (emoji: string) =>
  `/rasm/belgi/${[...emoji]
    .map((c) => c.codePointAt(0)!.toString(16).padStart(4, "0"))
    .filter((c) => c !== "fe0f")
    .join("-")}.webp`;

const Bitta = ({ e, className }: { e: string; className: string }) => (
  // Kichik webp fayllar: next/image qayta ishlashiga hojat yo‘q
  <img src={rasmUrl(e)} alt="" draggable={false} decoding="async" className={`inline-block size-[1.15em] max-w-none shrink-0 align-[-0.2em] select-none ${className}`} />
);

/** Matn ichidagi har bir emoji o‘rniga 3D rasm qo‘yadi. O‘lchami atrofdagi matn o‘lchamiga bog‘liq. */
export function Rasm({ of, className = "" }: { of: string; className?: string }) {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of of.matchAll(EMOJI)) {
    if (m.index > at) out.push(of.slice(at, m.index));
    out.push(<Bitta key={m.index} e={m[0]} className={className} />);
    at = m.index + m[0].length;
  }
  if (at < of.length) out.push(of.slice(at));
  return <>{out}</>;
}

export type FonNomi = "otloq" | "qasr" | "archazor" | "sokin" | "qum";

/** Sahifa ortidagi manzara. "jonli" bo‘lsa, bulutlar sekin suzadi. */
export const Fon = ({ nom, jonli }: { nom: FonNomi; jonli?: boolean }) => (
  <div className="fon" style={{ backgroundImage: `url(/rasm/fon/${nom}.webp)` }} aria-hidden>
    {jonli && (
      <>
        <img src={rasmUrl("☀️")} alt="" className="fon-quyosh" />
        {[0, 1, 2].map((i) => (
          <img key={i} src={rasmUrl("☁️")} alt="" className={`fon-bulut fon-bulut-${i}`} />
        ))}
      </>
    )}
  </div>
);
