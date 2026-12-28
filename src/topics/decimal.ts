import { ifoda, kasr, mavzu, misol, onli, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int, pick } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** oqi: rasmdan yoki kasrdan o‘nli kasr yozish. taqqos: ikkitasini solishtirish. Qolgani: amal */
type Tur = "oqi" | "taqqos" | "+" | "−";
/** a / 10^x va b / 10^y: hammasi butun sonlarda hisoblanadi */
interface Son {
  t: Tur;
  a: number;
  x: number;
  b: number;
  y: number;
}
type Form = "katak-yoz" | "katak-tanla" | "kasr-katak" | "lenta-yoz" | "boya" | "oq-yoz" | "kasr-yoz" | "taqqos-lenta" | "taqqos-jadval" | "taqqos-son" | "sakra" | "ustun-yoz" | "son-yoz" | "son-tanla" | "masala";

const ULUSH = ["", "o‘ndan bir", "yuzdan bir", "mingdan bir"];
/** Ikkalasini eng mayda xonaga keltiramiz: 0,3 va 0,45 -> 30 va 45 ta yuzdan bir */
function mayda({ t, a, x, b, y }: Son) {
  const X = Math.max(x, y);
  const [A, B] = [a * 10 ** (X - x), b * 10 ** (X - y)];
  return { X, A, B, N: t === "−" ? A - B : A + B };
}
const juft = ({ a, x, b, y }: Son): [string, string] => [onli(a, x), onli(b, y)];
const belgi = (s: Son) => (mayda(s).A < mayda(s).B ? "<" : ">");

/* ---------- Rasmlar ---------- */

const yuzlik = (a: number): Visual => ({ t: "katak", eni: 10, boyi: 10, boya: a, bolik: true });
const onlik = (a: number): Visual => ({ t: "kasr", shakl: "lenta", bor: [{ d: 10, n: a }] });
const oq = (a: number) => ({ from: 0, to: Math.max(10, Math.ceil((a + 1) / 10) * 10), start: 0, bol: 10, belgi: 10, onli: true, labels: "tens" as const });
/** Xonalar jadvali: raqamlar o‘z xonasida turadi */
function jadval(s: Son, ochiq = true): Visual {
  const { X, A, B } = mayda(s);
  const qator = (n: number, xona: number) => {
    const m = String(n).padStart(X + 1, "0");
    return [m.slice(0, m.length - X), ...m.slice(m.length - X)].map((c, i) => (!ochiq && i > xona ? "" : c));
  };
  return { t: "jadval", bosh: ["butun", "o‘ndan bir", "yuzdan bir", "mingdan bir"].slice(0, X + 1), qator: [qator(A, s.x), qator(B, s.y)] };
}
const ustun = (s: Son, result?: string): Visual => ({ t: "column", a: mayda(s).A, b: mayda(s).B, op: s.t as "+", onli: mayda(s).X, ...(result && { result }) });

/* ---------- Yechim ---------- */

const VERGUL = (x: number) => (x === 1 ? "Oxirgi raqam verguldan keyin turadi." : `Oxirgi ${x} ta raqam verguldan keyin turadi. Yetmasa, nol qo‘yamiz.`);

