import type { Page } from "@playwright/test";
import { langByCode } from "../src/lang";
import { topics } from "../src/lib/topics";

export const KEY = "momiq-matematika";

/** Robot 1 soniyadan tez javob beradi: chiqqan "harakatli tanaffus"ni bola kabi bajaradi */
export async function breaks(page: Page) {
  const button = page.locator("[data-sakradim]");
  await page.addLocatorHandler(button, async () => {
    while (await button.count()) await button.click({ timeout: 5000 }).catch(() => {});
  });
}

/** Tayyor profil: darslar ko‘rilgan, "passed" gacha darajalar o‘tilgan. */
export async function seed(page: Page, { grade = 1, coins = 0, passed = 0, owned = [] as string[], worn = {}, auto = true } = {}) {
  if (auto) await breaks(page);
  const topic = {
    lessonDone: true,
    guided: 3,
    levels: Object.fromEntries(Array.from({ length: passed }, (_, i) => [i + 1, { stars: (i % 2) + 2, passed: true }])),
    sessions: {},
    seen: [],
  };
  const profile = { id: "p1", name: "Chaqqon", avatar: "🦊", grade, coins, owned, worn, topics: Object.fromEntries(topics.map((t) => [t.id, topic])), mistakes: {}, reviews: [] };
  const state = { version: 1, profiles: [profile], activeId: "p1", sound: false };
  await page.goto("/profil");
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(state)]);
}

/** Til holati: oldingi mavzular o‘tilgan, "topic" ning "done" ta darsi o‘qilgan */
export function tilHolati(code: string, topic: string, done: number, extra: object = {}) {
  const lang = langByCode(code)!;
  const i = lang.topics.findIndex((t) => t.id === topic);
  const oldingi = lang.topics.slice(0, i);
  const words = Object.fromEntries(
    lang.topics.slice(0, i + 1).flatMap((t) => [...lang.words.values()].filter((w) => w.topicId === t.id)).map((w) => [w.id, { s: [true, true, true, false, false], box: -1, due: 0, miss: 0 }]),
  );
  return { words, lessons: { ...Object.fromEntries(oldingi.map((t) => [t.id, t.lessons.length])), [topic]: done }, tests: Object.fromEntries(oldingi.map((t) => [t.id, 10])), rules: {}, runs: {}, diff: 1, recent: [], lastGame: null, ...extra };
}

export const profileOf = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).profiles[0], KEY);
export const sessionOf = async (page: Page, topic: string, level = 1) => (await profileOf(page)).topics[topic].sessions[level];

/** chapga: ustun usulida raqamlar birliklardan boshlab yoziladi */
export async function type(page: Page, text: string, chapga = false) {
  for (const c of chapga ? [...text].reverse() : text) await page.locator(`[data-key="${c}"]`).click();
  await page.locator("[data-tayyor]").click();
}

/** "3/10", "0,3" yoki "3" javobi nechta bo‘lak (1/bol) ekani */
const bolakda = (value: string, bol: number) => {
  const v = value.replace("−", "-").replace(",", ".");
  if (!v.includes("/")) return Math.round(Number(v) * bol);
  const [a, b] = v.split("/").map(Number);
  return Math.round((a / b) * bol);
};

/** Birinchi urinish: savol turiga qarab javob beradi */
export async function answerTask(page: Page, problem: any, value: string) {
  const it = problem.interact;
  const bos = async (sel: string, n: number) => {
    for (let i = 0; i < n; i++) await page.locator(sel).click();
  };
  if (problem.choices) {
    await page.locator(`[data-variant="${value}"]`).click();
  } else if (it?.t === "basket") {
    for (let i = 0; i < Number(value); i++) await page.getByLabel("Savatga solish").first().click();
  } else if (it?.t === "take") {
    let out = it.tens * 10 + it.ones - Number(value);
    if (out % 10 > it.ones) await page.getByText("1 ta qutini och").click();
    for (; out % 10; out--) await page.getByLabel("1 ta olmani olish").first().click();
    for (; out > 0; out -= 10) await page.getByLabel("1 ta o‘nlikni olish").first().click();
  } else if (it?.t === "hop") {
    // Eng qisqa yo‘l. Perimetrda faqat katta qadam bilan yetib bo‘lmaydi: 42 = 12 + 12 + 9 + 9
    const diff = bolakda(value, it.bol ?? 1) - it.start;
    const yol = new Map<number, number[]>([[0, []]]);
    for (const [joy, qadam] of yol) {
      if (joy === diff) break;
      for (const x of it.steps as number[]) if (Math.sign(x) === Math.sign(diff) && Math.abs(joy + x) <= Math.abs(diff) && !yol.has(joy + x)) yol.set(joy + x, [...qadam, x]);
    }
    if (!yol.has(diff)) throw new Error(`${problem.key}: ${value} ga sakrab bo‘lmaydi`);
    for (const x of yol.get(diff)!) await bos(`[data-sakra="${x}"]`, 1);
  } else if (it?.t === "boya") {
    const n = it.yozuv === "foiz" ? (Number(value) * it.d) / 100 : bolakda(value, it.d);
    await bos('[data-boya="1"]', n - it.n);
  } else if (it?.t === "ulash") {
    const quti = it.onlik ? Math.floor(it.jami / 10) : 0;
    const har = Math.floor(quti / it.guruh);
    await bos('[data-ulash="quti"]', har);
    await bos('[data-ulash="och"]', quti - har * it.guruh);
    await bos('[data-ulash="dona"]', Number(value.split("q")[0]) - har * 10);
  } else if (it?.t === "olib") {
    await bos('[data-olib="ol"]', it.chap);
    if ((it.quti ?? 1) > 1) await bos('[data-olib="bol"]', 1);
  } else return type(page, value, problem.column);
  await page.locator("[data-tayyor]").click();
}

/** Gorizontal siljish va ekrandan chiqib ketgan element yo‘qligi */
export const overflow = (page: Page) =>
  page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const out = [...document.querySelectorAll("main *, dialog *")]
      .filter((e) => !(e.closest("svg") && e.tagName !== "svg"))
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && (r.right > w + 1 || r.left < -1);
      })
      .map((e) => `${e.tagName}.${String(e.className).slice(0, 40)}`);
    // Yuklanmagan rasm ham xato hisoblanadi
    out.push(...[...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => `rasm yo‘q: ${i.src}`));
    return { scroll: document.documentElement.scrollWidth - w, out: out.slice(0, 3) };
  });
