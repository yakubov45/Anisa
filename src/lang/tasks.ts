/** Topshiriq yasash: qaysi o‘yin, qaysi variantlar, qancha qiyin. */
import { pick, shuffle } from "@/lib/rng";
import { normalize, stripStress } from "@/lib/text";
import type { Rng } from "@/lib/types";
import { clash, command, isMass, isThing, phrase, sentence, topicWords, wrongOrder, type Entry, type Lang } from "./pack";
import { exampleSession, mistakenSession, oneItem, ORDER, sentenceProblem } from "./rules";
import type { CrossWord, Game, Kind, LangProgress, LangTopic, Suspect, Tale, Task } from "./types";

/** O‘yin so‘zni qaysi pog‘onaga ko‘taradi */
export const STEP_OF: Record<Kind, number> = {
  oqi: 1, soz: 1, juft: 1, "juft-uz": 1,
  eshit: 2, "harf-bosh": 2,
  ilon: 3, "ilon-eshit": 3, yoz: 3,
  gap: 4, "bosh-joy": 4, qoida: 4, josus: 4, tuzat: 4,
  bozor: 2, buyruq: 2, detektiv: 1, krossvord: 3,
  // Hikoya va aks-sadoda to‘g‘ri yoki noto‘g‘ri javob yo‘q: pog‘ona ko‘tarilmaydi
  hikoya: 0, aks: 0,
  uylar: 4, qoshimcha: 4,
};
const GAME_STEPS: Record<Game, number[]> = {
  balon: [2, 1], juft: [1], ilon: [3], poyezd: [4], josus: [4],
  bozor: [2], buyruq: [2], detektiv: [1], krossvord: [3], adashdi: [4], hikoya: [], aks: [], uylar: [4], qoshimcha: [4],
};
/** Baholanmaydigan o‘yinlar: sinovda chiqmaydi */
export const UNGRADED: Game[] = ["hikoya", "aks"];
/** Isinishda tez o‘yinlar kerak */
export const SLOW: Game[] = ["hikoya", "aks", "krossvord"];

const LEVELS = ["A0", "A1", "A2", "B1", "B2"];
const lastOf = <T,>(list: T[]) => list[list.length - 1];
export const talesFor = (lang: Lang, topic: LangTopic): Tale[] => {
  const ok = (lang.info.tales ?? []).filter((t) => LEVELS.indexOf(t.level) <= LEVELS.indexOf(topic.level));
  // Eng yaqin darajadagisi: B1 bolasiga A1 hikoyasi zerikarli
  const top = lastOf([...new Set(ok.map((t) => LEVELS.indexOf(t.level)))].sort());
  return ok.filter((t) => LEVELS.indexOf(t.level) === top);
};
const crossable = (lang: Lang, id: string) => /^\p{L}{3,8}$/u.test(spelling(lang.word(id)));

/** Shu mavzu va shu so‘zlarga mos o‘yinlar: Bozor faqat narsa nomlari, Buyruq faqat harakatlar bilan */
export function gamesFor(topic: LangTopic, lang: Lang, lp: LangProgress, words: string[] = topicWords(topic, lang)): Game[] {
  if (topic.kind === "starter" && lang.code === "ru") return ["balon", "juft", "ilon"];
  if (topic.kind === "letters") return readableSigns(lang, lp).length >= 3 ? ["balon", "juft", "ilon", "josus"] : ["balon", "juft", "ilon"];
  const out: Game[] = ["balon", "juft", "ilon", "poyezd"];
  const many = (ok: (e: Entry) => boolean, n: number) => words.filter((id) => ok(lang.word(id))).length >= n;
  if (lang.info.market && many((e) => isThing(lang, e), 3)) out.push("bozor");
  if (many((e) => !!command(lang, e), 3)) out.push("buyruq");
  if (lang.info.detective && many((e) => isThing(lang, e, true), 2)) out.push("detektiv");
  if (many((e) => hasHouse(e), 3)) out.push("uylar");
  if (many((e) => !!casesOf(lang, e.id), 2)) out.push("qoshimcha");
  // Boshlovchi hali gap o‘qimagan: hikoya va krossvord keyinroq
  if (topic.order >= 2 && talesFor(lang, topic).length) out.push("hikoya");
  if (LEVELS.indexOf(topic.level) >= 2 && words.filter((id) => crossable(lang, id)).length >= 4) out.push("krossvord");
  if (many((e) => !!wrongOrder(lang, e), 2) || wrongRules(lang, lp).length) out.push("adashdi");
  out.push("aks");
  return out;
}