function oqishQadamlari({ a, x }: Son, form: Form, v: Visual): Step[] {
  if (form === "kasr-yoz")
    return [
      qadam("nollarni sanash", `Maxraj ${10 ** x}. Unda nechta nol bor?`, x, "Nollar soni — verguldan keyingi raqamlar soni.", v),
      qadam("vergul qo‘yish", `Verguldan keyin ${x} ta raqam bo‘ladi. Vergul bilan yoz.`, onli(a, x), VERGUL(x), v, [kasr(a, 10 ** x), "=", "□"]),
    ];
  if (x === 1)
    return [
      qadam("bo‘laklarni sanash", form === "oq-yoz" ? "0 dan strelkagacha nechta bo‘lak? Har biri o‘ndan bir." : "10 ta teng bo‘lakdan nechtasi bo‘yalgan?", a, form === "oq-yoz" ? "Bittadan sana. 1 gacha 10 ta bo‘lak bor." : "Faqat bo‘yalganlarini sana.", v),
      qadam("vergul qo‘yish", `${a} ta o‘ndan bir. Vergul bilan yoz.`, onli(a, 1), a > 10 ? "10 ta o‘ndan bir — bitta butun. Oxirgi raqam verguldan keyin." : "Butuni yo‘q: 0 yozamiz. Keyin vergul va bo‘laklar soni.", v),
    ];
  return [
    qadam("to‘la ustunlar", "Bitta ustun — o‘ndan bir. Nechta to‘la ustun bo‘yalgan?", Math.floor(a / 10), "To‘la ustun yo‘q bo‘lsa, 0 yoz.", v),
    qadam("qolgan kataklar", "Bitta katak — yuzdan bir. Yana nechta katak bo‘yalgan?", a % 10, "Oxirgi, to‘lmagan ustundagi kataklarni sana.", v),
    qadam("vergul qo‘yish", `Jami ${a} ta yuzdan bir. Vergul bilan yoz.`, onli(a, 2), "0 va vergul. Keyin o‘ndan birlar, keyin yuzdan birlar.", v),
  ];
}
function oqishXatolari(s: Son, form: Form, v: Visual): Mistake[] {
  const { a, x } = s;
  const q = oqishQadamlari(s, form, v);
  const oxiri = q.at(-1)!;
  const rasmda = form !== "kasr-yoz";
  const joy = (n: string | number) => (form.startsWith("kasr") || form === "boya" ? ifoda([kasr(a, 10 ** x), "=", n], [2]) : ifoda([n], [0]));
  const boshqa = x === 1 ? 2 : 1;
  const qolgan = 10 ** x - a;
  return [
    xato("vergul-tashlangan", a, "Vergul qolib ketibdi.", `Bu ${a} ta butun emas, ${a} ta ${ULUSH[x]}. Vergul qo‘yamiz.`, joy(a), v, oxiri),
    xato("xona-adashgan", onli(a, boshqa), "Vergul joyi siljib qolibdi.", x === 1 ? `Bo‘laklar o‘ndan bir. Verguldan keyin bitta raqam turadi.` : `Bo‘laklar yuzdan bir. Verguldan keyin ikkita raqam turadi.`, joy(onli(a, boshqa)), v, q[0]),
    ...(rasmda && form !== "oq-yoz" && qolgan > 0 ? [xato("boyalmagan", onli(qolgan, x), "Bu bo‘yalmagan qismi.", "Bizdan bo‘yalgan qismi so‘ralyapti. Faqat tilla rangli joyini sanaymiz.", joy(onli(qolgan, x)), v, q[0])] : []),
    ...(form.startsWith("kasr") || form === "boya" ? [xato("chiziq-vergul", `${a},${10 ** x}`, "Kasr chizig‘i vergulga almashmaydi.", `Maxraj ${10 ** x} yozilmaydi. U verguldan keyin nechta raqam turishini aytadi.`, joy(`${a},${10 ** x}`), v, q[0])] : []),
  ];
}

function taqqosQadamlari(s: Son): Step[] {
  const { X, A, B } = mayda(s);
  const [m, n] = juft(s);
  const v = jadval(s);
  return [
    qadam("bir xil xonaga keltirish", `${m} — bu nechta ${ULUSH[X]}?`, A, "Jadvaldagi raqamlarni birga o‘qi. Boshidagi nol o‘qilmaydi.", v),
    qadam("bir xil xonaga keltirish", `${n} — bu nechta ${ULUSH[X]}?`, B, "Jadvaldagi raqamlarni birga o‘qi. Boshidagi nol o‘qilmaydi.", v),
    qadam("belgini qo‘yish", `${A} ta va ${B} ta ${ULUSH[X]}. Qaysi belgi mos?`, belgi(s), "Belgining ochiq tomoni kattasiga qaraydi.", v, [m, "□", n]),
  ];
}
function taqqosXatolari(s: Son): Mistake[] {
  const { X, A, B } = mayda(s);
  const [m, n] = juft(s);
  const v = jadval(s);
  const q = taqqosQadamlari(s);
  const teskari = belgi(s) === "<" ? ">" : "<";
  const joy = (b: string) => ifoda([m, b, n], [1]);
  // Raqami ko‘p sonni katta deb o‘ylagan bo‘lsa, shu belgini qo‘yadi
  const aldangan = s.x !== s.y && teskari === (s.x > s.y ? ">" : "<");
  const [qisqa, uzun] = s.x < s.y ? [m, n] : [n, m];
  return [
    aldangan
      ? xato("uzun-katta", teskari, "Raqami ko‘p bo‘lsa, katta degani emas.", `${qisqa} oxiriga nol qo‘yamiz. Shunda bu ${Math.max(A, B)} ta, ${uzun} esa ${Math.min(A, B)} ta ${ULUSH[X]}.`, joy(teskari), v, q[s.x < s.y ? 0 : 1])
      : xato("belgi-teskari", teskari, "Belgi teskari turibdi.", `${A > B ? m : n} katta. Belgining ochiq tomoni kattasiga qaraydi.`, joy(teskari), v, q[2]),
    xato("teng-degan", "=", "Bu sonlar teng emas.", `Birida ${A} ta, birida ${B} ta ${ULUSH[X]} bor. Soni har xil.`, joy("="), v, q[0]),
  ];
}

