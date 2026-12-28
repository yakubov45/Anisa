/** Mavzu yo‘li va xaritadagi hozirgi joy. Faqat o‘qiydi: ochilish qoidasi engine/profile.ts da. */
import { LEVELS } from "@/engine/problems";
import { levelOpen, progressOf, type Profile } from "@/engine/profile";
import { grades, topics } from "./topics";
import type { Topic } from "./types";

export interface Bekat {
  key: string;
  nom: string;
  href: string;
  ochiq: boolean;
  otildi: boolean;
  /** Faqat darajada bor */
  yulduz?: number;
}

/** Mini-dars, birga yechish, keyin 10 daraja. hozir: navbatdagisi, hammasi o‘tilgan bo‘lsa yo‘q */
export function yol(p: Profile, topic: Topic) {
  const t = progressOf(p, topic.id);
  const uy = `/mavzu/${topic.id}`;
  const dars: Bekat = { key: "dars", nom: "Mini-dars", href: `${uy}/dars`, ochiq: true, otildi: t.lessonDone };
  const birga: Bekat = { key: "birga", nom: "Birga yechamiz", href: `${uy}/birga`, ochiq: t.lessonDone, otildi: t.guided >= topic.guided.length };
  const darajalar = Array.from({ length: LEVELS }, (_, i): Bekat => {
    const n = i + 1;
    return {
      key: String(n),
      nom: `${n}-daraja`,
      href: `${uy}/daraja/${n}`,
      ochiq: levelOpen(p, topic.id, n, topic.guided.length),
      otildi: !!t.levels[n]?.passed,
      yulduz: t.levels[n]?.stars ?? 0,
    };
  });
  return {
    dars,
    birga,
    darajalar,
    hozir: [dars, birga, ...darajalar].find((b) => b.ochiq && !b.otildi),
    otilgan: darajalar.filter((b) => b.otildi).length,
  };
}

/** Bolaning sinfi. Unda hali dars bo‘lmasa, darsi bor eng yaqin sinf */
export const hozirgiSinf = (p: Profile) => grades.reduce((a, b) => (Math.abs(b - p.grade) < Math.abs(a - p.grade) ? b : a));

/** Sinfdagi birinchi tugamagan mavzu, hammasi tugagan bo‘lsa oxirgisi */
export function hozirgiMavzu(p: Profile, sinf: number): Topic {
  const list = topics.filter((t) => t.grade === sinf);
  return list.find((t) => yol(p, t).hozir) ?? list.at(-1)!;
}

export const yulduzSoni = (p: Profile) =>
  Object.values(p.topics)
    .flatMap((t) => Object.values(t.levels))
    .reduce((n, l) => n + l.stars, 0);
