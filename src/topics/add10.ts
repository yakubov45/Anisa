import { int, pick, shuffle } from "@/lib/rng";
import type { ItemKind, Mistake, Problem, Rng, Step, Topic, Visual } from "@/lib/types";

const ID = "add10";
const ITEMS: ItemKind[] = ["olma", "nok", "gilos", "konfet", "shar"];

/* ---------- Rasmlar ---------- */

const baskets = (item: ItemKind, a: number, b: number, extra: Partial<Extract<Visual, { t: "items" }>> = {}): Visual => ({
  t: "items",
  item,
  groups: [{ n: a }, { n: b }],
  ...extra,
});
const line = (start: number, hops: number[], hide = false): Visual => ({
  t: "line",
  from: 0,
  to: 10,
  start,
  hops,
  hide,
  labels: "all",
});
const ones = (n: number) => Array.from({ length: n }, () => 1);

/* ---------- a + b = □ ---------- */

function sumSteps(a: number, b: number, item: ItemKind): Step[] {
  return [
    {
      tag: "birinchi savat",
      ask: `Birinchi savatda nechta ${item} bor?`,
      answer: String(a),
      hint: "Har biriga bir marta teg va sana.",
      visual: { t: "items", item, groups: [{ n: a, glow: true }, { n: b }], tap: true },
    },
    {
      tag: "ikkinchi savat",
      ask: `Ikkinchi savatda nechta ${item} bor?`,
      answer: String(b),
      hint: "Faqat ikkinchi savatni sana.",
      visual: { t: "items", item, groups: [{ n: a }, { n: b, glow: true }], tap: true },
    },
    {
      tag: "hammasini sanash",
      ask: "Ikki savatni bittaga soldik. Endi nechta bo‘ldi?",
      answer: String(a + b),
      hint: "Hammasiga bittadan teg va sana.",
      visual: baskets(item, a, b, { merge: true, tap: true }),
    },
  ];
}

function sumMistakes(a: number, b: number, item: ItemKind): Mistake[] {
  const steps = sumSteps(a, b, item);
  const all = steps[2];
  const eq = (given: number, glow: number[]): Visual => ({
    t: "expr",
    parts: [String(a), "+", String(b), "=", String(given)],
    glow,
  });
  const list: Mistake[] = [
    {
      type: "bittasini-yozgan",
      answer: String(a),
      title: "Ikkinchi savat esdan chiqibdi.",
      why: `Birinchi savatda ${a} ta ${item} bor. Yonida yana ${b} ta ${item} turibdi. Ularni ham shu savatga solamiz.`,
      where: eq(a, [2]),
      visual: baskets(item, a, b, { merge: true }),
      redo: all,
    },
    {
      type: "bittasini-yozgan",
      answer: String(b),
      title: "Birinchi savat esdan chiqibdi.",
      why: `Ikkinchi savatda ${b} ta ${item} bor. Yonida yana ${a} ta ${item} turibdi. Hammasini bitta savatga solamiz.`,
      where: eq(b, [0]),
      visual: baskets(item, a, b, { merge: true }),
      redo: all,
    },
    {
      type: "bir-kam",
      answer: String(a + b - 1),
      title: "Bitta sakrash yetmay qolibdi.",
      why: `Biz ${a} da turibmiz. ${a} ning o‘zini sanamaymiz. Sanashni keyingi sondan boshlaymiz.`,
      where: eq(a + b - 1, [4]),
      visual: line(a, [1], true),
      redo: {
        tag: "sanashni boshlash",
        ask: `${a} dan oldinga 1 marta sakradik. Qaysi songa keldik?`,
        answer: String(a + 1),
        hint: `${a} dan keyin qaysi son keladi?`,
        visual: line(a, [1], true),
      },
    },
    {
      type: "bir-kop",
      answer: String(a + b + 1),
      title: `Bitta ${item} ikki marta sanalibdi.`,
      why: `Har bir ${item}ga faqat bir marta tegamiz. Tegsang, uning ustida raqam chiqadi.`,
      where: eq(a + b + 1, [4]),
      visual: baskets(item, a, b),
      redo: all,
    },
    {
      type: "ayirgan",
      answer: String(Math.abs(a - b)),
      title: "Belgiga qaraymiz.",
      why: `Bu yerda + belgisi turibdi. Qo‘shish — ikki savatni bittaga solish. Shunda ${item} ko‘payadi.`,
      where: eq(Math.abs(a - b), [1]),
      visual: baskets(item, a, b, { merge: true }),
      redo: all,
    },
    {
      type: "yonma-yon",
      answer: `${a}${b}`,
      title: "Ikki son yonma-yon yozilib qolibdi.",
      why: `${a} va ${b} yonma-yon tursa, ${a}${b} bo‘ladi. Bu juda ko‘p! Biz esa hammasini birga sanaymiz.`,
      where: eq(Number(`${a}${b}`), [4]),
      visual: baskets(item, a, b, { merge: true }),
      redo: all,
    },
  ];
  return clean(list, a + b);
}

