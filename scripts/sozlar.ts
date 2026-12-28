/** `npm run sozlar`: so‘zlar to‘plamini tekshiradi, sonini chiqaradi, shubhali tarjimalarni content/review.csv ga yozadi. */
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { langs } from "@/lang";
import { counts, validate } from "@/lang/validate";

const cell = (s: string) => `"${s.replaceAll('"', '""')}"`;

test("so‘zlar hisoboti", () => {
  const rows = [["til", "mavzu", "soz", "tarjima", "savol"]];
  const bad: string[] = [];
  for (const lang of langs) {
    const c = counts(lang);
    console.log(`${lang.info.name}: ${Object.entries(c).map(([k, v]) => `${k} ${v}`).join(", ")}. Jami ${Object.values(c).reduce((a, b) => a + b, 0)} ta so‘z, ${lang.topics.length} ta mavzu.`);
    for (const w of lang.words.values()) if (w.check) rows.push([lang.code, w.topicId, w.w, w.uz, w.check]);
    bad.push(...validate(lang));
  }
  mkdirSync("content", { recursive: true });
  writeFileSync("content/review.csv", "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n");
  if (bad.length) console.log(bad.join("\n"));
  expect(bad).toEqual([]);
});
