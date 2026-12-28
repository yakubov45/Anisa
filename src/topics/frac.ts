import { ifoda, kasr, KASR_YORDAM, mavzu, misol, qadam, top, variantlar, xato } from "@/lib/mavzu";
import { int, pick, shuffle } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** Bitta kasr: n/d. Taqqoslashda ikkinchisi ham bor */
interface Son {
  n: number;
  d: number;
  n2?: number;
  d2?: number;
}
type Shakl = "doira" | "lenta";
type Form =
  | "doira-yoz" | "doira-tanla" | "lenta-yoz" | "boya" | "boya-lenta" | "oq-yoz"
  | "taqqos-doira" | "taqqos-lenta" | "taqqos-son" | "eng-katta"
  | "masala" | "masala-qoldi" | "masala-taqqos";

const rasm = (shakl: Shakl, d: number, n: number, yozuv?: string): Visual => ({ t: "kasr", shakl, bor: [{ d, n, ...(yozuv && { yozuv }) }] });

/* ---------- Kasrni o‘qish ---------- */

const OLINDI = [
  ({ n, d }: Son) => `Pitsa ${d} ta teng bo‘lakka kesildi. Nodir ${n} tasini yedi. Pitsaning qancha qismini yedi?`,
  ({ n, d }: Son) => `Shokoladda ${d} ta teng bo‘lak bor. ${n} tasini sindirib oldik. Qancha qismini oldik?`,
  ({ n, d }: Son) => `Yo‘l ${d} ta teng qismga bo‘lingan. ${n} qismiga asfalt yotqizildi. Bu yo‘lning qancha qismi?`,
];
const QOLDI = [
  ({ n, d }: Son) => `Pitsa ${d} ta teng bo‘lakka kesildi. ${n} tasi yeyildi. Pitsaning qancha qismi qoldi?`,
  ({ n, d }: Son) => `Ekin maydoni ${d} ta teng qism. ${n} qismi ekildi. Qancha qismi ekilmay qoldi?`,
];

function oqishQadamlari({ n, d }: Son, v: Visual, qoldi = false): Step[] {
  const s = qoldi ? d - n : n;
  return [
    qadam("maxrajni topish", "Hammasi nechta teng bo‘lak? Bu — maxraj.", d, "Bo‘yalgan va bo‘yalmagan bo‘laklarni birga sana.", v),
    qoldi
      ? qadam("suratni topish", `Nechta bo‘lak qoldi? ${d} − ${n} nechta? Bu — surat.`, s, `${d} dan ${n} ni ol.`, v, [d, "−", n, "=", "□"])
      : qadam("suratni topish", "Nechta bo‘lak olindi? Bu — surat.", s, "Faqat bo‘yalgan bo‘laklarni sana.", v),
    qadam("kasrni yozish", `Surat ${s}, maxraj ${d}. Kasrni yoz.`, kasr(s, d), KASR_YORDAM, v),
  ];
}

function oqishXatolari(s: Son, v: Visual, qoldi = false): Mistake[] {
  const { d } = s;
  const n = qoldi ? d - s.n : s.n;
  const boshqa = d - n;
  const steps = oqishQadamlari(s, v, qoldi);
  const joy = (x: string | number) => ifoda([x], [0]);
  return [
    xato("teskari", kasr(d, n), "Surat bilan maxraj almashibdi.", `Maxraj — pitsani nechta teng bo‘lakka kesganimiz. U pastda turadi. Surat — olingan bo‘laklar, u tepada.`, joy(kasr(d, n)), v, steps[2]),
    xato("boyalmagan", kasr(boshqa, d), qoldi ? "Bu yeyilgan qismi." : "Bu qolgan qismi.", qoldi ? `Bizdan qolgani so‘ralyapti. ${d} ta bo‘lakdan ${s.n} tasi ketgan.` : `Bizdan olingan qismi so‘ralyapti. Bo‘yalgan bo‘laklarni sanaymiz.`, joy(kasr(boshqa, d)), v, steps[1]),
    xato("qism-qism", kasr(n, boshqa), "Maxrajda hamma bo‘laklar turadi.", `Sen qolgan ${boshqa} ta bo‘lakni pastga yozibsan. Maxraj — hamma bo‘laklar soni, olingani ham.`, joy(kasr(n, boshqa)), v, steps[0]),
    xato("faqat-surat", n, "Bu faqat surat.", `${n} ta bo‘lak. Lekin nechtadan? Bo‘laklar jami ${d} ta. Buni maxrajga yozamiz.`, joy(n), v, steps[0]),
  ];
}

