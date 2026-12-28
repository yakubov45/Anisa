/** Har mavzu bajarishi shart bo‘lgan shartlar. mavzu-1 … mavzu-6 testlari mavzularni bo‘lib olib, parallel yuradi. */
import { describe, expect, test } from "vitest";
import { diagnose, judge, levelProblems, LEVELS, misolId, twinOf } from "@/engine/problems";
import { sameText } from "@/lib/number";
import { seeded } from "@/lib/rng";
import type { Problem, Topic } from "@/lib/types";
import { qadamTogri, tekshir } from "./hisob";

/** Bir o‘yindagi hamma misol: 10 daraja, har birida 10 ta */
export function hundred(topic: Topic, seed: number): Problem[] {
  const rng = seeded(seed);
  const seen = new Set<string>();
  const out: Problem[] = [];
  for (let level = 1; level <= LEVELS; level++) {
    const ps = levelProblems(topic, level, seen, rng);
    ps.forEach((p) => seen.add(p.key));
    out.push(...ps);
  }
  return out;
}

const sentences = (text: string) => text.split(/(?<=[.!?])\s+/).filter(Boolean);
const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\d+−=]/u.test(w)).length;
/** Matndagi sonlar: 3/4, 0,5, −3 va 25% bitta son. Ayirish belgisining ikki yonida doim bo‘shliq bor */
const sonlar = (text: string): string[] => [...(text.replace(/%/g, "").match(/−?(?:\d+\/\d+|\d+,\d+|\d+)/g) ?? [])].sort();
/** Bola o‘qiydigan hamma matn */
const matnlar = (topic: Topic, ps: Problem[]) => {
  const out = new Set<string>([topic.maslahat ?? "", ...topic.lesson.flatMap((s) => [s.title ?? "", s.text, s.label ?? "", s.ask?.hint ?? ""])]);
  for (const p of ps) {
    for (const x of [p.prompt, p.action ?? "", ...p.steps.flatMap((s) => [s.ask, s.hint])]) out.add(x);
    for (const m of p.mistakes) for (const x of [m.title, m.why, m.redo.ask, m.redo.hint]) out.add(x);
  }
  out.delete("");
  return [...out];
};