/* ---------- a + □ = c ---------- */

function blankSteps(a: number, c: number, item: ItemKind, eq: string[]): Step[] {
  const x = c - a;
  return [
    {
      tag: "hammasi nechta",
      ask: `Hammasi nechta ${item} bo‘lishi kerak?`,
      answer: String(c),
      hint: "Tenglik belgisidan keyingi songa qara.",
      visual: { t: "expr", parts: eq, glow: [4] },
    },
    {
      tag: "hozir nechta",
      ask: `Savatda hozir nechta ${item} bor?`,
      answer: String(a),
      hint: "Savatdagi har biriga teg va sana.",
      visual: { t: "items", item, groups: [{ n: a, glow: true }], tap: true },
    },
    {
      tag: "yetmaganini topish",
      ask: `${a} ta bor. ${c} ta bo‘lishi uchun yana nechta kerak?`,
      answer: String(x),
      hint: "Faqat ikkinchi savatdagi xira rasmlarni sana.",
      visual: { t: "items", item, groups: [{ n: a }, { n: x, ghost: true }], tap: true },
    },
  ];
}

function blankMistakes(a: number, c: number, item: ItemKind, eq: string[]): Mistake[] {
  const x = c - a;
  const last = blankSteps(a, c, item, eq)[2];
  const hole = eq.indexOf("□");
  const known = hole === 0 ? 2 : 0;
  const shown = (given: number, glow: number[]): Visual => ({
    t: "expr",
    parts: eq.map((p, i) => (i === hole ? String(given) : p)),
    glow,
  });
  const list: Mistake[] = [
    {
      type: "hammasini-yozgan",
      answer: String(c),
      title: "Hammasining soni yozilib qolibdi.",
      why: `${c} — bu hammasi. Savatda ${a} ta ${item} oldindan bor. Biz faqat yangilarini sanaymiz.`,
      where: shown(c, [hole]),
      visual: { t: "items", item, groups: [{ n: a }, { n: x, ghost: true }] },
      redo: last,
    },
    {
      type: "bittasini-yozgan",
      answer: String(a),
      title: "Savatdagi son qayta yozilibdi.",
      why: `Savatda ${a} ta ${item} oldindan bor. Bizga ${c} ta kerak. Yetmaganini topamiz.`,
      where: shown(a, [known]),
      visual: { t: "items", item, groups: [{ n: a, glow: true }, { n: x, ghost: true }] },
      redo: last,
    },
    {
      type: "qoshib-yuborgan",
      answer: String(c + a),
      title: "Ikkala son qo‘shilib ketibdi.",
      why: `Hammasi ${c} ta bo‘ladi. Javob ${c} dan katta bo‘lmaydi. ${a} dan ${c} gacha sanaymiz.`,
      where: shown(c + a, [hole]),
      visual: line(a, [1]),
      redo: last,
    },
    {
      type: "bir-kam",
      answer: String(x - 1),
      title: "Bitta sakrash yetmay qolibdi.",
      why: `Biz ${a} da turibmiz. ${c} ga yetguncha sakraymiz. Oxirgi sakrashni ham sanaymiz.`,
      where: shown(x - 1, [hole]),
      visual: line(a, [1]),
      redo: last,
    },
    {
      type: "bir-kop",
      answer: String(x + 1),
      title: "Bitta sakrash ortiqcha sanalibdi.",
      why: `Biz ${a} da turibmiz. ${a} ning o‘zini sanamaymiz. Birinchi sakrash — keyingi songa.`,
      where: shown(x + 1, [hole]),
      visual: line(a, [1]),
      redo: last,
    },
  ];
  return clean(list, x);
}

