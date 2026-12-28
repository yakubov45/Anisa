/** Ustun usulida qo‘shish va ayirish: 3- va 4-sinf mavzulari faqat sonlar oralig‘i va masalalari bilan farq qiladi. */
import { misol, mavzu, qadam, top, variantlar, xato, yoz } from "./mavzu";
import { int } from "./rng";
import type { LessonScreen, Mistake, Rng, Step, Topic, Visual } from "./types";

export type Amal = "+" | "−";
export interface UstunSon {
  a: number;
  b: number;
  op: Amal;
}
export type UstunForm =
  | "xona-yoz" | "xona-tanla"
  | "sakra" | "oq-yoz"
  | "lenta-yoz" | "lenta-bosh"
  | "ustun-yoz" | "son-yoz" | "son-tanla" | "son-bosh" | "son-bosh2"
  | "masala";

const NOM = ["Birliklar", "O‘nliklar", "Yuzliklar", "Minglar", "O‘n minglar", "Yuz minglar"];
const BITTA = ["birlik", "o‘nlik", "yuzlik", "minglik", "o‘n minglik", "yuz minglik"];
const kichik = (s: string) => s[0].toLowerCase() + s.slice(1);

/** Birlikdan boshlab xonama-xona raqamlar */
const xonalar = (n: number, len: number) => Array.from({ length: len }, (_, i) => Math.floor(n / 10 ** i) % 10);

function hisob({ a, b, op }: UstunSon) {
  const javob = op === "+" ? a + b : a - b;
  const len = Math.max(String(a).length, String(javob).length);
  const [A, B, R] = [a, b, javob].map((n) => xonalar(n, len));
  /** + da i-xonaga dildan kelgani, − da i-xonadan qarzga berilgani */
  const kirdi = Array<number>(len + 1).fill(0);
  /** i-xonada hisoblanadigan birinchi son */
  const son = A.map((x, i) => {
    if (op === "+") {
      kirdi[i + 1] = x + B[i] + kirdi[i] >= 10 ? 1 : 0;
      return x;
    }
    const bor = x - kirdi[i];
    kirdi[i + 1] = bor < B[i] ? 1 : 0;
    return bor + 10 * kirdi[i + 1];
  });
  return { javob, len, A, B, R, kirdi, son, bXona: String(b).length, dilda: kirdi.some(Boolean) };
}
type Hisob = ReturnType<typeof hisob>;

/** i-xona hisoblanayotganda tepadagi sonning ko‘rinishi: qarz zanjiri bilan */
function holat(h: Hisob, i: number): number[] {
  const out = h.A.map((x, j) => (j <= i ? h.son[j] : x));
  if (h.kirdi[i + 1]) for (let j = i + 1; j < h.len; j++) {
    if (h.A[j] > 0) {
      out[j] = h.A[j] - 1;
      break;
    }
    out[j] = 9;
  }
  return out;
}

