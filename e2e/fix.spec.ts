import { expect, test } from "@playwright/test";
import type { Problem } from "../src/lib/types";
import { topicById } from "../src/lib/topics";
import { answerTask, breaks, overflow, profileOf, seed, sessionOf, type } from "./helpers";

/** Javob ham, tipik xato ham bo‘lmagan son */
const bema = (p: Problem) => ["99", "98", "97"].find((x) => x !== p.answer && p.mistakes.every((m) => m.answer !== x))!;

// Javobi har xil yoziladigan mavzular: oddiy son, qoldiq, vergul, ustun, kasr, minus
for (const [topic, L] of [["add10", 1], ["sub100", 3], ["divrem", 7], ["longdiv", 7], ["decimal", 7], ["fracdiff", 7], ["negadd", 7]] as const) {
  test(`${topic}: xato tuzatilmaguncha o‘tib bo‘lmaydi`, async ({ page }) => {
    const url = `/mavzu/${topic}/daraja/${L}`;
    // Taqqoslashda har noto‘g‘ri belgi tipik xato: bu yo‘lga javobi son bo‘lgan misol kerak
    let s;
    do {
      await seed(page, { passed: L });
      await page.goto(url);
      await page.locator("[data-tayyor]").waitFor();
      s = await sessionOf(page, topic, L);
    } while (/[<>=]/.test(s.items[0].problem.answer));
    const p = s.items[0].problem;
    const yoz = (q: Problem, javob = q.answer) => type(page, javob, q.column);
    const shot = (n: string) => page.waitForTimeout(1300).then(() => page.screenshot({ path: `shots/xato-${topic}-${n}.png` }));

    // Tipik xato
    await answerTask(page, p, p.mistakes[0].answer);
    await expect(page.locator(`[data-xato="${p.mistakes[0].type}"]`)).toBeVisible();
    await expect(page.locator("[data-savol]")).toContainText(p.mistakes[0].title);
    await expect(page.locator("[data-keyingi]")).toHaveCount(0);
    expect(await overflow(page)).toEqual({ scroll: 0, out: [] });
    await shot("1-qayerda");

    // Yangilash, orqaga, boshqa manzil, uydan qayta kirish: joyi o‘zgarmaydi
    await page.reload();
    await expect(page.locator("[data-savol]")).toContainText(p.mistakes[0].title);
    await page.goto("/");
    await page.goBack();
    await expect(page.locator("[data-savol]")).toContainText(p.mistakes[0].title);
    await page.goto(`/mavzu/${topic}`);
    await page.locator(`[data-bekat="${L}"]`).click();
    await expect(page.locator("[data-savol]")).toContainText(p.mistakes[0].title);
    await page.goto(`/mavzu/${topic}/daraja/10`);
    await expect(page.getByText("Bu daraja hali yopiq")).toBeVisible();
    await page.goto(url);

    // Sababi varaqda yozilgan; bitta tugma bilan qadamga o‘tiladi
    await expect(page.locator("[data-xato]")).toContainText(p.mistakes[0].why.match(/[^.!?]+[.!?]+/g).at(-1).trim());
    await page.locator("[data-davom]").click();
    await expect(page.locator("[data-savol]")).toHaveText(p.mistakes[0].redo.ask);
    expect(await overflow(page)).toEqual({ scroll: 0, out: [] });
    await shot("3-qadam");
    await type(page, p.mistakes[0].redo.answer);
    // Shu misol boshidan: variantsiz
    await expect(page.getByText("Endi boshidan o‘zing yech")).toBeVisible();
    await expect(page.locator("[data-variant]")).toHaveCount(0);
    await yoz(p);
    await expect(page.getByText("Yana bitta shunday misol")).toBeVisible();
    await shot("4-egizak");

    // Egizakda ham xato: buyumlar bilan qadamlar
    const egizak = (await sessionOf(page, topic, L)).fix.twin;
    await yoz(egizak, bema(egizak));
    s = await sessionOf(page, topic, L);
    expect(s.fix.stage).toBe("steps");
    await page.reload();
    for (const st of s.fix.target.steps) {
      await expect(page.locator("[data-savol]")).toHaveText(st.ask);
      expect(await overflow(page)).toEqual({ scroll: 0, out: [] });
      if (st === s.fix.target.steps[0]) {
        await type(page, st.answer === "98" ? "97" : "98");
        await expect(page.locator("[data-savol]")).toHaveText(st.hint);
        await shot("5-yordam");
      }
      await type(page, st.answer);
    }
    // Yana xato: to‘liq yechim, osonroq misol, mini-dars
    await yoz(s.fix.target, bema(s.fix.target));
    expect((await sessionOf(page, topic, L)).fix.stage).toBe("solution");
    await shot("6-yechim");
    for (let i = 0; i < s.fix.target.steps.length; i++) await page.locator("[data-davom]").click();
    await expect(page.getByText("Avval osonroq misol.")).toBeVisible();
    const { easier } = (await sessionOf(page, topic, L)).fix;
    await yoz(easier, bema(easier));
    expect((await sessionOf(page, topic, L)).fix.stage).toBe("lesson");
    await expect(page.locator("[data-keyingi]")).toHaveCount(0);
    for (const { ask } of topicById(topic)!.lesson) {
      if (ask) await type(page, ask.answer);
      await page.locator("[data-davom]").click();
    }
    s = await sessionOf(page, topic, L);
    expect(s.fix.stage).toBe("steps");
    for (const st of s.fix.target.steps) await type(page, st.answer);
    await yoz(s.fix.target);
    s = await sessionOf(page, topic, L);
    await yoz(s.fix.twin);
    await expect(page.locator("[data-keyingi]")).toBeVisible();
    await shot("7-tuzatildi");
    await page.locator("[data-keyingi]").click();
    expect((await sessionOf(page, topic, L)).index).toBe(1);
  });
}

