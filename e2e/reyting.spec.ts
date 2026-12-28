import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { langByCode } from "../src/lang";
import { AVATARLAR, type Qator, type RoyxatQatori } from "../src/lib/reyting";
import { topics } from "../src/lib/topics";
import { KEY, overflow } from "./helpers";

/**
 * Reyting. O‘z serverida tekshiriladi:
 *   REYTING_XOTIRA=1 npx next dev -p 3207
 * O‘zgaruvchisiz ishga tushirilsa, reyting o‘chiq holati tekshiriladi. Server yo‘q bo‘lsa, testlar o‘tkazib yuboriladi.
 */
const MANZIL = process.env.REYTING_MANZIL ?? "http://localhost:3207";
test.use({ baseURL: MANZIL });
// Hamma test bitta bazaga yozadi
test.describe.configure({ mode: "serial" });

let bor: boolean | null = null;
test.beforeAll(async ({ request }) => {
  bor = await request.get("/api/reyting/holat").then(async (r) => (r.ok() ? ((await r.json()) as { bor: boolean }).bor : null), () => null);
});
const yoqiq = () => test.skip(bor !== true, `${MANZIL} da reyting yoqilmagan`);

/* ---------- Tayyorlash ---------- */

const mavzu = (n: number) => ({
  lessonDone: true,
  guided: 3,
  levels: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, { stars: 3, passed: true }])),
  sessions: {},
  seen: [],
});
const bola = (x: object = {}) => ({ id: "p1", name: "Chaqqon", avatar: "🦊", grade: 3, coins: 5, owned: [], worn: {}, topics: { divrem: mavzu(3) }, mistakes: {}, reviews: [], ...x });
async function qoy(page: Page, ...bolalar: object[]) {
  await page.goto("/profil");
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify({ version: 1, profiles: bolalar, activeId: "p1", sound: false })]);
}
const profil = (page: Page, i = 0) => page.evaluate(([k, i]) => JSON.parse(localStorage.getItem(k as string)!).profiles[i as number], [KEY, i] as const);

const kalitlar: string[] = [];
let raqam = 0;
/** Boshqa qurilmadagi bola */
async function boshqa(request: APIRequestContext, q: Partial<Qator>) {
  const k = `Bearer ${(Date.now() * 1000 + raqam++).toString(16).padStart(32, "0")}.${"b".repeat(64)}`;
  kalitlar.push(k);
  const r = await request.post("/api/reyting", { headers: { Authorization: k }, data: { nom: "Dono", rasm: "🐼", sinf: 2, yulduz: 12, joy: {}, ...q } });
  expect(r.status()).toBe(201);
}
test.afterEach(async ({ request }) => {
  for (const k of kalitlar.splice(0)) await request.delete("/api/reyting", { headers: { Authorization: k } });
});

const chaqiriq = (page: Page) => page.locator("[data-reyting-taklif]");
const qatorlar = (page: Page) => page.locator(".reyting-qator");

/* ---------- O‘chiq ---------- */

test("baza ulanmagan bo‘lsa, sayt avvalgidek: tugma ham, taklif ham, sahifa ham, xato ham yo‘q", async ({ page }) => {
  test.skip(bor !== false, "reyting yoqilgan yoki server yo‘q");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await qoy(page, bola());
  const javob = page.waitForResponse("**/api/reyting/holat");
  await page.goto("/");
  expect((await javob).status()).toBe(200);
  await page.locator(".xarita").waitFor();
  await page.waitForTimeout(500);
  await expect(page.locator(".menyu a")).toHaveCount(2);
  await expect(page.locator("[data-reyting], [data-reyting-taklif]")).toHaveCount(0);
  expect(await page.locator("body").innerText()).not.toMatch(/reyting/i);
  expect(errors).toEqual([]);
  // Notanish manzildagi bilan bir xil "topilmadi" sahifasi (next dev uni 200 holati bilan beradi, shuning uchun matni tekshiriladi)
  await page.goto("/reyting");
  await expect(page.getByText("This page could not be found")).toBeVisible();
  await expect(page.locator(".reyting")).toHaveCount(0);
});

/* ---------- Yoqiq ---------- */

