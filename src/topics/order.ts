import { bolYordam, ifoda, kopYordam, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int, pick } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** Ifodaning tuzilishi: qavs va amallar qanday joylashgan */
type Tur = "a+b·c" | "b·c+a" | "a−b·c" | "(a+b)·c" | "a−(b+c)" | "a+b:c" | "a−b+c" | "(a−b)·c" | "b·c−a";
interface Son {
  t: Tur;
  a: number;
  b: number;
  c: number;
}
type Form = "rasm-yoz" | "rasm-tanla" | "sakra" | "oq-yoz" | "tartib-yoz" | "tartib-tanla" | "son-yoz" | "son-tanla" | "son-bosh" | "masala";
type Amal = "+" | "−" | "·" | ":";

const bajar = (x: number, op: Amal, y: number) => (op === "+" ? x + y : op === "−" ? x - y : op === "·" ? x * y : x / y);
const yordam = (x: number, op: Amal, y: number) =>
  op === "·" ? kopYordam(x, y) : op === ":" ? bolYordam(x, y) : op === "+" ? `${Math.max(x, y)} ga ${Math.min(x, y)} ni qo‘sh.` : `${x} dan ${y} ni ol.`;

/** parts: ekrandagi yozuvi. bir, ikki: amallar belgisining o‘rni, bajarilish tartibida */
function yoyilma({ t, a, b, c }: Son): { parts: string[]; bir: number; ikki: number } {
  const [A, B, C] = [a, b, c].map(String);
  switch (t) {
    case "a+b·c": return { parts: [A, "+", B, "·", C], bir: 3, ikki: 1 };
    case "b·c+a": return { parts: [B, "·", C, "+", A], bir: 1, ikki: 3 };
    case "b·c−a": return { parts: [B, "·", C, "−", A], bir: 1, ikki: 3 };
    case "a−b·c": return { parts: [A, "−", B, "·", C], bir: 3, ikki: 1 };
    case "a+b:c": return { parts: [A, "+", B, ":", C], bir: 3, ikki: 1 };
    case "a−b+c": return { parts: [A, "−", B, "+", C], bir: 1, ikki: 3 };
    case "(a+b)·c": return { parts: ["(", A, "+", B, ")", "·", C], bir: 2, ikki: 5 };
    case "(a−b)·c": return { parts: ["(", A, "−", B, ")", "·", C], bir: 2, ikki: 5 };
    case "a−(b+c)": return { parts: [A, "−", "(", B, "+", C, ")"], bir: 4, ikki: 1 };
  }
}
const qavsli = (t: Tur) => t.includes("(");

function hisob(s: Son) {
  const { parts, bir, ikki } = yoyilma(s);
  const son = (i: number) => Number(parts[i]);
  const op1 = parts[bir] as Amal;
  const op2 = parts[ikki] as Amal;
  const birinchi: [number, Amal, number] = [son(bir - 1), op1, son(bir + 1)];
  const oraliq = bajar(...birinchi);
  // Birinchi amal o‘rniga natijasi yoziladi: 2 + 3 · 4 -> 2 + 12
  const chapda = bir < ikki;
  const ikkinchi: [number, Amal, number] = chapda ? [oraliq, op2, son(ikki + 1)] : [son(ikki - 1), op2, oraliq];
  return { parts, bir, ikki, birinchi, ikkinchi, oraliq, javob: bajar(...ikkinchi) };
}

/** Buyumli rasm: savatlar va yonidagilar, olib qo‘yilganlar */
function rasm({ t, a, b, c }: Son): Visual | null {
  if (t === "a+b·c" || t === "b·c+a") return { t: "guruh", soni: b, ichida: [{ item: "olma", n: c }], yon: [{ item: "olma", n: a }] };
  if (t === "(a+b)·c") return { t: "guruh", soni: c, ichida: [{ item: "olma", n: a }, { item: "nok", n: b }] };
  if (t === "a−b·c") return { t: "toplam", narsa: { item: "konfet", n: a, xira: b * c } };
  if (t === "a−(b+c)") return { t: "toplam", narsa: { item: "konfet", n: a, xira: b + c } };
  return null;
}
const izoh = ({ t, a, b, c }: Son): string =>
  ({
    "a+b·c": `Yonida ${a} ta olma, ${b} ta savatda ${c} tadan. Jami nechta?`,
    "b·c+a": `${b} ta savatda ${c} tadan olma, yonida ${a} ta. Jami nechta?`,
    "(a+b)·c": `${c} ta savat. Har birida ${a} ta olma va ${b} ta nok. Jami nechta?`,
    "a−b·c": `${a} ta konfet bor edi. ${b} ta bolaga ${c} tadan berdik. Nechta qoldi?`,
    "a−(b+c)": `${a} ta konfet bor edi. ${b} ta va yana ${c} ta oldik. Nechta qoldi?`,
  })[t as string] ?? "";

