import { ifoda, mavzu, misol, qadam, top, variantlar, xato, yoz } from "@/lib/mavzu";
import { int, shuffle } from "@/lib/rng";
import type { Mistake, Rng, Step, Visual } from "@/lib/types";

/** oqi: o‘qdan yoki termometrdan o‘qish. nolga: 0 ga yetish uchun nechta kerak */
type Tur = "oqi" | "taqqos" | "eng" | "nolga";
interface Son {
  t: Tur;
  a: number;
  b: number;
  /** eng: solishtiriladigan sonlar */
  hammasi?: number[];
}
type Form = "termo-yoz" | "termo-tanla" | "lift-yoz" | "oq-yoz" | "sakra" | "taqqos-oq" | "taqqos-son" | "nol-oq" | "nol-yoz" | "eng-katta" | "eng-kichik" | "masala";

/* ---------- Rasmlar ---------- */

/** Chegara: sonlar sig‘adigan, 5 yoki 10 ga karrali */
const chegara = (...sonlar: number[]) => {
  const eng = Math.max(...sonlar.map(Math.abs));
  return eng <= 9 ? 10 : eng <= 14 ? 15 : Math.ceil((eng + 1) / 10) * 10;
};
const oq = (R: number) => ({ from: -R, to: R, start: 0, hops: [], labels: "tens" as const, qadam: R <= 20 ? 1 : R <= 50 ? 5 : 10, belgi: R <= 15 ? 5 : R <= 40 ? 10 : R <= 50 ? 25 : 50 });
const termo = (a: number): Visual => ({ t: "termo", from: -chegara(a), to: chegara(a), at: a, savol: true });
const lift = (a: number): Visual => ({ t: "termo", lift: true, from: -4, to: 4, at: a, savol: true });
const belgilar = (...sonlar: number[]): Visual => ({ t: "line", ...oq(chegara(...sonlar)), nishon: sonlar });

/* ---------- Yechim va xatolar ---------- */

const uzoq = (n: number, tik = false) => (n < 0 ? (tik ? "pastda" : "chapda") : tik ? "yuqorida" : "o‘ngda");

function oqishQadamlari(a: number, v: Visual, tik: boolean): Step[] {
  const tomon = uzoq(a, tik);
  return [
    qadam("0 dan sanash", `0 dan necha qadam ${tomon}?`, Math.abs(a), "0 dan boshlab bittadan sana.", v),
    qadam("ishorasini qo‘yish", a < 0 ? `0 dan ${tomon} sonlar manfiy. Minus bilan yoz.` : `0 dan ${tomon} sonlar musbat. Sonni yoz.`, a, a < 0 ? `Avval minus, keyin ${-a}.` : `Minus kerak emas. Faqat ${a}.`, v),
  ];
}
function oqishXatolari(a: number, v: Visual, tik: boolean, joy: (n: number) => Visual): Mistake[] {
  const q = oqishQadamlari(a, v, tik);
  const tomon = uzoq(a, tik);
  const aks = -10 - a;
  return [
    a < 0
      ? xato("ishora-unutilgan", -a, "Minus qolib ketibdi.", `Bu son 0 dan ${tomon} turibdi. Bunday sonlar manfiy, oldiga minus qo‘yamiz.`, joy(-a), v, q[1])
      : xato("ortiqcha-minus", -a, "Bu yerda minus kerak emas.", `Bu son 0 dan ${tomon} turibdi. Bunday sonlar musbat.`, joy(-a), v, q[1]),
    ...(a < 0 && aks < 0 && aks !== a ? [xato("teskari-sanagan", aks, "0 dan boshlab sanaymiz.", `Sen −10 dan boshlab sanabsan. Qadamlarni har doim 0 dan sanaymiz.`, joy(aks), v, q[0])] : []),
    ...[a + 1, a - 1].map((n) => xato("bir-farq", n, "Javobing juda yaqin!", "Bitta qadamga adashibsan. 0 ning o‘zini sanamaymiz.", joy(n), v, q[0])),
  ];
}

