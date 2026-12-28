import { ifoda, kopYordam, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** a · b = c. Bosh: a · □ = c */
interface Son {
  a: number;
  b: number;
}
type Form = "guruh-yoz" | "guruh-tanla" | "yuza-yoz" | "sakra" | "oq-yoz" | "lenta-yoz" | "lenta-bosh" | "ustun-yoz" | "son-yoz" | "son-tanla" | "son-bosh" | "masala";

const MASALA = [
  (a: number, b: number) => `Bitta qutida ${a} ta qalam bor. ${b} ta qutida nechta qalam bor?`,
  (a: number, b: number) => `Bitta avtobusda ${a} ta o‘rindiq bor. ${b} ta avtobusda nechta o‘rindiq bor?`,
  (a: number, b: number) => `Har qatorga ${a} ta daraxt ekildi. ${b} ta qatorda nechta daraxt bor?`,
  (a: number, b: number) => `Zumrad har kuni ${a} bet o‘qiydi. ${b} kunda necha bet o‘qiydi?`,
  (a: number, b: number) => `Bitta vagonda ${a} kishi bor. ${b} ta vagonda necha kishi bor?`,
  (a: number, b: number) => `Bitta quti ${a} kg. ${b} ta shunday quti necha kg bo‘ladi?`,
];

const guruh = (a: number, b: number, glow?: "ichida"): Visual => ({ t: "guruh", soni: b, ichida: [{ item: "onlik", n: Math.floor(a / 10) }, { item: "olma", n: a % 10 }], ...(glow && { glow }) });
const yuza = (a: number, b: number, ichi: string[], glow?: number): Visual => ({ t: "yuza", eni: [a - (a % 10), a % 10], boyi: [b], ichi, ...(glow !== undefined && { glow }) });
const lenta = (a: number, b: number, ustida: string, yozuv = String(a)): Visual => ({ t: "lenta", ustida, qism: Array.from({ length: b }, (_, i) => ({ yozuv, rang: i % 2 ? 2 : 1 })) });

function qadamlar({ a, b }: Son) {
  const [o, t] = [a % 10, a - (a % 10)];
  const birlik = qadam("birliklarni ko‘paytirish", `Avval birliklar: ${o} · ${b} nechta?`, o * b, kopYordam(o, b), yuza(a, b, ["", "?"], 1), [o, "·", b, "=", "□"]);
  const onlik = qadam("o‘nliklarni ko‘paytirish", `Endi o‘nliklar: ${t} · ${b} nechta?`, t * b, `${t / 10} ta o‘nlikni ${b} marta olamiz. Bu ${(t / 10) * b} ta o‘nlik.`, yuza(a, b, ["?", String(o * b)], 0), [t, "·", b, "=", "□"]);
  const jami = qadam("ikkalasini qo‘shish", `Ikkalasini qo‘shamiz: ${t * b} + ${o * b} nechta?`, a * b, "Avval o‘nliklarni, keyin birliklarni qo‘sh.", yuza(a, b, [String(t * b), String(o * b)]), [t * b, "+", o * b, "=", "□"]);
  return { birlik, onlik, jami };
}

function xatolar(s: Son): Mistake[] {
  const { a, b } = s;
  const [o, t, c] = [a % 10, a - (a % 10), a * b];
  const { birlik, onlik, jami } = qadamlar(s);
  const teng = (v: number | string, glow: number[]) => ifoda([a, "·", b, "=", v], glow);
  const dilda = Math.floor((o * b) / 10);
  const qayta = (n: number, marta: number, yana: string) => qadam("yana bir marta", yana, n, "Avval o‘nliklarni, keyin birliklarni hisobla.", lenta(a, b, "?"), marta < b ? [a * marta, "+", a, "=", "□"] : [a * marta, "−", a, "=", "□"]);
  return [
    xato("qoshgan", a + b, "Ko‘paytirish o‘rniga qo‘shibmiz.", `Nuqta — ko‘paytirish belgisi. ${a} ga ${b} ni qo‘shmaymiz. ${a} dan ${b} marta olamiz.`, teng(a + b, [1]), b <= 4 && a < 60 ? guruh(a, b) : lenta(a, b, "?"), birlik),
    xato("bir-qismi", o * b, "O‘nliklar qolib ketibdi.", `${o} · ${b} = ${o * b}. Bu faqat birliklar. ${t} ni ham ${b} marta olamiz.`, teng(o * b, [0]), yuza(a, b, ["", String(o * b)], 0), onlik),
    xato("bir-qismi", t * b, "Birliklar qolib ketibdi.", `${t} · ${b} = ${t * b}. Bu faqat o‘nliklar. ${o} ni ham ${b} marta olamiz.`, teng(t * b, [0]), yuza(a, b, [String(t * b), ""], 1), birlik),
    xato("bittasi-kopaymagan", t + o * b, "O‘nliklar ham ko‘payadi.", `Har guruhda ${t} tadan bor. Guruhlar esa ${b} ta. ${t} ni bir marta emas, ${b} marta olamiz.`, teng(t + o * b, [4]), yuza(a, b, ["?", String(o * b)], 0), onlik),
    xato("bittasi-kopaymagan", t * b + o, "Birliklar ham ko‘payadi.", `Har guruhda ${o} tadan birlik bor. Guruhlar esa ${b} ta. ${o} ni ham ${b} marta olamiz.`, teng(t * b + o, [4]), yuza(a, b, [String(t * b), "?"], 1), birlik),
    ...(dilda
      ? [
          xato("dilda-unutilgan", c - dilda * 10, "Dildagi o‘nlikni unutibmiz.", `${o} · ${b} = ${o * b}. ${(o * b) % 10} ni yozdik. ${dilda} ta o‘nlikni ham qo‘shamiz.`, teng(c - dilda * 10, [4]), yuza(a, b, [String(t * b), String(o * b)]), jami),
          xato("yonma-yon", `${(t / 10) * b}${o * b}`, "Ikki sonni yonma-yon yozibmiz.", `${t * b} va ${o * b} ni yonma-yon yozmaymiz. Ularni qo‘shamiz.`, teng(`${(t / 10) * b}${o * b}`, [4]), yuza(a, b, [String(t * b), String(o * b)]), jami),
        ]
      : []),
    xato("guruh-soni", c - a, "Bitta guruh qolib ketibdi.", `${a} dan ${b} marta olamiz. Sen ${b - 1} marta olibsan. Yana ${a} ni qo‘shamiz.`, teng(c - a, [2]), lenta(a, b, "?"), qayta(c, b - 1, `${c - a} ga yana ${a} ni qo‘sh. Nechta?`)),
    xato("guruh-soni", c + a, "Bitta guruh ortiqcha.", `${a} dan ${b} marta olamiz. Sen ${b + 1} marta olibsan. Ortiqcha ${a} ni ayiramiz.`, teng(c + a, [2]), lenta(a, b, "?"), qayta(c, b + 1, `${c + a} dan ortiqcha ${a} ni ayir. Nechta?`)),
  ];
}

/** a · □ = c: a ni necha marta olamiz */
function boshQismi({ a, b }: Son): { steps: Step[]; mistakes: Mistake[] } {
  const c = a * b;
  const rasm = (n: number, ustida: string): Visual => lenta(a, n, ustida);
  const kam = qadam("yaqin songa yetish", `${a} · ${b - 1} nechta?`, a * (b - 1), "Avval o‘nliklarni, keyin birliklarni ko‘paytir.", rasm(b - 1, "?"), [a, "·", b - 1, "=", "□"]);
  const yana = qadam("yana bir marta", `Yana bitta ${a} qo‘shsak, nechta?`, c, `${c} ga yetdikmi? Shuni tekshir.`, rasm(b, "?"), [a * (b - 1), "+", a, "=", "□"]);
  const marta = qadam("necha marta", `${c} chiqdi. ${a} ni necha marta oldik?`, b, "Lentadagi bo‘laklarni sana.", rasm(b, String(c)), [a, "·", "□", "=", c]);
  const teng = (v: number, glow: number[]) => ifoda([a, "·", v, "=", c], glow);
  return {
    steps: [kam, yana, marta],
    mistakes: [
      xato("qoshgan", c - a, "Bu yerda ayirmaymiz.", `${a} ga nechta qo‘shishni emas, ${a} ni necha marta olishni topamiz.`, teng(c - a, [1]), rasm(b, String(c)), kam),
      xato("bir-qismi", c, "Bu hammasining soni.", `${c} — jami son. Bizga ${a} dan nechta olingani kerak.`, teng(c, [2]), rasm(b, String(c)), kam),
      xato("guruh-soni", b - 1, "Yana bir marta olsa bo‘ladi.", `${a} · ${b - 1} = ${c - a}. Bu ${c} dan kam. Yana bitta ${a} qo‘shamiz.`, teng(b - 1, [2]), rasm(b, String(c)), yana),
      xato("guruh-soni", b + 1, "Bir marta ortiq olibmiz.", `${a} · ${b + 1} = ${c + a}. Bu ${c} dan ko‘p. Bittaga kamroq olamiz.`, teng(b + 1, [2]), rasm(b, String(c)), kam),
    ],
  };
}

/** Birliklari b marta olinganda 10 dan oshadimi (dilda) — kerak bo‘lsa shart qo‘yiladi */
const son = (r: Rng, a: [number, number], b: [number, number], dilda?: boolean, eng = 1000): Son =>
  top(
    () => ({ a: int(r, a[0], a[1]), b: int(r, b[0], b[1]) }),
    (s) => s.a % 10 > 0 && s.a * s.b <= eng && (dilda === undefined || (s.a % 10) * s.b >= 10 === dilda),
  );
const bosh = (f: Form) => f === "lenta-bosh" || f === "son-bosh";

export default mavzu<Form, Son>({
  id: "mul2x1",
  grade: 3,
  order: 2,
  title: "Ikki xonali sonni ko‘paytirish",
  uyda: "3 ta likopchaga 12 tadan mayiz qo‘ying. Avval 2 talarni, keyin 10 talarni sanang.",
  sign: "24 · 3",
  maslahat: "Avval birliklarni, keyin o‘nliklarni ko‘paytiramiz.",
  mistakeNames: {
    qoshgan: "Ko‘paytirish o‘rniga qo‘shadi yoki ayiradi",
    "bir-qismi": "Faqat birliklarni yoki faqat o‘nliklarni ko‘paytiradi",
    "bittasi-kopaymagan": "Bitta xonani ko‘paytirishni unutadi",
    "dilda-unutilgan": "Dildagi o‘nlikni qo‘shishni unutadi",
    "yonma-yon": "Ikki natijani qo‘shmay, yonma-yon yozadi",
    "guruh-soni": "Bir marta kam yoki ko‘p oladi",
  },
  lesson: [
    { title: "Savatlarda bir xil olma", text: "3 ta savatda 4 tadan olma. 4 ni 3 marta olamiz.", visual: { t: "guruh", soni: 3, ichida: [{ item: "olma", n: 4 }] }, label: "4 · 3 = 12" },
    { title: "Endi har birida 24 ta", text: "Har savatda 2 ta quti va 4 ta olma. Savatlar 3 ta.", visual: guruh(24, 3), label: "24 · 3 = ?" },
    { title: "Avval birliklarni olamiz", text: "4 tadan olma, 3 ta savat. Hammasi 12 ta olma.", visual: yuza(24, 3, ["", "12"], 1), label: "4 · 3 = 12" },
    { title: "Keyin o‘nliklarni", text: "20 tadan, 3 ta savat. Hammasi 60 ta olma.", visual: yuza(24, 3, ["60", "12"], 0), label: "20 · 3 = 60" },
    { title: "Ikkalasini qo‘shamiz", text: "60 va 12 birga 72. Demak, 24 · 3 = 72.", visual: yuza(24, 3, ["60", "12"]), label: "60 + 12 = 72" },
    { title: "Ustun usulida yozamiz", text: "4 · 3 = 12: 2 ni yozdik, 1 dilda. 2 · 3 = 6, yana 1 — bu 7.", visual: { t: "column", a: 24, b: 3, op: "·", tepa: ["1", ""], result: "72" }, label: "24 · 3 = 72" },
    { text: "Endi o‘zing! 13 · 4. Avval birliklar: 3 · 4 nechta?", visual: yuza(13, 4, ["", "?"], 1), ask: { answer: "12", expr: ["3", "·", "4", "=", "□"], whole: "52", hint: "3 · 3 = 9. Yana 3 ni qo‘sh." } },
    { text: "10 · 4 = 40. Endi 40 va 12 ni qo‘sh. Nechta?", visual: yuza(13, 4, ["40", "12"]), ask: { answer: "52", expr: ["40", "+", "12", "=", "□"], hint: "Avval 40 + 10, keyin yana 2." } },
  ],
  yasa(form, s, level, rng) {
    const { a, b } = s;
    const c = a * b;
    const { birlik, onlik, jami } = qadamlar(s);
    const no = form === "masala" ? int(rng, 0, MASALA.length - 1) : undefined;
    const p = misol("mul2x1", level, {
      form,
      no,
      shape: bosh(form) ? "bosh" : (a % 10) * b >= 10 ? "dilda" : "oddiy",
      prompt: {
        "guruh-yoz": "Hamma savatda jami nechta olma bor?",
        "guruh-tanla": "Hamma savatda jami nechta olma bor?",
        "yuza-yoz": "Bo‘laklarni hisobla. Jami nechta?",
        sakra: `Har sakrash ${a} qadam. ${b} marta sakra. Qaysi songa borasan?`,
        "oq-yoz": `0 dan ${b} marta ${a} tadan sakradik. Qaysi songa keldik?`,
        "lenta-yoz": `Lentada ${a} tadan ${b} ta bo‘lak bor. Jami nechta?`,
        "lenta-bosh": `Jami ${c}. Bitta bo‘lak ${a}. Nechta bo‘lak bor?`,
        "ustun-yoz": "Ustun usulida ko‘paytir. Birliklardan boshla.",
        "son-yoz": "Ko‘paytirsak, nechta bo‘ladi?",
        "son-tanla": "To‘g‘ri javob qaysi?",
        "son-bosh": `${a} ni necha marta olsak, ${c} bo‘ladi?`,
        masala: no === undefined ? "" : MASALA[no](a, b),
      }[form],
      equation: bosh(form) ? [a, "·", "□", "=", c] : [a, "·", b, "=", "□"],
      ...(form === "masala" && { expr: ["□"] }),
      answer: String(bosh(form) ? b : c),
      ...(bosh(form) ? boshQismi(s) : { steps: [birlik, onlik, jami], mistakes: xatolar(s) }),
    });
    const oq = { from: 0, to: a * (b + 1), start: 0, labels: "all" as const, qadam: a };
    if (form.startsWith("guruh")) p.visual = guruh(a, b);
    if (form === "yuza-yoz") p.visual = yuza(a, b, ["", ""]);
    if (form === "lenta-yoz") p.visual = lenta(a, b, "?");
    if (form === "lenta-bosh") p.visual = { t: "lenta", ustida: String(c), qism: [{ yozuv: String(a), en: 1 }, { yozuv: "?", en: 2.4 }] };
    if (form === "oq-yoz") p.visual = { t: "line", ...oq, hops: Array(b).fill(a), hide: true };
    if (form === "sakra") {
      p.visual = { t: "line", ...oq, hops: [] };
      p.interact = { t: "hop", ...oq, steps: [-a, a] };
      p.action = "Necha marta sakraganingni sanab bor.";
    }
    if (form === "ustun-yoz") p.column = true;
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [c + 10, c - 10, c + 1]);
    return p;
  },
  darajalar: [
    { turlar: ["guruh-yoz", "guruh-tanla"], son: (r) => son(r, [11, 34], [2, 4], false, 99) },
    { turlar: ["guruh-yoz", "yuza-yoz", "guruh-tanla"], son: (r) => son(r, [11, 35], [2, 4], undefined, 110) },
    { turlar: ["yuza-yoz", "guruh-yoz", "guruh-tanla"], son: (r) => son(r, [12, 39], [2, 5], true, 160) },
    { turlar: ["sakra", "oq-yoz"], son: (r) => son(r, [11, 32], [2, 5]) },
    { turlar: ["lenta-yoz", "lenta-bosh", "oq-yoz"], son: (r, f) => son(r, [12, 45], [3, f === "oq-yoz" ? 5 : 6]) },
    { turlar: ["yuza-yoz", "lenta-yoz", "lenta-bosh"], son: (r) => son(r, [21, 69], [3, 6]) },
    { turlar: ["ustun-yoz", "son-yoz"], son: (r) => son(r, [12, 59], [2, 7]) },
    { turlar: ["ustun-yoz", "son-tanla", "son-bosh"], son: (r, f) => son(r, [13, 79], [3, f === "son-bosh" ? 6 : 9], f === "son-bosh" ? undefined : true) },
    { turlar: ["masala", "son-yoz", "ustun-yoz"], son: (r) => son(r, [15, 96], [3, 9], true) },
    { turlar: ["masala", "ustun-yoz", "son-bosh", "son-tanla", "son-yoz"], son: (r, f) => son(r, [24, 99], [3, f === "son-bosh" ? 7 : 9], f === "son-bosh" ? undefined : true) },
  ],
  birga: [["guruh-yoz", { a: 23, b: 3 }], ["yuza-yoz", { a: 15, b: 4 }], ["son-yoz", { a: 36, b: 2 }]],
  oson: (p, r) => (p.shape === "bosh" ? ["lenta-bosh", son(r, [11, 15], [3, 4])] : ["guruh-yoz", son(r, [11, 25], [2, 3], p.shape === "dilda", 80)]),
});