const MASALA: Partial<Record<Tur, ((s: Son) => string)[]>> = {
  "a+b·c": [
    ({ a, b, c }) => `Stolda ${a} ta kitob bor. ${b} ta tokchada ${c} tadan kitob turibdi. Jami nechta kitob?`,
    ({ a, b, c }) => `Sinfda ${a} ta bola turibdi. ${b} ta partada ${c} tadan bola o‘tiribdi. Jami nechta bola?`,
  ],
  "b·c+a": [
    ({ a, b, c }) => `${b} ta qutida ${c} tadan qalam bor. Yana ${a} ta qalam olib kelishdi. Jami nechta qalam?`,
    ({ a, b, c }) => `${b} ta shoxda ${c} tadan qush bor. Yana ${a} ta qush uchib keldi. Jami nechta qush?`,
  ],
  "a−b·c": [
    ({ a, b, c }) => `Do‘konda ${a} ta shar bor edi. ${b} ta bola ${c} tadan shar oldi. Nechta shar qoldi?`,
    ({ a, b, c }) => `Kitob ${a} bet. Nodir ${b} kun ${c} betdan o‘qidi. Yana necha bet qoldi?`,
  ],
  "(a+b)·c": [
    ({ a, b, c }) => `Bitta sovg‘ada ${a} ta konfet va ${b} ta pechenye bor. ${c} ta sovg‘ada jami nechta shirinlik bor?`,
    ({ a, b, c }) => `Har stolda ${a} ta piyola va ${b} ta likopcha bor. ${c} ta stolda jami nechta idish bor?`,
  ],
  "a−(b+c)": [
    ({ a, b, c }) => `Avtobusda ${a} kishi bor edi. ${b} ta bola va ${c} ta katta odam tushdi. Necha kishi qoldi?`,
    ({ a, b, c }) => `Savatda ${a} ta tuxum bor edi. ${b} tasi pishirildi, ${c} tasi sindi. Nechta qoldi?`,
  ],
  "a−b+c": [
    ({ a, b, c }) => `Avtobusda ${a} kishi bor edi. ${b} kishi tushdi, ${c} kishi chiqdi. Endi necha kishi bor?`,
    ({ a, b, c }) => `Kutubxonada ${a} ta kitob bor edi. ${b} tasi olindi, ${c} tasi qaytdi. Endi nechta kitob bor?`,
  ],
};

function qadamlar(s: Son, rasmli: boolean): Step[] {
  const { parts, bir, ikki, birinchi, ikkinchi, oraliq, javob } = hisob(s);
  const [x, op, y] = birinchi;
  const [z, op2, w] = ikkinchi;
  const korgazma = (rasmli && rasm(s)) || null;
  const sabab = qavsli(s.t) ? "Avval qavs ichi" : op === "·" ? "Avval ko‘paytirish" : op === ":" ? "Avval bo‘lish" : "Chapdan boshlaymiz";
  return [
    qadam("birinchi amal", `${sabab}: ${x} ${op} ${y} nechta?`, oraliq, yordam(x, op, y), korgazma ?? ifoda(parts, [bir - 1, bir, bir + 1], [bir, ikki]), [x, op, y, "=", "□"]),
    qadam("ikkinchi amal", `Endi ikkinchi amal: ${z} ${op2} ${w} nechta?`, javob, yordam(z, op2, w), korgazma ?? ifoda([z, op2, w], [bir < ikki ? 0 : 2]), [z, op2, w, "=", "□"]),
  ];
}

