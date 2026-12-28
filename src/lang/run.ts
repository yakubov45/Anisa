/** Bitta dars: isinish → yangi so‘zlar → 3 o‘yin → hikoya. Sof funksiyalar. */
import { next as nextInSession, proceed, submit, type Ctx } from "@/engine/session";
import { pick, shuffle } from "@/lib/rng";
import type { Rng } from "@/lib/types";
import { lessonWords, topicWords, type Lang } from "./pack";
import { ESKI_TARTIB } from "./eski";
import { ORDER, ruleTopic } from "./rules";
import { balloonTask, gameQueue, gamesFor, makeTask, rankGames, SLOW, STEP_OF, UNGRADED } from "./tasks";
import { DAYS, type Game, type LangProgress, type LangTopic, type Run, type Seg, type Task, type WordState } from "./types";

export interface LangCtx {
  lang: Lang;
  rng: Rng;
  today: number;
}
export interface Out {
  lp: LangProgress;
  coins: number;
  /** Ota-onalar hisobotiga: "en:he-she-it/he-she-it" */
  mistakes: string[];
  ok?: boolean;
}
const out = (lp: LangProgress, coins = 0, mistakes: string[] = [], ok?: boolean): Out => ({ lp, coins, mistakes, ok });

export const COIN = { task: 1, lesson: 10, test: 20 };
export const TEST_SIZE = 10;
export const TEST_PASS = 8;

const sessionCtx = (c: LangCtx): Ctx => ({ topic: (id) => ruleTopic(c.lang, id.split(":")[1]), rng: c.rng });

/* ---------- So‘z holati ---------- */

const fresh = (): WordState => ({ s: [true, false, false, false, false], box: -1, due: 0, miss: 0 });
export const isLearned = (w?: WordState) => !!w && w.box >= 0;

function good(w: WordState | undefined, step: number, today: number): WordState {
  const n = { ...(w ?? fresh()) };
  if (n.box >= 0) {
    // O‘rganilgan so‘z o‘z kunida esga tushdi: keyingi muddatga o‘tadi
    if (n.due <= today) {
      n.box = Math.min(n.box + 1, DAYS.length);
      n.due = n.box >= DAYS.length ? Infinity : today + DAYS[n.box];
      if (n.due === Infinity) n.due = Number.MAX_SAFE_INTEGER;
    }
    return n;
  }
  n.s = n.s.map((x, i) => x || i === step);
  if (n.s.every(Boolean)) {
    n.box = 0;
    n.due = today + DAYS[0];
  }
  return n;
}
/** Unutildi: takror boshidan boshlanadi */
const bad = (w: WordState | undefined): WordState => ({ ...fresh(), miss: (w?.miss ?? 0) + 1 });

export const dueWords = (lp: LangProgress, today: number) => Object.keys(lp.words).filter((id) => isLearned(lp.words[id]) && lp.words[id].due <= today);

/* ---------- Darsni boshlash ---------- */

/**
 * Mavzu oldingisining sinovidan keyin ochiladi. Bundan tashqari hech qachon yopilmaydi:
 *  - bola unda biror ish qilgan bo‘lsa;
 *  - saytning eski tartibida oldingi mavzudan o‘tgan bo‘lsa (orasiga keyin yangi mavzu qo‘shilgan, eski.ts);
 *  - joy topish testi uni yoki undan keyingisini ko‘rsatgan bo‘lsa.
 */
export function topicOpen(lp: LangProgress, lang: Lang, topicId: string): boolean {
  const i = lang.topics.findIndex((t) => t.id === topicId);
  if (i < 0) return false;
  // Ruschada harflar oroli va tanish so‘zlar boshidan ochiq
  if (i === 0 || lang.topics[i].kind !== "words" || lp.tests[lang.topics[i - 1].id]) return true;
  if (lp.tests[topicId] || lp.lessons[topicId] || lp.runs[topicId]) return true;
  const old = ESKI_TARTIB[lang.code] ?? [];
  const j = old.indexOf(topicId);
  if (j > 0 && lp.tests[old[j - 1]]) return true;
  return !!lp.start && i <= lang.topics.findIndex((t) => t.id === lp.start);
}

