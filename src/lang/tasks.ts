/** Topshiriq yasash: qaysi o‘yin, qaysi variantlar, qancha qiyin. */
import { pick, shuffle } from "@/lib/rng";
import { normalize, stripStress } from "@/lib/text";
import type { Rng } from "@/lib/types";
import { clash, sentence, topicWords, type Entry, type Lang } from "./pack";
import { exampleSession, oneItem, ORDER, sentenceProblem } from "./rules";
import type { Game, Kind, LangProgress, LangTopic, Task } from "./types";

/** O‘yin so‘zni qaysi pog‘onaga ko‘taradi */
export const STEP_OF: Record<Kind, number> = {
  oqi: 1, soz: 1, juft: 1, "juft-uz": 1,
  eshit: 2, "harf-bosh": 2,
  ilon: 3, "ilon-eshit": 3, yoz: 3,
  gap: 4, "bosh-joy": 4, qoida: 4, josus: 4,
};
const GAME_STEPS: Record<Game, number[]> = { balon: [2, 1], juft: [1], ilon: [3], poyezd: [4], josus: [4] };

export function gamesFor(topic: LangTopic, lang: Lang, lp: LangProgress): Game[] {
  if (topic.kind === "starter" && lang.code === "ru") return ["balon", "juft", "ilon"];
  if (topic.kind === "letters") return readableSigns(lang, lp).length >= 3 ? ["balon", "juft", "ilon", "josus"] : ["balon", "juft", "ilon"];
  return ["balon", "juft", "ilon", "poyezd"];
}

const missing = (lp: LangProgress, id: string, game: Game) => GAME_STEPS[game].filter((s) => !lp.words[id]?.s[s]).length;

