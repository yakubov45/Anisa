"use client";
import { useEffect } from "react";
import type { Entry } from "@/lang/pack";
import { say, useVoice } from "@/lang/voice";
import { sfx } from "@/lib/sfx";
import { SpeakerIcon } from "../icons";
import { Rasm } from "../Rasm";

export const GENDER = {
  m: { he: "он", box: "bg-ikkinchi border-lojuvard", text: "text-lojuvard-lab" },
  f: { he: "она́", box: "bg-fon-pushti border-anor", text: "text-anor-lab" },
  n: { he: "оно́", box: "bg-togri-fon border-yaproq", text: "text-yaproq-lab" },
  pl: { he: "они́", box: "bg-ogoh border-tilla-lab", text: "text-siyoh" },
} as const;

/** Ovozi yo‘q qurilmada ko‘rinmaydi */
export function Listen({ text, code, auto, big }: { text: string; code: string; auto?: boolean; big?: boolean }) {
  const voice = useVoice(code);
  useEffect(() => {
    if (auto && voice === "yes") say(text, code);
  }, [auto, voice, text, code]);
  if (voice !== "yes") return null;
  return (
    <button type="button" data-ovoz className={`tugma tugma--tilla ${big ? "!min-h-24 !min-w-24 !rounded-full [&_img]:size-14" : "!px-3"}`} aria-label="Eshitish" onClick={() => say(text, code)}>
      <SpeakerIcon />
    </button>
  );
}

/** Kirillni hali o‘qiy olmaydigan bola uchun taxminiy o‘qilishi */
const LATIN: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya" };
export const readAs = (w: string) => {
  const many = (w.match(/[аеёиоуыэюя]/gi) ?? []).length > 1;
  return [...w.toLowerCase()].map((c, i, all) => (c === "\u0301" ? "" : c === "о" && many && all[i + 1] !== "\u0301" ? "a" : (LATIN[c] ?? c))).join("");
};

export const Pic = ({ e, size = "text-8xl" }: { e: Entry; size?: string }) =>
  e.pic ? (
    <span className={`${size} leading-none`} role="img" aria-label="Rasm">
      <Rasm of={e.pic} />
    </span>
  ) : (
    <span className="block rounded-3xl border-4 border-dashed border-karta-lab bg-white p-4 text-center text-xl font-medium text-balance">{e.scene ?? `“${e.exUz}”`}</span>
  );

export function WordTag({ e, code }: { e: Entry; code: string }) {
  const g = e.g && GENDER[e.g];
  return (
    <span lang={code} className={`inline-flex flex-wrap items-baseline justify-center gap-x-3 rounded-2xl border-4 px-4 py-2 ${g ? g.box : "border-karta-lab bg-white"}`}>
      <span className="text-4xl font-extrabold break-words">{e.letter ? `${e.w} ${e.w.toLowerCase()}` : e.w}</span>
      {g && <span className={`text-xl font-bold ${g.text}`}>{g.he}</span>}
    </span>
  );
}

export function NextBar({ text, onNext, label = "Keyingi" }: { text: string; onNext: () => void; label?: string }) {
  return (
    <div role="status" className="flex flex-col gap-3 rounded-3xl bg-togri-fon p-3">
      <p className="text-center text-2xl font-extrabold text-yaproq-lab">{text}</p>
      <button type="button" data-keyingi autoFocus className="tugma tugma--yaproq" onClick={onNext}>
        {label}
      </button>
    </div>
  );
}
export const pop = () => sfx("pop");
