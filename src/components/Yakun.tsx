"use client";
/** Yakun ekrani (dizayn/html/DarajaYakuni.html). Matematika darajasi va til darsi uchun bitta qolip. */
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { ORQAGA } from "./Ekran";
import { OrqagaIkon, rasm } from "./qismlar";
import "./yakun.css";

/** Bayram nuqtalari: to‘rtta halqa, markazi qahramonda */
const HALQA = [
  { r: 196, n: 18, bosh: 6.7, olcham: 6, rang: "#ffb01f" },
  { r: 236, n: 24, bosh: 10, olcham: 5, rang: "#17b3b8" },
  { r: 276, n: 30, bosh: 0, olcham: 4.5, rang: "#ff8fa8" },
  { r: 316, n: 36, bosh: 3.3, olcham: 4, rang: "#6c86ea" },
];
const NUQTA = HALQA.flatMap((h) =>
  Array.from({ length: h.n }, (_, i) => {
    const b = ((h.bosh + (360 / h.n) * i) * Math.PI) / 180;
    return { x: (195 + h.r * Math.cos(b)).toFixed(1), y: (300 + h.r * Math.sin(b)).toFixed(1), r: h.olcham, rang: h.rang };
  }),
);

const YULDUZ_YOQ = (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M12 2.8l2.7 5.7 6.2.8-4.5 4.3 1.1 6.2L12 16.8l-5.5 3 1.1-6.2L3.1 9.3l6.2-.8z" fill="#1b379f" stroke="#6c86ea" strokeWidth="1.1" strokeLinejoin="round" strokeDasharray="1.8 1.6" />
  </svg>
);

export interface HisobQatori {
  rasm: string;
  matn: string;
  tanga: number;
}

interface YakunProps {
  orqaga: string;
  sarlavha: string;
  izoh?: string;
  /** Berilmasa, yulduzlar qatori yo‘q (til darsi) */
  yulduz?: number;
  /** Sinovdan o‘tdimi (til darsi) */
  tugadi?: boolean;
  /** Tanga hisobi qatorma-qator */
  hisob?: HisobQatori[];
  jami?: number;
  /** Munchoqlar yoki boshqa narsa: sarlavha ostida */
  children?: ReactNode;
  tugmalar: ReactNode;
  /** Orqaga bosilganda tugagan o‘yin yopilsin */
  onOrqaga?: (e: MouseEvent) => void;
}

export function Yakun({ orqaga, sarlavha, izoh, yulduz, tugadi, hisob = [], jami = 0, children, tugmalar, onOrqaga }: YakunProps) {
  return (
    <main className="yakun" data-yulduz={yulduz} data-tugadi={tugadi}>
      <svg className="yakun-nuqta" viewBox="0 0 390 620" aria-hidden>
        {NUQTA.map((n) => (
          <circle key={`${n.x} ${n.y}`} cx={n.x} cy={n.y} r={n.r} fill={n.rang} />
        ))}
      </svg>
      <Link href={orqaga} transitionTypes={ORQAGA} className="kichik-tugma bosiladi yakun-orqaga" aria-label="Darslar yo‘liga qaytish" onClick={onOrqaga}>
        <OrqagaIkon />
      </Link>
      <div className="yakun-tepa" data-yulduzli={yulduz === undefined ? undefined : ""}>
        {yulduz !== undefined && (
          <div className="yakun-yulduzlar" role="img" aria-label={`3 ta yulduzdan ${yulduz} tasi olindi`}>
            {[1, 2, 3].map((n) => (
              <span key={n}>{n <= yulduz ? <img src={rasm("yulduz")} alt="" /> : YULDUZ_YOQ}</span>
            ))}
          </div>
        )}
        <img className="yakun-qoplon" src={rasm("qoplon-quvonch")} alt="Qoplonvoy quvonyapti" width={268} height={289} />
      </div>
      <div className="yakun-varaq">
        <h1>{sarlavha}</h1>
        {izoh && <p className="yakun-izoh">{izoh}</p>}
        {children}
        {hisob.length > 0 && (
          <ul className="yakun-hisob">
            {hisob.map((q) => (
              <li key={q.matn}>
                <img src={rasm(q.rasm)} alt="" width={32} height={32} />
                <span>{q.matn}</span>
                <b>+{q.tanga}</b>
              </li>
            ))}
          </ul>
        )}
        {jami > 0 && (
          <p className="yakun-jami" data-jami={jami}>
            <img src={rasm("tanga")} alt="" width={36} height={38} />+{jami} tanga
          </p>
        )}
        <div className="yakun-tugmalar">{tugmalar}</div>
      </div>
    </main>
  );
}