function qadamlar(s: UstunSon, rasmli: boolean) {
  const h = hisob(s);
  const { a, b, op } = s;
  const { A, B, R, kirdi, son, len } = h;
  const teskari = <T,>(x: T[]) => [...x].reverse();

  const ustun = (i: number, natija = `?${teskari(R.slice(0, i)).join("")}`): Visual => {
    const tepa = op === "+" ? A.map((_, j) => (j <= i && kirdi[j] ? "1" : "")) : holat(h, i).map((x, j) => (x === A[j] ? "" : String(x)));
    return { t: "column", a, b, op, result: natija, glow: i, ...(tepa.some(Boolean) && { tepa: teskari(tepa), ochirilgan: op === "−" }) };
  };
  const jadval = (i: number): Visual =>
    op === "+"
      ? { t: "xona", qator: [teskari(A), teskari(B)], glow: i }
      : { t: "xona", qator: [teskari(holat(h, i).map((x, j) => (j < i ? R[j] : x)))], xira: teskari(B.map((x, j) => (j === i ? x : 0))), glow: i };

  const xona = (i: number): Step | null => {
    if (i >= String(a).length || (i >= h.bXona && !kirdi[i])) return null;
    const [x, y, nom] = [son[i], B[i], NOM[i]];
    const birinchi = i === 0 ? "Birliklardan boshlaymiz. " : `${nom}: `;
    const rasm = rasmli ? jadval(i) : ustun(i);
    if (op === "+") {
      const bor = i < h.bXona;
      const jami = x + y + kirdi[i];
      const [ask, ex] = kirdi[i]
        ? bor
          ? [`${nom}: ${x} + ${y} va dildagi 1. Nechta?`, [x, "+", y, "+", 1]]
          : [`${nom}: ${x} va dildagi 1. Nechta?`, [x, "+", 1]]
        : [`${birinchi}${x} + ${y} nechta?`, [x, "+", y]];
      const hint = kirdi[i]
        ? bor ? `Avval ${x} + ${y} ni top. Keyin dildagi 1 ni qo‘sh.` : "Chapdagi xonaga 1 ta o‘tgan edi. Uni qo‘sh."
        : x + y >= 10 ? `${x} ga ${10 - x} qo‘shsak, 10 bo‘ladi. Yana ${x + y - 10} qoldi.`
        : Math.min(x, y) === 0 ? "0 qo‘shilsa, son o‘zgarmaydi."
        : `${Math.max(x, y)} dan keyin yana ${Math.min(x, y)} ta sana.`;
      return qadam(`${kichik(nom)}ni qo‘shish`, ask, jami, hint, rasm, [...ex, "=", "□"]);
    }
    const qarz = kirdi[i + 1];
    const ask =
      qarz && kirdi[i]
        ? A[i] === 0
          ? `0 edi. 10 ta oldik, 1 tasini berdik. ${x} − ${y} nechta?`
          : `1 tasini berdik, 1 ta ${BITTA[i + 1]} oldik. ${x} − ${y} nechta?`
        : qarz ? `1 ta ${BITTA[i + 1]} olamiz. ${x} − ${y} nechta?`
        : kirdi[i] ? `${nom}dan 1 tasi berilgan. ${x} − ${y} nechta?`
        : `${birinchi}${x} − ${y} nechta?`;
    const hint =
      x > 10 && x - 10 < y ? `Avval ${x - 10} ni ayir, 10 qoladi. Keyin yana ${y - (x - 10)} ni ayir.`
      : x === 10 ? `${y} ga nechta qo‘shsak, 10 bo‘ladi?`
      : y === 0 ? "0 ayirilsa, son o‘zgarmaydi."
      : `${x} dan orqaga ${y} ta sana.`;
    return qadam(`${kichik(nom)}ni ayirish`, ask, x - y, hint, rasm, [x, "−", y, "=", "□"]);
  };
  const har = A.map((_, i) => xona(i));
  const oxiri = qadam("javobni o‘qish", "Endi hammasini o‘qi. Javob nechta?", h.javob, "Chiziq ostidagi raqamlarni chapdan o‘ngga yoz.", {
    ...(ustun(len - 1, String(h.javob)) as Extract<Visual, { t: "column" }>),
    glow: undefined,
  });
  return { h, har, hammasi: [...har.filter((s): s is Step => !!s), oxiri], ustun };
}

