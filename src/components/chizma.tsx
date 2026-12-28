/** Matematik sxemalar: tekis rangli SVG, faqat tokens.css palitrasi. Buyumlar chizilmaydi, tayyor rasmlardan qo‘yiladi. */
import type { ReactNode } from "react";
import { bolishQadamlari, type BolishQadami } from "@/lib/bolish";
import { BUYUM_RASMI } from "@/lib/buyum";
import type { KasrRasm, Toplam, Visual } from "@/lib/types";
import { rasm } from "./qismlar";
import { rasmUrl } from "./Rasm";
import { guruhla } from "./Son";

type Of<K extends Visual["t"]> = Extract<Visual, { t: K }>;
const W = 340;
const nta = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i);

const Chizma = ({ boy, en = W, nom, children }: { boy: number; en?: number; nom: string; children: ReactNode }) => (
  <svg viewBox={`0 0 ${en} ${boy}`} className="chizma" role="img" aria-label={nom}>
    {children}
  </svg>
);

/** Yozuv: kasr ustma-ust, uzunligi enga sig‘maydigani kichrayadi */
export function Yozuv({ x, y, of, katta = 20, en = Infinity, rang = "var(--siyoh)" }: { x: number; y: number; of: string; katta?: number; en?: number; rang?: string }) {
  // 3/4, −3/4, 2 1/3. Surati so‘ralsa: ?/6
  const m = of.match(/^(?:(−?\d+) |(−))?(\d+|\?)\/(\d+)$/);
  const kasr = m ? { butun: m[1] ?? m[2] ?? "", n: m[3], d: m[4] } : null;
  if (!kasr) {
    const matn = guruhla(of);
    const k = Math.min(katta, en / (matn.length * 0.62));
    return (
      <text x={x} y={y} fontSize={k} fill={rang}>
        {matn}
      </text>
    );
  }
  const k = katta * 0.82;
  const eni = Math.max(kasr.n.length, kasr.d.length) * k * 0.62;
  const chap = kasr.butun ? kasr.butun.length * katta * 0.62 : 0;
  const ox = x + chap / 2;
  return (
    <g fill={rang}>
      {kasr.butun && (
        <text x={ox - eni / 2 - chap / 2 - 3} y={y} fontSize={katta}>
          {kasr.butun}
        </text>
      )}
      <text x={ox} y={y - k * 0.56} fontSize={k}>
        {kasr.n}
      </text>
      <path d={`M${ox - eni / 2 - 2} ${y}h${eni + 4}`} stroke={rang} strokeWidth={k * 0.11} strokeLinecap="round" />
      <text x={ox} y={y + k * 0.62} fontSize={k}>
        {kasr.d}
      </text>
    </g>
  );
}

/* ---------- Buyumlar uyumi ---------- */

const EN_BOY = { onlik: 2.7 } as Record<string, number>;
const SHAR = "🔵";
const suret = (item: string) => (item === SHAR ? rasmUrl(SHAR) : rasm(item in BUYUM_RASMI ? BUYUM_RASMI[item as keyof typeof BUYUM_RASMI] : item));

/** Narsalarni to‘rtburchakka eng yirik holda joylaydi: 5 talik qatorlar, sanash oson bo‘lsin. juft: qatorda ikkita beshlik */
function Uyum({ t, x, y, en, boy, eng = 34, juft, g = 3 }: { t: (Omit<Toplam, "item"> & { item: string })[]; x: number; y: number; en: number; boy: number; eng?: number; juft?: boolean; g?: number }) {
  const joyla = (s: number) => {
    let past = 0;
    const joy: { item: string; x: number; y: number; w: number; xira: boolean }[] = [];
    const ora = juft ? 10 : 0;
    for (const { item, n, xira = 0 } of t) {
      const w = s * (EN_BOY[item] ?? 1);
      const sig = Math.floor((en - ora + g) / (w + g));
      if (juft && sig < 10) return null;
      if (!sig && n) return null;
      const ustun = juft ? 10 : Math.min(sig, item === "onlik" ? 5 : n > 6 || n === 5 ? 5 : n > 4 ? 3 : n);
      for (const i of nta(n)) {
        const qator = Math.floor(i / ustun);
        const shu = Math.min(ustun, n - qator * ustun);
        joy.push({ item, w, x: x + en / 2 - ((juft ? ustun : shu) * (w + g) - g + ora) / 2 + (i % ustun) * (w + g) + (i % ustun > 4 ? ora : 0), y: past + qator * (s + g), xira: i >= n - xira });
      }
      past += Math.ceil(n / Math.max(1, ustun)) * (s + g);
    }
    return past - g <= boy ? { joy, boyi: past - g } : null;
  };
  let s = eng;
  let j = joyla(s);
  // Joy qancha tor bo‘lmasin, hammasi chiziladi: yo‘qolib qolgan olma — noto‘g‘ri misol
  while (!j && s > 1) j = joyla((s -= 0.5));
  return j && j.joy.map((o, i) => <image key={i} href={suret(o.item)} x={o.x} y={y + (boy - j.boyi) / 2 + o.y} width={o.w} height={s} opacity={o.xira ? 0.25 : 1} />);
}