/** Bola hozir o‘qiyotgan mavzu: boshlab qo‘ygani, bo‘lmasa oxirgi o‘tganidan keyingisi. Orqada qolgan yangi mavzu uni ortga tortmaydi */
export function currentTopic(lp: LangProgress, lang: Lang): LangTopic {
  const { topics } = lang;
  const free = (t: LangTopic) => !lp.tests[t.id] && topicOpen(lp, lang, t.id);
  const begun = topics.filter((t) => free(t) && (lp.lessons[t.id] || (lp.runs[t.id] && lp.runs[t.id].kind !== "joy")));
  if (begun.length) return begun[begun.length - 1];
  const done = Math.max(-1, ...topics.map((t, i) => (lp.tests[t.id] ? i : -1)));
  const start = topics.findIndex((t) => t.id === lp.start);
  return topics.find((t, i) => i >= Math.max(done, start) && free(t)) ?? topics.find(free) ?? topics[topics.length - 1];
}
export function lessonOpen(lp: LangProgress, lang: Lang, topicId: string, no: number): boolean {
  const t = lang.topic(topicId);
  return !!t && topicOpen(lp, lang, topicId) && Number.isInteger(no) && no >= 0 && no < t.lessons.length && no <= (lp.lessons[topicId] ?? 0);
}

function oldWords(lp: LangProgress, c: LangCtx, not: string[], letters: boolean): string[] {
  const has = (id: string) => c.lang.words.has(id) && !not.includes(id) && c.lang.word(id).letter === letters;
  const due = shuffle(c.rng, dueWords(lp, c.today).filter(has));
  const weak = shuffle(c.rng, Object.keys(lp.words).filter((id) => has(id) && !isLearned(lp.words[id])));
  const rest = shuffle(c.rng, Object.keys(lp.words).filter((id) => has(id) && isLearned(lp.words[id]) && lp.words[id].due > c.today));
  return [...due, ...weak, ...rest];
}

export function startRun(lp: LangProgress, topicId: string, kind: Run["kind"], no: number, c: LangCtx): LangProgress {
  if (lp.runs[topicId]) return lp; // boshlangan dars o‘z joyidan davom etadi
  const topic = c.lang.topic(topicId);
  if (!topic || !topicOpen(lp, c.lang, topicId)) return lp;
  const letters = topic.kind === "letters";
  const segs: Seg[] = [];
  const game = (role: Extract<Seg, { t: "game" }>["role"], words: string[], count: number, choose?: boolean): Seg => ({ t: "game", role, words, game: null, count, ...(choose ? { choose: [] } : {}) });

  if (kind === "dars") {
    if (!lessonOpen(lp, c.lang, topicId, no)) return lp;
    const lesson = topic.lessons[no];
    const isNew = lessonWords(lesson, c.lang, letters);
    const words = [...isNew, ...(lesson.focus ?? [])];
    const old = oldWords(lp, c, words, letters).slice(0, 6);
    if (old.length >= 3) segs.push(game("isinish", old, 5));
    if (isNew.length) segs.push({ t: "learn", words: isNew, i: 0 });
    if (lesson.rule) segs.push({ t: "rule", rule: lesson.rule });
    segs.push(game("oyin", words, 6), game("oyin", words, 6, true), game("oyin", words, 5));
    if (lesson.story.length) segs.push({ t: "story", lines: lesson.story });
  } else if (kind === "takror") {
    const own = topicWords(topic, c.lang).filter((id) => lp.words[id]);
    if (own.length < 4) return lp;
    const weak = shuffle(c.rng, own).sort((a, b) => Number(isLearned(lp.words[a])) - Number(isLearned(lp.words[b]))).slice(0, 8);
    segs.push(game("oyin", weak, 6), game("oyin", weak, 6, true), game("oyin", weak, 6));
  } else if (kind === "hafta") {
    const words = (c.lang.info.weeks?.[no]?.words ?? []).filter((id) => c.lang.words.has(id));
    if (words.length < 4) return lp;
    const fresh = words.filter((id) => !lp.words[id]);
    if (fresh.length) segs.push({ t: "learn", words: fresh, i: 0 });
    segs.push(game("oyin", words, 6), game("oyin", words, 6, true), game("oyin", words, 6));
  } else if (kind === "poyga") {
    const own = shuffle(c.rng, topicWords(topic, c.lang).filter((id) => lp.words[id]));
    if (letters || own.length < 4) return lp;
    segs.push(game("poyga", own.slice(0, RACE.tasks), RACE.tasks));
  } else if (kind === "joy") {
    segs.push(game("joy", [], JOY_QADAM.length));
  } else {
    const all = shuffle(c.rng, topicWords(topic, c.lang));
    [3, 2, 1, 2, 2].forEach((count, i) => segs.push(game("sinov", all.slice(i * 3, i * 3 + Math.max(3, count)), count)));
  }
  segs.push({ t: "end" });
  const run: Run = { topicId, kind, no, segs, at: -1, queue: [], owed: [], phase: "ask", help: [], played: [], right: 0, total: 0, coins: 0, wrongRow: 0, beads: [] };
  if (kind === "joy") return startJoy(lp, run, c);
  if (kind === "poyga") return startRace(lp, run, c);
  return enter(put(lp, run), topicId, c);
}

