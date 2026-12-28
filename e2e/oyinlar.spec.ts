import { expect, test, type Page } from "@playwright/test";
import { langs } from "../src/lang";
import { topicWords } from "../src/lang/pack";
import { gameQueue, gamesFor } from "../src/lang/tasks";
import type { Game, Run, Task } from "../src/lang/types";
import { seeded } from "../src/lib/rng";
import { overflow, seed, tilHolati } from "./helpers";

/** Har bir til o‘yini: savol, xato va to‘g‘ri holati eng kichik va oddiy telefonda sig‘adi. Rasmlari shots/oyin-*.png */
const OYINLAR: Game[] = ["balon", "juft", "ilon", "poyezd", "josus", "bozor", "buyruq", "detektiv", "hikoya", "krossvord", "aks", "uylar", "qoshimcha"];
const OLCHAM = [[360, 640], [390, 844]] as const;

async function qoy(page: Page, code: string, topic: string, run: Run) {
  await page.evaluate(([c, x]: any) => {
    const s = JSON.parse(localStorage.getItem("momiq-matematika")!);
    s.profiles[0].langs = { [c]: x };
    localStorage.setItem("momiq-matematika", JSON.stringify(s));
  }, [code, tilHolati(code, topic, 1, { runs: { [topic]: run } })]);
}

for (const lang of langs)
  for (const game of OYINLAR) {
    const known = (topic: string) => tilHolati(lang.code, topic, 1) as any;
    const bor = lang.topics.filter((t) => (t.kind === "words" || game === "josus") && t.level !== "B2" && gamesFor(t, lang, known(t.id)).includes(game));
    if (!bor.length) continue;
    // Eng boshidagi va eng uzun so‘zli mavzu
    const uzun = (id: string) => Math.max(...topicWords(lang.topic(id)!, lang).map((w) => Math.max(lang.word(w).w.length, lang.word(w).uz.length)));
    const mavzular = [...new Set([bor[0].id, bor.reduce((a, b) => (uzun(b.id) > uzun(a.id) ? b : a)).id])];
    for (const topic of mavzular)
      test(`${lang.code} ${game} (${topic}): hamma holati sig‘adi`, async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        const words = [...topicWords(lang.topic(topic)!, lang)].sort((a, b) => lang.word(b).w.length - lang.word(a).w.length);
        const navbat = gameQueue(lang, game, words, 6, known(topic), 2, seeded(5)) as Task[];
        expect(navbat.length).toBeGreaterThan(0);
        const xil = [...new Map(navbat.map((t) => [t.kind + (t.show ?? ""), t])).values()];
        const id = (t: Task) => t.words[0];
        for (const t of xil)
          for (const [holat, phase] of [["savol", "ask"], ["xato", "help"], ["togri", "right"]] as const) {
            if (holat === "xato" && ["hikoya", "aks"].includes(game)) continue;
            const run: Run = { topicId: topic, kind: "dars", no: 1, segs: [{ t: "game", role: "oyin", words: words.slice(0, 6), game, count: 6 }, { t: "end" }] as Run["segs"], at: 0, queue: [t, ...navbat.filter((x) => x !== t)], owed: phase === "help" ? [{ id: id(t), left: 3, miss: 1 }] : [], phase, help: phase === "help" ? [id(t)] : [], played: [game], right: 1, total: 2, coins: 0, wrongRow: 0, beads: ["first", "fixed"] };
            await seed(page, { grade: 3 });
            await qoy(page, lang.code, topic, run);
            for (const [width, height] of OLCHAM) {
              await page.setViewportSize({ width, height });
              await page.goto(`/til/${lang.code}/${topic}/2`);
              await page.locator("main").waitFor();
              await page.waitForTimeout(700);
              await page.screenshot({ path: `shots/oyin-${lang.code}-${game}-${topic}-${t.kind}${t.show ?? ""}-${holat}-${width}.png` });
              expect.soft(await overflow(page), `${t.kind} ${holat} ${width}`).toEqual({ scroll: 0, out: [] });
              // Sahna ichida pastda qolib ketgan javob yo‘q
              const yashirin = await page.evaluate(() => [...document.querySelectorAll(".oyin-sahna")].map((e) => e.scrollHeight - e.clientHeight).find((x) => x > 1) ?? 0);
              expect.soft(yashirin, `${t.kind} ${holat} ${width}×${height}: sahnaga sig‘madi`).toBe(0);
              // Kichik ekranda ham javob va tugma bir ko‘rinishda bo‘ladi (krossvord, hikoya va eslatma sahifasi bundan mustasno)
              const ortiq = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
              const eslatma = holat === "xato" && ["juft", "ilon", "poyezd"].includes(game);
              if (!eslatma && !["krossvord", "hikoya"].includes(game)) expect.soft(ortiq, `${t.kind} ${holat} ${width}×${height}: pastga chiqdi`).toBeLessThanOrEqual(0);
            }
          }
        expect(errors).toEqual([]);
      });
  }
