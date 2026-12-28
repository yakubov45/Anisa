import { ifoda, mavzu, misol, qadam, top, variantlar, xato, yoz } from "@/lib/mavzu";
import { int, pick } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** a ± b, bu yerda b ham manfiy bo‘lishi mumkin: 5 − (−2) */
interface Son {
  op: "+" | "−";
  a: number;
  b: number;
}
type Form = "termo-yoz" | "termo-tanla" | "sakra" | "oq-yoz" | "son-yoz" | "son-tanla" | "masala";

const natija = ({ op, a, b }: Son) => (op === "+" ? a + b : a - b);
/** Qayerga yuriladi: musbat — yuqoriga, manfiy — pastga */
const yurish = (s: Son) => natija(s) - s.a;
const tenglama = ({ op, a, b }: Son, x: string | number): (string | number)[] => [a, op, b < 0 ? `(${yoz(b)})` : b, "=", x];
/** 0 ni kesib o‘tadimi, unga yaqinlashadimi yoki uzoqlashadimi */
const yol = (s: Son): "kesib" | "yaqin" | "uzoq" => (Math.sign(s.a) !== Math.sign(natija(s)) ? "kesib" : Math.sign(yurish(s)) === Math.sign(s.a) ? "uzoq" : "yaqin");

/* ---------- Rasmlar ---------- */

const chegara = (s: Son) => {
  const eng = Math.max(Math.abs(s.a), Math.abs(natija(s)));
  return eng <= 9 ? 10 : eng <= 14 ? 15 : Math.ceil((eng + 1) / 10) * 10;
};
const oq = (R: number) => ({ from: -R, to: R, labels: "tens" as const, qadam: R <= 20 ? 1 : R <= 50 ? 5 : 10, belgi: R <= 15 ? 5 : R <= 40 ? 10 : R <= 50 ? 25 : 50 });
/** 0 ni kesib o‘tsa, ikki sakrash: avval 0 gacha, keyin qolgani */
const chiziq = (s: Son, ikkita = false): Visual => ({ t: "line", ...oq(chegara(s)), start: s.a, hops: ikkita && yol(s) === "kesib" ? [-s.a, natija(s)] : [yurish(s)] });
const termo = (s: Son): Visual => ({ t: "termo", from: -chegara(s), to: chegara(s), start: s.a, at: natija(s), savol: true });
const rasm = (s: Son) => (chegara(s) <= 15 ? termo(s) : chiziq(s, true));

/* ---------- Yechim va xatolar ---------- */

function qadamlar(s: Son): Step[] {
  const { op, a, b } = s;
  const v = rasm(s);
  const [n, r, A] = [Math.abs(b), natija(s), Math.abs(a)];
  const yuqori = yurish(s) > 0;
  const [tomon, yon] = [yuqori ? "yuqoriga" : "pastga", a < 0 ? "pastda" : "yuqorida"];
  const R = Math.abs(r);
  const oxiri = (ask: string) => qadam("sonni ishorasi bilan yozish", ask, r, r < 0 ? `0 dan pastda. Avval minus, keyin ${R}.` : `0 dan yuqorida. Minus kerak emas.`, v, tenglama(s, "□"));
  return [
    ...(b < 0
      ? [
          op === "−"
            ? qadam("ikki minus", `Ikki minus yonma-yon — bu plus. Nechta qo‘shamiz?`, n, `−(−${n}) o‘rniga + ${n} deb yozamiz.`, v, [a, "+", "□"])
            : qadam("manfiyni qo‘shish", `Manfiy sonni qo‘shish — ayirish. Nechta ayiramiz?`, n, `+(−${n}) o‘rniga − ${n} deb yozamiz.`, v, [a, "−", "□"]),
        ]
      : []),
    ...{
      kesib: () => [
        qadam("0 gacha yurish", `${yoz(a)} dan 0 gacha necha qadam?`, A, "0 ga yetguncha bittadan sana.", v),
        qadam("qolgan qadamlar", `Jami ${n} qadam. 0 gacha ${A} qadam ketdi. Yana nechta qoldi?`, R, `${n} dan ${A} ni ol.`, v, [n, "−", A, "=", "□"]),
        oxiri(`0 dan ${R} qadam ${tomon} yuramiz. Qaysi songa keldik?`),
      ],
      uzoq: () => [
        qadam("0 dan uzoqligi", `0 gacha ${A} qadam edi, ${n} qadam uzoqlashdik. Endi nechta?`, R, `${A} ga ${n} ni qo‘sh.`, v, [A, "+", n, "=", "□"]),
        oxiri(`0 dan ${R} qadam ${yon} qaysi son turadi?`),
      ],
      yaqin: () => [
        qadam("0 dan uzoqligi", `0 gacha ${A} qadam edi, ${n} qadam yaqinlashdik. Endi nechta?`, R, `${A} dan ${n} ni ol.`, v, [A, "−", n, "=", "□"]),
        oxiri(`0 dan ${R} qadam ${yon} qaysi son turadi?`),
      ],
    }[yol(s)](),
  ];
}