function xatolar(s: UstunSon, rasmli: boolean): Mistake[] {
  const { a, b, op } = s;
  const { h, har, ustun } = qadamlar(s, rasmli);
  const { A, B, kirdi, son, javob } = h;
  const list: Mistake[] = [];
  const bor = har.filter((x): x is Step => !!x);
  const redo = (i: number) => har[i] ?? har[i - 1] ?? bor[0];
  const add = (type: string, answer: number | string, i: number, title: string, why: string, visual: Visual, qayta: Step = redo(i)) =>
    list.push(xato(type, answer, title, why, { t: "column", a, b, op, result: yoz(answer), glow: i }, visual, qayta));
  const qarzlar = A.map((_, i) => i).filter((i) => kirdi[i + 1]);

  if (op === "+") {
    for (const i of qarzlar) {
      const jami = A[i] + B[i] + kirdi[i];
      add(
        "dilda-unutilgan",
        javob - 10 ** (i + 1),
        i + 1,
        "Dildagi 1 ni unutibmiz.",
        `${NOM[i]}ni qo‘shganda ${jami} chiqdi. ${jami % 10} ni yozdik. 1 ta ${BITTA[i + 1]} keyingi xonaga o‘tadi.`,
        i === 0
          ? { t: "otish", dan: { t: "toplam", narsa: { item: "olma", n: jami } }, ga: { t: "guruh", soni: 1, ichida: [{ item: "onlik", n: 1 }, { item: "olma", n: jami % 10 }] } }
          : ustun(Math.min(i + 1, h.len - 1)),
      );
    }
    const yozilgan = A.slice(0, String(a).length).map((x, i) => x + B[i]);
    const i = yozilgan.findIndex((x) => x >= 10);
    const uzun = [...yozilgan].reverse().join("");
    if (i >= 0 && uzun.length <= 6)
      add(
        "hammasini-yozgan",
        uzun,
        i,
        "Bitta xonaga bitta raqam yoziladi.",
        `${A[i]} + ${B[i]} = ${yozilgan[i]}. ${NOM[i]} ostiga faqat ${yozilgan[i] % 10} ni yozamiz. 1 ta ${BITTA[i + 1]} keyingi xonaga o‘tadi.`,
        ustun(i),
        qadam("xonaga yozish", `${yozilgan[i]} chiqdi. ${NOM[i]} ostiga qaysi raqamni yozamiz?`, yozilgan[i] % 10, "Oxirgi raqamini yozamiz. Birinchisi keyingi xonaga o‘tadi.", ustun(i)),
      );
    add("teskari-amal", a - b, 0, "Belgiga qaraymiz.", "Bu yerda + belgisi turibdi. Qo‘shsak, son kattalashadi. Sening javobing kichrayib qolibdi.", ustun(0), bor[0]);
  } else {
    if (qarzlar.length) {
      const i = qarzlar[0];
      add(
        "kattadan-kichikni",
        Number(A.map((x, j) => Math.abs(x - B[j])).reverse().join("")),
        i,
        `${NOM[i]}ga qaraymiz.`,
        `Tepada ${A[i]}, pastda ${B[i]}. ${A[i]} tadan ${B[i]} tasini olib bo‘lmaydi. Chapdagi xonadan 1 ta ${BITTA[i + 1]} so‘raymiz.`,
        rasmli ? { t: "xona", qator: [[...A].reverse()], glow: i } : ustun(i),
      );
    }
    for (const i of qarzlar)
      add(
        "qarz-unutilgan",
        javob + 10 ** (i + 1),
        i + 1,
        "Berilgan 1 ni unutibmiz.",
        `${NOM[i]} uchun 1 ta ${BITTA[i + 1]} olgan edik. Endi ${kichik(NOM[i + 1])} bittaga kam. Ustiga yangi sonini yozamiz.`,
        ustun(i + 1),
      );
    add("teskari-amal", a + b, 0, "Belgiga qaraymiz.", "Bu yerda − belgisi turibdi. Ayirsak, son kichrayadi. Sening javobing kattalashib ketibdi.", ustun(0), bor[0]);
  }
  const farq = String(a).length - h.bXona;
  if (farq > 0) {
    const surilgan = op === "+" ? a + b * 10 ** farq : a - b * 10 ** farq;
    if (surilgan > 0)
      add("xona-surilgan", surilgan, 0, "Xonalar surilib qolibdi.", `${b} ning oxirgi raqami — birlik. Uni birliklar ostiga yozamiz. Keyin o‘ngdan chapga qarab hisoblaymiz.`, ustun(0), bor[0]);
  }
  for (const d of [1, -1])
    add("bir-farq", javob + d, 0, "Javobing juda yaqin!", `Faqat birliklarda bittaga adashibsan. ${son[0]} ${op} ${B[0]} ni qaytadan hisoblaymiz.`, bor[0].visual, bor[0]);
  return list;
}