/** Olma 20 tadan oshsa, o‘ntadan qutiga solinadi: mayda bo‘lib ketmaydi, sanash ham oson */
const qutila = (t: Toplam[]): Toplam[] => t.flatMap((x) => (x.item === "olma" && x.n > 20 && !x.xira ? [{ item: "onlik" as const, n: Math.floor(x.n / 10) }, { item: "olma" as const, n: x.n % 10 }] : [x]));

export const ToplamRasm = ({ v }: { v: Of<"toplam"> }) => {
  // Ko‘p narsa: har qatorda 10 tadan, o‘rtasi ochiq
  if (v.narsa.n > 20) {
    const boy = Math.min(172, Math.ceil(v.narsa.n / 10) * 29 + 4);
    return (
      <Chizma boy={boy} en={290} nom={`${v.narsa.n} ta`}>
        <Uyum t={[v.narsa]} x={0} y={2} en={290} boy={boy - 4} eng={26} juft />
      </Chizma>
    );
  }
  const qator = Math.ceil(v.narsa.n / 5);
  // Bitta quti 10 ta olmaning qatoridek keng: ichidagilari sanaladi
  const eng = v.narsa.item === "onlik" && v.narsa.n === 1 ? 85 : 48;
  const boy = Math.min(150, qator * (eng + 4) + 4);
  return (
    <Chizma boy={boy} en={290} nom={`${v.narsa.n} ta`}>
      <Uyum t={[v.narsa]} x={0} y={2} en={290} boy={boy - 4} eng={eng} />
    </Chizma>
  );
};

/** Teng guruhlar. 4 tadan oshsa, har qatorda 3 tadan, ortib qolgani o‘ngda punktir ichida */
export function Guruh({ v }: { v: Of<"guruh"> }) {
  const [H, g] = [166, 7];
  // Bola ulashayotganda qutilar o‘z holicha: ochilgan quti qaytib yopilib qolmaydi
  const yon = v.yon?.some((t) => t.item === "onlik") ? v.yon : v.yon && qutila(v.yon);
  const yonda = yon?.reduce((n, t) => n + t.n, 0) ?? 0;
  const qutida = yon?.reduce((n, t) => n + (t.item === "onlik" ? t.n : 0), 0) ?? 0;
  // Yonida narsa ko‘p bo‘lsa, unga ko‘proq joy: guruhlar hali bo‘sh bo‘lsa, yarmigacha
  const bosh = v.ichida.every((t) => !t.n);
  // Bola qutini ochilmagan holda sanaydi: ichida nechta ekani yozib qo‘yiladi
  const izoh = yon !== v.yon && yon!.length > v.yon!.length ? 24 : 0;
  const yonEn = yon ? (qutida > 4 || yonda > 20 ? (bosh ? 170 : qutida > 4 ? 128 : 106) : izoh ? 106 : yonda > 4 || qutida ? 88 : 62) : 0;
  const ustun = v.soni <= 4 ? v.soni : 3;
  // Guruh ko‘p: orasi zichlashadi, narsalar yirikroq turadi
  const chet = v.soni > 6 ? 4 : 7;
  const qator = Math.ceil(v.soni / ustun);
  const w = Math.min(150, (W - (yonEn && yonEn + g) - g * (ustun - 1)) / ustun);
  const h = (H - g * (qator - 1)) / qator;
  const chap = (W - ustun * w - g * (ustun - 1) - (yonEn && yonEn + g)) / 2;
  const nurli = (x: boolean) => (x ? { stroke: "var(--tilla)", strokeWidth: 4 } : {});
  return (
    <Chizma boy={H + 4} nom={`${v.soni} ta teng guruh`}>
      {nta(v.soni).map((i) => {
        const [x, y] = [chap + (i % ustun) * (w + g), 2 + Math.floor(i / ustun) * (h + g)];
        return (
          <g key={i}>
            <rect x={x + 2} y={y} width={w - 4} height={h} rx={14} fill="var(--fon-osmon)" {...nurli(v.glow === "ichida")} />
            <Uyum t={v.ichida} x={x + chet} y={y + chet - 1} en={w - 2 * chet} boy={h - 2 * chet + 2} eng={36} g={v.soni > 6 ? 1.5 : 3} />
          </g>
        );
      })}
      {yon && (
        <>
          <rect x={W - chap - yonEn + 2} y={2} width={yonEn - 4} height={H - izoh} rx={14} fill={v.glow === "yon" ? "var(--ogoh)" : "none"} stroke={v.glow === "yon" ? "var(--tilla)" : "var(--ikkinchi-lab)"} strokeWidth={3} strokeDasharray="7 6" />
          <Uyum t={yon} x={W - chap - yonEn + 7} y={8} en={yonEn - 14} boy={H - izoh - 12} eng={36} />
          {izoh > 0 && <Yozuv x={W - chap - yonEn / 2} y={H - 7} of="1 quti = 10" katta={17} en={yonEn - 4} rang="var(--siyoh-och)" />}
        </>
      )}
    </Chizma>
  );
}