function xatolar(s: Son): Mistake[] {
  const { op, a, b } = s;
  const v = rasm(s);
  const q = qadamlar(s);
  const [n, r, A] = [Math.abs(b), natija(s), Math.abs(a)];
  const yuqori = yurish(s) > 0;
  const birinchi = q[b < 0 ? 1 : 0];
  const teng = tenglama(s, 0);
  const joy = (x: number, glow = [teng.length - 1]) => ifoda(tenglama(s, x), glow);
  const list: Mistake[] = [];
  if (b < 0)
    list.push(
      op === "−"
        ? xato("ikki-minus", a - n, "Ikki minus yonma-yon turibdi.", `Manfiy sonni ayirsak, natija ko‘payadi. −(−${n}) — bu + ${n}.`, joy(a - n, [1, 2]), v, q[0])
        : xato("ikki-minus", a + n, "Qo‘shilayotgan son manfiy.", `Manfiy sonni qo‘shsak, natija kamayadi. +(−${n}) — bu − ${n}.`, joy(a + n, [1, 2]), v, q[0]),
    );
  if (a < 0 && yuqori)
    list.push(xato("ishorasiz-qoshgan", -(A + n), "Sonlarni qo‘shib, minus qo‘yibsan.", `Termometr ${yoz(a)} ni ko‘rsatyapti. ${n} daraja isidi. Yuqoriga ${n} qadam sanaymiz.`, joy(-(A + n)), v, birinchi));
  list.push(
    xato("ishora-almashgan", -r, "Ishorasi teskari bo‘lib qolibdi.", `Qadamlar soni to‘g‘ri. Lekin biz 0 dan ${r < 0 ? "pastda turibmiz, son manfiy" : "yuqorida turibmiz, son musbat"}.`, joy(-r), v, q.at(-1)!),
  );
  if (a < 0) {
    const tashlagan = yuqori ? A + n : A - n;
    if (tashlagan) list.push(xato("ishora-tashlagan", tashlagan, "Birinchi sonning minusi qolib ketibdi.", `Biz ${A} dan emas, ${yoz(a)} dan boshlaymiz. U 0 dan pastda turadi.`, joy(tashlagan, [0]), v, birinchi));
  } else if (b > 0) {
    list.push(xato("teskari-yurgan", a + n, "Ayirish o‘rniga qo‘shibmiz.", `Misolda − belgisi turibdi. Pastga ${n} qadam tushamiz.`, joy(a + n, [1]), v, birinchi));
  }
  for (const x of [r + 1, r - 1]) if (x) list.push(xato("bir-farq", x, "Javobing juda yaqin!", `Bitta qadamga adashibsan. Turgan joyimiz ${yoz(a)} ni sanamaymiz.`, joy(x), v, birinchi));
  return list;
}

/* ---------- Mavzu ---------- */