function amalQadamlari(s: Son): Step[] {
  const { t, x, y } = s;
  const { X, A, B, N } = mayda(s);
  const [m, n] = juft(s);
  const v = ustun(s);
  const [qisqa, soni] = x < y ? [m, A] : [n, B];
  const amal = t === "+" ? "qo‘shamiz" : "ayiramiz";
  return [
    ...(x === y ? [] : [qadam("xonalarni tenglash", `${qisqa} oxiriga nol qo‘yamiz. Bu nechta ${ULUSH[X]}?`, soni, "Nolni ham qo‘shib, raqamlarini birga o‘qi.", v)]),
    qadam("bo‘laklarni hisoblash", `Endi ${amal}: ${A} ${t} ${B} nechta?`, N, "Vergulga qaramay, oddiy sonlardek hisobla.", v, [A, t, B, "=", "□"]),
    qadam("vergul qo‘yish", `${N} ta ${ULUSH[X]} chiqdi. Vergul bilan yoz.`, onli(N, X), VERGUL(X), v, [m, t, n, "=", "□"]),
  ];
}
function amalXatolari(s: Son): Mistake[] {
  const { t, a, x, b, y } = s;
  const { X, A, B, N } = mayda(s);
  const [m, n] = juft(s);
  const q = amalQadamlari(s);
  const [hisob, vergul] = q.slice(-2);
  const v = ustun(s);
  const plus = t === "+";
  const teng = (son: string | number, glow = [4]) => ifoda([m, t, n, "=", son], glow);
  const list: Mistake[] = [];
  if (x !== y) {
    const xom = plus ? a + b : a - b;
    if (xom > 0) list.push(xato("xona-adashgan", onli(xom, X), "Vergullar bir-birining tagida emas.", `${x < y ? m : n} — bu ${x < y ? A : B} ta ${ULUSH[X]}. Vergul vergulning tagida tursin.`, teng(onli(xom, X)), v, q[0]));
  } else if (plus) {
    const [fa, fb, u] = [a % 10 ** x, b % 10 ** x, 10 ** x];
    if (fa + fb >= u) {
      const xom = `${Math.floor(a / u) + Math.floor(b / u)},${fa + fb}`;
      list.push(xato("alohida-qoshgan", xom, "Yana bitta butun chiqadi.", `${fa} va ${fb} — jami ${fa + fb} ta ${ULUSH[x]}. ${u} tasi bitta butun bo‘ladi.`, teng(xom), v, vergul));
    }
  }
  list.push(xato("vergul-tashlangan", N, "Vergul qolib ketibdi.", `Bu ${N} ta butun emas, ${N} ta ${ULUSH[X]}. Vergul qo‘yamiz.`, teng(N), v, vergul));
  const teskari = plus ? Math.abs(A - B) : A + B;
  if (teskari) list.push(xato("teskari-amal", onli(teskari, X), plus ? "Qo‘shish o‘rniga ayiribmiz." : "Ayirish o‘rniga qo‘shibmiz.", `Misolda ${t} belgisi turibdi. ${A} ${t} ${B} ni hisoblaymiz.`, teng(onli(teskari, X), [1]), v, hisob));
  return list;
}

/* ---------- Mavzu ---------- */

const QOSHISH = [
  (m: string, n: string) => `Bir bidonda ${m} litr, ikkinchisida ${n} litr sut bor. Jami necha litr?`,
  (m: string, n: string) => `Kecha ${m} km, bugun ${n} km yurdik. Jami necha kilometr?`,
  (m: string, n: string) => `Qovun ${m} kg, tarvuz ${n} kg. Birga necha kilogramm?`,
];
const AYIRISH = [
  (m: string, n: string) => `Arqon ${m} metr edi. ${n} metrini kesib oldik. Necha metr qoldi?`,
  (m: string, n: string) => `Idishda ${m} litr sharbat bor edi. ${n} litri ichildi. Necha litr qoldi?`,
  (m: string, n: string) => `Xaltada ${m} kg guruch bor edi. ${n} kilogrammi ishlatildi. Necha kilogramm qoldi?`,
];

