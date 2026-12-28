import { bolYordam, ifoda, kopYordam, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int, pick } from "@/lib/rng";
import type { LentaQismi, Mistake, Rng, Step, Visual } from "@/lib/types";

/** Nima topiladi: masofa, tezlik, vaqt */
type Tur = "masofa" | "tezlik" | "vaqt";
interface Kim {
  nom: string;
  rasm: string;
  uz: "km" | "m";
  soat: "soat" | "minut";
  /** Tezligi: eng kami, eng ko‘pi va qadami */
  v: [number, number, number];
}
const TOSHBAQA: Kim = { nom: "Toshbaqa", rasm: "🐢", uz: "m", soat: "minut", v: [3, 9, 1] };
const VELOSIPED: Kim = { nom: "Velosipedchi", rasm: "🚲", uz: "km", soat: "soat", v: [10, 18, 1] };
const MASHINA: Kim = { nom: "Mashina", rasm: "🚗", uz: "km", soat: "soat", v: [40, 110, 5] };
const POYEZD: Kim = { nom: "Poyezd", rasm: "🚂", uz: "km", soat: "soat", v: [50, 130, 10] };

interface Son {
  k: Tur;
  v: number;
  t: number;
  kim: Kim;
}
type Form = "lenta-yoz" | "lenta-tanla" | "sakra" | "oq-yoz" | "jadval-yoz" | "son-yoz" | "son-tanla" | "son-bosh" | "masala";

const masofa = ({ v, t }: Son) => v * t;
const javobi = (s: Son) => ({ masofa: masofa(s), tezlik: s.v, vaqt: s.t })[s.k];
const tenglama = (s: Son, x: string | number): (string | number)[] => ({ masofa: [s.v, "·", s.t], tezlik: [masofa(s), ":", s.t], vaqt: [masofa(s), ":", s.v] })[s.k].concat("=", x);

/** Yo‘l: har bo‘lagi 1 soat. Vaqt so‘ralsa, bo‘laklar soni ko‘rinmaydi. ochiq: hamma son yozilgan */
function yol(s: Son, ochiq = false): Visual {
  const { k, v, t, kim } = s;
  const bitta = `1 ${kim.soat}`;
  const teng = (yozuv: string): LentaQismi[] => Array.from({ length: t }, (_, i) => ({ yozuv, rang: i % 2 ? 2 : 1 }));
  const yopiq = k === "vaqt" && !ochiq;
  const savol = !ochiq && k;
  return {
    t: "lenta",
    kim: kim.rasm,
    ustida: savol === "masofa" ? `? ${kim.uz}` : `${masofa(s)} ${kim.uz}`,
    qism: yopiq ? [{ yozuv: String(v), rang: 1 }, { yozuv: "?", en: 2.4 }] : teng(savol === "tezlik" ? "?" : String(v)),
    ostida: yopiq ? [bitta, "? marta"] : t > 5 ? [bitta] : Array(t).fill(bitta),
  };
}

