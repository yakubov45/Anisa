import { expect, test } from "vitest";
import { clipsOf } from "@/lib/speech";

/** Fayl nomidan so‘zi: "boladi-1x2y" -> "boladi" */
const oqi = (text: string) => clipsOf(text).map((c) => (c.id.startsWith("son-") ? c.text : c.id.replace(/-[a-z0-9]{4}$/, ""))).join(" ");

test("matn ovoz bo‘laklariga ajraladi, sonlar alohida fayl", () => {
  expect(clipsOf("7 bilan 8 birga 15 bo‘ladi.").map((c) => c.id.replace(/-[a-z0-9]{4}$/, ""))).toEqual(["son-7", "bilan", "son-8", "birga", "son-15", "boladi"]);
  expect(clipsOf("Bilan.")[0].id).toBe(clipsOf("7 bilan 8")[1].id);
});

test.each([
  ["100 ta olma", "100 ta-olma"],
  ["347 + 25", "3 yuz 47 qoshuv 25"],
  ["12450", "12 ming 4 yuz 50"],
  ["100000", "100 ming"],
  ["24 · 3 = □", "24 kopaytiruv 3 teng-bosh-joy"],
  ["72 : 3 nechta?", "72 boluv 3 nechta"],
  ["3/4 pitsa", "4 dan 3 pitsa"],
  ["2 1/3 ni yoz", "2 butun 3 dan 1 ni-yoz"],
  ["0,25 va 1,5", "0 butun 100 dan 25 va 1 butun 10 dan 5"],
  ["−3 + 5", "minus 3 qoshuv 5"],
  ["4 − 9 = −5", "4 ayiruv 9 teng-minus 5"],
  ["4 − (−3)", "4 ayiruv-qavs-ichida-minus 3"],
  ["Javob −7.", "javob-minus 7"],
  ["2x + 3 = 11", "2 iks-qoshuv 3 teng 11"],
  ["80 ning 25% i", "80 ning 25 foiz-i"],
])("%s", (matn, kutilgan) => expect(oqi(matn)).toBe(kutilgan));
