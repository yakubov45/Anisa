"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { sentence, type Entry, type Lang } from "@/lang/pack";
import { lettersOf, listenOnly, spelling } from "@/lang/tasks";
import type { Task } from "@/lang/types";
import { useVoice } from "@/lang/voice";
import { normalize, sameWords, stripStress } from "@/lib/text";
import { sfx } from "@/lib/sfx";
import { CheckIcon, EraseIcon } from "../icons";
import { Bottom, Says } from "../ui";
import { Rasm } from "../Rasm";
import { Listen, Pic, pop, readAs } from "./parts";

export interface GameProps {
  lang: Lang;
  task: Task;
  /** Javob berilgan: to‘g‘risi ko‘rsatiladi, qayta bosib bo‘lmaydi */
  locked: boolean;
  onDone: (wrong: string[]) => void;
}

/* ---------- 1. Balon ---------- */

function Balloon({ i, children, onClick, state, id, wide }: { i: number; children: React.ReactNode; onClick: () => void; state: "idle" | "pop" | "off"; id: string; wide?: boolean }) {
  return (
    <motion.button
      type="button"
      data-variant={id}
      onClick={onClick}
      disabled={state !== "idle"}
      animate={state === "pop" ? { scale: [1, 1.18, 1] } : state === "off" ? { opacity: 0.35 } : { y: [0, -7, 0] }}
      transition={state === "idle" ? { duration: 2.6 + i * 0.35, repeat: Infinity, ease: "easeInOut" } : { duration: 0.35 }}
      className={`relative flex justify-center ${wide ? "w-39" : "w-34"}`}
    >
      <img src={`/rasm/bezak/balon-${i % 5}.webp`} alt="" draggable={false} className={wide ? "w-39" : "w-34"} />
      <span className={`absolute flex items-center justify-center rounded-full bg-white/95 text-center leading-tight ${wide ? "top-9 h-20 w-36 px-2" : "top-5 size-24"}`}>{children}</span>
    </motion.button>
  );
}

const fit = (s: string) => (s.length > 12 ? "text-base" : s.length > 9 ? "text-lg" : "text-2xl");