/** To‘g‘ri javobga yoki oldingi xatoga teng kelib qolganlari olib tashlanadi. */
function clean(list: Mistake[], right: number): Mistake[] {
  const used = new Set([String(right)]);
  return list.filter((m) => Number(m.answer) >= 0 && !used.has(m.answer) && used.add(m.answer));
}

/* ---------- Hayotiy masalalar ---------- */

const SUM_STORIES: [ItemKind, (a: number, b: number) => string][] = [
  ["olma", (a, b) => `Savatda ${a} ta olma bor. Yana ${b} ta olma soldik. Hammasi nechta bo‘ldi?`],
  ["shar", (a, b) => `Alida ${a} ta shar bor. Laylo unga ${b} ta shar berdi. Endi Alida nechta shar bor?`],
  ["konfet", (a, b) => `Stolda ${a} ta konfet turibdi. Buvi yana ${b} ta qo‘ydi. Endi nechta konfet bor?`],
  ["nok", (a, b) => `Daraxtdan ${a} ta nok tushdi. Keyin yana ${b} ta tushdi. Jami nechta nok tushdi?`],
  ["gilos", (a, b) => `Nodira ${a} ta gilos yedi. Temur ${b} ta gilos yedi. Ikkalasi jami nechta gilos yedi?`],
  ["olma", (a, b) => `Qizil savatda ${a} ta olma bor. Ko‘k savatda ${b} ta. Ikkala savatda jami nechta?`],
];
const BLANK_STORIES: [ItemKind, (a: number, c: number) => string][] = [
  ["olma", (a, c) => `Savatda ${a} ta olma bor edi. Yana olma soldik. Endi ${c} ta bo‘ldi. Nechta olma soldik?`],
  ["shar", (a, c) => `Alida ${a} ta shar bor edi. Laylo yana shar berdi. Endi ${c} ta bo‘ldi. Laylo nechta shar berdi?`],
  ["konfet", (a, c) => `Bizda ${a} ta konfet bor. Bizga ${c} ta konfet kerak. Yana nechta kerak?`],
  ["nok", (a, c) => `Savatda ${a} ta nok bor. Unga ${c} ta nok sig‘adi. Yana nechta nok sig‘adi?`],
];

/* ---------- Misol yasash ---------- */

type Form =
  | "buyum-yoz" | "buyum-tanla" | "buyum-sur"
  | "sakra" | "oq-yoz" | "oq-bosh"
  | "lenta-yoz" | "lenta-bosh" | "lenta-bosh2"
  | "son-yoz" | "son-tanla" | "son-bosh" | "son-bosh2" | "son-tanla-bosh"
  | "masala" | "masala-bosh";

const isBlank = (f: Form) => f === "buyum-sur" || f.includes("bosh");