/** Oxirgi raqami 0 bo‘lmaydi: 0,30 emas, 0,3 */
const xom = (r: Rng, past: number, eng: number) => top(() => int(r, past, eng), (n) => n % 10 !== 0);
const oqi = (r: Rng, x: number, past: number, eng: number): Son => ({ t: "oqi", a: xom(r, past, eng), x, b: 0, y: 0 });
/** butun: butun qismi shundan oshmaydi */
function ikkita(r: Rng, turlar: readonly Tur[], xonalar: readonly [number, number][], butun: number): Son {
  const t = pick(r, turlar);
  return top(
    () => {
      const [x, y] = pick(r, xonalar);
      return { t, x, y, a: xom(r, 1, (butun + 1) * 10 ** x - 1), b: xom(r, 1, (butun + 1) * 10 ** y - 1) };
    },
    (s) => {
      const { A, B, X } = mayda(s);
      if (A === B) return false;
      if (t === "taqqos") return Math.floor(A / 10 ** X) === Math.floor(B / 10 ** X) || r() < 0.3;
      return t === "+" ? (A + B) % 10 ** X !== 0 : A > B && (A - B) % 10 ** X !== 0;
    },
  );
}
const TENG: [number, number][] = [[1, 1]];
const HAR_XIL: [number, number][] = [[1, 2], [2, 1]];

