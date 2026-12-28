import type { ReactNode } from "react";
import { rasmUrl } from "@/components/Rasm";

/** Har joyga bir vaqtda bitta narsa: boshga do‘ppi, xonaga gilam ... */
export type Slot = "bosh" | "koz" | "boyin" | "hayvon" | "pol" | "devor";

export interface ShopItem {
  id: string;
  name: string;
  price: number;
  slot: Slot;
  /** Kiyimlar Momiq chizmasi (240×260), jihozlar xona chizmasi (400×360) o‘lchamida */
  art: ReactNode;
  /** Do‘kon oynasida ko‘rinadigan qismi */
  box: string;
}

/** Momiqqa moslab tayyorlangan kiyim rasmi */
const kiyim = (nom: string) => <image href={`/rasm/momiq/${nom}.webp`} x="20" y="0" width="230" height="262" />;

export const shopItems: ShopItem[] = [
  { id: "sharf", name: "Qizil sharf", price: 30, slot: "boyin", box: "50 156 140 76", art: kiyim("sharf") },
  { id: "doppi", name: "Do‘ppi", price: 40, slot: "bosh", box: "70 20 100 48", art: kiyim("doppi") },
  { id: "kozoynak", name: "Yulduzli ko‘zoynak", price: 70, slot: "koz", box: "56 68 128 64", art: kiyim("kozoynak") },
  {
    id: "gilam",
    name: "Atlas gilam",
    price: 90,
    slot: "pol",
    box: "50 270 300 90",
    art: (
      <g>
        <path d="M92 276 L308 276 L344 346 L56 346Z" fill="#DC3F59" />
        <path d="M106 283 L294 283 L324 339 L76 339Z" fill="#FFC83D" />
        <path d="M115 288 L285 288 L311 334 L89 334Z" fill="#07808E" />
        {[140, 200, 260].map((x, i) => (
          <g key={x} transform={`translate(${200 + (x - 200) * 1.1} 311)`}>
            <path d="M0 -19 L24 0 L0 19 L-24 0Z" fill={i === 1 ? "#DC3F59" : "#fff"} />
            <path d="M0 -11 L13 0 L0 11 L-13 0Z" fill="#FFC83D" />
          </g>
        ))}
        <path d="M56 346 v8 M76 346 v8 M100 346 v8 M130 346 v8 M160 346 v8 M200 346 v8 M240 346 v8 M270 346 v8 M300 346 v8 M324 346 v8 M344 346 v8" stroke="#fff" strokeWidth="3" />
      </g>
    ),
  },
  { id: "toshbaqa", name: "Toshbaqa Toshvoy", price: 150, slot: "hayvon", box: "8 262 100 84", art: <image href={rasmUrl("🐢")} x="8" y="252" width="100" height="100" /> },
  { id: "teleskop", name: "Teleskop", price: 250, slot: "devor", box: "276 168 122 122", art: <image href={rasmUrl("🔭")} x="276" y="168" width="122" height="122" /> },
];

export const itemById = (id: string | undefined) => shopItems.find((i) => i.id === id);
