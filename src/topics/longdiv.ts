import { bolishQadamlari } from "@/lib/bolish";
import { bolYordam, ifoda, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** a : b qoldiqsiz bo‘linadi. Bosh: □ · b = a */
interface Son {
  a: number;
  b: number;
}
type Form = "ulash" | "guruh-yoz" | "guruh-tanla" | "yuza-yoz" | "lenta-yoz" | "oq-yoz" | "burchak-yoz" | "son-yoz" | "son-tanla" | "son-bosh" | "masala";

/** eng: bo‘linma shundan katta bo‘lsa, masala hayotga to‘g‘ri kelmaydi */
const MASALA: [(s: Son) => string, number][] = [
  [({ a, b }) => `${a} metr arqon ${b} ta teng bo‘lakka kesildi. Bitta bo‘lak necha metr?`, 999],
  [({ a, b }) => `${a} ta g‘isht ${b} ta mashinaga teng ortildi. Bitta mashinada nechta g‘isht bor?`, 999],
  [({ a, b }) => `${a} ta kitob ${b} ta tokchaga teng qo‘yildi. Bitta tokchada nechta kitob bor?`, 60],
  [({ a, b }) => `${a} kg un ${b} ta qopga teng solindi. Bitta qopda necha kg un bor?`, 60],
];

const burchak = ({ a, b }: Son, n: number, qoldiq?: boolean): Visual => ({ t: "burchak", a, b, qadam: n, ...(qoldiq && { qoldiq }) });
/** Savatlarda har biriga tekkani, yonida hali ulashilmagani */
const guruh = (b: number, har: [number, number], yon?: [number, number], glow?: "ichida" | "yon"): Visual => ({
  t: "guruh",
  soni: b,
  ichida: [{ item: "onlik", n: har[0] }, { item: "olma", n: har[1] }],
  ...(yon && { yon: [{ item: "onlik", n: yon[0] }, { item: "olma", n: yon[1] }] }),
  ...(glow && { glow }),
});
const sanash = (son: number, b: number) => (son < b ? `${son} dan ${b} ni olib bo‘lmaydi. Bitta ham yo‘q.` : `${b}, ${2 * b}, ${3 * b} deb sana. ${son} dan oshib ketma.`);

/** Olmali qutilar bilan: qutilar bo‘linadi, ortgani ochiladi */
function olmaQadamlari({ a, b }: Son): Step[] {
  const [t, o] = [Math.floor(a / 10), a % 10];
  const q = a / b;
  const [qt, qo] = [Math.floor(q / 10), q % 10];
  const ortdi = t - qt * b;
  const olma = 10 * ortdi + o;
  return [
    qadam("o‘nliklarni bo‘lish", `${t} ta qutini ${b} ta savatga bo‘lamiz. Har biriga nechta quti tushadi?`, qt, sanash(t, b), guruh(b, [0, 0], [t, o], "yon")),
    ...(ortdi
      ? [
          qadam(
            "ortgan qutini ochish",
            o ? `${ortdi} ta quti ortdi. Uni ochsak, ${ortdi * 10} + ${o} nechta olma?` : `${ortdi} ta quti ortdi. Uni ochsak, nechta olma chiqadi?`,
            olma,
            "Bitta qutida 10 ta olma bor.",
            guruh(b, [qt, 0], [ortdi, o], "yon"),
            o ? [ortdi * 10, "+", o, "=", "□"] : [ortdi, "·", 10, "=", "□"],
          ),
        ]
      : []),
    ...(olma ? [qadam("birliklarni bo‘lish", `${olma} ta olmani ${b} ta savatga bo‘lamiz. Har biriga nechta olma?`, qo, bolYordam(olma, b), guruh(b, [qt, 0], [0, olma], "yon"), [olma, ":", b, "=", "□"])] : []),
    qadam("javobni yozish", `Har savatda ${qt} ta quti va ${qo} ta olma. Bu nechta olma?`, q, `${qt} ta quti — ${qt * 10} ta olma.`, guruh(b, [qt, qo], undefined, "ichida")),
  ];
}

/** 72 = 60 + 12: har bo‘lak alohida bo‘linadi */
function yuzaQadamlari({ a, b }: Son): Step[] {
  const q = a / b;
  const [qt, qo] = [q - (q % 10), q % 10];
  const yuza = (eni: [number, number], glow?: number): Visual => ({ t: "yuza", eni, boyi: [b], ichi: [String(qt * b), String(qo * b)], ...(glow !== undefined && { glow }) });
  return [
    qadam("katta bo‘lakni bo‘lish", `Avval katta bo‘lak: ${qt * b} : ${b} nechta?`, qt, `${(qt * b) / 10} ta o‘nlikni ${b} ga bo‘l.`, yuza([0, 0], 0), [qt * b, ":", b, "=", "□"]),
    qadam("kichik bo‘lakni bo‘lish", `Endi kichigi: ${qo * b} : ${b} nechta?`, qo, bolYordam(qo * b, b), yuza([qt, 0], 1), [qo * b, ":", b, "=", "□"]),
    qadam("ikkalasini qo‘shish", `Ikkalasini qo‘shamiz: ${qt} + ${qo} nechta?`, q, "Avval o‘nliklarni, keyin birliklarni qo‘sh.", yuza([qt, qo]), [qt, "+", qo, "=", "□"]),
  ];
}

/** Burchak usuli: har raqamda nechta sig‘ishi va nechta ortgani so‘raladi */
function burchakQadamlari(s: Son): { steps: Step[]; raqam: Step[] } {
  const { a, b } = s;
  const D = String(a);
  const K = bolishQadamlari(a, b);
  const steps: Step[] = [];
  const raqam: Step[] = [];
  K.forEach((k, n) => {
    const oldin = K[n - 1]?.qoldiq;
    const bosh = n === 0 ? (k.i ? `${D.slice(0, k.i)} ichida ${b} yo‘q. ` : "") : oldin ? `${oldin} ning yoniga ${D[k.i]} tushdi. ` : `Qoldiq yo‘q, ${D[k.i]} tushdi. `;
    const necha = qadam(`${n + 1}-raqamni topish`, `${bosh}${k.son} ichida nechta ${b} bor?`, k.q, sanash(k.son, b), burchak(s, n));
    raqam.push(necha);
    steps.push(necha);
    if (k.qoldiq) steps.push(qadam("qoldiqni topish", `${b} · ${k.q} = ${b * k.q}. ${k.son} dan ayirsak, nechta qoladi?`, k.qoldiq, `${b * k.q} dan ${k.son} gacha sana.`, burchak(s, n + 1, true), [k.son, "−", b * k.q, "=", "□"]));
  });
  steps.push(qadam("bo‘linmani o‘qish", `Hamma raqam tayyor. ${a} : ${b} nechta?`, a / b, "Burchak ostidagi raqamlarni chapdan o‘ngga o‘qi.", burchak(s, K.length), [a, ":", b, "=", "□"]));
  return { steps, raqam };
}

type Usul = "olma" | "yuza" | "burchak";
const qadamlar = (s: Son, usul: Usul) => (usul === "olma" ? olmaQadamlari(s) : usul === "yuza" ? yuzaQadamlari(s) : burchakQadamlari(s).steps);

function xatolar(s: Son, usul: Usul, bosh: boolean): Mistake[] {
  const { a, b } = s;
  const q = a / b;
  const Q = String(q);
  const K = bolishQadamlari(a, b);
  const { raqam } = burchakQadamlari(s);
  const steps = qadamlar(s, usul);
  const teng = (v: number | string) => (bosh ? ifoda([v, "·", b, "=", a], [0]) : ifoda([a, ":", b, "=", v], [4]));
  const D = String(a);
  const list: Mistake[] = [];
  if (Q.includes("0")) {
    const n = Q.indexOf("0");
    list.push(
      xato("nol-unutilgan", Q.replaceAll("0", ""), "Bo‘linmada 0 qolib ketibdi.", `${K[n].son} ichida ${b} yo‘q. Lekin bu xona bo‘sh qolmaydi. Bo‘linmaga 0 yozamiz.`, teng(Q.replaceAll("0", "")), usul === "olma" ? steps.at(-1)!.visual : raqam[n].visual, usul === "olma" ? steps.at(-1)! : raqam[n]),
    );
  }
  const r = K.findIndex((k, i) => i < K.length - 1 && k.qoldiq > 0);
  if (r >= 0) {
    const qoldiqsiz = K.map((k, i) => (i ? Math.floor(Number(D[k.i]) / b) : k.q)).join("");
    const ort = K[r].qoldiq;
    list.push(
      usul === "olma"
        ? xato("qoldiq-unutilgan", qoldiqsiz, "Ortgan qutini unutibmiz.", `${ort} ta quti ortib qolgan edi. Uni ochamiz. Undagi olmalarni ham savatlarga bo‘lamiz.`, teng(qoldiqsiz), steps[1].visual, steps[1])
        : xato("qoldiq-unutilgan", qoldiqsiz, "Qoldiqni unutibmiz.", `${ort} ta ortib qolgan edi. Yoniga ${D[K[r + 1].i]} tushadi. Endi ${K[r + 1].son} ni bo‘lamiz.`, teng(qoldiqsiz), raqam[r + 1].visual, raqam[r + 1]),
    );
  }
  if (K.length > 1) {
    list.push(xato("faqat-birinchi", K[0].q, "Hali hammasi bo‘linmadi.", `${K[0].q} — bo‘linmaning birinchi raqami. Qolgan raqamlarni ham tushirib bo‘lamiz.`, teng(K[0].q), raqam[1].visual, raqam[1]));
    if (K[0].q > 1) {
      const kam = K[0].q - 1;
      const v = `${kam}${q - kam * 10 ** (Q.length - 1)}`;
      list.push(xato("qoldiq-katta", v, "Birinchi raqam kichik olingan.", `${K[0].son} ni ${b} ga bo‘lsak, ${kam} tadan ko‘p chiqadi. Qoldiq ${b} dan kichik bo‘lishi kerak.`, teng(v), raqam[0].visual, raqam[0]));
    }
  }
  const oxirgi = usul === "burchak" ? raqam.at(-1)! : steps.at(-2)!;
  list.push(xato("kopaytirgan", a * b, "Bo‘lish o‘rniga ko‘paytiribmiz.", bosh ? `Biror sonni ${b} ga ko‘paytirganda ${a} chiqqan. U ${a} dan kichik. Bo‘lib topamiz.` : `${a} ni ${b} ga teng ulashamiz. Har biriga ${a} dan kam tegadi.`, teng(a * b), steps[0].visual, steps[0]));
  for (const v of [q + 1, q - 1]) list.push(xato("bir-farq", v, "Javobing juda yaqin!", "Faqat oxirgi raqamda bittaga adashibsan. Uni qaytadan topamiz.", teng(v), oxirgi.visual, oxirgi));
  return list;
}

/** nol: bo‘linmada 0 bo‘lsinmi */
const son = (r: Rng, b: [number, number], q: [number, number], eng: number, nol = false): Son => {
  const s = top(
    () => ({ b: int(r, b[0], b[1]), q: int(r, q[0], q[1]) }),
    (x) => x.b * x.q <= eng && String(x.q).includes("0") === nol && x.b % 10 > 0,
  );
  return { a: s.b * s.q, b: s.b };
};
const tanga = (r: Rng, ulush: number) => r() < ulush;
const shakli = ({ a, b }: Son) => `${String(a / b).includes("0") ? "nol-" : ""}${bolishQadamlari(a, b).slice(0, -1).some((k) => k.qoldiq) ? "qoldiq" : "oddiy"}`;
const USUL: Partial<Record<Form, Usul>> = { ulash: "olma", "guruh-yoz": "olma", "guruh-tanla": "olma", "yuza-yoz": "yuza" };

export default mavzu<Form, Son>({
  id: "longdiv",
  grade: 4,
  order: 3,
  title: "Burchak usulida bo‘lish",
  uyda: "96 ta gugurt cho‘pini 4 ga bo‘ling. Avval o‘ntaliklarni, keyin qolganini ulashing.",
  sign: "72 : 3",
  maslahat: "Chapdan boshla. Bo‘l, ko‘paytir, ayir, keyingi raqamni tushir.",
  mistakeNames: {
    "nol-unutilgan": "Bo‘linmadagi 0 ni yozmaydi",
    "qoldiq-unutilgan": "Ortgan qoldiqni keyingi raqamga qo‘shmaydi",
    "faqat-birinchi": "Birinchi raqamdan keyin to‘xtab qoladi",
    "qoldiq-katta": "Raqamni kichik oladi, qoldiq katta chiqadi",
    kopaytirgan: "Bo‘lish o‘rniga ko‘paytiradi",
    "bir-farq": "Oxirgi raqamda bittaga adashadi",
  },
  lesson: [
    { title: "72 ta olmani ulashamiz", text: "7 ta quti va 2 ta olma bor. Savatlar 3 ta.", visual: guruh(3, [0, 0], [7, 2]), label: "72 : 3 = ?" },
    { title: "Avval qutilarni bo‘lamiz", text: "Har savatga 2 tadan quti tushdi. 1 ta quti ortib qoldi.", visual: guruh(3, [2, 0], [1, 2], "yon"), label: "Ortgani: 1 ta quti, 2 ta olma" },
    { title: "Ortgan qutini ochamiz", text: "10 ta va 2 ta — 12 ta olma. Har savatga 4 tadan tushadi.", visual: guruh(3, [2, 4]), label: "72 : 3 = 24" },
    { title: "Burchak qilib yozamiz", text: "7 ichida 2 ta 3 bor. 7 − 6 = 1. Yoniga 2 ni tushiramiz.", visual: burchak({ a: 72, b: 3 }, 1), label: "Endi 12 ni 3 ga bo‘lamiz" },
    { title: "Bo‘linma tayyor", text: "12 ichida 4 ta 3 bor. Hech narsa ortmadi.", visual: burchak({ a: 72, b: 3 }, 2), label: "72 : 3 = 24" },
    { title: "0 ni ham yozamiz", text: "1 ichida 4 yo‘q. Bo‘linmaga 0 yozamiz, keyin 6 ni tushiramiz.", visual: burchak({ a: 816, b: 4 }, 3), label: "816 : 4 = 204" },
    { text: "Endi o‘zing! 84 : 6. 8 ichida nechta 6 bor?", visual: burchak({ a: 84, b: 6 }, 0), ask: { answer: "1", whole: "14", hint: "6, 12 deb sana. 8 dan oshib ketma." } },
    { text: "8 − 6 = 2. Yoniga 4 tushdi. 24 ichida nechta 6 bor?", visual: burchak({ a: 84, b: 6 }, 1), ask: { answer: "4", expr: ["24", ":", "6", "=", "□"], whole: "14", hint: "6, 12, 18 deb sana. Yana bittasi." } },
  ],
  yasa(form, s, level, rng) {
    const { a, b } = s;
    const q = a / b;
    const usul = USUL[form] ?? "burchak";
    const bosh = form === "son-bosh";
    const mos = MASALA.filter(([, eng]) => q <= eng);
    const no = form === "masala" ? int(rng, 0, mos.length - 1) : undefined;
    const p = misol("longdiv", level, {
      form,
      no,
      shape: `${bosh ? "bosh-" : ""}${shakli(s)}`,
      prompt: {
        ulash: `${a} ta olmani ${b} ta savatga teng ulash. Har biriga nechta tegadi?`,
        "guruh-yoz": `${a} ta olma ${b} ta savatga teng solindi. Har birida nechta?`,
        "guruh-tanla": `${a} ta olma ${b} ta savatga teng solindi. Har birida nechta?`,
        "yuza-yoz": `Yuza ${a}, bir tomoni ${b}. Bo‘laklarni bo‘lib, ikkinchi tomonini top.`,
        "lenta-yoz": `Lenta ${b} ta teng bo‘lakka bo‘lindi. Bitta bo‘lak nechta?`,
        "oq-yoz": `${b} ta teng sakrashda ${a} ga keldik. Bitta sakrash necha qadam?`,
        "burchak-yoz": "Burchak usulida bo‘l. Bo‘linma nechta?",
        "son-yoz": "Bo‘lsak, nechta chiqadi?",
        "son-tanla": "To‘g‘ri javob qaysi?",
        "son-bosh": `Qaysi sonni ${b} ga ko‘paytirsak, ${a} bo‘ladi?`,
        masala: no === undefined ? "" : mos[no][0](s),
      }[form],
      equation: bosh ? ["□", "·", b, "=", a] : [a, ":", b, "=", "□"],
      ...(form === "masala" && { expr: ["□"] }),
      answer: String(q),
      steps: qadamlar(s, usul),
      mistakes: xatolar(s, usul, bosh),
    });
    if (form.startsWith("guruh")) p.visual = guruh(b, [Math.floor(q / 10), q % 10]);
    if (form === "ulash") {
      p.visual = guruh(b, [0, 0], [Math.floor(a / 10), a % 10]);
      p.interact = { t: "ulash", item: "olma", jami: a, guruh: b, onlik: true };
      p.action = "Quti yetmay qolsa, uni och.";
    }
    if (form === "yuza-yoz") p.visual = { t: "yuza", eni: [0, 0], boyi: [b], ichi: [String((q - (q % 10)) * b), String((q % 10) * b)] };
    if (form === "lenta-yoz") p.visual = { t: "lenta", ustida: String(a), qism: Array.from({ length: b }, (_, i) => ({ yozuv: i ? "" : "?", rang: i % 2 ? 2 : 1 })) };
    if (form === "oq-yoz") p.visual = { t: "line", from: 0, to: a, start: 0, hops: Array(b).fill(q), labels: "all", qadam: q, hide: true, nishon: a };
    if (form === "burchak-yoz") p.visual = { t: "burchak", a, b, qadam: 0, natija: "?" };
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [q + 10, q - 10]);
    return p;
  },
  darajalar: [
    { turlar: ["ulash", "guruh-yoz"], son: (r) => son(r, [2, 4], [11, 28], 66) },
    { turlar: ["guruh-yoz", "ulash", "guruh-tanla"], son: (r) => son(r, [2, 5], [11, 32], 75) },
    { turlar: ["yuza-yoz", "guruh-tanla", "ulash"], son: (r) => son(r, [2, 6], [12, 38], 92) },
    { turlar: ["lenta-yoz", "oq-yoz"], son: (r) => son(r, [2, 6], [12, 48], 160) },
    { turlar: ["lenta-yoz", "yuza-yoz", "oq-yoz"], son: (r) => son(r, [3, 7], [13, 69], 350) },
    { turlar: ["yuza-yoz", "lenta-yoz", "oq-yoz"], son: (r) => son(r, [3, 8], [15, 99], 600) },
    { turlar: ["burchak-yoz", "son-yoz"], son: (r) => son(r, [2, 7], [12, 99], 500) },
    { turlar: ["burchak-yoz", "son-bosh", "son-tanla"], son: (r) => son(r, [2, 8], [101, 399], 999, tanga(r, 0.4)) },
    { turlar: ["masala", "burchak-yoz"], son: (r) => son(r, [3, 9], tanga(r, 0.5) ? [12, 60] : [102, 320], 999, tanga(r, 0.3)) },
    { turlar: ["burchak-yoz", "masala", "son-yoz", "son-bosh", "son-tanla"], son: (r) => (tanga(r, 0.35) ? son(r, [11, 25], [12, 48], 999) : son(r, [3, 9], [103, 990], 6000, tanga(r, 0.4))) },
  ],
  birga: [["guruh-yoz", { a: 42, b: 3 }], ["burchak-yoz", { a: 96, b: 4 }], ["burchak-yoz", { a: 618, b: 6 }]],
  oson(p, r) {
    const nol = p.shape.includes("nol");
    if (p.shape.startsWith("bosh")) return ["son-bosh", son(r, [2, 4], nol ? [101, 109] : [12, 24], 500, nol)];
    return nol ? ["burchak-yoz", son(r, [2, 4], [101, 109], 500, true)] : ["guruh-yoz", son(r, [2, 4], [11, 19], 60)];
  },
});
