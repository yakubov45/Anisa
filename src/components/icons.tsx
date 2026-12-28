import { rasmUrl } from "./Rasm";

const base = { width: 28, height: 28, viewBox: "0 0 28 28", fill: "none", stroke: "currentColor", strokeWidth: 3.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const BackIcon = () => (
  <svg {...base}>
    <path d="M17 5 L8 14 L17 23" />
  </svg>
);
export const SpeakerIcon = ({ off }: { off?: boolean }) => <img src={rasmUrl(off ? "🔇" : "🔊")} alt="" className="size-9 max-w-none brightness-[0.55] contrast-125 saturate-200" />;
export const EraseIcon = () => (
  <svg {...base}>
    <path d="M10 6 H24 V22 H10 L3 14Z" />
    <path d="M14 11 L20 17 M20 11 L14 17" />
  </svg>
);
const Img = ({ e, size, className = "" }: { e: string; size: number; className?: string }) => <img src={rasmUrl(e)} alt="" width={size} height={size} className={`max-w-none shrink-0 ${className}`} />;
export const CheckIcon = ({ size = 28 }: { size?: number }) => (
  <svg {...base} width={size} height={size} strokeWidth={4.5}>
    <path d="M6 15 L12 21 L23 8" />
  </svg>
);
export const Star = ({ on, size = 24 }: { on: boolean; size?: number }) => <Img e="⭐" size={size} className={on ? "" : "opacity-35 grayscale"} />;
export const Coin = ({ size = 28 }: { size?: number }) => <Img e="🪙" size={size} />;