const ISIDI = [
  (a: string, n: number) => `Tongda havo ${a} daraja edi. Kunduzi ${n} daraja isidi. Necha daraja bo‘ldi?`,
  (a: string, n: number) => `O‘yinda Nodirda ${a} ball bor edi. Yana ${n} ball oldi. Endi necha ball bo‘ldi?`,
];
const SOVIDI = [
  (a: string, n: number) => `Kunduzi havo ${a} daraja edi. Kechasi ${n} daraja sovidi. Necha daraja bo‘ldi?`,
  (a: string, n: number) => `O‘yinda Zumradda ${a} ball bor edi. Keyin ${n} ball yo‘qotdi. Endi necha ball bo‘ldi?`,
];

/** manfiyB: ikkinchi son ham manfiy */
const son = (r: Rng, eng: number, manfiyB = false, past = 1): Son =>
  top(
    () => ({ op: pick(r, ["+", "−"] as const), a: int(r, -eng, eng), b: (manfiyB ? -1 : 1) * int(r, past + 1, eng) }),
    (s) => {
      const n = natija(s);
      // Oddiy qo‘shish va ayirish (hammasi musbat) bu mavzuga kirmaydi
      return s.a !== 0 && n !== 0 && Math.abs(n) <= eng && (s.a < 0 || n < 0 || manfiyB) && Math.abs(s.a) > past;
    },
  );

