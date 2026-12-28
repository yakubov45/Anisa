import { expect, test } from "vitest";
import { clipsOf } from "@/lib/speech";

test("matn ovoz bo‘laklariga ajraladi, sonlar alohida fayl", () => {
  const ids = clipsOf("7 bilan 8 birga 15 bo‘ladi.").map((c) => c.id);
  expect(ids.map((i) => i.replace(/-[a-z0-9]{4}$/, ""))).toEqual(["son-7", "bilan", "son-8", "birga", "son-15", "boladi"]);
  expect(clipsOf("Bilan.")[0].id).toBe(ids[1]);
});
