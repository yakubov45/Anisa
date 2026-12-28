import { bolYordam, ifoda, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int, pick } from "@/lib/rng";
import type { LentaQismi, Mistake, Rng, Step, Visual } from "@/lib/types";

/** 2x + 3 = 11, 3 + 2x = 11 yoki 2x − 3 = 5 */
type Tur = "ax+b" | "b+ax" | "ax−b";
interface Son {
  t: Tur;
  a: number;
  x: number;
  b: number;
}
type Form = "tarozi-yoz" | "tarozi-tanla" | "olib" | "lenta-yoz" | "lenta-tanla" | "son-yoz" | "son-tanla" | "masala";

const natija = ({ t, a, x, b }: Son) => (t === "ax−b" ? a * x - b : a * x + b);
/** Tekshiruv uchun to‘liq tenglama: 2 · □ + 3 = 11 */
const tenglama = (s: Son, x: string | number): (string | number)[] => {
  const { t, a, b } = s;
  return { "ax+b": [a, "·", x, "+", b], "b+ax": [b, "+", a, "·", x], "ax−b": [a, "·", x, "−", b] }[t].concat("=", natija(s));
};
/** Bola ko‘radigan yozuvi: 2x + 3 = 11 */
const yozuv = (s: Son): (string | number)[] => {
  const { t, a, b } = s;
  return { "ax+b": [`${a}x`, "+", b], "b+ax": [b, "+", `${a}x`], "ax−b": [`${a}x`, "−", b] }[t].concat("=", natija(s));
};
/** Tenglamada noma’lumning o‘rni */
const joyi = ({ t }: Son) => (t === "b+ax" ? 4 : 2);

/* ---------- Rasmlar ---------- */

const tarozimi = (s: Son) => s.t !== "ax−b" && s.a <= 3 && s.b <= 9 && natija(s) <= 20;
/** 0: tenglamaning o‘zi. 1: ortiqcha sharlar olindi. 2: qolgani qutilarga bo‘lindi */
function tarozi({ a, x, b }: Son, holat: 0 | 1 | 2 = 0): Visual {
  if (holat === 2) return { t: "tarozi", quti: a, chap: 0, ong: a * x, guruh: a };
  return { t: "tarozi", quti: a, chap: b, ong: a * x + b, ...(holat === 1 && { xiraChap: b, xiraOng: b }) };
}
function lenta(s: Son, holat: 0 | 1 | 2 = 0): Visual {
  const { t, a, x, b } = s;
  const c = natija(s);
  const iks: LentaQismi[] = Array.from({ length: a }, () => ({ yozuv: "x" }));
  if (holat === 2) return { t: "lenta", ustida: String(a * x), qism: iks };
  const ulush = (n: number, jami: number) => Math.max(n / jami, 0.22) * a;
  if (t === "ax−b") return { t: "lenta", ustida: `${a}x`, qism: [{ yozuv: String(c), en: ulush(c, c + b), rang: 1 }, { yozuv: String(b), en: ulush(b, c + b), rang: 2, ...(holat === 0 && { xira: true }) }] };
  const qoshilgan: LentaQismi = { yozuv: String(b), en: ulush(b, a * x), rang: 2, ...(holat === 1 && { xira: true }) };
  return { t: "lenta", ustida: String(c), qism: t === "b+ax" ? [qoshilgan, ...iks] : [...iks, qoshilgan] };
}
const rasm = (s: Son, holat: 0 | 1 | 2 = 0) => (tarozimi(s) ? tarozi(s, holat) : lenta(s, holat));

/* ---------- Yechim va xatolar ---------- */