/* ---------- Boshlash joyini topish: 12 ta tez savol ---------- */

/** To‘g‘ri javobda oldinga, bilmasa orqaga. Mavzular 60 ta deb olingan, kam bo‘lsa qadam ham kichrayadi */
export const JOY_QADAM = [12, 9, 7, 5, 4, 3, 3, 2, 2, 1, 1, 1];
const joyMavzulari = (lang: Lang) => lang.topics.filter((t) => t.kind === "words" && t.level !== "B2");

function joyTask(lang: Lang, at: number, asked: string[], rng: Rng): Task {
  const topic = joyMavzulari(lang)[at];
  const words = topicWords(topic, lang);
  const id = pick(rng, words.filter((w) => !asked.includes(w)));
  // O‘qilgan so‘zning ma’nosi, doim 4 variant: taxmin bilan ko‘tarilib ketmasin
  const seen = { words: Object.fromEntries(words.map((w) => [w, fresh()])), diff: 2 } as unknown as LangProgress;
  return balloonTask(lang, id, "oqi", seen, rng);
}
function startJoy(lp: LangProgress, run: Run, c: LangCtx): LangProgress {
  const joy = Math.floor(joyMavzulari(c.lang).length / 4);
  return put(lp, { ...run, at: 0, segs: run.segs.map((s) => (s.t === "game" ? { ...s, game: "balon" } : s)), joy, queue: [joyTask(c.lang, joy, [], c.rng)] });
}
function answerJoy(lp: LangProgress, run: Run, ok: boolean, c: LangCtx): LangProgress {
  const list = joyMavzulari(c.lang);
  const seg = run.segs[0] as Extract<Seg, { t: "game" }>;
  const size = Math.max(1, Math.round((JOY_QADAM[run.total] * list.length) / 60));
  const joy = Math.min(list.length - 1, Math.max(0, run.joy! + (ok ? size : -size)));
  const asked = [...seg.words, run.queue[0].words[0]];
  const next: Run = { ...run, joy, total: run.total + 1, right: run.right + (ok ? 1 : 0), beads: [...(run.beads ?? []), "first"], segs: [{ ...seg, words: asked }, ...run.segs.slice(1)] };
  if (next.total < JOY_QADAM.length) return put(lp, { ...next, queue: [joyTask(c.lang, joy, asked, c.rng)] });
  // Hech narsa bilmasa, birinchi mavzudan boshlaydi
  return { ...put(lp, { ...next, at: 1, queue: [] }), start: joy ? list[joy].id : c.lang.topics[0].id };
}

/* ---------- Poyga: ikki kishi, bitta qurilma ---------- */

/** Birinchi urinishda to‘g‘ri: 2 qadam, tuzatilgani: 1 qadam */
export const RACE = { tasks: 10, first: 2, fixed: 1, finish: 10 };

