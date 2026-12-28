import { bolYordam, ifoda, kopYordam, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int, pick } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** Nima topiladi: yuza, perimetr, kvadratniki, yoki yuza va perimetr bo‘yicha tomon */
type Tur = "S" | "P" | "kvS" | "kvP" | "S-tomon" | "P-tomon";
interface Son {
  t: Tur;
  a: number;
  b: number;
}
type Form = "katak-yoz" | "chet-yoz" | "katak-tanla" | "sakra" | "chizma-yoz" | "chizma-bosh" | "son-yoz" | "son-tanla" | "masala";

const S = ({ a, b }: Son) => a * b;
const P = ({ a, b }: Son) => 2 * (a + b);
const perimetrmi = (t: Tur) => t === "P" || t === "kvP" || t === "P-tomon";
const tomonmi = (t: Tur) => t.endsWith("tomon");

function tenglama(s: Son, x: string | number): (string | number)[] {
  const { t, a, b } = s;
  switch (t) {
    case "S": return [a, "·", b, "=", x];
    case "kvS": return [a, "·", a, "=", x];
    case "P": return ["(", a, "+", b, ")", "·", 2, "=", x];
    case "kvP": return [a, "·", 4, "=", x];
    case "S-tomon": return [x, "·", b, "=", S(s)];
    case "P-tomon": return ["(", x, "+", b, ")", "·", 2, "=", P(s)];
  }
}

/** Kataklari sanaladigan rasm. boya: nechta katak ajratilgan */
const katak = ({ t, a, b }: Son, boya?: number): Visual => ({ t: "katak", eni: a, boyi: b, tomon: [String(a), String(b)], ...(perimetrmi(t) ? { chet: true } : { boya: boya ?? 0 }) });
/** Tomonlari yozilgan chizma. Juda cho‘zinchog‘i siqiladi, yozuvlar sig‘ishi kerak */
function chizma(s: Son, ochiq = false): Visual {
  const { t, a, b } = s;
  const nisbat = Math.min(2.3, Math.max(0.8, a / b));
  return {
    t: "katak",
    eni: nisbat * 10,
    boyi: 10,
    toza: true,
    tomon: [tomonmi(t) && !ochiq ? "a" : `${a} sm`, `${b} sm`],
    ichi: tomonmi(t) ? (t === "S-tomon" ? `S = ${S(s)}` : `P = ${P(s)}`) : perimetrmi(t) ? "P = ?" : "S = ?",
    ...(perimetrmi(t) && { chet: true }),
  };
}

const MASALA: Partial<Record<Tur, ((s: Son) => string)[]>> = {
  S: [
    ({ a, b }) => `Xonaning bo‘yi ${a} m, eni ${b} m. Polga necha kvadrat metr gilam kerak?`,
    ({ a, b }) => `Devorning bo‘yi ${a} m, balandligi ${b} m. Necha kvadrat metr joy bo‘yaladi?`,
  ],
  P: [
    ({ a, b }) => `Bog‘ning tomonlari ${a} m va ${b} m. Atrofiga necha metr panjara kerak?`,
    ({ a, b }) => `Rasmning tomonlari ${a} sm va ${b} sm. Chetiga necha sm hoshiya ketadi?`,
  ],
  kvP: [
    ({ a }) => `Kvadrat maydonning tomoni ${a} m. Nodir uni bir marta aylanib chiqdi. Necha metr yurdi?`,
    ({ a }) => `Kvadrat ro‘molning tomoni ${a} sm. Chetiga necha sm jiyak tikiladi?`,
  ],
  "S-tomon": [(s) => `Xonaga ${S(s)} kvadrat metr gilam ketdi. Xonaning eni ${s.b} m. Bo‘yi necha metr?`],
  "P-tomon": [(s) => `Bog‘ atrofiga ${P(s)} m panjara ketdi. Bir tomoni ${s.b} m. Ikkinchi tomoni necha metr?`],
};
const SAVOL: Record<Tur, (s: Son) => string> = {
  S: ({ a, b }) => `To‘rtburchak tomonlari ${a} sm va ${b} sm. Yuzasi necha kvadrat sm?`,
  P: ({ a, b }) => `To‘rtburchak tomonlari ${a} sm va ${b} sm. Perimetri necha sm?`,
  kvS: ({ a }) => `Kvadratning tomoni ${a} sm. Yuzasi necha kvadrat sm?`,
  kvP: ({ a }) => `Kvadratning tomoni ${a} sm. Perimetri necha sm?`,
  "S-tomon": (s) => `Yuza ${S(s)} kvadrat sm, bir tomoni ${s.b} sm. Ikkinchi tomoni necha sm?`,
  "P-tomon": (s) => `Perimetr ${P(s)} sm, bir tomoni ${s.b} sm. Ikkinchi tomoni necha sm?`,
};

