/** Istalgan katta sonlarni xonama-xona ayirish qadamlari (do‘kondagi hisob uchun). */
export interface ColumnStep {
  ask: string;
  hint: string;
  answer: string;
  /** O‘ngdan nechanchi xona */
  place: number;
}
const NAMES = ["Birliklar", "O‘nliklar", "Yuzliklar", "Mingliklar", "O‘n mingliklar", "Yuz mingliklar"];

export function subtractSteps(a: number, b: number): ColumnStep[] {
  const A = String(a).split("").reverse().map(Number);
  const B = String(b).split("").reverse().map(Number);
  const steps: ColumnStep[] = [];
  let borrow = 0;
  for (let i = 0; i < A.length; i++) {
    const sub = B[i] ?? 0;
    let top = A[i] - borrow;
    const gave = borrow === 1;
    borrow = top < sub ? 1 : 0;
    if (borrow) top += 10;
    if (i === A.length - 1 && top - sub === 0 && i > 0) break; // boshidagi nol yozilmaydi
    steps.push({
      ask: `${NAMES[i]}: ${top} − ${sub}. Nechta qoladi?`,
      hint: borrow ? "Yetmadi, shuning uchun chapdagi xonadan 1 ta oldik." : gave ? "Bu xonadan 1 ta bergan edik." : `${top} tadan ${sub} tasini ol.`,
      answer: String(top - sub),
      place: i,
    });
  }
  return steps;
}