const missing = (lp: LangProgress, id: string, game: Game) => GAME_STEPS[game].filter((s) => !lp.words[id]?.s[s]).length;

/** Bolaga hozir eng foydali o‘yinlar, oxirgi o‘ynalgani chiqarib tashlanadi. */
export function rankGames(games: Game[], words: string[], lp: LangProgress, avoid: (Game | null)[], rng: Rng): Game[] {
  return games
    .filter((g) => !avoid.includes(g))
    .map((g) => ({ g, score: (GAME_STEPS[g].length ? words.reduce((n, id) => n + missing(lp, id, g), 0) / Math.max(1, words.length * GAME_STEPS[g].length) : 0.55) + rng() * 0.6 }))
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

/** To‘g‘ri javobdan tashqari nechta variant. Dizaynda ko‘pi bilan 4 ta balon */
const optionCount = (diff: number, help: number) => (help >= 2 ? 1 : help === 1 ? 2 : [2, 2, 3, 3][diff]);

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

/* ---------- Bozor, Buyruq, Detektiv, Krossvord, Qahramon adashdi ---------- */

export function marketTask(lang: Lang, id: string, lp: LangProgress, rng: Rng, help = 0): Task {
  const w = lang.word(id);
  const m = lang.info.market!;
  const count = m.many && !isMass(lang, w) ? 1 + Math.floor(rng() * (help ? 2 : 3 + lp.diff)) : 1;
  const say = [phrase(lang, count > 1 ? m.many! : m.one, w, count)];
  return { game: "bozor", kind: "bozor", words: [id], show: "pic", say, count, help, options: shuffle(rng, [id, ...rivals(lang, w, help ? 2 : 3 + Math.min(lp.diff, 2), lp, rng, (e) => isThing(lang, e))]) };
}

export function commandTask(lang: Lang, id: string, lp: LangProgress, rng: Rng, help = 0): Task {
  const w = lang.word(id);
  return { game: "buyruq", kind: "buyruq", words: [id], show: "pic", say: [command(lang, w)!], help, options: shuffle(rng, [id, ...rivals(lang, w, optionCount(Math.max(lp.diff, 1), help), lp, rng, (e) => !!command(lang, e) && (e.pos === "v") === (w.pos === "v"))]) };
}

const HE = ["👦", "👨", "👴", "🧔"];
const SHE = ["👧", "👩", "👵", "👱‍♀️"];
/** Har chalg‘ituvchi odamga bittagina ishora to‘g‘ri kelmaydi: hammasini o‘qimasdan topib bo‘lmaydi */
export function detectiveTask(lang: Lang, id: string, lp: LangProgress, rng: Rng, help = 0): Task {
  const w = lang.word(id);
  const [b, c, d] = rivals(lang, w, 3, lp, rng, (e) => isThing(lang, e, true));
  const she = rng() < 0.5;
  const [own, other] = [shuffle(rng, she ? SHE : HE), shuffle(rng, she ? HE : SHE)];
  const person = (sid: string, pic: string, s: boolean, has: string[]): Suspect => ({ id: sid, pic, she: s, has: shuffle(rng, has) });
  const all = [person(id, own[0], she, [id, b]), person("x1", own[1], she, [id, c]), person("x2", own[2], she, [d, b]), person("x3", other[0], !she, [id, b])];
  const suspects = shuffle(rng, help >= 2 ? all.slice(0, 2) : help ? all.slice(0, 3) : all);
  const say = shuffle(rng, [id, b]).map((x) => phrase(lang, lang.info.detective![she ? "she" : "he"], lang.word(x)));
  return { game: "detektiv", kind: "detektiv", words: [id], say, suspects, help, options: suspects.map((x) => x.id) };
}

const SIDE = 8;
/** So‘zlarni kesishtirib joylaydi. Kamida ikkitasi kesishmasa, null */
export function crossword(list: { id: string; text: string }[], rng: Rng, max = 4): CrossWord[] | null {
  let best: CrossWord[] = [];
  for (let round = 0; round < 24 && best.length < max; round++) {
    const placed: CrossWord[] = [];
    const cells = new Map<string, string>();
    const at = (x: number, y: number) => cells.get(`${x},${y}`);
    const put = (w: CrossWord) => {
      placed.push(w);
      [...w.text].forEach((l, i) => cells.set(w.down ? `${w.x},${w.y + i}` : `${w.x + i},${w.y}`, l));
    };
    const box = (extra: CrossWord[]) => {
      const all = [...placed, ...extra];
      const [x0, y0] = [Math.min(...all.map((w) => w.x)), Math.min(...all.map((w) => w.y))];
      return { x0, y0, w: Math.max(...all.map((w) => w.x + (w.down ? 1 : w.text.length))) - x0, h: Math.max(...all.map((w) => w.y + (w.down ? w.text.length : 1))) - y0 };
    };
    /** Kesishgan harflar soni; joy to‘g‘ri kelmasa, 0 */
    const fits = (w: CrossWord): number => {
      const [dx, dy] = w.down ? [0, 1] : [1, 0];
      if (at(w.x - dx, w.y - dy) || at(w.x + dx * w.text.length, w.y + dy * w.text.length)) return 0;
      let hits = 0;
      for (let i = 0; i < w.text.length; i++) {
        const [x, y] = [w.x + dx * i, w.y + dy * i];
        const here = at(x, y);
        if (here) {
          if (here !== w.text[i]) return 0;
          hits++;
        } else if (at(x + dy, y + dx) || at(x - dy, y - dx)) return 0;
      }
      const b = box([w]);
      return b.w <= SIDE && b.h <= SIDE ? hits : 0;
    };
    for (const { id, text } of shuffle(rng, list)) {
      if (placed.length >= max) break;
      if (!placed.length) {
        put({ id, text, x: 0, y: 0, down: rng() < 0.5 });
        continue;
      }
      const spots: CrossWord[] = [];
      for (const p of placed)
        [...p.text].forEach((l, i) =>
          [...text].forEach((k, j) => {
            if (k !== l) return;
            const w: CrossWord = p.down ? { id, text, x: p.x - j, y: p.y + i, down: false } : { id, text, x: p.x + i, y: p.y - j, down: true };
            if (fits(w)) spots.push(w);
          }),
        );
      if (spots.length) put(pick(rng, spots));
    }
    if (placed.length > best.length) {
      const { x0, y0 } = box([]);
      best = placed.map((w) => ({ ...w, x: w.x - x0, y: w.y - y0 }));
    }
  }
  return best.length >= 2 ? best.sort((a, b) => a.y - b.y || a.x - b.x) : null;
}

export function crossTask(lang: Lang, ids: string[], lp: LangProgress, rng: Rng): Task | null {
  const list: { id: string; text: string }[] = [];
  for (const id of ids) {
    const e = lang.word(id);
    if (crossable(lang, id) && !list.some((x) => clash(lang.word(x.id), e, lang.code))) list.push({ id, text: spelling(e).toLowerCase() });
  }
  const cross = crossword(list, rng, lp.diff >= 2 ? 5 : 4);
  return cross && { game: "krossvord", kind: "krossvord", words: cross.map((c) => c.id), cross, help: 0 };
}

/** Qahramon ataylab xato gapiradi. Qoida ko‘rilgan bo‘lsa, navbat bilan qoida xatosi ham chiqadi */
export function wrongTask(lang: Lang, id: string | null, lp: LangProgress, rng: Rng): Task | null {
  if (id) {
    const w = lang.word(id);
    const said = wrongOrder(lang, w);
    if (said) return { game: "adashdi", kind: "tuzat", words: [id], say: [said], help: 0, session: mistakenSession(lang, lang.rule(ORDER)!, { t: sentence(w.ex).plain, uz: w.exUz, ask: "", wrong: [said] }, said, rng) };
  }
  const rules = wrongRules(lang, lp);
  if (!rules.length) return null;
  const { r, items } = pick(rng, rules);
  const item = pick(rng, items);
  const said = pick(rng, sentenceProblem(lang, item.t, r, item, rng).mistakes).answer;
  return { game: "adashdi", kind: "tuzat", words: [], say: [said], help: 0, session: mistakenSession(lang, r, item, said, rng) };
}

export const knownRules = (lang: Lang, lp: LangProgress) => lang.rules.filter((r) => lp.rules[r.id]?.seen && r.id !== ORDER);
/** Gapi bor qoidalar: bitta so‘z tanlanadigani qahramonning xato gapiga yaramaydi */
const wrongRules = (lang: Lang, lp: LangProgress) => knownRules(lang, lp).map((r) => ({ r, items: r.items.filter((i) => !i.pick) })).filter((x) => x.items.length);

/** Qoida mashqi: xato qilingani va kuni kelgani birinchi, keyin kam ko‘rilgani. */
export function ruleTask(lang: Lang, lp: LangProgress, today: number, rng: Rng, avoid: string[] = []): Task | null {
  const known = knownRules(lang, lp).filter((r) => !avoid.includes(r.id));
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

/** Rangli uylar: он, она, оно. Ko‘plikdagi so‘zning (часы) uyi yo‘q */
export const hasHouse = (e: Entry) => e.pos === "n" && !!e.g && e.g !== "pl";
export const casesOf = (lang: Lang, id: string) => lang.info.cases?.find((c) => c.w === id);

/** So‘z shu o‘yinga tushadimi: masalan, "jump" bozorda sotilmaydi */
export function suits(lang: Lang, game: Game, id: string): boolean {
  const e = lang.word(id);
  if (game === "bozor") return isThing(lang, e);
  if (game === "buyruq") return !!command(lang, e);
  if (game === "detektiv") return isThing(lang, e, true);
  if (game === "adashdi") return !!wrongOrder(lang, e);
  if (game === "uylar") return hasHouse(e);
  if (game === "qoshimcha") return !!casesOf(lang, id);
  return true;
}

/** Shu o‘yin uchun shu so‘zga mos bitta topshiriq. Mos kelmasa (qarzdagi so‘z boshqa o‘yindan o‘tgan bo‘lsa), balon chiqadi */
export function makeTask(lang: Lang, game: Game, id: string, lp: LangProgress, rng: Rng, slot = 0, help = 0, used: string[] = []): Task {
  const w = lang.word(id);
  const st = lp.words[id]?.s ?? [];
  if (game === "krossvord") return makeTask(lang, "ilon", id, lp, rng, slot, help);
  if (game === "adashdi") return (!help && wrongTask(lang, suits(lang, game, id) ? id : null, lp, rng)) || trainTask(lang, id, "bosh-joy", lp, rng, help);
  if (game === "hikoya" || !suits(lang, game, id)) return makeTask(lang, "balon", id, lp, rng, slot, help);
  switch (game) {
    case "bozor":
      return marketTask(lang, id, lp, rng, help);
    case "buyruq":
      return commandTask(lang, id, lp, rng, help);
    case "detektiv":
      return detectiveTask(lang, id, lp, rng, help);
    case "uylar":
      return { game, kind: "uylar", words: [id], help };
    case "qoshimcha":
      return { game, kind: "qoshimcha", words: [id], hol: Math.floor(rng() * 3), help };
    case "aks":
      return help ? makeTask(lang, "balon", id, lp, rng, slot, help) : { game, kind: "aks", words: [id], help };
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
  throw new Error(`Noma’lum o‘yin: ${game}`);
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
  if (game === "hikoya") {
    const topic = lang.topic(lang.word(words[0]).topicId)!;
    const list = talesFor(lang, topic);
    return [{ game, kind: "hikoya", words: [], tale: pick(rng, list.length ? list : lang.info.tales!).id, help: 0 }];
  }
  if (game === "aks") return order.slice(0, Math.min(4, count)).map((id) => makeTask(lang, game, id, lp, rng));
  if (game === "krossvord") {
    const board = crossTask(lang, order, lp, rng);
    if (board) return [board];
    return gameQueue(lang, "ilon", words, count, lp, today, rng, exact);
  }
  if (game === "adashdi") {
    const own = order.filter((id) => suits(lang, game, id));
    const size = exact ? count : Math.min(count, 4);
    return Array.from({ length: size }, (_, i) => wrongTask(lang, i % 2 && wrongRules(lang, lp).length ? null : (own[(i >> 1) % Math.max(1, own.length)] ?? null), lp, rng)!);
  }
  if (game === "qoshimcha") {
    // Bitta so‘zning uch shakli yonma-yon turadi: farqi shunda ko‘rinadi
    const own = order.filter((id) => suits(lang, game, id));
    return Array.from({ length: exact ? count : Math.min(count, own.length * 3) }, (_, i) => ({ game, kind: "qoshimcha", words: [own[Math.floor(i / 3) % own.length]], hol: i % 3, help: 0 }));
  }
  if (game === "bozor" || game === "buyruq" || game === "detektiv" || game === "uylar") {
    // Mos so‘zlar kam bo‘lsa, bir so‘z ko‘pi bilan ikki marta so‘raladi
    const own = order.filter((id) => suits(lang, game, id));
    return Array.from({ length: exact ? count : Math.min(count, own.length * 2) }, (_, i) => makeTask(lang, game, own[i % own.length], lp, rng));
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