function build(form: Form, a: number, b: number, level: number, rng: Rng): Problem {
  const c = a + b;
  const blank = isBlank(form);
  const flip = form === "son-bosh2" || form === "lenta-bosh2";
  const equation = !blank
    ? [String(a), "+", String(b), "=", "□"]
    : flip
      ? ["□", "+", String(a), "=", String(c)]
      : [String(a), "+", "□", "=", String(c)];
  const right = blank ? b : c;

  let item = pick(rng, ITEMS);
  let storyNo = -1;
  if (form === "masala") item = SUM_STORIES[(storyNo = int(rng, 0, SUM_STORIES.length - 1))][0];
  if (form === "masala-bosh") item = BLANK_STORIES[(storyNo = int(rng, 0, BLANK_STORIES.length - 1))][0];

  const mistakes = blank ? blankMistakes(a, c, item, equation) : sumMistakes(a, b, item);
  const p: Problem = {
    key: `${form}${storyNo >= 0 ? storyNo : ""}|${equation.join("")}`,
    topic: ID,
    level,
    form,
    shape: blank ? "bosh" : "yigindi",
    prompt: blank ? "Bo‘sh joyga qaysi son mos?" : "Qo‘shsak, nechta bo‘ladi?",
    expr: equation,
    equation,
    answer: String(right),
    steps: blank ? blankSteps(a, c, item, equation) : sumSteps(a, b, item),
    mistakes,
  };

  switch (form) {
    case "buyum-yoz":
    case "buyum-tanla":
      p.prompt = `Ikki savatda jami nechta ${item} bor?`;
      p.visual = baskets(item, a, b);
      break;
    case "buyum-sur":
      p.prompt = `Savatda ${a} ta ${item} bor. ${c} ta bo‘lishi uchun yana nechta kerak?`;
      p.visual = { t: "items", item, groups: [{ n: a }] };
      p.interact = { t: "basket", item, have: a, spare: 10 - a };
      p.action = "Keraklisini savatga sur.";
      break;
    case "sakra":
      p.prompt = `Qoplonvoy ${a} da turibdi. U oldinga ${b} marta sakraydi. Qaysi songa boradi?`;
      p.visual = line(a, [], true);
      p.interact = { t: "hop", from: 0, to: 10, start: a, steps: [-1, 1], labels: "all" };
      p.action = "Qoplonvoyni tugma bilan sakrat.";
      break;
    case "oq-yoz":
      p.prompt = `${a} dan oldinga ${b} marta sakradik. Qaysi songa keldik?`;
      p.visual = line(a, ones(b), true);
      break;
    case "oq-bosh":
      p.prompt = `${a} dan ${c} ga yetish uchun necha marta sakraymiz?`;
      p.visual = line(a, []);
      break;
    case "lenta-yoz":
      p.prompt = "Ikki bo‘lakni qo‘shsak, nechta bo‘ladi?";
      p.visual = { t: "bar", whole: "?", parts: [String(a), String(b)] };
      break;
    case "lenta-bosh":
    case "lenta-bosh2":
      p.prompt = `Butuni ${c}. Bir bo‘lagi ${a}. Ikkinchi bo‘lagi nechta?`;
      p.visual = { t: "bar", whole: String(c), parts: flip ? ["?", String(a)] : [String(a), "?"] };
      break;
    case "masala":
      p.prompt = SUM_STORIES[storyNo][1](a, b);
      p.expr = ["□"];
      break;
    case "masala-bosh":
      p.prompt = BLANK_STORIES[storyNo][1](a, c);
      p.expr = ["□"];
      break;
  }

  if (form.includes("tanla")) {
    const wrong = mistakes.map((m) => m.answer).filter((v) => Number(v) <= 20);
    for (let v = right + 2; wrong.length < 3; v++) if (!wrong.includes(String(v))) wrong.push(String(v));
    p.choices = shuffle(rng, [p.answer, ...shuffle(rng, wrong).slice(0, 3)]);
  }
  return p;
}

const LEVELS: { forms: Form[]; min: number; max: number }[] = [
  { forms: ["buyum-yoz", "buyum-tanla", "buyum-sur"], min: 2, max: 6 },
  { forms: ["buyum-tanla", "buyum-sur", "buyum-yoz"], min: 4, max: 8 },
  { forms: ["buyum-yoz", "buyum-sur", "buyum-tanla"], min: 6, max: 10 },
  { forms: ["sakra", "oq-yoz"], min: 4, max: 8 },
  { forms: ["oq-yoz", "sakra", "oq-bosh"], min: 6, max: 10 },
  { forms: ["lenta-yoz", "lenta-bosh", "lenta-bosh2"], min: 5, max: 10 },
  { forms: ["son-yoz", "son-tanla"], min: 5, max: 10 },
  { forms: ["son-bosh", "son-bosh2", "son-tanla-bosh"], min: 6, max: 10 },
  { forms: ["masala", "masala-bosh"], min: 5, max: 10 },
  {
    forms: ["son-bosh", "masala", "sakra", "son-yoz", "lenta-bosh", "masala-bosh", "son-tanla", "oq-bosh", "son-bosh2", "buyum-sur"],
    min: 7,
    max: 10,
  },
];