test("taklif: “Kerak emas” bir marta bosiladi, hech narsa yuborilmaydi va qayta so‘ralmaydi", async ({ page }) => {
  yoqiq();
  const yuborildi: string[] = [];
  page.on("request", (r) => r.url().endsWith("/api/reyting") && yuborildi.push(r.method()));
  await qoy(page, bola());
  await page.goto("/");
  await expect(chaqiriq(page)).toBeVisible();
  // Ha va yo‘q bir xil kattalikda
  const [ha, yoq] = await Promise.all(["Qo‘shilaman", "Kerak emas"].map((t) => page.getByRole("button", { name: t }).boundingBox()));
  expect([Math.round(ha!.width), Math.round(ha!.height)]).toEqual([Math.round(yoq!.width), Math.round(yoq!.height)]);
  await page.getByRole("button", { name: "Kerak emas" }).click();
  await expect(chaqiriq(page)).toBeHidden();
  expect((await profil(page)).reyting).toEqual({ rozi: false });
  await page.reload();
  await page.locator("[data-reyting]").waitFor();
  await page.waitForTimeout(4000);
  await expect(chaqiriq(page)).toHaveCount(0);
  expect(yuborildi).toEqual([]);
});

test("yulduzi yo‘q bolaga xaritada taklif chiqmaydi, menyudan kirib qo‘shilsa ro‘yxatni ko‘radi, o‘zi ko‘rinmaydi", async ({ page, request }) => {
  yoqiq();
  await boshqa(request, { nom: "Dono", yulduz: 12, joy: { mat: { mavzu: "sub100", otgan: 4, tugadi: false } } });
  await qoy(page, bola({ name: "Kuzatuvchi", topics: {} }));
  await page.goto("/");
  await page.locator("[data-reyting]").click();
  await page.waitForURL("**/reyting");
  await expect(chaqiriq(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Qo‘shilaman" }).click();
  await expect(page.locator("[data-xulosa]")).toContainText("Bitta daraja yoki til darsini tugatsang");
  await expect(qatorlar(page).filter({ hasText: "Dono" })).toContainText("2-sinf, 100 ichida ayirish, 5-daraja");
  await expect(qatorlar(page).filter({ hasText: "Kuzatuvchi" })).toHaveCount(0);
  const { reyting } = await profil(page);
  kalitlar.push(`Bearer ${reyting.id}.${reyting.kalit}`);
});

test("qo‘shiladi, o‘z qatorini ko‘radi, yutug‘i o‘zi yuboriladi, chiqsa qatori o‘chadi", async ({ page, request }) => {
  yoqiq();
  test.setTimeout(150_000);
  await boshqa(request, { nom: "Dono", yulduz: 12 });
  // Ikki so‘zli nomda familiya bo‘lishi mumkin: bola taxallusni o‘zi yozadi
  await qoy(page, bola({ name: "Ali Valiyev" }));
  await page.goto("/");
  const maydon = page.getByLabel("Reytingdagi taxallusing");
  await expect(maydon).toHaveValue("");
  const qoshil = page.getByRole("button", { name: "Qo‘shilaman" });
  await qoshil.click();
  await expect(chaqiriq(page).getByRole("status")).toContainText("faqat harflar");
  await maydon.fill("Suka");
  await qoshil.click();
  await expect(chaqiriq(page).getByRole("status")).toContainText("Boshqasini o‘ylab top");
  await maydon.fill("Yo'lbars");
  await qoshil.click();
  await page.waitForURL("**/reyting");

  const men = page.locator(".reyting-qator[data-men]");
  await expect(men).toContainText("Yo‘lbars");
  await expect(men).toContainText("Matematika: 3-sinf, Qoldiqli bo‘lish, 4-daraja");
  await expect(men).toContainText("Ingliz tili: hali boshlanmagan");
  await expect(page.locator("[data-xulosa]")).toHaveText("Sen 2-o‘rindasan. Yana 3 ta yulduz olsang, 1-o‘ringa chiqasan.");
  expect(await page.locator("body").innerText()).not.toContain("Valiyev");

  // Yangi yulduz: o‘z ekranida darrov, serverga bir daqiqa ichida
  await page.evaluate((k) => {
    const s = JSON.parse(localStorage.getItem(k)!);
    s.profiles[0].topics.divrem.levels[4] = { stars: 3, passed: true };
    localStorage.setItem(k, JSON.stringify(s));
  }, KEY);
  const yuborildi = page.waitForRequest((r) => r.method() === "PUT", { timeout: 90_000 });
  await page.reload();
  await expect(page.locator("[data-xulosa]")).toHaveText("Sen 1-o‘rindasan. Barakalla!");
  await expect(page.locator(".reyting-orin")).toHaveText(["1", "1"]);
  expect((await yuborildi).postDataJSON()).toEqual({ nom: "Yo‘lbars", rasm: "🦊", sinf: 3, yulduz: 12, joy: { mat: { mavzu: "divrem", otgan: 4, tugadi: false } } });

  const { reyting } = await profil(page);
  const k = { Authorization: `Bearer ${reyting.id}.${reyting.kalit}` };
  await page.getByRole("button", { name: "Reytingdan chiqish" }).click();
  await page.getByRole("button", { name: "Chiqaman" }).click();
  await expect(page.getByText("Sen reytingda yo‘qsan")).toBeVisible();
  expect((await profil(page)).reyting).toEqual({ rozi: false });
  expect((await request.get("/api/reyting", { headers: k })).status()).toBe(404);
  // Fikrini o‘zgartirsa, yana qo‘shilishi mumkin
  await page.getByRole("button", { name: "Qo‘shilish" }).click();
  await expect(maydon).toBeVisible();
});

test("qator bazadan o‘chirilsa, o‘zi qaytib kelmaydi, boladan qaytadan so‘raladi", async ({ page, request }) => {
  yoqiq();
  await qoy(page, bola());
  await page.goto("/reyting");
  await page.getByRole("button", { name: "Qo‘shilaman" }).click();
  await expect(qatorlar(page)).toHaveCount(1);
  const { reyting } = await profil(page);
  await request.delete("/api/reyting", { headers: { Authorization: `Bearer ${reyting.id}.${reyting.kalit}` } });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Reytingga qo‘shilasanmi?" })).toBeVisible();
  expect((await profil(page)).reyting).toBeUndefined();
});

test("internet yo‘q: sayt ishlayveradi, qo‘shilish va ro‘yxat tushunarli javob beradi", async ({ page }) => {
  yoqiq();
  await qoy(page, bola());
  await page.goto("/");
  await chaqiriq(page).waitFor();
  await page.route("**/api/reyting", (r) => r.abort());
  await page.getByRole("button", { name: "Qo‘shilaman" }).click();
  await expect(chaqiriq(page).getByRole("status")).toContainText("Internet yo‘qqa o‘xshaydi");
  expect((await profil(page)).reyting).toBeUndefined();
  await qoy(page, bola({ reyting: { rozi: true, id: "a".repeat(32), kalit: "b".repeat(64), nom: "Chaqqon" } }));
  await page.goto("/reyting");
  await expect(page.getByText("Ro‘yxat ochilmadi")).toBeVisible();
  await page.getByLabel("Xaritaga qaytish").click();
  await page.locator("[data-davom]").click();
  await page.waitForURL("**/mavzu/**");
  expect((await profil(page)).reyting.rozi).toBe(true);
});

/* ---------- Ko‘rinishi ---------- */

const OLCHAM = [[360, 640], [390, 844], [768, 1024], [1024, 768], [1280, 740]] as const;
const NOMLAR = ["Mahmudaxonimoy", "Abdurahmonjon", "Ўткирбекжонлар", "Li", "O‘g‘iloy", "Chaqqon", "Dono"];
const uzun = <T extends { title: string }>(l: T[]) => l.reduce((a, b) => (b.title.length > a.title.length ? b : a));
const [m, e, r] = [uzun(topics), uzun(langByCode("en")!.topics), uzun(langByCode("ru")!.topics)];

/** Birinchi uchtasi teng, qolgani kamayib boradi. "men" o‘rtada */
const royxat = (n: number): RoyxatQatori[] =>
  Array.from({ length: n }, (_, i) => ({
    nom: NOMLAR[i % NOMLAR.length],
    rasm: AVATARLAR[i % AVATARLAR.length][0],
    sinf: (i % 9) + 1,
    yulduz: i < 3 ? 588 : Math.max(1, 400 - i * 13),
    joy: {
      mat: { mavzu: i % 2 ? "add10" : m.id, otgan: i % 10, tugadi: false },
      ...(i % 3 && { en: { mavzu: e.id, otgan: e.lessons.length, tugadi: i % 2 === 0 } }),
      ...(i % 4 && { ru: { mavzu: r.id, otgan: 1, tugadi: false } }),
    },
    ...(i === Math.min(n - 1, Math.max(3, n >> 1)) && { men: true }),
  }));

/** Kesilgan yozuv, kichik tugma, mayda matn va past kontrast */
const kamchilik = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const kor = (x: Element) => x.getBoundingClientRect().width > 0 && x.checkVisibility({ visibilityProperty: true });
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const L = (c: number[]) => c.slice(0, 3).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    for (const x of document.querySelectorAll<HTMLElement>("main *")) {
      // Xarita tepasidagi ism uch nuqta bilan qisqaradi: u shu yerning ishi emas
      if (!kor(x) || x.closest("svg, .oyinchi")) continue;
      const nom = `${x.tagName.toLowerCase()}.${x.className} "${(x.textContent ?? "").trim().slice(0, 20)}"`;
      const b = x.getBoundingClientRect();
      if (x.matches("a, button, input") && Math.min(b.width, b.height) < 44) out.push(`kichik ${nom}`);
      if (![...x.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
      if (x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== "inline") out.push(`kesildi ${nom}`);
      if (parseFloat(getComputedStyle(x).fontSize) < 14) out.push(`mayda ${nom}`);
      let f: Element | null = x;
      while (f && (rgb(getComputedStyle(f).backgroundColor)[3] ?? 1) === 0) f = f.parentElement;
      const [p, q] = [L(rgb(getComputedStyle(x).color)), L(rgb(getComputedStyle(f ?? document.documentElement).backgroundColor))].sort((s, t) => t - s);
      if ((p + 0.05) / (q + 0.05) < 4.5) out.push(`kontrast ${nom}`);
    }
    return [...new Set(out)].slice(0, 8);
  });

const surat = process.env.REYTING_SURAT;
async function tekshir(page: Page, nom: string) {
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  for (const [width, height] of OLCHAM) {
    await page.setViewportSize({ width, height });
    expect.soft(await overflow(page), `${nom} ${width}×${height}`).toEqual({ scroll: 0, out: [] });
    expect.soft(await kamchilik(page), `${nom} ${width}×${height}`).toEqual([]);
    if (surat) {
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${surat}/${nom}-${width}x${height}.png` });
    }
  }
}

for (const n of [1, 5, 30])
  test(`ko‘rinishi: ${n} ta bola`, async ({ page }) => {
    yoqiq();
    await page.emulateMedia({ reducedMotion: "reduce" });
    const list = royxat(n);
    const men = list.find((q) => q.men)!;
    // O‘z qatori qurilmadan olinadi: profil ham shunga mos
    const p = bola({ name: men.nom, grade: men.sinf, topics: Object.fromEntries(topics.slice(0, 7).map((t) => [t.id, mavzu(10)])), reyting: { rozi: true, id: "a".repeat(32), kalit: "b".repeat(64), nom: men.nom } });
    await page.route("**/api/reyting", (r) => r.fulfill({ json: r.request().method() === "GET" ? { qatorlar: list } : {} }));
    await qoy(page, p);
    await page.goto("/reyting");
    await expect(qatorlar(page)).toHaveCount(n);
    await expect(page.locator(".reyting-qator[data-men]")).toHaveCount(1);
    if (n > 3) await expect(page.locator(".reyting-orin").nth(3)).toHaveText("4");
    if (n > 3) expect(await page.locator(".reyting-orin").evaluateAll((x) => x.slice(0, 3).map((y) => y.textContent))).toEqual(["1", "1", "1"]);
    await tekshir(page, `royxat-${n}`);
    // Pastki tugma va chiqish varag‘i
    await page.setViewportSize({ width: 360, height: 640 });
    await page.getByRole("button", { name: "Reytingdan chiqish" }).click();
    await expect(page.getByRole("button", { name: "Chiqaman" })).toBeInViewport({ ratio: 1 });
    await tekshir(page, `chiqish-${n}`);
  });

test("ko‘rinishi: taklif xaritada va sahifada, xato yozuvi bilan ham tugmalar joyida", async ({ page }) => {
  yoqiq();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await qoy(page, bola({ name: "Mahmudaxonimoy" }));
  await page.goto("/");
  await chaqiriq(page).waitFor();
  await tekshir(page, "taklif-xarita");
  const tugma = page.getByRole("button", { name: "Qo‘shilaman" });
  for (const [width, height] of OLCHAM) {
    await page.setViewportSize({ width, height });
    await page.getByLabel("Reytingdagi taxallusing").fill("Chaqqon");
    for (const t of ["Qo‘shilaman", "Kerak emas"]) await expect(page.getByRole("button", { name: t }), `${width}×${height}`).toBeInViewport({ ratio: 1 });
    const oldin = await tugma.boundingBox();
    await page.getByLabel("Reytingdagi taxallusing").fill("A1");
    await tugma.click();
    expect(await tugma.boundingBox(), `${width}×${height}`).toEqual(oldin);
  }
  await page.goto("/reyting");
  await tekshir(page, "taklif-sahifa");
});
