import { rasm } from "./qismlar";

const base = { width: 28, height: 28, viewBox: "0 0 28 28", fill: "none", stroke: "currentColor", strokeWidth: 3.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const EraseIcon = () => (
  <svg {...base}>
    <path d="M10 6 H24 V22 H10 L3 14Z" />
    <path d="M14 11 L20 17 M20 11 L14 17" />
  </svg>
);
export const Coin = ({ size = 28 }: { size?: number }) => <img src={rasm("tanga")} alt="" width={size} height={size} className="max-w-none shrink-0 object-contain" />;
