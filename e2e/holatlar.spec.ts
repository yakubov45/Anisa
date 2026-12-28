import { expect, test, type Page } from "@playwright/test";
import { next, proceed, submit, type Ctx, type Session } from "@/engine/session";
import { levelProblems } from "@/engine/problems";
import { topicById } from "@/lib/topics";
import type { Problem } from "@/lib/types";
import { KEY, seed } from "./helpers";

/**
 * Mashq ekranining hamma holati hamma o‘lchamda: hech narsa kesilmaydi, varaq tenglamani yopmaydi,
 * tenglama joyidan sakramaydi. Holatlarni dvigatelning o‘zi yasaydi, sahifa qayta yuklanmaydi.
 */
const OLCHAM = [[360, 640], [360, 740], [390, 844], [768, 1024], [1280, 740]] as const;

const seeded = (n: number) => () => ((n = (n * 16807) % 2147483647), (n - 1) / 2147483646);

function holatlar(topicId: string, level: number): [string, Session][] {
  const rng = seeded(level * 97 + topicId.length);
  const ctx: Ctx = { topic: (id) => topicById(id)!, rng };
  const problems = levelProblems(topicById(topicId)!, level, new Set(), rng);
  // Har xil ko‘rinishdagi misollardan bittadan
  const turlar = [...new Map(problems.map((p) => [`${p.form}${p.interact?.t}${!!p.choices}`, p])).values()];
  const out: [string, Session][] = [];
  const xato = (p: Problem) => ["987", "986", "985"].find((x) => p.mistakes.every((m) => m.answer !== x) && x !== p.answer)!;
  for (const p of turlar) {
    const nom = (s: string) => `${topicId}-${level} ${p.form} ${p.equation.join(" ")}: ${s}`;
    const add = (s: string, x: Session) => (out.push([nom(s), x]), x);
    const go = (s: Session, javob: string) => submit(s, javob, ctx).session;
    const s0: Session = { topicId, level, replay: false, items: problems.map((_, i) => ({ problem: i === 4 ? p : problems[i], result: i < 4 ? (i % 2 ? "fixed" : "first") : null })), index: 4, phase: "ask", fix: null };
    add("savol", s0);
    add("birinchi urinishda to‘g‘ri", go(s0, p.answer));
    for (const m of new Map(p.mistakes.map((m) => [m.type, m])).values()) {
      const x = add(`xato ${m.type} ${m.answer}`, go(s0, m.answer));
      add(`qadam ${m.type}`, proceed(x, ctx));
    }
    // Tipik xatoga o‘xshamaydi: qadamlarga bo‘linadi, keyin yordam kuchayadi
    let s = add("birlik", go(s0, xato(p)));
    add("birlik xato", go(s, "987"));
    while (s.fix?.stage === "probe") s = add(`birlik ${s.fix.step}`, go(s, p.steps[s.fix.step].answer));
    const qayta = s;
    const egizak = add("egizak", go(qayta, p.answer));
    add("tuzatildi", go(egizak, egizak.fix!.twin!.answer));
    s = add("qadamlar", go(qayta, "987"));
    for (const n of [1, 2, 3]) s = add(`qadamlar ${n}-yordam`, go(s, "987"));
    while (s.fix?.stage === "steps") s = go(s, p.steps[s.fix.step].answer);
    s = add("yechim", go(s, "987"));
    s = add("osonroq", proceed(s, ctx));
  }
  return out;
}

