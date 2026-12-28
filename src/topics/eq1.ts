import { bolYordam, ifoda, kopYordam, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int, pick } from "@/lib/rng";
import type { LentaQismi, Mistake, Rng, Step, Visual } from "@/lib/types";

/** x qayerda turibdi va qaysi amal bilan bog‘langan */
type Tur = "x+a" | "a+x" | "x−a" | "a−x" | "x·a" | "x:a";
interface Son {
  t: Tur;
  x: number;
  a: number;
}
type Form = "tarozi-yoz" | "tarozi-tanla" | "olib" | "lenta-yoz" | "oq-yoz" | "son-yoz" | "son-tanla" | "masala";

/** Tenglamaning o‘ng tomoni */
const natija = ({ t, x, a }: Son) => ({ "x+a": x + a, "a+x": a + x, "x−a": x - a, "a−x": a - x, "x·a": x * a, "x:a": x / a })[t];
const tenglama = (s: Son, x: string | number): (string | number)[] => {
  const [chap, op, ong] = [...s.t];
  const son = (k: string) => (k === "x" ? x : s.a);
  return [son(chap), op, son(ong), "=", natija(s)];
};

const kichikmi = (s: Son) => (s.t === "x·a" ? s.a <= 3 && natija(s) <= 20 : (s.t === "x+a" || s.t === "a+x") && natija(s) <= 20);
function tarozi(s: Son, yechilgan = false): Visual {
  const ong = natija(s);
  if (s.t === "x·a") return { t: "tarozi", quti: s.a, chap: 0, ong, ...(yechilgan && { guruh: s.a }) };
  return { t: "tarozi", quti: 1, chap: s.a, ong, ...(yechilgan && { xiraChap: s.a, xiraOng: s.a }) };
}
function lenta(s: Son): Visual {
  const { t, x, a } = s;
  const c = natija(s);
  const butun = t === "x−a" || t === "x:a" ? x : t === "a−x" ? a : c;
  const bolak = (yozuv: string | number, n: number, rang?: 1 | 2): LentaQismi => ({ yozuv: String(yozuv), en: Math.max(n, butun * 0.24), rang });
  const teng = (yozuv: string | number) => Array.from({ length: a }, (_, i) => ({ yozuv: String(yozuv), rang: (i % 2 ? 2 : 1) as 1 | 2 }));
  const qism = { "x+a": [bolak("x", x), bolak(a, a, 2)], "a+x": [bolak(a, a, 2), bolak("x", x)], "x−a": [bolak(a, a, 2), bolak(c, c)], "a−x": [bolak("x", x), bolak(c, c)], "x·a": teng("x"), "x:a": teng(c) }[t];
  return { t: "lenta", ustida: t === "x−a" || t === "x:a" ? "x" : String(butun), qism };
}
const rasm = (s: Son, yechilgan = false) => (kichikmi(s) ? tarozi(s, yechilgan) : lenta(s));