function startRace(lp: LangProgress, run: Run, c: LangCtx): LangProgress {
  const seg = run.segs[0] as Extract<Seg, { t: "game" }>;
  const queue = Array.from({ length: RACE.tasks }, (_, i) => makeTask(c.lang, i % 4 < 2 ? "balon" : "poyezd", seg.words[i % seg.words.length], lp, c.rng, i % 4 < 2 ? 1 + (i % 2) : 1));
  return put(lp, { ...run, at: 0, segs: [{ ...seg, game: "balon" }, ...run.segs.slice(1)], queue, race: [0, 0], turn: 0 });
}
/** Navbat almashadi. O‘yinchi adashgan so‘z keyingi navbatlarda aynan o‘ziga qaytadi */
function nextRace(lp: LangProgress, run: Run, c: LangCtx): LangProgress {
  const turn = (1 - run.turn!) as 0 | 1;
  const ripe = run.owed.find((o) => o.by === turn && (o.left <= 0 || !run.queue.length));
  if (ripe) return put(lp, { ...run, turn, queue: [{ ...makeTask(c.lang, "balon", ripe.id, lp, c.rng, 1, ripe.miss), extra: true }, ...run.queue] });
  if (run.queue.length) return put(lp, { ...run, turn });
  if (run.owed.length) return nextRace(lp, { ...run, turn }, c);
  return put(lp, { ...run, at: run.at + 1 });
}

const put = (lp: LangProgress, run: Run): LangProgress => ({ ...lp, runs: { ...lp.runs, [run.topicId]: run } });
const see = (lp: LangProgress, ids: string[]): LangProgress => ({
  ...lp,
  words: { ...Object.fromEntries(ids.filter((id) => !lp.words[id]).map((id) => [id, fresh()])), ...lp.words },
});

/** Keyingi bo‘lakka o‘tish */
function enter(lp: LangProgress, topicId: string, c: LangCtx): LangProgress {
  const run = lp.runs[topicId];
  const at = run.at + 1;
  const seg = run.segs[at];
  const base: Run = { ...run, at, queue: [], phase: "ask", help: [] };
  if (seg.t !== "game") return put(lp, base);
  const topic = c.lang.topic(topicId)!;
  // Sinovga darssiz kirilgan bo‘lsa ham harflar ko‘rilgan hisoblanadi
  const known = run.kind === "sinov" ? see(lp, topicWords(topic, c.lang)) : lp;
  const no: Game[] = run.kind === "sinov" ? [...UNGRADED, "krossvord"] : seg.role === "isinish" ? SLOW : [];
  const all = gamesFor(topic, c.lang, known, seg.words).filter((g) => !no.includes(g));
  // Bitta darsda o‘yinlar takrorlanmasin: o‘ynalgani faqat boshqasi qolmaganda qaytadi
  const unplayed = all.filter((g) => !run.played.includes(g) && g !== lp.lastGame);
  const ranked = rankGames(unplayed.length >= (seg.choose ? 2 : 1) ? unplayed : all, seg.words, lp, [lp.lastGame], c.rng);
  if (seg.choose && ranked.length > 1) {
    const segs = run.segs.map((s, i) => (i === at ? { ...seg, choose: ranked.slice(0, 4) } : s));
    return put(lp, { ...base, segs });
  }
  return openGame(put(lp, base), topicId, ranked[0], seg.words, c);
}

function openGame(lp: LangProgress, topicId: string, game: Game, words: string[], c: LangCtx): LangProgress {
  const run = lp.runs[topicId];
  const seg = run.segs[run.at];
  if (seg.t !== "game") return lp;
  const temp = run.kind === "sinov" ? see(lp, topicWords(c.lang.topic(topicId)!, c.lang)) : lp;
  const queue = gameQueue(c.lang, game, words, seg.count, temp, c.today, c.rng, run.kind === "sinov");
  const segs = run.segs.map((s, i) => (i === run.at ? { ...seg, game, choose: undefined } : s));
  // Sinov 5 ta o‘yindan iborat bitta qator: munchoqlar boshidan boshlanmaydi
  const beads = run.kind === "sinov" ? (run.beads ?? []) : [];
  return { ...put(lp, { ...run, segs, queue, beads, phase: "ask", help: [], played: [...run.played, game] }), lastGame: game };
}

