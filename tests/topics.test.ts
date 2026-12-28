import { describe, expect, test } from "vitest";
import { diagnose } from "@/engine/problems";
import { seeded } from "@/lib/rng";
import { topicById } from "@/lib/topics";
import { buildAdd } from "@/topics/add10";
import { buildSub } from "@/topics/sub100";
import { hundred } from "./topics.suite";

const sub100 = topicById("sub100")!;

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
    for (const p of hundred(sub100, 8)) for (const s of p.steps) expect(String(value(s.expr!)), `${p.key}: ${s.ask}`).toBe(s.answer);
  });
  test("darsda 41 − 3 ikki savolga bo‘lingan: avval 11 − 3, keyin 41 − 3", () => {
    const asks = sub100.lesson.flatMap((s) => (s.ask ? [s.ask] : []));
    expect(asks.map((a) => [a.expr!.join(" "), a.answer])).toEqual([["11 − 3 = □", "8"], ["41 − 3 = □", "38"]]);
    for (const a of asks) expect(String(value(a.expr!))).toBe(a.answer);
  });
  test("41 − 3 ga 8 yozilsa, birliklar to‘g‘ri topilgani aytiladi", () => {
    const m = diagnose(buildSub("blok-yoz", 41, 3, 3, rng), "8")!;
    expect(m.type).toBe("faqat-birlik");
    expect(m.why).toBe("8 — bu faqat birliklar. Yana 3 ta o‘nlik qoldi. Ularni ham yozamiz.");
  });
});
