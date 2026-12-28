import { ifoda, kopYordam, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int } from "@/lib/rng";
import type { ItemKind, Mistake, Rng, Step, Visual } from "@/lib/types";

/** a : b = q (r qoldiq) */
interface Son {
  a: number;
  b: number;
}
type Form = "ulash" | "guruh-yoz" | "guruh-tanla" | "oq-yoz" | "lenta-yoz" | "qoldiq-top" | "butun-top" | "son-yoz" | "son-tanla" | "masala" | "masala-toliq" | "masala-yana";

const guruh = (b: number, har: number, yon: number, glow?: "ichida" | "yon", item: ItemKind = "olma"): Visual => ({ t: "guruh", soni: b, ichida: [{ item, n: har }], yon: [{ item, n: yon }], ...(glow && { glow }) });

const MASALA = [
  (a: number, b: number) => `${a} ta konfet ${b} ta bolaga teng bo‘lindi. Har biriga nechta tegdi, nechta ortdi?`,
  (a: number, b: number) => `${a} ta koptok ${b} ta savatga teng solindi. Har savatda nechta, nechta ortdi?`,
  (a: number, b: number) => `${a} ta gul ${b} ta guldonga teng qo‘yildi. Har guldonda nechta, nechta ortdi?`,
];
/** Nechta to‘liq guruh chiqadi: ortgani hisobga kirmaydi */
const TOLIQ = [
  (a: number, b: number) => `${a} ta tuxum bor. Bitta qutiga ${b} ta sig‘adi. Nechta quti to‘ladi?`,
  (a: number, b: number) => `${a} ta g‘ildirak bor. Bitta aravaga ${b} ta kerak. Nechta arava yasaladi?`,
  (a: number, b: number) => `${a} sm lenta bor. Bitta bantikka ${b} sm ketadi. Nechta bantik chiqadi?`,
];
/** Ortganlariga ham joy kerak: yana bitta qo‘shiladi */
const YANA = [
  (a: number, b: number) => `${a} bola daryodan o‘tmoqchi. Bitta qayiqqa ${b} kishi sig‘adi. Hammaga nechta qayiq kerak?`,
  (a: number, b: number) => `${a} mehmon keldi. Bitta stolga ${b} kishi o‘tiradi. Hammaga nechta stol kerak?`,
  (a: number, b: number) => `${a} ta kitob bor. Bitta tokchaga ${b} ta sig‘adi. Hammasiga nechta tokcha kerak?`,
];

const olchov = ({ a, b }: Son) => {
  const q = Math.floor(a / b);
  return { q, r: a - q * b, bolindi: q * b };
};

function qadamlar({ a, b }: Son) {
  const { q, r, bolindi } = olchov({ a, b });
  const nechtadan = qadam(
    "nechtadan tegadi",
    `${a} tani ${b} ga teng bo‘lamiz. Har biriga nechtadan tegadi?`,
    q,
    `${b} · ${q} = ${bolindi}. Yana ${b} ta qo‘shsak, ${a} dan oshib ketadi.`,
    { t: "guruh", soni: b, ichida: [{ item: "olma", n: 0 }], yon: [{ item: "olma", n: a }] },
  );
  const jami = qadam("nechtasi bo‘lindi", `${b} ta guruhda ${q} tadan. Jami nechtasi bo‘lindi?`, bolindi, kopYordam(b, q), guruh(b, q, r, "ichida"), [b, "·", q, "=", "□"]);
  const ortdi = qadam("qoldiqni topish", `${a} tadan ${bolindi} tasi bo‘lindi. Nechta ortdi?`, r, `${bolindi} dan ${a} gacha sana.`, guruh(b, q, r, "yon"), [a, "−", bolindi, "=", "□"]);
  const toliq = qadam("javobni yozish", "Endi javobni to‘liq yoz: nechtadan va nechta qoldiq?", `${q}q${r}`, `Avval ${q}, keyin qoldiq ${r}.`, guruh(b, q, r), [a, ":", b, "=", "□"]);
  return { q, r, bolindi, nechtadan, jami, ortdi, toliq };
}