/* ---------- Taqqoslash ---------- */

const belgi = ({ n, d, n2, d2 }: Son) => (n * d2! === n2! * d ? "=" : n * d2! < n2! * d ? "<" : ">");
/** Taqqoslash turi: maxraji bir xil, surati bir xil yoki bittasi yarim */
const turi = ({ n, d, n2, d2 }: Son) => (belgi({ n, d, n2, d2 }) === "=" ? "teng" : d === d2 ? "maxraj" : n === n2 ? "surat" : "yarim");
const ikkisi = ({ n, d, n2, d2 }: Son, shakl: Shakl = "lenta"): Visual => ({ t: "kasr", shakl, bor: [{ d, n, yozuv: kasr(n, d) }, { d: d2!, n: n2!, yozuv: kasr(n2!, d2!) }] });

function taqqosQadamlari(s: Son, shakl: Shakl): Step[] {
  const { n, d } = s;
  const [n2, d2] = [s.n2!, s.d2!];
  const v = ikkisi(s, shakl);
  const t = turi(s);
  const oxiri = (ask: string, hint: string, expr = [kasr(n, d), "□", kasr(n2, d2)]) => qadam("belgini qo‘yish", ask, belgi(s), hint, v, expr);
  if (t === "maxraj")
    return [
      qadam("bo‘laklarni sanash", `${kasr(n, d)} da nechta bo‘lak olingan?`, n, "Tepadagi son — surat. U olingan bo‘laklar soni.", v),
      qadam("bo‘laklarni sanash", `${kasr(n2, d2)} da nechta bo‘lak olingan?`, n2, "Tepadagi son — surat. U olingan bo‘laklar soni.", v),
      oxiri(`${n} ta va ${n2} ta bir xil bo‘lak. Qaysi belgi mos?`, "Belgining ochiq tomoni kattasiga qaraydi."),
    ];
  if (t === "surat")
    return [
      qadam("bo‘lak kattaligi", `Pitsani ${d} ga yoki ${d2} ga bo‘ldik. Qaysi birida bo‘lak yirik?`, Math.min(d, d2), "Kam kishiga bo‘linsa, bo‘lak yirik chiqadi.", v),
      oxiri(`Bo‘laklar soni bir xil: ${n} tadan. Qaysi belgi mos?`, "Bo‘lagi yirik kasr katta."),
    ];
  // Yarim yoki teng: maxraji kichigini kattasiga o‘tkazamiz
  const [kn, kd, D] = d < d2 ? [n, d, d2] : [n2, d2, d];
  const yangi = (kn * D) / kd;
  return [
    qadam("bir xil bo‘lakka o‘tkazish", `${kasr(kn, kd)} ni ${D} ta bo‘lakli qilamiz. Surati nechta bo‘ladi?`, yangi, `Har bo‘lakni ${D / kd} ga bo‘lamiz. ${kn} · ${D / kd} ni hisobla.`, v, [kn, "·", D / kd, "=", "□"]),
    oxiri(`${kasr(kn, kd)} — bu ${kasr(yangi, D)}. Endi qaysi belgi mos?`, "Maxrajlar bir xil. Suratlarini solishtir.", d < d2 ? [kasr(yangi, D), "□", kasr(n2, d2)] : [kasr(n, d), "□", kasr(yangi, D)]),
  ];
}