/* ---------- Xona jadvali: har xonada munchoqlar ---------- */

export function Xona({ v }: { v: Of<"xona"> }) {
  const n = Math.max(...v.qator.map((q) => q.length));
  const H = 172;
  const w = Math.min(104, W / n);
  const chap = (W - w * n) / 2;
  const h = (H - 26) / v.qator.length;
  return (
    <Chizma boy={H} nom="Xona jadvali">
      {nta(n).map((i) => {
        const nur = v.glow === n - 1 - i;
        return (
          <g key={i}>
            <rect x={chap + i * w + 3} y={2} width={w - 6} height={H - 4} rx={14} fill={nur ? "var(--ogoh)" : "var(--fon-osmon)"} stroke={nur ? "var(--tilla)" : "none"} strokeWidth={3} />
            <Yozuv x={chap + (i + 0.5) * w} y={16} of={String(10 ** (n - 1 - i))} katta={17} en={w - 10} rang="var(--lojuvard-lab)" />
          </g>
        );
      })}
      {v.qator.map((q, r) => (
        <g key={r}>
          {r > 0 && <path d={`M${chap + 6} ${26 + r * h}H${W - chap - 6}`} stroke="var(--karta)" strokeWidth={5} />}
          {q.map((son, i) => (
            <Uyum
              key={i}
              t={[{ item: (n - i) % 2 ? "munchoq-kok" : "munchoq-tilla", n: son, xira: r === 0 ? v.xira?.[i] : 0 }]}
              x={chap + i * w + 8}
              y={28 + r * h}
              en={w - 16}
              boy={h - 7}
              eng={22}
            />
          ))}
        </g>
      ))}
    </Chizma>
  );
}

/* ---------- Yuzalar ---------- */

const YUZA_RANG = ["var(--ikkinchi)", "var(--ogoh)", "var(--togri-fon)", "var(--fon-pushti)", "var(--fon-osmon)", "var(--ochiq-emas)"];
/** Birinchi bo‘lak kattaroq: 20 va 3 ning farqi ko‘zga ko‘rinsin, lekin 3 ham yozuvga yetsin */
const ulush = (n: number) => (n === 1 ? [1] : n === 2 ? [0.62, 0.38] : [0.44, 0.31, 0.25]);

export function Yuza({ v }: { v: Of<"yuza"> }) {
  const [H, L, T] = [172, 46, 26];
  const [ex, by] = [ulush(v.eni.length), ulush(v.boyi.length)];
  const boshi = (u: number[], i: number) => u.slice(0, i).reduce((a, b) => a + b, 0);
  const [en, boy] = [W - L - 6, H - T - 4];
  return (
    <Chizma boy={H} nom="Ko‘paytirish yuzasi">
      {v.eni.map((n, i) => (
        <Yozuv key={i} x={L + (boshi(ex, i) + ex[i] / 2) * en} y={13} of={n ? String(n) : "?"} rang="var(--lojuvard)" />
      ))}
      {v.boyi.map((n, i) => (
        <Yozuv key={i} x={L / 2} y={T + (boshi(by, i) + by[i] / 2) * boy} of={n ? String(n) : "?"} rang="var(--lojuvard)" en={L - 4} />
      ))}
      {v.boyi.flatMap((_, r) =>
        v.eni.map((_, c) => {
          const i = r * v.eni.length + c;
          const [x, y, w, h] = [L + boshi(ex, c) * en, T + boshi(by, r) * boy, ex[c] * en, by[r] * boy];
          const s = v.ichi[i] ?? "";
          return (
            <g key={i}>
              <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} rx={12} fill={YUZA_RANG[i % 6]} stroke={v.glow === i ? "var(--tilla)" : s === "?" ? "var(--lojuvard)" : "none"} strokeWidth={4} strokeDasharray={s === "?" ? "9 7" : undefined} />
              <Yozuv x={x + w / 2} y={y + h / 2} of={s} katta={26} en={w - 14} />
            </g>
          );
        }),
      )}
    </Chizma>
  );
}

