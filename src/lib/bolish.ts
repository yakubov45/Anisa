/** Burchak usulida bo‘lishning qadamlari: mavzu ham, chizma ham shundan oladi. */
export interface BolishQadami {
  /** Bo‘linuvchining nechanchi raqamigacha tushirilgan */
  i: number;
  /** Shu qadamda bo‘linadigan son */
  son: number;
  q: number;
  qoldiq: number;
}
/** 156 : 3 -> 15 ichida 3, qoldi 0; 6 ichida 3 ... Bo‘linmaning har raqami bitta qadam */
export function bolishQadamlari(a: number, b: number): BolishQadami[] {
  const D = String(a);
  const out: BolishQadami[] = [];
  let son = 0;
  [...D].forEach((r, i) => {
    son = son * 10 + Number(r);
    if (!out.length && son < b && i < D.length - 1) return;
    const q = Math.floor(son / b);
    out.push({ i, son, q, qoldiq: son - q * b });
    son -= q * b;
  });
  return out;
}
