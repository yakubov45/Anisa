import { expect, test, type Page } from "@playwright/test";
import { langByCode } from "../src/lang";
import { wagons } from "../src/lang/pack";
import { lettersOf, spelling } from "../src/lang/tasks";
import { expected } from "../src/engine/session";
import { overflow, profileOf, seed, tilHolati } from "./helpers";

/** Brauzer ovozini almashtiradi: aytilgan matnlar window.__said ga yig‘iladi */
const voice = (page: Page, langs: string[]) =>
  page.addInitScript((codes) => {
    const said: string[] = [];
    Object.assign(window, { __said: said });
    const voices = codes.map((lang) => ({ lang, name: lang, localService: true, default: false, voiceURI: lang }));
    class U {
      voice = null;
      lang = "";
      rate = 1;
      constructor(public text: string) {}
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: U });
    Object.defineProperty(window, "speechSynthesis", {
      value: { getVoices: () => voices, speak: (u: U) => said.push(u.text), cancel() {}, addEventListener() {}, removeEventListener() {} },
    });
  }, langs);

// Bitta test butun darsni o‘ynaydi, shuning uchun vaqti ko‘proq
test.setTimeout(120_000);

const runOf = async (page: Page, code: string, topic: string) => (await profileOf(page)).langs?.[code]?.runs?.[topic];
/** Balonlar suzib turadi, shuning uchun "to‘xtashini" kutmaymiz */
const click = (page: Page, sel: string) => page.locator(sel).first().click({ timeout: 8000, force: sel.startsWith("[data-variant") });
/** Robot 1 soniyadan tez javob beradi: chiqqan harakatli tanaffusni bola kabi bajaradi */
async function rest(page: Page) {
  const b = page.locator("[data-sakradim]");
  while (await b.count()) await b.click({ timeout: 8000 }).catch(() => {});
}

async function sentence(page: Page, s: any, right: boolean) {
  const e: any = expected(s);
  if (!e) return click(page, s.phase === "fix" ? "[data-davom]" : "[data-keyingi]");
  if (e.step) return click(page, `[data-variant="${e.step.answer}"]`);
  const p = e.problem;
  if (p.interact.t === "pick") await click(page, `[data-vidjet="tanlash"] [data-variant="${right ? p.answer : p.interact.options.find((o: string) => o !== p.answer)}"]`);
  else {
    const list = right ? wagons(p.answer) : wagons(p.answer).reverse();
    for (const w of list) await page.locator(`[data-vagon="${w.replaceAll('"', '\\"')}"]:not([disabled])`).first().click();
  }
  await click(page, "[data-tayyor]");
}

