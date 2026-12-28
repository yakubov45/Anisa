import { int, pick, shuffle } from "@/lib/rng";
import type { Mistake, Problem, Rng, Step, Topic, Visual } from "@/lib/types";

const ID = "sub100";

const split = (n: number) => ({ tens: Math.floor(n / 10), ones: n % 10 });
const column = (a: number, b: number, result?: number, glow?: number, borrow?: boolean): Visual => ({
  t: "column",
  a,
  b,
  op: "−",
  result: result === undefined ? undefined : String(result),
  glow,
  borrow,
});

/** Ayirishning hamma bo‘lagi bitta joyda hisoblanadi. */
function parts(a: number, b: number) {
  const A = split(a);
  const B = split(b);
  const borrow = B.ones > A.ones;
  const ones = borrow ? A.ones + 10 : A.ones;
  const tens = borrow ? A.tens - 1 : A.tens;
  return { A, B, borrow, ones, tens, restOnes: ones - B.ones, restTens: tens - B.tens };
}

/* ---------- Yechim qadamlari ---------- */

function subSteps(a: number, b: number) {
  const whole = String(a - b);
  const small = (x: number, op: string, y: number) => ({ expr: [String(x), op, String(y), "=", "□"], whole });
  const { A, B, borrow, ones, tens, restOnes, restTens } = parts(a, b);
  const open: Step = {
    tag: "o‘nlikni ochish",
    ask: "1 ta o‘nlikni ochdik. Endi nechta birlik bor?",
    answer: String(ones),
    hint: `${A.ones} ta birlik bor edi. Yana 10 ta qo‘shildi.`,
    ...small(A.ones, "+", 10),
    visual: { t: "blocks", tens: A.tens, ones: A.ones, split: true, glow: "ones" },
  };
  const takeOnes: Step = {
    tag: "birliklarni ayirish",
    ask: `${ones} ta birlikdan ${B.ones} tasini olamiz. Nechta qoladi?`,
    answer: String(restOnes),
    hint: "Xira olmalar olib qo‘yildi. Qolganini sana.",
    ...small(ones, "−", B.ones),
    visual: { t: "blocks", tens, ones, outOnes: B.ones, glow: "ones" },
  };
  const lessTens: Step = {
    tag: "o‘nlik bittaga kamayishi",
    ask: `${A.tens} ta o‘nlik bor edi. 1 tasini ochdik. Nechta o‘nlik qoldi?`,
    answer: String(A.tens - 1),
    hint: "Xira quti ochilgan. Qolgan qutilarni sana.",
    ...small(A.tens, "−", 1),
    visual: { t: "blocks", tens: A.tens, ones: restOnes, outTens: 1, glow: "tens" },
  };
  const takeTens: Step = {
    tag: "o‘nliklarni ayirish",
    ask: `${tens} ta o‘nlikdan ${B.tens} tasini olamiz. Nechta o‘nlik qoladi?`,
    answer: String(restTens),
    hint: "Xira qutilar olib qo‘yildi. Qolganini sana.",
    ...small(tens, "−", B.tens),
    visual: { t: "blocks", tens, ones: restOnes, outTens: B.tens, glow: "tens" },
  };
  const join: Step = {
    tag: "sonni yig‘ish",
    ask: `${restTens} ta o‘nlik va ${restOnes} ta birlik qoldi. Bu qaysi son?`,
    answer: String(a - b),
    hint: "Avval o‘nliklar sonini yoz. Yoniga birliklar sonini yoz.",
    ...small(restTens * 10, "+", restOnes),
    visual: { t: "blocks", tens: restTens, ones: restOnes },
  };
  const all = [
    ...(borrow ? [open] : []),
    ...(B.ones > 0 ? [takeOnes] : []),
    ...(borrow ? [lessTens] : []),
    ...(B.tens > 0 ? [takeTens] : []),
    join,
  ];
  return { all, open, takeOnes, lessTens, takeTens, join };
}

/* ---------- Tipik xatolar ---------- */