const savol = (s: Son): string => {
  const { k, v, t, kim } = s;
  const { nom, uz, soat } = kim;
  if (k === "masofa") return `${nom} ${soat}iga ${v} ${uz} yuradi. ${t} ${soat}da necha ${uz} yuradi?`;
  if (k === "tezlik") return `${nom} ${t} ${soat}da ${masofa(s)} ${uz} yurdi. U ${soat}iga necha ${uz} yurgan?`;
  return `${nom} ${soat}iga ${v} ${uz} yuradi. ${masofa(s)} ${uz} yo‘lga necha ${soat} ketadi?`;
};
const qisqa = (s: Son): string => {
  const { k, v, t, kim } = s;
  const { uz, soat } = kim;
  if (k === "masofa") return `Tezlik ${soat}iga ${v} ${uz}, vaqt ${t} ${soat}. Masofa necha ${uz}?`;
  if (k === "tezlik") return `Masofa ${masofa(s)} ${uz}, vaqt ${t} ${soat}. Tezlik ${soat}iga necha ${uz}?`;
  return `Masofa ${masofa(s)} ${uz}, tezlik ${soat}iga ${v} ${uz}. Vaqt necha ${soat}?`;
};
const MASALA: Record<Tur, ((s: Son) => string)[]> = {
  masofa: [
    ({ v, t, kim }) => `${kim.nom} qishloqdan shaharga ${t} ${kim.soat}da yetdi. Tezligi ${kim.soat}iga ${v} ${kim.uz} edi. Oradagi yo‘l necha ${kim.uz}?`,
    ({ v, t, kim }) => `${kim.nom} ${kim.soat}iga ${v} ${kim.uz} yuradi. U ${t} ${kim.soat} yursa, qancha yo‘l bosadi?`,
  ],
  tezlik: [
    (s) => `Ikki bekat orasi ${masofa(s)} ${s.kim.uz}. ${s.kim.nom} bu yo‘lga ${s.t} ${s.kim.soat} sarfladi. Tezligi ${s.kim.soat}iga necha ${s.kim.uz}?`,
    (s) => `${s.kim.nom} ${masofa(s)} ${s.kim.uz} yo‘lni ${s.t} ${s.kim.soat}da bosib o‘tdi. Bir ${s.kim.soat}da necha ${s.kim.uz} yurgan?`,
  ],
  vaqt: [
    (s) => `Shahargacha ${masofa(s)} ${s.kim.uz}. ${s.kim.nom} ${s.kim.soat}iga ${s.v} ${s.kim.uz} yuradi. Necha ${s.kim.soat}da yetib boradi?`,
    (s) => `${s.kim.nom} ${masofa(s)} ${s.kim.uz} yurishi kerak. Tezligi ${s.kim.soat}iga ${s.v} ${s.kim.uz}. Bunga necha ${s.kim.soat} ketadi?`,
  ],
};

function qadamlar(s: Son): Step[] {
  const { k, v, t, kim } = s;
  const { uz, soat } = kim;
  const m = masofa(s);
  if (k === "masofa")
    return [
      qadam(`bir ${soat}dagi yo‘l`, `Bir ${soat}da necha ${uz} yuradi?`, v, `Tezlik — bir ${soat}da bosiladigan yo‘l.`, yol(s)),
      qadam("ko‘paytirish", `${t} ${soat}da ${t} marta shuncha. ${v} · ${t} nechta?`, m, kopYordam(v, t), yol(s), [v, "·", t, "=", "□"]),
    ];
  if (k === "tezlik")
    return [
      qadam("yo‘lni bo‘laklash", `Har bo‘lak — bir ${soat}. Yo‘lni nechta teng bo‘lakka bo‘lamiz?`, t, `U ${t} ${soat} yurgan. Bo‘laklarni sana.`, yol(s)),
      qadam("bo‘lish", `${m} ${uz} yo‘lni ${t} ga bo‘lamiz. ${m} : ${t} nechta?`, v, bolYordam(m, t), yol(s), [m, ":", t, "=", "□"]),
    ];
  return [
    qadam(`bir ${soat}dagi yo‘l`, `Bir ${soat}da necha ${uz} yuradi?`, v, `Tezlik — bir ${soat}da bosiladigan yo‘l.`, yol(s)),
    qadam("bo‘lish", `${m} ichida nechta ${v} bor? ${m} : ${v} nechta?`, t, `${v}, ${2 * v}, ${3 * v} deb sana. ${m} ga yetguncha.`, yol(s, true), [m, ":", v, "=", "□"]),
  ];
}

