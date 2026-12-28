import { ifoda, kasr, KASR_YORDAM, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int, pick } from "@/lib/rng";
import type { LentaQismi, Mistake, Rng, Shakl, Step, Visual } from "@/lib/types";

/** ajrat: 7/3 = 2 1/3. yig: 2 1/3 = 7/3. Qolgani: maxraji bir xil aralash sonlar */
type Tur = "ajrat" | "yig" | "+" | "−";
interface Son {
  t: Tur;
  w: number;
  n: number;
  d: number;
  w2: number;
  n2: number;
}
type Form = "doira-yoz" | "doira-tanla" | "lenta-yoz" | "oq-yoz" | "sakra" | "son-yoz" | "son-tanla" | "masala";

const aralash = (w: number, n: number, d: number) => `${w} ${kasr(n, d)}`;
const bir = ({ w, n, d }: Son) => aralash(w, n, d);
const ikki = ({ w2, n2, d }: Son) => aralash(w2, n2, d);
const jami = ({ w, n, d }: Son) => w * d + n;

/** Yig‘indi yoki ayirma: butuni W, surati f. o‘tdi: suratlar yig‘indisidan yana bitta butun chiqdi */
function natija({ t, w, n, d, w2, n2 }: Son) {
  const surat = t === "−" ? n - n2 : n + n2;
  const butun = t === "−" ? w - w2 : w + w2;
  const otdi = surat > d;
  return { butun, surat, otdi, W: butun + (otdi ? 1 : 0), f: surat - (otdi ? d : 0) };
}
const javobi = (s: Son) => (s.t === "ajrat" ? bir(s) : s.t === "yig" ? kasr(jami(s), s.d) : aralash(natija(s).W, natija(s).f, s.d));
const chap = (s: Son): (string | number)[] => (s.t === "ajrat" ? [kasr(jami(s), s.d)] : s.t === "yig" ? [bir(s)] : [bir(s), s.t, ikki(s)]);

/* ---------- Rasmlar ---------- */

const doiralar = ({ w, n, d }: Son): Visual => ({ t: "kasr", shakl: "doira", bor: [...Array.from({ length: w }, () => ({ d, n: d })), { d, n }] });
/** maydali: butunlar ham bo‘laklar bilan yozilgan, 1 o‘rniga 3/3 */
function lenta(s: Son, maydali = false): Visual {
  const { t, w, n, d, w2, n2 } = s;
  const butun = (soni: number, rang: 1 | 2, xiraDan = soni): LentaQismi[] => Array.from({ length: soni }, (_, i) => ({ yozuv: maydali ? kasr(d, d) : "1", rang, ...(i >= xiraDan && { xira: true }) }));
  const qismi = (surat: number, rang: 1 | 2): LentaQismi => ({ yozuv: kasr(surat, d), en: 0.72, rang });
  // Butunlar ko‘p bo‘lsa, bittalab sig‘maydi: hammasi bitta bo‘lakda
  const birga = (soni: number, rang: 1 | 2): LentaQismi => ({ yozuv: String(soni), en: 1.6, rang });
  if (t === "+") return { t: "lenta", ustida: "?", qism: w + w2 > 6 ? [birga(w, 1), qismi(n, 1), birga(w2, 2), qismi(n2, 2)] : [...butun(w, 1), qismi(n, 1), ...butun(w2, 2), qismi(n2, 2)] };
  if (t === "−") return { t: "lenta", ustida: bir(s), qism: w > 5 ? [{ yozuv: "?", en: 1.4 }, { yozuv: ikki(s), rang: 2 }] : [...butun(w, 1, w - w2), qismi(n, 1)] };
  return { t: "lenta", ustida: t === "ajrat" ? kasr(jami(s), d) : kasr("?", d), qism: w > 7 ? [{ yozuv: `${w} butun`, en: 2.4, rang: 1 }, qismi(n, 2)] : [...butun(w, 1), qismi(n, 2)] };
}
const rasm = (s: Son, maydali = false) => (s.w <= 5 && s.t !== "+" && s.t !== "−" ? doiralar(s) : lenta(s, maydali));

