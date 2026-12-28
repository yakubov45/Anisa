/**
 * Matnni oldindan yozilgan ovoz bo‘laklariga ajratadi.
 * Sonlar alohida fayl ("son-7"), qolgan so‘zlar o‘z bo‘lagi bo‘ladi:
 *   "7 bilan 8 birga 15 bo‘ladi." -> son-7, bilan, son-8, birga, son-15, boladi
 * Shunda minglab misol uchun ham yoziladigan fayllar soni cheklangan bo‘ladi.
 */
export interface Clip {
  id: string;
  text: string;
}

const SIGNS: [RegExp, string][] = [
  [/□|\?(?= [=+−])/g, " bo‘sh joy "],
  [/\+/g, " qo‘shuv "],
  [/−/g, " ayiruv "],
  [/=/g, " teng "],
  [/ — /g, ", "],
];

function hash(s: string): string {
  let h = 5381;
  for (const c of s) h = ((h * 33) ^ c.codePointAt(0)!) >>> 0;
  return h.toString(36).padStart(7, "0").slice(-4);
}

function clipId(text: string): string {
  const slug = text.toLowerCase().replace(/[‘’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "");
  return `${slug}-${hash(text)}`;
}

export function clipsOf(text: string): Clip[] {
  let s = text;
  for (const [re, word] of SIGNS) s = s.replace(re, word);
  const out: Clip[] = [];
  for (const sentence of s.split(/(?<=[.!?])\s+/)) {
    for (const part of sentence.split(/(\d+)/)) {
      const t = part.replace(/\s+/g, " ").replace(/^[\s.,:;!?]+|[\s,:;.!]+$/g, "").trim();
      if (!t) continue;
      if (/^\d+$/.test(t)) {
        const n = String(Number(t));
        out.push({ id: `son-${n}`, text: n });
      } else {
        const key = t.toLowerCase();
        out.push({ id: clipId(key), text: key });
      }
    }
  }
  return out;
}