/** Bola o‘yinni o‘zi tanladi */
export function chooseGame(lp: LangProgress, topicId: string, game: Game, c: LangCtx): LangProgress {
  const run = lp.runs[topicId];
  const seg = run?.segs[run.at];
  if (!seg || seg.t !== "game" || seg.game || !seg.choose?.includes(game)) return lp;
  return openGame(lp, topicId, game, seg.words, c);
}

/** So‘z kartasi, qoida va hikoya ekranlaridagi "Davom" */
export function forward(lp: LangProgress, topicId: string, c: LangCtx): Out {
  const run = lp.runs[topicId];
  const seg = run?.segs[run.at];
  if (!seg) return out(lp);
  if (seg.t === "learn") {
    const seen = see(lp, [seg.words[seg.i]]);
    if (seg.i + 1 < seg.words.length) {
      const segs = run.segs.map((s, i) => (i === run.at ? { ...seg, i: seg.i + 1 } : s));
      return out(put(seen, { ...run, segs }));
    }
    return out(enter(seen, topicId, c));
  }
  if (seg.t === "rule") {
    const rules = { ...lp.rules, [seg.rule]: { miss: lp.rules[seg.rule]?.miss ?? 0, due: lp.rules[seg.rule]?.due ?? 0, seen: true } };
    return out(enter({ ...lp, rules }, topicId, c));
  }
  if (seg.t === "story") return finish(enter(lp, topicId, c), topicId);
  return out(lp);
}

function finish(lp: LangProgress, topicId: string): Out {
  const run = lp.runs[topicId];
  if (run.segs[run.at].t !== "end") return out(lp);
  let coins = COIN.lesson;
  let next = lp;
  if (run.kind === "dars") next = { ...lp, lessons: { ...lp.lessons, [topicId]: Math.max(lp.lessons[topicId] ?? 0, run.no + 1) } };
  if (run.kind === "sinov") {
    const passed = run.right >= TEST_PASS;
    coins = passed && !lp.tests[topicId] ? COIN.test : 0;
    if (passed) next = { ...lp, tests: { ...lp.tests, [topicId]: Math.max(lp.tests[topicId] ?? 0, run.right) } };
  }
  return out(put(next, { ...run, coins: run.coins + coins }), coins);
}

/* ---------- Javob ---------- */

/** Qiyinlik: oxirgi 10 javobdan 8 tasi atrofida to‘g‘ri bo‘lsin */
function adapt(lp: LangProgress, ok: boolean): LangProgress {
  const recent = [...lp.recent, ok].slice(-10);
  const right = recent.filter(Boolean).length;
  if (recent.length === 10 && right === 10 && lp.diff < 3) return { ...lp, diff: lp.diff + 1, recent: [] };
  if (recent.length - right > 4 && lp.diff > 0) return { ...lp, diff: lp.diff - 1, recent: [] };
  return { ...lp, recent };
}

/** wrong: shu topshiriqda adashilgan so‘zlar (bo‘sh bo‘lsa, hammasi to‘g‘ri) */
export function answerWords(lp: LangProgress, topicId: string, wrong: string[], c: LangCtx): Out {
  const run = lp.runs[topicId];
  const task = run?.queue[0];
  if (!task || task.session || run.phase !== "ask") return out(lp);
  const missed = task.words.filter((id) => wrong.includes(id));
  if (run.kind === "joy") return out(answerJoy(lp, run, !missed.length, c), 0, [], !missed.length);
  if (run.race) return answerRace(lp, run, task, missed, c);
  const words = { ...lp.words };
  let owed = run.owed;
  for (const id of task.words) {
    if (missed.includes(id)) {
      words[id] = bad(words[id]);
      const old = owed.find((o) => o.id === id);
      owed = [...owed.filter((o) => o.id !== id), { id, left: 4, miss: (old?.miss ?? 0) + 1 }];
    } else {
      words[id] = good(words[id], STEP_OF[task.kind], c.today);
      owed = owed.filter((o) => o.id !== id);
    }
  }
  const ok = missed.length === 0;
  const counts = countsNow(run);
  const coins = ok ? COIN.task : 0;
  const next: Run = {
    ...run,
    owed,
    phase: ok ? "right" : "help",
    help: missed,
    right: run.right + (ok && counts ? 1 : 0),
    total: run.total + (counts ? 1 : 0),
    coins: run.coins + coins,
    wrongRow: ok ? 0 : run.wrongRow + 1,
  };
  return out(put(adapt({ ...lp, words }, ok), next), coins, [], ok);
}