function qadamlar(s: Son, katakli: boolean): Step[] {
  const { t, a, b } = s;
  const rasm = (boya?: number) => (katakli ? katak(s, boya) : chizma(s));
  switch (t) {
    case "S":
      return [
        qadam("bitta qatorni sanash", "Bitta qatorga nechta katak sig‘adi?", a, `Tepadagi qatorni sana. Uning uzunligi ${a}.`, rasm(a)),
        qadam("ko‘paytirish", `Bunday qatorlar ${b} ta. ${a} · ${b} nechta?`, a * b, kopYordam(a, b), rasm(a * b), [a, "·", b, "=", "□"]),
      ];
    case "kvS":
      return [
        qadam("ikkinchi tomon", "Kvadratning hamma tomoni teng. Ikkinchi tomoni nechta?", a, `Birinchi tomoni ${a}. Ikkinchisi ham shuncha.`, rasm(a)),
        qadam("ko‘paytirish", `${a} · ${a} nechta?`, a * a, kopYordam(a, a), rasm(a * a), [a, "·", a, "=", "□"]),
      ];
    case "P":
      return [
        qadam("ikki tomonni qo‘shish", `Avval ikki tomonini qo‘shamiz: ${a} + ${b} nechta?`, a + b, `${Math.max(a, b)} ga ${Math.min(a, b)} ni qo‘sh.`, rasm(), [a, "+", b, "=", "□"]),
        qadam("ikki marta olish", `Qarshisida yana shunday 2 ta tomon bor. ${a + b} · 2 nechta?`, 2 * (a + b), `${a + b} + ${a + b}. Shuni hisobla.`, rasm(), [a + b, "·", 2, "=", "□"]),
      ];
    case "kvP":
      return [
        qadam("tomonlarni sanash", "Kvadratning nechta teng tomoni bor?", 4, "Atrofini aylanib chiq va tomonlarini sana.", rasm()),
        qadam("ko‘paytirish", `Har biri ${a}. ${a} · 4 nechta?`, 4 * a, kopYordam(a, 4), rasm(), [a, "·", 4, "=", "□"]),
      ];
    case "S-tomon":
      return [
        qadam("ma’lum tomon", "Qaysi tomoni ma’lum? U necha sm?", b, "Chizmaning chap tomoniga qara.", rasm()),
        qadam("bo‘lish", `Yuzani ma’lum tomonga bo‘lamiz. ${S(s)} : ${b} nechta?`, a, bolYordam(S(s), b), rasm(), [S(s), ":", b, "=", "□"]),
      ];
    case "P-tomon":
      return [
        qadam("perimetrning yarmi", `Avval perimetrning yarmini topamiz: ${P(s)} : 2 nechta?`, a + b, `${P(s)} ni teng ikkiga bo‘l.`, rasm(), [P(s), ":", 2, "=", "□"]),
        qadam("ma’lum tomonni ayirish", `Bittasi ${b}. ${a + b} − ${b} nechta?`, a, `${a + b} dan ${b} ni ol.`, rasm(), [a + b, "−", b, "=", "□"]),
      ];
  }
}