function xatolar(s: Son): Mistake[] {
  const { a, b } = s;
  const { q, r, bolindi, nechtadan, ortdi, jami } = qadamlar(s);
  const teng = (v: string, glow: number[]) => ifoda([a, ":", b, "=", v], glow);
  return [
    xato("qoldiq-katta", `${q - 1}q${r + b}`, "Qoldiq juda katta.", `${r + b} ta ortib qolibdi. Guruhlar esa ${b} ta. Yana bittadan bersak bo‘ladi.`, teng(`${q - 1}q${r + b}`, [4]), guruh(b, q - 1, r + b, "yon"), nechtadan),
    xato("qoldiq-unutilgan", q, "Yana ortgani ham bor.", `Har biriga ${q} tadan tegdi, bu to‘g‘ri. Lekin hammasi bo‘linmadi. Ortganini ham yozamiz.`, teng(String(q), [4]), guruh(b, q, r, "yon"), ortdi),
    xato("orni-almashgan", `${r}q${q}`, "Sonlarning o‘rni almashibdi.", `Avval har biriga nechtadan tekkanini yozamiz. Keyin nechta ortganini yozamiz.`, teng(`${r}q${q}`, [4]), guruh(b, q, r, "ichida"), nechtadan),
    xato("kop-olgan", `${q + 1}q${b - r}`, "Buncha olma yetmaydi.", `${b} · ${q + 1} = ${b * (q + 1)}. Bizda esa ${a} ta. Bittadan kamroq beramiz.`, teng(`${q + 1}q${b - r}`, [4]), guruh(b, q, r), nechtadan),
    ...[r + 1, r - 1]
      .filter((x) => x > 0 && x < b)
      .map((x) => xato("ayirish-xatosi", `${q}q${x}`, "Qoldiqda bittaga adashibmiz.", `${q} tadan to‘g‘ri bo‘libsan. ${a} − ${bolindi} ni qaytadan hisoblaymiz.`, teng(`${q}q${x}`, [4]), guruh(b, q, r, "yon"), r === x ? jami : ortdi)),
  ];
}

