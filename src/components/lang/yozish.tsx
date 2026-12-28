"use client";
/** Krossvord va Aks-sado */
import { useEffect, useMemo, useRef, useState } from "react";
import { say, useVoice } from "@/lang/voice";
import { shuffle } from "@/lib/rng";
import { normalize } from "@/lib/text";
import { sfx } from "@/lib/sfx";
import { OchirIkon, rasm } from "../qismlar";
import { bosh, Keyingi, OvozTugma, OyinVaraq, savol, SozRasm, type OyinProps } from "./Oyin";
import { pop } from "./parts";

/* ---------- 9. Krossvord ---------- */

export function CrossGame(p: OyinProps) {
  const { lang, task, locked, onDone, onNext } = p;
  const words = task.cross!;
  const [hozir, setHozir] = useState(0);
  const [kiritildi, setKiritildi] = useState<Record<string, string>>({});
  const joylar = (i: number) => [...words[i].text].map((_, n) => (words[i].down ? `${words[i].x},${words[i].y + n}` : `${words[i].x + n},${words[i].y}`));
  const togri = useMemo(() => {
    const out: Record<string, string> = {};
    words.forEach((w, i) => joylar(i).forEach((k, n) => (out[k] = w.text[n])));
    return out;
    // joylar faqat words ga bog‘liq
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words]);
  const harflar = locked ? togri : kiritildi;
  const [eni, boyi] = [0, 1].map((o) => Math.max(...Object.keys(togri).map((k) => Number(k.split(",")[o]))) + 1);
  const w = words[hozir];
  const e = lang.word(w.id);
  // Shu so‘zning harflari va ikkita ortiqchasi
  const tugmalar = useMemo(() => {
    const ortiq = lang.info.keyboard.filter((k) => !w.text.includes(k));
    return shuffle(Math.random, [...new Set(w.text), ...shuffle(Math.random, ortiq).slice(0, 2)]);
  }, [w, lang]);
  const tolgan = (i: number) => joylar(i).every((k) => kiritildi[k]);
  const hammasi = words.every((_, i) => tolgan(i));

  const yoz = (l: string) => {
    const bosh = joylar(hozir).find((k) => !kiritildi[k]);
    if (!bosh || locked) return;
    pop();
    const yangi = { ...kiritildi, [bosh]: l };
    setKiritildi(yangi);
    // So‘z to‘ldi: keyingi bo‘sh so‘zga o‘tadi
    if (joylar(hozir).every((k) => yangi[k])) {
      const n = words.findIndex((_, i) => joylar(i).some((k) => !yangi[k]));
      if (n >= 0) setHozir(n);
    }
  };
  /** Boshqa to‘lgan so‘z bilan kesishgan harf ham o‘chadi: uni ham qayta yozsa bo‘ladi */
  const ochir = () => {
    pop();
    const oxirgi = joylar(hozir).filter((k) => kiritildi[k]).at(-1);
    if (oxirgi) setKiritildi(Object.fromEntries(Object.entries(kiritildi).filter(([k]) => k !== oxirgi)));
  };
  const tekshir = () => onDone(words.filter((x, i) => normalize(joylar(i).map((k) => kiritildi[k]).join(""), lang.code) !== normalize(x.text, lang.code)).map((x) => x.id));

  useEffect(() => {
    if (locked) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key === "Backspace") return ochir();
      if (ev.key === "Enter" && hammasi && !(ev.target instanceof HTMLButtonElement)) return tekshir();
      if (/^\p{L}$/u.test(ev.key)) yoz(normalize(ev.key, lang.code));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const s = locked ? { sarlavha: "Krossvord yechildi!", izoh: words.map((x) => x.text).join(", ") } : { ...savol(p, bosh(e.uz), `${w.text.length} ta harf, ${w.down ? "tepadan pastga" : "chapdan o‘ngga"}.`) };
  return (
    <>
      <div className="oyin-sahna" data-vidjet="krossvord">
        <div className="kross-joy">
          <div className="kross" style={{ "--eni": eni, "--boyi": boyi } as React.CSSProperties}>
            {Object.keys(togri).map((k) => {
              const [x, y] = k.split(",").map(Number);
              const raqam = words.findIndex((q) => q.x === x && q.y === y);
              const shu = words.findIndex((_, i) => i !== hozir && joylar(i).includes(k));
              return (
                <button
                  key={k}
                  type="button"
                  tabIndex={-1}
                  style={{ gridColumn: x + 1, gridRow: y + 1 }}
                  data-hozir={!locked && joylar(hozir).includes(k) ? "" : undefined}
                  data-togri={locked ? "" : undefined}
                  aria-label={harflar[k] ?? "bo‘sh katak"}
                  onClick={() => setHozir(joylar(hozir).includes(k) && shu < 0 ? hozir : Math.max(shu, 0))}
                >
                  {raqam >= 0 && <small>{raqam + 1}</small>}
                  <span lang={lang.code}>{harflar[k]}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="kross-savollar">
          {words.map((x, i) => {
            const q = lang.word(x.id);
            return (
              <button key={x.id} type="button" data-soz={i} className="oyin-karta" data-holat={locked ? "togri" : i === hozir ? "tanlandi" : tolgan(i) ? "togri" : undefined} aria-label={`${i + 1}. ${q.uz}`} onClick={() => (pop(), setHozir(i))}>
                <b className="flex-none">{i + 1}</b> {q.pic ? <SozRasm of={q.pic} /> : <span>{q.uz}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <OyinVaraq {...s} yon={e.pic && !locked ? <SozRasm of={e.pic} /> : <img src={rasm(locked ? "qoplon-quvonch" : "qoplon-oyla")} alt="" className="soz-rasm" />}>
        {locked ? (
          <Keyingi bitdi yozuv="Davom etamiz" onNext={onNext} />
        ) : (
          <>
            <div className="harflar">
              {tugmalar.map((l) => (
                <button key={l} type="button" data-harf={l} lang={lang.code} className="tugma tugma--tilla" disabled={tolgan(hozir)} onClick={() => yoz(l)}>
                  {l}
                </button>
              ))}
            </div>
            <div className="oyin-tugmalar">
              <button type="button" aria-label="O‘chirish" data-ochir className="tugma tugma--ikkinchi !flex-none" onClick={ochir}>
                <OchirIkon />
              </button>
              <button type="button" data-tayyor className="tugma" disabled={!hammasi} onClick={tekshir}>
                Tekshirish
              </button>
            </div>
          </>
        )}
      </OyinVaraq>
    </>
  );
}

/* ---------- 10. Aks-sado ---------- */

const ENG_UZUN = 4000;

const MikrofonIkon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3z" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
  </svg>
);

/**
 * Bola so‘zni aytadi, keyin namuna va o‘z ovozini ketma-ket eshitadi.
 * Yozuv faqat shu ekranning xotirasida turadi: hech qayerga yuborilmaydi, saqlanmaydi va baholanmaydi, ekrandan chiqilsa o‘chadi.
 */
export function EchoGame({ lang, task, locked, onDone, onNext }: OyinProps) {
  const w = lang.word(task.words[0]);
  const voice = useVoice(lang.code);
  const [holat, setHolat] = useState<"tayyor" | "yozyapti" | "yozildi" | "yoq">("tayyor");
  const yozuvchi = useRef<MediaRecorder | null>(null);
  const oqim = useRef<MediaStream | null>(null);
  const manzil = useRef<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const vaqt = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tirik = useRef(true);

  const tozala = () => {
    clearTimeout(vaqt.current);
    oqim.current?.getTracks().forEach((t) => t.stop());
    oqim.current = null;
    audio.current?.pause();
    if (manzil.current) URL.revokeObjectURL(manzil.current);
    manzil.current = null;
  };
  useEffect(() => {
    tirik.current = true;
    return () => {
      tirik.current = false;
      if (yozuvchi.current?.state === "recording") yozuvchi.current.stop();
      tozala();
    };
  }, []);

  /** Avval namuna, keyin bolaning ovozi */
  const tingla = () => {
    if (!manzil.current) return;
    audio.current ??= new Audio(manzil.current);
    const a = audio.current;
    a.currentTime = 0;
    const namuna = voice === "yes" && say(w.w, lang.code);
    clearTimeout(vaqt.current);
    vaqt.current = setTimeout(() => void a.play().catch(() => {}), namuna ? 1400 : 0);
  };
  const boshla = async () => {
    tozala();
    audio.current = null;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!tirik.current) return s.getTracks().forEach((t) => t.stop());
      oqim.current = s;
      const r = new MediaRecorder(s);
      const bolaklar: Blob[] = [];
      r.ondataavailable = (ev) => bolaklar.push(ev.data);
      r.onstop = () => {
        s.getTracks().forEach((t) => t.stop());
        if (!tirik.current) return;
        manzil.current = URL.createObjectURL(new Blob(bolaklar, { type: r.mimeType }));
        setHolat("yozildi");
        if (!locked) onDone([]);
        tingla();
      };
      yozuvchi.current = r;
      r.start();
      setHolat("yozyapti");
      vaqt.current = setTimeout(toxtat, ENG_UZUN);
    } catch {
      // Mikrofon yo‘q yoki ruxsat berilmadi: baland ovozda aytishning o‘zi yetadi
      if (tirik.current) setHolat("yoq");
    }
  };
  const toxtat = () => {
    clearTimeout(vaqt.current);
    if (yozuvchi.current?.state === "recording") yozuvchi.current.stop();
  };

  const matn = {
    tayyor: { sarlavha: "Tingla va qaytar!", izoh: "Mikrofonni bos va so‘zni ayt. Ovozing shu yerda qoladi, hech qayerga yuborilmaydi." },
    yozyapti: { sarlavha: "Ayt, eshityapman!", izoh: "Aytib bo‘lgach, tugmani yana bos." },
    yozildi: { sarlavha: "Zo‘r aytding!", izoh: "Avval namuna, keyin o‘zing. O‘xshadimi?" },
    yoq: { sarlavha: "Baland ovozda ayt!", izoh: "Mikrofon yoqilmagan. Mikrofonsiz ham mashq qilamiz." },
  }[holat];
  return (
    <>
      <div className="oyin-sahna items-center text-center" data-vidjet="aks">
        {w.pic && <SozRasm of={w.pic} className="size-28" />}
        <b lang={lang.code} className="text-[34px] leading-tight font-black break-words">
          {w.w}
        </b>
        <span className="text-[18px] text-siyoh-och">[{w.ipa}]</span>
        <span className="text-[22px]">{w.uz}</span>
        <div className="flex items-center gap-5 pt-2">
          <OvozTugma text={w.w} code={lang.code} auto kichik />
          {holat !== "yoq" && (
            <button type="button" className="oyin-ovoz bosiladi" data-yozyapti={holat === "yozyapti" ? "" : undefined} aria-label={holat === "yozyapti" ? "To‘xtatish" : "Ovozimni yozish"} onClick={() => (holat === "yozyapti" ? toxtat() : (pop(), void boshla()))}>
              <MikrofonIkon />
            </button>
          )}
        </div>
      </div>
      <OyinVaraq {...matn} yon={<img src={rasm(locked ? "qoplon-quvonch" : "qoplon-salom")} alt="" className="soz-rasm" />}>
        {holat === "yozildi" && (
          <button type="button" className="tugma tugma--ikkinchi" onClick={tingla}>
            Yana tinglash
          </button>
        )}
        {locked ? (
          <Keyingi bitdi onNext={onNext} />
        ) : (
          <button type="button" data-aytdim className="tugma tugma--ikkinchi" disabled={holat === "yozyapti"} onClick={() => (sfx("pop"), onDone([]))}>
            Mikrofonsiz aytdim
          </button>
        )}
      </OyinVaraq>
    </>
  );
}
