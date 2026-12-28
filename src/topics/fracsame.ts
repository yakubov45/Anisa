import { ifoda, kasr, KASR_YORDAM, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** n1/d ± n2/d */
interface Son {
  op: "+" | "−";
  a: number;
  b: number;
  d: number;
}
type Form = "doira-yoz" | "doira-tanla" | "lenta-yoz" | "boya" | "sakra" | "oq-yoz" | "son-yoz" | "son-tanla" | "son-bosh" | "masala";

const surat = ({ op, a, b }: Son) => (op === "+" ? a + b : a - b);
/** Bitta shaklda: qo‘shilgani ikkinchi rangda, ayirilgani punktir */
const rasm = ({ op, a, b, d }: Son, shakl: "doira" | "lenta" = "doira"): Visual => ({ t: "kasr", shakl, bor: [op === "+" ? { d, n: a, yana: b } : { d, n: a, xira: b }] });

const QOSHISH = [
  ({ a, b, d }: Son) => `Nodir pitsaning ${kasr(a, d)} qismini, Zumrad ${kasr(b, d)} qismini yedi. Birga qancha qismini yeyishdi?`,
  ({ a, b, d }: Son) => `Devorning ${kasr(a, d)} qismi kecha, ${kasr(b, d)} qismi bugun bo‘yaldi. Jami qancha qismi bo‘yaldi?`,
  ({ a, b, d }: Son) => `Kosada ${kasr(a, d)} litr sut bor. Yana ${kasr(b, d)} litr quydik. Necha litr bo‘ldi?`,
];
const AYIRISH = [
  ({ a, b, d }: Son) => `Pitsaning ${kasr(a, d)} qismi bor edi. ${kasr(b, d)} qismini yedik. Qancha qismi qoldi?`,
  ({ a, b, d }: Son) => `Lenta ${kasr(a, d)} metr edi. ${kasr(b, d)} metrini kesib oldik. Necha metr qoldi?`,
  ({ a, b, d }: Son) => `Idishda ${kasr(a, d)} litr suv bor edi. ${kasr(b, d)} litri ichildi. Necha litr qoldi?`,
];

function qadamlar(s: Son, v: Visual = rasm(s)): Step[] {
  const { op, a, b, d } = s;
  const n = surat(s);
  return [
    qadam("suratlarni hisoblash", `Bo‘laklar bir xil. Suratlari: ${a} ${op} ${b} nechta?`, n, op === "+" ? `${Math.max(a, b)} dan keyin yana ${Math.min(a, b)} ta sana.` : `${a} dan ${b} ni ol.`, v, [a, op, b, "=", "□"]),
    qadam("maxrajni yozish", "Bo‘lakning kattaligi o‘zgarmadi. Maxraj nechta?", d, "Pitsa nechta bo‘lakka kesilgan? Shu son — maxraj.", v),
    qadam("kasrni yozish", `Surat ${n}, maxraj ${d}. Kasrni yoz.`, kasr(n, d), KASR_YORDAM, v, [kasr(a, d), op, kasr(b, d), "=", "□"]),
  ];
}

function xatolar(s: Son, v: Visual = rasm(s)): Mistake[] {
  const { op, a, b, d } = s;
  const n = surat(s);
  const [bir, ikki, uch] = qadamlar(s, v);
  const teng = (x: string | number) => ifoda([kasr(a, d), op, kasr(b, d), "=", x], [4]);
  const amal = op === "+" ? "qo‘sh" : "ayir";
  return [
    op === "+"
      ? xato("maxraj-ozgargan", kasr(n, 2 * d), "Maxrajlarni qo‘shmaymiz.", `Pitsa ${d} bo‘lakka kesilgan. Bo‘laklar qo‘shilsa ham, kattaligi o‘zgarmaydi. Maxraj ${d} bo‘lib qoladi.`, teng(kasr(n, 2 * d)), v, ikki)
      : xato("maxraj-ozgargan", kasr(n, d - b), "Maxrajdan ayirmaymiz.", `Pitsa ${d} bo‘lakka kesilgan. Bir nechtasi yeyilsa ham, bo‘lakning kattaligi o‘zgarmaydi.`, teng(kasr(n, d - b)), v, ikki),
    xato("faqat-surat", n, "Maxraj qolib ketibdi.", `${n} ta bo‘lak bo‘ldi, lekin qanday bo‘lak? Har biri ${d} dan bir. Maxrajini ham yozamiz.`, teng(n), v, ikki),
    xato("teskari-amal", kasr(op === "+" ? Math.abs(a - b) : a + b, d), op === "+" ? "Qo‘shish o‘rniga ayiribmiz." : "Ayirish o‘rniga qo‘shibmiz.", op === "+" ? `Misolda + belgisi turibdi. ${a} ta bo‘lakka yana ${b} ta bo‘lak qo‘shiladi.` : `Misolda − belgisi turibdi. ${a} ta bo‘lakdan ${b} tasi olinadi.`, ifoda([kasr(a, d), op, kasr(b, d), "=", kasr(op === "+" ? Math.abs(a - b) : a + b, d)], [1]), v, bir),
    ...[n + 1, n - 1].filter((x) => x > 0).map((x) => xato("bir-farq", kasr(x, d), "Javobing juda yaqin!", `Maxraj to‘g‘ri. Suratda bittaga adashibsan. Suratlarni qaytadan ${amal}.`, teng(kasr(x, d)), v, bir)),
    xato("teskari-kasr", kasr(d, n), "Surat bilan maxraj almashibdi.", `Olingan bo‘laklar tepada turadi: ${n}. Pitsa nechaga kesilgani pastda: ${d}.`, teng(kasr(d, n)), v, uch),
  ];
}

/** a/d + □ = c/d */
function boshQismi(s: Son): { steps: Step[]; mistakes: Mistake[] } {
  const { a, b, d } = s;
  const c = a + b;
  const v: Visual = { t: "kasr", shakl: "lenta", bor: [{ d, n: a, yozuv: kasr(a, d) }, { d, n: c, yozuv: kasr(c, d) }] };
  const teng = (x: string | number, glow = [2]) => ifoda([kasr(a, d), "+", x, "=", kasr(c, d)], glow);
  const bir = qadam("suratni topish", `${a} ta bo‘lakka nechta qo‘shsak, ${c} ta bo‘ladi?`, b, `${a} dan ${c} gacha sana.`, v, [a, "+", "□", "=", c]);
  const ikki = qadam("maxrajni yozish", `Bo‘laklar bir xil kattalikda. Maxraj nechta?`, d, "Uchala kasrning maxraji bir xil.", v);
  const uch = qadam("kasrni yozish", `Surat ${b}, maxraj ${d}. Kasrni yoz.`, kasr(b, d), KASR_YORDAM, v, [kasr(a, d), "+", "□", "=", kasr(c, d)]);
  return {
    steps: [bir, ikki, uch],
    mistakes: [
      xato("teskari-amal", kasr(a + c, d), "Bu yerda ayiramiz.", `${kasr(a, d)} ga nechta qo‘shilganini topamiz. ${c} dan ${a} ni ayiramiz.`, teng(kasr(a + c, d), [1]), v, bir),
      xato("faqat-surat", b, "Maxraj qolib ketibdi.", `${b} ta bo‘lak kerak, lekin qanday bo‘lak? Har biri ${d} dan bir.`, teng(b), v, ikki),
      xato("maxraj-ozgargan", kasr(b, 2 * d), "Maxraj o‘zgarmaydi.", `Hamma bo‘laklar bir xil: har biri ${d} dan bir. Maxraj ${d} bo‘lib qoladi.`, teng(kasr(b, 2 * d)), v, ikki),
      ...[b + 1, b - 1].filter((x) => x > 0).map((x) => xato("bir-farq", kasr(x, d), "Javobing juda yaqin!", `Maxraj to‘g‘ri. ${a} dan ${c} gacha qaytadan sanaymiz.`, teng(kasr(x, d)), v, bir)),
      xato("teskari-kasr", kasr(d, b), "Surat bilan maxraj almashibdi.", `Bo‘laklar soni tepada turadi: ${b}. Nechaga kesilgani pastda: ${d}.`, teng(kasr(d, b)), v, uch),
    ],
  };
}

const son = (r: Rng, d: [number, number], op?: "+" | "−"): Son =>
  top(
    () => ({ op: op ?? (r() < 0.5 ? "+" : "−"), d: int(r, d[0], d[1]), a: int(r, 1, d[1] - 1), b: int(r, 1, d[1] - 1) }),
    (s) => s.a < s.d && s.b < s.d && surat(s) > 0 && surat(s) < s.d && s.a !== s.b,
  );

/** Bo‘sh joyli misolda faqat qo‘shish: yig‘indi 1 dan oshmasin */
const bosh = (f: Form) => (f === "son-bosh" ? "+" : undefined);

export default mavzu<Form, Son>({
  id: "fracsame",
  grade: 4,
  order: 7,
  title: "Bir xil maxrajli kasrlar",
  uyda: "Nonni 8 ta teng bo‘lakka bo‘ling. 2 ta va 3 ta bo‘lakni yig‘ing: 5 ta sakkizdan bir bo‘lak bo‘ladi.",
  sign: "2/7 + 3/7",
  keys: ["frac"],
  maslahat: "Bo‘laklar bir xil bo‘lsa, faqat suratlarini hisoblaymiz.",
  mistakeNames: {
    "maxraj-ozgargan": "Maxrajlarni ham qo‘shadi yoki ayiradi",
    "faqat-surat": "Maxrajni yozishni unutadi",
    "teskari-amal": "Qo‘shish bilan ayirishni almashtiradi",
    "bir-farq": "Suratda bittaga adashadi",
    "teskari-kasr": "Surat bilan maxrajni almashtiradi",
  },
  lesson: [
    { title: "Bo‘laklarni qo‘shamiz", text: "Pitsa 8 bo‘lakka kesilgan. 2 ta bo‘lak va yana 3 ta bo‘lak oldik.", visual: rasm({ op: "+", a: 2, b: 3, d: 8 }), label: "2/8 + 3/8 = 5/8" },
    { title: "Maxraj o‘zgarmaydi", text: "Suratlarini qo‘shdik: 2 + 3 = 5. Bo‘lakning kattaligi o‘sha-o‘sha.", visual: rasm({ op: "+", a: 2, b: 3, d: 8 }, "lenta"), label: "Maxraj 8 bo‘lib qoldi" },
    { title: "Bo‘laklarni ayiramiz", text: "6 ta bo‘lak bor edi. 2 tasini yedik. 4 tasi qoldi.", visual: rasm({ op: "−", a: 6, b: 2, d: 7 }), label: "6/7 − 2/7 = 4/7" },
    { title: "Son o‘qida ham shunday", text: "1/6 dan 3 qadam sakradik. Har qadam oltidan bir.", visual: { t: "line", from: 0, to: 6, start: 1, hops: [3], labels: "tens", belgi: 6, bol: 6 }, label: "1/6 + 3/6 = 4/6" },
    { text: "Endi o‘zing! 3/9 + 4/9. Suratlarini qo‘sh. Nechta?", visual: rasm({ op: "+", a: 3, b: 4, d: 9 }), ask: { answer: "7", whole: "7/9", expr: ["3", "+", "4", "=", "□"], hint: "Bo‘yalgan bo‘laklarni sana." } },
    { text: "Bo‘laklar kattaligi o‘zgarmadi. Javobni kasr qilib yoz.", visual: rasm({ op: "+", a: 3, b: 4, d: 9 }), ask: { answer: "7/9", expr: ["3/9", "+", "4/9", "=", "□"], hint: "Surat 7, maxraj 9." } },
  ],
  yasa(form, s, level, rng) {
    const { op, a, b, d } = s;
    const n = surat(s);
    const boshJoy = form === "son-bosh";
    const royxat = op === "+" ? QOSHISH : AYIRISH;
    const no = form === "masala" ? int(rng, 0, royxat.length - 1) : undefined;
    const shakl = form === "lenta-yoz" ? "lenta" : "doira";
    const v = rasm(s, shakl);
    const p = misol("fracsame", level, {
      form,
      no,
      shape: boshJoy ? "bosh" : op,
      prompt: {
        "doira-yoz": op === "+" ? "Ikki xil rangdagi bo‘laklar birga qancha qismi?" : "Punktirdagi bo‘laklar olindi. Qancha qismi qoldi?",
        "doira-tanla": op === "+" ? "Ikki xil rangdagi bo‘laklar birga qancha qismi?" : "Punktirdagi bo‘laklar olindi. Qancha qismi qoldi?",
        "lenta-yoz": op === "+" ? "Bo‘yalgan bo‘laklarni qo‘sh. Jami qancha qismi?" : "Punktirdagi bo‘laklar olindi. Qancha qismi qoldi?",
        boya: `${a} ta bo‘lak bo‘yalgan. Yana ${b} tasini bo‘ya. Jami qancha qismi?`,
        sakra: `${op === "+" ? "Oldinga" : "Orqaga"} ${b} qadam sakra. Qaysi kasrga borasan?`,
        "oq-yoz": `${b} qadam ${op === "+" ? "oldinga" : "orqaga"} sakradik. Qaysi kasrga keldik?`,
        "son-yoz": op === "+" ? "Kasrlarni qo‘sh. Nechta?" : "Kasrlarni ayir. Nechta?",
        "son-tanla": "To‘g‘ri javob qaysi?",
        "son-bosh": "Bo‘sh joyga qaysi kasr mos?",
        masala: no === undefined ? "" : royxat[no](s),
      }[form],
      equation: boshJoy ? [kasr(a, d), "+", "□", "=", kasr(a + b, d)] : [kasr(a, d), op, kasr(b, d), "=", "□"],
      ...(form === "masala" && { expr: ["□"] }),
      answer: boshJoy ? kasr(b, d) : kasr(n, d),
      ...(boshJoy ? boshQismi(s) : { steps: qadamlar(s, v), mistakes: xatolar(s, v) }),
    });
    const oq = { from: 0, to: d, start: a, bol: d, belgi: d, labels: "tens" as const };
    if (form.startsWith("doira") || form === "lenta-yoz") p.visual = v;
    if (form === "boya") {
      p.visual = rasm({ ...s, b: 0 });
      p.interact = { t: "boya", shakl: "doira", d, n: a };
      p.action = "Bo‘lakka tegsang, bo‘yaladi.";
    }
    if (form === "oq-yoz") p.visual = { t: "line", ...oq, hops: [op === "+" ? b : -b] };
    if (form === "sakra") {
      p.visual = { t: "line", ...oq, hops: [] };
      p.interact = { t: "hop", ...oq, steps: [-1, 1] };
      p.action = "Necha marta sakraganingni sanab bor.";
    }
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [kasr(n, d + 1)]);
    return p;
  },
  darajalar: [
    { turlar: ["doira-yoz", "boya"], son: (r, f) => son(r, [4, 8], f === "boya" ? "+" : undefined) },
    { turlar: ["lenta-yoz", "doira-tanla", "boya"], son: (r, f) => son(r, [5, 9], f === "boya" ? "+" : undefined) },
    { turlar: ["doira-yoz", "lenta-yoz", "doira-tanla"], son: (r) => son(r, [6, 12]) },
    { turlar: ["sakra", "oq-yoz"], son: (r) => son(r, [5, 10]) },
    { turlar: ["oq-yoz", "sakra", "lenta-yoz"], son: (r) => son(r, [7, 12]) },
    { turlar: ["lenta-yoz", "oq-yoz", "son-bosh"], son: (r, f) => son(r, [8, 15], bosh(f)) },
    { turlar: ["son-yoz", "son-tanla"], son: (r) => son(r, [7, 20]) },
    { turlar: ["son-yoz", "son-bosh", "son-tanla"], son: (r, f) => son(r, [9, 30], bosh(f)) },
    { turlar: ["masala", "son-yoz"], son: (r) => son(r, [7, 25]) },
    { turlar: ["masala", "son-bosh", "son-yoz", "son-tanla"], son: (r, f) => son(r, [11, 50], bosh(f)) },
  ],
  birga: [["doira-yoz", { op: "+", a: 1, b: 3, d: 5 }], ["doira-yoz", { op: "−", a: 5, b: 2, d: 6 }], ["son-yoz", { op: "+", a: 4, b: 3, d: 10 }]],
  oson: (p, r) => (p.shape === "bosh" ? ["son-bosh", son(r, [4, 6], "+")] : ["doira-yoz", son(r, [4, 6], p.shape as "+" | "−")]),
});