function subMistakes(a: number, b: number): Mistake[] {
  const { A, B, borrow, restOnes, restTens } = parts(a, b);
  const s = subSteps(a, b);
  const right = a - b;
  const list: Mistake[] = [];
  const whole: Visual = { t: "blocks", tens: A.tens, ones: A.ones };
  const opening: Visual = { t: "blocks", tens: A.tens, ones: A.ones, split: true, glow: "ones" };

  if (borrow) {
    const swapped = (A.tens - B.tens) * 10 + (B.ones - A.ones);
    list.push({
      type: "kattadan-kichikni",
      answer: String(swapped),
      title: "Birliklar uyiga qaraymiz.",
      why:
        (A.ones === 0 ? "Birliklar uyi bo‘m-bo‘sh. " : `Birliklar uyida ${A.ones} ta olma bor. `) +
        `${B.ones} ta olishga yetmaydi. O‘nliklar uyidan 1 ta o‘nlik so‘raymiz.`,
      where: column(a, b, swapped, 0),
      visual: opening,
      redo: s.takeOnes,
    });
    list.push({
      type: "qarz-unutilgan",
      answer: String(right + 10),
      title: "O‘nliklar uyiga qaraymiz.",
      why: "Birliklarni to‘g‘ri topding! Birliklar uyiga 1 ta o‘nlik bergan edik. Demak, o‘nliklar bittaga kamaydi.",
      where: column(a, b, right + 10, 1),
      visual: { t: "blocks", tens: A.tens, ones: A.ones, split: true, glow: "tens" },
      redo: s.lessTens,
    });
  }
  list.push({
    type: "qoshib-yuborgan",
    answer: String(a + b),
    title: "Belgiga qaraymiz.",
    why: "Bu yerda − belgisi turibdi. Ayirish — olib qo‘yish. Shunda olma kamayadi, ko‘paymaydi.",
    where: { t: "expr", parts: [String(a), "−", String(b), "=", String(a + b)], glow: [1] },
    visual: { t: "blocks", tens: A.tens, ones: A.ones, outOnes: Math.min(A.ones, B.ones), outTens: Math.min(A.tens, B.tens) },
    redo: s.all[0],
  });
  if (B.tens > 0) {
    list.push({
      type: "onlik-qolgan",
      answer: String(right + B.tens * 10),
      title: "O‘nliklar uyiga qaraymiz.",
      why: (B.ones > 0 ? "Birliklarni to‘g‘ri ayirding! " : "") + `${b} da ${B.tens} ta o‘nlik bor. Ularni ham olib qo‘yamiz.`,
      where: column(a, b, right + B.tens * 10, 1),
      visual: s.takeTens.visual,
      redo: s.takeTens,
    });
  }
  if (B.tens > 0 && B.ones > 0) {
    list.push({
      type: "birlik-qolgan",
      answer: String(a - B.tens * 10),
      title: "Birliklar uyiga qaraymiz.",
      why:
        (borrow ? "" : "O‘nliklarni to‘g‘ri ayirding! ") +
        `${b} da yana ${B.ones} ta birlik bor. Ularni ham olib qo‘yamiz.` +
        (borrow ? " Buning uchun 1 ta o‘nlikni ochamiz." : ""),
      where: column(a, b, a - B.tens * 10, 0),
      visual: borrow ? opening : s.takeOnes.visual,
      redo: s.takeOnes,
    });
  }
  if (!borrow && B.ones > 0 && right >= 10) {
    list.push({
      type: "ortiqcha-qarz",
      answer: String(right - 10),
      title: "1 ta o‘nlik ortiqcha olinibdi.",
      why: `Birliklar uyida ${A.ones} ta olma bor. ${B.ones} ta olishga yetadi. O‘nlikni ochmaymiz.`,
      where: column(a, b, right - 10, 1),
      visual: { ...whole, glow: "ones" } as Visual,
      redo:
        B.tens > 0
          ? s.takeTens
          : {
              tag: "o‘nliklarni ayirish",
              ask: "O‘nliklarga tegmaymiz. Nechta o‘nlik turibdi?",
              answer: String(A.tens),
              hint: "Qutilarni bittadan sana.",
              visual: { ...whole, glow: "tens" } as Visual,
            },
    });
  }
  if (B.tens === 0 && a - b * 10 >= 0) {
    list.push({
      type: "xona-adashgan",
      answer: String(a - b * 10),
      title: `${b} — bu birlik, o‘nlik emas.`,
      why: `${b} ta olma olamiz, ${b} ta quti emas. Birliklar uyidan boshlaymiz.`,
      where: column(a, b, a - b * 10, 1),
      visual: borrow ? opening : s.takeOnes.visual,
      redo: s.takeOnes,
    });
  }
  if (restOnes > 0 && restTens > 0) {
    // 41 − 3: bola 11 − 3 = 8 ni topib, shu yerda to‘xtagan
    list.push({
      type: "faqat-birlik",
      answer: String(restOnes),
      title: "Birliklarni to‘g‘ri topding!",
      why: `${restOnes} — bu faqat birliklar. Yana ${restTens} ta o‘nlik qoldi. Ularni ham yozamiz.`,
      where: column(a, b, restOnes, 1),
      visual: { t: "blocks", tens: restTens, ones: restOnes, glow: "tens" },
      redo: s.join,
    });
  }
  if (B.ones > 0) {
    for (const wrong of [right + 1, right - 1]) {
      list.push({
        type: "bir-farq",
        answer: String(wrong),
        title: "Birliklarni sanashda bittaga adashibsan.",
        why: "Javobing juda yaqin! Olmalarni bittadan qayta sanaymiz.",
        where: column(a, b, wrong, 0),
        visual: s.takeOnes.visual,
        redo: s.takeOnes,
      });
    }
  }
  const used = new Set([String(right)]);
  return list.filter((m) => Number(m.answer) >= 0 && !used.has(m.answer) && used.add(m.answer));
}