const MASALA: Record<Tur, ((s: Son) => string)[]> = {
  "x+a": [
    (s) => `Nodirda sharlar bor edi. Yana ${s.a} ta oldi, ${natija(s)} ta bo‘ldi. Boshida nechta edi?`,
    (s) => `Tokchada kitoblar bor edi. Yana ${s.a} ta qo‘yildi, ${natija(s)} ta bo‘ldi. Boshida nechta edi?`,
  ],
  "a+x": [
    (s) => `Zumradda ${s.a} ta marka bor edi. Buvisi yana berdi, ${natija(s)} ta bo‘ldi. Buvisi nechta bergan?`,
    (s) => `Hovlida ${s.a} ta tovuq bor edi. Yana olib kelishdi, ${natija(s)} ta bo‘ldi. Nechta olib kelishgan?`,
  ],
  "x−a": [
    (s) => `Savatda olmalar bor edi. ${s.a} tasini yedik, ${natija(s)} tasi qoldi. Boshida nechta edi?`,
    (s) => `Avtobusdan ${s.a} kishi tushdi, ${natija(s)} kishi qoldi. Oldin necha kishi bor edi?`,
  ],
  "a−x": [
    (s) => `${s.a} ta konfet bor edi. Mehmonlar yeyishdi, ${natija(s)} tasi qoldi. Nechtasini yeyishgan?`,
    (s) => `Daraxtda ${s.a} ta qush bor edi. Bir qismi uchib ketdi, ${natija(s)} tasi qoldi. Nechtasi uchgan?`,
  ],
  "x·a": [
    (s) => `${s.a} ta qutida bir xil sonda qalam bor. Jami ${natija(s)} ta. Bitta qutida nechta qalam?`,
    (s) => `${s.a} ta bir xil daftar ${natija(s)} so‘m turadi. Bitta daftar necha so‘m?`,
  ],
  "x:a": [
    (s) => `Konfetlarni ${s.a} ta bolaga teng bo‘ldik. Har biriga ${natija(s)} tadan tegdi. Jami nechta konfet edi?`,
    (s) => `Lentani ${s.a} ta teng bo‘lakka kesdik. Har biri ${natija(s)} sm chiqdi. Lenta necha sm edi?`,
  ],
};

function qadamlar(s: Son): Step[] {
  const { t, x, a } = s;
  const c = natija(s);
  const oldin = rasm(s);
  const keyin = rasm(s, true);
  const ol = `${c} dan ${a} ni ol.`;
  switch (t) {
    case "x+a":
    case "a+x":
      return [
        qadam("ortiqchasini ko‘rish", kichikmi(s) ? "Qutining yonida nechta shar turibdi?" : "x ga qaysi son qo‘shilgan?", a, `Tenglamaga qara: ${tenglama(s, "x").join(" ")}.`, oldin),
        qadam("teskari amal", `${kichikmi(s) ? `Ikkala tomondan ${a} tadan olamiz` : `Qo‘shilgan ${a} ni ayiramiz`}. ${c} − ${a} nechta?`, x, ol, keyin, [c, "−", a, "=", "□"]),
      ];
    case "x−a":
      return [
        qadam("olinganini ko‘rish", "x dan qaysi son ayirilgan?", a, `Tenglamaga qara: ${tenglama(s, "x").join(" ")}.`, oldin),
        qadam("teskari amal", `Olingan ${a} ni qaytaramiz. ${c} + ${a} nechta?`, x, `${c} ga ${a} ni qo‘sh.`, keyin, [c, "+", a, "=", "□"]),
      ];
    case "a−x":
      return [
        qadam("qolganini ko‘rish", `${a} dan x ni oldik. Nechta qoldi?`, c, `Tenglamaga qara: ${tenglama(s, "x").join(" ")}.`, oldin),
        qadam("teskari amal", `Butundan qolganini ayiramiz. ${a} − ${c} nechta?`, x, `${a} dan ${c} ni ol.`, keyin, [a, "−", c, "=", "□"]),
      ];
    case "x·a":
      return [
        qadam("nechta teng bo‘lak", "Nechta bir xil x bor?", a, `Tenglamaga qara: ${tenglama(s, "x").join(" ")}.`, oldin),
        qadam("teskari amal", `${c} ni ${a} ta x ga teng bo‘lamiz. ${c} : ${a} nechta?`, x, bolYordam(c, a), keyin, [c, ":", a, "=", "□"]),
      ];
    case "x:a":
      return [
        qadam("bitta bo‘lakni ko‘rish", `x ni ${a} ta teng bo‘lakka bo‘ldik. Bitta bo‘lakda nechta?`, c, `Tenglamaga qara: ${tenglama(s, "x").join(" ")}.`, oldin),
        qadam("teskari amal", `${a} ta bo‘lakda ${c} tadan. ${c} · ${a} nechta?`, x, kopYordam(c, a), keyin, [c, "·", a, "=", "□"]),
      ];
  }
}