export function Katak({ v }: { v: Of<"katak"> }) {
  // Kasr yozuvi ikki qavatli: ostida ko‘proq joy kerak
  const past = v.tomon?.[0].includes("/") ? 44 : 28;
  const [H, L, B] = [172, v.tomon ? 62 : 6, v.tomon ? past : 4];
  const s = Math.min((W - L - 6) / v.eni, (H - B - 6) / v.boyi);
  const [en, boy] = [s * v.eni, s * v.boyi];
  const [x, y] = [(W - en + L - 6) / 2, 4 + (H - B - 6 - boy) / 2];
  const rang = (c: number, r: number) => {
    if (v.ustma) return c < v.ustma[0] && r < v.ustma[1] ? "var(--lojuvard)" : c < v.ustma[0] ? "var(--tilla)" : r < v.ustma[1] ? "var(--ikkinchi-lab)" : "var(--ochiq-emas)";
    const no = v.bolik ? c * v.boyi + r : r * v.eni + c;
    return no < (v.boya ?? 0) ? "var(--tilla)" : "var(--ikkinchi)";
  };
  return (
    <Chizma boy={H} nom={`${v.eni} ga ${v.boyi} katak`}>
      {v.toza ? (
        <rect x={x} y={y} width={en} height={boy} fill={v.boya ? "var(--tilla)" : "var(--ikkinchi)"} />
      ) : (
        nta(v.boyi).flatMap((r) => nta(v.eni).map((c) => <rect key={`${r}-${c}`} x={x + c * s} y={y + r * s} width={s} height={s} fill={rang(c, r)} stroke="var(--karta)" strokeWidth={s > 20 ? 2.5 : 1.4} />))
      )}
      {v.bolik && nta(v.eni + 1).map((c) => <path key={c} d={`M${x + c * s} ${y}v${boy}`} stroke="var(--siyoh)" strokeWidth={1.6} />)}
      <rect x={x} y={y} width={en} height={boy} rx={2} fill="none" stroke={v.chet ? "var(--tilla-lab)" : "var(--siyoh)"} strokeWidth={v.chet ? 6 : 2.5} strokeLinejoin="round" />
      {v.tomon && (
        <>
          <Yozuv x={x + en / 2} y={y + boy + past / 2 + 3} of={v.tomon[0]} rang="var(--lojuvard)" />
          <Yozuv x={x - 32} y={y + boy / 2} of={v.tomon[1]} en={56} rang="var(--lojuvard)" />
        </>
      )}
      {v.ichi && <Yozuv x={x + en / 2} y={y + boy / 2} of={v.ichi} katta={24} en={en - 12} />}
    </Chizma>
  );
}

/* ---------- Kasr ---------- */

/** Doira bo‘lagi: tepadan boshlab soat yo‘nalishida */
function tilim(cx: number, cy: number, r: number, d: number, i: number): string {
  if (d === 1) return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const nuqta = (k: number) => [cx + r * Math.sin((2 * Math.PI * k) / d), cy - r * Math.cos((2 * Math.PI * k) / d)].map((n) => n.toFixed(2)).join(" ");
  return `M${cx} ${cy}L${nuqta(i)}A${r} ${r} 0 ${d === 1 ? 1 : 0} 1 ${nuqta(i + 1)}Z`;
}
const bolakRangi = (k: KasrRasm, i: number) => {
  const jami = k.n + (k.yana ?? 0);
  if (i >= jami) return "var(--ikkinchi)";
  if (i >= jami - (k.xira ?? 0)) return "var(--ogoh)";
  return i < k.n ? "var(--tilla)" : "var(--lojuvard)";
};

