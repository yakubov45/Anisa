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

export function sameText(a: string, b: string): boolean {
  const x = parse(a);
  const y = parse(b);
  return !!x && !!y && same(x, y);
}

/** To‘g‘ri, lekin qisqarmagan kasr ham qabul qilinadi; reduceTo da qisqa ko‘rinishi qaytadi. */
export function check(input: string, answer: string): { ok: boolean; reduceTo?: string } {
  const x = parse(input);
  const y = parse(answer);
  if (!x || !y || !same(x, y)) return { ok: false };
  if (input.includes("/")) {
    const r = reduce(x);
    const d = Number(input.split("/")[1]);
    if (r.d !== d) return { ok: true, reduceTo: r.d === 1 ? String(r.n) : `${r.n}/${r.d}`.replace("-", "−") };
  }
  return { ok: true };
}