/** Mehmon o‘yinchining javoblari profil egasining so‘zlariga va tangasiga ta’sir qilmaydi */
function answerRace(lp: LangProgress, run: Run, task: Task, missed: string[], c: LangCtx): Out {
  const [id] = task.words;
  const turn = run.turn!;
  const ok = !missed.length;
  const mine = turn === 0;
  const old = run.owed.find((o) => o.id === id && o.by === turn);
  const rest = run.owed.filter((o) => o !== old);
  const race: [number, number] = [...run.race!];
  if (ok) race[turn] = Math.min(RACE.finish, race[turn] + (task.extra ? RACE.fixed : RACE.first));
  const coins = ok && mine ? COIN.task : 0;
  const next: Run = {
    ...run,
    race,
    owed: ok ? rest : [...rest, { id, left: 4, miss: (old?.miss ?? 0) + 1, by: turn }],
    phase: ok ? "right" : "help",
    help: missed,
    right: run.right + (ok ? 1 : 0),
    total: run.total + 1,
    coins: run.coins + coins,
  };
  const words = mine ? { ...lp.words, [id]: ok ? good(lp.words[id], STEP_OF[task.kind], c.today) : bad(lp.words[id]) } : lp.words;
  return out(put({ ...lp, words }, next), coins, [], ok);
}

/** Sinovda faqat asosiy 10 ta topshiriq hisoblanadi, qayta so‘ralganlari emas */
const countsNow = (run: Run) => run.kind !== "sinov" || !run.queue[0].extra;

export function answerSentence(lp: LangProgress, topicId: string, input: string, c: LangCtx): Out {
  const run = lp.runs[topicId];
  const task = run?.queue[0];
  if (!task?.session || run.phase !== "ask") return out(lp);
  const first = task.session.phase === "ask";
  const r = submit(task.session, input, sessionCtx(c));
  const queue = [{ ...task, session: r.session }, ...run.queue.slice(1)];
  let next: LangProgress = lp;
  let coins = 0;
  const done = r.events.some((e) => e.type === "answered");
  if (done) {
    coins = COIN.task;
    const words = { ...lp.words };
    for (const id of task.words) words[id] = good(words[id], STEP_OF[task.kind], c.today);
    next = { ...next, words };
    const rule = task.session.items[0].problem.shape;
    if (first && next.rules[rule]?.miss) next = { ...next, rules: { ...next.rules, [rule]: { ...next.rules[rule], miss: next.rules[rule].miss - 1, due: c.today + 3 } } };
  }
  const mistakes = r.events.flatMap((e) => (e.type === "mistake" ? [`${e.topicId}/${e.mistake}`] : []));
  if (first && !r.ok) {
    const rule = task.session.items[0].problem.shape;
    // Shu qoida keyingi kunlarda yana 1–2 marta qaytadi
    if (rule !== ORDER) next = { ...next, rules: { ...next.rules, [rule]: { seen: true, miss: 2, due: c.today + 1 } } };
  }
  if (first) next = adapt(next, r.ok);
  const counts = first && countsNow(run);
  const newRun: Run = {
    ...run,
    queue,
    right: run.right + (counts && r.ok ? 1 : 0),
    total: run.total + (counts ? 1 : 0),
    coins: run.coins + coins,
    wrongRow: r.ok ? 0 : first ? run.wrongRow + 1 : run.wrongRow,
  };
  return out(put(next, newRun), coins, mistakes, r.ok);
}

export function proceedSentence(lp: LangProgress, topicId: string, c: LangCtx): LangProgress {
  const run = lp.runs[topicId];
  const task = run?.queue[0];
  if (!task?.session) return lp;
  return put(lp, { ...run, queue: [{ ...task, session: proceed(task.session, sessionCtx(c)) }, ...run.queue.slice(1)] });
}

