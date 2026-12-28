"use client";
import { motion } from "framer-motion";
import { useEffect, useState, type CSSProperties } from "react";
import { sentence, type Entry } from "@/lang/pack";
import { lettersOf, listenOnly, spelling } from "@/lang/tasks";
import { useVoice } from "@/lang/voice";
import { normalize, sameWords, stripStress } from "@/lib/text";
import { sfx } from "@/lib/sfx";
import { OchirIkon, rasm } from "../qismlar";
import { bosh, eslatma, Keyingi, OvozTugma, OyinVaraq, savol, savolGapi, SozRasm, useTanlov, type OyinProps } from "./Oyin";
import { pop, readAs } from "./parts";

/* ---------- 1. Balon ---------- */

const SHAR = ["shar-tilla", "shar-kok", "shar-firuza", "shar-anor"];
/** Namunadagi joylar (sahna 390×506). Uchta yoki ikkita balon ham shu tartibda sochiladi */
const JOY: Record<number, [number, number][]> = {
  2: [[18, 96], [204, 126]],
  3: [[18, 10], [204, 34], [111, 262]],
  4: [[18, 10], [204, 34], [28, 240], [208, 266]],
};
/** Eng uzun bo‘lagi oynaga sig‘adigan harf (namunadagi px) */
const harf = (s: string) => Math.max(13, Math.min(24, Math.round(250 / Math.max(...s.split(/\s+/).map((x) => x.length), s.length / 2.6))));