/** Holatlarni birma-bir qo‘yib, sahifaning ichida o‘lchaydi. Bo‘sh ro‘yxat: hammasi joyida */
const olch = (page: Page, holatlar: Session[], rang: boolean) =>
  page.evaluate(async ([key, holatlar, rang]) => {
    const qoy = async (s: Session) => {
      const st = JSON.parse(localStorage.getItem(key)!);
      st.profiles[0].topics[s.topicId].sessions = { [s.level]: s };
      localStorage.setItem(key, JSON.stringify(st));
      window.dispatchEvent(new StorageEvent("storage", { key }));
      // Faqat mikrotasklar: React chizib ulguradi, brauzer esa har holatni ekranga bo‘yab o‘tirmaydi
      for (let i = 0; i < 30; i++) await null;
    };
    const natija: { xato: string[]; tenglama: number }[] = [];
    for (const s of holatlar) {
      await qoy(s);
      natija.push(bitta(s));
    }
    return natija;

    function bitta(s: Session) {
    const xato: string[] = [];
    const [W, H] = [document.documentElement.clientWidth, innerHeight];
    const q = (sel: string, el: ParentNode = document) => [...el.querySelectorAll<HTMLElement>(sel)];
    const box = (e: Element) => e.getBoundingClientRect();
    const nom = (e: Element) => `${e.tagName.toLowerCase()}.${String(e.getAttribute("class") ?? "").split(" ")[0]}`;
    const kor = (e: Element) => box(e).width > 0 && getComputedStyle(e).visibility === "visible";

    if (document.documentElement.scrollWidth > W) xato.push("yonga suriladi");
    if (document.documentElement.scrollHeight > H + 1) xato.push(`pastga suriladi ${document.documentElement.scrollHeight - H}px`);
    for (const e of q("main *")) if (!e.closest("svg") && kor(e) && (box(e).right > W + 1 || box(e).left < -1)) xato.push(`chetga chiqdi ${nom(e)}`);
    for (const i of document.images) if (i.complete && !i.naturalWidth) xato.push(`rasm yo‘q ${i.src}`);

    // Ko‘rgazma: hamma narsa o‘z kartasi ichida, qatorlar ustma-ust tushmaydi
    for (const k of q(".uy-tana, .savat, .karta-oq, .ustun").filter(kor)) {
      const b = box(k);
      const kb = box(k.closest(".korgazma")!);
      if (b.bottom > kb.bottom + 1 || b.top < kb.top - 1) xato.push(`${nom(k)} ko‘rgazmadan chiqdi ${Math.round(b.bottom - kb.bottom)}`);
      for (const e of q("p, svg, .uy-nom, .uy-qator, .uy-qator *, .quti-katta, .buyum, .katak, .savat-joy, div", k)) {
        const r = box(e);
        if (r.width && (r.bottom > b.bottom + 1 || r.top < b.top - 1 || r.right > b.right + 1 || r.left < b.left - 1)) xato.push(`${nom(e)} ${nom(k)} dan chiqdi`);
      }
      const bolalar = [...k.children].filter(kor).map(box);
      bolalar.forEach((r, i) => i && r.top < bolalar[i - 1].bottom - 1 && r.left < bolalar[i - 1].right && xato.push(`${nom(k)} ichida ustma-ust`));
    }

    // Qutilar va olmalar uyning nomi yoki yozuvi ustiga chiqmaydi
    for (const k of q(".uy-qator").filter(kor)) for (const e of q("img", k)) if (box(e).bottom > box(k).bottom + 1 || box(e).top < box(k).top - 1) xato.push("rasm qatoridan chiqdi");
    // Butun misol so‘ralganda tepadagi olmalar soni pastdagi songa teng: 6 quti = 60 olma, 60 − 20
    const f = s.fix;
    const butun = s.phase === "ask" || s.phase === "right" ? s.items[s.index].problem : s.phase === "fixed" || f?.stage === "twin" ? f?.twin : f?.stage === "retry" ? f.target : f?.stage === "easier" ? f.easier : null;
    if (butun?.visual?.t === "blocks") {
      const uyda = q(".uy-olma").map((e) => Number(/(\d+) olma/.exec(e.textContent!)![1]));
      if (uyda.length !== 2 || uyda[0] + uyda[1] !== Number(butun.equation[0])) xato.push(`uyda ${uyda.join(" + ")} olma, savolda ${butun.equation[0]}`);
    }

    const teng = document.querySelector(".tenglama")!;
    // Xato katak atrofidagi 7px tilla halqa ham ko‘rinib tursin
    const past = Math.max(...q("span", teng).map((e) => box(e).bottom + (e.dataset.holat === "xato" ? 7 : 0)), box(teng).top);
    const savol = box(document.querySelector("[data-savol]")!);
    if (savol.bottom > Math.min(...q(".katak", teng).map((e) => box(e).top), 9999) + 1) xato.push("savol tenglamaga tegdi");
    if (savol.top < box(document.querySelector(".korgazma")!).bottom - 1 && W < 1024) xato.push("savol ko‘rgazmaga tegdi");
    const varaq = document.querySelector('.varaq[data-ochiq="true"]');
    const kerak = s.phase === "right" || s.phase === "fixed" ? "to‘g‘ri" : s.fix?.stage === "explain" || s.fix?.stage === "solution" ? "xato" : "yopiq";
    const ochiq = !varaq ? "yopiq" : varaq.classList.contains("varaq--togri") ? "to‘g‘ri" : "xato";
    if (kerak !== ochiq) xato.push(`varaq ${kerak} bo‘lishi kerak, hozir ${ochiq}`);
    if (varaq) {
      const tepa = Math.min(box(varaq).top, ...q("img", varaq).filter(kor).map((e) => box(e).top));
      if (tepa < past - 1) xato.push(`varaq tenglamani yopdi ${Math.round(past - tepa)}px`);
      if (box(varaq).bottom > H + 1) xato.push("varaq pastdan chiqdi");
      for (const e of q("*", varaq)) if (box(e).bottom > box(varaq).bottom + 1 || box(e).right > box(varaq).right + 1) xato.push(`${nom(e)} varaqdan chiqdi`);
      const tugma = document.querySelector(".mashq-past")!.lastElementChild!;
      if (W >= 1024 && box(tugma).bottom + 5 > box(varaq).bottom) xato.push("klaviatura varaq ostidan ko‘rindi");
    }

    // Bosiladigan joylar va matn kontrasti
    for (const e of q("main button:not(:disabled), main a")) if (kor(e) && !e.closest("[inert]") && Math.min(box(e).width, box(e).height) < 44) xato.push(`kichik tugma ${nom(e)} ${Math.round(box(e).width)}×${Math.round(box(e).height)}`);
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const L = (c: number[]) => c.slice(0, 3).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    for (const e of rang ? q("main *") : []) {
      if (!kor(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
      let f: Element | null = e;
      while (f && (rgb(getComputedStyle(f).backgroundColor)[3] ?? 1) === 0) f = f.parentElement;
      const [a, b] = [L(rgb(getComputedStyle(e).color)), L(rgb(getComputedStyle(f ?? document.documentElement).backgroundColor))].sort((x, y) => y - x);
      const k = (a + 0.05) / (b + 0.05);
      if (k < 4.5) xato.push(`kontrast ${k.toFixed(1)} ${nom(e)} "${e.textContent!.slice(0, 12)}"`);
      if (parseFloat(getComputedStyle(e).fontSize) < 14) xato.push(`mayda matn ${nom(e)}`);
    }
    return { xato: [...new Set(xato)], tenglama: Math.round(box(teng).top) };
    }
  }, [KEY, holatlar, rang] as const);

for (const topic of ["add10", "sub100"])
  for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    test(`${topic} ${level}-daraja: hamma holat hamma o‘lchamda`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await seed(page, { grade: 3, coins: 1250, passed: 9 });
      await page.goto(`/mavzu/${topic}/daraja/${level}`);
      await page.locator(".mashq").waitFor();
      const royxat = holatlar(topic, level);
      for (const [i, [width, height]] of OLCHAM.entries()) {
        await page.setViewportSize({ width, height });
        const natija = await olch(page, royxat.map((r) => r[1]), i === 0);
        const xatolar = natija.flatMap((n, k) => n.xato.map((x) => `${royxat[k][0]} | ${x}`));
        expect.soft(xatolar.slice(0, 40), `${width}×${height}: ${xatolar.length} ta`).toEqual([]);
        // Tenglama hamma holatda bitta joyda turadi
        const joylar = new Map(natija.map((n, k) => [n.tenglama, royxat[k][0]]));
        expect.soft([...joylar], `${width}×${height} tenglama sakramaydi`).toHaveLength(1);
      }
    });
