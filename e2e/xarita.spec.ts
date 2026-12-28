import { expect, test, type Page } from "@playwright/test";
import { KEY, overflow, seed, tilHolati } from "./helpers";

/**
 * Xarita va orol ekranlari: hamma holat hamma o‘lchamda. Hech narsa kesilmaydi va ustma-ust tushmaydi,
 * xaritada uchala fan kirgan zahoti ko‘rinadi, orolda tilla tugma birinchi ko‘rinishning o‘zida turadi.
 */
const OLCHAM = [[360, 640], [360, 740], [390, 664], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 740], [1366, 650], [1440, 900], [1920, 1080]] as const;

/** n ta daraja o‘tilgan; -1: mini-dars ham ko‘rilmagan */
const mavzu = (n: number, birga = 3) => ({
  lessonDone: n >= 0,
  guided: n >= 0 ? birga : 0,
  levels: Object.fromEntries(Array.from({ length: Math.max(n, 0) }, (_, i) => [i + 1, { stars: (i % 3) + 1, passed: true }])),
  sessions: {},
  seen: [],
});
const boshlangan = { segs: [{ t: "game" }], at: 0, kind: "sinov", no: 0 };

/** nom, manzil, profil, til holati */
const HOLAT: [string, string, object, object?][] = [
  ["xarita yangi 1-sinf", "/", { grade: 1, topics: {} }],
  ["xarita birga yechish", "/", { grade: 1, topics: { add10: mavzu(0, 1) } }],
  ["xarita 2-sinf o‘rtada", "/", { grade: 2, topics: { sub100: mavzu(3) } }],
  ["xarita hammasi o‘tilgan", "/", { grade: 2, topics: { sub100: mavzu(10) } }],
  ["xarita uzun ism, ko‘p tanga", "/", { grade: 9, name: "Mahmudaxonimoy", coins: 12345, topics: { sub100: mavzu(9), add10: mavzu(10) } }],
  ["orol yangi", "/orol/1", { grade: 1, topics: {} }],
  ["orol birga yechish", "/orol/1", { grade: 1, topics: { add10: mavzu(0, 2) } }],
  ["orol o‘rtada", "/orol/2", { grade: 2, topics: { sub100: mavzu(3) } }],
  ["orol 10-daraja", "/orol/2", { grade: 2, coins: 12345, topics: { sub100: mavzu(9) } }],
  ["xarita 5-sinf yangi", "/", { grade: 5, topics: {} }],
  ["orol 3-sinf yangi", "/orol/3", { grade: 3, topics: {} }],
  ["orol 4-sinf o‘rtada", "/orol/4", { grade: 4, topics: { bignum: mavzu(10), mulcol: mavzu(4) } }],
  ["orol 5-sinf oxirgi mavzu", "/orol/5", { grade: 5, topics: Object.fromEntries(["fracdiff", "mixed", "fracmul", "decimal", "percent", "eq2", "neg"].map((id) => [id, mavzu(10)])) }],
  ["orol hammasi o‘tilgan", "/mavzu/sub100", { grade: 2, topics: { sub100: mavzu(10) } }],
  ["ingliz yangi", "/til/en", {}],
  ["ingliz o‘rtada", "/til/en", {}, { en: tilHolati("en", "oila", 3) }],
  ["ingliz sinov kutyapti", "/til/en", {}, { en: tilHolati("en", "oila", 7) }],
  ["ingliz boshlangan sinov", "/til/en/oila", {}, { en: tilHolati("en", "oila", 2, { runs: { oila: boshlangan } }) }],
  ["ingliz oxirgi mavzu", "/til/en", {}, { en: tilHolati("en", "boglovchi-4", 1) }],
  ["ingliz yopiq mavzu", "/til/en/uy", {}],
  ["rus yangi", "/til/ru", {}],
  ["rus harflar", "/til/ru/harflar", {}, { ru: tilHolati("ru", "harflar", 8) }],
  ["rus o‘tilgan mavzu", "/til/ru/oila", {}, { ru: tilHolati("ru", "harakat-1", 2) }],
];