export function BalloonGame(p: OyinProps) {
  const { lang, task, joy, onNext } = p;
  const voice = useVoice(lang.code);
  const { bosildi, bitdi, tanla } = useTanlov(p);
  const w = lang.word(task.words[0]);
  const byEar = task.kind === "eshit" && voice === "yes";
  const words = task.kind === "soz" || task.kind === "harf-bosh";
  // Avval boshlangan darsda 5 ta variant bo‘lishi mumkin, balon esa 4 ta
  const ortiq = task.options!.length - 4;
  const options = ortiq > 0 ? task.options!.filter((id, i, all) => id === w.id || all.slice(0, i).filter((x) => x !== w.id).length < 3) : task.options!;
  const joylar = JOY[options.length] ?? JOY[4];
  const yozuv = (e: Entry) => (words ? e.w : e.uz);
  const xato = bosildi && bosildi !== w.id ? lang.word(bosildi) : null;
  const uz = (e: Entry) => (e.letter ? `“${e.uz}”` : e.uz);
  const matn = (): { sarlavha: string; izoh?: string; til?: string } => {
    if (bitdi && !joy) return { sarlavha: "Barakalla!", izoh: p.tuzat || xato ? eslatma(w) : `${bosh(w.w)}, ${uz(w)}. Sen ham ayt!` };
    if (xato && !joy) return { sarlavha: `Bu ${xato.w}: ${uz(xato)}`, izoh: byEar ? "Yana bir marta eshitib ko‘r." : "Yana bir marta o‘qib ko‘r." };
    if (p.tuzat) return { sarlavha: "Birga eslaymiz", izoh: `${bosh(w.w)}: ${uz(w)}. Shu balonni yor.` };
    if (task.kind === "harf-bosh") return { sarlavha: blank(w), izoh: `${bosh(w.read!.uz)}. Qaysi harf tushib qoldi?`, til: lang.code };
    if (task.kind === "soz") return { sarlavha: w.letter ? `“${w.uz}”` : bosh(w.uz), izoh: w.letter ? "Bu tovush qaysi harf?" : savolGapi(p, "Bu so‘z qaysi balonda?") };
    if (byEar) return savol(p, "Eshit va top!", task.show === "pic" ? "Aytilgan narsa qaysi balonda?" : "Aytilgan so‘z nima degani?");
    // Ovozlar ro‘yxati hali kelmagan: so‘zni yozib qo‘ysak, eshitish mashqi bo‘lmay qoladi
    if (task.kind === "eshit" && voice === "wait") return { sarlavha: "Eshit va top!" };
    const nima = savolGapi(p, w.letter ? "Bu harf qanday o‘qiladi?" : task.show === "pic" ? "Bu narsa qaysi balonda?" : "Bu so‘z nima degani?");
    return { sarlavha: w.letter ? `${w.w} ${w.w.toLowerCase()}` : w.w, izoh: listenOnly(lang, w) ? `O‘qilishi: ${readAs(w.w)}. ${nima}` : nima, til: lang.code };
  };
  const { sarlavha, izoh, til } = matn();
  const yon = () => {
    if (task.kind === "harf-bosh") return <SozRasm of={w.read!.pic} />;
    if (task.kind === "soz") return w.letter ? <OvozTugma text={w.w} code={lang.code} /> : w.pic ? <SozRasm of={w.pic} /> : null;
    return <OvozTugma text={w.w} code={lang.code} auto={byEar} />;
  };
  return (
    <>
      <div className="sharlar">
        <div className="sharlar-ichi">
          {options.map((id, i) => {
            const e = lang.word(id);
            const [x, y] = joylar[i];
            const yorildi = bitdi && !joy && id === w.id;
            const style = { "--x": x, "--y": y, "--harf": harf(yozuv(e)) } as CSSProperties;
            const rasmli = !words && task.show === "pic";
            return (
              <div key={id} className="contents">
                <button
                  type="button"
                  className="shar"
                  style={style}
                  data-variant={id}
                  data-esladim={p.tuzat && !bitdi && id === w.id ? "" : undefined}
                  data-yozuv={rasmli || yozuv(e).length <= 3 ? undefined : ""}
                  data-holat={yorildi ? "yorildi" : bosildi === id && !joy ? "bosildi" : undefined}
                  aria-label={rasmli ? `${e.uz} rasmli balon` : undefined}
                  disabled={bitdi}
                  onClick={() => tanla(id, id === w.id, [w.id])}
                >
                  <span className="shar-ichi">
                    <img src={rasm(SHAR[i])} alt="" width={148} height={281} draggable={false} />
                    <span className="shar-oyna" lang={words ? lang.code : undefined}>
                      {rasmli ? <SozRasm of={e.pic!} /> : e.letter && yozuv(e).length <= 3 ? <span className="text-5xl font-extrabold">{yozuv(e)}</span> : yozuv(e)}
                    </span>
                  </span>
                </button>
                {yorildi && (
                  <div className="shar-javob" style={style}>
                    {w.pic && <SozRasm of={w.pic} />}
                    <b lang={lang.code} data-uzun={w.w.length > 9 ? "" : undefined}>
                      {w.w}
                    </b>
                    <span>{w.uz}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {/* Tuzatilayotgan so‘z: sahifa yangilansa ham shu yerda turadi */}
      <div className="contents" data-eslatma={p.tuzat ? w.id : undefined}>
        <OyinVaraq sarlavha={sarlavha} izoh={izoh} til={til} yon={yon()}>
          {joy ? (
            <button type="button" data-bilmayman className="tugma tugma--ikkinchi" onClick={() => tanla("", false, [w.id])}>
              Bilmayman
            </button>
          ) : (
            <Keyingi bitdi={bitdi} tuzat={p.tuzat} onNext={onNext} />
          )}
        </OyinVaraq>
      </div>
    </>
  );
}
/** "ва́та" -> "_ата" */
const blank = (w: Entry) => stripStress(w.read!.w).replace(new RegExp(w.w, "i"), "_");

/* ---------- 4. Juftini top ---------- */

export function MatchGame(p: OyinProps) {
  const { lang, task, locked, onDone, onNext } = p;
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
  const holat = (on: boolean, ok: boolean) => (ok ? "togri" : on ? "tanlandi" : undefined);
  const s = locked ? { sarlavha: "Barakalla!", izoh: "Hamma juftini topding. So‘zlarni ovoz chiqarib o‘qi." } : savol(p, "Juftini top!", "Avval chapdan, keyin o‘ngdan bittasiga teg.");
  return (
    <>
      <div className="oyin-sahna">
        <div className="oyin-kartalar" data-vidjet="juft">
          <div className="flex flex-col gap-3">
            {task.words.map((id) => {
              const e = lang.word(id);
              const ok = done.includes(id) || locked;
              return (
                <button key={id} type="button" data-chap={id} data-juft lang={lang.code} disabled={ok} aria-pressed={left === id} className="oyin-karta flex-1" data-holat={holat(left === id, ok)} onClick={() => (pop(), setLeft(id), check(id, right))}>
                  <span className={e.letter ? "text-4xl" : e.w.length > 11 ? "text-[17px]" : "text-[22px]"}>{e.letter ? `${e.w} ${e.w.toLowerCase()}` : e.w}</span>
                  {listenOnly(lang, e) && <span className="text-[15px] text-siyoh-och">{readAs(e.w)}</span>}
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-3">
            {task.options!.map((id) => {
              const e = lang.word(id);
              const ok = done.includes(id) || locked;
              return (
                <motion.button key={id} type="button" data-ong={id} data-juft disabled={ok} aria-pressed={right === id} animate={shake === id ? { x: [0, -6, 6, -3, 0] } : { x: 0 }} transition={{ duration: 0.3 }} className="oyin-karta flex-1" data-holat={holat(right === id, ok)} onClick={() => (pop(), setRight(id), check(left, id))}>
                  {task.show === "pic" ? <SozRasm of={e.pic!} /> : <span className={e.letter && e.uz.length < 4 ? "text-3xl" : ""}>{e.uz}</span>}
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
      <OyinVaraq {...s} yon={left && !lang.word(left).letter ? <OvozTugma key={left} text={lang.word(left).w} code={lang.code} auto /> : <img src={rasm("qoplon-bosh")} alt="" className="soz-rasm" />}>
        <Keyingi bitdi={locked} yozuv="Keyingisi" onNext={onNext} />
      </OyinVaraq>
    </>
  );
}

/* ---------- 7. So‘z iloni ---------- */

const same = (a: string, b: string, code: string) => normalize(a, code).replace(/\s/g, "") === normalize(b, code).replace(/\s/g, "");

export function SnakeGame(p: OyinProps) {
  const { lang, task, locked, onDone, onNext } = p;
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

  const mano = w.letter ? w.read!.uz : w.uz;
  const s = locked
    ? { sarlavha: "Barakalla!", izoh: `${bosh(w.letter ? w.read!.w : w.w)}, ${mano}. Sen ham ayt!` }
    : savol(p, typing ? "So‘zni o‘zing yoz!" : "Ilonga harflarni yedir!", ear ? "Eshitgan so‘zingni tartib bilan yig‘." : sample ? "Namunaga qarab yig‘." : task.help ? `Birinchi harfi: ${letters[0]}` : `${bosh(mano)}. Tartib bilan yig‘.`);
  const pic = w.letter ? w.read!.pic : w.pic;
  return (
    <>
      <div className="oyin-sahna">
        <div className="flex flex-wrap items-center justify-center gap-3 text-center">
          {pic && !ear && <SozRasm of={pic} className="size-20" />}
          {!ear && <span className="text-[22px] font-extrabold">{mano}</span>}
          {sample && !locked && (
            <span lang={lang.code} className="rounded-2xl bg-ogoh px-4 py-1 text-3xl font-extrabold tracking-wide">
              {w.letter ? w.read!.w : w.w}
            </span>
          )}
        </div>
        <Snake letters={[...text]} total={typing ? 0 : letters.length} lang={lang.code} />
        {!locked && !typing && (
          <div className="harflar" data-vidjet="ilon">
            {task.letters!.map((l, i) => (
              <button key={i} type="button" data-harf={l} lang={lang.code} disabled={used.includes(i) || used.length >= letters.length} className="tugma tugma--tilla" onClick={() => (pop(), setUsed([...used, i]))}>
                {l}
              </button>
            ))}
          </div>
        )}
        {!locked && typing && (
          <div className="oyin-klaviatura" data-vidjet="klaviatura">
            {lang.info.keyboard.map((l) => (
              <button key={l} type="button" data-harf={l} lang={lang.code} className="tugma tugma--oq" onClick={() => (pop(), setTyped((typed + l).slice(0, 30)))}>
                {l}
              </button>
            ))}
          </div>
        )}
      </div>
      <OyinVaraq {...s} yon={<OvozTugma text={w.letter ? w.read!.w : w.w} code={lang.code} auto={ear || locked} />}>
        {locked ? (
          <Keyingi bitdi onNext={onNext} />
        ) : (
          <div className="oyin-tugmalar">
            <button type="button" aria-label="O‘chirish" data-ochir className="tugma tugma--ikkinchi !flex-none" disabled={!text} onClick={del}>
              <OchirIkon />
            </button>
            <button type="button" data-tayyor className="tugma" disabled={!full} onClick={send}>
              Tekshirish
            </button>
          </div>
        )}
      </OyinVaraq>
    </>
  );
}

function Snake({ letters, total, lang }: { letters: string[]; total: number; lang: string }) {
  const cells = Math.max(letters.length, total);
  const small = cells > 9;
  return (
    <div className="flex flex-wrap items-center justify-center gap-y-2" role="img" aria-label={`Ilon: ${letters.join("")}`}>
      <img src="/rasm/bezak/ilon-bosh.webp" alt="" className={`relative z-10 ${small ? "w-16" : "w-20"}`} />
      {Array.from({ length: cells }, (_, i) => (
        <span
          key={i}
          lang={lang}
          className={`-ml-2 flex items-center justify-center rounded-full font-extrabold ${small ? "size-10 text-xl" : "size-12 text-3xl"} ${letters[i] ? "halqa" : "border-4 border-dashed border-yaproq/60 bg-white"}`}
        >
          {letters[i] ?? ""}
        </span>
      ))}
    </div>
  );
}

/* ---------- 8. Gap poyezdi: tushib qolgan vagon ---------- */

export function GapGame(p: OyinProps) {
  const { lang, task, locked, onDone, onNext } = p;
  const w = lang.word(task.words[0]);
  const s = sentence(w.ex);
  const matn = locked ? { sarlavha: "Barakalla!", izoh: "Endi butun gapni ovoz chiqarib o‘qi." } : savol(p, "Qaysi vagon tushib qoldi?", "Gapni o‘qib, mos so‘zni tanla.");
  return (
    <>
      <div className="oyin-sahna" data-vidjet="gap">
        <div className="rounded-[26px] bg-white p-4 text-center">
          <p lang={lang.code} className="text-[26px] leading-relaxed font-extrabold">
            {s.before}
            <span className={`mx-1 inline-block min-w-20 rounded-xl px-3 ${locked ? "bg-togri-fon text-yaproq-lab" : "border-4 border-dashed border-lojuvard"}`}>{locked ? s.target : "?"}</span>
            {s.after}
          </p>
          <p className="mt-2 text-[18px] text-siyoh-och">{w.exUz}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {task.options!.map((id) => (
            <button key={id} type="button" data-variant={id} lang={lang.code} disabled={locked} className="tugma tugma--tilla max-w-full" onClick={() => onDone(id === w.id ? [] : [w.id])}>
              {lang.word(id).w}
            </button>
          ))}
        </div>
      </div>
      <OyinVaraq {...matn} yon={locked ? <OvozTugma text={s.plain} code={lang.code} auto /> : <img src={rasm("qoplon-oyla")} alt="" className="soz-rasm" />}>
        <Keyingi bitdi={locked} onNext={onNext} />
      </OyinVaraq>
    </>
  );
}
