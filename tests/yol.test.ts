import { expect, test } from "vitest";
import { newProfile, type Profile } from "@/engine/profile";
import { sinfOroli, tilOroli } from "@/lib/orollar";
import { grades, topicById } from "@/lib/topics";
import { hozirgiMavzu, hozirgiSinf, yol, yulduzSoni } from "@/lib/yol";
import { langs } from "@/lang";
import { rasmlar } from "@/rasmlar.generated";

const bola = (grade: number, passed: number, dars = true, guided = 3): Profile => ({
  ...newProfile("p", "Laylo", "🦊", grade),
  topics: {
    add10: {
      lessonDone: dars,
      guided,
      levels: Object.fromEntries(Array.from({ length: passed }, (_, i) => [i + 1, { stars: 3, passed: true }])),
      sessions: {},
      seen: [],
    },
  },
});
const add10 = topicById("add10")!;

test("yo‘lda har doim bitta navbatdagi qadam bor", () => {
  expect(yol(newProfile("p", "a", "🦊", 1), add10).hozir?.key).toBe("dars");
  expect(yol(bola(1, 0, true, 1), add10).hozir?.key).toBe("birga");
  expect(yol(bola(1, 0), add10).hozir?.key).toBe("1");
  expect(yol(bola(1, 3), add10)).toMatchObject({ otilgan: 3, hozir: { key: "4", href: "/mavzu/add10/daraja/4" } });
  expect(yol(bola(1, 10), add10)).toMatchObject({ otilgan: 10, hozir: undefined });
});

test("2 ta yulduzga yetmagan daraja navbatda qoladi, keyingisi yopiq", () => {
  const p = bola(1, 3);
  p.topics.add10.levels[4] = { stars: 1, passed: false };
  const y = yol(p, add10);
  expect(y.hozir?.key).toBe("4");
  expect(y.darajalar[4].ochiq).toBe(false);
  expect(yulduzSoni(p)).toBe(10);
});

test("darsi yo‘q sinfdagi bolaga eng yaqin sinf ochiladi", () => {
  for (let g = 1; g <= 9; g++) {
    const s = hozirgiSinf(newProfile("p", "a", "🦊", g));
    expect(grades).toContain(s);
    if (grades.includes(g as never)) expect(s).toBe(g);
    expect(hozirgiMavzu(newProfile("p", "a", "🦊", g), s).grade).toBe(s);
  }
  // Hamma daraja o‘tilgan bo‘lsa ham orol bo‘sh qolmaydi
  expect(hozirgiMavzu(bola(1, 10), 1).id).toBe("add10");
});

test("har fan va har sinfning oroli va tayyor rasmi bor", () => {
  for (const g of grades) expect(sinfOroli[g], `${g}-sinf`).toBeDefined();
  for (const l of langs) expect(tilOroli[l.code], l.code).toBeDefined();
  for (const o of [...Object.values(sinfOroli), ...Object.values(tilOroli)]) expect(rasmlar).toContain(o.rasm);
});
