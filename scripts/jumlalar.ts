/** `npm run audio`: ovoz yoziladigan hamma jumlalarni audio/jumlalar.csv ga yig‘adi. */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { LEVELS, PER_LEVEL } from "@/engine/problems";
import { langs } from "@/lang";
import { ruleTopic } from "@/lang/rules";
import { audioClips } from "@/lib/audio.generated";
import { GAP } from "@/lib/gaplar";
import { seeded } from "@/lib/rng";
import { clipsOf } from "@/lib/speech";
import { topics } from "@/lib/topics";
import type { Problem, Topic } from "@/lib/types";

/** Komponentlardagi <Says text=...> matnlari. O‘zgaruvchi o‘rniga 1 qo‘yiladi: son alohida fayl */
function uiTexts(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((f) => {
    if (f.isDirectory()) return uiTexts(`${dir}/${f.name}`);
    const says = [...readFileSync(`${dir}/${f.name}`, "utf8").matchAll(/<Says\s+text=([\s\S]*?)(?:\s+(?:mood|small)=|\s*\/>)/g)];
    return says.flatMap(([, x]) => [...x.matchAll(/"([^"]+)"|`([^`]+)`/g)].map((m) => (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, "1")));
  });
}

test("jumlalar ro‘yxati", () => {
  const clips = new Map<string, { text: string; place: string }>();
  // Bir xil jumla minglab marta uchraydi: bir marta ko‘rish yetadi
  const korildi = new Set<string>();
  const add = (text: string, place: string) => {
    if (korildi.has(text)) return;
    korildi.add(text);
    for (const c of clipsOf(text)) {
      const old = clips.get(c.id);
      if (old) expect(old.text, `bir xil nom: ${c.id}`).toBe(c.text);
      else clips.set(c.id, { text: c.text, place });
    }
  };
  const problem = (p: Problem, place: string) => {
    add(p.prompt, place);
    if (p.action) add(p.action, place);
    for (const s of p.steps) for (const t of [s.ask, s.hint]) add(t, place);
    for (const m of p.mistakes) for (const t of [m.title, m.why, m.redo.ask, m.redo.hint]) add(t, place);
  };
  const lesson = (t: Topic) => t.lesson.forEach((s) => add(s.title ? `${s.title}. ${s.text}` : s.text, `${t.title}: dars`));

  for (const text of uiTexts("src/components").filter((t) => /\p{L}{2}/u.test(t))) add(text, "Umumiy");
  for (const g of Object.values(GAP)) add(typeof g === "string" ? g : g("1"), "Mashq");
  for (const t of topics) {
    lesson(t);
    if (t.maslahat) add(t.maslahat, t.title);
    t.guided.forEach((p) => problem(p, t.title));
    const rng = seeded(1);
    for (let round = 0; round < 12; round++) for (let l = 1; l <= LEVELS; l++) for (let i = 0; i < PER_LEVEL; i++) problem(t.generate(l, i, rng), t.title);
  }
  for (const lang of langs)
    for (const r of lang.rules) {
      lesson(ruleTopic(lang, r.id));
      for (const t of [r.title, r.why, ...r.items.flatMap((i) => [i.ask, i.why ?? ""])]) add(t, `${lang.info.name}: xatolar`);
    }

  const ready = new Set(audioClips);
  const cell = (s: string) => `"${s.replaceAll('"', '""')}"`;
  const rows = [...clips].sort((a, b) => a[1].place.localeCompare(b[1].place) || a[0].localeCompare(b[0], "uz", { numeric: true }));
  mkdirSync("audio", { recursive: true });
  writeFileSync("audio/jumlalar.csv", "\uFEFF" + [["fayl", "matn", "qayerda", "holati"], ...rows.map(([id, c]) => [`${id}.mp3`, c.text, c.place, ready.has(id) ? "bor" : "yoziladi"])].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n");
  console.log(`Jami ${clips.size} ta jumla, tayyor ${rows.filter(([id]) => ready.has(id)).length} ta. Ro‘yxat: audio/jumlalar.csv`);
}, 300_000);
