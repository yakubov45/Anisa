import type { ItemKind } from "./types";

/** Buyum -> public/rasmlar dagi fayl. Yangi buyum qo‘shilsa, rasmi ham shart (tests/rasm.test.ts tekshiradi) */
export const BUYUM_RASMI: Record<ItemKind, string> = {
  olma: "olma",
  nok: "nok",
  gilos: "gilos",
  konfet: "konfet",
  shar: "shar-anor",
};