function xatolar(s: Son): Mistake[] {
  const { t, x, a } = s;
  const c = natija(s);
  const [birinchi, ikkinchi] = qadamlar(s);
  const joy = t[0] === "x" ? 0 : 2;
  const teng = (v: number, glow = [joy]) => ifoda(tenglama(s, v), glow);
  const list: Mistake[] = [];
  const teskari = (v: number, title: string, why: string) => v > 0 && Number.isInteger(v) && list.push(xato("teskari-amal", v, title, why, teng(v), rasm(s, true), ikkinchi));
  if (t === "x+a" || t === "a+x")
    teskari(
      c + a,
      "Ayirish o‘rniga qo‘shibmiz.",
      kichikmi(s) ? `Sirli quti va ${a} ta shar ${c} ta sharga teng. Ikkala tomondan ${a} tadan shar olamiz. Qutida nechta qoldi?` : `x ga ${a} qo‘shilganda ${c} bo‘ldi. x ni topish uchun ${a} ni qaytarib olamiz.`,
    );
  if (t === "x−a") teskari(c - a, "Qo‘shish o‘rniga ayiribmiz.", `x dan ${a} ni olganda ${c} qoldi. Olinganini qaytarib qo‘shamiz.`);
  if (t === "a−x") teskari(a + c, "Ayirish o‘rniga qo‘shibmiz.", `Boshida ${a} ta edi. x undan ko‘p bo‘lolmaydi. ${a} dan qolgan ${c} ni ayiramiz.`);
  if (t === "x·a") teskari(c * a, "Bo‘lish o‘rniga ko‘paytiribmiz.", `${a} ta x birga ${c} ga teng. Bitta x ni topish uchun ${c} ni ${a} ga bo‘lamiz.`);
  if (t === "x:a") teskari(c / a, "Ko‘paytirish o‘rniga bo‘libmiz.", `x ning bitta bo‘lagi ${c} ga teng. Bo‘laklar ${a} ta. Hammasini yig‘amiz.`);
  if (t === "x·a") list.push(xato("boshqa-amal", c - a, "Bu yerda qo‘shish emas, ko‘paytirish.", `x · ${a} — bu ${a} ta bir xil x. ${c} dan ${a} ni ayirmaymiz, ${a} ga bo‘lamiz.`, teng(c - a, [1]), rasm(s, true), birinchi));
  if (t === "x:a") list.push(xato("boshqa-amal", c + a, "Bu yerda ayirish emas, bo‘lish.", `x ni ${a} ta teng bo‘lakka bo‘lganmiz. ${c} dan ${a} ta bo‘lak bor. Ko‘paytiramiz.`, teng(c + a, [1]), rasm(s, true), birinchi));
  list.push(
    xato(
      "sonni-kochirgan",
      c,
      t === "a−x" ? "Bu qolgani, x emas." : `${c} — tenglamaning o‘ng tomoni.`,
      t === "a−x" ? `${a} dan x ni olganda ${c} qoldi. Bizga olingani kerak.` : `x o‘rniga ${c} ni qo‘yib ko‘ramiz: ${tenglama(s, c).slice(0, 3).join(" ")}. Bu ${c} ga teng emas.`,
      teng(c),
      rasm(s),
      birinchi,
    ),
    xato("sonni-kochirgan", a, "Bu tenglamadagi ma’lum son.", `${a} bizga oldindan ma’lum. x esa hali topilmagan. Uni teskari amal bilan topamiz.`, teng(a), rasm(s), birinchi),
  );
  for (const v of [x + 1, x - 1])
    if (v > 0) list.push(xato("bir-farq", v, "Javobing juda yaqin!", `Amalni to‘g‘ri tanlabsan. Hisobda bittaga adashibsan. Qaytadan hisoblaymiz.`, teng(v), rasm(s, true), ikkinchi));
  return list;
}