async function qoy(page: Page, url: string, profil: object, langs = {}) {
  await seed(page, { grade: 2, coins: 59, auto: false });
  await page.evaluate(([k, x]) => {
    const st = JSON.parse(localStorage.getItem(k as string)!);
    Object.assign(st.profiles[0], x);
    localStorage.setItem(k as string, JSON.stringify(st));
  }, [KEY, { ...profil, langs }]);
  await page.goto(url);
  await page.locator(".xarita, .orol-sahifa").waitFor();
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
}

/** Sahifaning ichida o‘lchaydi. Bo‘sh ro‘yxat: hammasi joyida */
const olch = (page: Page, eni: number) =>
  page.evaluate(async (eni) => {
    // Yangi o‘lcham yetib kelsin. Bo‘yalishini kutmaymiz: joylashuv usiz ham hisoblanadi, test ancha tezlashadi
    while (innerWidth !== eni) await new Promise((r) => setTimeout(r, 5));
    const xato: string[] = [];
    const [W, H] = [document.documentElement.clientWidth, innerHeight];
    const q = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)];
    const box = (e: Element) => e.getBoundingClientRect();
    const nom = (e: Element) => `${e.tagName.toLowerCase()}.${String(e.getAttribute("class") ?? "").split(" ")[0]} "${(e.textContent ?? "").trim().slice(0, 14)}"`;
    const kor = (e: Element) => box(e).width > 0 && e.checkVisibility({ visibilityProperty: true });
    scrollTo(0, 0);

    // Ustma-ust tushmasin: lavha, karta, tepadagi yozuvlar, tugma va qatorlar
    const joyli = q(".lavha, .davom, .oyinchi, .boylik, .kichik-tugma, .tanga, .orol-nom, .mavzu-karta, .mavzu-qator, .bosqich summary, .daraja, .eslatma").filter(kor);
    joyli.forEach((a, i) =>
      joyli.slice(i + 1).forEach((b) => {
        if (a.contains(b) || b.contains(a)) return;
        const [r, s] = [box(a), box(b)];
        const [en, boy] = [Math.min(r.right, s.right) - Math.max(r.left, s.left), Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top)];
        if (en > 1 && boy > 1) xato.push(`ustma-ust ${nom(a)} va ${nom(b)}`);
      }),
    );
    // Ichidagi narsa va yozuv qutisidan chiqmasin (scrollHeight shrift balandligini ham qo‘shadi, shuning uchun o‘zimiz o‘lchaymiz)
    for (const e of q(".lavha, .davom, .daraja-tugma, .tugma, .mavzu-karta header, .mavzu-son, .menyu a, .oyinchi, .tanga").filter(kor)) {
      const r = box(e);
      const yozuv = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent!.trim()).map((n) => {
        const d = document.createRange();
        d.selectNodeContents(n);
        const t = d.getBoundingClientRect();
        // Harflar qator balandligining o‘rtasidagi 60% da turadi
        return { top: t.top + t.height * 0.2, bottom: t.bottom - t.height * 0.2, left: t.left, right: t.right };
      });
      const ichi = [...yozuv, ...[...e.querySelectorAll("*:not(svg *)")].filter(kor).map(box)];
      if (ichi.some((x) => x.left < r.left - 1 || x.right > r.right + 1 || x.top < r.top - 1 || x.bottom > r.bottom + 1)) xato.push(`sig‘madi ${nom(e)}`);
    }

    // Birinchi ko‘rinish: menyu ham, boshqa narsa ham yopib turmasin
    const korinadi = (e: Element | null, nima: string) => {
      const r = e && box(e);
      const ustida = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!r || r.bottom > H || r.top < 0 || !(ustida && (e.contains(ustida) || ustida.contains(e)))) xato.push(`birinchi ko‘rinishda yo‘q: ${nima}`);
    };
    const tilla = q("main a").filter((e) => kor(e) && getComputedStyle(e).backgroundColor === "rgb(255, 176, 31)");
    if (tilla.length > 1) xato.push(`tilla tugma ${tilla.length} ta`);
    if (document.querySelector(".xarita")) {
      // Telefonda kartada, kompyuterda orolning lavhasida
      korinadi(q(".davom h2, .hozirgi .lavha b").find((e) => kor(e) && e.textContent === "Matematika") ?? null, "Matematika");
      for (const t of ["en", "ru"]) korinadi(document.querySelector(`a[data-til="${t}"] .lavha b`), t);
      korinadi(document.querySelector("[data-davom]"), "asosiy tugma");
      // Pastga oxirigacha surilganda menyu oxirgi lavhani yopmaydi
      scrollTo(0, 1e6);
      const oxiri = Math.max(...q(".lavha").filter(kor).map((e) => box(e).bottom));
      const menyu = document.querySelector(".menyu")!;
      if (getComputedStyle(menyu).position === "fixed" && oxiri > box(menyu).top) xato.push("menyu oxirgi lavhani yopdi");
      scrollTo(0, 0);
    } else if (tilla[0]) korinadi(tilla[0], "navbatdagi dars");

    for (const e of q("main a, main button, main summary")) if (kor(e) && Math.min(box(e).width, box(e).height) < 44) xato.push(`kichik tugma ${nom(e)}`);
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const L = (c: number[]) => c.slice(0, 3).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    for (const e of q("main *")) {
      if (!kor(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
      let f: Element | null = e;
      while (f && (rgb(getComputedStyle(f).backgroundColor)[3] ?? 1) === 0) f = f.parentElement;
      const [a, b] = [L(rgb(getComputedStyle(e).color)), L(rgb(getComputedStyle(f ?? document.documentElement).backgroundColor))].sort((x, y) => y - x);
      const k = (a + 0.05) / (b + 0.05);
      if (k < 4.5) xato.push(`kontrast ${k.toFixed(1)} ${nom(e)}`);
      if (parseFloat(getComputedStyle(e).fontSize) < 14) xato.push(`mayda matn ${nom(e)}`);
    }
    return [...new Set(xato)].slice(0, 12);
  }, eni);