/* ---------- Hayotiy masalalar ---------- */

const STORIES: ((a: number, b: number) => string)[] = [
  (a, b) => `Bozorda ${a} ta qovun bor edi. ${b} tasi sotildi. Nechta qovun qoldi?`,
  (a, b) => `Laylo ${a} betli kitob o‘qiyapti. U ${b} betini o‘qidi. Necha bet qoldi?`,
  (a, b) => `Avtobusda ${a} kishi bor edi. Bekatda ${b} kishi tushdi. Necha kishi qoldi?`,
  (a, b) => `Alida ${a} ta yong‘oq bor. Nodirada ${b} ta yong‘oq bor. Alida nechta ko‘p?`,
  (a, b) => `Savatda ${a} ta nok bor edi. Bolalarga ${b} tasini berdik. Savatda nechta nok qoldi?`,
  (a, b) => `Temurda ${a} ta tanga bor edi. U ${b} tanga sarfladi. Nechta tanga qoldi?`,
  (a, b) => `Novvoy ${a} ta non yopdi. Tushgacha ${b} tasi sotildi. Nechta non qoldi?`,
];

/* ---------- Misol yasash ---------- */

type Form =
  | "blok-yoz" | "blok-tanla" | "blok-sur"
  | "sakra" | "oq-yoz"
  | "lenta-yoz" | "lenta-bosh"
  | "son-yoz" | "son-tanla" | "son-bosh" | "ustun-yoz"
  | "masala";

/** 63 − 18 uchun: bitta 10 lik va sakkizta 1 lik sakrash */
const hopsFor = (b: number) => [
  ...Array.from({ length: Math.floor(b / 10) }, () => -10),
  ...Array.from({ length: b % 10 }, () => -1),
];
const windowFor = (a: number) => ({
  from: Math.max(0, Math.floor(a / 10) * 10 - 30),
  to: Math.min(100, Math.ceil((a + 1) / 10) * 10),
});

