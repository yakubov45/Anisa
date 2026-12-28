import { pick } from "@/lib/rng";
import type { Rng } from "@/lib/types";
import { juftlik, ustunMavzu, type Amal } from "@/lib/ustun";

const amal = (rng: Rng): Amal => (rng() < 0.5 ? "+" : "−");

export default ustunMavzu({
  id: "add1000",
  grade: 3,
  order: 1,
  title: "1000 ichida qo‘shish va ayirish",
  uyda: "Chekdagi ikkita narxni ustun qilib yozing. Bolangiz qo‘shsin, siz telefonda tekshiring.",
  sign: "347 + 235",
  sakrash: 100,
  lesson: [
    { title: "Yuzlik, o‘nlik, birlik", text: "235 da 2 ta yuzlik, 3 ta o‘nlik va 5 ta birlik bor.", visual: { t: "xona", qator: [[2, 3, 5]] }, label: "200 + 30 + 5 = 235" },
    { title: "Har xonani alohida qo‘shamiz", text: "Birlikni birlikka, o‘nlikni o‘nlikka, yuzlikni yuzlikka qo‘shamiz.", visual: { t: "xona", qator: [[2, 3, 5], [1, 4, 2]] }, label: "235 + 142 = 377" },
    {
      title: "Birliklar 10 dan oshsa-chi?",
      text: "7 va 5 birga 12 ta bo‘ladi. Bu 1 ta o‘nlik va 2 ta birlik.",
      visual: { t: "otish", dan: { t: "toplam", narsa: { item: "olma", n: 12 } }, ga: { t: "guruh", soni: 1, ichida: [{ item: "onlik", n: 1 }, { item: "olma", n: 2 }] } },
      label: "7 + 5 = 12",
    },
    { title: "1 ta o‘nlikni dilda saqlaymiz", text: "2 ni birliklar ostiga yozdik. 1 ta o‘nlikni keyingi xonaga qo‘shamiz.", visual: { t: "column", a: 347, b: 235, op: "+", tepa: ["", "1", ""], result: "582", glow: 1 }, label: "4 + 3 + 1 = 8" },
    {
      text: "258 + 126 ni qo‘shamiz. Birliklardan boshla: 8 + 6 nechta?",
      visual: { t: "column", a: 258, b: 126, op: "+", result: "??", glow: 0 },
      ask: { answer: "14", expr: ["8", "+", "6", "=", "□"], whole: "384", hint: "8 ga 2 qo‘shsak, 10 bo‘ladi. Yana 4 qoldi.", visual: { t: "toplam", narsa: { item: "olma", n: 14 } } },
    },
    { title: "Ayirishda birlik yetmasa", text: "2 tadan 7 ta olib bo‘lmaydi. 1 ta o‘nlikni ochamiz: 12 ta birlik bo‘ladi.", visual: { t: "column", a: 452, b: 127, op: "−", tepa: ["", "4", "12"], ochirilgan: true, result: "325", glow: 0 }, label: "12 − 7 = 5" },
    {
      text: "352 − 128. 1 ta o‘nlikni ochdik, 12 ta birlik bo‘ldi. 12 − 8 nechta?",
      visual: { t: "column", a: 352, b: 128, op: "−", tepa: ["", "4", "12"], ochirilgan: true, result: "?", glow: 0 },
      ask: { answer: "4", expr: ["12", "−", "8", "=", "□"], whole: "224", hint: "Avval 2 ni ayir, 10 qoladi. Keyin yana 6 ni ayir." },
    },
    {
      text: "O‘nliklardan 1 tasi berildi, 4 tasi qoldi. 4 − 2 nechta?",
      visual: { t: "column", a: 352, b: 128, op: "−", tepa: ["", "4", "12"], ochirilgan: true, result: "?4", glow: 1 },
      ask: { answer: "2", expr: ["4", "−", "2", "=", "□"], whole: "224", hint: "4 dan orqaga 2 ta sana." },
    },
  ],
  masalalar: {
    "+": [
      (a, b) => `Bog‘da ${a} ta olma va ${b} ta nok terildi. Jami nechta meva terildi?`,
      (a, b) => `Kutubxonada ${a} ta kitob bor edi. Yana ${b} ta kitob keldi. Endi nechta kitob bor?`,
      (a, b) => `Bir maktabda ${a} ta, ikkinchisida ${b} ta o‘quvchi bor. Ikkalasida jami nechta?`,
      (a, b) => `Anvar ertalab ${a} qadam, kechqurun ${b} qadam yurdi. Jami necha qadam yurdi?`,
      (a, b) => `Do‘konda ${a} ta qalam sotildi, ${b} tasi qoldi. Boshida nechta qalam bor edi?`,
    ],
    "−": [
      (a, b) => `Omborda ${a} ta quti bor edi. ${b} tasi olib ketildi. Nechta quti qoldi?`,
      (a, b) => `Kitob ${a} bet. Lola ${b} betini o‘qidi. Yana necha bet qoldi?`,
      (a, b) => `Poyezdda ${a} yo‘lovchi bor edi. Bekatda ${b} kishi tushdi. Necha kishi qoldi?`,
      (a, b) => `Qizil lenta ${a} sm, ko‘k lenta ${b} sm. Qizil lenta necha sm uzun?`,
      (a, b) => `Maktabda ${a} ta o‘quvchi bor. ${b} tasi qiz bola. O‘g‘il bolalar nechta?`,
    ],
  },
  darajalar: [
    { turlar: ["xona-yoz", "xona-tanla"], son: (r) => juftlik(r, amal(r), [210, 660], [110, 330], { dilda: false, eng: 999 }) },
    { turlar: ["xona-yoz", "xona-yoz", "xona-tanla"], son: (r) => juftlik(r, amal(r), [210, 660], [15, 330], { eng: 900 }) },
    { turlar: ["xona-yoz", "xona-tanla"], son: (r) => juftlik(r, amal(r), [220, 660], [115, 330], { dilda: true, eng: 990 }) },
    { turlar: ["sakra", "oq-yoz"], son: (r) => juftlik(r, amal(r), [210, 700], [110, 330], { karra: 10, eng: 900 }) },
    { turlar: ["oq-yoz", "lenta-yoz", "sakra"], son: (r) => juftlik(r, amal(r), [250, 800], [110, 340], { karra: 10, eng: 990 }) },
    { turlar: ["lenta-yoz", "lenta-bosh"], son: (r, f) => juftlik(r, f === "lenta-bosh" ? "−" : amal(r), [250, 900], [110, 480], { eng: 990 }) },
    { turlar: ["ustun-yoz", "son-yoz"], son: (r) => juftlik(r, amal(r), [250, 900], [110, 480], { eng: 990 }) },
    { turlar: ["ustun-yoz", "son-bosh", "son-tanla", "masala"], son: (r, f) => juftlik(r, f === "son-bosh" ? "−" : amal(r), [300, 950], [110, 580], { dilda: true, eng: 990 }) },
    // Nolli sonlar: 403 − 156
    { turlar: ["masala", "ustun-yoz", "son-bosh2"], son: (r, f) => (f === "ustun-yoz" ? { ...juftlik(r, "−", [pick(r, [301, 401, 501, 601, 701, 801]), 909], [115, 290], { dilda: true }) } : juftlik(r, f === "son-bosh2" ? "−" : amal(r), [300, 950], [110, 580], { dilda: true, eng: 1000 })) },
    { turlar: ["masala", "ustun-yoz", "son-bosh", "son-tanla", "son-yoz"], son: (r, f) => juftlik(r, f === "son-bosh" ? "−" : amal(r), [400, 1000], [130, 680], { dilda: true, eng: 1000 }) },
  ],
  birga: [["xona-yoz", { a: 243, b: 125, op: "+" }], ["ustun-yoz", { a: 347, b: 235, op: "+" }], ["ustun-yoz", { a: 452, b: 127, op: "−" }]],
  oson: (rng, op, dilda) => juftlik(rng, op, [120, 390], [110, 190], { dilda, eng: 500 }),
});