/** Bitta ekranni bosib o‘tadi */
async function step(page: Page, code: string, topic: string, right = true) {
  await rest(page);
  const lang = langByCode(code)!;
  const r = await runOf(page, code, topic);
  const seg = r.segs[r.at];
  if (seg.t === "learn") return (await click(page, "[data-davom]"), await click(page, "[data-davom]"));
  if (seg.t === "rule") {
    for (let i = 0; i < lang.rule(seg.rule)!.lesson.length; i++) await click(page, "[data-davom]");
    return;
  }
  if (seg.t === "story") {
    for (let i = 0; i < seg.lines.length; i++) await click(page, "[data-davom]");
    return;
  }
  if (!seg.game) return click(page, "[data-oyin]");
  const t = r.queue[0];
  if (t.session) return sentence(page, t.session, right);
  if (r.phase === "right") return click(page, "[data-keyingi]");
  if (t.game === "bozor") {
    // Savatda qolgan xato narsalar avval qaytariladi, keyin to‘g‘risi solinadi
    const tugadi = page.locator("[data-esladim]");
    if (await tugadi.count()) return tugadi.click();
    for (const olish = page.locator(".oyin-savat button"); await olish.count(); ) await olish.first().click();
    for (let i = 0; i < t.count; i++) await click(page, `[data-variant="${right ? t.words[0] : t.options.find((o: string) => o !== t.words[0])}"]`);
    return click(page, "[data-tayyor]");
  }
  if (r.phase === "help") {
    for (let i = 0; i < r.help.length; i++) await click(page, "[data-esladim]");
    return;
  }
  const [id] = t.words;
  if (t.game === "juft") {
    if (!right) await page.locator(`[data-chap="${id}"]`).click().then(() => page.locator(`[data-ong="${t.words[1]}"]`).click());
    for (const w of t.words) await page.locator(`[data-chap="${w}"]`).click().then(() => page.locator(`[data-ong="${w}"]`).click());
    return;
  }
  if (t.game === "ilon") {
    const letters = lettersOf(spelling(lang.word(id)));
    for (const l of right ? letters : [...letters].reverse()) await page.locator(`[data-harf="${t.kind === "yoz" ? l.toLowerCase() : l}"]:not([disabled])`).first().click();
    return click(page, "[data-tayyor]");
  }
  if (t.game === "aks") return click(page, "[data-aytdim]");
  if (t.game === "hikoya") {
    while (await page.locator('[data-yol="0"]').count()) await click(page, '[data-yol="0"]');
    return;
  }
  if (t.game === "krossvord") {
    const yozildi = new Set<string>();
    for (const [i, w] of t.cross.entries()) {
      await click(page, `[data-soz="${i}"]`);
      for (const [n, l] of [...w.text].entries()) {
        const joy = w.down ? `${w.x},${w.y + n}` : `${w.x + n},${w.y}`;
        if (!yozildi.has(joy)) await click(page, `[data-harf="${l}"]`);
        yozildi.add(joy);
      }
    }
    return click(page, "[data-tayyor]");
  }
  if (t.game === "detektiv") return click(page, `[data-variant="${right ? id : t.suspects.find((k: any) => k.id !== id).id}"]`);
  if (t.game === "josus") {
    return click(page, `[data-variant="${right ? t.sign.read : t.sign.fake}"]`);
  }
  if (t.game === "uylar" || t.game === "qoshimcha") return right ? click(page, `[data-variant="${id}"]`) : page.locator(`[data-vidjet="${t.game}"] [data-variant]:not([data-variant="${id}"])`).first().click();
  return click(page, `[data-variant="${right ? id : t.options.find((o: string) => o !== id)}"]`);
}

/** Darsni oxirigacha o‘ynaydi; har yangi turdagi ekran 360 px ga sig‘ishini tekshiradi va rasmga oladi */
async function play(page: Page, code: string, topic: string, name: string) {
  const seen = new Set<string>();
  for (let i = 0; i < 250; i++) {
    await page.waitForFunction(([c, t, k]) => !!JSON.parse(localStorage.getItem(k)!).profiles[0].langs?.[c]?.runs?.[t], [code, topic, "momiq-matematika"]);
    const r = await runOf(page, code, topic);
    const seg = r.segs[r.at];
    if (seg.t === "end") return seen;
    const t = r.queue[0];
    const kind = seg.t !== "game" ? seg.t : seg.game ? `${t.kind}-${t.session?.phase ?? r.phase}` : "tanlov";
    await rest(page);
    if (!seen.has(kind)) {
      seen.add(kind);
      await page.waitForTimeout(350);
      expect(await overflow(page), kind).toEqual({ scroll: 0, out: [] });
      await page.screenshot({ path: `shots/til-${name}-${kind}.png`, fullPage: true });
    }
    await step(page, code, topic);
  }
  throw new Error("dars tugamadi");
}