/** Sakrash uchun: eng katta xonalar bo‘yicha qadamlar, 230 -> 100, 100, 10, 10, 10 */
function sakrashlar(b: number, katta: number): number[] {
  return [...Array(Math.floor(b / katta)).fill(katta), ...Array(Math.round((b % katta) / (katta / 10))).fill(katta / 10)];
}

export interface UstunTavsifi extends Pick<Topic, "id" | "grade" | "order" | "title" | "sign" | "uyda"> {
  lesson: LessonScreen[];
  /** Eng katta sakrash: 3-sinfda 100, 4-sinfda 1000 */
  sakrash: number;
  masalalar: Record<Amal, ((a: number, b: number) => string)[]>;
  darajalar: { turlar: readonly UstunForm[]; son: (rng: Rng, form: UstunForm) => UstunSon }[];
  birga: [UstunForm, UstunSon][];
  oson: (rng: Rng, op: Amal, dilda: boolean) => UstunSon;
}

export function ustunMavzu({ id, sakrash, masalalar, oson, ...t }: UstunTavsifi): Topic {
  return mavzu<UstunForm, UstunSon>({
    ...t,
    id,
    maslahat: "Birliklardan boshlaymiz. Xonama-xona boramiz.",
    mistakeNames: {
      "dilda-unutilgan": "Dilda saqlangan 1 ni qo‘shishni unutadi",
      "hammasini-yozgan": "Bitta xonaga ikki xonali sonni yozib qo‘yadi",
      "kattadan-kichikni": "Qarz olmay, katta raqamdan kichigini ayiradi",
      "qarz-unutilgan": "Qarzga berilgan 1 ni kamaytirishni unutadi",
      "teskari-amal": "Qo‘shish va ayirish belgisini almashtiradi",
      "xona-surilgan": "Sonlarni xonasiga to‘g‘ri yozmaydi",
      "bir-farq": "Birliklarda bittaga adashadi",
    },
    yasa(form, s, level, rng) {
      const { a, b, op } = s;
      const rasmli = form.startsWith("xona");
      const { h, hammasi } = qadamlar(s, rasmli);
      const bosh = form === "son-bosh" ? [a, "−", "□", "=", b] : form === "son-bosh2" || form === "lenta-bosh" ? [b, "+", "□", "=", a] : null;
      const no = form === "masala" ? int(rng, 0, masalalar[op].length - 1) : undefined;
      const katta = Math.max(a, h.javob);
      const kichigi = Math.min(a, h.javob);
      const oq = {
        from: Math.floor(kichigi / sakrash) * sakrash,
        to: Math.max(Math.ceil(katta / sakrash), Math.floor(kichigi / sakrash) + 1) * sakrash,
        start: a,
        labels: "tens" as const,
        qadam: sakrash / 10,
        belgi: sakrash,
      };
      const ishora = op === "+" ? 1 : -1;
      const p = misol(id, level, {
        form,
        no,
        shape: `${bosh ? "bosh" : op}-${h.dilda ? "dilda" : "oddiy"}${h.bXona < String(a).length ? "-kalta" : ""}`,
        prompt: {
          "xona-yoz": op === "+" ? "Ikkala qatorni qo‘shsak, nechta?" : `Jadvaldan ${b} ni olsak, nechta qoladi?`,
          "xona-tanla": op === "+" ? "Ikkala qatorni qo‘shsak, nechta?" : `Jadvaldan ${b} ni olsak, nechta qoladi?`,
          sakra: `Qoplonvoy ${a} da turibdi. ${op === "+" ? "Oldinga" : "Orqaga"} ${b} yuradi. Qaysi songa boradi?`,
          "oq-yoz": `${a} dan ${op === "+" ? "oldinga" : "orqaga"} ${b} yurdik. Qaysi songa keldik?`,
          "lenta-yoz": op === "+" ? `Bo‘laklari ${a} va ${b}. Butuni nechta?` : `Butuni ${a}. Bir bo‘lagi ${b}. Ikkinchisi nechta?`,
          "lenta-bosh": "Bo‘sh bo‘lakka qaysi son mos?",
          "ustun-yoz": `Ustun usulida ${op === "+" ? "qo‘sh" : "ayir"}. Birliklardan boshla.`,
          "son-yoz": op === "+" ? "Qo‘shsak, nechta bo‘ladi?" : "Ayirsak, nechta qoladi?",
          "son-tanla": "To‘g‘ri javob qaysi?",
          "son-bosh": "Bo‘sh joyga qaysi son mos?",
          "son-bosh2": "Bo‘sh joyga qaysi son mos?",
          masala: no === undefined ? "" : masalalar[op][no](a, b),
        }[form],
        equation: bosh ?? [a, op, b, "=", "□"],
        ...(form === "masala" && { expr: ["□"] }),
        answer: String(h.javob),
        steps: hammasi,
        mistakes: xatolar(s, rasmli),
      });
      const raqam = (n: number) => xonalar(n, String(a).length).reverse();
      if (rasmli) p.visual = { t: "xona", qator: op === "+" ? [raqam(a), raqam(b)] : [raqam(a)] };
      if (form === "oq-yoz") p.visual = { t: "line", ...oq, hops: sakrashlar(b, sakrash).map((x) => x * ishora), hide: true };
      if (form === "sakra") {
        p.visual = { t: "line", ...oq, hops: [] };
        p.interact = { t: "hop", ...oq, steps: [-sakrash, -sakrash / 10, sakrash / 10, sakrash] };
        p.action = `${sakrash} talab va ${sakrash / 10} talab sakrash mumkin.`;
      }
      if (form === "lenta-yoz") p.visual = op === "+" ? { t: "bar", whole: "?", parts: [String(a), String(b)] } : { t: "bar", whole: String(a), parts: [String(b), "?"] };
      if (form === "lenta-bosh") p.visual = { t: "bar", whole: String(a), parts: [String(b), "?"] };
      if (form === "ustun-yoz") p.column = true;
      if (form.endsWith("tanla")) p.choices = variantlar(rng, p, [h.javob + 100, h.javob + 10, h.javob + 2]);
      return p;
    },
    oson: (p, rng) => {
      const op = p.shape.startsWith("+") ? "+" : "−";
      return ["ustun-yoz", oson(rng, op, p.shape.includes("dilda"))];
    },
  });
}

/** Sharti bor tasodifiy juftlik. dilda: xonadan o‘tish bormi (berilmasa, farqi yo‘q) */
export function juftlik(rng: Rng, op: Amal, a: [number, number], b: [number, number], { dilda, karra = 1, eng = Infinity }: { dilda?: boolean; karra?: number; eng?: number } = {}): UstunSon {
  return top(
    () => ({ a: int(rng, a[0] / karra, a[1] / karra) * karra, b: int(rng, b[0] / karra, b[1] / karra) * karra, op }),
    (s) => {
      if (s.a <= s.b) return false;
      const h = hisob(s);
      if (h.javob > eng || h.javob < 2) return false;
      if (dilda !== undefined && h.dilda !== dilda) return false;
      // Farqi 5 bo‘lgan xonada ikki xil xato bir xil javob beradi
      return op === "+" || !h.kirdi.some((k, i) => k && i > 0 && h.B[i - 1] - (h.A[i - 1] - h.kirdi[i - 1]) === 5);
    },
  );
}
