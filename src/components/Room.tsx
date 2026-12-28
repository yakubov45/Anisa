import type { Profile } from "@/engine/profile";
import { itemById } from "@/shop/items";
import { MomiqArt, type Mood } from "./Momiq";
import { rasmUrl } from "./Rasm";

/** Momiqning xonasi: olingan narsalar shu yerda turadi. */
export function Room({ profile, mood = "idle" }: { profile: Profile; mood?: Mood }) {
  const { worn } = profile;
  return (
    <svg viewBox="0 0 400 360" className="block w-full rounded-[28px]" role="img" aria-label="Momiqning xonasi">
      <defs>
        <linearGradient id="devor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9c9" />
          <stop offset="1" stopColor="#ffd2b0" />
        </linearGradient>
        <linearGradient id="taxta" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c98a50" />
          <stop offset="1" stopColor="#e9b87f" />
        </linearGradient>
        <linearGradient id="soya" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a3f14" stopOpacity="0.28" />
          <stop offset="1" stopColor="#7a3f14" stopOpacity="0" />
        </linearGradient>
        <clipPath id="oyna">
          <rect x="35" y="45" width="104" height="118" rx="50" />
        </clipPath>
      </defs>
      <rect width="400" height="250" fill="url(#devor)" />
      <rect y="246" width="400" height="114" fill="url(#taxta)" />
      <path d="M0 278H400 M0 316H400" stroke="#a96c37" strokeOpacity="0.45" strokeWidth="2.5" />
      <rect y="246" width="400" height="26" fill="url(#soya)" />
      <rect y="238" width="400" height="10" fill="#fff6e8" />
      <rect x="26" y="36" width="122" height="136" rx="58" fill="#fff" />
      <g clipPath="url(#oyna)">
        <image href="/rasm/fon/otloq.webp" x="-18" y="-50" width="240" height="240" />
        <image href={rasmUrl("☀️")} x="98" y="50" width="34" height="34" />
      </g>
      <path d="M87 45 V163 M35 108 H139" stroke="#fff" strokeWidth="5" />
      <image href={rasmUrl("🖼️")} x="180" y="22" width="78" height="78" />
      <image href={rasmUrl("🪴")} x="2" y="168" width="92" height="92" />
      {itemById(worn.devor)?.art}
      {itemById(worn.pol)?.art}
      <ellipse cx="204" cy="328" rx="78" ry="11" fill="#5b2f12" opacity="0.22" />
      <svg x="108" y="116" width="192" height="218" viewBox="20 0 230 262">
        <MomiqArt mood={mood} worn={worn} />
      </svg>
      {itemById(worn.hayvon)?.art}
    </svg>
  );
}
