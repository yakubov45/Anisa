import type { Shakl } from "./types";

/**
 * Aniq sonlar. Kasr va o‘nli kasr surat/maxraj ko‘rinishida butun sonlarda
 * saqlanadi, shuning uchun 0,1 + 0,2 kabi yaxlitlash xatosi chiqmaydi.
 */
export interface Exact {
  n: number;
  d: number;
}

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

export function reduce({ n, d }: Exact): Exact {
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g, d: (s * d) / g };
}

/** "7", "−3", "0,5", "0.5", "2/4", "1 1/2". Tushunarsiz yozuvda null. */
export function parse(text: string): Exact | null {
  const s = text.trim().replace(/[−–]/g, "-").replace(/\./g, ",");
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(-?)(\d+)(?:,(\d+))?$/))) {
    const frac = m[3] ?? "";
    const d = 10 ** frac.length;
    const n = Number(m[2]) * d + Number(frac || 0);
    return { n: m[1] ? -n : n, d };
  }
  if ((m = s.match(/^(-?)(?:(\d+)\s+)?(\d+)\/(\d+)$/))) {
    const d = Number(m[4]);
    if (d === 0) return null;
    const n = Number(m[2] ?? 0) * d + Number(m[3]);
    return { n: m[1] ? -n : n, d };
  }
  return null;
}

export const same = (a: Exact, b: Exact) => a.n * b.d === b.n * a.d;

const BELGI = /^[<=>]$/;

/** Qiymati teng javoblar. Qoldiqli bo‘linma "3q2" ko‘rinishida, taqqoslash belgisi "<" */
export function sameText(a: string, b: string): boolean {
  const [x, y] = [a, b].map((s) => s.trim().split("q"));
  if (x.length !== y.length) return false;
  return x.every((s, i) => {
    if (BELGI.test(s) || BELGI.test(y[i])) return s === y[i];
    const [m, n] = [parse(s), parse(y[i])];
    return !!m && !!n && same(m, n);
  });
}

/** Kasrni matnga aylantiradi: 5/1 -> 5. aralash: 7/3 -> 2 1/3 */
export function matnga({ n, d }: Exact, aralash = false): string {
  const minus = n < 0 ? "−" : "";
  const m = Math.abs(n);
  if (m % d === 0) return `${minus}${m / d}`;
  const butun = Math.floor(m / d);
  return aralash && butun ? `${minus}${butun} ${m % d}/${d}` : `${minus}${m}/${d}`;
}

/** Ko‘rinishi talab qilingan javob: "aralash" da kasr qismi 1 dan kichik, "kasr" da butun qismi yo‘q */
export function shakliMos(input: string, shakl: Shakl): boolean {
  const m = input.trim().match(/^[−–-]?(?:\d+ )?(\d+)\/(\d+)$/);
  if (shakl === "kasr") return !!m && !input.trim().includes(" ");
  return !m || Number(m[1]) < Number(m[2]);
}

/** To‘g‘ri, lekin qisqarmagan kasr ham qabul qilinadi; reduceTo da qisqa ko‘rinishi qaytadi. */
export function check(input: string, answer: string): { ok: boolean; reduceTo?: string } {
  if (!sameText(input, answer)) return { ok: false };
  const x = input.includes("/") && parse(input);
  if (x) {
    const r = reduce(x);
    if (r.d !== Number(input.split("/")[1])) return { ok: true, reduceTo: matnga(r, input.trim().includes(" ")) };
  }
  return { ok: true };
}