function xatolar(s: Son): Mistake[] {
  const { k, v, t, kim } = s;
  const { uz, soat } = kim;
  const m = masofa(s);
  const [bir, ikki] = qadamlar(s);
  const teng = (x: number, glow = [4]) => ifoda(tenglama(s, x), glow);
  if (k === "masofa")
    return [
      xato("qoshgan", v + t, "Bu yerda qo‘shmaymiz.", `Har ${soat}da ${v} ${uz} yuradi. ${t} ${soat}da ${t} marta shuncha yo‘l bo‘ladi.`, teng(v + t, [1]), yol(s), ikki),
      ...(v % t === 0 ? [xato("teskari-amal", v / t, "Bo‘lish o‘rniga ko‘paytiramiz.", `Bir ${soat}da ${v} ${uz} yurgan. ${t} ${soat}da yo‘l kamaymaydi, ko‘payadi.`, teng(v / t, [1]), yol(s), ikki)] : []),
      xato("bir-soat", v * (t - 1), `Bitta ${soat} qolib ketibdi.`, `Yo‘lda ${t} ${soat} yurgan. Sen ${t - 1} tasini olibsan. Yana ${v} ni qo‘shamiz.`, teng(v * (t - 1), [2]), yol(s), ikki),
      xato("bir-soat", v * (t + 1), `Bitta ${soat} ortiqcha.`, `Yo‘lda ${t} ${soat} yurgan. Sen ${t + 1} tasini olibsan. ${v} ni ${t} marta olamiz.`, teng(v * (t + 1), [2]), yol(s), ikki),
      ...[m + 10, m - 10].filter((x) => x > 0).map((x) => xato("hisob-xatosi", x, "Amal to‘g‘ri, hisobda adashibsan.", `Farqi 10 ta. ${v} · ${t} ni qaytadan hisoblaymiz.`, teng(x), yol(s), ikki)),
    ];
  if (k === "tezlik")
    return [
      xato("teskari-amal", m * t, "Ko‘paytirish o‘rniga bo‘lamiz.", `${m} ${uz} — hamma ${soat}dagi yo‘l. Bir ${soat}dagisi undan kam. Teng bo‘lamiz.`, teng(m * t, [1]), yol(s), ikki),
      xato("qoshgan", m - t, "Bu yerda ayirmaymiz.", `${uz === "km" ? "Kilometrdan" : "Metrdan"} ${soat}ni ayirib bo‘lmaydi. Yo‘lni ${t} ta teng bo‘lakka bo‘lamiz.`, teng(m - t, [1]), yol(s), bir),
      ...[t - 1, t + 1].filter((x) => x > 1 && m % x === 0).map((x) => xato("bir-soat", m / x, `${t} ga bo‘lamiz, ${x} ga emas.`, `Yo‘lda ${t} ${soat} yurgan. Bo‘laklar ham ${t} ta bo‘ladi.`, teng(m / x, [2]), yol(s), bir)),
      ...[v + 1, v - 1].map((x) => xato("hisob-xatosi", x, "Amal to‘g‘ri, hisobda adashibsan.", `Bittaga farq qildi. ${m} : ${t} ni qaytadan hisoblaymiz.`, teng(x), yol(s), ikki)),
    ];
  return [
    xato("qoshgan", m - v, "Bu yerda ayirmaymiz.", `${v} ${uz} — faqat bir ${soat}dagi yo‘l. ${m} ichida nechta ${v} borligini topamiz.`, teng(m - v, [1]), yol(s), bir),
    xato("teskari-amal", m * v, "Ko‘paytirish o‘rniga bo‘lamiz.", `Yo‘l ${m} ${uz}, har ${soat}da ${v} ${uz}. Yo‘lni shunday bo‘laklarga bo‘lamiz.`, teng(m * v, [1]), yol(s), ikki),
    xato("bir-soat", t - 1, `Yana bir ${soat} kerak.`, `${t - 1} ${soat}da ${v * (t - 1)} ${uz} yuradi. ${m} ga yetishi uchun yana ${v} ${uz} bor.`, teng(t - 1), yol(s, true), ikki),
    xato("bir-soat", t + 1, `Bir ${soat} ortiqcha.`, `${t + 1} ${soat}da ${v * (t + 1)} ${uz} yuradi. Bu ${m} dan ko‘p.`, teng(t + 1), yol(s, true), ikki),
  ];
}

const son = (r: Rng, turlar: readonly Tur[], kimlar: readonly Kim[], t: [number, number]): Son => {
  const kim = pick(r, kimlar);
  const [eng, kop, qadami] = kim.v;
  return top(
    () => ({ k: pick(r, turlar), kim, v: eng + qadami * int(r, 0, (kop - eng) / qadami), t: int(r, t[0], t[1]) }),
    (s) => s.v !== s.t,
  );
};
const HAMMASI: Tur[] = ["masofa", "tezlik", "vaqt"];
const KATTA = [VELOSIPED, MASHINA, POYEZD];