export default mavzu<Form, Son>({
  id: "decimal",
  grade: 5,
  order: 4,
  title: "O‘nli kasrlar",
  uyda: "Chizg‘ichda 3 sm 5 mm ni toping. Bu 3,5 sm. Yana bir nechta narsani birga o‘lchang.",
  sign: "0,5",
  keys: ["comma"],
  maslahat: "Vergul vergulning tagida tursa, xonalar adashmaydi.",
  mistakeNames: {
    "vergul-tashlangan": "Vergul qo‘yishni unutadi",
    "xona-adashgan": "Vergulni boshqa xonaga qo‘yadi yoki xonalarni tenglamaydi",
    boyalmagan: "Bo‘yalgan o‘rniga bo‘yalmagan qismini yozadi",
    "chiziq-vergul": "Kasr chizig‘i o‘rniga vergul qo‘yib ko‘chiradi",
    "uzun-katta": "Verguldan keyin raqami ko‘p sonni katta deb o‘ylaydi",
    "belgi-teskari": "Katta va kichik belgisini teskari qo‘yadi",
    "teng-degan": "Har xil sonlarni teng deb o‘ylaydi",
    "alohida-qoshgan": "Verguldan keyingi 10 tani butunga aylantirmaydi",
    "teskari-amal": "Qo‘shish bilan ayirishni almashtiradi",
  },
  lesson: [
    { title: "O‘ndan bir", text: "Lenta 10 ta teng bo‘lak. Bitta bo‘lagi 0,1 deb yoziladi.", visual: onlik(3), label: "3/10 = 0,3" },
    { title: "Yuzdan bir", text: "Endi 100 ta katak. Bitta katak — 0,01. Bitta ustun — 0,1.", visual: yuzlik(34), label: "34/100 = 0,34" },
    { title: "Vergul nima qiladi?", text: "Vergul oldida butunlar turadi. Keyin o‘ndan bir, keyin yuzdan bir.", visual: { t: "jadval", bosh: ["butun", "o‘ndan bir", "yuzdan bir"], qator: [["2", "5", "7"]] }, label: "2,57" },
    { title: "Nol sonni o‘zgartirmaydi", text: "0,5 va 0,50 teng. Demak, 0,5 soni 0,35 dan katta.", visual: { t: "jadval", bosh: ["butun", "o‘ndan bir", "yuzdan bir"], qator: [["0", "5", "0"], ["0", "3", "5"]] }, label: "0,5 > 0,35" },
    { title: "Vergul vergul tagida", text: "Ustun qilib yozamiz. Vergul vergulning tagida tursin.", visual: { t: "column", a: 140, b: 235, op: "+", onli: 2, result: "375" }, label: "1,4 + 2,35 = 3,75" },
    { text: "Endi o‘zing! Qancha qismi bo‘yalgan? Vergul bilan yoz.", visual: onlik(7), ask: { answer: "0,7", hint: "7 ta o‘ndan bir. Avval 0, keyin vergul." } },
    { text: "0,6 + 0,8 — bu 14 ta o‘ndan bir. Vergul bilan yoz.", visual: { t: "column", a: 6, b: 8, op: "+", onli: 1 }, ask: { answer: "1,4", expr: ["0,6", "+", "0,8", "=", "□"], hint: "10 ta o‘ndan bir — bitta butun. Yana 4 tasi qoladi." } },
  ],
  yasa(form, s, level, rng) {
    const { t, a, x, b } = s;
    const [m, n] = juft(s);
    if (t === "oqi") {
      const kasrli = form.startsWith("kasr") || form === "boya";
      const v: Visual = form === "oq-yoz" ? { t: "line", ...oq(a), hops: [], nuqta: a } : form === "kasr-yoz" ? ifoda([kasr(a, 10 ** x)]) : x === 1 ? onlik(a) : yuzlik(a);
      const katak = "Kvadratning qancha qismi bo‘yalgan? Vergul bilan yoz.";
      const p = misol("decimal", level, {
        form,
        ...(!kasrli && { id: onli(a, x) }),
        shape: `oqi${x}${kasrli ? "kasr" : form === "oq-yoz" ? "oq" : ""}`,
        prompt: {
          "katak-yoz": katak,
          "katak-tanla": katak,
          "kasr-katak": "Kasrni vergul bilan yoz.",
          "lenta-yoz": "Lentaning qancha qismi bo‘yalgan? Vergul bilan yoz.",
          boya: `Lentaning ${kasr(a, 10)} qismini bo‘ya. Qaysi o‘nli kasr chiqdi?`,
          "oq-yoz": "Strelka qaysi o‘nli kasrni ko‘rsatyapti?",
          "kasr-yoz": "Kasrni vergul bilan yoz.",
        }[form as string]!,
        equation: kasrli ? [kasr(a, 10 ** x), "=", "□"] : ["□"],
        answer: onli(a, x),
        steps: oqishQadamlari(s, form, v),
        mistakes: oqishXatolari(s, form, v),
      });
      if (form !== "kasr-yoz") p.visual = v;
      if (form === "boya") {
        p.visual = onlik(0);
        p.interact = { t: "boya", shakl: "lenta", d: 10, n: 0, yozuv: "onli" };
        p.action = "Bo‘lakka tegsang, bo‘yaladi.";
      }
      if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [onli(a + 1, x)]);
      return p;
    }
    if (t === "taqqos") {
      const p = misol("decimal", level, {
        form,
        shape: `taqqos${s.x === s.y ? "" : "xona"}`,
        prompt: "Qaysi biri katta? Belgisini qo‘y.",
        equation: [m, "□", n],
        answer: belgi(s),
        steps: taqqosQadamlari(s),
        mistakes: taqqosXatolari(s),
      });
      if (form === "taqqos-lenta") p.visual = { t: "kasr", shakl: "lenta", bor: [{ d: 10, n: a, yozuv: m }, { d: 10, n: b, yozuv: n }] };
      if (form === "taqqos-jadval") p.visual = jadval(s, false);
      return p;
    }
    const { X, N } = mayda(s);
    const plus = t === "+";
    const royxat = plus ? QOSHISH : AYIRISH;
    const no = form === "masala" ? int(rng, 0, royxat.length - 1) : undefined;
    const sakra = { ...oq(Math.max(a, N)), start: a };
    const p = misol("decimal", level, {
      form,
      no,
      shape: t + (s.x === s.y ? "" : "xona") + (plus && s.x === s.y && (a % 10 ** X) + (b % 10 ** X) >= 10 ** X ? "otish" : ""),
      prompt: {
        sakra: `${m} dan ${plus ? "oldinga" : "orqaga"} ${b} marta sakra. Har qadam 0,1. Qayerga borasan?`,
        "ustun-yoz": "Vergul vergulning tagida. Nechta chiqadi?",
        "son-yoz": plus ? "O‘nli kasrlarni qo‘sh. Nechta?" : "O‘nli kasrlarni ayir. Nechta?",
        "son-tanla": "To‘g‘ri javob qaysi?",
        masala: no === undefined ? "" : royxat[no](m, n),
      }[form as string]!,
      equation: [m, t, n, "=", "□"],
      ...(form === "masala" && { expr: ["□"] }),
      answer: onli(N, X),
      steps: amalQadamlari(s),
      mistakes: amalXatolari(s),
    });
    if (form === "ustun-yoz") p.visual = ustun(s);
    if (form === "sakra") {
      p.visual = { t: "line", ...sakra, hops: [] };
      p.interact = { t: "hop", ...sakra, steps: [-1, 1] };
      p.action = "Butun sonlar o‘q ostida yozilgan.";
    }
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [onli(N + 1, X), onli(N + 10, X)]);
    return p;
  },
  darajalar: [
    { turlar: ["katak-yoz", "lenta-yoz", "boya"], son: (r, f) => (f === "katak-yoz" ? oqi(r, 2, 11, 99) : oqi(r, 1, 1, 9)) },
    { turlar: ["katak-yoz", "kasr-katak", "katak-tanla"], son: (r) => oqi(r, 2, 1, 99) },
    { turlar: ["kasr-katak", "taqqos-lenta", "katak-tanla"], son: (r, f) => (f === "taqqos-lenta" ? ikkita(r, ["taqqos"], TENG, 0) : oqi(r, 2, 1, 99)) },
    { turlar: ["oq-yoz", "sakra"], son: (r, f) => (f === "oq-yoz" ? oqi(r, 1, 1, 39) : sakrash(r, 25)) },
    { turlar: ["taqqos-jadval", "sakra", "oq-yoz"], son: (r, f) => (f === "taqqos-jadval" ? ikkita(r, ["taqqos"], [...HAR_XIL, [2, 2]], 3) : f === "oq-yoz" ? oqi(r, 1, 11, 49) : sakrash(r, 38)) },
    { turlar: ["ustun-yoz", "taqqos-jadval"], son: (r, f) => ikkita(r, f === "ustun-yoz" ? ["+", "−"] : ["taqqos"], f === "ustun-yoz" ? [...TENG, ...HAR_XIL] : HAR_XIL, 5) },
    { turlar: ["kasr-yoz", "taqqos-son", "son-yoz"], son: (r, f) => (f === "kasr-yoz" ? oqi(r, pick(r, [1, 2]), 3, 999) : ikkita(r, f === "son-yoz" ? ["+", "−"] : ["taqqos"], f === "son-yoz" ? TENG : HAR_XIL, 9)) },
    { turlar: ["son-yoz", "son-tanla", "taqqos-son"], son: (r, f) => ikkita(r, f === "taqqos-son" ? ["taqqos"] : ["+", "−"], f === "taqqos-son" ? [...HAR_XIL, [2, 2]] : [...HAR_XIL, [2, 2]], 9) },
    { turlar: ["masala", "son-yoz"], son: (r) => ikkita(r, ["+", "−"], [...TENG, ...HAR_XIL], 9) },
    { turlar: ["masala", "son-yoz", "taqqos-son", "kasr-yoz", "son-tanla"], son: (r, f) => (f === "kasr-yoz" ? oqi(r, pick(r, [2, 3]), 5, 4000) : ikkita(r, f === "taqqos-son" ? ["taqqos"] : ["+", "−"], [...HAR_XIL, [2, 2], [2, 3], [3, 2]], 20)) },
  ],
  birga: [["katak-yoz", { t: "oqi", a: 42, x: 2, b: 0, y: 0 }], ["taqqos-jadval", { t: "taqqos", a: 6, x: 1, b: 47, y: 2 }], ["ustun-yoz", { t: "+", a: 12, x: 1, b: 35, y: 2 }]],
  oson(p, r) {
    if (p.shape.startsWith("oqi")) return p.shape.startsWith("oqi1") ? ["lenta-yoz", oqi(r, 1, 1, 9)] : [p.shape.endsWith("kasr") ? "kasr-katak" : "katak-yoz", oqi(r, 2, 11, 99)];
    if (p.shape.startsWith("taqqos")) return ["taqqos-jadval", ikkita(r, ["taqqos"], p.shape.endsWith("xona") ? HAR_XIL : [[2, 2]], 0)];
    return ["ustun-yoz", ikkita(r, [p.shape[0] as Tur], p.shape.includes("xona") ? HAR_XIL : TENG, 1)];
  },
});

/** Son o‘qida o‘ndan birlab sakrash: 0,8 + 0,5 */
function sakrash(r: Rng, eng: number): Son {
  return top(
    () => ({ t: pick(r, ["+", "−"] as const), a: xom(r, 3, eng), x: 1, b: int(r, 2, 8), y: 1 }),
    (s) => mayda(s).N > 0 && mayda(s).N <= eng && mayda(s).N % 10 !== 0,
  );
}