/** Bitta kasr shaklining bo‘laklari. bos: bola tegib bo‘yaydi */
export function Bolaklar({ k, shakl, x, y, en, boy, bos }: { k: KasrRasm; shakl: "doira" | "lenta"; x: number; y: number; en: number; boy: number; bos?: (i: number) => void }) {
  const r = Math.min(en, boy) / 2;
  return nta(k.d).map((i) => {
    const xira = i >= k.n + (k.yana ?? 0) - (k.xira ?? 0) && i < k.n + (k.yana ?? 0);
    const umumiy = {
      fill: bolakRangi(k, i),
      stroke: xira ? "var(--tilla-lab)" : "var(--karta)",
      strokeWidth: xira ? 2 : k.d > 16 ? 1.6 : 3,
      strokeDasharray: xira ? "5 4" : undefined,
      ...(bos && { onClick: () => bos(i), "data-bolak": i, style: { cursor: "pointer" } }),
    };
    return shakl === "doira" ? <path key={i} d={tilim(x + en / 2, y + boy / 2, r, k.d, i)} {...umumiy} /> : <rect key={i} x={x + (i * en) / k.d} y={y} width={en / k.d} height={boy} rx={Math.min(5, en / k.d / 4)} {...umumiy} />;
  });
}

export function Kasrlar({ v }: { v: Of<"kasr"> }) {
  const H = 172;
  const orada = v.orada ?? [];
  const yozuvli = v.bor.some((k) => k.yozuv);
  if (v.shakl === "lenta") {
    const n = v.bor.length;
    const chap = yozuvli || orada.length ? 62 : 6;
    const h = Math.min(56, (H - 10) / n - 12);
    const oraliq = (H - n * h) / (n + 1);
    return (
      <Chizma boy={H} nom="Bo‘laklarga bo‘lingan lenta">
        {v.bor.map((k, i) => {
          const y = oraliq + i * (h + oraliq);
          return (
            <g key={i}>
              <Bolaklar k={k} shakl="lenta" x={chap} y={y} en={W - chap - 6} boy={h} />
              {k.yozuv && <Yozuv x={40} y={y + h / 2} of={k.yozuv} katta={24} />}
              {i > 0 && orada[i - 1] && <Yozuv x={yozuvli ? 12 : 28} y={yozuvli ? y - oraliq / 2 : y + h / 2} of={orada[i - 1]} katta={24} rang="var(--lojuvard)" />}
            </g>
          );
        })}
      </Chizma>
    );
  }
  // Doiralar: 3 tadan ko‘pi ikki qatorga tushadi
  const op = orada.length ? 30 : 8;
  const past = yozuvli ? 46 : 0;
  const n = v.bor.length;
  const qator = n > 3 && !orada.length ? 2 : 1;
  const ustun = Math.ceil(n / qator);
  const d = Math.min((W - op * (ustun - 1)) / ustun - 4, (H - past) / qator - 6);
  const chap = (W - ustun * d - (ustun - 1) * op) / 2;
  return (
    <Chizma boy={H} nom="Bo‘laklarga bo‘lingan doira">
      {v.bor.map((k, i) => {
        const [x, y] = [chap + (i % ustun) * (d + op), 3 + Math.floor(i / ustun) * (d + 6) + (qator === 1 ? (H - past - 6 - d) / 2 : 0)];
        return (
          <g key={i}>
            <Bolaklar k={k} shakl="doira" x={x} y={y} en={d} boy={d} />
            {k.yozuv && <Yozuv x={x + d / 2} y={H - 22} of={k.yozuv} katta={22} />}
            {orada[i] && <Yozuv x={x + d + op / 2} y={y + d / 2} of={orada[i]} katta={28} rang="var(--lojuvard)" />}
          </g>
        );
      })}
    </Chizma>
  );
}

/* ---------- Tarozi ---------- */

const Quti = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g>
    <image href={rasmUrl("📦")} x={x} y={y} width={s} height={s} />
    <circle cx={x + s / 2} cy={y + s * 0.6} r={s * 0.25} fill="var(--karta)" />
    <text x={x + s / 2} y={y + s * 0.585} fontSize={s * 0.44} fill="var(--lojuvard)">
      x
    </text>
  </g>
);