/** Bolaga hozir eng foydali o‘yinlar, oxirgi o‘ynalgani chiqarib tashlanadi. */
export function rankGames(games: Game[], words: string[], lp: LangProgress, avoid: (Game | null)[], rng: Rng): Game[] {
  return games
    .filter((g) => !avoid.includes(g))
    .map((g) => ({ g, score: words.reduce((n, id) => n + missing(lp, id, g), 0) / Math.max(1, words.length) + rng() * 0.6 }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.g);
}

/** Chalg‘ituvchi variantlar: ko‘rilgan so‘zlar afzal, ma’nosi bir xillari hech qachon. */
function rivals(lang: Lang, target: Entry, count: number, lp: LangProgress, rng: Rng, ok: (e: Entry) => boolean = () => true): string[] {
  const topic = lang.topic(target.topicId)!;
  const own = new Set(topicWords(topic, lang));
  const all = shuffle(rng, [...lang.words.values()].filter((e) => e.letter === target.letter && ok(e)));
  const rank = (e: Entry) => (lp.words[e.id] ? 0 : 1) + (own.has(e.id) ? 0 : 0.5) + (e.pos === target.pos ? 0 : 0.25);
  const chosen: Entry[] = [];
  for (const e of all.sort((a, b) => rank(a) - rank(b))) {
    if (chosen.length >= count) break;
    if (!clash(e, target, lang.code) && !chosen.some((c) => clash(c, e, lang.code))) chosen.push(e);
  }
  return chosen.map((e) => e.id);
}

const optionCount = (diff: number, help: number) => (help >= 2 ? 1 : help === 1 ? 2 : [2, 2, 3, 4][diff]);

export function balloonTask(lang: Lang, id: string, kind: Kind, lp: LangProgress, rng: Rng, help = 0): Task {
  const w = lang.word(id);
  const show = w.pic && !w.letter ? "pic" : "uz";
  const n = optionCount(lp.diff, help);
  const ok = (e: Entry) => show !== "pic" || !!e.pic;
  return { game: "balon", kind, words: [id], show, help, options: shuffle(rng, [id, ...rivals(lang, w, n, lp, rng, ok)]) };
}

export function matchTask(lang: Lang, ids: string[], kind: Kind, lp: LangProgress, rng: Rng, help = 0): Task {
  // Bir taxtada ma’nosi bir xil ikki so‘z bo‘lmasin
  const set: Entry[] = [];
  for (const id of ids) {
    const e = lang.word(id);
    if (!set.some((x) => clash(x, e, lang.code)) && set.every((x) => x.letter === e.letter)) set.push(e);
  }
  const size = help > 0 ? 2 : lp.diff >= 2 ? 4 : 3;
  const base = set.slice(0, size);
  if (base.length < size) {
    for (const id of rivals(lang, base[0], 12, lp, rng)) {
      const e = lang.word(id);
      if (base.length < size && !base.some((x) => clash(x, e, lang.code))) base.push(e);
    }
  }
  const show = kind === "juft" && base.every((e) => e.pic && !e.letter) ? "pic" : "uz";
  const words = base.map((e) => e.id);
  return { game: "juft", kind, words, show, help, options: shuffle(rng, words) };
}

/** Yig‘iladigan yozuv: harf uchun o‘qish so‘zi, so‘z uchun o‘zi. */
export const spelling = (w: Entry) => stripStress(w.letter ? w.read!.w : w.w);
export const lettersOf = (text: string) => [...text].filter((c) => /[\p{L}'’-]/u.test(c));

export function snakeTask(lang: Lang, id: string, kind: Kind, lp: LangProgress, rng: Rng, help = 0): Task {
  const letters = lettersOf(spelling(lang.word(id)));
  if (kind === "yoz") return { game: "ilon", kind, words: [id], help };
  const pool = lang.info.keyboard.filter((k) => !letters.some((l) => l.toLowerCase() === k));
  const extra = help > 0 ? 0 : lp.diff;
  const decoys = shuffle(rng, pool).slice(0, extra);
  let mixed = shuffle(rng, [...letters, ...decoys]);
  if (mixed.join("") === letters.join("")) mixed = mixed.reverse();
  return { game: "ilon", kind, words: [id], letters: mixed, help };
}

export function trainTask(lang: Lang, id: string, kind: Kind, lp: LangProgress, rng: Rng, help = 0): Task {
  const w = lang.word(id);
  if (kind === "bosh-joy") {
    return { game: "poyezd", kind, words: [id], show: "uz", help, options: shuffle(rng, [id, ...rivals(lang, w, optionCount(lp.diff, help), lp, rng)]) };
  }
  const own = new Set(sentence(w.ex).tokens.map((t) => normalize(t, lang.code)));
  const extra =
    lp.diff >= 2
      ? shuffle(rng, [...lang.words.values()])
          .filter((e) => !e.letter && !e.w.includes(" ") && !own.has(normalize(e.w, lang.code)) && !clash(e, w, lang.code))
          .slice(0, lp.diff - 1)
          .map((e) => stripStress(e.w))
      : [];
  return { game: "poyezd", kind: "gap", words: [id], help, session: exampleSession(lang, w, rng, extra) };
}

/** Qoida mashqi: xato qilingani va kuni kelgani birinchi, keyin kam ko‘rilgani. */
export function ruleTask(lang: Lang, lp: LangProgress, today: number, rng: Rng, avoid: string[] = []): Task | null {
  const known = lang.rules.filter((r) => lp.rules[r.id]?.seen && r.id !== ORDER && !avoid.includes(r.id));
  if (!known.length) return null;
  const due = known.filter((r) => lp.rules[r.id].miss > 0 && lp.rules[r.id].due <= today);
  const rule = pick(rng, due.length ? due : known);
  const item = pick(rng, rule.items);
  return { game: "poyezd", kind: "qoida", words: [], help: 0, session: oneItem(sentenceProblem(lang, `${rule.id}|${item.t}`, rule, item, rng)) };
}

/** Bola biladigan harflardangina tuzilgan ko‘cha yozuvlari */
export function readableSigns(lang: Lang, lp: LangProgress) {
  return (lang.info.signs ?? []).filter((x) => [...x.s.toLowerCase()].every((c) => c === " " || !!lp.words[`harf:${c}`]));
}

function spyTask(lang: Lang, id: string, lp: LangProgress, rng: Rng, help: number, used: string[]): Task {
  const signs = readableSigns(lang, lp);
  const letter = id.startsWith("harf:") ? id.slice(5) : "";
  const word = lang.word(id);
  const fits = signs.filter((s) => (letter ? s.s.toLowerCase().includes(letter) : normalize(s.s, lang.code) === normalize(word.w, lang.code)));
  const fresh = (list: typeof signs) => list.filter((s) => !used.includes(s.s));
  const from = [fresh(fits), fits, fresh(signs), signs].find((l) => l.length)!;
  const sign = pick(rng, from);
  const other = shuffle(rng, signs).filter((s) => s.read !== sign.read).slice(0, help ? 0 : 1).map((s) => s.read);
  const options = shuffle(rng, [...new Set([sign.read, sign.fake, ...other])]);
  return { game: "josus", kind: "josus", words: [id], sign, options, help };
}

/** Ruscha tanish so‘zlar harflardan oldin o‘tiladi: bola hali o‘qiy olmaydi */
export const listenOnly = (lang: Lang, w: Entry) => lang.code === "ru" && lang.topic(w.topicId)?.kind === "starter";

/** Shu o‘yin uchun shu so‘zga mos bitta topshiriq */
export function makeTask(lang: Lang, game: Game, id: string, lp: LangProgress, rng: Rng, slot = 0, help = 0, used: string[] = []): Task {
  const w = lang.word(id);
  const st = lp.words[id]?.s ?? [];
  switch (game) {
    case "balon": {
      if (w.letter) return balloonTask(lang, id, !st[1] ? "oqi" : !st[2] ? "harf-bosh" : pick(rng, ["oqi", "soz", "harf-bosh"] as const), lp, rng, help);
      if (listenOnly(lang, w)) return balloonTask(lang, id, "eshit", lp, rng, help);
      return balloonTask(lang, id, !st[2] || slot % 3 === 0 ? "eshit" : slot % 3 === 1 ? "oqi" : "soz", lp, rng, help);
    }
    case "juft":
      return matchTask(lang, [id], slot % 2 ? "juft-uz" : "juft", lp, rng, help);
    case "ilon":
      if (help === 0 && lp.diff >= 3 && !w.letter && !listenOnly(lang, w)) return snakeTask(lang, id, "yoz", lp, rng);
      return snakeTask(lang, id, slot % 3 === 2 && !w.letter && !listenOnly(lang, w) ? "ilon-eshit" : "ilon", lp, rng, help);
    case "poyezd":
      return trainTask(lang, id, help > 0 || slot % 2 ? "bosh-joy" : "gap", lp, rng, help);
    case "josus":
      return spyTask(lang, id, lp, rng, help, used);
  }
}

export function gameQueue(lang: Lang, game: Game, words: string[], count: number, lp: LangProgress, today: number, rng: Rng, exact = false): Task[] {
  const step = GAME_STEPS[game][0];
  const order = shuffle(rng, words).sort((a, b) => Number(!!lp.words[a]?.s[step]) - Number(!!lp.words[b]?.s[step]));
  if (game === "juft") {
    const size = lp.diff >= 2 ? 4 : 3;
    const boards: Task[] = [];
    if (exact) return Array.from({ length: count }, (_, i) => matchTask(lang, shuffle(rng, order), i % 2 ? "juft-uz" : "juft", lp, rng));
    for (let i = 0; i < order.length && boards.length < Math.max(1, Math.ceil(count / 3)); i += size)
      boards.push(matchTask(lang, order.slice(i, i + size), boards.length % 2 ? "juft-uz" : "juft", lp, rng));
    return boards;
  }
  const out: Task[] = [];
  const offset = Math.floor(rng() * 3);
  for (let i = 0; i < count; i++)
    out.push(makeTask(lang, game, order[i % order.length], lp, rng, game === "poyezd" ? i : i + offset, 0, out.flatMap((t) => (t.sign ? [t.sign.s] : []))));
  if (game === "poyezd") {
    for (const at of [1, 3]) {
      const t = at < out.length ? ruleTask(lang, lp, today, rng, out.flatMap((x) => (x.kind === "qoida" ? [x.session!.items[0].problem.shape] : []))) : null;
      if (t) out[at] = t;
    }
  }
  return out;
}

/** Shu so‘zni necha xil mashqda berish mumkin (tayyorlik testi uchun) */
export function kindsFor(w: Entry): Kind[] {
  return w.letter ? ["oqi", "soz", "harf-bosh", "juft-uz", "ilon", "josus"] : ["eshit", "oqi", "soz", "juft", "juft-uz", "ilon", "ilon-eshit", "yoz", "gap", "bosh-joy"];
}