function xatolar(s: Son, rasmli: boolean): Mistake[] {
  const { t, a, b, c } = s;
  const { parts, bir, ikki, birinchi, oraliq, javob } = hisob(s);
  const [bir1, ikki1] = qadamlar(s, rasmli);
  const korgazma = rasm(s) ?? ifoda(parts, [bir - 1, bir, bir + 1], [bir, ikki]);
  const teng = (v: number, glow: number[]) => ifoda([...parts, "=", v], glow);
  const [x, op, y] = birinchi;
  const list: Mistake[] = [];
  const olmali = t === "a+b·c" || t === "b·c+a";

  // Belgilar tartibi buzilgan: qaysi amal birinchi bajarilishi kerakligiga qaralmagan
  const tartib = { "a+b·c": (a + b) * c, "b·c+a": b * (c + a), "a−b·c": (a - b) * c, "a+b:c": (a + b) / c, "b·c−a": b * (c - a) }[t as string];
  if (tartib !== undefined && Number.isInteger(tartib) && tartib >= 0)
    list.push(
      xato(
        "tartib-buzilgan",
        tartib,
        op === "·" ? "Ko‘paytirish birinchi bajariladi." : "Bo‘lish birinchi bajariladi.",
        olmali
          ? `Avval savatlarni sanaymiz: ${b} ta savatda ${c} tadan olma. Keyin yonidagi ${a} tasini qo‘shamiz.`
          : t === "a−b·c"
            ? `Avval nechta konfet berilganini topamiz: ${b} bolaga ${c} tadan. Keyin uni ${a} dan ayiramiz.`
            : `Qavs yo‘q. Avval ${x} ${op} ${y} ni topamiz. Keyin ikkinchi amalni bajaramiz.`,
        teng(tartib, [ikki]),
        korgazma,
        bir1,
      ),
    );
  if (t === "a−b+c" && a - (b + c) >= 0)
    list.push(xato("tartib-buzilgan", a - (b + c), "Chapdan o‘ngga boramiz.", `Qavs yo‘q. Avval ${a} − ${b} ni topamiz. Keyin ${c} ni qo‘shamiz.`, teng(a - (b + c), [ikki]), korgazma, bir1));
  // Qavsga qaralmagan
  const qavssiz = { "(a+b)·c": a + b * c, "a−(b+c)": a - b + c, "(a−b)·c": a - b * c }[t as string];
  if (qavssiz !== undefined && qavssiz >= 0)
    list.push(
      xato(
        "qavs-tashlangan",
        qavssiz,
        "Qavsga qaraymiz.",
        t === "(a+b)·c" ? `Qavs ichida ${a} + ${b}: bitta savatdagi mevalar. Avval shuni topamiz. Keyin ${c} ta savatni sanaymiz.` : `Qavs ichidagi amal birinchi bajariladi. Avval ${x} ${op} ${y} ni topamiz.`,
        teng(qavssiz, [bir]),
        korgazma,
        bir1,
      ),
    );
  list.push(
    xato("birinchida-toxtagan", oraliq, "Bu faqat birinchi amal.", `${x} ${op} ${y} = ${oraliq}. Hali ikkinchi amal bor. Uni ham bajaramiz.`, teng(oraliq, [ikki]), korgazma, ikki1),
  );
  // Nuqtani qo‘shish deb o‘qigan
  if (parts.includes("·")) {
    const qoshib = { "a+b·c": a + b + c, "b·c+a": a + b + c, "a−b·c": a - (b + c), "(a+b)·c": a + b + c, "(a−b)·c": a - b + c, "b·c−a": b + c - a }[t as string]!;
    if (qoshib >= 0) {
      const kop = parts.indexOf("·");
      list.push(xato("belgi-adashgan", qoshib, "Nuqta — ko‘paytirish belgisi.", `${parts[kop - 1] === ")" ? "Qavsdagi sonni" : `${b} ni`} ${c} ga ko‘paytiramiz, qo‘shmaymiz.`, teng(qoshib, [kop]), korgazma, bir1));
    }
  }
  for (const d of [1, -1])
    if (javob + d >= 0) list.push(xato("hisob-xatosi", javob + d, "Tartib to‘g‘ri, hisobda adashibsan.", `Bittaga farq qildi. Ikkinchi amalni qaytadan hisoblaymiz.`, teng(javob + d, [parts.length + 1]), korgazma, ikki1));
  return list;
}