/** Ikkala palla teng: chapda sirli quti va sharlar, o‘ngda faqat sharlar */
export function Tarozi({ v }: { v: Of<"tarozi"> }) {
  const [H, en] = [160, 146];
  const g = v.guruh ?? 1;
  const palla = (x: number) => (
    <>
      <rect x={x} y={2} width={en} height={H - 10} rx={16} fill="var(--fon-osmon)" />
      <rect x={x} y={H - 13} width={en} height={9} rx={4.5} fill="var(--lojuvard)" />
    </>
  );
  const shar = (n: number, xira: number | undefined, x: number, y: number, w: number, h: number, eng = 27) => <Uyum t={[{ item: SHAR, n, xira }]} x={x} y={y} en={w} boy={h} eng={eng} />;
  const ichi = H - 20;
  const s = Math.min(58, (en - 14) / Math.min(v.quti, 3) - 4);
  const qatorli = g > 1;
  return (
    <Chizma boy={H} nom="Tarozi: ikkala tomon teng">
      {palla(0)}
      {palla(W - en)}
      <image href={rasmUrl("⚖️")} x={W / 2 - 20} y={18} width={40} height={40} />
      <text x={W / 2} y={92} fontSize={38} fill="var(--lojuvard)">
        =
      </text>
      {qatorli ? (
        nta(g).map((i) => {
          const h = ichi / g;
          const q = Math.min(h - 2, 52);
          return (
            <g key={i}>
              {i > 0 && <path d={`M8 ${4 + i * h}h${en - 16}M${W - en + 8} ${4 + i * h}h${en - 16}`} stroke="var(--karta)" strokeWidth={4} />}
              <Quti x={en / 2 - q / 2} y={4 + i * h + (h - q) / 2} s={q} />
              {shar(v.ong / g, v.xiraOng && i > 0 ? v.ong / g : 0, W - en + 8, 6 + i * h, en - 16, h - 4, 24)}
            </g>
          );
        })
      ) : (
        <>
          {nta(v.quti).map((i) => (
            <Quti key={i} x={en / 2 - (v.quti * (s + 4) - 4) / 2 + i * (s + 4)} y={v.chap ? 8 : (ichi - s) / 2 + 2} s={s} />
          ))}
          {v.chap > 0 && shar(v.chap, v.xiraChap, 7, 12 + s, en - 14, ichi - s - 10)}
          {shar(v.ong, v.xiraOng, W - en + 7, 7, en - 14, ichi - 6)}
        </>
      )}
    </Chizma>
  );
}

/* ---------- Lenta sxema ---------- */

export function Lenta({ v }: { v: Of<"lenta"> }) {
  const tepa = (v.ustida ? 40 : 4) + (v.kim ? 38 : 0);
  const h = 50;
  const H = tepa + h + (v.ostida ? 26 : 6);
  const jami = v.qism.reduce((n, q) => n + (q.en ?? 1), 0);
  // Bo‘lak ko‘p bo‘lsa, faqat birinchisi yoziladi: yoni bo‘sh, yozuv torayib ketmaydi
  const bitta = v.ostida?.length === 1;
  let x = 4;
  const bolak = v.qism.map((q) => {
    const w = ((q.en ?? 1) / jami) * (W - 8);
    return { ...q, x: (x += w) - w, w };
  });
  return (
    <Chizma boy={H} nom="Lenta sxema">
      {v.ustida && (
        <>
          <path d={`M6 36v-13q0-5 5-5H${W - 11}q5 0 5 5v13`} fill="none" stroke="var(--siyoh)" strokeWidth={3} strokeLinecap="round" />
          <rect x={W / 2 - v.ustida.length * 6.6 - 10} y={2} width={v.ustida.length * 13.2 + 20} height={32} fill="var(--karta)" />
          <Yozuv x={W / 2} y={18} of={v.ustida} katta={24} rang={/[?x]/.test(v.ustida) ? "var(--lojuvard)" : undefined} />
        </>
      )}
      {/* 3D rasmlar chapga qaraydi, yo‘l esa o‘ngga ketadi */}
      {v.kim && <image href={rasmUrl(v.kim)} x={0} y={tepa - 43} width={44} height={44} transform="matrix(-1 0 0 1 48 0)" />}
      {bolak.map((q, i) => {
        const savol = q.yozuv === "?" || q.yozuv === "x";
        return (
          <g key={i} opacity={q.xira ? 0.35 : 1}>
            <rect x={q.x + 1.5} y={tepa + 1.5} width={q.w - 3} height={h - 3} rx={10} fill={savol ? "var(--karta)" : q.rang === 2 ? "var(--tilla)" : "var(--ikkinchi)"} stroke={savol ? "var(--lojuvard)" : "none"} strokeWidth={3} strokeDasharray={savol ? "8 6" : undefined} />
            {q.yozuv && <Yozuv x={q.x + q.w / 2} y={tepa + h / 2} of={q.yozuv} katta={22} en={q.w - (q.yozuv.length > 1 ? 8 : 6)} rang={savol ? "var(--lojuvard)" : undefined} />}
            {v.ostida?.[i] && <Yozuv x={q.x + Math.max(q.w, bitta ? v.ostida[i].length * 10 : 0) / 2} y={tepa + h + 14} of={v.ostida[i]} katta={17} en={bitta ? undefined : q.w} rang="var(--siyoh-och)" />}
          </g>
        );
      })}
    </Chizma>
  );
}