/** Faqat bitta son so‘raladigan turlar: qoldiq, bo‘linuvchi, to‘lgan qutilar, kerakli qayiqlar */
function bittaSon(form: Form, s: Son): { answer: number; steps: Step[]; mistakes: Mistake[] } {
  const { a, b } = s;
  const { q, r, bolindi, nechtadan, jami, ortdi } = qadamlar(s);
  if (form === "qoldiq-top") {
    const teng = (v: number) => ifoda([a, ":", b, "=", q, "qoldiq", v], [6]);
    return {
      answer: r,
      steps: [jami, ortdi],
      mistakes: [
        xato("orni-almashgan", q, "Bu qoldiq emas.", `${q} — har biriga tekkani. Bizga ortib qolgani kerak.`, teng(q), guruh(b, q, r, "yon"), jami),
        xato("kop-olgan", b - r, "Bu yetishmagani.", `Yana ${b - r} ta bo‘lsa, hammaga bittadan yetardi. Bizdan esa ortgani so‘ralyapti.`, teng(b - r), guruh(b, q, r, "yon"), ortdi),
        ...[r + 1, r - 1].filter((x) => x > 0).map((x) => xato("ayirish-xatosi", x, "Bittaga adashibmiz.", `${b} · ${q} = ${bolindi}. ${a} − ${bolindi} ni qaytadan hisoblaymiz.`, teng(x), guruh(b, q, r, "yon"), ortdi)),
      ],
    };
  }
  if (form === "butun-top") {
    const rasm: Visual = { t: "lenta", ustida: "?", qism: [...Array.from({ length: q }, (_, i) => ({ yozuv: String(b), en: b, rang: (i % 2 ? 2 : 1) as 1 | 2 })), { yozuv: String(r), en: Math.max(r, b * 0.7), xira: false }] };
    const qosh = qadam("qoldiqni qo‘shish", `${bolindi} ga qoldiq ${r} ni qo‘shamiz. Nechta?`, a, `${bolindi} dan keyin yana ${r} ta sana.`, rasm, [bolindi, "+", r, "=", "□"]);
    const teng = (v: number) => ifoda([v, ":", b, "=", q, "qoldiq", r], [0]);
    return {
      answer: a,
      steps: [{ ...jami, visual: rasm }, qosh],
      mistakes: [
        xato("qoldiq-unutilgan", bolindi, "Qoldiqni qo‘shmabmiz.", `${b} · ${q} = ${bolindi}. Yana ${r} ta ortib qolgan edi. Uni ham qo‘shamiz.`, teng(bolindi), rasm, qosh),
        xato("ayirish-xatosi", bolindi - r, "Qoldiqni ayirib yuboribmiz.", `Ortgan ${r} ta ham boshida bor edi. Shuning uchun uni qo‘shamiz.`, teng(bolindi - r), rasm, qosh),
        xato("kop-olgan", b * (q + 1) + r, "Bitta guruh ortiq.", `Guruhlar ${q} ta edi. Sen ${q + 1} ta olibsan. ${b} · ${q} ni hisoblaymiz.`, teng(b * (q + 1) + r), rasm, { ...jami, visual: rasm }),
        xato("orni-almashgan", b + q + r, "Bu sonlarni shunchaki qo‘shmaymiz.", `${b} tadan ${q} ta guruh bor. Avval ko‘paytiramiz, keyin qoldiqni qo‘shamiz.`, teng(b + q + r), rasm, { ...jami, visual: rasm }),
      ],
    };
  }
  // Masala: nechta quti to‘ladi yoki hammaga nechta qayiq kerak
  const toliq = form === "masala-toliq";
  const qator: Visual = { t: "lenta", ustida: String(a), qism: [...Array.from({ length: q }, (_, i) => ({ yozuv: String(b), en: b, rang: (i % 2 ? 2 : 1) as 1 | 2 })), { yozuv: "?", en: Math.max(r, b * 0.7) }] };
  const nechta = qadam("nechtasi to‘ladi", `${a} ichida ${b} tadan nechta to‘liq guruh bor?`, q, `${b} · ${q} = ${bolindi}. Yana ${b} ta qo‘shsak, ${a} dan oshib ketadi.`, qator);
  const qoldi = qadam("ortganini topish", `${q} ta guruhda ${bolindi} ta. ${a} dan nechta ortdi?`, r, `${bolindi} dan ${a} gacha sana.`, qator, [a, "−", bolindi, "=", "□"]);
  const oxiri = toliq
    ? qadam("to‘lganini sanash", `Ortgan ${r} ta to‘liq guruh emas. To‘lgani nechta?`, q, "Faqat to‘la guruhlarni sana.", qator)
    : qadam("ortganiga ham joy", `Ortgan ${r} tasiga ham bitta kerak. ${q} + 1 nechta?`, q + 1, `${q} dan keyingi son.`, qator, [q, "+", 1, "=", "□"]);
  const javob = (v: number) => ifoda([v], [0]);
  return {
    answer: toliq ? q : q + 1,
    steps: [nechta, qoldi, oxiri],
    mistakes: toliq
      ? [
          xato("kop-olgan", q + 1, "Oxirgisi to‘lmaydi.", `${q} tasi to‘ladi. Ortgan ${r} ta yana bittasiga yetmaydi.`, javob(q + 1), qator, qoldi),
          xato("orni-almashgan", r, "Bu ortib qolgani.", `${r} ta ortib qoladi. Bizdan esa nechtasi to‘lgani so‘ralyapti.`, javob(r), qator, nechta),
          xato("ayirish-xatosi", q - 1, "Yana bittasi to‘ladi.", `${b} · ${q - 1} = ${b * (q - 1)}. Hali ${a - b * (q - 1)} ta bor. Yana bittasiga yetadi.`, javob(q - 1), qator, nechta),
        ]
      : [
          xato("qoldiq-unutilgan", q, "Ortganlar qolib ketdi.", `${q} tasiga ${bolindi} ta sig‘adi. Yana ${r} ta ortib qoldi. Ularga ham joy kerak.`, javob(q), qator, qoldi),
          xato("orni-almashgan", r, "Bu ortib qolgani.", `${r} ta ortib qoladi. Bizdan esa hammasiga nechta kerakligi so‘ralyapti.`, javob(r), qator, nechta),
          xato("kop-olgan", q + 2, "Bittasi bo‘sh qoladi.", `${q} tasi to‘ladi. Ortgan ${r} tasiga yana bittasi yetadi.`, javob(q + 2), qator, oxiri),
        ],
  };
}