const cases = [
  ["en", "tanish", ["en-US"]],
  ["ru", "tanish", ["ru-RU"]],
  ["en", "tanish", []],
  ["ru", "harflar", []],
] as const;
for (const [code, topic, voices] of cases)
  test(`${code}/${topic}: dars boshidan oxirigacha, ovoz ${voices.length ? "bor" : "yo‘q"}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await voice(page, [...voices]);
    await seed(page, { coins: 5, auto: false });
    await page.goto("/");
    await page.locator(`[data-til="${code}"]`).click();
    // Birinchi mavzu ochiq turadi, boshqasi ro‘yxatdan tanlanadi
    if (topic !== "tanish") await page.locator(`[data-mavzu="${topic}"]`).click();
    await page.waitForURL(topic === "tanish" ? `**/til/${code}` : `**/til/${code}/${topic}`);
    await page.locator('[data-dars="1"]').click();
    if (!voices.length) await page.waitForTimeout(2700);
    await expect(page.locator("[data-ovoz]")).toHaveCount(voices.length ? 1 : 0);
    await play(page, code, topic, `${code}-${topic}${voices.length ? "" : "-jim"}`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `shots/til-${code}-${topic}${voices.length ? "" : "-jim"}-oxiri.png` });
    if (voices.length) expect((await page.evaluate(() => (window as any).__said)).length).toBeGreaterThan(5);
    await click(page, "[data-yopish]");
    await expect(page.locator('[data-dars="2"]')).toBeVisible();
    await page.reload();
    await expect(page.locator('[data-dars="2"]')).toBeVisible();
    const p = await profileOf(page);
    expect(p.coins).toBeGreaterThan(15);
    expect(p.langs[code].lessons[topic]).toBe(1);
    expect(errors).toEqual([]);
  });

async function at(page: Page, code: string, topic: string, done: number, extra: object = {}) {
  await seed(page, { grade: 3, auto: false });
  await page.evaluate(([c, x]: any) => {
    const s = JSON.parse(localStorage.getItem("momiq-matematika")!);
    s.profiles[0].langs = { [c]: x };
    localStorage.setItem("momiq-matematika", JSON.stringify(s));
  }, [code, tilHolati(code, topic, done, extra)]);
}

for (const [code, topic, no] of [["en", "oila", 1], ["ru", "oila", 1], ["ru", "harflar", 5], ["en", "fellar-5", 1], ["ru", "harakat-1", 1], ["en", "boglovchi-4", 1]] as const)
  test(`${code}/${topic} ${no}-dars qoida va o‘yinlari bilan`, async ({ page }) => {
    await voice(page, ["en-US", "ru-RU"]);
    await at(page, code, topic, no - 1, { diff: topic === "fellar-5" ? 3 : 1 });
    await page.goto(`/til/${code}/${topic}/${no}`);
    await play(page, code, topic, `${code}-${topic}`);
    await expect(page.locator("[data-tugadi]")).toBeVisible();
  });

test("xato so‘z: yordam chiqadi, yangilash va orqaga bilan yopib bo‘lmaydi", async ({ page }) => {
  await voice(page, ["en-US"]);
  await at(page, "en", "oila", 0);
  await page.goto("/til/en/oila/1");
  await page.locator("main").waitFor();
  let r: any;
  for (let i = 0; i < 60; i++) {
    r = await page.waitForFunction(() => JSON.parse(localStorage.getItem("momiq-matematika")!).profiles[0].langs.en.runs?.oila).then((h) => h.jsonValue());
    if (r.segs[r.at].t === "game" && r.segs[r.at].game && r.queue[0].words.length && !r.queue[0].session) break;
    await step(page, "en", "oila");
  }
  const id = r.queue[0].words[0];
  await step(page, "en", "oila", false);
  r = await runOf(page, "en", "oila");
  expect(r.owed.map((o: any) => o.id)).toContain(id);
  await expect(page.locator(`[data-eslatma="${id}"]`)).toBeVisible();
  await expect(page.locator("[data-keyingi]")).toHaveCount(0);
  await page.screenshot({ path: "shots/til-eslatma.png" });
  await page.reload();
  await expect(page.locator(`[data-eslatma="${id}"]`)).toBeVisible();
  await page.goto("/til/en/oila/sinov");
  await expect(page.locator(`[data-eslatma="${id}"]`)).toBeVisible();
  for (let i = 0; i < 40; i++) {
    r = await runOf(page, "en", "oila");
    if (!r.owed.length) break;
    await step(page, "en", "oila");
  }
  expect(r.owed).toEqual([]);
});

test("gapdagi xato matematikadagi tartib bilan tuzatiladi", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await voice(page, []);
  await at(page, "ru", "oila", 0, { rules: { rod: { seen: true, miss: 1, due: 0 } } });
  await page.goto("/til/ru/oila/1");
  let r: any;
  for (let i = 0; i < 80; i++) {
    r = await page.waitForFunction(() => JSON.parse(localStorage.getItem("momiq-matematika")!).profiles[0].langs.ru.runs?.oila).then((h) => h.jsonValue());
    expect(r.segs[r.at].t, "gap topshirig‘i chiqmadi").not.toBe("end");
    if (r.queue[0]?.session?.phase === "ask") break;
    await step(page, "ru", "oila");
  }
  const s = async () => (await runOf(page, "ru", "oila")).queue[0].session;
  await sentence(page, await s(), false);
  await expect(page.locator("[data-keyingi]")).toHaveCount(0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: "shots/til-gap-xato.png", fullPage: true });
  await page.reload();
  await expect(page.locator("[data-keyingi]")).toHaveCount(0);
  const stages: string[] = [];
  for (let i = 0; i < 20 && (await s()).phase === "fix"; i++) {
    stages.push((await s()).fix.stage);
    expect(await overflow(page)).toEqual({ scroll: 0, out: [] });
    await sentence(page, await s(), true);
  }
  expect(stages).toContain("retry");
  expect(stages.at(-1)).toBe("twin");
  await expect(page.locator("[data-keyingi]")).toBeVisible();
  expect(errors).toEqual([]);
});

test("20 soniya jim tursa, tanaffus taklif qilinadi; yopiq dars manzildan ochilmaydi", async ({ page }) => {
  await page.clock.install();
  await voice(page, ["en-US"]);
  await at(page, "en", "oila", 0);
  await page.goto("/til/en/oila/5");
  await expect(page.getByText("Bu dars hali yopiq")).toBeVisible();
  await page.goto("/til/en/oila/1");
  await page.locator("[data-variant], [data-vidjet], [data-davom]").first().waitFor();
  for (let i = 0; i < 12; i++) {
    const r = await runOf(page, "en", "oila");
    if (r.segs[r.at].t === "game" && r.segs[r.at].game) break;
    await step(page, "en", "oila");
  }
  await page.clock.runFor(21_000);
  await expect(page.getByText("O‘ylayapsanmi?")).toBeVisible();
  await page.screenshot({ path: "shots/til-jim.png" });
  await page.getByRole("button", { name: "Tanaffus" }).click();
  await expect(page.getByRole("dialog")).toContainText("ingliz");
  for (let i = 0; i < 6; i++) await page.locator("[data-sakradim]").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("til sahifalari 360 px va keng ekranda", async ({ page }) => {
  await voice(page, ["en-US", "ru-RU"]);
  for (const [code, topic] of [["en", "ovqat"], ["ru", "harflar"], ["en", "boglovchi-4"]] as const) {
    await at(page, code, topic, 2);
    for (const [n, url] of [["bosh", `/til/${code}`], ["mavzu", `/til/${code}/${topic}`], ["uy", "/"]]) {
      await page.goto(url);
      await page.waitForTimeout(400);
      expect(await overflow(page), url).toEqual({ scroll: 0, out: [] });
      await page.screenshot({ path: `shots/til-${n}-${code}-${topic}.png`, fullPage: true });
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.waitForTimeout(400);
  expect((await overflow(page)).scroll).toBe(0);
  await page.screenshot({ path: "shots/til-keng.png", fullPage: true });
});