function qadamlar(s: Son): Step[] {
  const { t, a, x, b } = s;
  const c = natija(s);
  const ax = a * x;
  const quti = tarozimi(s);
  return [
    t === "ax−b"
      ? qadam("ayirilganini qaytarish", `Avval ayirilgan ${b} ni qaytarib qo‘shamiz. ${c} + ${b} nechta?`, ax, `${c} ga ${b} ni qo‘sh. Bu ${a}x ga teng.`, rasm(s, 1), [c, "+", b, "=", "□"])
      : qadam("qo‘shilganini olish", `${quti ? `Ikkala tomondan ${b} tadan shar olamiz` : `Avval qo‘shilgan ${b} ni ayiramiz`}. ${c} − ${b} nechta?`, ax, `${c} dan ${b} ni ol. Bu ${a}x ga teng.`, rasm(s, 1), [c, "−", b, "=", "□"]),
    qadam("teng bo‘lish", quti ? `${a} ta qutida ${ax} ta shar qoldi. ${ax} : ${a} nechta?` : `${a}x = ${ax}. Bitta x ni topamiz: ${ax} : ${a} nechta?`, x, bolYordam(ax, a), rasm(s, 2), [ax, ":", a, "=", "□"]),
  ];
}

function xatolar(s: Son): Mistake[] {
  const { t, a, x, b } = s;
  const c = natija(s);
  const ax = a * x;
  const [birinchi, ikkinchi] = qadamlar(s);
  const plus = t !== "ax−b";
  const yoz = (type: string, son: number, title: string, why: string, holat: 1 | 2, redo: Step) => xato(type, son, title, why, ifoda(tenglama(s, son), [joyi(s)]), rasm(s, holat), redo);
  const teskari = (plus ? c + b : c - b) / a;
  return [
    yoz("birinchi-qadamda-qolgan", ax, "Bu hali x emas.", `${ax} — ${a} ta x birgalikda. Bitta x ni topish uchun ${a} ga bo‘lamiz.`, 2, ikkinchi),
    ...(teskari > 0 && Number.isInteger(teskari)
      ? [yoz("teskari-amal", teskari, plus ? "Ayirish o‘rniga qo‘shibmiz." : "Qo‘shish o‘rniga ayiribmiz.", plus ? `${a}x ga ${b} qo‘shilganda ${c} bo‘lgan. Shu ${b} ni qaytarib olamiz.` : `${a}x dan ${b} ayirilganda ${c} qolgan. Shu ${b} ni qaytarib qo‘shamiz.`, 1, birinchi)]
      : []),
    ...(ax > a ? [yoz("bolmasdan-ayirgan", ax - a, "Bo‘lish o‘rniga ayiribmiz.", `${a}x — bu ${a} ta bir xil x. ${ax} dan ${a} ni ayirmaymiz, ${a} ga bo‘lamiz.`, 2, ikkinchi)] : []),
    yoz("kopaytirgan", ax * a, "Bo‘lish o‘rniga ko‘paytiribmiz.", `${a} ta x birga ${ax} ga teng. Bitta x undan kichik bo‘ladi.`, 2, ikkinchi),
    ...[x + 1, x - 1].filter((n) => n > 0).map((n) => yoz("bir-farq", n, "Javobing juda yaqin!", `Amallarni to‘g‘ri tanlabsan. ${ax} : ${a} ni qaytadan hisoblaymiz.`, 2, ikkinchi)),
  ];
}

/* ---------- Mavzu ---------- */

const QOSHISH = [
  (s: Son) => `Men son o‘yladim. Uni ${s.a} ga ko‘paytirib, ${s.b} ni qo‘shdim. ${natija(s)} chiqdi. Qanday son o‘yladim?`,
  (s: Son) => `${s.a} ta bir xil daftar va ${s.b} ming so‘mlik ruchka oldim. Jami ${natija(s)} ming so‘m. Bitta daftar necha ming so‘m?`,
  (s: Son) => `${s.a} ta qutida bir xil sonda qalam bor. Yonida yana ${s.b} ta. Jami ${natija(s)} ta. Bitta qutida nechta qalam?`,
];
const AYIRISH = [
  (s: Son) => `Men son o‘yladim. Uni ${s.a} ga ko‘paytirib, ${s.b} ni ayirdim. ${natija(s)} chiqdi. Qanday son o‘yladim?`,
  (s: Son) => `${s.a} ta qutida bir xil sonda konfet bor edi. ${s.b} tasini yedik, ${natija(s)} tasi qoldi. Bitta qutida nechta edi?`,
];

