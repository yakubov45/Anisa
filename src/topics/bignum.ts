import type { Rng } from "@/lib/types";
import { juftlik, ustunMavzu, type Amal } from "@/lib/ustun";

const amal = (rng: Rng): Amal => (rng() < 0.5 ? "+" : "−");

export default ustunMavzu({
  id: "bignum",
  grade: 4,
  order: 1,
  title: "Ko‘p xonali sonlar",
  uyda: "Eshikdagi yoki mashinadagi uzun raqamni o‘qing. Minglar, yuzlar va o‘nlar qayerda ekanini ko‘rsating.",
  sign: "4 325",
  sakrash: 1000,
  lesson: [
    { title: "Minglar xonasi", text: "Chapda yangi xona ochildi: minglar. 4325 da 4 ta minglik bor.", visual: { t: "xona", qator: [[4, 3, 2, 5]], glow: 3 }, label: "4000 + 300 + 20 + 5" },
    { title: "10 ta yuzlik — 1 ta minglik", text: "Bir xonada 10 ta yig‘ilsa, chapdagi xonaga 1 ta bo‘lib o‘tadi.", visual: { t: "xona", qator: [[0, 10, 0, 0]], glow: 2 }, label: "10 · 100 = 1000" },
    { title: "Uzun sonlarni ustun qilib yozamiz", text: "O‘ngdan boshlaymiz. O‘nliklar 10 ta bo‘ldi: 0 ni yozdik, 1 dilda.", visual: { t: "column", a: 4325, b: 1482, op: "+", tepa: ["", "1", "", ""], result: "5807", glow: 1 }, label: "2 + 8 = 10" },
    {
      text: "3 ta yuzlik, 4 ta yuzlik va dildagi 1. Jami nechta yuzlik?",
      visual: { t: "column", a: 4325, b: 1482, op: "+", tepa: ["", "1", "", ""], result: "?07", glow: 2 },
      ask: { answer: "8", expr: ["3", "+", "4", "+", "1", "=", "□"], whole: "5807", hint: "3 + 4 = 7. Dildagi 1 ni ham qo‘sh." },
    },
    { title: "Nollardan qarz olamiz", text: "O‘nlik ham, yuzlik ham 0. Minglikdan 1 ta olamiz: 10 ta yuzlik bo‘ladi.", visual: { t: "column", a: 5003, b: 1246, op: "−", tepa: ["4", "9", "9", "13"], ochirilgan: true, result: "3757", glow: 0 }, label: "13 − 6 = 7" },
    {
      text: "O‘nliklar xonasida 9 qoldi. 9 − 4 nechta?",
      visual: { t: "column", a: 5003, b: 1246, op: "−", tepa: ["4", "9", "9", "13"], ochirilgan: true, result: "?7", glow: 1 },
      ask: { answer: "5", expr: ["9", "−", "4", "=", "□"], whole: "3757", hint: "9 dan orqaga 4 ta sana." },
    },
    { title: "Son o‘qida tekshiramiz", text: "4325 dan 1000 yursak, 5325. Yana 482 yursak, 5807 bo‘ladi.", visual: { t: "line", from: 4000, to: 7000, start: 4325, hops: [1000, 482], labels: "tens", qadam: 100, belgi: 1000 }, label: "4325 + 1482 = 5807" },
  ],
  masalalar: {
    "+": [
      (a, b) => `Shaharda ${a} ta erkak va ${b} ta ayol yashaydi. Jami necha kishi?`,
      (a, b) => `Fermer ${a} kg bug‘doy va ${b} kg arpa yig‘di. Hammasi necha kg?`,
      (a, b) => `Muzeyga may oyida ${a} kishi, iyunda ${b} kishi keldi. Jami necha kishi keldi?`,
      (a, b) => `Bog‘bon ${a} kg olma sotdi, ${b} kg qoldi. Boshida necha kg edi?`,
      (a, b) => `Zavod birinchi oyda ${a} ta, ikkinchisida ${b} ta quti chiqardi. Jami nechta?`,
    ],
    "−": [
      (a, b) => `Omborda ${a} kg un bor edi. ${b} kg sotildi. Necha kg qoldi?`,
      (a, b) => `Shaharda ${a} kishi yashaydi. ${b} tasi bola. Kattalar necha kishi?`,
      (a, b) => `Kutubxonada ${a} ta kitob bor. ${b} tasi o‘zbekcha. Qolganlari nechta?`,
      (a, b) => `Zavod ${a} ta g‘isht chiqardi. ${b} tasi jo‘natildi. Nechta g‘isht qoldi?`,
      (a, b) => `Bir shaharda ${a} kishi, boshqasida ${b} kishi yashaydi. Farqi necha kishi?`,
    ],
  },
  darajalar: [
    { turlar: ["xona-yoz", "xona-tanla"], son: (r) => juftlik(r, amal(r), [2100, 6500], [1100, 3300], { dilda: false, eng: 9999 }) },
    { turlar: ["xona-yoz", "xona-yoz", "xona-tanla"], son: (r) => juftlik(r, amal(r), [2100, 6500], [150, 3300], { eng: 9000 }) },
    { turlar: ["xona-yoz", "xona-tanla"], son: (r) => juftlik(r, amal(r), [2200, 6500], [1150, 3300], { dilda: true, eng: 9990 }) },
    { turlar: ["sakra", "oq-yoz"], son: (r) => juftlik(r, amal(r), [2100, 7000], [1100, 3300], { karra: 100, eng: 9000 }) },
    { turlar: ["oq-yoz", "lenta-yoz", "sakra"], son: (r) => juftlik(r, amal(r), [2500, 8000], [1100, 3400], { karra: 100, eng: 9900 }) },
    { turlar: ["lenta-yoz", "lenta-bosh"], son: (r, f) => juftlik(r, f === "lenta-bosh" ? "−" : amal(r), [2500, 9500], [1100, 4800], { eng: 9990 }) },
    { turlar: ["ustun-yoz", "son-yoz"], son: (r) => juftlik(r, amal(r), [2500, 9500], [1100, 4800], { eng: 14000 }) },
    { turlar: ["ustun-yoz", "son-bosh", "son-tanla", "masala"], son: (r, f) => juftlik(r, f === "son-bosh" ? "−" : amal(r), [12000, 80000], [2400, 19000], { dilda: true, eng: 99999 }) },
    { turlar: ["masala", "ustun-yoz", "son-bosh2"], son: (r, f) => (f === "ustun-yoz" ? juftlik(r, "−", [30000, 90000], [12000, 29000], { dilda: true }) : juftlik(r, f === "son-bosh2" ? "−" : amal(r), [15000, 95000], [2400, 14000], { dilda: true, eng: 99999 })) },
    { turlar: ["masala", "ustun-yoz", "son-bosh", "son-tanla", "son-yoz"], son: (r, f) => juftlik(r, f === "son-bosh" ? "−" : amal(r), [120000, 800000], [24000, 190000], { dilda: true, eng: 999999 }) },
  ],
  birga: [["xona-yoz", { a: 3254, b: 2413, op: "+" }], ["ustun-yoz", { a: 4325, b: 1482, op: "+" }], ["ustun-yoz", { a: 5237, b: 1864, op: "−" }]],
  oson: (rng, op, dilda) => juftlik(rng, op, [1200, 3900], [1100, 1900], { dilda, eng: 6000 }),
});
