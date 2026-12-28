/**
 * Matnni oldindan yozilgan ovoz bo‘laklariga ajratadi.
 * Sonlar alohida fayl ("son-7"), qolgan so‘zlar o‘z bo‘lagi bo‘ladi:
 *   "7 bilan 8 birga 15 bo‘ladi." -> son-7, bilan, son-8, birga, son-15, boladi
 * Shunda minglab misol uchun ham yoziladigan fayllar soni cheklangan bo‘ladi.
 * Katta son, kasr va o‘nli kasr ham shu bo‘laklardan yig‘iladi: 3/4 -> son-4, dan, son-3.
 */
export interface Clip {
  id: string;
  text: string;
}

const SIGNS: [RegExp, string][] = [
  [/□|\?(?= [=+−·:])/g, " bo‘sh joy "],
  // Son oldidagi minus: −3. Ikki son orasidagisi esa ayirish belgisi
  [/(^|[^\d\s)□x]|[+−·:=<>(,] )\s*−(?=\d)/g, "$1 minus "],
  [/\+/g, " qo‘shuv "],
  [/−/g, " ayiruv "],
  [/·/g, " ko‘paytiruv "],
  [/ : /g, " bo‘luv "],
  [/=/g, " teng "],
  [/</g, " kichik "],
  [/>/g, " katta "],
  [/%/g, " foiz "],
  [/°/g, " daraja "],
  [/\(/g, " qavs ichida "],
  [/\)/g, " "],
  [/(?<!\p{L})x(?!\p{L})/gu, " iks "],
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

const soz = (text: string): Clip => ({ id: clipId(text), text });

/** 100 gacha har son bitta fayl, kattasi yig‘iladi: 12 450 -> 12, ming, 4, yuz, 50 */
function sonlar(n: number): Clip[] {
  if (n <= 100) return [{ id: `son-${n}`, text: String(n) }];
  const [ming, yuz, qoldi] = [Math.floor(n / 1000), Math.floor((n % 1000) / 100), n % 100];
  return [
    ...(ming ? [...sonlar(ming), soz("ming")] : []),
    ...(yuz ? [...sonlar(yuz), soz("yuz")] : []),
    ...(qoldi ? sonlar(qoldi) : []),
  ];
}
const ulush = (surat: string, maxraj: number) => [...sonlar(maxraj), soz("dan"), ...sonlar(Number(surat))];

const SON = /((?:\d+ )?\d+\/\d+|\d+,\d+|\d+)/;

function son(t: string): Clip[] {
  const kasr = t.match(/^(?:(\d+) )?(\d+)\/(\d+)$/);
  if (kasr) return [...(kasr[1] ? [...sonlar(Number(kasr[1])), soz("butun")] : []), ...ulush(kasr[2], Number(kasr[3]))];
  const [butun, qismi] = t.split(",");
  return qismi ? [...sonlar(Number(butun)), soz("butun"), ...ulush(qismi, 10 ** qismi.length)] : sonlar(Number(butun));
}

export function clipsOf(text: string): Clip[] {
  let s = text;
  for (const [re, word] of SIGNS) s = s.replace(re, word);
  return s.split(/(?<=[.!?])\s+/).flatMap((gap) =>
    gap.split(SON).flatMap((bolak, i) => {
      if (i % 2) return son(bolak);
      const t = bolak.replace(/\s+/g, " ").replace(/^[\s.,:;!?]+|[\s,:;.!]+$/g, "").trim();
      return t ? [soz(t.toLowerCase())] : [];
    }),
  );
}