function xatolar(s: Son, katakli: boolean): Mistake[] {
  const { t, a, b } = s;
  const [bir, ikki] = qadamlar(s, katakli);
  const joy = tenglama(s, "□").indexOf("□");
  const teng = (v: number) => ifoda(tenglama(s, v), [joy]);
  const rasm = (boya?: number) => (katakli ? katak(s, boya) : chizma(s));
  const yaqin = (v: number, asl: Step): Mistake => xato("hisob-xatosi", v, "Usuli to‘g‘ri, hisobda adashibsan.", "Bittaga farq qildi. Oxirgi amalni qaytadan hisoblaymiz.", teng(v), asl.visual, asl);
  switch (t) {
    case "S":
    case "kvS":
      return [
        xato("perimetr-yuza", 2 * (a + b), "Bu perimetr. Bizga yuza kerak.", "Perimetr — chetining uzunligi. Yuza — ichidagi kataklar soni. Kataklarni qatorma-qator sanaymiz.", teng(2 * (a + b)), rasm(a), bir),
        xato("yarim-perimetr", a + b, "Tomonlarni qo‘shmaymiz, ko‘paytiramiz.", `Har qatorda ${a} ta katak bor. Bunday qatorlar ${b} ta.`, teng(a + b), rasm(a), ikki),
        xato("qator-kam", a * (b - 1), "Bitta qator sanalmay qolibdi.", `Qatorlar ${b} ta. Sen ${b - 1} tasini olibsan. Hammasini olamiz.`, teng(a * (b - 1)), rasm(a * (b - 1)), ikki),
        yaqin(a * b + 1, ikki),
        yaqin(a * b - 1, ikki),
      ];
    case "P":
    case "kvP":
      return [
        xato("perimetr-yuza", a * b, "Bu yuza. Bizga perimetr kerak.", "Yuza — ichidagi kataklar. Perimetr esa chetining uzunligi. Atrofini aylanib chiqamiz.", teng(a * b), rasm(), bir),
        xato("yarim-perimetr", a + b, "Faqat ikkita tomonni qo‘shibmiz.", `${a} va ${b} dan yana bittadan bor. To‘rtala tomonini ham qo‘shamiz.`, teng(a + b), rasm(), ikki),
        xato("uch-tomon", 2 * a + b, "Bitta tomon qolib ketibdi.", `Sen 3 ta tomonni qo‘shibsan. To‘rtburchakning 4 ta tomoni bor.`, teng(2 * a + b), rasm(), ikki),
        xato("uch-tomon", a + 2 * b, "Bitta tomon qolib ketibdi.", `Sen 3 ta tomonni qo‘shibsan. To‘rtburchakning 4 ta tomoni bor.`, teng(a + 2 * b), rasm(), ikki),
        yaqin(2 * (a + b) + 1, ikki),
        yaqin(2 * (a + b) - 1, ikki),
      ];
    case "S-tomon":
      return [
        xato("boshqa-amal", S(s) - b, "Ayirmaymiz, bo‘lamiz.", `a ni ${b} ga ko‘paytirganda ${S(s)} chiqqan. a ni topish uchun ${S(s)} ni ${b} ga bo‘lamiz.`, teng(S(s) - b), rasm(), ikki),
        xato("boshqa-amal", S(s) * b, "Ko‘paytirmaymiz, bo‘lamiz.", `Tomon yuzadan katta bo‘lolmaydi. ${S(s)} ni ${b} ga bo‘lamiz.`, teng(S(s) * b), rasm(), ikki),
        ...(S(s) % 2 === 0 ? [xato("perimetr-yuza", S(s) / 2 - b, "Bu yerda yuza berilgan, perimetr emas.", `Yuza — bo‘yi bilan enining ko‘paytmasi. ${S(s)} ni 2 ga emas, ${b} ga bo‘lamiz.`, teng(S(s) / 2 - b), rasm(), bir)] : []),
        yaqin(a + 1, ikki),
        ...(a > 1 ? [yaqin(a - 1, ikki)] : []),
      ].filter((m) => !m.answer.startsWith("−") && m.answer !== "0");
    case "P-tomon":
      return [
        xato("yarmini-olmagan", P(s) - b, "Avval perimetrning yarmini olamiz.", `${P(s)} — to‘rtala tomon birga. Bitta bo‘yi va bitta eni — uning yarmi.`, teng(P(s) - b), rasm(), bir),
        xato("yarmini-olmagan", 2 * a, "Bu ikkita tomon birga.", `${P(s)} dan ikkita ${b} ni olsak, ikkita a qoladi. Bizga bittasi kerak.`, teng(2 * a), rasm(), bir),
        xato("yarim-perimetr", a + b, "Bu ikkala tomon birga.", `${a + b} — perimetrning yarmi: a va ${b} birga. Endi ${b} ni ayiramiz.`, teng(a + b), rasm(), ikki),
        ...(P(s) % b === 0 ? [xato("perimetr-yuza", P(s) / b, "Bu yerda perimetr berilgan, yuza emas.", `Perimetr tomonlarni qo‘shib topiladi. Shuning uchun ${b} ga bo‘lmaymiz.`, teng(P(s) / b), rasm(), bir)] : []),
        yaqin(a + 1, ikki),
        ...(a > 1 ? [yaqin(a - 1, ikki)] : []),
      ];
  }
}

