import { expect, test } from "vitest";
import { normalize, sameWords } from "@/lib/text";

test("inglizcha: harf kattaligi, tinish belgisi, qisqartma va imlo turi xato emas", () => {
  expect(sameWords("I'm a student.", "i am a student", "en")).toBe(true);
  expect(sameWords("I’m fine!", "I am fine", "en")).toBe(true);
  expect(sameWords("colour", "color", "en")).toBe(true);
  expect(sameWords("She doesn't play.", "she does not play", "en")).toBe(true);
  expect(sameWords("He is my mother.", "She is my mother.", "en")).toBe(false);
  expect(sameWords("", "", "en")).toBe(false);
});
test("ruscha: ё = е, urg‘u belgisi, lotincha o‘xshash harflar", () => {
  expect(sameWords("ёлка", "елка", "ru")).toBe(true);
  expect(sameWords("сок", "cок", "ru")).toBe(true); // birinchi harf lotincha c
  expect(sameWords("молоко́", "молоко", "ru")).toBe(true);
  expect(sameWords("МАМА", "MAMA", "ru")).toBe(true);
  expect(sameWords("хор", "xop", "ru")).toBe(true);
  expect(sameWords("мышка", "мишка", "ru")).toBe(false);
  expect(normalize("Я живу в Ташкенте.", "ru")).toBe("я живу в ташкенте");
});
