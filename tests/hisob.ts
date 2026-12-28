/**
 * Mustaqil hisoblagich: mavzu kodidan hech narsa olmaydi, misolni ekrandagi ko‘rinishidan o‘qiydi.
 * Kasrlar BigInt juftligida, qoldiqli bo‘lish esa bittalab ayirib sanaladi.
 */
import type { Problem, Step, Visual } from "@/lib/types";

interface Q {
  n: bigint;
  d: bigint;
}
const q = (n: bigint, d = 1n): Q => (d < 0n ? { n: -n, d: -d } : { n, d });
export const teng = (a: Q, b: Q) => a.n * b.d === b.n * a.d;
const kichik = (a: Q, b: Q) => a.n * b.d < b.n * a.d;

/** "7", "−3", "0,25", "3/4", "2 1/3", "25%". Son bo‘lmasa, null */
export function son(matn: string): Q | null {
  let s = matn.trim();
  if (s.endsWith("%")) {
    const x = son(s.slice(0, -1));
    return x && q(x.n, x.d * 100n);
  }
  const minus = s.startsWith("−");
  if (minus) s = s.slice(1);
  const belgi = minus ? -1n : 1n;
  let m = s.match(/^(?:(\d+) )?(\d+)\/(\d+)$/);
  if (m && m[3] !== "0") return q(belgi * (BigInt(m[1] ?? 0) * BigInt(m[3]) + BigInt(m[2])), BigInt(m[3]));
  m = s.match(/^(\d+)(?:,(\d+))?$/);
  return m ? q(belgi * BigInt(m[1] + (m[2] ?? "")), 10n ** BigInt((m[2] ?? "").length)) : null;
}

const AMAL: Record<string, (a: Q, b: Q) => Q> = {
  "+": (a, b) => q(a.n * b.d + b.n * a.d, a.d * b.d),
  "−": (a, b) => q(a.n * b.d - b.n * a.d, a.d * b.d),
  "·": (a, b) => q(a.n * b.n, a.d * b.d),
  ":": (a, b) => {
    if (b.n === 0n) throw new Error("0 ga bo‘lish");
    return q(a.n * b.d, a.d * b.n);
  },
};

/** Amallar tartibi va qavslar bilan. Tushunarsiz yozuvda null */
export function hisobla(yozuv: string[]): Q | null {
  // "(−5)" bitta bo‘lakda ham yoziladi
  const parts = yozuv.flatMap((p) => (/^\(.+\)$/.test(p) ? ["(", p.slice(1, -1), ")"] : [p]));
  let i = 0;
  const kopaytma = (): Q | null => {
    if (parts[i] === "(") {
      i++;
      const x = yigindi();
      return parts[i++] === ")" ? x : null;
    }
    // "25 %" ikki bo‘lakda ham yoziladi
    const foiz = parts[i + 1] === "%";
    const x = son((parts[i++] ?? "") + (foiz ? "%" : ""));
    if (foiz) i++;
    return x;
  };
  const zanjir = (keyingi: () => Q | null, belgilar: string) => (): Q | null => {
    let x = keyingi();
    while (x && i < parts.length && belgilar.includes(parts[i])) {
      const amal = AMAL[parts[i++]];
      const y = keyingi();
      if (!y) return null;
      x = amal(x, y);
    }
    return x;
  };
  const yigindi: () => Q | null = zanjir(zanjir(kopaytma, "·:"), "+−");
  const x = yigindi();
  return i === parts.length ? x : null;
}

/** 17 : 5 — 5 tadan olib, sanab chiqamiz */
function qoldiqli(a: number, b: number): [number, number] {
  let marta = 0;
  while (a >= b) {
    a -= b;
    marta++;
  }
  return [marta, a];
}

/** Tenglamaga javob qo‘yilganda to‘g‘ri chiqadimi. Tekshirib bo‘lmaydigan yozuvda null */
export function togri(equation: string[], javob: string): boolean | null {
  const joy = equation.indexOf("□");
  if (joy < 0) return null;
  // Taqqoslash: 3/8 □ 5/8
  if (/^[<=>]$/.test(javob)) {
    const [a, b] = [hisobla(equation.slice(0, joy)), hisobla(equation.slice(joy + 1))];
    if (!a || !b) return null;
    return javob === (teng(a, b) ? "=" : kichik(a, b) ? "<" : ">");
  }
  const qoyilgan = equation.map((x) => (x === "□" ? javob : x));
  const tengdir = qoyilgan.indexOf("=");
  if (tengdir < 0) return null;
  // Qoldiqli bo‘lish: 17 : 5 = 3 qoldiq 2
  const ong = qoyilgan.slice(tengdir + 1).join(" ").replace(/^(\d+)q(\d+)$/, "$1 qoldiq $2");
  const qoldiq = ong.match(/^(\d+) qoldiq (\d+)$/);
  if (qoldiq) {
    const [marta, ortdi] = qoldiqli(Number(qoyilgan[0]), Number(qoyilgan[2]));
    return Number(qoldiq[1]) === marta && Number(qoldiq[2]) === ortdi;
  }
  const [chap, o] = [hisobla(qoyilgan.slice(0, tengdir)), hisobla(qoyilgan.slice(tengdir + 1))];
  return chap && o ? teng(chap, o) : null;
}