/* ---------- Yechim va xatolar ---------- */

function qadamlar(s: Son): Step[] {
  const { t, w, n, d, w2, n2 } = s;
  const N = jami(s);
  const v = rasm(s, true);
  const teng = [...chap(s), "=", "□"];
  if (t === "ajrat")
    return [
      qadam("butunlarni topish", `Bitta butun — ${d} ta bo‘lak. ${N} ta bo‘lakdan nechta butun chiqadi?`, w, `${d} tadan ajratib bor. Oxirida ${d} tadan kam bo‘lak qoladi.`, v),
      qadam("qolgan bo‘laklar", `Butunlarga ${w * d} ta bo‘lak ketdi. Yana nechta bo‘lak qoldi?`, n, `${N} dan ${w * d} ni ol.`, v, [N, "−", w * d, "=", "□"]),
      qadam("aralash sonni yozish", `Butuni ${w}, qolgani ${kasr(n, d)}. Aralash sonni yoz.`, bir(s), "Avval butun son, yonida kasr qismi.", v, teng),
    ];
  if (t === "yig")
    return [
      qadam("butunlarni maydalash", `Bitta butun — ${d} ta bo‘lak. ${w} ta butunda nechta bo‘lak?`, w * d, `Har butunda ${d} tadan. ${w} · ${d} ni hisobla.`, v, [w, "·", d, "=", "□"]),
      qadam("bo‘laklarni qo‘shish", `Yonida yana ${n} ta bo‘lak bor. Jami nechta bo‘lak?`, N, `${w * d} ga ${n} ni qo‘sh.`, v, [w * d, "+", n, "=", "□"]),
      qadam("kasrni yozish", `Surat ${N}, maxraj o‘zgarmaydi. Kasrni yoz.`, kasr(N, d), KASR_YORDAM, v, teng),
    ];
  const { butun, surat, otdi, W, f } = natija(s);
  const amal = t === "+" ? "qo‘shamiz" : "ayiramiz";
  return [
    qadam("butunlar", `Avval butunlarni ${amal}. ${w} ${t} ${w2} nechta?`, butun, "Kasr qismiga hozircha tegmaymiz.", v, [w, t, w2, "=", "□"]),
    qadam("kasr qismlari", `Endi suratlarni ${amal}. ${n} ${t} ${n2} nechta?`, surat, "Maxrajlar bir xil, faqat suratlarni hisobla.", v, [n, t, n2, "=", "□"]),
    ...(otdi ? [qadam("yana bitta butun", `${surat} ta bo‘lakdan ${d} tasi bitta butun. Nechta bo‘lak qoladi?`, f, `${surat} dan ${d} ni ol.`, v, [surat, "−", d, "=", "□"])] : []),
    qadam("aralash sonni yozish", otdi ? `Butuni ${butun} + 1, kasri ${kasr(f, d)}. Aralash sonni yoz.` : `Butuni ${W}, kasri ${kasr(f, d)}. Aralash sonni yoz.`, aralash(W, f, d), otdi ? `Butunlar endi ${W} ta. Yonida kasr qismi.` : "Avval butun son, yonida kasr qismi.", v, teng),
  ];
}