/* ---------- Burchak usulida bo‘lish ---------- */

export function Burchak({ v }: { v: Of<"burchak"> }) {
  const hammasi = bolishQadamlari(v.a, v.b);
  const A = String(v.a);
  const [u, q, L] = [22, 24, 36];
  const nol = (k: BolishQadami) => k.q === 0;
  // Qadamlarda o‘lchami bir xil: yangi qator qo‘shilganda raqamlar kichrayib ketmasin. Savolning o‘zida (natija "?") yirikroq
  const H = v.qadam || !v.natija ? 14 + q * (1 + 2 * hammasi.filter((k) => !nol(k)).length) : 14 + q * 3;
  const chiziq = L + A.length * u - 4;
  const en = Math.max(chiziq + Math.max(String(v.b).length, hammasi.length) * u + 26, H * 1.3);
  const son = (matn: string, oxiri: number, qator: number, rang?: string) => [...matn].map((c, i) => <Yozuv key={`${qator}-${i}`} x={L + (oxiri - matn.length + i + 1) * u} y={12 + q * (qator + 0.5) - 4} of={c} katta={24} rang={rang} />);
  const rows: ReactNode[] = [];
  let qator = 1;
  hammasi.slice(0, v.qadam).forEach((k, n) => {
    const keyingi = hammasi[n + 1];
    if (!nol(k)) {
      const ayir = String(k.q * v.b);
      rows.push(
        <g key={n}>
          {son(ayir, k.i, qator)}
          <Yozuv x={L + (k.i - String(k.son).length) * u + 3} y={12 + q * qator - 4} of="−" katta={20} />
          <path d={`M${L + (k.i + 0.5 - String(k.son).length) * u} ${12 + q * (qator + 1) - 5}H${L + (k.i + 0.5) * u}`} stroke="var(--siyoh)" strokeWidth={2.6} strokeLinecap="round" />
        </g>,
      );
      qator += 2;
    }
    const oxirgi = n === v.qadam - 1;
    if (oxirgi || (keyingi && !nol(k))) {
      // Keyingi raqam yoniga tushadi: 1 qoldi, 2 tushdi -> 12. Savolda "?" turadi
      const pastki = keyingi ? String(keyingi.son) : String(k.qoldiq);
      const joy = keyingi ? keyingi.i : k.i;
      if (!oxirgi && keyingi && nol(keyingi)) return;
      rows.push(<g key={`q${n}`}>{oxirgi && v.qoldiq ? son("?", joy, qator - 1, "var(--lojuvard)") : son(pastki, joy, qator - 1)}</g>);
    }
  });
  const topilgan = hammasi.slice(0, v.qadam).map((k) => k.q).join("");
  const natija = v.natija ?? topilgan + (v.qadam < hammasi.length && !v.qoldiq ? "?" : "");
  return (
    <Chizma boy={H} en={en} nom="Burchak usulida bo‘lish">
      {son(A, A.length - 1, 0)}
      <path d={`M${chiziq} 6V${12 + q * 2}M${chiziq} ${12 + q - 4}H${en - 14}`} stroke="var(--siyoh)" strokeWidth={3} strokeLinecap="round" />
      {[...String(v.b)].map((c, i) => (
        <Yozuv key={i} x={chiziq + 16 + i * u} y={12 + q * 0.5 - 4} of={c} katta={24} />
      ))}
      {[...natija].map((c, i) => (
        <Yozuv key={i} x={chiziq + 16 + i * u} y={12 + q * 1.5} of={c} katta={24} rang={c === "?" ? "var(--lojuvard)" : "var(--yaproq-lab)"} />
      ))}
      {rows}
    </Chizma>
  );
}

/* ---------- Termometr va lift ---------- */

