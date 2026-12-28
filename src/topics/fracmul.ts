import { ifoda, kasr, KASR_YORDAM, kopYordam, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { gcd } from "@/lib/number";
import { int, pick } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** kk: a/b · c/d. kn: a/b · c. nb: a : 1/d. bb: a/b : c/d */
type Tur = "kk" | "kn" | "nb" | "bb";
interface Son {
  t: Tur;
  a: number;
  b: number;
  c: number;
  d: number;
}
type Form = "doira-yoz" | "katak-yoz" | "katak-tanla" | "boya" | "oq-yoz" | "sakra" | "lenta-yoz" | "son-yoz" | "son-tanla" | "masala";

const teng = ({ t, a, b, c, d }: Son, x: string | number): (string | number)[] => ({ kk: [kasr(a, b), "·", kasr(c, d)], kn: [kasr(a, b), "·", c], nb: [a, ":", kasr(1, d)], bb: [kasr(a, b), ":", kasr(c, d)] })[t].concat("=" as never, x as never);
const javobi = ({ t, a, b, c, d }: Son) => ({ kk: kasr(a * c, b * d), kn: kasr(a * c, b), nb: String(a * d), bb: kasr(a * d, b * c) })[t];

/* ---------- Rasmlar ---------- */

const oq = ({ a, b, c }: Son) => ({ from: 0, to: Math.ceil((a * c) / b) * b, start: 0, bol: b, belgi: b, labels: "tens" as const });
function rasm(s: Son): Visual {
  const { t, a, b, c, d } = s;
  if (t === "kk") return { t: "katak", eni: b, boyi: d, ustma: [a, c], tomon: [kasr(a, b), kasr(c, d)] };
  if (t === "kn") return c <= 4 && b <= 12 ? { t: "kasr", shakl: "doira", bor: Array.from({ length: c }, () => ({ d: b, n: a })), ...(c < 4 && { orada: Array(c - 1).fill("+") }) } : { t: "line", ...oq(s), hops: Array(c).fill(a) };
  if (t === "nb") return a <= 6 && d <= 10 ? { t: "kasr", shakl: "doira", bor: Array.from({ length: a }, () => ({ d, n: d })) } : { t: "lenta", ustida: "? ta bo‘lak", qism: Array.from({ length: a }, (_, i) => ({ yozuv: String(d), rang: i % 2 ? 2 : 1 })) };
  return { t: "kasr", shakl: "lenta", bor: [{ d: b, n: a, yozuv: kasr(a, b) }, { d, n: c, yozuv: kasr(c, d) }] };
}

/* ---------- Yechim va xatolar ---------- */

function qadamlar(s: Son): Step[] {
  const { t, a, b, c, d } = s;
  const v = rasm(s);
  const yoz = (n: number, m: number) => qadam("kasrni yozish", `Surat ${n}, maxraj ${m}. Kasrni yoz.`, kasr(n, m), KASR_YORDAM, v, teng(s, "□"));
  if (t === "kk")
    return [
      qadam("suratlarni ko‘paytirish", `Suratni suratga ko‘paytiramiz. ${a} · ${c} nechta?`, a * c, "To‘q ko‘k kataklarni sanasang ham bo‘ladi.", v, [a, "·", c, "=", "□"]),
      qadam("maxrajlarni ko‘paytirish", `Maxrajni maxrajga ko‘paytiramiz. ${b} · ${d} nechta?`, b * d, kopYordam(b, d), v, [b, "·", d, "=", "□"]),
      yoz(a * c, b * d),
    ];
  if (t === "kn")
    return [
      qadam("suratni ko‘paytirish", `${c} marta ${a} tadan bo‘lak oldik. ${a} · ${c} nechta?`, a * c, kopYordam(a, c), v, [a, "·", c, "=", "□"]),
      qadam("maxrajni yozish", "Bo‘lakning kattaligi o‘zgarmadi. Maxraj nechta?", b, "Bitta butun nechta bo‘lakka kesilgan? Shu son — maxraj.", v),
      yoz(a * c, b),
    ];
  if (t === "nb")
    return [
      qadam("bitta butunni maydalash", `Bitta butunda nechta ${kasr(1, d)} bor?`, d, `Butunni ${d} ta teng bo‘lakka kesamiz.`, v),
      qadam("hamma butunlar", `${a} ta butunda ${d} tadan bo‘lak. ${a} · ${d} nechta?`, a * d, kopYordam(d, a), v, [a, "·", d, "=", "□"]),
    ];
  return [
    qadam("bo‘luvchini ag‘darish", `${kasr(c, d)} ni ag‘daramiz. Qaysi kasr chiqadi?`, kasr(d, c), "Surat bilan maxraj o‘rin almashadi.", v),
    qadam("suratlarni ko‘paytirish", `Endi ${kasr(a, b)} · ${kasr(d, c)}. Suratlari: ${a} · ${d} nechta?`, a * d, kopYordam(a, d), v, [a, "·", d, "=", "□"]),
    qadam("maxrajlarni ko‘paytirish", `Maxrajlari: ${b} · ${c} nechta?`, b * c, kopYordam(b, c), v, [b, "·", c, "=", "□"]),
    yoz(a * d, b * c),
  ];
}

function xatolar(s: Son): Mistake[] {
  const { t, a, b, c, d } = s;
  const v = rasm(s);
  const q = qadamlar(s);
  const oxiri = q.at(-1)!;
  const yoz = (type: string, x: string | number, title: string, why: string, redo: Step, glow = [4]) => xato(type, x, title, why, ifoda(teng(s, x), glow), v, redo);
  if (t === "kk")
    return [
      yoz("maxraj-qolgan", kasr(a * c, Math.max(b, d)), "Maxrajlar ham ko‘payadi.", `Rasmga qara: ${b} ta ustun va ${d} ta qator. Kataklar jami ${b * d} ta.`, q[1]),
      yoz("qoshgan", kasr(a + c, b + d), "Bu yerda qo‘shmaymiz.", "Ko‘paytirish — qismning qismini topish. Suratni suratga, maxrajni maxrajga ko‘paytiramiz.", q[0], [1]),
      yoz("ortiqcha-agdargan", kasr(a * d, b * c), "Ko‘paytirishda ag‘darmaymiz.", "Kasrni faqat bo‘lishda ag‘daramiz. Bu yerda suratni suratga ko‘paytiramiz.", q[0], [2]),
    ];
  if (t === "kn")
    return [
      yoz("maxraj-kopaytirgan", kasr(a * c, b * c), "Maxraj ko‘paymaydi.", `Bo‘laklar soni ko‘paydi, kattaligi esa o‘zgarmadi. Har biri ${b} dan bir.`, q[1]),
      yoz("qoshgan", kasr(a + c, b), "Bu yerda qo‘shmaymiz.", `${kasr(a, b)} ni ${c} marta olamiz. Har safar ${a} tadan bo‘lak qo‘shiladi.`, q[0], [1]),
      yoz("faqat-surat", a * c, "Maxraj qolib ketibdi.", `${a * c} ta bo‘lak bo‘ldi, lekin qanday bo‘lak? Har biri ${b} dan bir.`, q[1]),
    ];
  if (t === "nb")
    return [
      yoz("agdarmagan", kasr(a, d), "Bo‘laklar kamaymaydi, ko‘payadi.", `Bitta butunda ${d} ta bo‘lak bor. ${a} ta butunda undan ham ko‘p.`, q[0]),
      ...(a > 1 ? [yoz("bitta-butun", d, "Bu faqat bitta butundagi bo‘laklar.", `Bizda ${a} ta butun bor. Har birida ${d} tadan bo‘lak.`, oxiri)] : []),
      yoz("qoshgan", a + d, "Bu yerda qo‘shmaymiz.", `Har butunda ${d} tadan bo‘lak bor. ${a} ta butun uchun ko‘paytiramiz.`, oxiri, [1]),
    ];
  return [
    yoz("agdarmagan", kasr(a * c, b * d), "Ikkinchi kasr ag‘darilmabdi.", `Bo‘lishda ikkinchi kasrni ag‘daramiz: ${kasr(c, d)} o‘rniga ${kasr(d, c)}. Keyin ko‘paytiramiz.`, q[0], [2]),
    yoz("birinchisini-agdargan", kasr(b * c, a * d), "Birinchi kasr ag‘darilib qolibdi.", `${kasr(a, b)} o‘z holicha turadi. Faqat bo‘luvchini, ya’ni ikkinchisini ag‘daramiz.`, q[0], [0]),
    ...(b !== c ? [yoz("faqat-surat", a * d, "Maxraj qolib ketibdi.", `Suratni to‘g‘ri topibsan. Endi maxrajlarni ko‘paytiramiz: ${b} · ${c}.`, q[2])] : []),
  ];
}

/* ---------- Mavzu ---------- */

const MASALA: Record<Exclude<Tur, "bb">, ((s: Son) => string)[]> = {
  kk: [
    ({ a, b, c, d }) => `Pitsaning ${kasr(a, b)} qismi qoldi. Shuning ${kasr(c, d)} qismini yedik. Butun pitsaning qancha qismini yedik?`,
    ({ a, b, c, d }) => `Bog‘ning ${kasr(a, b)} qismi olmazor. Olmazorning ${kasr(c, d)} qismi gulladi. Bu bog‘ning qancha qismi?`,
  ],
  kn: [
    ({ a, b, c }) => `Bitta pirogga ${kasr(a, b)} kg un ketadi. ${c} ta pirogga necha kilogramm un kerak?`,
    ({ a, b, c }) => `Bitta bankaga ${kasr(a, b)} litr sharbat sig‘adi. ${c} ta bankaga necha litr kerak?`,
  ],
  nb: [
    ({ a, d }) => `${a} litr sharbat bor. Har stakanga ${kasr(1, d)} litr quyamiz. Nechta stakan to‘ladi?`,
    ({ a, d }) => `${a} metr lenta bor. Uni ${kasr(1, d)} metrdan kesamiz. Nechta bo‘lak chiqadi?`,
  ],
};

/** m: maxrajlar chegarasi. sigsin: natija 1 dan oshmaydi (bitta doirada bo‘yaladi) */
const son = (r: Rng, turlar: readonly Tur[], m: [number, number], sigsin = false): Son => {
  const t = pick(r, turlar);
  return top(
    () => {
      const [b, d] = [int(r, m[0], m[1]), int(r, m[0], m[1])];
      if (t === "nb") return { t, a: int(r, 2, Math.max(6, m[1])), b: 1, c: 1, d };
      return { t, a: int(r, 1, b - 1), b, c: t === "kn" ? int(r, 2, Math.max(4, Math.min(9, m[1]))) : int(r, 1, d - 1), d: t === "kn" ? 1 : d };
    },
    ({ a, b, c, d }) => {
      if (t === "nb") return a !== d;
      if (gcd(a, b) > 1 || (t !== "kn" && gcd(c, d) > 1)) return false;
      if (t === "kn") return a * c <= (sigsin ? b : 2 * b) && a * c !== b;
      return t === "kk" ? a + c > 2 && b * d <= 100 : a * d !== b * c && Math.max(a * d, b * c) < 100;
    },
  );
};
const YOZUV: Record<Tur, string> = { kk: "Kasrlarni ko‘paytir. Qaysi kasr chiqadi?", kn: "Kasrni songa ko‘paytir. Qaysi kasr chiqadi?", nb: "Sonni kasrga bo‘l. Nechta chiqadi?", bb: "Kasrni kasrga bo‘l. Qaysi kasr chiqadi?" };

export default mavzu<Form, Son>({
  id: "fracmul",
  grade: 5,
  order: 3,
  title: "Kasrni ko‘paytirish va bo‘lish",
  uyda: "Qog‘ozni teng ikkiga, keyin yana uchga buklang. Bitta bo‘lak butunning nechtadan biri?",
  sign: "2/3 · 4/5",
  keys: ["frac"],
  maslahat: "Ko‘paytirishda suratni suratga, maxrajni maxrajga ko‘paytiramiz.",
  mistakeNames: {
    "maxraj-qolgan": "Suratlarni ko‘paytiradi, maxrajlarni ko‘paytirmaydi",
    qoshgan: "Ko‘paytirish o‘rniga qo‘shadi",
    "ortiqcha-agdargan": "Ko‘paytirishda ham kasrni ag‘daradi",
    "maxraj-kopaytirgan": "Songa ko‘paytirganda maxrajni ham ko‘paytiradi",
    "faqat-surat": "Maxrajni yozishni unutadi",
    agdarmagan: "Bo‘lishda kasrni ag‘darmaydi",
    "bitta-butun": "Faqat bitta butundagi bo‘laklarni sanaydi",
    "birinchisini-agdargan": "Bo‘luvchi o‘rniga birinchi kasrni ag‘daradi",
  },
  lesson: [
    { title: "Kasrni songa ko‘paytiramiz", text: "Har safar 2 ta bo‘lak oldik, 3 marta. Jami 6 ta bo‘lak.", visual: rasm({ t: "kn", a: 2, b: 7, c: 3, d: 1 }), label: "2/7 · 3 = 6/7" },
    { title: "Qismning qismi", text: "Shokoladning yarmini oldik. Keyin uning uchdan birini yedik.", visual: rasm({ t: "kk", a: 1, b: 2, c: 1, d: 3 }), label: "1/2 · 1/3 = 1/6" },
    { title: "Qanday hisoblaymiz", text: "Suratni suratga, maxrajni maxrajga ko‘paytiramiz.", visual: rasm({ t: "kk", a: 2, b: 3, c: 3, d: 4 }), label: "2/3 · 3/4 = 6/12" },
    { title: "Kasrga bo‘lamiz", text: "2 ta pitsada nechta chorak bor? Har birida 4 tadan.", visual: rasm({ t: "nb", a: 2, b: 1, c: 1, d: 4 }), label: "2 : 1/4 = 2 · 4 = 8" },
    { title: "Ag‘darib ko‘paytiramiz", text: "Kasrga bo‘lish uchun ikkinchi kasrni ag‘daramiz. Keyin ko‘paytiramiz.", visual: rasm({ t: "bb", a: 1, b: 2, c: 1, d: 6 }), label: "1/2 : 1/6 = 1/2 · 6/1 = 6/2 = 3" },
    { text: "Endi o‘zing! To‘q ko‘k kataklar butunning qancha qismi?", visual: rasm({ t: "kk", a: 1, b: 4, c: 2, d: 3 }), ask: { answer: "2/12", expr: ["1/4", "·", "2/3", "=", "□"], hint: "Surat: 1 · 2. Maxraj: 4 · 3." } },
    { text: "3 ta pitsada nechta yarim bo‘lak bor?", visual: rasm({ t: "nb", a: 3, b: 1, c: 1, d: 2 }), ask: { answer: "6", expr: ["3", ":", "1/2", "=", "□"], hint: "Har pitsada 2 ta yarim bor. 3 marta 2 tadan." } },
  ],
  yasa(form, s, level, rng) {
    const { t, a, b, c, d } = s;
    const no = form === "masala" ? int(rng, 0, 1) : undefined;
    const katak = "To‘q ko‘k kataklar butunning qancha qismi?";
    const p = misol("fracmul", level, {
      form,
      no,
      shape: t,
      prompt: {
        "doira-yoz": t === "nb" ? `${a} ta doirada nechta ${kasr(1, d)} bo‘lak bor?` : `${kasr(a, b)} ni ${c} marta oldik. Jami qancha?`,
        "katak-yoz": katak,
        "katak-tanla": katak,
        boya: `${kasr(a, b)} ni ${c} marta bo‘ya. Qaysi kasr chiqdi?`,
        "oq-yoz": `Har sakrash ${kasr(a, b)}. ${c} marta sakradik. Qaysi kasrga keldik?`,
        sakra: `Har sakrash ${kasr(a, b)}. ${c} marta sakra. Qaysi kasrga borasan?`,
        "lenta-yoz": `${kasr(a, b)} ichida ${kasr(c, d)} necha marta bor?`,
        "son-yoz": YOZUV[t],
        "son-tanla": "To‘g‘ri javob qaysi?",
        masala: no === undefined ? "" : MASALA[t as "kk"][no](s),
      }[form],
      equation: teng(s, "□"),
      ...(form === "masala" && { expr: ["□"] }),
      answer: javobi(s),
      steps: qadamlar(s),
      mistakes: xatolar(s),
    });
    if (/^(doira|katak|lenta)/.test(form)) p.visual = rasm(s);
    if (form === "boya") {
      p.visual = { t: "kasr", shakl: "doira", bor: [{ d: b, n: 0 }] };
      p.interact = { t: "boya", shakl: "doira", d: b, n: 0 };
      p.action = "Bo‘lakka tegsang, bo‘yaladi.";
    }
    if (form === "oq-yoz") p.visual = { t: "line", ...oq(s), hops: Array(c).fill(a) };
    if (form === "sakra") {
      p.visual = { t: "line", ...oq(s), hops: [] };
      p.interact = { t: "hop", ...oq(s), steps: [-a, a] };
      p.action = "Necha marta sakraganingni sanab bor.";
    }
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, t === "nb" ? [a * d + 1] : [kasr(a * c + 1, b * d), kasr(a * c + 2, b * d)]);
    return p;
  },
  darajalar: [
    { turlar: ["doira-yoz", "boya"], son: (r) => son(r, ["kn"], [3, 10], true) },
    { turlar: ["katak-yoz", "katak-tanla", "doira-yoz"], son: (r, f) => (f === "doira-yoz" ? son(r, ["nb"], [2, 6]) : son(r, ["kk"], [2, 6])) },
    { turlar: ["doira-yoz", "katak-yoz", "katak-tanla"], son: (r, f) => (f === "doira-yoz" ? son(r, ["nb"], [3, 8]) : son(r, ["kk"], [3, 8])) },
    { turlar: ["oq-yoz", "sakra"], son: (r) => son(r, ["kn"], [4, 10]) },
    { turlar: ["lenta-yoz", "katak-yoz", "oq-yoz"], son: (r, f) => (f === "lenta-yoz" ? son(r, ["bb"], [2, 6]) : f === "katak-yoz" ? son(r, ["kk"], [4, 9]) : son(r, ["kn"], [5, 14])) },
    { turlar: ["lenta-yoz", "katak-tanla", "katak-yoz"], son: (r, f) => (f === "lenta-yoz" ? son(r, ["bb"], [3, 9]) : son(r, ["kk"], [5, 10])) },
    { turlar: ["son-yoz", "son-tanla"], son: (r) => son(r, ["kk", "kn", "nb"], [3, 10]) },
    { turlar: ["son-yoz", "son-tanla", "son-yoz"], son: (r) => son(r, ["kk", "kn", "bb"], [4, 12]) },
    { turlar: ["masala", "son-yoz"], son: (r, f) => son(r, f === "masala" ? ["kk", "kn", "nb"] : ["bb", "kk"], [3, 12]) },
    { turlar: ["masala", "son-yoz", "son-tanla", "son-yoz"], son: (r, f) => son(r, f === "masala" ? ["kk", "kn", "nb"] : ["bb", "kk", "kn", "nb"], [6, 15]) },
  ],
  birga: [["doira-yoz", { t: "kn", a: 1, b: 5, c: 3, d: 1 }], ["katak-yoz", { t: "kk", a: 2, b: 3, c: 1, d: 2 }], ["doira-yoz", { t: "nb", a: 2, b: 1, c: 1, d: 3 }]],
  oson(p, r) {
    const t = p.shape as Tur;
    return [t === "kk" ? "katak-yoz" : t === "bb" ? "lenta-yoz" : "doira-yoz", son(r, [t], [2, 5])];
  },
});