for (const [nom, url, profil, langs] of HOLAT)
  test(`${nom}: hamma o‘lchamda joyida`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await qoy(page, url, profil, langs);
    for (const [width, height] of OLCHAM) {
      await page.setViewportSize({ width, height });
      expect.soft(await olch(page, width), `${width}×${height}`).toEqual([]);
      expect.soft(await overflow(page), `${width}×${height}`).toEqual({ scroll: 0, out: [] });
    }
    expect(errors).toEqual([]);
  });

test("xaritadan uchala fanga kiriladi, orqaga tugmasi xaritaga qaytaradi", async ({ page }) => {
  await qoy(page, "/", { grade: 2, topics: { sub100: mavzu(3) } });
  for (const [sel, manzil] of [['[data-orol="2"]', "/orol/2"], ['a[data-til="en"]', "/til/en"], ['a[data-til="ru"]', "/til/ru"], ['[data-orol="1"]', "/orol/1"]]) {
    await page.locator(sel).click();
    await page.waitForURL(`**${manzil}`);
    await page.getByLabel("Xaritaga qaytish").click();
    await page.locator(".xarita").waitFor();
  }
  // Asosiy tugma to‘g‘ridan to‘g‘ri navbatdagi darajaga olib boradi
  await page.locator("[data-davom]").click();
  await page.waitForURL("**/mavzu/sub100/daraja/4");
  // Hamma sinfning darsi bor: bo‘sh orol yo‘q
  await page.goto("/");
  await expect(page.locator(".xarita-orol[data-yopiq]")).toHaveCount(0);
  for (const n of [1, 2, 3, 4, 5]) await expect(page.locator(`[data-orol="${n}"]`).first()).toBeAttached();
});

test("yopiq daraja va mavzu bosilmaydi, yangi mavzu tepasidan ochiladi", async ({ page }) => {
  await qoy(page, "/til/en", {}, { en: tilHolati("en", "uy", 2) });
  await expect(page.locator("a[data-dars]")).toHaveCount(3);
  await expect(page.locator(".mavzu-qator[data-yopiq]").first()).toBeVisible();
  const qator = page.locator('a[data-mavzu="oila"]');
  await qator.scrollIntoViewIfNeeded();
  await qator.click();
  await page.waitForURL("**/til/en/oila");
  await expect(page.locator(".mavzu-karta h2").first()).toHaveText("Oila va odamlar");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});