function taqqosXatolari(s: Son, shakl: Shakl): Mistake[] {
  const { n, d } = s;
  const [n2, d2] = [s.n2!, s.d2!];
  const steps = taqqosQadamlari(s, shakl);
  const [oldin, oxiri] = [steps[0], steps.at(-1)!];
  const v = ikkisi(s, shakl);
  const [t, b] = [turi(s), belgi(s)];
  const joy = (x: string) => ifoda([kasr(n, d), x, kasr(n2, d2)], [1]);
  if (t === "teng")
    return ["<", ">"].map((x) => xato("teng-kasr", x, "Bu kasrlar teng ekan.", `Rasmga qara: bo‘yalgan joyi bir xil. ${kasr(n, d)} va ${kasr(n2, d2)} bir xil qismni bildiradi.`, joy(x), v, oldin));
  const teskari = b === "<" ? ">" : "<";
  const katta = b === "<" ? kasr(n2, d2) : kasr(n, d);
  // Maxraji katta kasrni katta deb o‘ylagan bo‘lsa, shu belgini qo‘yadi
  const aldangan = t !== "maxraj" && teskari === (d > d2 ? ">" : "<");
  return [
    aldangan
      ? xato("katta-maxraj", teskari, "Maxraj katta bo‘lsa, bo‘lak mayda.", t === "surat" ? `Pitsa ${Math.max(d, d2)} kishiga bo‘linsa, bo‘laklar mayda chiqadi. ${Math.min(d, d2)} kishiga bo‘linsa, yirik.` : `Sonlarning kattaligiga aldanma. Avval ikkalasini bir xil bo‘lakka o‘tkazamiz.`, joy(teskari), v, oldin)
      : xato("belgi-teskari", teskari, "Belgi teskari turibdi.", `${katta} katta. Belgining ochiq tomoni kattasiga qaraydi.`, joy(teskari), v, oxiri),
    xato("teng-degan", "=", "Bu kasrlar teng emas.", t === "maxraj" ? `Bo‘laklar bir xil, lekin soni har xil: ${n} ta va ${n2} ta.` : t === "surat" ? `Bo‘laklar soni bir xil, lekin kattaligi har xil.` : `Bir xil bo‘lakka o‘tkazsak, farqi ko‘rinadi.`, joy("="), v, oldin),
  ];
}

/** Uchta kasrdan eng kattasi: maxraji bir xil yoki surati bir xil */
function engKatta(level: number, rng: Rng) {
  const bir = rng() < 0.5;
  const uch = (eng: number) => shuffle(rng, Array.from({ length: eng - 1 }, (_, i) => i + (bir ? 1 : 2))).slice(0, 3);
  const umumiy = bir ? int(rng, 6, 12) : int(rng, 1, 3);
  const sonlar = uch(bir ? umumiy : 12).filter((x) => bir || x > umumiy);
  if (sonlar.length < 3) return engKatta(level, rng);
  const royxat: Son[] = sonlar.map((x) => (bir ? { n: x, d: umumiy } : { n: umumiy, d: x }));
  const tartib = [...royxat].sort((x, y) => x.n * y.d - y.n * x.d).reverse();
  const [eng, orta, kichik] = tartib;
  const yoz = (s: Son) => kasr(s.n, s.d);
  const v: Visual = { t: "kasr", shakl: "lenta", bor: royxat.map((s) => ({ ...s, yozuv: yoz(s) })) };
  const joy = (x: string) => ifoda([x], [0]);
  const birinchi = bir
    ? qadam("nimasi bir xil", "Eng ko‘p nechta bo‘lak olingan?", eng.n, "Suratlarini solishtir.", v)
    : qadam("nimasi bir xil", "Qaysi maxrajda bo‘lak eng yirik?", eng.d, "Maxraj qancha kichik bo‘lsa, bo‘lak shuncha yirik.", v);
  const oxiri = qadam("eng kattasini yozish", bir ? `${eng.n} ta bo‘lagi olingan kasrni yoz.` : `Maxraji ${eng.d} bo‘lgan kasrni yoz.`, yoz(eng), "Uchta kasrdan bittasini ko‘chirib yoz.", v);
  const sabab = bir ? "Bo‘laklar bir xil. Ko‘proq bo‘lak olingan kasr katta." : "Maxraj kichik bo‘lsa, bo‘lak yirik bo‘ladi.";
  return misol("frac", level, {
    form: "eng-katta",
    id: `eng${royxat.map(yoz).join()}`,
    shape: bir ? "eng-maxraj" : "eng-surat",
    prompt: "Eng katta kasr qaysi?",
    visual: { t: "jadval", bosh: [], qator: [royxat.map(yoz)] },
    equation: ["□"],
    answer: yoz(eng),
    steps: [birinchi, oxiri],
    mistakes: [
      xato(bir ? "belgi-teskari" : "katta-maxraj", yoz(kichik), "Bu eng kichigi ekan.", sabab, joy(yoz(kichik)), v, birinchi),
      xato("orta-kasr", yoz(orta), "Undan kattasi ham bor.", `${yoz(orta)} o‘rtada turadi. ${sabab}`, joy(yoz(orta)), v, birinchi),
    ],
  });
}

