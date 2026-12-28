import { expect, test, type Page } from "@playwright/test";
import { answerTask, overflow, seed, sessionOf, type } from "./helpers";

/** Mashq ekrani dizayn/ekranlar bilan solishtiriladi: shots/d-<o‘lcham>-<holat>.png */
const box = async (page: Page, sel: string) => (await page.locator(sel).last().boundingBox())!;

for (const [nom, width, height] of [["telefon", 390, 844], ["kichik", 360, 740], ["past", 360, 640], ["planshet", 768, 1024], ["kompyuter", 1280, 740]] as const)
  test(`xato oqimi ${nom} ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await seed(page, { grade: 2, coins: 59, passed: 2 });
    await page.goto("/mavzu/sub100/daraja/3");
    const L = 3;
    const shot = async (n: string) => (await page.waitForTimeout(650), await page.screenshot({ path: `shots/d-${nom}-${n}.png` }));
    const misol = async () => {
      await page.locator("[data-tayyor]").waitFor();
      const s = await sessionOf(page, "sub100", L);
      return s.items[s.index].problem;
    };
    const tuzat = async (p: any) => {
      await page.locator("[data-davom]").click();
      await page.locator("[data-savol]", { hasText: p.mistakes[0].redo.ask }).waitFor();
      await type(page, p.mistakes[0].redo.answer);
      await type(page, p.answer);
      await type(page, (await sessionOf(page, "sub100", L)).fix.twin.answer);
    };
    for (let i = 0; i < 4; i++) {
      const p = await misol();
      if (i === 2) {
        await answerTask(page, p, p.mistakes[0].answer);
        await tuzat(p);
      } else await answerTask(page, p, p.answer);
      await page.locator("[data-keyingi]").click();
    }

    // 5-misol: uylar va klaviatura bilan, to‘liq oqim
    const p = await misol();
    expect(p.form).toBe("blok-yoz");
    const joy = await box(page, ".tenglama");
    const joyida = async () => {
      const b = await box(page, ".tenglama");
      expect(Math.abs(b.y - joy.y)).toBeLessThan(1);
      expect(await overflow(page)).toEqual({ scroll: 0, out: [] });
      const varaq = page.locator('.varaq[data-ochiq="true"]');
      if (await varaq.count()) expect((await varaq.boundingBox())!.y).toBeGreaterThanOrEqual(b.y + b.height - 1);
    };
    await shot("1-savol");
    await joyida();
    await answerTask(page, p, p.mistakes[0].answer);
    await shot("2-xato");
    await joyida();
    await page.locator("[data-davom]").click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: `shots/d-${nom}-2b-kochyapti.png` });
    await page.locator("[data-savol]", { hasText: p.mistakes[0].redo.ask }).waitFor();
    await shot("3-qadam");
    await joyida();
    await type(page, p.mistakes[0].redo.answer);
    await type(page, p.answer);
    await shot("4-egizak");
    await joyida();
    await type(page, (await sessionOf(page, "sub100", L)).fix.twin.answer);
    await shot("5-togri");
    await joyida();
  });

for (const height of [740, 640]) test(`har tipik xatoning varag‘i tenglamani yopmaydi (360×${height})`, async ({ page }) => {
  await page.setViewportSize({ width: 360, height });
  await seed(page, { grade: 2, passed: 9 });
  for (const [topic, level] of [["sub100", 3], ["add10", 1]] as const) {
    await page.goto(`/mavzu/${topic}/daraja/${level}`);
    await page.locator("[data-tayyor]").waitFor();
    const { items } = await sessionOf(page, topic, level);
    for (const m of items[0].problem.mistakes) {
      // Bitta misolning har bir xatosi alohida ochiladi
      await page.evaluate(
        ([t, l, m]) => {
          const k = "momiq-matematika";
          const st = JSON.parse(localStorage.getItem(k)!);
          const s = st.profiles[0].topics[t as string].sessions[l as number];
          s.phase = "fix";
          s.fix = { stage: "explain", target: s.items[0].problem, given: (m as any).answer, mistake: m, type: (m as any).type, errors: 1, step: 0, tries: 0, used: [] };
          localStorage.setItem(k, JSON.stringify(st));
        },
        [topic, level, m] as const,
      );
      await page.reload();
      await page.locator("[data-davom]").waitFor();
      await page.waitForTimeout(500);
      const b = await box(page, ".tenglama");
      const v = (await page.locator('.varaq[data-ochiq="true"]').boundingBox())!;
      expect.soft(v.y, `${topic} ${m.type}`).toBeGreaterThanOrEqual(b.y + b.height - 1);
      expect.soft(await overflow(page), m.type).toEqual({ scroll: 0, out: [] });
      await page.screenshot({ path: `shots/x${height}-${topic}-${m.type}.png` });
    }
  }
});