function xatolar(s: Son): Mistake[] {
  const { t, w, n, d, w2, n2 } = s;
  const N = jami(s);
  const v = rasm(s, true);
  const q = qadamlar(s);
  const oxiri = q.at(-1)!;
  const joy = chap(s).length + 1;
  const teng = (x: string | number, glow = [joy]) => ifoda([...chap(s), "=", x], glow);
  const yoz = (type: string, x: string | number, title: string, why: string, redo: Step, glow?: number[]) => xato(type, x, title, why, teng(x, glow), v, redo);
  if (t === "ajrat")
    return [
      ...(w > 1 ? [yoz("butun-kam", aralash(w - 1, n + d, d), "Yana bitta butun chiqadi.", `${n + d} ta bo‘lak bitta butundan ko‘p. Undan yana ${d} tasini ajratamiz.`, q[0])] : []),
      ...(w !== n ? [yoz("orni-almashgan", aralash(n, w, d), "Butun bilan surat almashibdi.", `To‘la doiralar ${w} ta, ular oldinda turadi. Ortgan bo‘laklar ${n} ta, ular suratda.`, q[0])] : []),
      yoz("maxraj-ozgargan", aralash(w, n, N), "Maxraj o‘zgarmaydi.", `Bo‘lakning kattaligi o‘sha-o‘sha: har biri ${d} dan bir. Maxraj ${d} bo‘lib qoladi.`, oxiri),
      yoz("faqat-butun", w, "Kasr qismi qolib ketibdi.", `${w} ta butun chiqdi, lekin ${n} ta bo‘lak ortdi. Uni ham yoniga yozamiz.`, q[1]),
      yoz("kochirgan", kasr(N, d), "Bu boshidagi kasrning o‘zi.", `Bizga aralash son kerak: butuni alohida, kasri alohida. ${N} ta bo‘lakdan butunlarni ajratamiz.`, q[0]),
    ];
  if (t === "yig")
    return [
      yoz("qoshgan", kasr(w + n, d), "Butunni bo‘lakka aylantirmabmiz.", `${w} — to‘la doiralar soni. Har birida ${d} ta bo‘lak bor. Avval ${w} · ${d} ni topamiz.`, q[0]),
      yoz("faqat-kopaytirgan", kasr(w * d, d), "Yonidagi bo‘laklar qolib ketibdi.", `Butunlarda ${w * d} ta bo‘lak bor. Kasr qismidagi ${n} tasini ham qo‘shamiz.`, q[1]),
      yoz("yonma-yon", kasr(`${w}${n}`, d), "Raqamlarni yonma-yon yozib bo‘lmaydi.", `${w} — bo‘laklar emas, to‘la doiralar soni. Ularni ${d} tadan bo‘lakka kesamiz.`, q[0]),
      yoz("maxraj-ozgargan", kasr(N, w * d), "Maxraj o‘zgarmaydi.", `Suratni to‘g‘ri topibsan. Bo‘lakning kattaligi o‘sha-o‘sha: har biri ${d} dan bir.`, oxiri),
      yoz("kochirgan", bir(s), "Bu boshidagi sonning o‘zi.", `Bizga bitta kasr kerak. ${w} ta butunni ham ${d} tadan bo‘lakka kesamiz.`, q[0]),
    ];
  const { butun, surat, otdi, W, f } = natija(s);
  const plus = t === "+";
  const [tb, ts] = plus ? [w - w2, n - n2] : [w + w2, n + n2];
  return [
    ...(otdi ? [yoz("butun-kam", aralash(butun, surat, d), "Yana bitta butun chiqadi.", `${surat} ta bo‘lak bitta butundan ko‘p. Undan ${d} tasini ajratib, butunlarga qo‘shamiz.`, q[2])] : []),
    yoz("faqat-butun", W, "Kasr qismi qolib ketibdi.", `Butunlarni to‘g‘ri hisoblabsan. Endi suratlarni ham hisoblaymiz: ${n} ${t} ${n2}.`, q[1]),
    ...(plus ? [yoz("maxraj-ozgargan", aralash(W, f, 2 * d), "Maxrajlarni qo‘shmaymiz.", `Bo‘laklar qo‘shildi, lekin kattaligi o‘zgarmadi. Maxraj ${d} bo‘lib qoladi.`, oxiri)] : []),
    ...(tb > 0 && ts > 0 ? [yoz("teskari-amal", aralash(tb, ts, d), plus ? "Qo‘shish o‘rniga ayiribmiz." : "Ayirish o‘rniga qo‘shibmiz.", `Misolda ${t} belgisi turibdi. Avval butunlarni, keyin suratlarni ${plus ? "qo‘shamiz" : "ayiramiz"}.`, q[0], [1])] : []),
    yoz("butun-unutilgan", aralash(w, f, d), "Butunlar ham hisoblanadi.", `Kasr qismini topibsan. Endi butunlarni ham ${plus ? "qo‘shamiz" : "ayiramiz"}: ${w} ${t} ${w2}.`, q[0]),
  ];
}

