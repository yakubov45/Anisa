import type { Page } from "@playwright/test";
import { langByCode } from "../src/lang";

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
  const profile = { id: "p1", name: "Chaqqon", avatar: "🦊", grade, coins, owned, worn, topics: { add10: topic, sub100: topic }, mistakes: {}, reviews: [] };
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

export async function type(page: Page, text: string) {
  for (const c of text) await page.locator(`[data-key="${c}"]`).click();
  await page.locator("[data-tayyor]").click();
}

/** Birinchi urinish: savol turiga qarab javob beradi */
export async function answerTask(page: Page, problem: any, value: string) {
  const it = problem.interact;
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
    let diff = Number(value) - it.start;
    const step = async (s: number) => (await page.locator(`[data-sakra="${s}"]`).click(), (diff -= s));
    while (Math.abs(diff) >= 10 && it.steps.includes(10)) await step(diff > 0 ? 10 : -10);
    while (diff) await step(diff > 0 ? 1 : -1);
  } else return type(page, value);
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