/** □ + b · c = natija */
function boshQismi({ a, b, c }: Son): { steps: Step[]; mistakes: Mistake[] } {
  const [bc, jami] = [b * c, a + b * c];
  const kop = qadam("birinchi amal", `Avval ko‘paytirish: ${b} · ${c} nechta?`, bc, kopYordam(b, c), ifoda(["□", "+", b, "·", c, "=", jami], [2, 3, 4]), [b, "·", c, "=", "□"]);
  const ol = qadam("ikkinchi amal", `${bc} ga nechta qo‘shsak, ${jami} bo‘ladi?`, a, `${jami} dan ${bc} ni ol.`, ifoda(["□", "+", bc, "=", jami], [0]), [jami, "−", bc, "=", "□"]);
  const teng = (v: number, glow: number[]) => ifoda([v, "+", b, "·", c, "=", jami], glow);
  const korgazma: Visual = { t: "lenta", ustida: String(jami), qism: [{ yozuv: "?", en: Math.max(a, bc * 0.4) }, ...Array.from({ length: b }, (_, i) => ({ yozuv: String(c), en: Math.max(c, a / 4), rang: (i % 2 ? 2 : 1) as 1 | 2 }))] };
  const orqa = jami / c - b;
  return {
    steps: [kop, ol],
    mistakes: [
      ...(Number.isInteger(orqa) && orqa >= 0 ? [xato("tartib-buzilgan", orqa, "Ko‘paytirish birinchi bajariladi.", `Bo‘sh joyni ${b} ga qo‘shib, keyin ko‘paytirmaymiz. Avval ${b} · ${c} ni topamiz.`, teng(orqa, [1]), korgazma, kop)] : []),
      xato("birinchida-toxtagan", bc, "Bu faqat birinchi amal.", `${b} · ${c} = ${bc}. Endi ${jami} ga yetishi uchun nechta kerakligini topamiz.`, teng(bc, [0]), korgazma, ol),
      xato("belgi-adashgan", jami + bc, "Bu yerda ayiramiz.", `Jami ${jami}. Uning ${bc} tasi ma’lum. Qolganini topish uchun ayiramiz.`, teng(jami + bc, [0]), korgazma, ol),
      ...[a + 1, a - 1].filter((v) => v >= 0).map((v) => xato("hisob-xatosi", v, "Tartib to‘g‘ri, hisobda adashibsan.", "Bittaga farq qildi. Ikkinchi amalni qaytadan hisoblaymiz.", teng(v, [0]), korgazma, ol)),
    ],
  };
}

const son = (r: Rng, turlar: readonly Tur[], eng: number, kop: [number, number], qoshiluvchi: [number, number]): Son => {
  const t = pick(r, turlar);
  return top(
    () => {
      const [b, c] = [int(r, kop[0], kop[1]), int(r, kop[0], kop[1])];
      const a = int(r, qoshiluvchi[0], qoshiluvchi[1]);
      if (t === "a+b:c") return { t, a, b: b * c, c };
      if (t === "a−b·c") return { t, a: b * c + a, b, c };
      if (t === "a−(b+c)") return { t, a: b + c + a, b, c };
      if (t === "a−b+c") return { t, a: b + a, b, c };
      if (t === "(a−b)·c") return { t, a: b + int(r, 2, 9), b, c };
      if (t === "(a+b)·c") return { t, a: int(r, 1, Math.max(4, 10 - b)), b, c };
      return { t, a, b, c };
    },
    (s) => {
      const { javob, oraliq } = hisob(s);
      return javob > 1 && javob <= eng && s.a <= eng && oraliq !== javob && s.b !== s.c && (s.t !== "b·c−a" || s.c > s.a);
    },
  );
};
const RASMLI: Tur[] = ["a+b·c", "b·c+a", "a−b·c", "(a+b)·c", "a−(b+c)"];
const HAMMASI: Tur[] = [...RASMLI, "a+b:c", "a−b+c", "(a−b)·c", "b·c−a"];