export const mavzuSharti = (topics: Topic[]) =>
  describe.each(topics)("$title", (topic) => {
    test.each([1, 2, 3, 4, 5])("100 ta misol: takror yo‘q, javoblar to‘g‘ri (urug‘ %i)", (seed) => {
      const all = hundred(topic, seed);
      expect(all).toHaveLength(100);
      expect(new Set(all.map((p) => p.key)).size).toBe(100);
      for (const p of all) {
        expect(tekshir(p), p.key).toBe("");
        expect(judge(p, p.answer).ok, p.key).toBe(true);
        expect(p.steps.length, p.key).toBeGreaterThanOrEqual(2);
        expect(p.steps.at(-1)!.answer, p.key).toBe(p.answer);
        for (const s of [...p.steps, ...p.mistakes.map((m) => m.redo)]) {
          expect(qadamTogri(s), `${p.key}: ${s.ask} ${s.expr?.join(" ")} ${s.answer}`).toBe(true);
          expect(judge(s, s.answer).ok, `${p.key}: ${s.ask}`).toBe(true);
        }
        // Matndagi sonlar tenglamadagi sonlar bilan bir xil. Formuladagi 2 va 4 (perimetr) matnda aytilmaydi
        if (p.form.startsWith("masala") && p.equation.length > 1) {
          const qolgan = sonlar(p.equation.join(" ; "));
          for (const n of sonlar(p.prompt)) {
            const i = qolgan.indexOf(n);
            expect(i, `${p.key}: ${n} tenglamada yo‘q: ${p.prompt}`).toBeGreaterThanOrEqual(0);
            qolgan.splice(i, 1);
          }
          expect(qolgan.filter((n) => topic.id !== "area" || !/^[24]$/.test(n)), `${p.key}: ${p.prompt}`).toEqual([]);
        }
      }
    });

    test("qayta mashq uchun 100 tadan ko‘p misol bor", () => {
      const rng = seeded(9);
      const keys = new Set<string>();
      for (let i = 0; i < 6000; i++) keys.add(topic.generate(1 + (i % LEVELS), i, rng).key);
      expect(keys.size).toBeGreaterThan(300);
      const seen = new Set<string>();
      for (let level = 1; level <= LEVELS; level++) {
        // Bir darajani 3 marta qayta o‘ynaganda ham takror chiqmaydi
        for (let round = 0; round < 3; round++) {
          for (const p of levelProblems(topic, level, seen, rng)) {
            if (level <= 3) expect(seen.has(p.key), `${level}/${round} ${p.key}`).toBe(false);
            seen.add(p.key);
          }
        }
      }
    });

    test("variantlarda bitta to‘g‘ri javob, takror variant yo‘q", () => {
      for (const p of hundred(topic, 6).filter((x) => x.choices)) {
        expect(new Set(p.choices).size).toBe(p.choices!.length);
        expect(p.choices!.length).toBeGreaterThanOrEqual(3);
        expect(p.choices!.filter((c) => sameText(c, p.answer))).toHaveLength(1);
      }
    });

    test("darajada savol turlari aralash", () => {
      const forms = new Set(hundred(topic, 7).map((p) => p.form));
      expect(forms.size).toBeGreaterThanOrEqual(6);
    });

    test("har tipik xato aynan o‘z tushuntirishini beradi; kamida 4 tur", () => {
      const types = new Set<string>();
      const rng = seeded(3);
      for (let i = 0; i < 4000; i++) {
        const p = topic.generate(1 + (i % LEVELS), i, rng);
        expect(p.mistakes.length, p.key).toBeGreaterThan(0);
        for (const m of p.mistakes) {
          types.add(m.type);
          expect(judge(p, m.answer).ok, p.key).toBe(false);
          expect(diagnose(p, m.answer), `${p.key} ${m.type}`).toBe(m);
        }
      }
      expect(types.size).toBeGreaterThanOrEqual(4);
      expect([...types].sort()).toEqual(Object.keys(topic.mistakeNames).sort());
    });

    test("egizak: boshqa son, bir xil tuzilish, shu xato bo‘lishi mumkin", () => {
      const rng = seeded(4);
      for (let i = 0; i < 300; i++) {
        const p = topic.generate(1 + (i % LEVELS), i, rng);
        for (const m of p.mistakes) {
          const t = twinOf(topic, p, m.type, [], rng);
          expect(misolId(t)).not.toBe(misolId(p));
          expect(t.shape).toBe(p.shape);
          expect(t.mistakes.some((x) => x.type === m.type), `${p.key} -> ${t.key} ${m.type}`).toBe(true);
        }
      }
    });

    test("mini-dars 3–8 ekran, birga yechamiz 3 ta", () => {
      expect(topic.lesson.length).toBeGreaterThanOrEqual(3);
      expect(topic.lesson.length).toBeLessThanOrEqual(8);
      expect(topic.guided).toHaveLength(3);
    });

    test("gaplar qisqa: 1–2-sinfda 10, kattalarda 14 so‘zdan oshmaydi", () => {
      const long = matnlar(topic, hundred(topic, 8)).flatMap(sentences).filter((s) => words(s) > (topic.grade > 2 ? 14 : 10));
      expect(long).toEqual([]);
    });

    test("matn toza: imlo belgilari, minus va tinish belgilari joyida", () => {
      const rng = seeded(12);
      const ps = Array.from({ length: 1500 }, (_, i) => topic.generate(1 + (i % LEVELS), i, rng));
      const yomon = matnlar(topic, [...ps, ...topic.guided]).map((s) => s.replace(/ = \?$/, "")).filter(
        (s) => /undefined|NaN|Infinity|\[object|□/.test(s) || /['`´"*]/.test(s) || /  /.test(s) || /-\d/.test(s) || /\d \/ \d/.test(s) || /[^\p{L}\d]{2}[.?!]$/u.test(s.replace(/[)»%°]/g, "")) || / [.,?!]/.test(s),
      );
      expect(yomon.slice(0, 10)).toEqual([]);
    });
  });
