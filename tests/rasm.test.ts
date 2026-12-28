import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { belgilar, rasmUrl } from "@/components/Rasm";
import { langs } from "@/lang";
import { BUYUM_RASMI } from "@/lib/buyum";
import { shopItems } from "@/shop/items";

test("har so‘z va mavzu rasmi sayt ichida bor", () => {
  const pics = langs.flatMap((l) => [l.info.pic, ...l.topics.map((t) => t.pic), ...[...l.words.values()].flatMap((w) => [w.pic, w.read?.pic])]).filter((p): p is string => !!p);
  expect(pics.length).toBeGreaterThan(1300);
  const lost = [...new Set(pics.flatMap(belgilar))].filter((p) => !existsSync(`public${rasmUrl(p)}`));
  expect(lost).toEqual([]);
});

test("do‘konda 10 ta narsa bor, har birining rasmi bor", () => {
  expect(shopItems.map((i) => i.id)).toEqual(["doppi", "sharf", "koptok", "varrak", "kozoynak", "choynak", "gilam", "raketa", "toshbaqa", "teleskop"]);
  expect(shopItems.every((i) => i.art)).toBe(true);
});

test("misollardagi har buyumning va savatning rasmi bor: bo‘sh katak chiqmaydi", () => {
  const nomlar = [...Object.values(BUYUM_RASMI), "savat"];
  expect(nomlar.filter((n) => !existsSync(`public/rasmlar/${n}.webp`))).toEqual([]);
});