function build(form: Form, a: number, b: number, level: number, rng: Rng): Problem {
  const blank = form.includes("bosh");
  // a − □ = qoldiq: javobni topish uchun ham a dan qoldiqni ayiramiz.
  const equation = blank ? [String(a), "−", "□", "=", String(b)] : [String(a), "−", String(b), "=", "□"];
  const right = a - b;
  const mistakes = subMistakes(a, b);
  const storyNo = form === "masala" ? int(rng, 0, STORIES.length - 1) : -1;
  const { A, B, borrow } = { ...parts(a, b) };

  const p: Problem = {
    key: `${form}${storyNo >= 0 ? storyNo : ""}|${equation.join("")}`,
    topic: ID,
    level,
    form,
    shape: `${blank ? "bosh" : "ayirma"}-${borrow ? "qarz" : "oddiy"}${B.tens === 0 ? "-bir" : ""}`,
    prompt: blank ? `${a} edi, ${b} qoldi. Nechtasi olindi?` : "Ayirsak, nechta qoladi?",
    expr: equation,
    equation,
    answer: String(right),
    steps: subSteps(a, b).all,
    mistakes,
  };

  switch (form) {
    case "blok-yoz":
    case "blok-tanla":
      p.prompt = `${a} ta olmadan ${b} tasini olamiz. Nechta qoladi?`;
      p.visual = { t: "blocks", tens: A.tens, ones: A.ones };
      break;
    case "blok-sur":
      p.prompt = `${a} ta olmadan ${b} tasini olib qo‘y. Nechta qoladi?`;
      p.visual = { t: "blocks", tens: A.tens, ones: A.ones };
      p.interact = { t: "take", tens: A.tens, ones: A.ones };
      p.action = borrow ? "Birlik yetmasa, qutini och." : "Kerakli olma va qutiga teg.";
      break;
    case "sakra":
      p.prompt = `Qoplonvoy ${a} da turibdi. U orqaga ${b} qadam yuradi. Qaysi songa boradi?`;
      p.visual = { t: "line", ...windowFor(a), start: a, hops: [], labels: "tens" };
      p.interact = { t: "hop", ...windowFor(a), start: a, steps: [-10, -1, 1, 10], labels: "tens" };
      p.action = "10 talab va 1 talab sakrash mumkin.";
      break;
    case "oq-yoz":
      p.prompt = `${a} dan orqaga ${b} qadam yurdik. Qaysi songa keldik?`;
      p.visual = { t: "line", ...windowFor(a), start: a, hops: hopsFor(b), labels: "tens" };
      break;
    case "lenta-yoz":
      p.prompt = `Butuni ${a}. Bir bo‘lagi ${b}. Ikkinchi bo‘lagi nechta?`;
      p.visual = { t: "bar", whole: String(a), parts: [String(b), "?"] };
      break;
    case "lenta-bosh":
      p.visual = { t: "bar", whole: String(a), parts: ["?", String(b)] };
      break;
    case "ustun-yoz":
      p.prompt = "Ustun usulida ayir. Birliklardan boshla.";
      p.column = true;
      break;
    case "masala":
      p.prompt = STORIES[storyNo](a, b);
      p.expr = ["□"];
      break;
  }

  if (form.includes("tanla")) {
    const wrong = mistakes.map((m) => m.answer).filter((v) => Number(v) <= 100);
    for (let v = right + 2; wrong.length < 3; v++) if (!wrong.includes(String(v))) wrong.push(String(v));
    p.choices = shuffle(rng, [p.answer, ...wrong.slice(0, 3)]);
  }
  return p;
}

/* ---------- Sonlarni tanlash ---------- */

type Pair = [number, number];

/** Shart bajarilguncha tasodifiy juftlik olinadi; shartlar keng, tez topiladi. */
function pairs(rng: Rng, range: { a: Pair; b: Pair }, ok: (p: ReturnType<typeof parts>, a: number, b: number) => boolean): Pair {
  for (;;) {
    const a = int(rng, ...range.a);
    const b = int(rng, ...range.b);
    if (a - b < 1) continue;
    const p = parts(a, b);
    // Farq 5 bo‘lsa (52 − 27), ikki xil xato bir xil javob beradi va xatoni aniq topib bo‘lmaydi.
    if (p.B.ones - p.A.ones === 5) continue;
    if (ok(p, a, b)) return [a, b];
  }
}