/** Ikki yozuv orasida kamida shuncha joy qoladi */
const ajrat = (a: number, b: number, eng: number) => {
  const kam = (eng - Math.abs(a - b)) / 2;
  return kam <= 0 ? [a, b] : a < b ? [a - kam, b + kam] : [a + kam, b - kam];
};
const manfiy = (n: number) => String(n).replace("-", "−");
/** start dan at gacha yo‘l: strelka */
const Yol = ({ x, dan, ga }: { x: number; dan: number; ga: number }) => {
  const uch = ga < dan ? 1 : -1;
  return (
    <g fill="none" stroke="var(--tilla-lab)" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${x} ${dan}V${ga}M${x - 7} ${ga + 8 * uch}l7 ${-8 * uch}l7 ${8 * uch}`} />
      <circle cx={x} cy={dan} r={4} fill="var(--tilla-lab)" />
    </g>
  );
};

/** Har qavat — bitta katak. 0-qavat yer ustida, manfiylari yerto‘lada. Savolda faqat 0 yozilgan */
function Lift({ v }: { v: Of<"termo"> }) {
  const [H, L, en] = [190, 136, 68];
  const soni = v.to - v.from + 1;
  const u = (H - 8) / soni;
  const y = (n: number) => 4 + (v.to - n + 0.5) * u;
  const yer = y(0) + u / 2;
  return (
    <Chizma boy={H} nom="Lift va qavatlar">
      <rect x={L} y={4} width={en} height={H - 8} rx={12} fill="var(--ikkinchi)" />
      {nta(soni).map((i) => (
        <g key={i}>
          {i > 0 && <path d={`M${L} ${4 + i * u}h${en}`} stroke="var(--karta)" strokeWidth={3} />}
          {(!v.savol || v.to === i) && <Yozuv x={L - 24} y={y(v.to - i)} of={manfiy(v.to - i)} katta={17} rang={v.to === i ? "var(--lojuvard)" : undefined} />}
        </g>
      ))}
      <path d={`M30 ${yer}H${L}M${L + en} ${yer}H310`} stroke="var(--yaproq)" strokeWidth={5} strokeLinecap="round" />
      <rect x={L + 4} y={y(v.at) - u / 2 - 4} width={en - 8} height={u + 8} rx={9} fill="var(--karta)" stroke="var(--lojuvard)" strokeWidth={3.5} />
      <image href={rasm("qoplon-bosh")} x={L + en / 2 - 14} y={y(v.at) - 13} width={28} height={26} />
      {v.start !== undefined && v.start !== v.at && <Yol x={L + en + 20} dan={y(v.start)} ga={y(v.at)} />}
      <Yozuv x={L + en + 52} y={y(v.at)} of={v.savol ? "?" : manfiy(v.at)} katta={v.savol ? 28 : 22} rang="var(--lojuvard)" />
    </Chizma>
  );
}

export function Termo({ v }: { v: Of<"termo"> }) {
  if (v.lift) return <Lift v={v} />;
  const H = 190;
  const u = (H - 48) / (v.to - v.from);
  const y = (n: number) => 12 + (v.to - n) * u;
  const x = 150;
  const siljidi = v.start !== undefined && v.start !== v.at;
  const [oxiri, boshi] = siljidi ? ajrat(y(v.at), y(v.start!), 27) : [y(v.at), 0];
  return (
    <Chizma boy={H} nom="Termometr">
      <rect x={x - 15} y={2} width={30} height={H - 26} rx={15} fill="var(--ikkinchi)" />
      <circle cx={x} cy={H - 22} r={20} fill="var(--anor)" />
      <rect x={x - 6} y={y(v.at)} width={12} height={H - 26 - y(v.at)} rx={3} fill="var(--anor)" />
      {nta(v.to - v.from + 1).map((i) => {
        const n = v.from + i;
        const katta = n % 5 === 0;
        return (
          <g key={n}>
            <path d={`M${x - 18} ${y(n)}h${katta ? -16 : -9}`} stroke={n === 0 ? "var(--lojuvard)" : "var(--siyoh)"} strokeWidth={katta ? 3.4 : 2} strokeLinecap="round" />
            {katta && <Yozuv x={x - 54} y={y(n)} of={manfiy(n)} katta={19} rang={n === 0 ? "var(--lojuvard)" : undefined} />}
          </g>
        );
      })}
      {siljidi && <Yol x={x + 34} dan={y(v.start!)} ga={y(v.at)} />}
      {siljidi && <Yozuv x={x + 76} y={boshi} of={`${manfiy(v.start!)}°`} katta={20} />}
      <path d={`M${x + 9} ${y(v.at)}h12`} stroke="var(--siyoh)" strokeWidth={3} strokeLinecap="round" />
      <Yozuv x={x + (siljidi ? 76 : 48)} y={oxiri} of={v.savol ? "?" : `${manfiy(v.at)}°`} katta={v.savol ? 28 : 22} rang="var(--lojuvard)" />
    </Chizma>
  );
}