const son = (r: Rng, turlar: readonly Tur[], a: [number, number], b: [number, number]): Son => {
  const t = pick(r, turlar);
  const kv = t.startsWith("kv");
  return top(
    () => {
      const x = int(r, a[0], a[1]);
      return { t, a: x, b: kv ? x : int(r, b[0], b[1]) };
    },
    (s) => S(s) !== P(s) && (kv || s.a !== s.b),
  );
};
/** Yuzasi va perimetri bir xil bo‘ladigan savol turlari */
const OCHIQ: Tur[] = ["S", "P"];
const HAMMASI: Tur[] = ["S", "P", "kvS", "kvP", "S-tomon", "P-tomon"];
const MASALALI = Object.keys(MASALA) as Tur[];

export default mavzu<Form, Son>({
  id: "area",
  grade: 4,
  order: 4,
  title: "Perimetr va yuza",
  uyda: "Daftar sahifasida to‘rtburchak chizing. Ichidagi kataklarni sanang, keyin chetini aylanib chiqing.",
  sign: "P va S",
  maslahat: "Perimetr — chetining uzunligi. Yuza — ichidagi kataklar soni.",
  mistakeNames: {
    "perimetr-yuza": "Perimetr bilan yuzani almashtiradi",
    "yarim-perimetr": "Faqat ikkita tomonni qo‘shadi",
    "uch-tomon": "Bitta tomonni unutadi",
    "qator-kam": "Bitta qator katakni sanamaydi",
    "yarmini-olmagan": "Perimetrdan tomon topishda yarmini olmaydi",
    "boshqa-amal": "Yuzadan tomon topishda bo‘lmaydi",
    "hisob-xatosi": "Usuli to‘g‘ri, hisobda bittaga adashadi",
  },
  lesson: [
    { title: "Yuza — ichidagi kataklar", text: "Bitta qatorda 5 ta katak bor. Bunday qatorlar 3 ta.", visual: { t: "katak", eni: 5, boyi: 3, boya: 5, tomon: ["5", "3"] }, label: "S = 5 · 3 = 15" },
    { title: "Perimetr — chetining uzunligi", text: "Atrofini aylanib chiqamiz: 5, 3, yana 5 va yana 3.", visual: { t: "katak", eni: 5, boyi: 3, chet: true, tomon: ["5", "3"] }, label: "P = (5 + 3) · 2 = 16" },
    { title: "Kvadratning tomonlari teng", text: "Hamma tomoni 4 ga teng. Shuning uchun 4 ga ko‘paytiramiz.", visual: { t: "katak", eni: 4, boyi: 4, chet: true, tomon: ["4", "4"] }, label: "P = 4 · 4 = 16" },
    { title: "Noma’lum tomonni topamiz", text: "Yuza 24, bir tomoni 4. Demak, 24 ni 4 ga bo‘lamiz.", visual: { t: "katak", eni: 15, boyi: 10, toza: true, tomon: ["a", "4 sm"], ichi: "S = 24" }, label: "a = 24 : 4 = 6" },
    { text: "Tomonlari 6 va 4. Yuzani top: ichida nechta katak bor?", visual: { t: "katak", eni: 6, boyi: 4, boya: 6, tomon: ["6", "4"] }, ask: { answer: "24", expr: ["6", "·", "4", "=", "□"], hint: "Har qatorda 6 ta. 6 ni 4 marta qo‘sh." } },
    { text: "Endi perimetr. Avval ikki tomonini qo‘sh: 6 + 4 nechta?", visual: { t: "katak", eni: 6, boyi: 4, chet: true, tomon: ["6", "4"] }, ask: { answer: "10", expr: ["6", "+", "4", "=", "□"], whole: "20", hint: "6 dan keyin yana 4 ta sana." } },
    { text: "Qarshisida yana shunday 2 ta tomon bor. 10 · 2 nechta?", visual: { t: "katak", eni: 6, boyi: 4, chet: true, tomon: ["6", "4"] }, ask: { answer: "20", expr: ["10", "·", "2", "=", "□"], hint: "10 va yana 10. Shuni qo‘sh." } },
  ],
  yasa(form, s, level, rng) {
    const { t, a, b } = s;
    const katakli = form === "katak-yoz" || form === "chet-yoz" || form === "katak-tanla";
    const savollar = MASALA[t] ?? [];
    const no = form === "masala" ? int(rng, 0, savollar.length - 1) : undefined;
    const answer = { S: a * b, kvS: a * b, P: 2 * (a + b), kvP: 4 * a, "S-tomon": a, "P-tomon": a }[t];
    const katakda = perimetrmi(t) ? "Bitta katakning tomoni 1 sm. Perimetr necha sm?" : "Yuzani top. Ichida nechta katak bor?";
    const p = misol("area", level, {
      form,
      no,
      shape: t,
      prompt: {
        "katak-yoz": katakda,
        "chet-yoz": katakda,
        "katak-tanla": katakda,
        sakra: `Tomonlari ${a} sm va ${b} sm. To‘rtala tomonini yurib chiq. Perimetr necha sm?`,
        "chizma-yoz": perimetrmi(t) ? "Chizmaga qara. Perimetr necha sm?" : "Chizmaga qara. Yuza necha kvadrat sm?",
        "chizma-bosh": t === "S-tomon" ? "Yuza va bir tomoni ma’lum. a necha sm?" : "Perimetr va bir tomoni ma’lum. a necha sm?",
        "son-yoz": SAVOL[t](s),
        "son-tanla": SAVOL[t](s),
        masala: no === undefined ? "" : savollar[no](s),
      }[form],
      equation: tenglama(s, "□"),
      expr: form === "masala" ? ["□"] : [tomonmi(t) ? "a" : perimetrmi(t) ? "P" : "S", "=", "□"],
      answer: String(answer),
      steps: qadamlar(s, katakli),
      mistakes: xatolar(s, katakli),
    });
    const oq = { from: 0, to: P(s) + a, start: 0, labels: "tens" as const, qadam: 1, belgi: P(s) > 30 ? 10 : 5 };
    if (katakli) p.visual = katak(s);
    if (form.startsWith("chizma")) p.visual = chizma(s);
    if (form === "sakra") {
      p.visual = { t: "line", ...oq, hops: [] };
      p.interact = { t: "hop", ...oq, steps: [-a, -b, b, a] };
      p.action = "Har tomonini bir marta yurasan.";
    }
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [answer + 2, answer + 10]);
    return p;
  },
  darajalar: [
    { turlar: ["katak-yoz", "chet-yoz"], son: (r, f) => son(r, [f === "chet-yoz" ? "P" : "S"], [3, 8], [2, 5]) },
    { turlar: ["chet-yoz", "katak-yoz", "katak-tanla"], son: (r, f) => son(r, f === "katak-tanla" ? OCHIQ : f === "chet-yoz" ? ["P"] : ["S"], [3, 10], [2, 6]) },
    { turlar: ["katak-tanla", "chet-yoz", "katak-yoz"], son: (r, f) => son(r, f === "katak-tanla" ? OCHIQ : f === "chet-yoz" ? ["P", "P", "kvP"] : ["S", "S", "kvS"], [4, 12], [3, 7]) },
    { turlar: ["sakra", "chizma-yoz"], son: (r, f) => son(r, f === "sakra" ? ["P"] : OCHIQ, [4, 12], [3, 9]) },
    { turlar: ["chizma-yoz", "chizma-bosh", "sakra"], son: (r, f) => son(r, f === "sakra" ? ["P"] : f === "chizma-bosh" ? ["S-tomon"] : ["S", "P", "kvP"], [5, 14], [3, 9]) },
    { turlar: ["chizma-bosh", "chizma-yoz"], son: (r, f) => son(r, f === "chizma-bosh" ? ["S-tomon", "P-tomon"] : ["S", "P", "kvS", "kvP"], [6, 20], [4, 12]) },
    { turlar: ["son-yoz", "son-tanla"], son: (r) => son(r, ["S", "P", "kvS", "kvP"], [6, 25], [4, 12]) },
    { turlar: ["son-yoz", "chizma-bosh", "son-tanla"], son: (r, f) => son(r, f === "chizma-bosh" ? ["S-tomon", "P-tomon"] : HAMMASI, [8, 30], [5, 15]) },
    { turlar: ["masala", "son-yoz"], son: (r, f) => son(r, f === "masala" ? MASALALI : HAMMASI, [8, 40], [4, 15]) },
    { turlar: ["masala", "son-yoz", "chizma-bosh", "son-tanla"], son: (r, f) => son(r, f === "masala" ? MASALALI : f === "chizma-bosh" ? ["S-tomon", "P-tomon"] : HAMMASI, [12, 60], [6, 25]) },
  ],
  birga: [["katak-yoz", { t: "S", a: 7, b: 3 }], ["chet-yoz", { t: "P", a: 7, b: 3 }], ["chizma-bosh", { t: "S-tomon", a: 8, b: 5 }]],
  oson: (p, r) => {
    const t = p.shape as Tur;
    return [tomonmi(t) ? "chizma-bosh" : perimetrmi(t) ? "chet-yoz" : "katak-yoz", son(r, [t], [3, 7], [2, 5])];
  },
});
