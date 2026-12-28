import { ifoda, kopYordam, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** b bir xonali bo‘lsa: 124 · 3, ikki xonali bo‘lsa: 23 · 14 */
interface Son {
  a: number;
  b: number;
}
type Form = "xona-yoz" | "xona-tanla" | "yuza-yoz" | "sakra" | "oq-yoz" | "lenta-yoz" | "ustun-yoz" | "ustun-yarim" | "son-yoz" | "son-tanla" | "son-bosh" | "masala";

const NOM = ["Birliklar", "O‘nliklar", "Yuzliklar", "Minglar"];
const BIR = [
  ({ a, b }: Son) => `Zavod bir kunda ${a} ta koptok chiqaradi. ${b} kunda nechta chiqaradi?`,
  ({ a, b }: Son) => `Bitta kitobda ${a} bet bor. ${b} ta shunday kitobda jami necha bet bor?`,
  ({ a, b }: Son) => `Samolyot ${a} yo‘lovchi oladi. ${b} marta uchsa, necha yo‘lovchi tashiydi?`,
];
const IKKI = [
  ({ a, b }: Son) => `Bog‘da ${b} qator daraxt bor. Har qatorda ${a} tadan. Jami nechta daraxt?`,
  ({ a, b }: Son) => `Zalda ${b} qator o‘rindiq bor. Har qatorda ${a} tadan. Jami nechta o‘rindiq?`,
  ({ a, b }: Son) => `Bitta qutida ${a} ta tuxum bor. ${b} ta qutida nechta tuxum bor?`,
];

const raqamlar = (n: number) => [...String(n)].map(Number);
/** 124 -> [100, 20, 4]; 204 -> [200, 4] */
const boylak = (n: number) => raqamlar(n).map((r, i, h) => r * 10 ** (h.length - 1 - i)).filter(Boolean);
const lenta = (a: number, b: number): Visual => ({ t: "lenta", ustida: "?", qism: Array.from({ length: b }, (_, i) => ({ yozuv: String(a), rang: i % 2 ? 2 : 1 })) });

/** Yuza bo‘yicha: har bo‘lak alohida ko‘paytiriladi, oxirida qo‘shiladi */
function yuzaQadamlari({ a, b }: Son): Step[] {
  const qism = boylak(a);
  const yuza = (nechta: number): Visual => ({ t: "yuza", eni: qism, boyi: [b], ichi: qism.map((x, i) => (i > qism.length - 1 - nechta ? String(x * b) : i === qism.length - 1 - nechta ? "?" : "")), glow: qism.length - 1 - nechta });
  const nomi = (x: number) => NOM[String(x).length - 1];
  const qadamlar = [...qism].reverse().map((x, i) => qadam(nomi(x).toLowerCase(), `${i ? "Endi" : "Avval"} ${nomi(x).toLowerCase()}: ${x} · ${b} nechta?`, x * b, kopYordam(x, b), yuza(i), [x, "·", b, "=", "□"]));
  const natija = qism.map((x) => x * b);
  const hammasi: Visual = { t: "yuza", eni: qism, boyi: [b], ichi: natija.map(String) };
  return [...qadamlar, qadam("hammasini qo‘shish", `Hammasini qo‘shamiz: ${natija.join(" + ")} nechta?`, a * b, "Kattasidan boshlab qo‘sh.", hammasi, [...natija.flatMap((x) => [x, "+"]).slice(0, -1), "=", "□"])];
}

/** Ustun usuli: har xonada ko‘paytirib, dildagini qo‘shamiz */
function ustunQadamlari({ a, b }: Son): Step[] {
  const R = raqamlar(a).reverse();
  const out: Step[] = [];
  let dil = 0;
  let topilgan = "";
  const tepa = R.map(() => "");
  R.forEach((r, i) => {
    const jami = r * b + dil;
    const oxirgi = i === R.length - 1;
    const rasm: Visual = { t: "column", a, b, op: "·", result: `?${topilgan}`, glow: i, ...(tepa.some(Boolean) && { tepa: [...tepa].reverse() }) };
    out.push(
      dil
        ? qadam(`${NOM[i].toLowerCase()}ni ko‘paytirish`, `${NOM[i]}: ${r} · ${b}, yana dildagi ${dil}. Nechta?`, jami, `${r} · ${b} = ${r * b}. Yana ${dil} ni qo‘sh.`, rasm, [r, "·", b, "+", dil, "=", "□"])
        : qadam(`${NOM[i].toLowerCase()}ni ko‘paytirish`, `${i ? `${NOM[i]}:` : "Birliklardan boshlaymiz:"} ${r} · ${b} nechta?`, jami, kopYordam(r, b), rasm, [r, "·", b, "=", "□"]),
    );
    topilgan = (oxirgi ? String(jami) : String(jami % 10)) + topilgan;
    dil = Math.floor(jami / 10);
    if (!oxirgi && dil) tepa[i + 1] = String(dil);
  });
  return [...out, qadam("javobni o‘qish", "Endi hammasini o‘qi. Javob nechta?", a * b, "Chiziq ostidagi raqamlarni chapdan o‘ngga o‘qi.", { t: "column", a, b, op: "·", result: topilgan })];
}

/** 23 · 14: avval 4 ga, keyin 10 ga ko‘paytiramiz */
function ikkiQadamlari({ a, b }: Son, rasmli: boolean): Step[] {
  const [o, t] = [b % 10, b - (b % 10)];
  const rasm = (...q: string[]): Visual =>
    rasmli ? { t: "yuza", eni: [a], boyi: [t, o], ichi: [q[1] ?? "", q[0]], ...(q.includes("?") && { glow: q.length > 1 ? 0 : 1 }) } : { t: "column", a, b, op: "·", qatorlar: q, ...(q.length > 1 && !q.includes("?") && { result: "?" }) };
  return [
    qadam("birliklarga ko‘paytirish", `Avval ${b} ning birliklari: ${a} · ${o} nechta?`, a * o, kopYordam(a, o), rasm("?"), [a, "·", o, "=", "□"]),
    qadam("o‘nliklarga ko‘paytirish", `Endi o‘nliklari: ${a} · ${t} nechta?`, a * t, `${a} · ${t / 10} = ${(a * t) / 10}. Oxiriga bitta 0 yoziladi.`, rasm(String(a * o), "?"), [a, "·", t, "=", "□"]),
    qadam("ikki qatorni qo‘shish", `Ikkalasini qo‘shamiz: ${a * o} + ${a * t} nechta?`, a * b, "Ustun qilib qo‘sh, birliklardan boshla.", rasm(String(a * o), String(a * t)), [a * o, "+", a * t, "=", "□"]),
  ];
}

function birXatolari(s: Son, rasmli: boolean): Mistake[] {
  const { a, b } = s;
  const c = a * b;
  const yuza = yuzaQadamlari(s);
  const ustun = ustunQadamlari(s);
  const steps = rasmli ? yuza : ustun;
  const R = raqamlar(a).reverse();
  const teng = (v: number | string, glow = [4]) => ifoda([a, "·", b, "=", v], glow);
  // Dilga birinchi marta nima o‘tgani
  const k = R.findIndex((r, i) => i < R.length - 1 && r * b >= 10);
  const list: Mistake[] = [];
  if (k >= 0) {
    const [r, keyingi] = [R[k], R[k + 1]];
    const dil = Math.floor((r * b) / 10);
    const oldin = R.map((x) => x * b);
    const hammasi = [...oldin].reverse().join("");
    const dilsiz = oldin.map((x, i) => (i === R.length - 1 ? x : x % 10)).reverse().join("");
    let d = 0;
    const oldinQoshgan = R.map((x, i) => {
      const v = (x + d) * b;
      d = Math.floor(v / 10);
      return i === R.length - 1 ? v : v % 10;
    }).reverse().join("");
    const redo = ustun[k + 1];
    list.push(
      xato("dilda-unutilgan", dilsiz, "Dildagi sonni unutibmiz.", `${r} · ${b} = ${r * b}. ${(r * b) % 10} ni yozdik, ${dil} dilda edi. Uni ${NOM[k + 1].toLowerCase()}ga qo‘shamiz.`, teng(dilsiz), redo.visual, redo),
      xato("dildan-oldin", oldinQoshgan, "Avval ko‘paytiramiz, keyin qo‘shamiz.", `${keyingi} ga dildagi ${dil} ni oldin qo‘shib yuboribmiz. Avval ${keyingi} · ${b} ni topamiz.`, teng(oldinQoshgan), redo.visual, redo),
      xato("hammasini-yozgan", hammasi, "Bitta xonaga bitta raqam yoziladi.", `${r} · ${b} = ${r * b}. Bu xonaga faqat ${(r * b) % 10} ni yozamiz. ${dil} chapdagi xonaga o‘tadi.`, teng(hammasi), ustun[k].visual, ustun[k]),
    );
  }
  if (R.slice(0, -1).includes(0)) {
    const nolsiz = Number(String(a).replaceAll("0", "")) * b;
    const i = R.indexOf(0);
    list.push(xato("nol-tashlangan", nolsiz, "0 ni tashlab ketibmiz.", `${a} da ${NOM[i].toLowerCase()} xonasida 0 turibdi. Uning joyi bor. 0 · ${b} ni ham yozamiz.`, teng(nolsiz, [0]), ustun[i].visual, ustun[i]));
  }
  const katta = boylak(a)[0];
  const birlik = R[0];
  list.push(
    xato("bir-qismi", a - birlik + birlik * b, "Faqat birliklar ko‘payibdi.", `${b} ta qatorda birliklar ham, qolganlari ham bor. ${katta} ni ham ${b} marta olamiz.`, teng(a - birlik + birlik * b), yuza.at(-2)!.visual, yuza.at(-2)!),
    xato("bir-qismi", katta * b + (a - katta), "Faqat birinchi raqam ko‘payibdi.", `${katta} · ${b} = ${katta * b}, bu to‘g‘ri. Lekin ${a - katta} ni ham ${b} marta olamiz.`, teng(katta * b + (a - katta)), yuza[0].visual, yuza[0]),
    xato("qoshgan", a + b, "Ko‘paytirish o‘rniga qo‘shibmiz.", `Nuqta — ko‘paytirish belgisi. ${a} ga ${b} ni qo‘shmaymiz. ${a} dan ${b} marta olamiz.`, teng(a + b, [1]), b <= 6 ? lenta(a, b) : steps[0].visual, steps[0]),
  );
  for (const v of [c + 1, c - 1]) list.push(xato("bir-farq", v, "Javobing juda yaqin!", "Faqat birliklarda bittaga adashibsan. Ularni qaytadan ko‘paytiramiz.", teng(v), steps[0].visual, steps[0]));
  return list;
}

function ikkiXatolari(s: Son, rasmli: boolean): Mistake[] {
  const { a, b } = s;
  const [o, t] = [b % 10, b - (b % 10)];
  const [birlik, onlik, jami] = ikkiQadamlari(s, rasmli);
  const teng = (v: number, glow = [4]) => ifoda([a, "·", b, "=", v], glow);
  const [aO, aT] = [a % 10, a - (a % 10)];
  return [
    xato("nol-unutilgan", a * o + (a * t) / 10, "Ikkinchi qatorda 0 qolib ketibdi.", `${b} dagi ${t / 10} — bu ${t}. Shuning uchun ${a} ni ${t / 10} ga emas, ${t} ga ko‘paytiramiz.`, teng(a * o + (a * t) / 10), onlik.visual, onlik),
    xato("bir-qismi", a * o, "Faqat birliklarga ko‘paytiribmiz.", `${a} · ${o} = ${a * o}. Lekin ${b} da yana ${t} bor. ${a} ni ${t} ga ham ko‘paytiramiz.`, teng(a * o, [2]), onlik.visual, onlik),
    xato("bir-qismi", a * t, "Faqat o‘nliklarga ko‘paytiribmiz.", `${a} · ${t} = ${a * t}. Lekin ${b} da yana ${o} bor. ${a} ni ${o} ga ham ko‘paytiramiz.`, teng(a * t, [2]), birlik.visual, birlik),
    xato("burchakma", aT * t + aO * o, "Ikkita bo‘lak qolib ketibdi.", `${aT} · ${t} va ${aO} · ${o} yetmaydi. ${a} ning hammasini avval ${o} ga, keyin ${t} ga ko‘paytiramiz.`, teng(aT * t + aO * o), { t: "yuza", eni: [aT, aO], boyi: [t, o], ichi: [String(aT * t), "?", "?", String(aO * o)] }, birlik),
    xato("qoshgan", a + b, "Ko‘paytirish o‘rniga qo‘shibmiz.", `Nuqta — ko‘paytirish belgisi. ${a} dan ${b} marta olamiz. Avval ${o} marta, keyin ${t} marta.`, teng(a + b, [1]), birlik.visual, birlik),
    ...[a * b + 10, a * b - 10].map((v) => xato("bir-farq", v, "Javobing juda yaqin!", "Ikki qatorni qo‘shishda 10 ga adashibsan. Qaytadan qo‘shamiz.", teng(v), jami.visual, jami)),
  ];
}

/** 124 · 3 = 300 + □ + 12 yoki 23 · 14 = 230 + □ */
function boshQismi(s: Son): Pick<ReturnType<typeof misol>, "steps" | "mistakes" | "answer"> & { equation: (string | number)[] } {
  const { a, b } = s;
  if (b > 9) {
    const [o, t] = [b % 10, b - (b % 10)];
    const equation = [a, "·", b, "=", a * t, "+", "□"];
    const rasm = (ichi: string): Visual => ({ t: "yuza", eni: [a], boyi: [t, o], ichi: [String(a * t), ichi], glow: 1 });
    const qaysi = qadam("qaysi bo‘lak yetmaydi", `${b} da ${t} va yana nechta bor?`, o, `${t} ga nechta qo‘shsak, ${b} bo‘ladi?`, rasm("?"), [b, "=", t, "+", "□"]);
    const kop = qadam("birliklarga ko‘paytirish", `${a} · ${o} nechta?`, a * o, kopYordam(a, o), rasm("?"), [a, "·", o, "=", "□"]);
    const teng = (v: number) => ifoda(equation.map((x) => (x === "□" ? v : x)), [6]);
    return {
      equation,
      answer: String(a * o),
      steps: [qaysi, kop],
      mistakes: [
        xato("bir-qismi", o, "Uni ko‘paytirishni unutibmiz.", `${b} da ${t} va ${o} bor. ${a} ni ${o} ga ham ko‘paytiramiz.`, teng(o), rasm("?"), kop),
        xato("nol-unutilgan", a * o * 10, "Bitta 0 ortiqcha.", `Yetmay turgan bo‘lak — birliklar. ${a} ni ${o * 10} ga emas, ${o} ga ko‘paytiramiz.`, teng(a * o * 10), rasm("?"), kop),
        xato("qoshgan", a + o, "Ko‘paytirish o‘rniga qo‘shibmiz.", `Bu bo‘lakda ${a} dan ${o} marta bor. Ko‘paytiramiz.`, teng(a + o), rasm("?"), kop),
        ...[a * o + 1, a * o - 1].map((v) => xato("bir-farq", v, "Javobing juda yaqin!", `Bittaga adashibsan. ${a} · ${o} ni qaytadan hisoblaymiz.`, teng(v), rasm("?"), kop)),
      ],
    };
  }
  const qism = boylak(a);
  const q = qism.map((x) => x * b);
  const j = 1;
  const x = qism[j];
  const equation: (string | number)[] = [a, "·", b, "=", ...q.flatMap((v, i) => [i === j ? "□" : v, "+"]).slice(0, -1)];
  const rasm: Visual = { t: "yuza", eni: qism, boyi: [b], ichi: q.map((v, i) => (i === j ? "?" : String(v))), glow: j };
  const nomi = NOM[String(x).length - 1].toLowerCase();
  const qaysi = qadam("qaysi bo‘lak yetmaydi", `${a} dagi qaysi bo‘lak hali ko‘paytirilmagan?`, x, `${a} dan ${qism.filter((_, i) => i !== j).join(" va ")} ni olsak, nechta qoladi?`, rasm, [a, "=", ...qism.flatMap((v, i) => [i === j ? "□" : v, "+"]).slice(0, -1)]);
  const kop = qadam(`${nomi}ni ko‘paytirish`, `${x} · ${b} nechta?`, x * b, kopYordam(x, b), rasm, [x, "·", b, "=", "□"]);
  const joy = equation.indexOf("□");
  const teng = (v: number) => ifoda(equation.map((e) => (e === "□" ? v : e)), [joy]);
  const bir = Number(String(x)[0]);
  return {
    equation,
    answer: String(x * b),
    steps: [qaysi, kop],
    mistakes: [
      xato("bir-qismi", x, "Uni ko‘paytirishni unutibmiz.", `${a} da ${x} ham bor. Uni ham ${b} marta olamiz.`, teng(x), rasm, kop),
      xato("nol-unutilgan", bir * b, "0 qolib ketibdi.", `${a} dagi ${bir} — bu ${x}. ${bir} ni emas, ${x} ni ${b} ga ko‘paytiramiz.`, teng(bir * b), rasm, kop),
      xato("qoshgan", x + b, "Ko‘paytirish o‘rniga qo‘shibmiz.", `Bu bo‘lakda ${x} dan ${b} marta bor. Ko‘paytiramiz.`, teng(x + b), rasm, kop),
      ...[x * b + 1, x * b - 1].map((v) => xato("bir-farq", v, "Javobing juda yaqin!", `Bittaga adashibsan. ${x} · ${b} ni qaytadan hisoblaymiz.`, teng(v), rasm, kop)),
    ],
  };
}

/** eng: raqamlarning eng kattasi. dilda: birorta xonadan dilga o‘tadimi */
const bir = (r: Rng, xona: number, eng: number, b: [number, number], dilda?: boolean): Son =>
  top(
    () => ({ a: Number(Array.from({ length: xona }, (_, i) => int(r, i ? 0 : 1, eng)).join("")), b: int(r, b[0], b[1]) }),
    ({ a, b: k }) => {
      const R = raqamlar(a);
      return R.at(-1)! > 0 && R.filter((x) => !x).length < 2 && (dilda === undefined || R.slice(1).some((x) => x * k >= 10) === dilda);
    },
  );
const ikki = (r: Rng, a: [number, number], b: [number, number]): Son =>
  top(
    () => ({ a: int(r, a[0], a[1]), b: int(r, b[0], b[1]) }),
    (s) => s.a % 10 > 0 && s.b % 10 > 1 && s.a !== s.b,
  );
/** Yaxlit sonlar: son o‘qida sakrash uchun */
const yaxlit = (r: Rng, a: [number, number], b: [number, number]): Son => ({ a: 10 * int(r, a[0], a[1]), b: int(r, b[0], b[1]) });
const RASMLI: readonly Form[] = ["xona-yoz", "xona-tanla", "yuza-yoz", "lenta-yoz", "sakra", "oq-yoz"];

const shakli = ({ a, b }: Son) => (b > 9 ? "ikki" : a % 10 === 0 ? "yaxlit" : `${String(a).slice(1).includes("0") ? "nolli" : "oddiy"}${raqamlar(a).slice(1).some((x) => x * b >= 10) ? "-dilda" : ""}`);

export default mavzu<Form, Son>({
  id: "mulcol",
  grade: 4,
  order: 2,
  title: "Ustun usulida ko‘paytirish",
  uyda: "Bitta non narxini 4 taga ko‘paytiring. Dilda turgan sonni bolangiz ovoz chiqarib aytsin.",
  sign: "124 · 3",
  maslahat: "Birliklardan boshla. Dildagi sonni unutma.",
  mistakeNames: {
    "dilda-unutilgan": "Dildagi sonni qo‘shishni unutadi",
    "dildan-oldin": "Dildagi sonni ko‘paytirishdan oldin qo‘shadi",
    "hammasini-yozgan": "Bitta xonaga ikki raqam yozadi",
    "nol-tashlangan": "Son ichidagi 0 ni tashlab ketadi",
    "nol-unutilgan": "O‘nliklarga ko‘paytirganda 0 ni unutadi",
    "bir-qismi": "Sonning bir qismini ko‘paytirmaydi",
    burchakma: "23 · 14 da faqat 20 · 10 va 3 · 4 ni oladi",
    qoshgan: "Ko‘paytirish o‘rniga qo‘shadi",
    "bir-farq": "Usuli to‘g‘ri, hisobda ozgina adashadi",
  },
  lesson: [
    { title: "Sonni bo‘laklaymiz", text: "124 — bu 100, 20 va 4. Har birini 3 marta olamiz.", visual: { t: "yuza", eni: [100, 20, 4], boyi: [3], ichi: ["300", "60", "12"] }, label: "300 + 60 + 12 = 372" },
    { title: "Avval birliklar", text: "4 · 3 = 12. Ostiga 2 ni yozamiz. 1 ta o‘nlik dilda turadi.", visual: { t: "column", a: 124, b: 3, op: "·", tepa: ["", "1", ""], result: "2", glow: 0 }, label: "2 yozdik, 1 dilda" },
    { title: "Keyin o‘nlik va yuzliklar", text: "2 · 3 = 6, yana 1 — 7 bo‘ldi. 1 · 3 = 3.", visual: { t: "column", a: 124, b: 3, op: "·", tepa: ["", "1", ""], result: "372" }, label: "124 · 3 = 372" },
    { title: "Ikki xonali songa", text: "14 — bu 10 va 4. 23 ni avval 4 ga, keyin 10 ga ko‘paytiramiz.", visual: { t: "yuza", eni: [23], boyi: [10, 4], ichi: ["230", "92"] }, label: "23 · 14 = 230 + 92" },
    { title: "Ustun qilib yozamiz", text: "Birinchi qatorda 23 · 4, ikkinchisida 23 · 10. Keyin qo‘shamiz.", visual: { t: "column", a: 23, b: 14, op: "·", qatorlar: ["92", "230"], result: "322" }, label: "23 · 14 = 322" },
    { text: "Endi o‘zing! 126 · 3. Birliklardan boshla: 6 · 3 nechta?", visual: { t: "column", a: 126, b: 3, op: "·", result: "?", glow: 0 }, ask: { answer: "18", expr: ["6", "·", "3", "=", "□"], whole: "378", hint: "6 · 2 = 12. Yana 6 ni qo‘sh." } },
    { text: "8 ni yozdik, 1 dilda. 2 · 3, yana 1. Nechta?", visual: { t: "column", a: 126, b: 3, op: "·", tepa: ["", "1", ""], result: "?8", glow: 1 }, ask: { answer: "7", expr: ["2", "·", "3", "+", "1", "=", "□"], whole: "378", hint: "Avval 2 · 3 = 6. Keyin 1 ni qo‘sh." } },
  ],
  yasa(form, s, level, rng) {
    const { a, b } = s;
    const c = a * b;
    const juft = b > 9;
    const rasmli = RASMLI.includes(form);
    const no = form === "masala" ? int(rng, 0, 2) : undefined;
    const bosh = form === "son-bosh" ? boshQismi(s) : null;
    const p = misol("mulcol", level, {
      form,
      no,
      shape: `${bosh ? "bosh-" : ""}${bosh ? (juft ? "ikki" : "bir") : shakli(s)}`,
      prompt: {
        "xona-yoz": `Har qatorda ${a} turibdi. ${b} ta qatorda jami nechta?`,
        "xona-tanla": `Har qatorda ${a} turibdi. ${b} ta qatorda jami nechta?`,
        "yuza-yoz": "Bo‘laklarni hisobla. Jami nechta?",
        sakra: `Har sakrash ${a} qadam. ${b} marta sakra. Qaysi songa borasan?`,
        "oq-yoz": `0 dan ${b} marta ${a} tadan sakradik. Qaysi songa keldik?`,
        "lenta-yoz": `Lentada ${a} tadan ${b} ta bo‘lak bor. Jami nechta?`,
        "ustun-yoz": "Ustun usulida ko‘paytir. Birliklardan boshla.",
        "ustun-yarim": "Ikki qator tayyor. Ularni qo‘shsak, nechta?",
        "son-yoz": "Ko‘paytirsak, nechta bo‘ladi?",
        "son-tanla": "To‘g‘ri javob qaysi?",
        "son-bosh": "Qaysi bo‘lak yetmayapti?",
        masala: no === undefined ? "" : (juft ? IKKI : BIR)[no](s),
      }[form],
      equation: bosh ? bosh.equation : [a, "·", b, "=", "□"],
      ...(form === "masala" && { expr: ["□"] }),
      answer: bosh ? bosh.answer : String(c),
      steps: bosh ? bosh.steps : juft ? ikkiQadamlari(s, rasmli) : rasmli ? yuzaQadamlari(s) : ustunQadamlari(s),
      mistakes: bosh ? bosh.mistakes : juft ? ikkiXatolari(s, rasmli) : birXatolari(s, rasmli),
    });
    const oq = { from: 0, to: a * (b + 1), start: 0, labels: "all" as const, qadam: a };
    if (form.startsWith("xona")) p.visual = { t: "xona", qator: Array(b).fill(raqamlar(a)) };
    if (form === "yuza-yoz") {
      const [A, B] = [boylak(a), boylak(b)];
      p.visual = { t: "yuza", eni: A, boyi: B, ichi: Array(A.length * B.length).fill("") };
    }
    if (form === "lenta-yoz") p.visual = lenta(a, b);
    if (form === "oq-yoz") p.visual = { t: "line", ...oq, hops: Array(b).fill(a), hide: true };
    if (form === "sakra") {
      p.visual = { t: "line", ...oq, hops: [] };
      p.interact = { t: "hop", ...oq, steps: [-a, a] };
      p.action = "Necha marta sakraganingni sanab bor.";
    }
    if (form === "ustun-yoz") p.column = true;
    if (form === "ustun-yarim") p.visual = { t: "column", a, b, op: "·", qatorlar: [String(a * (b % 10)), String(a * (b - (b % 10)))] };
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [c + 10, c - 10]);
    return p;
  },
  darajalar: [
    { turlar: ["xona-yoz", "xona-tanla"], son: (r) => bir(r, 3, 4, [2, 3], false) },
    { turlar: ["yuza-yoz", "xona-yoz", "xona-tanla"], son: (r) => bir(r, 3, 5, [2, 4]) },
    { turlar: ["yuza-yoz", "xona-tanla", "yuza-yoz"], son: (r, f) => bir(r, 3, f === "yuza-yoz" ? 7 : 5, [2, f === "yuza-yoz" ? 6 : 4], true) },
    { turlar: ["sakra", "oq-yoz"], son: (r) => yaxlit(r, [11, 32], [2, 5]) },
    { turlar: ["lenta-yoz", "oq-yoz", "lenta-yoz"], son: (r, f) => (f === "oq-yoz" ? yaxlit(r, [12, 45], [3, 5]) : bir(r, 3, 6, [2, 5])) },
    { turlar: ["yuza-yoz", "lenta-yoz"], son: (r, f) => (f === "yuza-yoz" ? ikki(r, [12, 39], [12, 25]) : bir(r, 3, 9, [3, 6])) },
    { turlar: ["ustun-yoz", "ustun-yarim"], son: (r, f) => (f === "ustun-yoz" ? bir(r, 3, 7, [2, 6]) : ikki(r, [12, 49], [12, 39])) },
    { turlar: ["ustun-yoz", "son-bosh", "son-tanla"], son: (r, f) => (f === "ustun-yoz" ? bir(r, 3, 9, [3, 9], true) : f === "son-bosh" && r() < 0.5 ? bir(r, 3, 9, [3, 9]) : ikki(r, [13, 69], [12, 49])) },
    { turlar: ["masala", "ustun-yoz", "son-yoz"], son: (r, f) => (f === "ustun-yoz" || (f === "masala" && r() < 0.5) ? bir(r, 3, 9, [4, 9], true) : ikki(r, [14, 48], [12, 39])) },
    { turlar: ["ustun-yoz", "son-yoz", "masala", "son-bosh", "son-tanla"], son: (r, f) => (f === "ustun-yoz" ? bir(r, 4, 9, [3, 9], true) : f === "masala" && r() < 0.5 ? bir(r, 3, 9, [4, 9], true) : ikki(r, [23, 98], [13, 89])) },
  ],
  birga: [["yuza-yoz", { a: 132, b: 3 }], ["ustun-yoz", { a: 216, b: 4 }], ["son-yoz", { a: 24, b: 13 }]],
  oson(p, r) {
    if (p.shape.startsWith("bosh")) return ["son-bosh", p.shape === "bosh-ikki" ? ikki(r, [12, 19], [12, 14]) : bir(r, 3, 4, [2, 3])];
    if (p.shape === "ikki") return ["yuza-yoz", ikki(r, [12, 23], [12, 14])];
    return ["yuza-yoz", bir(r, 3, 4, [2, 3], p.shape.endsWith("dilda") || undefined)];
  },
});
