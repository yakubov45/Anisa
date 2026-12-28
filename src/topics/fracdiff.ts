import { ifoda, kasr, KASR_YORDAM, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { gcd } from "@/lib/number";
import { int, pick } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** a/b ± c/d */
interface Son {
  op: "+" | "−";
  a: number;
  b: number;
  c: number;
  d: number;
}
type Form = "doira-yoz" | "doira-tanla" | "lenta-yoz" | "boya" | "sakra" | "oq-yoz" | "son-yoz" | "son-tanla" | "masala";

const ekuk = (x: number, y: number) => (x * y) / gcd(x, y);
/** Umumiy maxraj, har kasr necha marta maydalanishi va yangi suratlar */
function hisob({ op, a, b, c, d }: Son) {
  const D = ekuk(b, d);
  const [k1, k2] = [D / b, D / d];
  const [n1, n2] = [a * k1, c * k2];
  return { D, k1, k2, n1, n2, n: op === "+" ? n1 + n2 : n1 - n2 };
}
/** Bittasining maxraji umumiy bo‘lsa, faqat ikkinchisi o‘zgaradi */
const tuzilish = (s: Son) => s.op + (hisob(s).k1 > 1 && hisob(s).k2 > 1 ? "ikkalasi" : "bittasi");

/* ---------- Rasmlar ---------- */

const ikkisi = ({ op, a, b, c, d }: Son, shakl: "doira" | "lenta" = "lenta"): Visual => ({ t: "kasr", shakl, bor: [{ d: b, n: a, yozuv: kasr(a, b) }, { d, n: c, yozuv: kasr(c, d) }], orada: [op] });
/** Bitta kasr mayda bo‘laklarga o‘tadi: bo‘yalgan joyi o‘zgarmaydi */
const maydala = (n: number, d: number, k: number): Visual => ({ t: "kasr", shakl: "lenta", bor: [{ d, n, yozuv: kasr(n, d) }, { d: d * k, n: n * k, yozuv: kasr("?", d * k) }] });
function birga(s: Son): Visual {
  const { D, n1, n2 } = hisob(s);
  return { t: "kasr", shakl: D > 12 ? "lenta" : "doira", bor: [s.op === "+" ? { d: D, n: n1, yana: n2 } : { d: D, n: n1, xira: n2 }] };
}

/* ---------- Matnlar ---------- */

const SOZ = ["", "bir", "ikki", "uch", "to‘rt", "besh", "olti", "yetti", "sakkiz", "to‘qqiz", "o‘n", "o‘n bir", "o‘n ikki"];
const oqi = (n: number, d: number) => (d === 2 ? "yarim" : `${SOZ[d]}dan ${SOZ[n]}`);
const bosh = (s: string) => s[0].toUpperCase() + s.slice(1);

const QOSHISH = [
  ({ a, b, c, d }: Son) => `Nodir pitsaning ${kasr(a, b)} qismini, Zumrad ${kasr(c, d)} qismini yedi. Birga qancha qismini yeyishdi?`,
  ({ a, b, c, d }: Son) => `Lola kitobning ${kasr(a, b)} qismini kecha, ${kasr(c, d)} qismini bugun o‘qidi. Jami qancha qismini o‘qidi?`,
  ({ a, b, c, d }: Son) => `Hovuzning ${kasr(a, b)} qismi ertalab, ${kasr(c, d)} qismi kechqurun to‘ldi. Jami qancha qismi to‘ldi?`,
];
const AYIRISH = [
  ({ a, b, c, d }: Son) => `Idishda ${kasr(a, b)} litr sut bor edi. ${kasr(c, d)} litrini ichdik. Necha litr qoldi?`,
  ({ a, b, c, d }: Son) => `Arqon ${kasr(a, b)} metr edi. ${kasr(c, d)} metrini kesib oldik. Necha metr qoldi?`,
  ({ a, b, c, d }: Son) => `Devorning ${kasr(a, b)} qismini bo‘yash kerak. ${kasr(c, d)} qismi tayyor. Yana qancha qismi qoldi?`,
];

/* ---------- Yechim va xatolar ---------- */

function otkazish(n: number, d: number, k: number): Step {
  return qadam("bir xil bo‘lakka o‘tkazish", `${kasr(n, d)} ni ${d * k} ta bo‘lakka o‘tkazamiz. Surati nechta?`, n * k, `Har bo‘lak ${k} taga bo‘linadi. ${n} · ${k} ni hisobla.`, maydala(n, d, k), [n, "·", k, "=", "□"]);
}
function qadamlar(s: Son): Step[] {
  const { op, a, b, c, d } = s;
  const { D, k1, k2, n1, n2, n } = hisob(s);
  const [kichik, katta] = [Math.min(b, d), Math.max(b, d)];
  return [
    qadam(
      "umumiy maxraj",
      `${b} ga ham, ${d} ga ham bo‘linadigan eng kichik son qaysi?`,
      D,
      D === katta ? `${katta} soni ${kichik} ga qoldiqsiz bo‘linadimi? Tekshirib ko‘r.` : `${katta} ni 2 ga, 3 ga ko‘paytirib bor. ${kichik} ga bo‘linganida to‘xta.`,
      ikkisi(s),
    ),
    ...(k1 > 1 ? [otkazish(a, b, k1)] : []),
    ...(k2 > 1 ? [otkazish(c, d, k2)] : []),
    qadam("suratlarni hisoblash", `Endi bo‘laklar bir xil. ${n1} ${op} ${n2} nechta?`, n, op === "+" ? `${Math.max(n1, n2)} ga ${Math.min(n1, n2)} ni qo‘sh.` : `${n1} dan ${n2} ni ol.`, birga(s), [n1, op, n2, "=", "□"]),
    qadam("kasrni yozish", `Surat ${n}, maxraj ${D}. Kasrni yoz.`, kasr(n, D), KASR_YORDAM, birga(s), [kasr(n1, D), op, kasr(n2, D), "=", "□"]),
  ];
}

function xatolar(s: Son): Mistake[] {
  const { op, a, b, c, d } = s;
  const { D, k1, k2, n1, n2, n } = hisob(s);
  const q = qadamlar(s);
  const [umumiy, hisoblash] = [q[0], q.at(-2)!];
  const qosh = op === "+";
  const teng = (x: string, glow = [4]) => ifoda([kasr(a, b), op, kasr(c, d), "=", x], glow);
  const amal = (x: number, y: number) => (qosh ? x + y : x - y);
  const kasrlar = Math.max(b, d) <= 12 ? `${bosh(oqi(a, b))} pitsa va ${oqi(c, d)} pitsaning` : `${kasr(a, b)} va ${kasr(c, d)} ning`;
  const alohida = kasr(qosh ? a + c : Math.abs(a - c), qosh ? b + d : Math.abs(b - d));
  const list: Mistake[] = [];
  if (qosh || a !== c)
    list.push(xato("alohida-qoshgan", alohida, `Surat va maxraj alohida ${qosh ? "qo‘shilibdi" : "ayirilibdi"}.`, `${kasrlar} bo‘laklari har xil. Avval ikkalasini ${D} ta teng bo‘lakka kesamiz.`, teng(alohida), ikkisi(s), umumiy));
  // Maxrajni o‘zgartirib, suratlarni eskicha qoldirgan
  const eski = amal(a, c);
  const [ns, ds, ks] = k1 > 1 ? [a, b, k1] : [c, d, k2];
  if (eski > 0)
    list.push(xato("surat-ozgarmagan", kasr(eski, D), "Suratlar ham o‘zgarishi kerak.", `Bo‘laklar maydalandi. ${kasr(ns, ds)} — endi ${ns * ks} ta mayda bo‘lak.`, teng(kasr(eski, D)), maydala(ns, ds, ks), otkazish(ns, ds, ks)));
  if (k1 > 1 && k2 > 1)
    for (const [x, n0, d0, k] of [[amal(n1, c), c, d, k2], [amal(a, n2), a, b, k1]])
      if (x > 0) list.push(xato("bittasi-ozgarmagan", kasr(x, D), "Bitta kasr eskicha qolibdi.", `Ikkala kasrni ham ${D} ta bo‘lakka o‘tkazamiz. ${kasr(n0, d0)} — bu ${kasr(n0 * k, D)}.`, teng(kasr(x, D)), maydala(n0, d0, k), otkazish(n0, d0, k)));
  if (qosh)
    list.push(
      xato("maxraj-qoshgan", kasr(n, 2 * D), "Umumiy maxrajni qo‘shmaymiz.", `Suratni to‘g‘ri topibsan. Bo‘lakning kattaligi o‘zgarmadi, har biri ${D} dan bir.`, teng(kasr(n, 2 * D)), birga(s), qadam("maxrajni yozish", "Bo‘lakning kattaligi o‘zgarmadi. Maxraj nechta?", D, "Pitsa nechta bo‘lakka kesilgan? Shu son — maxraj.", birga(s))),
    );
  const teskari = qosh ? Math.abs(n1 - n2) : n1 + n2;
  if (teskari) list.push(xato("teskari-amal", kasr(teskari, D), qosh ? "Qo‘shish o‘rniga ayiribmiz." : "Ayirish o‘rniga qo‘shibmiz.", `Misolda ${op} belgisi turibdi. ${n1} ta bo‘lak${qosh ? `ka yana ${n2} ta qo‘shiladi` : `dan ${n2} tasi olinadi`}.`, teng(kasr(teskari, D), [1]), birga(s), hisoblash));
  return list;
}

/* ---------- Mavzu ---------- */

type Tuz = "bittasi" | "ikkalasi" | undefined;
/** eng: umumiy maxraj shundan oshmaydi */
const son = (r: Rng, eng: number, tuz?: Tuz, op?: "+" | "−", past = 4): Son =>
  top(
    () => {
      const [b, d] = [int(r, 2, Math.min(eng, 15)), int(r, 2, Math.min(eng, 15))];
      return { op: op ?? pick(r, ["+", "−"] as const), a: int(r, 1, b - 1), b, c: int(r, 1, d - 1), d };
    },
    (s) => {
      if (s.b === s.d || gcd(s.a, s.b) > 1 || gcd(s.c, s.d) > 1) return false;
      const { D, n } = hisob(s);
      return D <= eng && D >= past && n > 0 && n < D && (!tuz || tuzilish(s).endsWith(tuz));
    },
  );
const faqatQosh = (f: Form) => (f === "boya" ? "+" : undefined);

export default mavzu<Form, Son>({
  id: "fracdiff",
  grade: 5,
  order: 1,
  title: "Har xil maxrajli kasrlar",
  uyda: "Bitta qog‘ozni 2 ga, ikkinchisini 3 ga buklang. Keyin ikkalasini ham 6 bo‘lakka keltiring.",
  sign: "1/2 + 1/3",
  keys: ["frac"],
  maslahat: "Avval ikkala kasrni bir xil bo‘lakka o‘tkazamiz.",
  mistakeNames: {
    "alohida-qoshgan": "Surat va maxrajni alohida qo‘shadi yoki ayiradi",
    "surat-ozgarmagan": "Umumiy maxrajni yozadi, suratlarni o‘zgartirmaydi",
    "bittasi-ozgarmagan": "Faqat bitta kasrni umumiy maxrajga keltiradi",
    "maxraj-qoshgan": "Umumiy maxrajlarni ham qo‘shib yuboradi",
    "teskari-amal": "Qo‘shish bilan ayirishni almashtiradi",
  },
  lesson: [
    { title: "Bo‘laklar har xil", text: "Yarim pitsa va uchdan bir pitsa. Bo‘laklari har xil kattalikda.", visual: ikkisi({ op: "+", a: 1, b: 2, c: 1, d: 3 }, "doira"), label: "1/2 + 1/3 = ?" },
    { title: "Bir xil bo‘lakka kesamiz", text: "6 soni 2 ga ham, 3 ga ham bo‘linadi. U — umumiy maxraj.", visual: { t: "kasr", shakl: "doira", bor: [{ d: 6, n: 3, yozuv: "3/6" }, { d: 6, n: 2, yozuv: "2/6" }], orada: ["+"] }, label: "1/2 = 3/6, 1/3 = 2/6" },
    { title: "Surat ham o‘zgaradi", text: "Har bo‘lakni 3 taga bo‘ldik. Bo‘yalgan bo‘laklar ham 3 marta ko‘paydi.", visual: { t: "kasr", shakl: "lenta", bor: [{ d: 2, n: 1, yozuv: "1/2" }, { d: 6, n: 3, yozuv: "3/6" }] }, label: "1 · 3 = 3, 2 · 3 = 6" },
    { title: "Endi qo‘shamiz", text: "Bo‘laklar bir xil bo‘ldi. Suratlarini qo‘shamiz, maxraj o‘zgarmaydi.", visual: birga({ op: "+", a: 1, b: 2, c: 1, d: 3 }), label: "3/6 + 2/6 = 5/6" },
    { text: "Endi o‘zing! 1/4 ni 8 ta bo‘lakka o‘tkazamiz. Surati nechta?", visual: maydala(1, 4, 2), ask: { answer: "2", expr: ["1", "·", "2", "=", "□"], hint: "Har bo‘lak 2 taga bo‘lindi." } },
    { text: "1/4 — bu 2/8. Endi 3/8 ni qo‘sh. Qaysi kasr chiqadi?", visual: birga({ op: "+", a: 1, b: 4, c: 3, d: 8 }), ask: { answer: "5/8", expr: ["2/8", "+", "3/8", "=", "□"], hint: "Suratlarini qo‘sh: 2 + 3. Maxraj 8 bo‘lib qoladi." } },
  ],
  yasa(form, s, level, rng) {
    const { op, a, b, c, d } = s;
    const { D, n1, n2, n } = hisob(s);
    const qosh = op === "+";
    const royxat = qosh ? QOSHISH : AYIRISH;
    const no = form === "masala" ? int(rng, 0, royxat.length - 1) : undefined;
    const yon = qosh ? "oldinga" : "orqaga";
    const doira = qosh ? "Ikkala doiraning bo‘yalgan joyi birga qancha?" : "Birinchi doiradan ikkinchisini ayir. Qancha qoladi?";
    const p = misol("fracdiff", level, {
      form,
      no,
      shape: tuzilish(s),
      prompt: {
        "doira-yoz": doira,
        "doira-tanla": doira,
        "lenta-yoz": qosh ? "Bo‘yalgan qismlarni qo‘sh. Qaysi kasr chiqadi?" : "Tepadagidan pastdagisini ayir. Qaysi kasr qoladi?",
        boya: `Doiraning ${kasr(a, b)} qismi bo‘yalgan. Yana ${kasr(c, d)} qismini bo‘ya. Jami qancha qismi?`,
        sakra: `Yana ${kasr(c, d)} ${yon} sakra. Har qadam ${kasr(1, D)}. Qaysi kasrga borasan?`,
        "oq-yoz": `${kasr(a, b)} dan ${kasr(c, d)} ${yon} sakradik. Qaysi kasrga keldik?`,
        "son-yoz": `Kasrlarni ${qosh ? "qo‘sh. Qaysi kasr chiqadi" : "ayir. Qaysi kasr qoladi"}?`,
        "son-tanla": "To‘g‘ri javob qaysi?",
        masala: no === undefined ? "" : royxat[no](s),
      }[form],
      equation: [kasr(a, b), op, kasr(c, d), "=", "□"],
      ...(form === "masala" && { expr: ["□"] }),
      answer: kasr(n, D),
      steps: qadamlar(s),
      mistakes: xatolar(s),
    });
    const oq = { from: 0, to: D, start: n1, bol: D, belgi: D, labels: "tens" as const };
    if (form.startsWith("doira")) p.visual = ikkisi(s, "doira");
    if (form === "lenta-yoz") p.visual = ikkisi(s);
    if (form === "boya") {
      p.visual = { t: "kasr", shakl: "doira", bor: [{ d: D, n: n1 }] };
      p.interact = { t: "boya", shakl: "doira", d: D, n: n1 };
      p.action = "Bo‘lakka tegsang, bo‘yaladi.";
    }
    if (form === "oq-yoz") p.visual = { t: "line", ...oq, hops: [qosh ? n2 : -n2] };
    if (form === "sakra") {
      p.visual = { t: "line", ...oq, hops: [] };
      p.interact = { t: "hop", ...oq, steps: [-1, 1] };
      p.action = "Avval necha qadam kerakligini o‘yla.";
    }
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [kasr(n, D + 1), kasr(n + 1, D)]);
    return p;
  },
  darajalar: [
    { turlar: ["doira-yoz", "boya"], son: (r, f) => son(r, 10, "bittasi", faqatQosh(f)) },
    { turlar: ["lenta-yoz", "boya", "doira-tanla"], son: (r, f) => son(r, 12, undefined, faqatQosh(f)) },
    { turlar: ["doira-yoz", "lenta-yoz", "doira-tanla"], son: (r) => son(r, 12, undefined, undefined, 6) },
    { turlar: ["oq-yoz", "sakra"], son: (r) => son(r, 12) },
    { turlar: ["lenta-yoz", "oq-yoz", "sakra"], son: (r) => son(r, 15, undefined, undefined, 6) },
    { turlar: ["lenta-yoz", "oq-yoz"], son: (r) => son(r, 20, undefined, undefined, 10) },
    { turlar: ["son-yoz", "son-tanla"], son: (r) => son(r, 20, "bittasi", undefined, 8) },
    { turlar: ["son-yoz", "son-tanla", "son-yoz"], son: (r) => son(r, 30, undefined, undefined, 10) },
    { turlar: ["masala", "son-yoz"], son: (r) => son(r, 24, undefined, undefined, 6) },
    { turlar: ["masala", "son-yoz", "lenta-yoz", "son-tanla"], son: (r, f) => son(r, f === "lenta-yoz" ? 24 : 42, "ikkalasi", undefined, 12) },
  ],
  birga: [["doira-yoz", { op: "+", a: 1, b: 2, c: 1, d: 4 }], ["lenta-yoz", { op: "+", a: 1, b: 2, c: 1, d: 3 }], ["lenta-yoz", { op: "−", a: 3, b: 4, c: 1, d: 6 }]],
  oson: (p, r) => ["doira-yoz", son(r, 12, p.shape.slice(1) as Tuz, p.shape[0] as "+")],
});