/* ---------- Mavzu ---------- */

const bitta = (r: Rng, d: [number, number]): Son => {
  const m = int(r, d[0], d[1]);
  return { d: m, n: int(r, 1, m - 1) };
};
const BOLINUVCHI = [4, 6, 8, 10, 12];
function juft(r: Rng, turlar: readonly string[], eng: number): Son {
  const t = pick(r, turlar);
  return top(
    () => {
      if (t === "maxraj") {
        const d = int(r, 4, eng);
        return { d, d2: d, n: int(r, 1, d), n2: int(r, 1, d) };
      }
      if (t === "surat") {
        const n = int(r, 1, 3);
        return { n, n2: n, d: int(r, n + 1, eng), d2: int(r, n + 1, eng) };
      }
      const D = pick(r, BOLINUVCHI.filter((x) => x <= Math.max(eng, 8)));
      const kd = pick(r, [2, 3, 4, 5].filter((x) => D % x === 0 && x < D));
      const kn = int(r, 1, kd - 1);
      const n = t === "teng" ? (kn * D) / kd : int(r, 1, D - 1);
      return r() < 0.5 ? { n: kn, d: kd, n2: n, d2: D } : { n, d: D, n2: kn, d2: kd };
    },
    (s) => turi(s) === t && !(s.n === s.n2 && s.d === s.d2) && s.n < s.d && s.n2! < s.d2!,
  );
}
const shaklOf = (form: Form): Shakl => (form.includes("lenta") ? "lenta" : "doira");