const son = (r: Rng, turlar: readonly Tur[], eng: number, past = 1): Son => {
  const t = pick(r, turlar);
  return top(
    () => {
      if (t === "x·a") return { t, x: int(r, 2, Math.min(eng / 2, 30)), a: int(r, 2, 9) };
      if (t === "x:a") {
        const a = int(r, 2, 9);
        return { t, a, x: a * int(r, 2, Math.min(eng / 4, 20)) };
      }
      return { t, x: int(r, past, eng), a: int(r, past, eng) };
    },
    (s) => {
      const c = natija(s);
      return c > 0 && Math.max(s.x, s.a, c) <= eng && s.x !== s.a && (s.t !== "x·a" || eng > 20 || s.a <= 3) && ((s.t !== "x−a" && s.t !== "a−x") || c > 1);
    },
  );
};
const QOSHISH: Tur[] = ["x+a", "a+x"];
const HAMMASI: Tur[] = ["x+a", "a+x", "x−a", "a−x", "x·a", "x:a"];

export default mavzu<Form, Son>({
  id: "eq1",
  grade: 3,
  order: 5,
  title: "Sodda tenglama",
  uyda: "Qo‘lingizga bir nechta yong‘oq yashiring. “Yana 3 ta qo‘shsam, 8 ta bo‘ladi” deng. Nechta yashirganingizni topsin.",
  sign: "x + 5 = 12",
  maslahat: "Tarozi teng tursin: ikkala tomonga bir xil ish qilamiz.",
  mistakeNames: {
    "teskari-amal": "Teskari amal o‘rniga shu amalning o‘zini bajaradi",
    "boshqa-amal": "Ko‘paytirishni qo‘shish, bo‘lishni ayirish deb o‘ylaydi",
    "sonni-kochirgan": "Tenglamadagi tayyor sonni yozadi",
    "bir-farq": "Amali to‘g‘ri, hisobda bittaga adashadi",
  },
  lesson: [
    { title: "Sirli quti", text: "Qutida nechta shar borligini bilmaymiz. Uni x deb ataymiz.", visual: { t: "tarozi", quti: 1, chap: 3, ong: 8 }, label: "x + 3 = 8" },
    { title: "Ikkala tomondan 3 tadan olamiz", text: "Tarozi baribir teng turadi. Chapda yolg‘iz quti qoldi.", visual: { t: "tarozi", quti: 1, chap: 3, ong: 8, xiraChap: 3, xiraOng: 3 }, label: "x = 8 − 3 = 5" },
    { title: "Tekshirib ko‘ramiz", text: "x o‘rniga 5 ni qo‘yamiz. 5 + 3 = 8. To‘g‘ri chiqdi!", visual: ifoda([5, "+", 3, "=", 8], [0]), label: "x = 5" },
    { title: "Bir xil qutilar", text: "3 ta quti 12 ta sharga teng. Sharlarni qutilarga teng bo‘lamiz.", visual: { t: "tarozi", quti: 3, chap: 0, ong: 12, guruh: 3 }, label: "x · 3 = 12, x = 4" },
    { text: "x + 4 = 9. Ikkala tomondan 4 tadan oldik. Nechta qoldi?", visual: { t: "tarozi", quti: 1, chap: 4, ong: 9, xiraChap: 4, xiraOng: 4 }, ask: { answer: "5", expr: ["9", "−", "4", "=", "□"], hint: "O‘ng tomonda yorqin turgan sharlarni sana." } },
    { text: "x · 2 = 12. 12 ta sharni 2 ta qutiga teng bo‘l. x nechta?", visual: { t: "tarozi", quti: 2, chap: 0, ong: 12, guruh: 2 }, ask: { answer: "6", expr: ["12", ":", "2", "=", "□"], hint: "Bitta qutining ro‘parasidagi sharlarni sana." } },
  ],
  yasa(form, s, level, rng) {
    const { t, x, a } = s;
    const c = natija(s);
    const no = form === "masala" ? int(rng, 0, MASALA[t].length - 1) : undefined;
    const yozuv = tenglama(s, "x").join(" ");
    const quti = t === "x·a" ? `${a} ta bir xil quti ${c} ta sharga teng. Bitta qutida nechta shar bor?` : `Sirli quti va ${a} ta shar ${c} ta sharga teng. Qutida nechta shar bor?`;
    const p = misol("eq1", level, {
      form,
      no,
      shape: t,
      prompt: {
        "tarozi-yoz": quti,
        "tarozi-tanla": quti,
        olib: "Quti yolg‘iz qolguncha sharlardan ol. Quti nechta sharga teng?",
        "lenta-yoz": `${yozuv}. Lentaga qara. x nechta?`,
        "oq-yoz": `${yozuv}. ${c} dan ${a} ta ${t === "x−a" ? "oldinga" : "orqaga"} sakradik. x nechta?`,
        "son-yoz": "x o‘rniga qaysi son mos?",
        "son-tanla": "x o‘rniga qaysi son mos?",
        masala: no === undefined ? "" : MASALA[t][no](s),
      }[form],
      equation: tenglama(s, "□"),
      expr: form === "masala" ? ["□"] : ["x", "=", "□"],
      answer: String(x),
      steps: qadamlar(s),
      mistakes: xatolar(s),
    });
    if (form.startsWith("tarozi")) p.visual = tarozi(s);
    if (form === "olib") {
      p.visual = tarozi(s);
      p.interact = { t: "olib", chap: a, ong: c };
      p.action = "Ikkala tomondan teng olinadi, tarozi buzilmaydi.";
    }
    if (form === "lenta-yoz") p.visual = lenta(s);
    if (form === "oq-yoz") p.visual = { t: "line", from: 0, to: Math.max(c, x) + 2, start: c, hops: [t === "x−a" ? a : -a], labels: "tens", qadam: 1, belgi: Math.max(c, x) > 30 ? 10 : 5 };
    if (form.startsWith("son")) p.visual = ifoda(tenglama(s, "x"));
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [x + 2, x + 10]);
    return p;
  },
  darajalar: [
    { turlar: ["tarozi-yoz", "olib"], son: (r) => son(r, ["x+a"], 13) },
    { turlar: ["olib", "tarozi-yoz", "tarozi-tanla"], son: (r) => son(r, ["x+a"], 18, 2) },
    { turlar: ["tarozi-yoz", "tarozi-tanla", "olib"], son: (r, f) => son(r, f === "olib" ? ["x+a"] : ["x·a", "x·a", "a+x"], 20, 3) },
    { turlar: ["lenta-yoz", "oq-yoz"], son: (r) => son(r, ["x+a", "x−a"], 30, 3) },
    { turlar: ["lenta-yoz", "oq-yoz", "lenta-yoz"], son: (r, f) => son(r, f === "oq-yoz" ? ["x+a", "x−a"] : ["a−x", "x−a", "x·a"], 40, 4) },
    { turlar: ["lenta-yoz"], son: (r) => son(r, ["x·a", "x:a", "a−x", "a+x"], 60, 6) },
    { turlar: ["son-yoz", "son-tanla"], son: (r) => son(r, [...QOSHISH, "x−a", "x·a"], 70, 5) },
    { turlar: ["son-yoz", "son-tanla", "son-yoz"], son: (r) => son(r, HAMMASI, 100, 8) },
    { turlar: ["masala", "son-yoz"], son: (r) => son(r, HAMMASI, 100, 8) },
    { turlar: ["masala", "son-yoz", "lenta-yoz", "son-tanla"], son: (r) => son(r, HAMMASI, 200, 15) },
  ],
  birga: [["tarozi-yoz", { t: "x+a", x: 6, a: 4 }], ["tarozi-yoz", { t: "x·a", x: 5, a: 3 }], ["son-yoz", { t: "x−a", x: 14, a: 5 }]],
  oson: (p, r) => [["x+a", "a+x", "x·a"].includes(p.shape) ? "tarozi-yoz" : "lenta-yoz", son(r, [p.shape as Tur], 15, 2)],
});
