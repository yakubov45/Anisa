import { expect, test } from "@playwright/test";
import { topics } from "../src/lib/topics";
import { answerTask, overflow, seed, sessionOf, type } from "./helpers";

/** Ekranlar rasmi (shots/ papkasi) va 360 px da sig‘ish tekshiruvi */
for (const { id: topic } of topics)
  for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    test(`${topic} ${level}-daraja 360 px ga sig‘adi`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await seed(page, { passed: 9 });
      await page.goto(`/mavzu/${topic}/daraja/${level}`);
      for (let i = 0; i < 4; i++) {
        await page.locator("[data-tayyor]").waitFor();
        expect(await overflow(page)).toEqual({ scroll: 0, out: [] });
        const s = await sessionOf(page, topic, level);
        await answerTask(page, s.items[s.index].problem, s.items[s.index].problem.answer);
        await page.locator("[data-keyingi]").waitFor();
        expect(await overflow(page)).toEqual({ scroll: 0, out: [] });
        await page.locator("[data-keyingi]").click();
      }
      expect(errors).toEqual([]);
    });

test("sahifalar ko‘rinishi", async ({ page }) => {
  await page.goto("/");
  await page.waitForURL("**/profil");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "shots/a-profil.png", fullPage: true });
  await seed(page, { grade: 2, coins: 145, passed: 4, owned: ["sharf", "doppi", "gilam"], worn: { boyin: "sharf", bosh: "doppi", pol: "gilam" } });
  for (const [name, url] of [["b-uy", "/"], ["c-yol", "/orol/1"], ["d-xona", "/xona"]]) {
    await page.goto(url);
    await page.waitForTimeout(500);
    expect(await overflow(page)).toEqual({ scroll: 0, out: [] });
    await page.screenshot({ path: `shots/${name}.png`, fullPage: true });
  }
  await page.locator('[data-narsa="kozoynak"] button').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: "shots/e-xarid.png" });
  await page.locator("[data-variant]").first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: "shots/e-xarid2.png" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "shots/f-keng.png", fullPage: true });
});

/** Yangi bola yo‘li: mini-dars → birga yechamiz → 1-daraja. Hech bir ekran pastga ham, yonga ham surilmaydi */
for (const topic of topics)
  test(`${topic.id}: dars va birga yechish boshidan oxirigacha`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seed(page);
    await page.evaluate(() => {
      const st = JSON.parse(localStorage.getItem("momiq-matematika")!);
      st.profiles[0].topics = {};
      localStorage.setItem("momiq-matematika", JSON.stringify(st));
    });
    const joyida = async (nom: string) => {
      expect.soft(await overflow(page), nom).toEqual({ scroll: 0, out: [] });
      expect.soft(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), nom).toBeLessThanOrEqual(1);
    };
    const davom = page.locator("[data-davom]");
    await page.goto(`/mavzu/${topic.id}/dars`);
    await expect(page.locator(".dars-yol span")).toHaveCount(topic.lesson.length);
    for (const [i, { ask }] of topic.lesson.entries()) {
      await expect(page.locator(".dars-yol span[data-otildi]")).toHaveCount(i + 1);
      await joyida(`${i + 1}-ekran`);
      if (ask) {
        await expect(davom).toHaveCount(0);
        await type(page, ask.answer);
      }
      await davom.click();
    }
    await page.waitForURL("**/birga");
    for (const [i, p] of topic.guided.entries()) {
      for (const [k, st] of p.steps.entries()) {
        await expect(page.locator("[data-savol]")).toHaveText(st.ask.replace(/\s+/g, " "));
        await joyida(`${i + 1}-misol, ${k + 1}-qadam`);
        await type(page, st.answer);
      }
      await davom.click();
    }
    await page.waitForURL("**/daraja/1");
    await expect(page.locator("[data-savol]")).toBeVisible();
  });

test("41 − 3 darsi: 8 to‘g‘ri, 38 erta yozilsa tushuntiriladi", async ({ page }) => {
  await seed(page, { grade: 2 });
  await page.goto("/mavzu/sub100/dars");
  while (!(await page.locator("[data-key='8']").count())) await page.locator("[data-davom]").click();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: "shots/savol-11-3.png" });
  await type(page, "38");
  await expect(page.getByText("butun misolning javobi")).toBeVisible();
  await type(page, "7");
  await expect(page.getByText("Qolganini sana")).toBeVisible();
  await page.waitForTimeout(400);
  expect(await overflow(page)).toEqual({ scroll: 0, out: [] });
  await page.screenshot({ path: "shots/savol-11-3-yordam.png" });
  await type(page, "8");
  await page.locator("[data-davom]").click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: "shots/savol-41-3.png" });
  await type(page, "38");
  await page.locator("[data-davom]").click();
  await expect(page).toHaveURL(/sub100$|birga/);
});