export default mavzu<Form, Son>({
  id: "frac",
  grade: 4,
  order: 6,
  title: "Kasr nima? Taqqoslash",
  uyda: "Nonni 4 ta teng bo‘lakka bo‘ling. 1 ta bo‘lagi 1/4, 3 tasi 3/4 ekanini ko‘rsating.",
  sign: "3/4",
  keys: ["frac"],
  maslahat: "Maxraj — hamma bo‘laklar. Surat — olingan bo‘laklar.",
  mistakeNames: {
    teskari: "Surat bilan maxrajni almashtiradi",
    boyalmagan: "Olingan o‘rniga qolgan qismini yozadi",
    "qism-qism": "Maxrajga hamma bo‘lakni emas, qolganini yozadi",
    "faqat-surat": "Kasr o‘rniga faqat bo‘laklar sonini yozadi",
    "katta-maxraj": "Maxraji katta kasrni katta deb o‘ylaydi",
    "belgi-teskari": "Katta va kichik belgisini teskari qo‘yadi",
    "teng-degan": "Har xil kasrlarni teng deb o‘ylaydi",
    "teng-kasr": "Teng kasrlarni (1/2 va 2/4) tanimaydi",
    "orta-kasr": "Eng kattasini topmay, o‘rtachasini oladi",
  },
  lesson: [
    { title: "Pitsani teng bo‘lamiz", text: "Pitsa 4 ta teng bo‘lakka kesildi. Bitta bo‘lagi — to‘rtdan bir.", visual: rasm("doira", 4, 1), label: "1/4" },
    { title: "Surat va maxraj", text: "Maxraj 4: nechta bo‘lakka kesganimiz. Surat 3: nechtasini olganimiz.", visual: rasm("doira", 4, 3), label: "3/4 — to‘rtdan uch" },
    { title: "Bo‘laklar teng bo‘lsin", text: "Lenta 5 ta teng bo‘lakka bo‘lingan. 2 tasi bo‘yalgan.", visual: rasm("lenta", 5, 2), label: "2/5 — beshdan ikki" },
    { title: "Maxraji bir xil", text: "Bo‘laklar bir xil. Ko‘proq bo‘lak olingani katta.", visual: ikkisi({ n: 3, d: 8, n2: 5, d2: 8 }), label: "3/8 < 5/8" },
    { title: "Surati bir xil", text: "8 kishiga bo‘linsa, bo‘lak mayda. 3 kishiga bo‘linsa, yirik.", visual: ikkisi({ n: 1, d: 3, n2: 1, d2: 8 }, "doira"), label: "1/3 > 1/8" },
    { text: "Endi o‘zing! Pitsaning qancha qismi bo‘yalgan? Kasr qilib yoz.", visual: rasm("doira", 6, 5), ask: { answer: "5/6", hint: "Avval bo‘yalgan bo‘laklar, keyin chiziq, keyin hammasi." } },
    { text: "2/7 va 4/7. Qaysi belgi mos?", visual: ikkisi({ n: 2, d: 7, n2: 4, d2: 7 }), ask: { answer: "<", expr: ["2/7", "□", "4/7"], hint: "2 ta bo‘lak 4 ta bo‘lakdan kam." } },
  ],
  yasa(form, s, level, rng) {
    if (form === "eng-katta") return engKatta(level, rng);
    const { n, d } = s;
    const shakl = shaklOf(form);
    if (form.startsWith("taqqos") || form === "masala-taqqos") {
      const [x, y] = [kasr(n, d), kasr(s.n2!, s.d2!)];
      const p = misol("frac", level, {
        form,
        shape: `taqqos-${turi(s)}`,
        prompt: form === "masala-taqqos" ? `Nodir pitsaning ${x} qismini, Zumrad ${y} qismini yedi. Ularni solishtir. Qaysi belgi mos?` : "Qaysi biri katta? Belgisini qo‘y.",
        equation: [x, "□", y],
        answer: belgi(s),
        steps: taqqosQadamlari(s, shakl === "doira" && form !== "taqqos-doira" ? "lenta" : shakl),
        mistakes: taqqosXatolari(s, shakl === "doira" && form !== "taqqos-doira" ? "lenta" : shakl),
      });
      if (form === "taqqos-doira" || form === "taqqos-lenta") p.visual = ikkisi(s, shakl);
      return p;
    }
    const qoldi = form === "masala-qoldi";
    const royxat = qoldi ? QOLDI : OLINDI;
    const no = form.startsWith("masala") ? int(rng, 0, royxat.length - 1) : undefined;
    const oq = form === "oq-yoz";
    const v: Visual = oq ? { t: "line", from: 0, to: d, start: 0, hops: [], labels: "tens", belgi: d, bol: d, nuqta: n } : rasm(form.startsWith("masala") ? "doira" : shakl, d, n);
    const steps = oq
      ? [
          qadam("maxrajni topish", "0 dan 1 gacha nechta teng bo‘lak? Bu — maxraj.", d, "Chiziqchalar orasini sana, nuqtalarni emas.", v),
          qadam("suratni topish", "0 dan strelkagacha nechta bo‘lak? Bu — surat.", n, "0 dan boshlab bittadan sakrab sana.", v),
          qadam("kasrni yozish", `Surat ${n}, maxraj ${d}. Kasrni yoz.`, kasr(n, d), KASR_YORDAM, v),
        ]
      : oqishQadamlari(s, v, qoldi);
    const p = misol("frac", level, {
      form,
      no,
      id: `${qoldi ? "q" : ""}${kasr(n, d)}`,
      shape: qoldi ? "qoldi" : "oqish",
      prompt: {
        "doira-yoz": "Doiraning qancha qismi bo‘yalgan?",
        "doira-tanla": "Doiraning qancha qismi bo‘yalgan?",
        "lenta-yoz": "Lentaning qancha qismi bo‘yalgan?",
        boya: `Pitsa ${d} ta teng bo‘lakka kesilgan. ${n} tasini bo‘ya. Qaysi kasr chiqdi?`,
        "boya-lenta": `Maxraji ${d}, surati ${n} bo‘lgan kasr. Shuncha bo‘lakni bo‘ya. Qaysi kasr chiqdi?`,
        "oq-yoz": "Strelka qaysi kasrni ko‘rsatyapti?",
        masala: no === undefined ? "" : royxat[no](s),
        "masala-qoldi": no === undefined ? "" : royxat[no](s),
      }[form as string]!,
      equation: ["□"],
      answer: kasr(qoldi ? d - n : n, d),
      steps,
      mistakes: oqishXatolari(s, v, qoldi).map((m) => ({ ...m, redo: { ...steps[steps.findIndex((x) => x.tag === m.redo.tag)] } })),
    });
    if (!form.startsWith("masala")) p.visual = v;
    if (form.startsWith("boya")) {
      p.visual = rasm(shakl, d, 0);
      p.interact = { t: "boya", shakl, d, n: 0 };
      p.action = "Bo‘lakka tegsang, bo‘yaladi.";
    }
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [kasr(n, d + 1), kasr(1, d)]);
    return p;
  },
  darajalar: [
    { turlar: ["doira-yoz", "boya", "lenta-yoz"], son: (r) => bitta(r, [2, 8]) },
    { turlar: ["lenta-yoz", "doira-tanla", "boya-lenta"], son: (r) => bitta(r, [3, 10]) },
    { turlar: ["taqqos-doira", "boya-lenta", "taqqos-lenta"], son: (r, f) => (f === "boya-lenta" ? bitta(r, [4, 12]) : juft(r, ["maxraj"], 9)) },
    { turlar: ["oq-yoz", "taqqos-lenta"], son: (r, f) => (f === "oq-yoz" ? bitta(r, [3, 10]) : juft(r, ["maxraj", "surat"], 9)) },
    { turlar: ["taqqos-doira", "oq-yoz", "taqqos-lenta"], son: (r, f) => (f === "oq-yoz" ? bitta(r, [5, 12]) : juft(r, ["surat"], 10)) },
    { turlar: ["taqqos-lenta", "oq-yoz", "taqqos-doira"], son: (r, f) => (f === "oq-yoz" ? bitta(r, [7, 14]) : juft(r, ["surat", "yarim", "teng"], 10)) },
    { turlar: ["masala", "taqqos-son"], son: (r, f) => (f === "masala" ? bitta(r, [3, 12]) : juft(r, ["maxraj", "surat"], 15)) },
    { turlar: ["taqqos-son", "eng-katta", "masala-qoldi"], son: (r, f) => (f === "masala-qoldi" ? bitta(r, [4, 12]) : juft(r, ["maxraj", "surat", "yarim"], 20)) },
    { turlar: ["masala-taqqos", "masala-qoldi", "masala", "taqqos-son"], son: (r, f) => (f === "masala" || f === "masala-qoldi" ? bitta(r, [5, 15]) : juft(r, ["maxraj", "surat", "yarim"], 15)) },
    { turlar: ["taqqos-son", "eng-katta", "masala-taqqos", "masala-qoldi", "taqqos-son"], son: (r, f) => (f === "masala-qoldi" ? bitta(r, [6, 20]) : juft(r, ["surat", "yarim", "teng", "yarim"], 25)) },
  ],
  birga: [["doira-yoz", { n: 3, d: 5 }], ["taqqos-lenta", { n: 4, d: 9, n2: 7, d2: 9 }], ["taqqos-doira", { n: 1, d: 4, n2: 1, d2: 6 }]],
  oson(p, r) {
    if (p.shape.startsWith("taqqos")) return ["taqqos-lenta", juft(r, [p.shape.slice(7)], 6)];
    if (p.shape.startsWith("eng")) return ["taqqos-lenta", juft(r, [p.shape.slice(4)], 6)];
    return p.shape === "qoldi" ? ["masala-qoldi", bitta(r, [3, 5])] : ["doira-yoz", bitta(r, [3, 6])];
  },
});
