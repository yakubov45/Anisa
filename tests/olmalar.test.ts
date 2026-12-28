import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { VisualView } from "@/components/visuals";
import { levelProblems } from "@/engine/problems";
import { topics } from "@/lib/topics";
import type { Visual } from "@/lib/types";

type Rasm = Extract<Visual, { t: "guruh" | "toplam" | "xona" }>;
const TURLAR = ["guruh", "toplam", "xona"];
/** Misol yoki dars ichidagi hamma ko‘rgazma: savolniki ham, xato va qadamlarniki ham */
function* rasmlar(x: unknown): Generator<Rasm> {
  if (!x || typeof x !== "object") return;
  if ("t" in x && TURLAR.includes(x.t as string)) yield x as Rasm;
  for (const y of Object.values(x)) yield* rasmlar(y);
}
const seeded = (n: number) => () => ((n = (n * 16807) % 2147483647), (n - 1) / 2147483646);
const jami = (t: { n: number }[] = []) => t.reduce((a, b) => a + b.n, 0);
const kerak = (v: Rasm) => (v.t === "toplam" ? v.narsa.n : v.t === "xona" ? v.qator.flat().reduce((a, b) => a + b, 0) : v.soni * jami(v.ichida) + jami(v.yon));
/** Chizmaning eni 340 birlik, telefonda bir birlik bir pikselga yaqin */
const ENG_KICHIK = 13;

/** Olma juda ko‘p bo‘lsa ham hammasi chizilsin va ko‘zga ko‘rinsin: 88 − 9 · 7 da ular 5 px bo‘lib qolgan edi */
for (const topic of topics)
  test(`${topic.id}: sanaladigan narsalarning hammasi ko‘rinadi`, () => {
    const manba: unknown[] = [topic.lesson];
    for (let l = 1; l <= 10; l++) for (let u = 1; u <= 6; u++) manba.push(...levelProblems(topic, l, new Set(), seeded(l * 100 + u)));
    const xato = new Set<string>();
    const korilgan = new Set<string>();
    for (const v of manba.flatMap((m) => [...rasmlar(m)])) {
      const nom = JSON.stringify(v);
      if (korilgan.has(nom)) continue;
      korilgan.add(nom);
      const html = renderToStaticMarkup(createElement(VisualView, { v }));
      const boy = [...html.matchAll(/<image [^>]*height="([\d.]+)"/g)].map((m) => Number(m[1]));
      // Yozuvi bor joyda bitta quti 10 ta olma o‘rnida turadi
      const quti = html.includes("1 quti = 10") ? (html.match(/onlik-quti/g)?.length ?? 0) : 0;
      if (boy.length + 9 * quti !== kerak(v)) xato.add(`${boy.length + 9 * quti} ta chizildi, ${kerak(v)} ta kerak: ${nom}`);
      if (Math.min(99, ...boy) < ENG_KICHIK) xato.add(`${Math.min(...boy)} birlik, juda mayda: ${nom}`);
    }
    expect([...xato]).toEqual([]);
  });