export default mavzu<Form, Son>({
  id: "speed",
  grade: 4,
  order: 5,
  title: "Tezlik, vaqt, masofa",
  uyda: "Uydan do‘kongacha necha daqiqa yurishni o‘lchang. Yo‘l ikki barobar uzun bo‘lsa, qancha ketadi?",
  sign: "60 · 3",
  maslahat: "Tezlik — bir soatda bosiladigan yo‘l.",
  mistakeNames: {
    qoshgan: "Ko‘paytirish va bo‘lish o‘rniga qo‘shadi yoki ayiradi",
    "teskari-amal": "Ko‘paytirish bilan bo‘lishni almashtiradi",
    "bir-soat": "Bir soat kam yoki ko‘p oladi",
    "hisob-xatosi": "Amali to‘g‘ri, hisobda adashadi",
  },
  lesson: [
    { title: "Tezlik nima?", text: "Mashina bir soatda 60 km yuradi. Bu uning tezligi.", visual: { t: "lenta", kim: "🚗", qism: [{ yozuv: "60", rang: 1 }], ostida: ["1 soat"] }, label: "Tezlik: soatiga 60 km" },
    { title: "Masofani topamiz", text: "3 soatda 3 marta 60 km yuradi. Tezlikni vaqtga ko‘paytiramiz.", visual: yol({ k: "masofa", v: 60, t: 3, kim: MASHINA }, true), label: "60 · 3 = 180 km" },
    { title: "Tezlikni topamiz", text: "3 soatda 180 km yurdi. Yo‘lni 3 ta teng bo‘lakka bo‘lamiz.", visual: yol({ k: "tezlik", v: 60, t: 3, kim: MASHINA }, true), label: "180 : 3 = 60 km" },
    { title: "Vaqtni topamiz", text: "180 ichida nechta 60 bor? 3 ta. Demak, 3 soat ketadi.", visual: yol({ k: "vaqt", v: 60, t: 3, kim: MASHINA }, true), label: "180 : 60 = 3 soat" },
    { text: "Toshbaqa minutiga 5 m yuradi. 4 minutda necha metr yuradi?", visual: yol({ k: "masofa", v: 5, t: 4, kim: TOSHBAQA }), ask: { answer: "20", expr: ["5", "·", "4", "=", "□"], hint: "5, 10, 15 deb sana. Yana bittasi." } },
    { text: "Poyezd 2 soatda 160 km yurdi. Soatiga necha km yurgan?", visual: yol({ k: "tezlik", v: 80, t: 2, kim: POYEZD }), ask: { answer: "80", expr: ["160", ":", "2", "=", "□"], hint: "160 ni teng ikkiga bo‘l." } },
  ],
  yasa(form, s, level, rng) {
    const { k, v, t, kim } = s;
    const m = masofa(s);
    const { uz, soat } = kim;
    const bosh = form === "son-bosh";
    const no = form === "masala" ? int(rng, 0, 1) : undefined;
    const javob = javobi(s);
    const p = misol("speed", level, {
      form,
      no,
      shape: k,
      prompt: {
        "lenta-yoz": savol(s),
        "lenta-tanla": savol(s),
        sakra: `${kim.nom} har ${soat}da ${v} ${uz} yuradi. ${t} ${soat} yursin. Qayerga boradi?`,
        "oq-yoz": k === "masofa" ? `Har sakrash — bir ${soat}, ${v} ${uz}. ${t} ${soat}da qayerga keldi?` : `Har sakrash — bir ${soat}. ${m} ${uz} yo‘lga necha ${soat} ketdi?`,
        "jadval-yoz": `Jadvalga qara. ${{ masofa: `Masofa necha ${uz}`, tezlik: `Tezlik ${soat}iga necha ${uz}`, vaqt: `Vaqt necha ${soat}` }[k]}?`,
        "son-yoz": qisqa(s),
        "son-tanla": qisqa(s),
        "son-bosh": `${v} ${uz} dan necha ${soat} yurilsa, ${m} ${uz} bo‘ladi?`,
        masala: no === undefined ? "" : MASALA[k][no](s),
      }[form],
      equation: bosh ? [v, "·", "□", "=", m] : tenglama(s, "□"),
      expr: form === "masala" ? ["□"] : bosh ? undefined : [{ masofa: "Masofa", tezlik: "Tezlik", vaqt: "Vaqt" }[k], "=", "□"],
      answer: String(javob),
      steps: qadamlar(s),
      mistakes: xatolar(s),
    });
    if (bosh) for (const x of p.mistakes) x.where = ifoda([v, "·", x.answer, "=", m], [2]);
    const oq = { from: 0, to: v * (t + 1), start: 0, labels: "all" as const, qadam: v };
    if (form.startsWith("lenta")) p.visual = yol(s);
    if (form === "oq-yoz") p.visual = { t: "line", ...oq, hops: Array(t).fill(v), hide: true, ...(k === "vaqt" && { nishon: m }) };
    if (form === "sakra") {
      p.visual = { t: "line", ...oq, hops: [] };
      p.interact = { t: "hop", ...oq, steps: [-v, v] };
      p.action = `Bitta sakrash — bir ${soat}.`;
    }
    if (form === "jadval-yoz") p.visual = { t: "jadval", bosh: ["Tezlik", "Vaqt", "Masofa"], qator: [[k === "tezlik" ? "?" : `${v} ${uz}/${soat}`, k === "vaqt" ? "?" : `${t} ${soat}`, k === "masofa" ? "?" : `${m} ${uz}`]] };
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [javob + 2, javob + 20]);
    return p;
  },
  darajalar: [
    { turlar: ["lenta-yoz", "sakra"], son: (r) => son(r, ["masofa"], [TOSHBAQA, VELOSIPED], [2, 5]) },
    { turlar: ["lenta-yoz", "lenta-tanla", "sakra"], son: (r, f) => son(r, f === "sakra" ? ["masofa"] : ["masofa", "tezlik"], [TOSHBAQA, VELOSIPED], [2, 6]) },
    { turlar: ["lenta-yoz", "lenta-tanla"], son: (r) => son(r, HAMMASI, [TOSHBAQA, VELOSIPED, MASHINA], [2, 6]) },
    { turlar: ["sakra", "oq-yoz"], son: (r, f) => son(r, f === "sakra" ? ["masofa"] : ["masofa", "vaqt"], KATTA, [2, 5]) },
    { turlar: ["jadval-yoz", "oq-yoz", "lenta-yoz"], son: (r, f) => son(r, f === "oq-yoz" ? ["vaqt"] : HAMMASI, KATTA, [2, 6]) },
    { turlar: ["jadval-yoz", "lenta-yoz"], son: (r) => son(r, HAMMASI, [MASHINA, POYEZD], [3, 8]) },
    { turlar: ["son-yoz", "son-bosh"], son: (r, f) => son(r, f === "son-bosh" ? ["vaqt"] : HAMMASI, KATTA, [2, 7]) },
    { turlar: ["son-yoz", "son-tanla", "son-bosh"], son: (r, f) => son(r, f === "son-bosh" ? ["vaqt"] : HAMMASI, KATTA, [3, 9]) },
    { turlar: ["masala", "son-yoz"], son: (r) => son(r, HAMMASI, KATTA, [2, 9]) },
    { turlar: ["masala", "jadval-yoz", "son-yoz", "son-bosh", "son-tanla"], son: (r, f) => son(r, f === "son-bosh" ? ["vaqt"] : HAMMASI, [MASHINA, POYEZD], [3, 12]) },
  ],
  birga: [["lenta-yoz", { k: "masofa", v: 12, t: 3, kim: VELOSIPED }], ["lenta-yoz", { k: "tezlik", v: 70, t: 2, kim: MASHINA }], ["lenta-yoz", { k: "vaqt", v: 6, t: 4, kim: TOSHBAQA }]],
  oson: (p, r) => ["lenta-yoz", son(r, [p.shape as Tur], [TOSHBAQA], [2, 4])],
});