export function BalloonGame({ lang, task, locked, onDone }: GameProps) {
  const voice = useVoice(lang.code);
  const w = lang.word(task.words[0]);
  const byEar = task.kind === "eshit" && voice === "yes";
  const words = task.kind === "soz" || task.kind === "harf-bosh";
  // Uzun so‘z yumaloq oynaga sig‘maydi: hamma balon birdek keng bo‘ladi
  const long = !w.letter && (words ? task.options!.some((id) => lang.word(id).w.length > 7) : task.show === "uz");
  const ask =
    task.kind === "harf-bosh" ? "Qaysi harf tushib qoldi?" : task.kind === "soz" ? (w.letter ? "Bu tovush qaysi harf?" : "Bu qaysi so‘z?") : byEar ? "Eshit va to‘g‘ri balonni yor!" : w.letter ? "Bu harf qanday o‘qiladi?" : "O‘qi va to‘g‘ri balonni yor!";
  return (
    <>
      <Says text={ask} mood={locked ? "happy" : "idle"} small={task.help ? "Birga eslaymiz. Variantlar kamaydi." : undefined} />
      <div className="flex min-h-28 flex-wrap items-center justify-center gap-4 py-3">
        {byEar && <Listen text={w.w} code={lang.code} auto big />}
        {task.kind === "harf-bosh" && (
          <>
            <span className="text-6xl"><Rasm of={w.read!.pic} /></span>
            <span lang={lang.code} className="text-5xl font-extrabold">
              {blank(w)}
            </span>
            <Listen text={w.read!.w} code={lang.code} auto />
          </>
        )}
        {task.kind === "soz" && (w.letter ? <span className="text-6xl font-extrabold">“{w.uz}”</span> : <Pic e={w} size="text-7xl" />)}
        {task.kind === "soz" && !w.letter && <span className="text-2xl font-bold">{w.uz}</span>}
        {!byEar && (task.kind === "oqi" || task.kind === "eshit") && (
          <span className="text-center">
            <span lang={lang.code} className={`font-extrabold break-words ${w.w.length > 10 ? "text-4xl" : "text-5xl"}`}>
              {w.letter ? `${w.w} ${w.w.toLowerCase()}` : w.w}
            </span>
            {listenOnly(lang, w) && <span className="block text-xl font-medium text-siyoh-och">o‘qilishi: {readAs(w.w)}</span>}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-wrap content-center items-center justify-center gap-x-3 gap-y-2 pb-6">
        {task.options!.map((id, i) => {
          const e = lang.word(id);
          return (
            <Balloon key={id} id={id} i={i} wide={long} state={!locked ? "idle" : id === w.id ? "pop" : "off"} onClick={() => onDone(id === w.id ? [] : [w.id])}>
              {words ? (
                <span lang={lang.code} className={`font-extrabold break-words ${w.letter ? "text-5xl" : fit(e.w)}`}>
                  {e.w}
                </span>
              ) : task.show === "pic" ? (
                <span className="text-6xl leading-none" role="img" aria-label="Rasm">
                  <Rasm of={e.pic!} />
                </span>
              ) : (
                <span className={`font-bold ${w.letter && e.uz.length < 4 ? "text-4xl" : fit(e.uz)}`}>{e.uz}</span>
              )}
            </Balloon>
          );
        })}
      </div>
    </>
  );
}
/** "ва́та" -> "_ата" */
const blank = (w: Entry) => stripStress(w.read!.w).replace(new RegExp(w.w, "i"), "_");

/* ---------- 4. Juftini top ---------- */

export function MatchGame({ lang, task, locked, onDone }: GameProps) {
  const voice = useVoice(lang.code);
  const [left, setLeft] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [shake, setShake] = useState<string | null>(null);

  const check = (l: string | null, r: string | null) => {
    if (!l || !r) return;
    setLeft(null);
    setRight(null);
    if (l === r) {
      sfx("coin");
      const all = [...done, l];
      setDone(all);
      if (all.length === task.words.length) onDone(wrong);
    } else {
      sfx("hmm");
      setShake(r);
      setTimeout(() => setShake(null), 400);
      setWrong([...new Set([...wrong, l])]);
    }
  };
  const box = (on: boolean, ok: boolean) => `tugma !min-h-20 w-full !px-2 ${ok ? "!bg-togri-fon !text-yaproq-lab !shadow-none" : on ? "tugma--tilla" : "tugma--oq"}`;
  return (
    <>
      <Says text="Juftini top!" mood={locked ? "happy" : "idle"} small="Avval chapdan, keyin o‘ngdan bittasiga teg." />
      <div className="grid flex-1 grid-cols-2 content-center gap-3 py-4" data-vidjet="juft">
        <div className="flex flex-col gap-3">
          {task.words.map((id) => {
            const e = lang.word(id);
            const ok = done.includes(id) || locked;
            return (
              <button key={id} type="button" data-chap={id} lang={lang.code} disabled={ok} aria-pressed={left === id} className={box(left === id, ok)} onClick={() => (pop(), setLeft(id), check(id, right))}>
                <span className="flex flex-col">
                  <span className={`break-words ${e.letter ? "text-4xl" : fit(e.w)}`}>{e.letter ? `${e.w} ${e.w.toLowerCase()}` : e.w}</span>
                  {listenOnly(lang, e) && <span className="text-base font-medium text-siyoh-och">{readAs(e.w)}</span>}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-3">
          {task.options!.map((id) => {
            const e = lang.word(id);
            const ok = done.includes(id) || locked;
            return (
              <motion.button key={id} type="button" data-ong={id} disabled={ok} aria-pressed={right === id} animate={shake === id ? { x: [0, -6, 6, -3, 0] } : { x: 0 }} transition={{ duration: 0.3 }} className={box(right === id, ok)} onClick={() => (pop(), setRight(id), check(left, id))}>
                {task.show === "pic" ? <span className="text-5xl"><Rasm of={e.pic!} /></span> : <span className={e.letter && e.uz.length < 4 ? "text-3xl" : "text-lg leading-tight"}>{e.uz}</span>}
              </motion.button>
            );
          })}
        </div>
      </div>
      {voice === "yes" && left && !lang.word(left).letter && <Listen key={left} text={lang.word(left).w} code={lang.code} auto />}
    </>
  );
}

/* ---------- 7. So‘z iloni ---------- */

const same = (a: string, b: string, code: string) => normalize(a, code).replace(/\s/g, "") === normalize(b, code).replace(/\s/g, "");

export function SnakeGame({ lang, task, locked, onDone }: GameProps) {
  const voice = useVoice(lang.code);
  const w = lang.word(task.words[0]);
  const target = spelling(w);
  const letters = lettersOf(target);
  const typing = task.kind === "yoz";
  const ear = task.kind === "ilon-eshit" && voice === "yes";
  const sample = listenOnly(lang, w) || task.help >= 2;
  const [used, setUsed] = useState<number[]>([]);
  const [typed, setTyped] = useState("");
  const text = locked ? letters.join("") : typing ? typed : used.map((i) => task.letters![i]).join("");
  const full = typing ? typed.length > 0 : used.length === letters.length;

  const send = () => {
    const ok = same(text, target, lang.code) || (typing && (w.syn ?? []).some((s) => sameWords(s, typed, lang.code) || same(s, typed, lang.code)));
    onDone(ok ? [] : [w.id]);
  };
  const del = () => (pop(), typing ? setTyped([...typed].slice(0, -1).join("")) : setUsed(used.slice(0, -1)));

  useEffect(() => {
    if (locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Backspace") return del();
      if (e.key === "Enter") {
        if (full && !(e.target instanceof HTMLButtonElement)) send();
        return;
      }
      if (e.key.length !== 1 || !/\p{L}|'/u.test(e.key)) return;
      // Ruscha darsda lotincha terilgan o‘xshash harf ham qabul qilinadi
      if (typing) return setTyped((typed + e.key).slice(0, 30));
      const i = task.letters!.findIndex((l, n) => !used.includes(n) && normalize(l, lang.code) === normalize(e.key, lang.code));
      if (i >= 0 && used.length < letters.length) setUsed([...used, i]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <>
      <Says text={typing ? "So‘zni o‘zing yoz!" : "Ilonga harflarni to‘g‘ri tartibda yedir!"} mood={locked ? "happy" : "idle"} small={sample ? "Namunaga qarab yig‘." : task.help ? `Birinchi harfi: ${letters[0]}` : undefined} />
      <div className="flex min-h-24 flex-wrap items-center justify-center gap-4 py-2">
        {w.letter ? <span className="text-6xl"><Rasm of={w.read!.pic} /></span> : !ear && <Pic e={w} size="text-6xl" />}
        {!ear && <span className="text-2xl font-bold">{w.letter ? w.read!.uz : w.uz}</span>}
        <Listen text={w.letter ? w.read!.w : w.w} code={lang.code} auto={ear} big={ear} />
        {sample && (
          <span lang={lang.code} className="rounded-2xl bg-ogoh px-4 py-1 text-3xl font-extrabold tracking-wide">
            {w.letter ? w.read!.w : w.w}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-center gap-5 pb-2">
        <Snake letters={[...text]} total={typing ? 0 : letters.length} lang={lang.code} />
        {!locked && !typing && (
          <div className="flex flex-wrap justify-center gap-2.5" data-vidjet="ilon">
            {task.letters!.map((l, i) => (
              <button key={i} type="button" data-harf={l} lang={lang.code} disabled={used.includes(i) || used.length >= letters.length} className="tugma tugma--tilla !rounded-full !px-0 !text-3xl disabled:opacity-30" onClick={() => (pop(), setUsed([...used, i]))}>
                {l}
              </button>
            ))}
          </div>
        )}
        {!locked && typing && (
          <div className="grid grid-cols-7 gap-1.5" data-vidjet="klaviatura">
            {lang.info.keyboard.map((l) => (
              <button key={l} type="button" data-harf={l} lang={lang.code} className="tugma tugma--oq !min-h-12 !min-w-0 !rounded-xl !p-0 !text-2xl" onClick={() => (pop(), setTyped((typed + l).slice(0, 30)))}>
                {l}
              </button>
            ))}
          </div>
        )}
      </div>
      {!locked && (
        <Bottom>
          <div className="flex gap-3">
            <button type="button" aria-label="O‘chirish" data-ochir className="tugma tugma--oq !px-4" disabled={!text} onClick={del}>
              <EraseIcon />
            </button>
            <button type="button" data-tayyor className="tugma flex-1" disabled={!full} onClick={send}>
              Tayyor
            </button>
          </div>
        </Bottom>
      )}
    </>
  );
}

function Snake({ letters, total, lang }: { letters: string[]; total: number; lang: string }) {
  const cells = Math.max(letters.length, total);
  const small = cells > 9;
  return (
    <div className="flex flex-wrap items-center justify-center gap-y-2" aria-label="Ilon">
      <img src="/rasm/bezak/ilon-bosh.webp" alt="" className={`relative z-10 ${small ? "w-18" : "w-24"}`} />
      {Array.from({ length: cells }, (_, i) => (
        <span
          key={i}
          lang={lang}
          className={`-ml-2 flex items-center justify-center rounded-full font-extrabold ${small ? "size-10 text-xl" : "size-13 text-3xl"} ${letters[i] ? "halqa" : "border-4 border-dashed border-yaproq/60 bg-white"}`}
        >
          {letters[i] ?? ""}
        </span>
      ))}
    </div>
  );
}

/* ---------- 8. Gap poyezdi: tushib qolgan vagon ---------- */

export function GapGame({ lang, task, locked, onDone }: GameProps) {
  const w = lang.word(task.words[0]);
  const s = sentence(w.ex);
  return (
    <>
      <Says text="Qaysi vagon tushib qoldi?" mood={locked ? "happy" : "idle"} />
      <div className="flex flex-1 flex-col justify-center gap-6 py-4">
        <div className="rounded-3xl bg-white p-4 text-center">
          <p lang={lang.code} className="text-3xl leading-relaxed font-bold">
            {s.before}
            <span className={`mx-1 inline-block min-w-20 rounded-xl px-3 ${locked ? "bg-togri-fon text-yaproq-lab" : "border-4 border-dashed border-lojuvard"}`}>{locked ? s.target : "?"}</span>
            {s.after}
          </p>
          <p className="mt-2 text-xl font-medium text-siyoh-och">{w.exUz}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {task.options!.map((id) => (
            <button key={id} type="button" data-variant={id} lang={lang.code} disabled={locked} className="tugma tugma--tilla !min-h-16 !text-2xl" onClick={() => onDone(id === w.id ? [] : [w.id])}>
              {lang.word(id).w}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

/* ---------- Josus ovi ---------- */

export function SpyGame({ lang, task, locked, onDone }: GameProps) {
  const sign = task.sign!;
  const spies = lang.info.spies ?? {};
  const letters = [...sign.s];
  const goal = letters.flatMap((l, i) => (l in spies ? [i] : []));
  const [found, setFound] = useState<number[]>([]);
  const [miss, setMiss] = useState<number | null>(null);
  const ready = found.length === goal.length || locked;
  return (
    <>
      <Says text={ready ? "Hamma josus topildi! Endi yozuvni o‘qi." : "Ko‘cha yozuvidan josus harflarni top!"} mood={locked ? "happy" : ready ? "help" : "idle"} small={ready ? undefined : `Josuslar: ${goal.length} ta. Topildi: ${found.length}.`} />
      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-4" data-vidjet="josus">
        <div className="w-full max-w-md rounded-3xl border-8 border-siyoh bg-lojuvard p-4">
          <div className="flex flex-wrap justify-center gap-1.5" lang={lang.code}>
            {letters.map((l, i) => {
              const on = found.includes(i) || (locked && goal.includes(i));
              return (
                <motion.button
                  key={i}
                  type="button"
                  data-josus={goal.includes(i)}
                  disabled={ready || on}
                  animate={miss === i ? { x: [0, -4, 4, 0] } : { x: 0 }}
                  onClick={() => {
                    if (goal.includes(i)) (sfx("coin"), setFound([...found, i]));
                    else (sfx("hmm"), setMiss(i), setTimeout(() => setMiss(null), 300));
                  }}
                  className={`flex min-h-16 min-w-11 flex-col items-center justify-center rounded-xl px-1 text-4xl font-extrabold ${on ? "bg-tilla text-siyoh" : "text-white"}`}
                >
                  {l}
                  {on && <span className="text-base font-bold">{lang.word(`harf:${l.toLowerCase()}`)?.uz}</span>}
                </motion.button>
              );
            })}
          </div>
        </div>
        {ready && (
          <div className="flex flex-wrap justify-center gap-3">
            {task.options!.map((o) => (
              <button key={o} type="button" data-variant={o} disabled={locked && o !== sign.read} className={`tugma !min-h-16 !text-2xl ${locked && o === sign.read ? "tugma--yaproq" : "tugma--oq"}`} onClick={() => !locked && onDone(o === sign.read ? [] : [...task.words])}>
                {locked && o === sign.read && <CheckIcon />} {o}
              </button>
            ))}
          </div>
        )}
        {locked && (
          <p className="text-2xl font-bold">
            <Rasm of={sign.pic} /> {sign.uz}
          </p>
        )}
      </div>
    </>
  );
}