/* ---------- Mavzu ---------- */

const MASALA: Record<Tur, ((s: Son) => string)[]> = {
  ajrat: [(s) => `Bidonda ${kasr(jami(s), s.d)} litr sut bor. Buni aralash son qilib yoz.`, (s) => `Bolalar ${kasr(jami(s), s.d)} pitsa yeyishdi. Buni aralash son qilib yoz.`],
  yig: [(s) => `Lentaning uzunligi ${bir(s)} metr. Buni kasr qilib yoz.`, (s) => `Maktabgacha ${bir(s)} kilometr yo‘l bor. Buni kasr qilib yoz.`],
  "+": [(s) => `Bir idishda ${bir(s)} litr, ikkinchisida ${ikki(s)} litr suv bor. Jami necha litr?`, (s) => `Ertalab ${bir(s)} km, kechqurun ${ikki(s)} km yurdik. Jami necha kilometr?`],
  "−": [(s) => `Arqon ${bir(s)} metr edi. ${ikki(s)} metrini kesib oldik. Necha metr qoldi?`, (s) => `Xaltada ${bir(s)} kg guruch bor edi. ${ikki(s)} kilogrammi ishlatildi. Necha kilogramm qoldi?`],
};

const son = (r: Rng, turlar: readonly Tur[], w: [number, number], d: [number, number], otishli = false): Son => {
  const t = pick(r, turlar);
  return top(
    () => {
      const m = int(r, d[0], d[1]);
      return { t, d: m, w: int(r, w[0], w[1]), n: int(r, 1, m - 1), w2: int(r, 1, w[1]), n2: int(r, 1, m - 1) };
    },
    (s) => {
      if (t === "ajrat" || t === "yig") return true;
      const { surat, butun, otdi } = natija(s);
      return surat > 0 && surat !== s.d && butun > 0 && otdi === (otishli && t === "+");
    },
  );
};
const YOZUV: Record<Tur, string> = { ajrat: "Kasrni aralash son qilib yoz.", yig: "Aralash sonni kasr qilib yoz.", "+": "Aralash sonlarni qo‘sh. Nechta chiqadi?", "−": "Aralash sonlarni ayir. Nechta qoladi?" };
const IKKISI: Tur[] = ["ajrat", "yig"];
const AMAL: Tur[] = ["+", "−"];
const sakrasa = (f: Form, turlar: readonly Tur[]) => (f === "sakra" ? (["yig"] as const) : turlar);

