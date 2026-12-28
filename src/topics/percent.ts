import { bolYordam, ifoda, kasr, kopYordam, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { gcd } from "@/lib/number";
import { int, pick } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** oqi: 100 katakdan. kasr: 1/4 necha foiz. qismi: 80 ning 25 foizi. chegirma: 25 foiz arzonlashgandan keyingi narx */
type Tur = "oqi" | "kasr" | "qismi" | "chegirma";
interface Son {
  t: Tur;
  p: number;
  /** Butun: 80 */
  N: number;
  /** Kasr: n/d */
  n: number;
  d: number;
}
type Form = "katak-yoz" | "katak-tanla" | "doira-yoz" | "boya" | "kasr-yoz" | "lenta-yoz" | "lenta-tanla" | "son-yoz" | "son-tanla" | "chegirma" | "masala";

/** Foizni qulay bo‘lakdan topamiz: 50, 25, 10 yoki 1 foizdan. k: shunday bo‘laklar soni, u: bittasi, m: nechtasi kerak */
function bolak({ p, N }: Son) {
  const g = p % 50 === 0 ? 50 : p % 25 === 0 ? 25 : p % 10 === 0 ? 10 : 1;
  const k = 100 / g;
  return { g, k, u: N / k, m: p / g, x: (N * p) / 100 };
}

/* ---------- Rasmlar ---------- */

const katak = (p: number): Visual => ({ t: "katak", eni: 10, boyi: 10, boya: p, bolik: true });
const doira = ({ n, d }: Son): Visual => ({ t: "kasr", shakl: d > 12 ? "lenta" : "doira", bor: [{ d, n }] });
/** Butun lenta — 100%. ochiq: bitta bo‘lakdagi son yozilgan */
function lenta(s: Son, ochiq = false): Visual {
  const { g, k, u, m } = bolak(s);
  if (k === 100) return katak(s.p);
  return {
    t: "lenta",
    ustida: `${s.N} — 100%`,
    qism: Array.from({ length: k }, (_, i) => (i < m ? { yozuv: ochiq ? String(u) : "?", rang: 2 } : { rang: 1 })),
    ostida: k > 4 ? [`${g}%`] : Array(k).fill(`${g}%`),
  };
}

/* ---------- Yechim ---------- */

const KATAK_YORDAM = "To‘la ustun yo‘q bo‘lsa, 0 yoz.";
function qadamlar(s: Son): Step[] {
  const { t, p, N, n, d } = s;
  if (t === "oqi") {
    const [ustun, dona] = [Math.floor(p / 10), p % 10];
    const v = katak(p);
    return [
      qadam("to‘la ustunlar", "Bitta ustunda 10 ta katak. Nechta to‘la ustun bo‘yalgan?", ustun, KATAK_YORDAM, v),
      ...(dona ? [qadam("qolgan kataklar", "Yana nechta katak bo‘yalgan?", dona, "Oxirgi, to‘lmagan ustundagi kataklarni sana.", v)] : []),
      qadam("foizni yozish", "100 ta katakdan nechtasi bo‘yalgan? Bu — foiz.", p, `Ustunlarda ${ustun * 10} ta katak. ${dona ? `Yana ${dona} tasini qo‘sh.` : "Foiz ham shuncha."}`, v, dona ? [ustun * 10, "+", dona, "=", "□"] : [ustun, "·", 10, "=", "□"]),
    ];
  }
  if (t === "kasr") {
    const [v, bitta] = [doira(s), 100 / d];
    return [
      qadam("bitta bo‘lakni topish", `100% ni ${d} ta bo‘lakka bo‘l. Bittasi necha foiz?`, bitta, bolYordam(100, d), v, [100, ":", d, "=", "□"]),
      qadam("hamma bo‘laklar", n === 1 ? `Bizda bitta shunday bo‘lak bor. U necha foiz?` : `Bitta bo‘lak ${bitta}%. ${n} ta bo‘lak necha foiz?`, p, n === 1 ? `100 ni ${d} ga bo‘lganda chiqqan son.` : kopYordam(bitta, n), v, [bitta, "·", n, "=", "□"]),
    ];
  }
  const { g, k, u, m, x } = bolak(s);
  const v = lenta(s);
  const list = [
    qadam("nechta bo‘lak", `Butun — 100%. 100 ichida nechta ${g} bor?`, k, g === 1 ? "Bir foiz — yuzdan bir." : `${g} tadan sana: ${g}, ${2 * g}${g === 10 ? ", 30" : ""}. 100 ga yetguncha.`, v, [100, ":", g, "=", "□"]),
    qadam(`${g} foizini topish`, `${g} foizini topamiz. ${N} ni ${k} ga bo‘l. Nechta?`, u, g === 1 ? "Oxiridagi ikkita nolni olib tashla." : bolYordam(N, k), v, [N, ":", k, "=", "□"]),
    ...(m > 1 ? [qadam("kerakli foizni topish", `${p}% ichida ${m} ta ${g}% bor. ${u} · ${m} nechta?`, x, kopYordam(u, m), lenta(s, true), [u, "·", m, "=", "□"])] : []),
  ];
  return t === "qismi" ? list : [...list, qadam("yangi narxni topish", `Narx ${x} taga kamaydi. ${N} − ${x} nechta?`, N - x, `${N} dan ${x} ni ol.`, lenta(s, true), [N, "−", x, "=", "□"])];
}

function xatolar(s: Son): Mistake[] {
  const { t, p, N, n, d } = s;
  const q = qadamlar(s);
  const oxiri = q.at(-1)!;
  if (t === "oqi") {
    const v = katak(p);
    const [ustun, dona] = [Math.floor(p / 10), p % 10];
    const joy = (son: number) => ifoda([son, "%"], [0]);
    return [
      xato("qolganini-topgan", 100 - p, "Bu bo‘yalmagan qismi.", "Bizdan bo‘yalgan qismi so‘ralyapti. Faqat tilla rangli kataklarni sanaymiz.", joy(100 - p), v, q[0]),
      xato("ustun-bitta", ustun + dona, "Bitta ustunda 10 ta katak bor.", `Sen ustunni bitta deb sanabsan. ${ustun} ta ustunda ${ustun * 10} ta katak bor.`, joy(ustun + dona), v, oxiri),
      ...[p + 1, p - 1].map((son) => xato("bir-farq", son, "Javobing juda yaqin!", "Bitta katakka adashibsan. Oxirgi ustunni qaytadan sanaymiz.", joy(son), v, q.at(dona ? 1 : 0)!)),
    ];
  }
  if (t === "kasr") {
    const v = doira(s);
    const joy = (son: number) => ifoda([kasr(n, d), "=", son, "%"], [2]);
    return [
      xato("maxrajni-yozgan", d, "Maxraj foiz emas.", `Maxraj ${d} — butun nechta bo‘lakka bo‘lingani. Foizda butun 100 ta bo‘lak.`, joy(d), v, q[0]),
      ...(n > 1 ? [xato("birinchi-qadamda-qolgan", 100 / d, "Bu faqat bitta bo‘lagi.", `Bitta bo‘lak ${100 / d}%. Bizda esa ${n} ta bo‘lak bor.`, joy(100 / d), v, oxiri)] : []),
      xato("qolganini-topgan", 100 - p, "Bu bo‘yalmagan qismi.", `Bizga ${kasr(n, d)} kerak. Bu ${d} ta bo‘lakdan ${n} tasi.`, joy(100 - p), v, q[0]),
    ];
  }
  const { g, k, u, m, x } = bolak(s);
  const v = lenta(s, true);
  const chegirma = t === "chegirma";
  const joy = (son: number, glow = [4]) => (chegirma ? ifoda([N, "−", N, "·", `${p}%`, "=", son], [6]) : ifoda([N, "·", `${p}%`, "=", son], glow));
  return [
    xato("foizni-ayirgan", N - p, `${p}% — bu ${p} ta emas.`, `Foiz — butunning yuzdan biri. Butun — ${N}. Avval uning ${p} foizini topamiz.`, joy(N - p, [2]), v, q[0]),
    ...(chegirma
      ? [
          xato("chegirmaning-ozi", x, "Bu faqat arzonlashgani.", `Narx ${x} taga kamaydi. Endi qancha turishini topamiz: ${N} dan ${x} ni ayiramiz.`, joy(x), v, oxiri),
          xato("teskari-amal", N + x, "Narx kamayadi, oshmaydi.", `Arzonlashdi degani — narxdan ${x} olinadi.`, joy(N + x), v, oxiri),
        ]
      : [
          xato("foizning-ozi", p, "Bu foizning o‘zi.", `${p}% — 100 tadan ${p} tasi degani. Bizda esa butun ${N} ta.`, joy(p), v, q[0]),
          ...(m > 1 ? [xato("birinchi-qadamda-qolgan", u, `Bu faqat ${g} foizi.`, `Bizga ${p}% kerak. Unda shunday bo‘lakdan ${m} ta bor.`, joy(u), v, oxiri)] : []),
          xato("qolganini-topgan", N - x, "Bu qolgan qismi.", `${N} dan ${p} foizini olib tashlabsan. Bizga esa shu ${p} foizning o‘zi kerak.`, joy(N - x), v, q[k === 100 ? 1 : 0]),
        ]),
  ];
}

/* ---------- Mavzu ---------- */

const MASALA = [
  ({ N, p }: Son) => `Maktabda ${N} ta bola o‘qiydi. Ularning ${p} foizi sportchi. Nechta sportchi bor?`,
  ({ N, p }: Son) => `Kitobda ${N} bet bor. Madina ${p} foizini o‘qidi. Necha bet o‘qidi?`,
  ({ N, p }: Son) => `Bog‘da ${N} ta daraxt bor. ${p} foizi olma daraxti. Nechta olma daraxti bor?`,
];
const NARSA = ["Kurtka", "Velosiped", "Sumka", "Poyabzal"];

const BOSH = { p: 0, N: 100, n: 1, d: 100 };
const oqi = (r: Rng): Son => ({ ...BOSH, t: "oqi", p: top(() => int(r, 11, 98), (p) => p !== 50) });
const kasrli = (r: Rng, maxrajlar: readonly number[], qisqa = false): Son => {
  const { n, d } = top(() => ((d: number) => ({ d, n: int(r, 1, d - 1) }))(pick(r, maxrajlar)), (s) => !qisqa || gcd(s.n, s.d) === 1);
  return { ...BOSH, t: "kasr", n, d, p: (100 * n) / d };
};
const qismi = (r: Rng, foizlar: readonly number[], eng: number, t: Tur = "qismi"): Son => {
  const p = pick(r, foizlar);
  const { k } = bolak({ ...BOSH, t, p });
  return top(() => ({ ...BOSH, t, p, N: k * int(r, 1, Math.floor(eng / k)) }), (s) => s.N > s.p / 5 && s.N !== 100 && s.N >= 2 * k && s.N >= 20);
};
const OSON = [50, 25, 10];
const ORTA = [10, 20, 25, 30, 40, 50, 75];
const HAMMASI = [10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90];
const MAYDA = [1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 15];

export default mavzu<Form, Son>({
  id: "percent",
  grade: 5,
  order: 5,
  title: "Foiz",
  uyda: "Do‘kondagi chegirmani hisoblang. Avval narxning 10 foizini toping, keyin kerakligicha ko‘paytiring.",
  sign: "25%",
  maslahat: "Foiz — yuzdan bir. Butun doim 100%.",
  mistakeNames: {
    "qolganini-topgan": "So‘ralgan qismi o‘rniga qolganini topadi",
    "ustun-bitta": "10 ta katakli ustunni bitta deb sanaydi",
    "bir-farq": "Sanashda bitta katakka adashadi",
    "maxrajni-yozgan": "Kasrning maxrajini foiz deb yozadi",
    "birinchi-qadamda-qolgan": "Bitta bo‘lakni topib, to‘xtab qoladi",
    "foizni-ayirgan": "Foizni oddiy son deb ayiradi",
    "foizning-ozi": "Foizning o‘zini javob deb yozadi",
    "chegirmaning-ozi": "Yangi narx o‘rniga chegirmani yozadi",
    "teskari-amal": "Arzonlashganda ayirish o‘rniga qo‘shadi",
  },
  lesson: [
    { title: "Foiz nima?", text: "100 ta katak bor. Bitta katak — 1 foiz. 30 tasi bo‘yalgan.", visual: katak(30), label: "30/100 = 30%" },
    { title: "Butun — 100%", text: "Yarmi — 50%. Chorak qismi — 25%.", visual: { t: "kasr", shakl: "doira", bor: [{ d: 2, n: 1, yozuv: "50%" }, { d: 4, n: 1, yozuv: "25%" }] }, label: "1/2 = 50%, 1/4 = 25%" },
    { title: "10 foizini topamiz", text: "10% — o‘ndan bir. 80 ni 10 ta teng bo‘lakka bo‘lamiz.", visual: lenta({ ...BOSH, t: "qismi", p: 10, N: 80 }, true), label: "80 : 10 = 8" },
    { title: "Endi 30 foizi", text: "30% — bu 3 ta 10%. Demak, 3 marta 8.", visual: lenta({ ...BOSH, t: "qismi", p: 30, N: 80 }, true), label: "8 · 3 = 24" },
    { text: "Endi o‘zing! Necha foizi bo‘yalgan?", visual: katak(46), ask: { answer: "46", expr: ["□", "%"], hint: "4 ta to‘la ustun — 40. Yana 6 ta katak." } },
    { text: "60 ning 50 foizi nechta? 50% — yarmi.", visual: lenta({ ...BOSH, t: "qismi", p: 50, N: 60 }), ask: { answer: "30", expr: ["60", ":", "2", "=", "□"], hint: "60 ni teng ikkiga bo‘l." } },
  ],
  yasa(form, s, level, rng) {
    const { t, p, N, n, d } = s;
    const no = form === "masala" ? int(rng, 0, MASALA.length - 1) : form === "chegirma" ? int(rng, 0, NARSA.length - 1) : undefined;
    const { m, x } = bolak(s);
    const savol = `${N} ning ${p} foizi nechta?`;
    const misoli = misol("percent", level, {
      form,
      no,
      ...(t === "oqi" && { id: `${p}%` }),
      shape: t + ((t === "kasr" ? n : t === "oqi" ? 1 : m) > 1 ? "kop" : ""),
      prompt: {
        "katak-yoz": "Kvadratning necha foizi bo‘yalgan?",
        "katak-tanla": "Kvadratning necha foizi bo‘yalgan?",
        "doira-yoz": "Doiraning necha foizi bo‘yalgan?",
        boya: `Lentaning ${kasr(n, d)} qismini bo‘ya. Bu necha foiz?`,
        "kasr-yoz": "Bu kasr necha foizga teng?",
        "lenta-yoz": savol,
        "lenta-tanla": savol,
        "son-yoz": savol,
        "son-tanla": savol,
        chegirma: `${NARSA[no ?? 0]} ${N} ming so‘m edi. Narxi ${p} foiz arzonlashdi. Endi necha ming so‘m?`,
        masala: form === "masala" ? MASALA[no ?? 0](s) : "",
      }[form],
      equation: { oqi: ["□", "%"], kasr: [kasr(n, d), "=", "□", "%"], qismi: [N, "·", `${p}%`, "=", "□"], chegirma: [N, "−", N, "·", `${p}%`, "=", "□"] }[t],
      ...(/^(lenta|masala|chegirma)/.test(form) && { expr: ["□"] }),
      answer: String({ oqi: p, kasr: p, qismi: x, chegirma: N - x }[t]),
      steps: qadamlar(s),
      mistakes: xatolar(s),
    });
    if (form.startsWith("katak")) misoli.visual = katak(p);
    if (form === "doira-yoz") misoli.visual = doira(s);
    if (form.startsWith("lenta")) misoli.visual = lenta(s);
    if (form === "boya") {
      misoli.visual = { t: "kasr", shakl: "lenta", bor: [{ d, n: 0 }] };
      misoli.interact = { t: "boya", shakl: "lenta", d, n: 0, yozuv: "foiz" };
      misoli.action = "Butun lenta — 100%.";
    }
    if (form.endsWith("tanla")) misoli.choices = variantlar(rng, misoli, [Number(misoli.answer) + 10, Number(misoli.answer) + 5]);
    return misoli;
  },
  darajalar: [
    { turlar: ["katak-yoz", "doira-yoz", "boya"], son: (r, f) => (f === "katak-yoz" ? oqi(r) : f === "boya" ? kasrli(r, [4, 5, 10]) : kasrli(r, [2, 4, 5, 10])) },
    { turlar: ["katak-yoz", "katak-tanla", "doira-yoz"], son: (r, f) => (f === "doira-yoz" ? kasrli(r, [4, 5, 10]) : oqi(r)) },
    { turlar: ["lenta-yoz", "katak-tanla", "lenta-yoz"], son: (r, f) => (f === "katak-tanla" ? oqi(r) : qismi(r, OSON, 90)) },
    { turlar: ["lenta-yoz", "lenta-tanla"], son: (r) => qismi(r, ORTA, 100) },
    { turlar: ["lenta-yoz", "lenta-tanla", "kasr-yoz"], son: (r, f) => (f === "kasr-yoz" ? kasrli(r, [2, 4, 5, 10, 20], true) : qismi(r, HAMMASI, 160)) },
    { turlar: ["lenta-yoz", "kasr-yoz", "lenta-tanla"], son: (r, f) => (f === "kasr-yoz" ? kasrli(r, [4, 5, 10, 20, 25, 50], true) : qismi(r, HAMMASI, 300)) },
    { turlar: ["son-yoz", "kasr-yoz", "son-tanla"], son: (r, f) => (f === "kasr-yoz" ? kasrli(r, [4, 5, 10, 20, 25, 50], true) : qismi(r, HAMMASI, 200)) },
    { turlar: ["son-yoz", "chegirma", "son-tanla"], son: (r, f) => (f === "chegirma" ? qismi(r, ORTA, 200, "chegirma") : qismi(r, [...HAMMASI, ...MAYDA], 600)) },
    { turlar: ["masala", "chegirma"], son: (r, f) => (f === "chegirma" ? qismi(r, ORTA, 300, "chegirma") : qismi(r, HAMMASI, 400)) },
    { turlar: ["masala", "chegirma", "son-yoz", "kasr-yoz"], son: (r, f) => (f === "chegirma" ? qismi(r, HAMMASI, 500, "chegirma") : f === "kasr-yoz" ? kasrli(r, [20, 25, 50], true) : qismi(r, [...HAMMASI, ...MAYDA], 900)) },
  ],
  birga: [["katak-yoz", { ...BOSH, t: "oqi", p: 35 }], ["doira-yoz", { ...BOSH, t: "kasr", n: 3, d: 4, p: 75 }], ["lenta-yoz", { ...BOSH, t: "qismi", p: 20, N: 50 }]],
  oson(p, r) {
    const kop = p.shape.endsWith("kop");
    const t = p.shape.replace("kop", "") as Tur;
    if (t === "oqi") return ["katak-yoz", oqi(r)];
    if (t === "kasr") return ["doira-yoz", top(() => kasrli(r, [2, 4, 5, 10]), (s) => s.n > 1 === kop)];
    const foizlar = kop ? [20, 30, 75] : OSON;
    return t === "qismi" ? ["lenta-yoz", qismi(r, foizlar, 80)] : ["chegirma", qismi(r, foizlar, 80, "chegirma")];
  },
});