const seedless: Rng = () => 0;

const topic: Topic = {
  id: ID,
  grade: 1,
  order: 1,
  title: "10 ichida qo‘shish",
  uyda: "Dasturxonga 5 ta qoshiq qo‘ying, keyin yana 3 ta. Jami nechta bo‘lganini bolangiz sanab aytsin.",
  sign: "3 + 4",
  maslahat: "Shoshilma. Hammasini bittadan sana.",
  mistakeNames: {
    "bittasini-yozgan": "Qo‘shmasdan, misoldagi bitta sonni yozadi",
    "bir-kam": "Sanashda bittaga kam chiqadi",
    "bir-kop": "Sanashda bittaga ko‘p chiqadi",
    ayirgan: "Qo‘shish o‘rniga ayiradi",
    "yonma-yon": "Ikki sonni yonma-yon yozadi",
    "hammasini-yozgan": "Noma’lum bo‘lak o‘rniga hammasini yozadi",
    "qoshib-yuborgan": "Noma’lumni topishda ikkala sonni qo‘shib yuboradi",
  },
  lesson: [
    { title: "Savatda nechta olma bor?", text: "Bu savatda 2 ta olma bor.", visual: { t: "items", item: "olma", groups: [{ n: 2 }] } },
    { title: "Yana bir savat keldi", text: "Yonidagi savatda 3 ta olma bor.", visual: { t: "items", item: "olma", groups: [{ n: 2 }, { n: 3, glow: true }] } },
    { title: "Qo‘shish — birga solish", text: "Ikki savatni bittaga solamiz. Bu — qo‘shish.", visual: baskets("olma", 2, 3, { merge: true }) },
    { title: "Endi hammasini sanaymiz", text: "Har olmani bir marta sanaymiz. 5 ta bo‘ldi!", visual: baskets("olma", 2, 3, { merge: true, count: true }) },
    { title: "Buni shunday yozamiz", text: "+ belgisi qo‘shishni bildiradi.", visual: { t: "expr", parts: ["2", "+", "3", "=", "5"], glow: [1] }, label: "2 ta va yana 3 ta — 5 ta" },
    { title: "Sonlar yo‘lida ham bo‘ladi", text: "2 dan 3 marta sakradik. 5 ga keldik!", visual: line(2, ones(3)), label: "2 + 3 = 5" },
    {
      text: "Endi o‘zing sana. Hammasi nechta konfet?",
      visual: baskets("konfet", 3, 1, { tap: true }),
      ask: { answer: "4", hint: "Har bir konfetga bir marta teg va sana." },
    },
  ],
  guided: [
    build("buyum-yoz", 2, 2, 1, seedless),
    build("buyum-yoz", 4, 3, 1, seedless),
    build("son-bosh", 3, 2, 1, seedless),
  ],
  generate(level, slot, rng) {
    const { forms, min, max } = LEVELS[level - 1];
    const sum = int(rng, min, max);
    const a = int(rng, 1, sum - 1);
    return build(forms[slot % forms.length], a, sum - a, level, rng);
  },
  easier(problem, rng) {
    const sum = int(rng, 3, 5);
    const a = int(rng, 1, sum - 1);
    return build(problem.shape === "bosh" ? "buyum-sur" : "buyum-yoz", a, sum - a, 1, rng);
  },
};

/** Testlar uchun: aniq sonlar bilan misol yasash */
export const buildAdd = build;
export default topic;