const belgi = ({ a, b }: Son) => (a < b ? "<" : ">");
function taqqosQadamlari(s: Son): Step[] {
  const { a, b } = s;
  const v = belgilar(a, b);
  const uzoqligi = (n: number) => qadam("0 dan uzoqligi", `${yoz(n)} soni 0 dan necha qadam chapda?`, -n, "Minusini olib tashlasang, qadamlar soni chiqadi.", v);
  return [
    ...(a < 0 && b < 0 ? [uzoqligi(a), uzoqligi(b)] : [qadam("chapdagisini topish", "Qaysi biri chaproqda turadi? Shu sonni yoz.", Math.min(a, b), "Manfiy sonlar 0 dan chapda, musbatlari o‘ngda.", v)]),
    qadam("belgini qo‘yish", `${yoz(Math.min(a, b))} chaproqda, demak, u kichik. Qaysi belgi mos?`, belgi(s), "Belgining ochiq tomoni kattasiga qaraydi.", v, [a, "□", b]),
  ];
}
function taqqosXatolari(s: Son): Mistake[] {
  const { a, b } = s;
  const v = belgilar(a, b);
  const q = taqqosQadamlari(s);
  const teskari = belgi(s) === "<" ? ">" : "<";
  const joy = (x: string) => ifoda([a, x, b], [1]);
  const [kichik, katta] = [Math.min(a, b), Math.max(a, b)];
  const ikkisi = a < 0 && b < 0;
  return [
    ikkisi
      ? xato("kattasi-katta", teskari, "Manfiy sonlarda aksincha.", `${-kichik} soni ${-katta} dan katta. Lekin ${yoz(kichik)} soni 0 dan uzoqroqda, chapda. U kichik.`, joy(teskari), v, q[0])
      : -kichik > katta
        ? xato("ishora-unutilgan", teskari, "Minusga ham qaraymiz.", `${yoz(kichik)} manfiy, u 0 dan chapda. Manfiy son har doim ${katta === 0 ? "0" : "musbat son"}dan kichik.`, joy(teskari), v, q[0])
        : xato("belgi-teskari", teskari, "Belgi teskari turibdi.", `${yoz(katta)} katta. Belgining ochiq tomoni kattasiga qaraydi.`, joy(teskari), v, q.at(-1)!),
    xato("teng-degan", "=", "Bu sonlar teng emas.", a === -b ? `Ular 0 dan bir xil uzoqlikda. Lekin biri chapda, biri o‘ngda turadi.` : `Son o‘qida ular ikki xil joyda turadi.`, joy("="), v, q[0]),
  ];
}

/* ---------- Mavzu ---------- */

const MASALA = [
  (a: string, b: string) => `Toshkentda ${a} daraja, Nurotada ${b} daraja. Haroratlarni solishtir. Qaysi belgi mos?`,
  (a: string, b: string) => `Kecha havo ${a} daraja edi, bugun ${b} daraja. Haroratlarni solishtir. Qaysi belgi mos?`,
  (a: string, b: string) => `O‘yinda Nodirda ${a} ball, Zumradda ${b} ball bor. Ballarni solishtir. Qaysi belgi mos?`,
];

const oqi = (r: Rng, eng: number): Son => ({ t: "oqi", b: 0, a: top(() => int(r, -eng, Math.ceil(eng / 2)), (a) => a !== 0 && a % 5 !== 0) });
const ikkita = (r: Rng, eng: number): Son =>
  top(
    () => ({ t: "taqqos" as const, a: int(r, -eng, Math.ceil(eng / 2)), b: int(r, -eng, Math.ceil(eng / 2)) }),
    // Belgilari bir-biriga yopishib qolmasin; ikkalasi ham musbat bo‘lmasin
    (s) => Math.abs(s.a - s.b) >= Math.max(2, chegara(s.a, s.b) / 6) && Math.min(s.a, s.b) < 0,
  );
const nolga = (r: Rng, eng: number): Son => ({ t: "nolga", a: -int(r, 2, eng), b: 0 });
/** To‘rtta son: kamida ikkitasi manfiy */
const tort = (r: Rng, eng: number): Son => {
  const hammasi = top(
    () => Array.from({ length: 4 }, () => int(r, -eng, Math.ceil(eng * 0.6))),
    (x) => {
      const t = [...x].sort((a, b) => a - b);
      // Son o‘qida belgilari bir-biridan uzoqroq tursin
      return t.every((n, i) => !i || n - t[i - 1] >= chegara(...x) / 4) && new Set(x.map(Math.abs)).size === 4 && x.filter((n) => n < 0).length >= 2 && t[3] >= 0;
    },
  );
  return { t: "eng", a: 0, b: 0, hammasi: shuffle(r, hammasi) };
};

