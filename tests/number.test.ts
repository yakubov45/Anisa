import { expect, test } from "vitest";
import { check, parse, reduce, sameText } from "@/lib/number";

test("vergul va nuqta bir xil", () => {
  expect(check("0,5", "0.5").ok).toBe(true);
  expect(check("0.5", "0,5").ok).toBe(true);
  expect(check("0,50", "0,5").ok).toBe(true);
  expect(check("0,5", "1/2").ok).toBe(true);
});
test("2/4 to‘g‘ri, 1/2 gacha qisqartirish ko‘rsatiladi", () => {
  expect(check("2/4", "1/2")).toEqual({ ok: true, reduceTo: "1/2" });
  expect(check("1/2", "1/2")).toEqual({ ok: true });
  expect(check("4/2", "2")).toEqual({ ok: true, reduceTo: "2" });
  expect(check("2/5", "5/6").ok).toBe(false);
});
test("manfiy va aralash sonlar", () => {
  expect(sameText("−3", "-3")).toBe(true);
  expect(sameText("1 1/2", "3/2")).toBe(true);
  expect(sameText("-1 1/2", "-3/2")).toBe(true);
  expect(reduce({ n: 4, d: -6 })).toEqual({ n: -2, d: 3 });
});
test("tushunarsiz yozuv xato chiqarmaydi", () => {
  for (const s of ["", "-", ",", "1/", "1/0", "1,2,3", "abc"]) {
    expect(parse(s)).toBeNull();
    expect(check(s, "5").ok).toBe(false);
  }
});
