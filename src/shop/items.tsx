import type { ReactNode } from "react";
import { rasmUrl } from "@/components/Rasm";

/** Har joyga bir vaqtda bitta narsa. Kiyimlar Qoplonvoyga kiydiriladi, qolganlari yonida turadi */
export type Slot = "bosh" | "koz" | "boyin" | "hayvon" | "pol" | "devor" | "koptok" | "varrak" | "choynak" | "raketa";
/** Do‘kondagi bo‘limi */
export type Tur = "kiyim" | "oyin" | "xona";

export interface ShopItem {
  id: string;
  name: string;
  price: number;
  slot: Slot;
  tur: Tur;
  /** Kartadagi eni, px (dizayn/html/Dokon.html) */
  en: number;
  art: ReactNode;
}

const rasm = (src: string) => <img src={src} alt="" draggable={false} decoding="async" />;

export const shopItems: ShopItem[] = [
  { id: "doppi", name: "Do‘ppi", price: 40, slot: "bosh", tur: "kiyim", en: 100, art: rasm("/rasmlar/doppi.webp") },
  { id: "sharf", name: "Sharf", price: 30, slot: "boyin", tur: "kiyim", en: 85, art: rasm("/rasmlar/sharf.webp") },
  { id: "koptok", name: "Koptok", price: 45, slot: "koptok", tur: "oyin", en: 84, art: rasm("/rasmlar/koptok.webp") },
  { id: "varrak", name: "Varrak", price: 60, slot: "varrak", tur: "oyin", en: 54, art: rasm("/rasmlar/varrak.webp") },
  { id: "kozoynak", name: "Ko‘zoynak", price: 70, slot: "koz", tur: "kiyim", en: 113, art: rasm("/rasm/kozoynak.webp") },
  { id: "choynak", name: "Choynak", price: 80, slot: "choynak", tur: "xona", en: 113, art: rasm("/rasmlar/choynak.webp") },
  {
    id: "gilam",
    name: "Atlas gilam",
    price: 90,
    slot: "pol",
    tur: "xona",
    en: 113,
    // Tayyor 3D rasmi hali yo‘q (kerak-rasmlar.md). Olganlardan yo‘qolib qolmasin deb eski chizmasi turibdi
    art: (
      <svg viewBox="50 270 300 90">
        <path d="M92 276 L308 276 L344 346 L56 346Z" fill="#DC3F59" />
        <path d="M106 283 L294 283 L324 339 L76 339Z" fill="#FFC83D" />
        <path d="M115 288 L285 288 L311 334 L89 334Z" fill="#07808E" />
        {[140, 200, 260].map((x, i) => (
          <g key={x} transform={`translate(${200 + (x - 200) * 1.1} 311)`}>
            <path d="M0 -19 L24 0 L0 19 L-24 0Z" fill={i === 1 ? "#DC3F59" : "#fff"} />
            <path d="M0 -11 L13 0 L0 11 L-13 0Z" fill="#FFC83D" />
          </g>
        ))}
        <path d="M56 346 v8 M76 346 v8 M100 346 v8 M130 346 v8 M160 346 v8 M200 346 v8 M240 346 v8 M270 346 v8 M300 346 v8 M324 346 v8 M344 346 v8" stroke="#FFC83D" strokeWidth="3" />
      </svg>
    ),
  },
  { id: "raketa", name: "Raketa", price: 150, slot: "raketa", tur: "oyin", en: 57, art: rasm("/rasmlar/raketa.webp") },
  { id: "toshbaqa", name: "Toshbaqa", price: 150, slot: "hayvon", tur: "oyin", en: 88, art: rasm(rasmUrl("🐢")) },
  { id: "teleskop", name: "Teleskop", price: 250, slot: "devor", tur: "xona", en: 88, art: rasm(rasmUrl("🔭")) },
];

export const itemById = (id: string | undefined) => shopItems.find((i) => i.id === id);