function engMisoli(form: "eng-katta" | "eng-kichik", { hammasi = [] }: Son, level: number) {
  const tartib = [...hammasi].sort((x, y) => x - y);
  const katta = form === "eng-katta";
  const javob = katta ? tartib[3] : tartib[0];
  const manfiy = tartib.filter((n) => n < 0);
  const v = belgilar(...hammasi);
  const joy = (n: number) => ifoda([n], [0]);
  const birinchi = qadam("manfiylarini ajratish", "Son o‘qida 0 dan chapda nechta son turibdi?", manfiy.length, `Bular manfiy, oldida minusi bor. Eng ${katta ? "kattasi ular orasida emas" : "kichigi shular orasida"}.`, v);
  const oxiri = qadam("eng chetdagisini topish", katta ? "Son o‘qida eng o‘ngdagi son qaysi?" : "Son o‘qida eng chapdagi son qaysi?", javob, katta ? "O‘ngga borgan sari sonlar kattalashadi." : "Chapga borgan sari sonlar kichrayadi.", v);
  // Minusga qaramay solishtirsa, shu son chiqadi
  const kozi = [...hammasi].sort((x, y) => Math.abs(x) - Math.abs(y));
  const aldangan = katta ? kozi[3] : kozi[0];
  const ikkinchi = katta ? tartib[2] : manfiy[1];
  const nega = katta
    ? `${yoz(aldangan)} soni 0 dan uzoqda, lekin u manfiy. Manfiy son musbatdan kichik.`
    : aldangan > 0
      ? `${aldangan} musbat, u 0 dan o‘ngda. Eng kichigi chapda turadi.`
      : aldangan === 0
        ? "0 manfiy sonlardan katta. Eng kichigi chapda turadi."
        : `${yoz(aldangan)} soni 0 ga yaqin. Chapga borgan sari sonlar kichrayadi.`;
  const royxat = hammasi.map((n) => yoz(n) as string);
  return misol("neg", level, {
    form,
    id: `${form}${royxat.join()}`,
    shape: form,
    prompt: `Eng ${katta ? "katta" : "kichik"} son qaysi?`,
    visual: { t: "jadval", bosh: [], qator: [royxat.slice(0, 2), royxat.slice(2)] },
    equation: ["□"],
    answer: yoz(javob) as string,
    steps: [birinchi, oxiri],
    mistakes: [
      xato("ishora-unutilgan", aldangan, "Minusga ham qaraymiz.", nega, joy(aldangan), v, birinchi),
      xato("orta-son", ikkinchi, katta ? "Undan kattasi ham bor." : "Undan kichigi ham bor.", `Son o‘qiga qara. ${katta ? "O‘ngroqda" : "Chaproqda"} yana bitta son turibdi.`, joy(ikkinchi), v, oxiri),
    ],
  });
}