/** Rasmdan o‘qiladigan misolning javobi: rasmdagi bo‘laklarni sanaymiz */
export function rasmdan(v: Visual | undefined): Q | null {
  if (!v) return null;
  switch (v.t) {
    case "kasr": {
      // Bir necha doira: butunlari va oxirgisi birga sanaladi
      const d = v.bor[0].d;
      if (v.orada?.length || v.bor.some((k) => k.d !== d)) return null;
      return q(BigInt(v.bor.reduce((n, k) => n + k.n + (k.yana ?? 0) - (k.xira ?? 0), 0)), BigInt(d));
    }
    case "katak":
      return v.boya === undefined ? null : q(BigInt(v.boya), BigInt(v.eni * v.boyi));
    case "line":
      return v.nuqta === undefined ? null : q(BigInt(v.nuqta), BigInt(v.bol ?? 1));
    case "termo":
      return q(BigInt(v.at));
    default:
      return null;
  }
}

/** Misolning javobi to‘g‘rimi va yagonami. Bo‘sh matn: hammasi joyida */
export function tekshir(p: Problem): string {
  // Nechta quti to‘ladi, hammaga nechta qayiq kerak: matndagi sonlarning o‘zidan sanaymiz
  if (p.form === "masala-toliq" || p.form === "masala-yana") {
    const [a, b] = p.prompt.match(/\d+/g)!.map(Number);
    const [marta, ortdi] = qoldiqli(a, b);
    return Number(p.answer) === marta + (p.form === "masala-yana" && ortdi > 0 ? 1 : 0) ? "" : "javob noto‘g‘ri";
  }
  // Bir necha sondan eng kattasi yoki eng kichigi: ekrandagi sonlarning o‘zini solishtiramiz
  if (p.form.startsWith("eng-")) {
    const ekranda = p.visual?.t === "jadval" ? p.visual.qator.flat().join(", ") : p.prompt;
    const hammasi = ekranda.match(/−?\d+(?: \d+\/\d+|\/\d+|,\d+)?/g)!.map((x) => son(x)!);
    const a = son(p.answer)!;
    const katta = /eng katta|eng issiq/i.test(p.prompt);
    const mos = hammasi.length > 2 && hammasi.some((x) => teng(x, a)) && hammasi.every((x) => teng(x, a) || kichik(x, a) === katta);
    return mos ? "" : "eng katta yoki eng kichik son boshqa";
  }
  const t = togri(p.equation, p.answer);
  if (t === false) return "javob noto‘g‘ri";
  if (t === null) {
    // "Pitsa 8 bo‘lakka kesildi. 3 tasini bo‘ya": avval hammasi, keyin olingani aytiladi
    const matnda = p.prompt.match(/\d+/g)?.map(Number) ?? [];
    const matndan = (p.interact?.t === "boya" || p.form.startsWith("masala")) && matnda.length === 2 ? q(BigInt(/qold|qolgan/.test(p.prompt) ? matnda[0] - matnda[1] : matnda[1]), BigInt(matnda[0])) : null;
    const [r, a] = [matndan ?? rasmdan(p.visual), son(p.answer + (p.expr.at(-1) === "%" ? "%" : ""))];
    if (!r || !a) return "tekshirib bo‘lmadi";
    return teng(r, a) ? "" : "rasmdagi son boshqa";
  }
  // Atrofidagi boshqa butun sonlar mos kelmaydi: javob yagona
  if (/^−?\d+$/.test(p.answer)) {
    const a = Number(p.answer.replace("−", "-"));
    for (let i = -120; i <= 120; i++) {
      if (i === 0) continue;
      const boshqa = String(a + i).replace("-", "−");
      let mos: boolean | null = false;
      try {
        mos = togri(p.equation, boshqa);
      } catch {
        /* 0 ga bo‘lib bo‘lmaydi: bu javob emas */
      }
      if (mos) return `${boshqa} ham mos keladi`;
    }
  }
  return "";
}

/** Qadamdagi kichik misol javobiga mosmi. Hisoblab bo‘lmaydigan yozuv (masalan, "x = □") tekshirilmaydi */
export const qadamTogri = (s: Pick<Step, "expr" | "answer">): boolean => !s.expr || togri(s.expr, s.answer) !== false;
