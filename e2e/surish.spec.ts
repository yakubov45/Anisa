import { expect, test, type Page } from "@playwright/test";
import { buildSub } from "@/topics/sub100";
import { KEY, seed } from "./helpers";

/**
 * Olma va qutini surib yechiladigan misol. Tepadagi uylarda, savolda va patnisda bitta narsa sanaladi: olma.
 * 60 − 20 da uyda faqat "6" tursa, bola pastdagi 60 qayerdan kelganini tushunmaydi.
 */
const OLCHAM = [[360, 640], [360, 740], [390, 844], [768, 1024], [1280, 740]] as const;

const sonlar = (page: Page) =>
  page.evaluate(() => {
    const son = (sel: string) => [...document.querySelectorAll(sel)].map((e) => Number(/(\d+)(?: ta)? olma/.exec(e.textContent!)![1]));
    return { uyda: son(".uy-olma"), patnisda: son(".patnis-son")[0] ?? 0 };
  });

/** Sichqoncha bilan haqiqiy surish: uydan patnisga */
async function sur(page: Page, tur: "onlik" | "birlik") {
  const olma = (await page.locator(`.uy[data-tur="${tur}"] .surma`).last().boundingBox())!;
  const patnis = (await page.locator(".patnis").boundingBox())!;
  await page.mouse.move(olma.x + olma.width / 2, olma.y + olma.height / 2);
  await page.mouse.down();
  await page.mouse.move(olma.x + 20, olma.y + 50, { steps: 3 });
  await page.mouse.move(patnis.x + patnis.width / 2, patnis.y + patnis.height / 2, { steps: 5 });
  await page.mouse.up();
}

/** Hamma o‘lchamda: yozuvlar to‘liq ko‘rinadi, rasmlar ularning ustiga chiqmaydi, sahifa surilmaydi */
async function joyida(page: Page, nom: string, balandYetadi = true) {
  for (const [width, height] of OLCHAM) {
    await page.setViewportSize({ width, height });
    const xato = await page.evaluate(() => {
      const out: string[] = [];
      const q = (sel: string, el: ParentNode = document) => [...el.querySelectorAll<HTMLElement>(sel)];
      const box = (e: Element) => e.getBoundingClientRect();
      const ichida = (e: Element, k: Element, nima: string) => {
        const [a, b] = [box(e), box(k)];
        if (a.top < b.top - 1 || a.bottom > b.bottom + 1 || a.left < b.left - 1 || a.right > b.right + 1) out.push(nima);
      };
      for (const uy of q(".uy-tana")) {
        for (const e of q(".uy-qator", uy)) for (const i of q("img", e)) ichida(i, e, "rasm qatoridan chiqdi");
        const y = q(".uy-olma", uy)[0];
        const matn = document.createRange();
        matn.selectNodeContents(y);
        const [m, k] = [matn.getBoundingClientRect(), box(uy)];
        if (m.left < k.left + 4 || m.right > k.right - 4 || m.bottom > k.bottom) out.push(`yozuv uyga sig‘madi: ${y.textContent}`);
        if (parseFloat(getComputedStyle(y).fontSize) < 14) out.push("mayda yozuv");
      }
      for (const e of q(".patnis > *")) ichida(e, q(".patnis")[0], "patnisdan chiqdi");
      if (document.documentElement.scrollWidth > innerWidth) out.push("yonga suriladi");
      if (document.documentElement.scrollHeight > innerHeight + 1) out.push(`pastga suriladi ${document.documentElement.scrollHeight - innerHeight}px`);
      return [...new Set(out)];
    });
    // 16 ta narsa past telefonga baribir sig‘maydi: u yerda faqat surilishga ruxsat bor
    expect.soft(balandYetadi || height > 800 ? xato : xato.filter((x) => !x.startsWith("pastga")), `${nom}, ${width}×${height}`).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
}

for (const [a, b] of [[60, 20], [90, 80], [99, 9], [52, 7], [99, 88]])
  test(`${a} − ${b}: tepadagi, savoldagi va patnisdagi olmalar bir-biriga mos`, async ({ page }) => {
    await seed(page, { grade: 2, coins: 59 });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/mavzu/sub100/daraja/1");
    await page.locator("[data-tayyor]").waitFor();
    await page.evaluate(
      ([k, p]) => {
        const st = JSON.parse(localStorage.getItem(k as string)!);
        st.profiles[0].topics.sub100.sessions[1].items[0].problem = p;
        localStorage.setItem(k as string, JSON.stringify(st));
      },
      [KEY, buildSub("blok-sur", a, b, 1, () => 0)] as const,
    );
    await page.reload();
    await page.locator('[data-vidjet="olish"]').waitFor();

    const [onlik, birlik] = [Math.floor(a / 10), a % 10];
    await expect(page.locator(".uy-olma")).toHaveText([`${onlik} quti = ${onlik * 10} olma`, `${birlik} olma`]);
    await expect(page.locator("[data-savol]")).toContainText(`${a} ta olmadan ${b} tasini`);
    await joyida(page, "boshida");

    if (b % 10 > birlik) {
      await page.getByText("1 ta qutini och").click();
      await expect(page.locator(".uy-olma")).toHaveText([`${onlik - 1} quti = ${onlik * 10 - 10} olma`, `${birlik + 10} olma`]);
      await joyida(page, "quti ochilgan");
    }
    let olindi = 0;
    for (const [tur, nechta, son] of [["onlik", Math.floor(b / 10), 10], ["birlik", b % 10, 1]] as const)
      for (let i = 0; i < nechta; i++) {
        await sur(page, tur);
        olindi += son;
        await expect(page.locator(".patnis-son")).toHaveText(`${olindi} ta olma olindi`);
        const s = await sonlar(page);
        expect(s.uyda[0] + s.uyda[1] + s.patnisda).toBe(a);
      }
    await joyida(page, "olingandan keyin", b <= 80);

    // Uyda qolgani va pastdagi javob bir xil
    await page.locator("[data-tayyor]").click();
    await expect(page.locator('.varaq--togri[data-ochiq="true"]')).toBeVisible();
    const s = await sonlar(page);
    expect(s.uyda[0] + s.uyda[1]).toBe(a - b);
    expect((await page.locator(".tenglama .katak").allTextContents()).join("")).toBe(String(a - b));
  });