export default mavzu<Form, Son>({
  id: "neg",
  grade: 5,
  order: 7,
  title: "Manfiy sonlar",
  uyda: "Ob-havoni birga qarang. Bugun necha daraja, qayer eng sovuq? Minus sonlarni taqqoslang.",
  sign: "−3",
  keys: ["minus"],
  maslahat: "0 dan chapdagi va pastdagi sonlar manfiy.",
  mistakeNames: {
    "ishora-unutilgan": "Minusni unutadi yoki unga qaramaydi",
    "ortiqcha-minus": "Kerak bo‘lmagan joyda minus qo‘yadi",
    "teskari-sanagan": "0 dan emas, boshqa sondan sanaydi",
    "bir-farq": "Sanashda bitta qadamga adashadi",
    "kattasi-katta": "−7 ni −3 dan katta deb o‘ylaydi",
    "belgi-teskari": "Katta va kichik belgisini teskari qo‘yadi",
    "teng-degan": "−4 va 4 ni teng deb o‘ylaydi",
    "orta-son": "Eng chetdagi sonni topmaydi",
  },
  lesson: [
    { title: "Sovuq havo", text: "0 dan past harorat minus bilan yoziladi. Hozir 6 daraja sovuq.", visual: { t: "termo", from: -10, to: 10, at: -6 }, label: "−6 daraja" },
    { title: "0 dan chapda nima bor?", text: "0 dan o‘ngda musbat sonlar. Chapda manfiy sonlar turadi.", visual: { t: "line", ...oq(10), belgi: 2 }, label: "−2 manfiy, 2 musbat" },
    { title: "Yerto‘laga tushamiz", text: "Lift 0 dan 3 qavat pastga tushdi. Bu — minus uchinchi qavat.", visual: { t: "termo", lift: true, from: -4, to: 4, start: 0, at: -3 }, label: "0 − 3 = −3" },
    { title: "Qaysi biri kichik?", text: "−7 soni −3 dan chaproqda. Demak, −7 kichik.", visual: belgilar(-7, -3), label: "−7 < −3" },
    { text: "Endi o‘zing! Termometr necha darajani ko‘rsatyapti?", visual: termo(-4), ask: { answer: "−4", hint: "0 dan 4 qadam pastda. Avval minusni bos." } },
    { text: "−8 va 2. Qaysi belgi mos?", visual: belgilar(-8, 2), ask: { answer: "<", expr: ["−8", "□", "2"], hint: "Chaproqdagi son kichik." } },
  ],
  yasa(form, s, level, rng) {
    if (form === "eng-katta" || form === "eng-kichik") return engMisoli(form, s, level);
    const { t, a, b } = s;
    if (t === "taqqos") {
      const no = form === "masala" ? int(rng, 0, MASALA.length - 1) : undefined;
      const p = misol("neg", level, {
        form,
        no,
        shape: `taqqos${a < 0 && b < 0 ? "manfiy" : -Math.min(a, b) > Math.max(a, b) ? "uzoq" : "yaqin"}`,
        prompt: no === undefined ? "Qaysi biri katta? Belgisini qo‘y." : MASALA[no](yoz(a) as string, yoz(b) as string),
        equation: [a, "□", b],
        answer: belgi(s),
        steps: taqqosQadamlari(s),
        mistakes: taqqosXatolari(s),
      });
      if (form === "taqqos-oq") p.visual = belgilar(a, b);
      return p;
    }
    if (t === "nolga") {
      const v: Visual = { t: "line", ...oq(chegara(a)), start: a, hops: [-a] };
      const n = -a;
      const joy = (x: number) => ifoda([a, "+", x, "=", 0], [2]);
      const steps = [
        qadam("0 dan uzoqligi", `${yoz(a)} soni 0 dan necha qadam chapda?`, n, "0 dan chapga qarab sana.", v),
        qadam("0 ga qaytish", "0 ga qaytamiz: o‘ngga yuramiz. Nechta qo‘shamiz?", n, "O‘ngga yurish — qo‘shish. Minus kerak emas.", v, [a, "+", "□", "=", 0]),
      ];
      const p = misol("neg", level, {
        form,
        shape: "nolga",
        prompt: form === "nol-oq" ? `${yoz(a)} dan 0 gacha sakradik. Nechta qo‘shildi?` : `${yoz(a)} ga nechta qo‘shsak, 0 bo‘ladi?`,
        equation: [a, "+", "□", "=", 0],
        answer: String(n),
        steps,
        mistakes: [
          xato("ortiqcha-minus", a, "Bu yerda minus kerak emas.", `0 ga yetish uchun o‘ngga yuramiz. O‘ngga yurganda musbat son qo‘shiladi.`, joy(a), v, steps[1]),
          ...[n + 1, n - 1].map((x) => xato("bir-farq", x, "Javobing juda yaqin!", "Bitta qadamga adashibsan. Boshlagan joyimizni sanamaymiz.", joy(x), v, steps[0])),
        ],
      });
      if (form === "nol-oq") p.visual = v;
      return p;
    }
    const tik = form.startsWith("termo") || form === "lift-yoz";
    const sakra = form === "sakra";
    const n = Math.abs(a);
    const R = chegara(a);
    const v: Visual = form === "lift-yoz" ? lift(a) : tik ? termo(a) : { t: "line", ...oq(R), nuqta: a };
    const joy = (x: number) => (sakra ? ifoda([0, a < 0 ? "−" : "+", n, "=", x], [4]) : ifoda([x], [0]));
    const p = misol("neg", level, {
      form,
      ...(!sakra && { id: yoz(a) as string }),
      shape: `oqi${a < 0 ? "manfiy" : "musbat"}`,
      prompt: {
        "termo-yoz": "Termometr necha darajani ko‘rsatyapti?",
        "termo-tanla": "Termometr necha darajani ko‘rsatyapti?",
        "lift-yoz": "Lift nechanchi qavatda turibdi?",
        "oq-yoz": "Strelka qaysi sonni ko‘rsatyapti?",
        sakra: `Qoplonvoy 0 da turibdi. ${a < 0 ? "Chapga" : "O‘ngga"} ${n} qadam sakrasin. Qayerga boradi?`,
      }[form as string]!,
      equation: sakra ? [0, a < 0 ? "−" : "+", n, "=", "□"] : ["□"],
      answer: yoz(a) as string,
      steps: oqishQadamlari(a, v, tik),
      mistakes: oqishXatolari(a, v, tik, joy),
    });
    p.visual = v;
    if (sakra) {
      p.visual = { t: "line", ...oq(R) };
      p.interact = { t: "hop", from: -R, to: R, start: 0, labels: "tens", belgi: 5, steps: [-1, 1] };
      p.action = "0 dan chapda manfiy sonlar turadi.";
    }
    if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [a + 2, a - 2]);
    return p;
  },
  darajalar: [
    { turlar: ["termo-yoz", "sakra", "termo-tanla", "lift-yoz"], son: (r, f) => oqi(r, f === "lift-yoz" ? 4 : 9) },
    { turlar: ["termo-tanla", "oq-yoz", "termo-yoz"], son: (r) => oqi(r, 14) },
    { turlar: ["taqqos-oq", "oq-yoz", "termo-tanla"], son: (r, f) => (f === "taqqos-oq" ? ikkita(r, 9) : oqi(r, 14)) },
    { turlar: ["taqqos-oq", "nol-oq", "oq-yoz"], son: (r, f) => (f === "taqqos-oq" ? ikkita(r, 14) : f === "nol-oq" ? nolga(r, 14) : oqi(r, 19)) },
    { turlar: ["taqqos-oq", "nol-oq"], son: (r, f) => (f === "taqqos-oq" ? ikkita(r, 19) : nolga(r, 19)) },
    { turlar: ["taqqos-oq", "nol-oq"], son: (r, f) => (f === "taqqos-oq" ? ikkita(r, 45) : nolga(r, 45)) },
    { turlar: ["taqqos-son", "nol-yoz"], son: (r, f) => (f === "taqqos-son" ? ikkita(r, 20) : nolga(r, 50)) },
    { turlar: ["taqqos-son", "eng-kichik", "eng-katta"], son: (r, f) => (f === "taqqos-son" ? ikkita(r, 60) : tort(r, 20)) },
    { turlar: ["masala", "taqqos-son", "nol-yoz"], son: (r, f) => (f === "masala" ? ikkita(r, 25) : f === "nol-yoz" ? nolga(r, 99) : ikkita(r, 90)) },
    { turlar: ["eng-kichik", "masala", "eng-katta", "taqqos-son", "nol-yoz"], son: (r, f) => (f.startsWith("eng") ? tort(r, 60) : f === "nol-yoz" ? nolga(r, 200) : ikkita(r, f === "masala" ? 35 : 95)) },
  ],
  birga: [["termo-yoz", { t: "oqi", a: -7, b: 0 }], ["oq-yoz", { t: "oqi", a: -3, b: 0 }], ["taqqos-oq", { t: "taqqos", a: -8, b: -2 }]],
  oson(p, r) {
    if (p.shape.startsWith("oqi")) return ["termo-yoz", top(() => oqi(r, 9), (s) => s.a < 0 === p.shape.endsWith("manfiy"))];
    if (p.shape === "nolga") return ["nol-oq", nolga(r, 9)];
    if (p.shape.startsWith("eng")) return [p.shape as Form, tort(r, 9)];
    const manfiy = p.shape.endsWith("manfiy");
    return ["taqqos-oq", top(() => ikkita(r, 9), (s) => (s.a < 0 && s.b < 0) === manfiy)];
  },
});