/** "Keyingi": faqat topshiriq yechilgan yoki eslatma ko‘rilgan bo‘lsa ishlaydi */
export function nextTask(lp: LangProgress, topicId: string, c: LangCtx): Out {
  const run = lp.runs[topicId];
  const task = run?.queue[0];
  if (!task) return out(lp);
  if (task.session ? !nextInSession(task.session).ok : run.phase === "ask") return out(lp);
  const owed = run.owed.map((o) => ({ ...o, left: o.left - 1 }));
  const first = !task.extra && (task.session ? task.session.phase === "right" : run.phase === "right");
  const next: Run = { ...run, queue: run.queue.slice(1), owed, phase: "ask", help: [], beads: [...(run.beads ?? []), first ? "first" : "fixed"] };
  if (run.race) return out(nextRace(lp, next, c));
  return settle(put(lp, next), topicId, c);
}

/** Navbatdagi topshiriq: qarz bo‘lib qolgan so‘z 3 savoldan keyin yana so‘raladi. */
function settle(lp: LangProgress, topicId: string, c: LangCtx): Out {
  const run = lp.runs[topicId];
  const seg = run.segs[run.at];
  if (seg.t !== "game" || !seg.game) return out(lp);
  const game = seg.game;
  const ripe = run.owed.find((o) => o.left <= 0);
  if (ripe) {
    const again = { ...makeTask(c.lang, game, ripe.id, lp, c.rng, 1, ripe.miss), extra: true };
    const rest = run.kind === "sinov" ? run.queue : run.queue.filter((t) => t.session || !t.words.includes(ripe.id));
    return out(put(lp, { ...run, queue: [again, ...rest] }));
  }
  if (run.queue.length) return out(lp);
  if (run.owed.length) {
    // Qarz bor, lekin 3 ta savol hali o‘tmadi: oraga boshqa so‘z qo‘yamiz
    const others = Object.keys(lp.words).filter((id) => c.lang.words.has(id) && !run.owed.some((o) => o.id === id));
    const same = seg.words.filter((id) => others.includes(id));
    const letter = c.lang.word(run.owed[0].id).letter;
    const pool = same.length ? same : others.filter((id) => c.lang.word(id).letter === letter);
    if (pool.length) {
      const id = shuffle(c.rng, pool)[0];
      return out(put(lp, { ...run, queue: [{ ...makeTask(c.lang, game, id, lp, c.rng, Math.floor(c.rng() * 6)), extra: true }] }));
    }
    return settle(put(lp, { ...run, owed: run.owed.map((o) => ({ ...o, left: 0 })) }), topicId, c);
  }
  return finish(enter(lp, topicId, c), topicId);
}

/** Zerikish belgisi: qolgan so‘zlar boshqa turdagi o‘yinga o‘tadi. Xato qilingan so‘z qarzda qoladi. */
export function switchGame(lp: LangProgress, topicId: string, c: LangCtx): LangProgress {
  const run = lp.runs[topicId];
  const seg = run?.segs[run.at];
  if (!seg || seg.t !== "game" || !seg.game || run.kind === "sinov" || run.kind === "joy" || run.race || run.phase !== "ask") return lp;
  if (run.queue[0]?.session?.phase === "fix") return lp; // boshlangan xato avval tuzatiladi
  const left = [...new Set([...run.queue.flatMap((t) => t.words), ...run.owed.map((o) => o.id)])].filter((id) => c.lang.words.has(id));
  const words = left.length ? left : seg.words;
  const game = rankGames(gamesFor(c.lang.topic(topicId)!, c.lang, lp, words).filter((g) => !SLOW.includes(g)), words, lp, [seg.game], c.rng)[0];
  if (!game) return lp;
  const count = Math.max(2, Math.min(4, words.length));
  const segs = run.segs.map((s, i) => (i === run.at ? { ...seg, count } : s));
  return { ...openGame(put(lp, { ...run, segs, wrongRow: 0 }), topicId, game, words, c), diff: run.wrongRow >= 3 ? Math.max(0, lp.diff - 1) : lp.diff };
}

/** Natija ko‘rilgach dars yopiladi */
export function closeRun(lp: LangProgress, topicId: string): LangProgress {
  const run = lp.runs[topicId];
  if (!run || run.segs[run.at].t !== "end") return lp;
  const runs = { ...lp.runs };
  delete runs[topicId];
  return { ...lp, runs };
}