const easyRound = (rng: Rng): Pair => {
  const a = int(rng, 2, 9);
  return [a * 10, int(rng, 1, a - 1) * 10];
};
const oneDigit = (rng: Rng) => pairs(rng, { a: [21, 99], b: [1, 9] }, (p) => !p.borrow);
const plain = (rng: Rng, maxB = 88) => pairs(rng, { a: [23, 99], b: [11, maxB] }, (p) => !p.borrow && p.B.ones > 0);
const carry = (rng: Rng, maxA: number, minB: number, maxB: number) =>
  pairs(rng, { a: [21, maxA], b: [minB, maxB] }, (p) => p.borrow);

const LEVELS: { forms: Form[]; pair: (rng: Rng) => Pair }[] = [
  { forms: ["blok-yoz", "blok-sur", "blok-tanla"], pair: (r) => (r() < 0.4 ? easyRound(r) : oneDigit(r)) },
  { forms: ["blok-sur", "blok-yoz", "blok-tanla"], pair: (r) => plain(r) },
  { forms: ["blok-yoz", "blok-sur"], pair: (r) => carry(r, 60, 3, 29) },
  { forms: ["sakra", "oq-yoz"], pair: (r) => (r() < 0.3 ? oneDigit(r) : plain(r, 28)) },
  { forms: ["oq-yoz", "sakra"], pair: (r) => carry(r, 95, 3, 29) },
  { forms: ["lenta-yoz", "lenta-bosh"], pair: (r) => (r() < 0.5 ? plain(r) : carry(r, 99, 12, 79)) },
  { forms: ["ustun-yoz", "son-yoz", "son-tanla"], pair: (r) => (r() < 0.5 ? plain(r) : carry(r, 99, 4, 69)) },
  {
    forms: ["ustun-yoz", "son-bosh", "son-yoz"],
    pair: (r) => {
      const kind = r();
      if (kind < 0.2) return pairs(r, { a: [100, 100], b: [11, 89] }, (p) => p.borrow);
      if (kind < 0.45) return pairs(r, { a: [30, 90], b: [11, 79] }, (p) => p.A.ones === 0 && p.borrow);
      return carry(r, 99, 12, 89);
    },
  },
  { forms: ["masala"], pair: (r) => (r() < 0.35 ? plain(r) : carry(r, 99, 11, 79)) },
  {
    forms: ["ustun-yoz", "masala", "son-bosh", "sakra", "son-tanla", "lenta-bosh", "masala", "son-yoz", "blok-sur", "lenta-yoz"],
    pair: (r) => (r() < 0.2 ? plain(r, 29) : carry(r, 99, 11, 29)),
  },
];

const seedless: Rng = () => 0;

