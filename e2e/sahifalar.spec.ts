/** Daraja yakuni, do‘kon, xarid va ota-onalar: har o‘lchamda sig‘adi, bosiladi, rasmi bor */
import { expect, test, type Page } from "@playwright/test";
import { levelProblems } from "../src/engine/problems";
import type { Session } from "../src/engine/session";
import { dayOf } from "../src/engine/profile";
import { topicById } from "../src/lib/topics";
import { KEY, overflow, profileOf, seed, type } from "./helpers";

const OLCHAM = [[320, 568], [360, 560], [360, 640], [360, 740], [390, 844], [740, 360], [768, 1024], [1280, 740]] as const;

/** Tugagan daraja: nechtasi birinchi urinishda */
function tugagan(birinchi: number, level = 4, replay = false): Session {
  const items = levelProblems(topicById("sub100")!, level, new Set(), Math.random).map((problem, i) => ({ problem, result: [2, 3, 7, 1, 5, 8, 0, 4, 6, 9].indexOf(i) < 10 - birinchi ? ("fixed" as const) : ("first" as const) }));
  return { topicId: "sub100", level, replay, items, index: 9, phase: "done", fix: null };
}
const ozgartir = (page: Page, qism: object) =>
  page.evaluate(([k, q]) => {
    const s = JSON.parse(localStorage.getItem(k as string)!);
    const { sessions, ...rest } = q as any;
    Object.assign(s.profiles[0], rest);
    if (sessions) s.profiles[0].topics.sub100.sessions = sessions;
    localStorage.setItem(k as string, JSON.stringify(s));
  }, [KEY, qism] as const);

/** Tugmalar 44 px dan kichik emas, ekrandan chiqmagan (surilmaydigan ekranda pastga ham) */
const kamchilik = (page: Page, pastga: boolean) =>
  page.evaluate((pastga) => {
    const out: string[] = [];
    const root = document.querySelector("dialog[open]") ?? document.querySelector("main")!;
    for (const e of root.querySelectorAll("a, button")) {
      const r = e.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) out.push(`kichik: ${e.textContent || e.getAttribute("aria-label")} ${r.width | 0}×${r.height | 0}`);
      if (pastga && (r.bottom > innerHeight + 1 || r.top < 0)) out.push(`ko‘rinmaydi: ${e.textContent || e.getAttribute("aria-label")} ${r.top | 0}–${r.bottom | 0}`);
    }
    return out;
  }, pastga);

async function tekshir(page: Page, nom: string, pastga: boolean) {
  await page.waitForTimeout(700);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  const { width, height } = page.viewportSize()!;
  await page.screenshot({ path: `shots/${nom}-${width}x${height}.png` });
  expect.soft([await overflow(page), await kamchilik(page, pastga)], `${nom} ${width}×${height}`).toEqual([{ scroll: 0, out: [] }, []]);
}

for (const [width, height] of OLCHAM) {
  test(`daraja yakuni ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await seed(page, { grade: 2, coins: 96, passed: 4 });
    for (const [nom, birinchi, jami, sarlavha] of [["yakun-2", 7, 37, "4-daraja tugadi!"], ["yakun-3", 10, 50, "4-daraja tugadi!"], ["yakun-1", 3, 23, "Hamma xatoni tuzatding!"]] as const) {
      await ozgartir(page, { sessions: { 4: tugagan(birinchi) } });
      await page.goto("/mavzu/sub100/daraja/4");
      await expect(page.locator("h1")).toHaveText(sarlavha);
      await expect(page.locator(`[data-jami="${jami}"]`)).toBeVisible();
      await tekshir(page, nom, true);
    }
  });

  test(`do‘kon va xarid ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await seed(page, { grade: 2, coins: 96, owned: ["doppi"], worn: { bosh: "doppi" } });
    await page.goto("/xona");
    await tekshir(page, "dokon", false);
    await page.locator('[data-narsa="koptok"] button').click();
    await tekshir(page, "xarid", true);
    await page.locator('dialog [data-variant="41"], dialog [data-variant="61"]').first().click();
    await tekshir(page, "xarid-qadam", true);
    await type(page, "1");
    await type(page, "5");
    await page.locator('[data-variant="51"]').click();
    await tekshir(page, "xarid-togri", true);
    await page.locator("[data-olish]").click();
    await expect(page.locator("[data-tanga]")).toHaveText("51");
    await expect(page.locator('[data-turibdi="koptok"]')).toBeVisible();
    await ozgartir(page, { coins: 500, owned: ["doppi", "sharf", "kozoynak", "gilam", "toshbaqa", "teleskop", "koptok", "varrak", "choynak", "raketa"], worn: { bosh: "doppi", koz: "kozoynak", boyin: "sharf", pol: "gilam", hayvon: "toshbaqa", devor: "teleskop", koptok: "koptok", varrak: "varrak", choynak: "choynak", raketa: "raketa" } });
    await page.reload();
    await tekshir(page, "dokon-hammasi", false);
    await page.locator('[data-narsa="gilam"] button').click();
    await page.locator("[data-yechish]").click();
    await expect(page.locator('[data-turibdi="gilam"]')).toHaveCount(0);
    expect((await profileOf(page)).worn.pol).toBeUndefined();
  });

  test(`ota-onalar ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await seed(page, { grade: 2, passed: 4 });
    await page.goto("/ota-onalar");
    await tekshir(page, "ota-bosh", false);
    const bugun = dayOf(new Date());
    const dush = bugun - ((bugun + 3) % 7);
    const s = { sub100: { lessonDone: true, guided: 3, levels: { 1: { stars: 3, passed: true }, 2: { stars: 2, passed: true } }, sessions: {}, seen: [] } };
    await ozgartir(page, { name: "Laylo", topics: s, faol: { [dush]: 20, [dush + 1]: 12, [dush + 3]: 20 }, mistakes: { "sub100/qarz-unutilgan": { count: 6, day: 1 } }, reviews: [{ id: "sub100/qarz-unutilgan" }] });
    await page.reload();
    await expect(page.getByText("52 daqiqa")).toBeVisible();
    await expect(page.getByText("6 marta uchradi")).toBeVisible();
    await tekshir(page, "ota", false);
    await page.getByLabel("5 daqiqa qo‘shish").click();
    await expect(page.getByText("25 daqiqa, keyin dam oladi")).toBeVisible();
    expect((await profileOf(page)).vaqt).toBe(25);
  });
}