const son = (r: Rng, b: [number, number], q: [number, number], eng = 100): Son =>
  top(
    () => {
      const [x, y] = [int(r, b[0], b[1]), int(r, q[0], q[1])];
      return { a: x * y + int(r, 1, x - 1), b: x };
    },
    (s) => s.a <= eng,
  );
const YOLGIZ: readonly Form[] = ["qoldiq-top", "butun-top", "masala-toliq", "masala-yana"];

export default mavzu<Form, Son>({
  id: "divrem",
  grade: 3,
  order: 3,
  title: "Qoldiqli bo‘lish",
  uyda: "17 ta mayizni 5 kishiga teng bo‘ling. Har kimga nechta tegdi, nechta ortdi?",
  sign: "17 : 5",
  keys: ["qoldiq"],
  maslahat: "Teng ulashamiz. Yetmay qolgani — qoldiq.",
  mistakeNames: {
    "qoldiq-katta": "Qoldiq bo‘luvchidan katta bo‘lib qoladi",
    "qoldiq-unutilgan": "Qoldiqni yozishni yoki hisobga olishni unutadi",
    "orni-almashgan": "Bo‘linma bilan qoldiqni almashtiradi",
    "kop-olgan": "Bo‘linmani bittaga ko‘p oladi",
    "ayirish-xatosi": "Qoldiqni hisoblashda adashadi",
  },
  lesson: [
    { title: "Teng ulashamiz", text: "12 ta olmani 4 ta savatga teng solamiz. Har birida 3 tadan.", visual: { t: "guruh", soni: 4, ichida: [{ item: "olma", n: 3 }] }, label: "12 : 4 = 3" },
    { title: "Hammasi teng bo‘linmasa-chi?", text: "Endi olma 14 ta. 3 tadan soldik, 2 tasi ortib qoldi.", visual: guruh(4, 3, 2, "yon"), label: "Ortgani — qoldiq" },
    { title: "Shunday yozamiz", text: "Avval har biriga tekkanini, keyin qoldiqni yozamiz.", visual: guruh(4, 3, 2), label: "14 : 4 = 3 (2 qoldiq)" },
    { title: "Qoldiq doim kichik", text: "5 ta ortib qolibdi, savat esa 4 ta. Yana bittadan solsak bo‘ladi!", visual: guruh(4, 2, 6, "yon"), label: "Qoldiq bo‘luvchidan kichik" },
    { text: "17 ta olmani 5 ta savatga teng soldik. Har savatda nechtadan?", visual: guruh(5, 3, 2, "ichida"), ask: { answer: "3", hint: "Bitta savatdagi olmalarni sana." } },
    { text: "Savatlarda 15 ta olma. Jami 17 ta edi. Nechta ortdi?", visual: guruh(5, 3, 2, "yon"), ask: { answer: "2", expr: ["17", "−", "15", "=", "□"], hint: "Punktir ichidagi olmalarni sana." } },
  ],
  yasa(form, s, level, rng) {
    const { a, b } = s;
    const { q, r, nechtadan, jami, ortdi, toliq } = qadamlar(s);
    const royxat = { masala: MASALA, "masala-toliq": TOLIQ, "masala-yana": YANA }[form as string];
    const no = royxat && int(rng, 0, royxat.length - 1);
    const yolgiz = YOLGIZ.includes(form) ? bittaSon(form, s) : null;
    const p = misol("divrem", level, {
      form,
      no,
      ...((form === "masala-yana" || form === "masala-toliq") && { id: `${form}${a}:${b}` }),
      shape: yolgiz ? form : "bolish",
      prompt: {
        ulash: `${a} ta olmani ${b} ta savatga teng ulash. Qolgani ortib qoladi.`,
        "guruh-yoz": `${a} ta olma ${b} ta savatda. Har birida nechta, nechta ortdi?`,
        "guruh-tanla": `${a} ta olma ${b} ta savatda. Har birida nechta, nechta ortdi?`,
        "oq-yoz": `${a} dan orqaga ${b} tadan sakradik. Necha marta sakradik, nechta qoldi?`,
        "lenta-yoz": `${a} sm lentani ${b} sm dan kesdik. Nechta bo‘lak chiqdi, necha sm ortdi?`,
        "qoldiq-top": `${a} ni ${b} ga bo‘ldik, ${q} chiqdi. Qoldiq nechta?`,
        "butun-top": `Bir son ${b} ga bo‘lindi: ${q} chiqdi, ${r} qoldi. U qaysi son?`,
        "son-yoz": "Qoldig‘i bilan bo‘l. Nechta va necha qoldiq?",
        "son-tanla": "To‘g‘ri javob qaysi?",
        masala: no === undefined ? "" : royxat![no](a, b),
        "masala-toliq": no === undefined ? "" : royxat![no](a, b),
        "masala-yana": no === undefined ? "" : royxat![no](a, b),
      }[form],
      equation: form === "masala-yana" || form === "masala-toliq" ? ["□"] : form === "qoldiq-top" ? [a, ":", b, "=", q, "qoldiq", "□"] : form === "butun-top" ? ["□", ":", b, "=", q, "qoldiq", r] : [a, ":", b, "=", "□"],
      ...(form.startsWith("masala") && { expr: ["□"] }),
      answer: yolgiz ? String(yolgiz.answer) : `${q}q${r}`,
      steps: yolgiz ? yolgiz.steps : [nechtadan, jami, ortdi, toliq],
      mistakes: yolgiz ? yolgiz.mistakes : xatolar(s),
    });
    const rang = (i: number) => (i % 2 ? 2 : 1) as 1 | 2;
    if (form.startsWith("guruh")) p.visual = guruh(b, q, r);
    if (form === "ulash") {
      p.visual = guruh(b, 0, a);
      p.interact = { t: "ulash", item: "olma", jami: a, guruh: b };
      p.action = "Yetmay qolganda to‘xta.";
    }
    if (form === "oq-yoz") p.visual = { t: "line", from: 0, to: a + 1, start: a, hops: Array(q).fill(-b), labels: "tens", qadam: 1, belgi: 5 };
    if (form === "lenta-yoz") p.visual = { t: "lenta", ustida: `${a} sm`, qism: [...Array.from({ length: q }, (_, i) => ({ yozuv: String(b), en: b, rang: rang(i) })), { yozuv: "?", en: Math.max(r, b * 0.6) }] };
    if (form === "butun-top") p.visual = { t: "lenta", ustida: "?", qism: [...Array.from({ length: q }, (_, i) => ({ yozuv: String(b), en: b, rang: rang(i) })), { yozuv: String(r), en: Math.max(r, b * 0.7) }] };
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [`${q}q${r + b}`, `${q + 1}q${r}`]);
    return p;
  },
  darajalar: [
    { turlar: ["ulash", "guruh-yoz"], son: (r) => son(r, [2, 4], [2, 6], 22) },
    { turlar: ["guruh-yoz", "guruh-tanla", "ulash"], son: (r) => son(r, [3, 5], [2, 5], 28) },
    { turlar: ["ulash", "guruh-tanla", "guruh-yoz"], son: (r) => son(r, [4, 6], [2, 5], 34) },
    { turlar: ["oq-yoz", "lenta-yoz"], son: (r) => son(r, [3, 7], [2, 5], 34) },
    { turlar: ["lenta-yoz", "qoldiq-top", "oq-yoz"], son: (r) => son(r, [4, 8], [2, 5], 39) },
    { turlar: ["butun-top", "lenta-yoz", "qoldiq-top"], son: (r) => son(r, [4, 9], [3, 6]) },
    { turlar: ["son-yoz", "qoldiq-top"], son: (r) => son(r, [3, 7], [3, 9]) },
    { turlar: ["son-yoz", "son-tanla", "butun-top"], son: (r) => son(r, [5, 9], [4, 9]) },
    { turlar: ["masala", "masala-toliq", "masala-yana", "son-yoz"], son: (r) => son(r, [4, 9], [3, 9]) },
    { turlar: ["masala", "son-yoz", "masala-yana", "butun-top", "son-tanla", "masala-toliq", "qoldiq-top"], son: (r) => son(r, [6, 9], [5, 9]) },
  ],
  birga: [["guruh-yoz", { a: 14, b: 4 }], ["son-yoz", { a: 17, b: 5 }], ["son-yoz", { a: 23, b: 6 }]],
  oson: (p, r) => [p.shape === "bolish" ? "guruh-yoz" : (p.form as Form), son(r, [3, 4], [2, 4])],
});