export default mavzu<Form, Son>({
  id: "negadd",
  grade: 5,
  order: 8,
  title: "Manfiy sonlarni qo‘shish va ayirish",
  uyda: "Zinapoyada o‘ynang: turgan joyingiz 0. 3 pog‘ona tushsangiz −3, keyin 5 pog‘ona chiqing.",
  sign: "−3 + 5",
  keys: ["minus"],
  maslahat: "Qo‘shsak — yuqoriga, ayirsak — pastga yuramiz.",
  mistakeNames: {
    "ishorasiz-qoshgan": "Ishoraga qaramay qo‘shib, oldiga minus qo‘yadi",
    "ishora-almashgan": "Sonni to‘g‘ri topadi, ishorasini adashtiradi",
    "ishora-tashlagan": "Birinchi sonning minusini hisobga olmaydi",
    "teskari-yurgan": "Ayirish o‘rniga qo‘shadi",
    "bir-farq": "Sanashda bitta qadamga adashadi",
    "ikki-minus": "Manfiy sonni qo‘shish va ayirishda adashadi",
  },
  lesson: [
    { title: "Havo isidi", text: "Harorat −3 daraja edi. 5 daraja isidi. Yuqoriga 5 qadam yuramiz.", visual: { t: "termo", from: -10, to: 10, start: -3, at: 2 }, label: "−3 + 5 = 2" },
    { title: "Havo sovidi", text: "Harorat 2 daraja edi. 6 daraja sovidi. Pastga 6 qadam tushamiz.", visual: { t: "termo", from: -10, to: 10, start: 2, at: -4 }, label: "2 − 6 = −4" },
    { title: "0 dan o‘tish", text: "Avval 0 gacha 3 qadam. Jami 5 qadam edi, yana 2 qadam qoldi.", visual: chiziq({ op: "+", a: -3, b: 5 }, true), label: "−3 + 3 + 2 = 2" },
    { title: "Ikki minus", text: "Ikki minus yonma-yon kelsa, plus bo‘ladi.", visual: ifoda([5, "−", "(−2)", "=", 5, "+", 2], [1, 2]), label: "5 − (−2) = 7" },
    { text: "Endi o‘zing! −4 edi, 6 daraja isidi. Necha daraja bo‘ldi?", visual: termo({ op: "+", a: -4, b: 6 }), ask: { answer: "2", expr: ["−4", "+", "6", "=", "□"], hint: "0 gacha 4 qadam. Yana 2 qadam qoladi." } },
    { text: "−2 daraja edi. Yana 5 daraja sovidi. Necha daraja bo‘ldi?", visual: termo({ op: "−", a: -2, b: 5 }), ask: { answer: "−7", expr: ["−2", "−", "5", "=", "□"], hint: "0 dan 2 qadam pastda edik. Yana 5 qadam pastga." } },
  ],
  yasa(form, s, level, rng) {
    const { op, a, b } = s;
    const r = natija(s);
    const n = Math.abs(b);
    const yuqori = yurish(s) > 0;
    const royxat = yuqori ? ISIDI : SOVIDI;
    const no = form === "masala" ? int(rng, 0, 1) : undefined;
    const havo = `Harorat ${yoz(a)} daraja edi. ${n} daraja ${yuqori ? "isidi" : "sovidi"}. Necha daraja bo‘ldi?`;
    const p = misol("negadd", level, {
      form,
      no,
      shape: `${op}${b < 0 ? "manfiy" : ""}${a < 0 ? "a" : ""}${yol(s)}`,
      prompt: {
        "termo-yoz": havo,
        "termo-tanla": havo,
        sakra: `Qoplonvoy ${yoz(a)} da turibdi. ${yuqori ? "O‘ngga" : "Chapga"} ${n} qadam sakrasin. Qayerga boradi?`,
        "oq-yoz": `${yoz(a)} dan ${yuqori ? "o‘ngga" : "chapga"} ${n} qadam sakradik. Qayerga keldik?`,
        "son-yoz": "Javob nechta? Ishorasini unutma.",
        "son-tanla": "To‘g‘ri javob qaysi?",
        masala: no === undefined ? "" : royxat[no](yoz(a) as string, n),
      }[form],
      equation: tenglama(s, "□"),
      ...(form === "masala" && { expr: ["□"] }),
      answer: yoz(r) as string,
      steps: qadamlar(s),
      mistakes: xatolar(s),
    });
    if (form.startsWith("termo")) p.visual = termo(s);
    if (form === "oq-yoz") p.visual = chiziq(s);
    if (form === "sakra") {
      const R = chegara(s);
      p.visual = { t: "line", ...oq(R), start: a, hops: [] };
      p.interact = { t: "hop", from: -R, to: R, start: a, labels: "tens", belgi: 5, steps: [-1, 1] };
      p.action = "O‘ngga — qo‘shish, chapga — ayirish.";
    }
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [r + 2, r - 2]);
    return p;
  },
  darajalar: [
    { turlar: ["termo-yoz", "sakra"], son: (r) => son(r, 9) },
    { turlar: ["termo-yoz", "termo-tanla", "sakra"], son: (r) => son(r, 9) },
    { turlar: ["termo-tanla", "sakra", "termo-yoz"], son: (r) => son(r, 14, false, 2) },
    { turlar: ["oq-yoz", "sakra"], son: (r) => son(r, 14, false, 2) },
    { turlar: ["oq-yoz", "sakra"], son: (r) => son(r, 19, false, 3) },
    { turlar: ["oq-yoz", "termo-yoz"], son: (r, f) => son(r, f === "oq-yoz" ? 45 : 14, false, 4) },
    { turlar: ["son-yoz", "son-tanla"], son: (r) => son(r, 20, false, 2) },
    { turlar: ["son-yoz", "son-tanla", "son-yoz"], son: (r) => son(r, 20, r() < 0.6, 2) },
    { turlar: ["masala", "son-yoz"], son: (r, f) => son(r, f === "masala" ? 25 : 40, f !== "masala" && r() < 0.4, 3) },
    { turlar: ["masala", "son-yoz", "son-tanla", "son-yoz"], son: (r, f) => son(r, f === "masala" ? 40 : 90, f !== "masala" && r() < 0.6, 5) },
  ],
  birga: [["termo-yoz", { op: "+", a: -3, b: 5 }], ["termo-yoz", { op: "−", a: 4, b: 7 }], ["oq-yoz", { op: "+", a: -8, b: 3 }]],
  oson(p, r) {
    const s = top(() => son(r, 9, p.shape.includes("manfiy")), (x) => `${x.op}${x.b < 0 ? "manfiy" : ""}${x.a < 0 ? "a" : ""}${yol(x)}` === p.shape);
    return [s.b < 0 ? "son-yoz" : "termo-yoz", s];
  },
});
