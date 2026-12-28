import { topicById } from "@/lib/topics";
import { describe, expect, test } from "vitest";
import { diagnose, levelProblems, LEVELS, twinOf } from "@/engine/problems";
import { sameText } from "@/lib/number";
import { seeded } from "@/lib/rng";
import { topics } from "@/lib/topics";
import type { Problem, Topic } from "@/lib/types";
import { buildAdd } from "@/topics/add10";
import { buildSub } from "@/topics/sub100";

/** Generatordan mustaqil usul: "□" o‘rniga sonlarni qo‘yib, bittalab sanab tekshiradi. */
function solveByCounting(p: Problem): number[] {
  const count = (parts: string[]): number => {
    let bag: string[] = Array(Number(parts[0])).fill("x");
    for (let i = 1; i < parts.length; i += 2) {
      const n = Number(parts[i + 1]);
      if (parts[i] === "+") bag = [...bag, ...Array(n).fill("x")];
      else if (n > bag.length) return NaN;
      else bag = bag.slice(n);
    }
    return bag.length;
  };
  const found: number[] = [];
  for (let v = 0; v <= 200; v++) {
    const eq = p.equation.map((x) => (x === "□" ? String(v) : x));
    const i = eq.indexOf("=");
    if (count(eq.slice(0, i)) === count(eq.slice(i + 1))) found.push(v);
  }
  return found;
}

function hundred(topic: Topic, seed: number): Problem[] {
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

describe.each(topics)("$title", (topic) => {
  test.each([1, 2, 3, 4, 5])("100 ta misol: takror yo‘q, javoblar to‘g‘ri (urug‘ %i)", (seed) => {
    const all = hundred(topic, seed);
    expect(all).toHaveLength(100);
    expect(new Set(all.map((p) => p.key)).size).toBe(100);
    for (const p of all) {
      expect(solveByCounting(p), p.key).toEqual([Number(p.answer)]);
      expect(p.steps.at(-1)!.answer, p.key).toBe(p.answer);
      // Matndagi sonlar tenglamadagi sonlar bilan bir xil
      if (p.form.startsWith("masala")) {
        const inText = p.prompt.match(/\d+/g)!.sort();
        expect(inText).toEqual(p.equation.filter((x) => /\d/.test(x)).sort());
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
        expect(sameText(m.answer, p.answer), p.key).toBe(false);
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
        expect(t.equation).not.toEqual(p.equation);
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

  test("1–2-sinfda gap 10 so‘zdan oshmaydi", () => {
    if (topic.grade > 2) return;
    const texts = new Set<string>(topic.lesson.flatMap((s) => [s.text, s.ask?.hint ?? ""]));
    for (const p of hundred(topic, 8)) {
      texts.add(p.prompt);
      p.steps.forEach((s) => (texts.add(s.ask), texts.add(s.hint)));
      p.mistakes.forEach((m) => (texts.add(m.title), texts.add(m.why)));
    }
    const long = [...texts].flatMap(sentences).filter((s) => words(s) > 10);
    expect(long).toEqual([]);
  });
});

describe("topshiriqdagi namunalar", () => {
  const rng = seeded(1);
  test("52 − 27 = 35: katta raqamdan kichigi ayirilgan", () => {
    const m = diagnose(buildSub("son-yoz", 52, 27, 7, rng), "35")!;
    expect(m.type).toBe("kattadan-kichikni");
    expect(m.why).toBe("Birliklar uyida 2 ta olma bor. 7 ta olishga yetmaydi. O‘nliklar uyidan 1 ta o‘nlik so‘raymiz.");
  });
  test.each([
    [63, 27, "46", "qarz-unutilgan"],
    [63, 27, "90", "qoshib-yuborgan"],
    [58, 23, "55", "onlik-qolgan"],
    [58, 23, "38", "birlik-qolgan"],
    [58, 23, "25", "ortiqcha-qarz"],
    [47, 3, "17", "xona-adashgan"],
    [63, 27, "37", "bir-farq"],
    [100, 37, "137", "qoshib-yuborgan"],
  ])("%i − %i = %s: %s", (a, b, given, type) => {
    expect(diagnose(buildSub("son-yoz", a, b, 7, rng), given)?.type).toBe(type);
  });
  test.each([
    [3, 4, "6", "bir-kam"],
    [3, 4, "8", "bir-kop"],
    [3, 4, "3", "bittasini-yozgan"],
    [3, 4, "1", "ayirgan"],
    [3, 4, "34", "yonma-yon"],
  ])("%i + %i = %s: %s", (a, b, given, type) => {
    expect(diagnose(buildAdd("son-yoz", a, b, 7, rng), given)?.type).toBe(type);
  });
  test("3 + □ = 7", () => {
    const p = buildAdd("son-bosh", 3, 4, 8, rng);
    expect(diagnose(p, "7")?.type).toBe("hammasini-yozgan");
    expect(diagnose(p, "10")?.type).toBe("qoshib-yuborgan");
    expect(diagnose(p, "99")).toBeNull();
  });
});

describe("nima hisoblanishi aniq ko‘rinadi", () => {
  const rng = seeded(1);
  const value = ([a, op, b]: string[]) => (op === "+" ? Number(a) + Number(b) : Number(a) - Number(b));
  test("har qadamdagi kichik misolning javobi qadam javobi bilan bir xil", () => {
    for (const p of hundred(topicById("sub100")!, 8)) for (const s of p.steps) expect(String(value(s.expr!)), `${p.key}: ${s.ask}`).toBe(s.answer);
  });
  test("darsda 41 − 3 ikki savolga bo‘lingan: avval 11 − 3, keyin 41 − 3", () => {
    const asks = topicById("sub100")!.lesson.flatMap((s) => (s.ask ? [s.ask] : []));
    expect(asks.map((a) => [a.expr!.join(" "), a.answer])).toEqual([["11 − 3 = □", "8"], ["41 − 3 = □", "38"]]);
    for (const a of asks) expect(String(value(a.expr!))).toBe(a.answer);
  });
  test("41 − 3 ga 8 yozilsa, birliklar to‘g‘ri topilgani aytiladi", () => {
    const m = diagnose(buildSub("blok-yoz", 41, 3, 3, rng), "8")!;
    expect(m.type).toBe("faqat-birlik");
    expect(m.why).toBe("8 — bu faqat birliklar. Yana 3 ta o‘nlik qoldi. Ularni ham yozamiz.");
  });
});