test("noldan: profil → dars → birga → 1-daraja → yulduz → do‘kon → yangilash", async ({ page }) => {
  await breaks(page);
  await page.goto("/");
  await page.getByLabel("Taxallusing").fill("Oydin");
  await page.getByLabel("Panda").click();
  await page.getByRole("button", { name: "1", exact: true }).click();
  await page.getByText("Sayohatni boshlash").click();
  await page.locator('[data-orol="1"]').click();
  // Dars ko‘rilmasdan daraja ochilmaydi
  await expect(page.locator('[data-bekat="1"]')).toHaveCount(0);
  await page.locator('[data-bekat="dars"]').click();
  for (let i = 0; i < 6; i++) await page.locator("[data-davom]").click();
  await type(page, "5");
  await expect(page.locator("[data-davom]")).toHaveCount(0);
  await type(page, "4");
  await page.locator("[data-davom]").click();
  for (const steps of [["2", "2", "4"], ["4", "3", "7"], ["5", "3", "2"]]) {
    for (const v of steps) await type(page, v);
    await page.locator("[data-davom]").click();
  }
  await page.waitForURL("**/daraja/1");
  for (let i = 0; i < 10; i++) {
    await page.locator("[data-tayyor]").waitFor();
    const s = await sessionOf(page, "add10");
    expect(s.index).toBe(i);
    await answerTask(page, s.items[i].problem, s.items[i].problem.answer);
    await page.locator("[data-keyingi]").click();
  }
  await expect(page.locator('[data-yulduz="3"]')).toBeVisible();
  await expect(page.locator('[data-jami="50"]')).toBeVisible();
  await page.waitForTimeout(900);
  await page.screenshot({ path: "shots/natija.png" });
  await page.getByText("Do‘kon", { exact: true }).click();
  await expect(page.locator("[data-tanga]")).toHaveText("50");
  await page.locator('[data-narsa="doppi"] button').click();
  await page.locator("[data-olish]").click();
  await expect(page.locator("[data-tanga]")).toHaveText("10");
  await page.reload();
  await expect(page.locator("[data-tanga]")).toHaveText("10");
  await expect(page.locator('[data-narsa="doppi"]')).toContainText("Seniki");
  const p = await profileOf(page);
  expect(p.worn.bosh).toBe("doppi");
  expect(p.topics.add10.levels[1]).toEqual({ stars: 3, passed: true });
});

test("2-sinfdan xarid mashq bilan: xato javobda sotilmaydi, xonama-xona tuzatiladi", async ({ page }) => {
  await seed(page, { grade: 2, coins: 45 });
  await page.goto("/xona");
  await page.locator('[data-narsa="sharf"] button').click();
  await expect(page.getByText("45 tangang bor. Sharf 30 tanga.")).toBeVisible();
  await expect(page.locator("[data-olish]")).toBeDisabled();
  await page.locator('[data-variant="25"]').click();
  await expect(page.getByText("Birliklar: 5 − 0.")).toBeVisible();
  await type(page, "5");
  await type(page, "1");
  expect((await profileOf(page)).owned).toEqual([]);
  await page.locator('[data-variant="15"]').click();
  await page.locator("[data-olish]").click();
  await expect(page.locator("[data-tanga]")).toHaveText("15");
  expect((await profileOf(page)).owned).toEqual(["sharf"]);
});

test("kompyuter klaviaturasi ishlaydi, matn maydoni yo‘q (telefon klaviaturasi ochilmaydi)", async ({ page }) => {
  await seed(page, { passed: 9 });
  await page.goto("/mavzu/add10/daraja/7");
  await page.locator("[data-key]").first().waitFor();
  await expect(page.locator("input, textarea, [contenteditable]")).toHaveCount(0);
  const s = await sessionOf(page, "add10", 7);
  await page.keyboard.type("88");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await page.keyboard.type(s.items[0].problem.answer);
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-keyingi]")).toBeVisible();
});