export default mavzu<Form, Son>({
  id: "order",
  grade: 3,
  order: 4,
  title: "Amallar tartibi",
  uyda: "2 + 3 · 4 ni birga yeching. Bolangiz qaysi amal birinchi va nega ekanini aytsin.",
  sign: "2 + 3 · 4",
  maslahat: "Avval qavs ichi, keyin · va :, oxirida + va − bajariladi.",
  mistakeNames: {
    "tartib-buzilgan": "Amallarni tartibi bilan bajarmaydi",
    "qavs-tashlangan": "Qavsga e’tibor bermaydi",
    "birinchida-toxtagan": "Birinchi amaldan keyin to‘xtab qoladi",
    "belgi-adashgan": "Ko‘paytirish belgisini qo‘shish deb o‘qiydi",
    "hisob-xatosi": "Tartibi to‘g‘ri, hisobda bittaga adashadi",
  },
  lesson: [
    { title: "Avval savatlarni sanaymiz", text: "3 ta savatda 4 tadan olma. Yonida yana 2 ta olma.", visual: { t: "guruh", soni: 3, ichida: [{ item: "olma", n: 4 }], yon: [{ item: "olma", n: 2 }] }, label: "2 + 3 · 4 = 14" },
    { title: "Ko‘paytirish birinchi", text: "Avval 3 · 4 = 12. Keyin 2 + 12 = 14.", visual: ifoda([2, "+", 3, "·", 4], [2, 3, 4], [3, 1]), label: "2 + 12 = 14" },
    { title: "Bo‘lish ham birinchi", text: "Avval 8 : 2 = 4. Keyin 10 + 4 = 14.", visual: ifoda([10, "+", 8, ":", 2], [2, 3, 4], [3, 1]), label: "10 + 4 = 14" },
    { title: "Qavs hammasidan oldin", text: "Har savatda 2 ta olma va 3 ta nok. Bitta savatda 5 ta meva.", visual: { t: "guruh", soni: 4, ichida: [{ item: "olma", n: 2 }, { item: "nok", n: 3 }] }, label: "(2 + 3) · 4 = 20" },
    { text: "Endi o‘zing! 5 + 2 · 3. Qaysi amal birinchi? Uni hisobla.", visual: ifoda([5, "+", 2, "·", 3]), ask: { answer: "6", expr: ["2", "·", "3", "=", "□"], whole: "11", hint: "Ko‘paytirish birinchi: 3 + 3.", visual: ifoda([5, "+", 2, "·", 3], [2, 3, 4], [3, 1]) } },
    { text: "2 · 3 = 6. Endi 5 + 6 nechta?", visual: ifoda([5, "+", 6], [2]), ask: { answer: "11", expr: ["5", "+", "6", "=", "□"], hint: "5 + 5 = 10. Yana 1." } },
    { text: "(4 + 3) · 2. Avval qavs ichini hisobla.", visual: ifoda(["(", 4, "+", 3, ")", "·", 2], [1, 2, 3], [2, 5]), ask: { answer: "7", expr: ["4", "+", "3", "=", "□"], whole: "14", hint: "4 dan keyin yana 3 ta sana." } },
  ],
  yasa(form, s, level, rng) {
    const { parts, javob, bir, ikki } = hisob(s);
    const rasmli = form.startsWith("rasm");
    const bosh = form === "son-bosh";
    const savollar = MASALA[s.t] ?? [];
    const no = form === "masala" ? int(rng, 0, savollar.length - 1) : undefined;
    const p = misol("order", level, {
      form,
      no,
      shape: bosh ? "bosh" : s.t,
      prompt: {
        "rasm-yoz": izoh(s),
        "rasm-tanla": izoh(s),
        sakra: `Qoplonvoy ${s.a} da. ${s.b} marta ${s.c} tadan ${s.t === "a−b·c" ? "orqaga" : "oldinga"} sakra. Qaysi songa borasan?`,
        "oq-yoz": `${s.a} dan ${s.b} marta ${s.c} tadan ${s.t === "a−b·c" ? "orqaga" : "oldinga"} sakradik. Qaysi songa keldik?`,
        "tartib-yoz": "Avval 1-amalni, keyin 2-amalni bajar. Javob nechta?",
        "tartib-tanla": "Avval 1-amalni, keyin 2-amalni bajar. Javob qaysi?",
        "son-yoz": "Qaysi amal birinchi? Hisobla.",
        "son-tanla": "Qaysi amal birinchi? Javobni tanla.",
        "son-bosh": "Bo‘sh joyga qaysi son mos?",
        masala: no === undefined ? "" : savollar[no](s),
      }[form],
      equation: bosh ? ["□", "+", s.b, "·", s.c, "=", javob] : [...parts, "=", "□"],
      ...(form === "masala" && { expr: ["□"] }),
      answer: String(bosh ? s.a : javob),
      ...(bosh ? boshQismi(s) : { steps: qadamlar(s, rasmli), mistakes: xatolar(s, rasmli) }),
    });
    const hop = s.t === "a−b·c" ? -s.c : s.c;
    const eng = Math.max(s.a, javob);
    const oq = { from: Math.max(0, Math.min(s.a, javob) - s.c), to: eng + s.c, start: s.a, labels: "tens" as const, qadam: 1, belgi: eng > 30 ? 10 : 5 };
    if (rasmli) p.visual = rasm(s)!;
    if (form.startsWith("tartib")) p.visual = ifoda(parts, undefined, [bir, ikki]);
    if (form === "oq-yoz") p.visual = { t: "line", ...oq, hops: Array(s.b).fill(hop) };
    if (form === "sakra") {
      p.visual = { t: "line", ...oq, hops: [] };
      p.interact = { t: "hop", ...oq, steps: [-s.c, s.c] };
      p.action = "Necha marta sakraganingni sanab bor.";
    }
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [javob + 2, javob + 10]);
    return p;
  },
  darajalar: [
    { turlar: ["rasm-yoz", "rasm-tanla"], son: (r) => son(r, ["a+b·c", "b·c+a"], 30, [2, 5], [1, 8]) },
    { turlar: ["rasm-yoz", "rasm-tanla", "rasm-yoz"], son: (r) => son(r, ["a+b·c", "b·c+a", "a−b·c"], 30, [2, 5], [2, 9]) },
    { turlar: ["rasm-tanla", "rasm-yoz"], son: (r) => son(r, ["(a+b)·c", "a−(b+c)", "a−b·c"], 40, [2, 5], [2, 9]) },
    { turlar: ["sakra", "oq-yoz"], son: (r) => son(r, ["a+b·c", "a−b·c"], 45, [2, 6], [2, 15]) },
    { turlar: ["tartib-yoz", "oq-yoz", "tartib-tanla"], son: (r, f) => son(r, f === "oq-yoz" ? ["a+b·c", "a−b·c"] : RASMLI, 50, [2, 6], [2, 20]) },
    { turlar: ["tartib-yoz", "tartib-tanla"], son: (r) => son(r, ["(a+b)·c", "a−(b+c)", "a+b:c", "(a−b)·c", "a−b+c"], 70, [2, 8], [3, 30]) },
    { turlar: ["son-yoz", "son-tanla"], son: (r) => son(r, ["a+b·c", "b·c+a", "a−b·c", "(a+b)·c", "b·c−a"], 80, [2, 8], [3, 30]) },
    { turlar: ["son-yoz", "son-bosh", "son-tanla"], son: (r, f) => son(r, f === "son-bosh" ? ["a+b·c"] : HAMMASI, 90, [3, 9], [4, 40]) },
    { turlar: ["masala", "son-yoz"], son: (r, f) => son(r, f === "masala" ? (Object.keys(MASALA) as Tur[]) : HAMMASI, 100, [3, 9], [5, 45]) },
    { turlar: ["masala", "son-yoz", "son-bosh", "tartib-yoz", "son-tanla"], son: (r, f) => son(r, f === "masala" ? (Object.keys(MASALA) as Tur[]) : f === "son-bosh" ? ["a+b·c"] : HAMMASI, 100, [4, 9], [8, 60]) },
  ],
  birga: [["rasm-yoz", { t: "a+b·c", a: 3, b: 2, c: 4 }], ["rasm-yoz", { t: "(a+b)·c", a: 2, b: 1, c: 5 }], ["son-yoz", { t: "a−b·c", a: 20, b: 3, c: 4 }]],
  oson: (p, r) => (p.shape === "bosh" ? ["son-bosh", son(r, ["a+b·c"], 25, [2, 4], [2, 9])] : [rasm({ t: p.shape as Tur, a: 1, b: 1, c: 1 }) ? "rasm-yoz" : "tartib-yoz", son(r, [p.shape as Tur], 30, [2, 5], [2, 8])]),
});