/** eng: tenglamadagi eng katta son */
const son = (r: Rng, turlar: readonly Tur[], a: [number, number], eng: number, b = 9): Son =>
  top(
    () => ({ t: pick(r, turlar), a: int(r, a[0], a[1]), x: int(r, 2, Math.ceil(eng / a[0])), b: int(r, 1, b) }),
    (s) => natija(s) > 0 && s.a * s.x <= eng && natija(s) <= eng && s.x !== s.a && s.b !== s.x,
  );
const PLUS: Tur[] = ["ax+b", "b+ax"];
const HAMMASI: Tur[] = ["ax+b", "b+ax", "ax−b"];

export default mavzu<Form, Son>({
  id: "eq2",
  grade: 5,
  order: 6,
  title: "Ikki qadamli tenglama",
  uyda: "Ikkita qutiga teng miqdorda tugma soling, yoniga 3 ta qo‘ying. Jami 11 ta. Qutida nechta?",
  sign: "2x + 3 = 11",
  maslahat: "Avval yolg‘iz turgan sonni olamiz, keyin bo‘lamiz.",
  mistakeNames: {
    "birinchi-qadamda-qolgan": "Bitta qadam bajaradi, bo‘lishni unutadi",
    "teskari-amal": "Teskari amal o‘rniga shu amalning o‘zini bajaradi",
    "bolmasdan-ayirgan": "2x ni bo‘lish o‘rniga 2 ni ayiradi",
    kopaytirgan: "Bo‘lish o‘rniga ko‘paytiradi",
    "bir-farq": "Amallari to‘g‘ri, bo‘lishda bittaga adashadi",
  },
  lesson: [
    { title: "2x nima?", text: "2 ta bir xil sirli quti bor. Buni 2x deb yozamiz.", visual: tarozi({ t: "ax+b", a: 2, x: 4, b: 3 }), label: "2x + 3 = 11" },
    { title: "Birinchi qadam", text: "Ikkala tomondan 3 tadan shar olamiz. Tarozi teng turadi.", visual: tarozi({ t: "ax+b", a: 2, x: 4, b: 3 }, 1), label: "2x = 11 − 3 = 8" },
    { title: "Ikkinchi qadam", text: "8 ta sharni 2 ta qutiga teng bo‘lamiz.", visual: tarozi({ t: "ax+b", a: 2, x: 4, b: 3 }, 2), label: "x = 8 : 2 = 4" },
    { title: "Tekshirib ko‘ramiz", text: "x o‘rniga 4 ni qo‘yamiz. 2 · 4 = 8, 8 + 3 = 11. To‘g‘ri!", visual: ifoda([2, "·", 4, "+", 3, "=", 11], [2]), label: "x = 4" },
    { title: "Ayirish bo‘lsa", text: "2x dan 3 ni ayirsak, 7 qoladi. Avval 3 ni qaytaramiz.", visual: lenta({ t: "ax−b", a: 2, x: 5, b: 3 }), label: "2x = 7 + 3 = 10, x = 5" },
    { text: "Endi o‘zing! Ikkala tomondan 2 tadan ol. Nechta qoldi?", visual: tarozi({ t: "ax+b", a: 3, x: 4, b: 2 }, 1), ask: { answer: "12", whole: "4", expr: ["14", "−", "2", "=", "□"], hint: "O‘ng tomonda yorqin turgan sharlarni sana." } },
    { text: "3x = 12. Sharlarni 3 ta qutiga teng bo‘l. x nechta?", visual: tarozi({ t: "ax+b", a: 3, x: 4, b: 2 }, 2), ask: { answer: "4", expr: ["12", ":", "3", "=", "□"], hint: "Bitta qutining ro‘parasidagi sharlarni sana." } },
  ],
  yasa(form, s, level, rng) {
    const { t, a, x, b } = s;
    const c = natija(s);
    const royxat = t === "ax−b" ? AYIRISH : QOSHISH;
    const no = form === "masala" ? int(rng, 0, royxat.length - 1) : undefined;
    const quti = `${a} ta bir xil quti va ${b} ta shar ${c} ta sharga teng. Bitta qutida nechta shar bor?`;
    const matn = `${yozuv(s).join(" ")}. Lentaga qara. x nechta?`;
    const p = misol("eq2", level, {
      form,
      no,
      shape: t,
      prompt: {
        "tarozi-yoz": quti,
        "tarozi-tanla": quti,
        olib: "Avval ortiqcha sharlarni ol. Keyin qutilarga teng bo‘l. Bitta quti nechta sharga teng?",
        "lenta-yoz": matn,
        "lenta-tanla": matn,
        "son-yoz": "x o‘rniga qaysi son mos?",
        "son-tanla": "x o‘rniga qaysi son mos?",
        masala: no === undefined ? "" : royxat[no](s),
      }[form],
      equation: tenglama(s, "□"),
      expr: form === "masala" ? ["□"] : ["x", "=", "□"],
      answer: String(x),
      steps: qadamlar(s),
      mistakes: xatolar(s),
    });
    if (form.startsWith("tarozi")) p.visual = tarozi(s);
    if (form.startsWith("lenta")) p.visual = lenta(s);
    if (form.startsWith("son")) p.visual = ifoda(yozuv(s));
    if (form === "olib") {
      p.visual = tarozi(s);
      p.interact = { t: "olib", quti: a, chap: b, ong: c };
      p.action = "Ikkala tomondan teng olinadi, tarozi buzilmaydi.";
    }
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [x + 2, x + 10]);
    return p;
  },
  darajalar: [
    { turlar: ["tarozi-yoz", "olib"], son: (r) => son(r, ["ax+b"], [2, 2], 16, 6) },
    { turlar: ["olib", "tarozi-yoz", "tarozi-tanla"], son: (r) => son(r, ["ax+b"], [2, 3], 20) },
    { turlar: ["tarozi-tanla", "olib", "tarozi-yoz"], son: (r, f) => son(r, f === "olib" ? ["ax+b"] : PLUS, [2, 3], 20) },
    { turlar: ["lenta-yoz", "lenta-tanla"], son: (r) => son(r, PLUS, [2, 4], 30, 12) },
    { turlar: ["lenta-yoz", "lenta-tanla"], son: (r) => son(r, HAMMASI, [2, 5], 40, 15) },
    { turlar: ["lenta-yoz", "lenta-tanla"], son: (r) => son(r, ["ax−b", "b+ax"], [2, 6], 60, 20) },
    { turlar: ["son-yoz", "son-tanla"], son: (r) => son(r, HAMMASI, [2, 7], 60, 20) },
    { turlar: ["son-yoz", "son-tanla", "son-yoz"], son: (r) => son(r, HAMMASI, [3, 9], 100, 30) },
    { turlar: ["masala", "son-yoz"], son: (r, f) => son(r, f === "masala" ? ["ax+b", "ax−b"] : HAMMASI, [2, 9], 100, 30) },
    { turlar: ["masala", "son-yoz", "lenta-yoz", "son-tanla"], son: (r, f) => son(r, f === "masala" ? ["ax+b", "ax−b"] : HAMMASI, f === "lenta-yoz" ? [3, 6] : [4, 12], 200, 60) },
  ],
  birga: [["tarozi-yoz", { t: "ax+b", a: 2, x: 5, b: 4 }], ["tarozi-yoz", { t: "b+ax", a: 3, x: 4, b: 5 }], ["lenta-yoz", { t: "ax−b", a: 2, x: 7, b: 4 }]],
  oson: (p, r) => (p.shape === "ax−b" ? ["lenta-yoz", son(r, ["ax−b"], [2, 3], 20)] : ["tarozi-yoz", son(r, [p.shape as Tur], [2, 2], 16, 6)]),
});
