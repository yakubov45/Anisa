import { expect, test } from "vitest";
import { qoldiqVariantlari } from "@/components/Shop";
import { daqiqa, newProfile } from "@/engine/profile";
import { langs } from "@/lang";
import { ruleTopicId } from "@/lang/rules";
import { hafta, kopXato, mavzular } from "@/lib/ota";
import { topics } from "@/lib/topics";

const bola = newProfile("a", "Laylo", "🐼", 2);

test("har mavzuning har xato turi ota-onaga tushunarli chiqadi", () => {
  for (const t of topics) {
    expect(t.uyda, t.id).toBeTruthy();
    for (const tur of Object.keys(t.mistakeNames)) {
      const x = kopXato({ ...bola, mistakes: { [`${t.id}/${tur}`]: { count: 3, day: 5 } } })!;
      expect(x.nom).toBe(t.mistakeNames[tur]);
      expect(x.soni).toBe(3);
      if (x.misol) expect(x.misol.javob).not.toBe(x.misol.togri);
    }
  }
});

test("til qoidalaridagi xato ham topiladi, noma’lum yozuv sahifani buzmaydi", () => {
  for (const l of langs)
    for (const r of l.rules) {
      const x = kopXato({ ...bola, mistakes: { "yoq/nima": { count: 9, day: 1 }, "add10/qadam:x": { count: 8, day: 1 }, [`${ruleTopicId(l.code, r.id)}/${r.id}`]: { count: 1, day: 1 } } });
      expect(x?.nom, `${l.code}:${r.id}`).toBe(r.name);
    }
  expect(kopXato(bola)).toBeUndefined();
});

test("daqiqalar shu hafta kunlariga yoziladi, eskisi o‘chadi", () => {
  // 20450-kun — 2025-yil 28-dekabr, yakshanba
  const p = [20430, 20445, 20445, 20450].reduce((q, kun) => daqiqa(q, kun), bola);
  expect(hafta(p, 20450)).toEqual({ kunlar: [0, 2, 0, 0, 0, 0, 1], jami: 3 });
  expect(p.faol?.[20430]).toBeUndefined();
});

test("hech narsa boshlamagan bolaga navbatdagi mavzu ko‘rinadi", () => {
  expect(mavzular(bola)).toEqual([{ nom: "100 ichida ayirish", qildi: 0, jami: 10 }]);
});

test("xarid variantlari: uchtasi har xil, to‘g‘risi bor, manfiy son yo‘q", () => {
  const orinlar = new Set<number>();
  for (let coins = 30; coins < 400; coins++)
    for (const narx of [30, 40, 45, 60, 70, 80, 90, 150, 250]) {
      if (coins < narx) continue;
      const v = qoldiqVariantlari(coins, narx);
      expect(new Set(v).size).toBe(3);
      expect(v).toContain(coins - narx);
      expect(Math.min(...v)).toBeGreaterThanOrEqual(0);
      orinlar.add(v.indexOf(coins - narx));
    }
  expect(orinlar.size).toBe(3);
});