export default mavzu<Form, Son>({
  id: "mixed",
  grade: 5,
  order: 2,
  title: "Aralash sonlar",
  uyda: "2 ta butun va 1 ta yarim olma qo‘ying. Hammasi nechta yarim ekanini sanang.",
  sign: "2 1/3",
  keys: ["frac", "butun"],
  maslahat: "Aralash son: to‘la doiralar va yana bir bo‘lagi.",
  mistakeNames: {
    "butun-kam": "Bitta butunni ajratmay, kasr qismida qoldiradi",
    "orni-almashgan": "Butun son bilan suratni almashtiradi",
    "maxraj-ozgargan": "Maxrajni o‘zgartirib yuboradi",
    "faqat-butun": "Kasr qismini yozishni unutadi",
    kochirgan: "Boshidagi sonni o‘zini ko‘chirib yozadi",
    qoshgan: "Butunni maxrajga ko‘paytirmay, suratga qo‘shadi",
    "faqat-kopaytirgan": "Kasr qismidagi suratni qo‘shmaydi",
    "yonma-yon": "Butun va suratni yonma-yon yozib qo‘yadi",
    "teskari-amal": "Qo‘shish bilan ayirishni almashtiradi",
    "butun-unutilgan": "Faqat kasr qismini hisoblaydi",
  },
  lesson: [
    { title: "Butundan ko‘p", text: "2 ta to‘la pitsa va yana uchdan bir bo‘lak bor.", visual: doiralar({ t: "yig", w: 2, n: 1, d: 3, w2: 0, n2: 0 }), label: "2 1/3 — ikki butun uchdan bir" },
    { title: "Hammasini bo‘lakka kesamiz", text: "Har pitsada 3 ta bo‘lak. 3 + 3 + 1 = 7 ta bo‘lak bo‘ldi.", visual: lenta({ t: "yig", w: 2, n: 1, d: 3, w2: 0, n2: 0 }, true), label: "2 1/3 = 7/3" },
    { title: "Aksincha ham bo‘ladi", text: "11 ta bo‘lak bor. 4 tadan ajratsak, 2 ta butun chiqadi. 3 ta bo‘lak ortadi.", visual: doiralar({ t: "ajrat", w: 2, n: 3, d: 4, w2: 0, n2: 0 }), label: "11/4 = 2 3/4" },
    { title: "Qo‘shish oson", text: "Butunni butunga, kasrni kasrga qo‘shamiz.", visual: lenta({ t: "+", w: 1, n: 1, d: 5, w2: 2, n2: 3 }), label: "1 1/5 + 2 3/5 = 3 4/5" },
    { text: "Endi o‘zing! 5/2 da nechta butun bor? Aralash son qilib yoz.", visual: doiralar({ t: "ajrat", w: 2, n: 1, d: 2, w2: 0, n2: 0 }), ask: { answer: "2 1/2", expr: ["5/2", "=", "□"], hint: "To‘la doiralar 2 ta. Yonida yana 1/2 bor." } },
    { text: "1 3/4: butunda 4 ta bo‘lak, yonida 3 ta. Jami nechta?", visual: doiralar({ t: "yig", w: 1, n: 3, d: 4, w2: 0, n2: 0 }), ask: { answer: "7", expr: ["4", "+", "3", "=", "□"], whole: "7/4", hint: "Bo‘yalgan bo‘laklarni sana." } },
  ],
  yasa(form, s, level, rng) {
    const { t, w, n, d } = s;
    const N = jami(s);
    const no = form === "masala" ? int(rng, 0, 1) : undefined;
    const doira = t === "ajrat" ? `Bo‘yalgan joy — ${kasr(N, d)}. Aralash son qilib yoz.` : "Hamma bo‘yalgan bo‘laklarni sana. Kasr qilib yoz.";
    const p = misol("mixed", level, {
      form,
      no,
      shape: t + (t === "+" && natija(s).otdi ? "otish" : ""),
      shakl: (t === "yig" ? "kasr" : "aralash") as Shakl,
      prompt: {
        "doira-yoz": doira,
        "doira-tanla": doira,
        "lenta-yoz": t === "ajrat" ? "Lentada nechta butun va qancha qismi bor?" : t === "yig" ? "Butunlarni ham bo‘lakka kes. Qaysi kasr chiqadi?" : YOZUV[t],
        "oq-yoz": t === "ajrat" ? `Strelka ${kasr(N, d)} ni ko‘rsatyapti. Aralash son qilib yoz.` : `Strelka ${bir(s)} ni ko‘rsatyapti. Kasr qilib yoz.`,
        sakra: `${bir(s)} ga yetguncha sakra. Har qadam ${kasr(1, d)}. Qaysi kasr chiqdi?`,
        "son-yoz": YOZUV[t],
        "son-tanla": t === "ajrat" ? "Kasr qaysi aralash songa teng?" : t === "yig" ? "Aralash son qaysi kasrga teng?" : "To‘g‘ri javob qaysi?",
        masala: no === undefined ? "" : MASALA[t][no](s),
      }[form],
      equation: [...chap(s), "=", "□"],
      ...(form === "masala" && { expr: ["□"] }),
      answer: javobi(s),
      steps: qadamlar(s),
      mistakes: xatolar(s),
    });
    const oq = { from: 0, to: (w + 1) * d, start: 0, bol: d, belgi: d, labels: "tens" as const };
    if (form.startsWith("doira")) p.visual = doiralar(s);
    if (form === "lenta-yoz") p.visual = lenta(s, t === "ajrat");
    if (form === "oq-yoz") p.visual = { t: "line", ...oq, hops: [], nuqta: N };
    if (form === "sakra") {
      p.visual = { t: "line", ...oq, hops: [] };
      p.interact = { t: "hop", ...oq, steps: [-1, 1] };
      p.action = "Butun sonlar o‘q ostida yozilgan.";
    }
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, t === "yig" ? [kasr(N + 1, d)] : [aralash(natija(s).W + 1, n, d)]);
    return p;
  },
  darajalar: [
    { turlar: ["doira-yoz", "doira-tanla"], son: (r) => son(r, ["ajrat"], [1, 3], [2, 6]) },
    { turlar: ["doira-yoz", "lenta-yoz", "doira-tanla"], son: (r) => son(r, ["yig"], [1, 4], [2, 6]) },
    { turlar: ["doira-yoz", "lenta-yoz", "doira-tanla"], son: (r) => son(r, IKKISI, [2, 5], [2, 8]) },
    { turlar: ["sakra", "oq-yoz"], son: (r, f) => (f === "sakra" ? son(r, ["yig"], [1, 2], [3, 5]) : son(r, IKKISI, [1, 3], [3, 6])) },
    { turlar: ["oq-yoz", "lenta-yoz", "sakra"], son: (r, f) => (f === "lenta-yoz" ? son(r, AMAL, [1, 3], [3, 8]) : son(r, sakrasa(f, IKKISI), [1, 3], [3, 4])) },
    { turlar: ["lenta-yoz", "oq-yoz"], son: (r, f) => (f === "oq-yoz" ? son(r, IKKISI, [2, 5], [2, 5]) : son(r, [...AMAL, ...IKKISI], [2, 4], [4, 10])) },
    { turlar: ["son-yoz", "son-tanla"], son: (r) => son(r, IKKISI, [2, 9], [3, 10]) },
    { turlar: ["son-yoz", "son-tanla", "son-yoz"], son: (r) => son(r, [...AMAL, ...IKKISI], [2, 9], [5, 12]) },
    { turlar: ["masala", "son-yoz"], son: (r) => son(r, [...AMAL, ...IKKISI], [2, 9], [3, 10]) },
    { turlar: ["masala", "son-yoz", "son-tanla", "son-yoz"], son: (r) => son(r, ["+", "+", "−", ...IKKISI], [3, 12], [5, 15], r() < 0.6) },
  ],
  birga: [["doira-yoz", { t: "ajrat", w: 2, n: 1, d: 4, w2: 0, n2: 0 }], ["doira-yoz", { t: "yig", w: 1, n: 2, d: 5, w2: 0, n2: 0 }], ["lenta-yoz", { t: "+", w: 1, n: 2, d: 7, w2: 2, n2: 3 }]],
  oson(p, r) {
    const t = p.shape.replace("otish", "") as Tur;
    return [t === "ajrat" || t === "yig" ? "doira-yoz" : "lenta-yoz", son(r, [t], [1, 2], [2, 5], p.shape.endsWith("otish"))];
  },
});