const topic: Topic = {
  id: ID,
  grade: 2,
  order: 2,
  title: "100 ichida ayirish",
  uyda: "Yong‘oq sanang. Har 10 tasini bitta kosaga soling: 1 ta kosa = 1 ta o‘nlik. Yetmasa, bitta kosani to‘kib ochasiz.",
  sign: "52 − 27",
  maslahat: "Birliklardan boshlaymiz. Yetmasa, 1 ta qutini ochamiz.",
  mistakeNames: {
    "kattadan-kichikni": "O‘nlik so‘ramay, katta raqamdan kichigini ayiradi",
    "qarz-unutilgan": "Berilgan o‘nlikni kamaytirishni unutadi",
    "qoshib-yuborgan": "Ayirish o‘rniga qo‘shadi",
    "onlik-qolgan": "O‘nliklarni ayirmay qoldiradi",
    "birlik-qolgan": "Birliklarni ayirmay qoldiradi",
    "ortiqcha-qarz": "Kerak bo‘lmaganda ham o‘nlik oladi",
    "xona-adashgan": "Birlikni o‘nlikdan ayiradi",
    "faqat-birlik": "Faqat birliklarni yozib, o‘nliklarni unutadi",
    "bir-farq": "Birliklarni sanashda bittaga adashadi",
  },
  lesson: [
    {
      title: "10 ta olma bitta qutiga sig‘adi",
      text: "O‘nta bo‘ldimi? Darrov qutiga solamiz!",
      visual: { t: "otish", dan: { t: "toplam", narsa: { item: "olma", n: 10 } }, ga: { t: "toplam", narsa: { item: "onlik", n: 1 } } },
      label: "1 ta quti = 1 ta o‘nlik",
    },
    { title: "Ayirish — olib qo‘yish", text: "46 dan 23 ni olamiz. Avval birliklardan 3 ta olamiz.", visual: { t: "blocks", tens: 4, ones: 6, outOnes: 3, glow: "ones" }, label: "6 − 3 = 3" },
    { title: "Endi 2 ta o‘nlikni olamiz", text: "2 ta o‘nlik va 3 ta birlik qoldi.", visual: { t: "blocks", tens: 4, ones: 3, outTens: 2, glow: "tens" }, label: "46 − 23 = 23" },
    { title: "Birlik yetmasa-chi?", text: "Endi 52 dan 7 ni olamiz. Birlik atigi 2 ta. Yetmaydi!", visual: { t: "blocks", tens: 5, ones: 2, glow: "ones" }, label: "2 tadan 7 ta olib bo‘lmaydi" },
    { title: "1 ta o‘nlikni ochamiz", text: "Qutidan 10 ta olma chiqdi. Endi 12 ta birlik bor.", visual: { t: "blocks", tens: 5, ones: 2, split: true, glow: "ones" }, label: "10 + 2 = 12" },
    { title: "12 tadan 7 tasini olamiz", text: "5 ta birlik qoldi. O‘nlik 4 ta qoldi. Javob: 45.", visual: column(52, 7, 45, undefined, true), label: "52 − 7 = 45" },
    {
      text: "Endi o‘zing! 41 dan 3 ni ayiramiz. Qutini ochdik. Avval 11 dan 3 ni ayir.",
      visual: { t: "blocks", tens: 4, ones: 1, split: true, glow: "ones" },
      ask: {
        answer: "8",
        hint: "3 ta olma xira bo‘ldi: ularni oldik. Qolganini sana.",
        expr: ["11", "−", "3", "=", "□"],
        whole: "38",
        visual: { t: "blocks", tens: 3, ones: 11, outOnes: 3, glow: "ones" },
      },
    },
    {
      text: "3 ta o‘nlik va 8 ta birlik qoldi. Hammasi nechta?",
      visual: { t: "blocks", tens: 3, ones: 8 },
      ask: { answer: "38", hint: "3 ta o‘nlik — bu 30. Yana 8 ta birlik bor.", expr: ["41", "−", "3", "=", "□"] },
    },
  ],
  guided: [
    build("blok-yoz", 58, 23, 1, seedless),
    build("blok-yoz", 43, 6, 1, seedless),
    build("ustun-yoz", 61, 24, 1, seedless),
  ],
  generate(level, slot, rng) {
    const { forms, pair } = LEVELS[level - 1];
    return build(forms[slot % forms.length], ...pair(rng), level, rng);
  },
  easier(problem, rng) {
    const pair = problem.shape.includes("qarz") ? carry(rng, 32, 2, 9) : pairs(rng, { a: [21, 49], b: [1, 9] }, (p) => !p.borrow);
    const blank = problem.shape.startsWith("bosh");
    return build(blank ? "lenta-bosh" : pick(rng, ["blok-yoz"] as const), ...pair, 1, rng);
  },
};

/** Testlar uchun: aniq sonlar bilan misol yasash */
export const buildSub = build;
export default topic;
