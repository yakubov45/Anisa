"use client";
/** Eshitish o‘yinlari: Bozor va Buyruq */
import { useState } from "react";
import { command } from "@/lang/pack";
import { useVoice } from "@/lang/voice";
import { rasm } from "../qismlar";
import { bosh, eslatma, Keyingi, OvozTugma, OyinVaraq, savol, SozRasm, useTanlov, type OyinProps } from "./Oyin";
import { pop } from "./parts";

const ENG_KOP = 9;

/* ---------- 2. Bozor ---------- */

export function MarketGame(p: OyinProps) {
  const { lang, task, tuzat, onNext } = p;
  const voice = useVoice(lang.code);
  const { bosildi, bitdi, tanla } = useTanlov(p);
  const [savat, setSavat] = useState<string[]>([]);
  const w = lang.word(task.words[0]);
  const gap = task.say![0];
  const kerak = `${task.count} ta ${w.uz}`;
  const togri = savat.length === task.count && savat.every((id) => id === w.id);
  // Xatodan keyin buyurtma yozma ko‘rinadi, "Eshitdim"ning o‘zi yetmadi
  const s = bitdi
    ? { sarlavha: lang.info.market!.thanks, izoh: `${gap} Bu — ${kerak}.`, til: lang.code }
    : tuzat
      ? { sarlavha: gap, izoh: `Xaridorga ${kerak} kerak ekan. Savatni to‘g‘rilab ber.`, til: lang.code }
      : voice === "yes"
        ? savol(p, "Xaridor nima dedi?", "Aytganini savatga sol. Soniga ham quloq sol!")
        : { sarlavha: gap, izoh: "Xaridor aytganini savatga sol.", til: lang.code };
  return (
    <>
      <div className="oyin-sahna" data-vidjet="bozor" data-eslatma={tuzat ? w.id : undefined}>
        <div className="oyin-kartalar" style={{ "--ustun": 3 } as React.CSSProperties}>
          {task.options!.map((id) => (
            <button key={id} type="button" data-variant={id} className="oyin-karta" disabled={bitdi || savat.length >= ENG_KOP} aria-label={`${lang.word(id).uz}: savatga solish`} onClick={() => (pop(), setSavat([...savat, id]))}>
              <SozRasm of={lang.word(id).pic!} />
            </button>
          ))}
        </div>
        <div className="oyin-savat">
          <img src={rasm("savat")} alt="Savat" />
          <div>
            {savat.length === 0 && <span className="text-[17px] text-siyoh-och">Savat bo‘sh. Narsaga teg.</span>}
            {savat.map((id, i) => (
              <button key={i} type="button" className="bosiladi" disabled={bitdi} aria-label={`${lang.word(id).uz}: savatdan olish`} onClick={() => (pop(), setSavat(savat.filter((_, j) => j !== i)))}>
                <SozRasm of={lang.word(id).pic!} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <OyinVaraq {...s} yon={<OvozTugma text={gap} code={lang.code} auto />}>
        {bitdi ? (
          <Keyingi bitdi tuzat={tuzat} yozuv="Keyingi xaridor" onNext={onNext} />
        ) : (
          <button type="button" data-tayyor className="tugma" disabled={!savat.length} onClick={() => tanla(togri ? w.id : "x", togri, [w.id])}>
            {tuzat && bosildi && !togri ? "Yana tekshirish" : "Xaridorga berish"}
          </button>
        )}
      </OyinVaraq>
    </>
  );
}

/* ---------- 3. Buyruq ---------- */

export function CommandGame(p: OyinProps) {
  const { lang, task, tuzat, onNext } = p;
  const voice = useVoice(lang.code);
  const { bosildi, bitdi, tanla } = useTanlov(p);
  const w = lang.word(task.words[0]);
  const gap = task.say![0];
  const xato = !bitdi && bosildi && bosildi !== w.id ? lang.word(bosildi) : null;
  const s = bitdi
    ? { sarlavha: "Barakalla!", izoh: tuzat ? eslatma(w) : `${gap} ${w.act ? `Endi o‘zing ham bajar: ${w.act.toLowerCase().replace(/[.!]+$/, "")}.` : `Bu — ${w.uz}. O‘zing ham ko‘rsat!`}` }
    : xato
      ? { sarlavha: `Bu ${command(lang, xato)}`, izoh: `${bosh(xato.uz)}. Buyruqni yana bir marta ${voice === "yes" ? "eshit" : "o‘qi"}.` }
      : tuzat
        ? { sarlavha: gap, izoh: `Birga eslaymiz: ${w.uz}. Shu rasmga teg.`, til: lang.code }
        : voice === "yes"
          ? savol(p, "Buyruqni eshit!", "Qoplonvoyga aytilgan harakatni qildir.")
          : { sarlavha: gap, izoh: "Qoplonvoyga shu harakatni qildir.", til: lang.code };
  const qilyapti = bitdi ? w : xato;
  return (
    <>
      <div className="oyin-sahna" data-eslatma={tuzat ? w.id : undefined}>
        <div className="oyin-qahramon">
          <img src={rasm(bitdi ? "qoplon-quvonch" : "qoplon-salom")} alt="" />
          {qilyapti && <SozRasm of={qilyapti.pic!} />}
        </div>
        <div className="oyin-kartalar">
          {task.options!.map((id) => (
            <button
              key={id}
              type="button"
              data-variant={id}
              data-esladim={tuzat && !bitdi && id === w.id ? "" : undefined}
              data-holat={bitdi && id === w.id ? "togri" : bosildi === id ? "bosildi" : undefined}
              className="oyin-karta"
              disabled={bitdi}
              aria-label={lang.word(id).uz}
              onClick={() => tanla(id, id === w.id, [w.id])}
            >
              <SozRasm of={lang.word(id).pic!} />
            </button>
          ))}
        </div>
      </div>
      <OyinVaraq {...s} yon={<OvozTugma text={gap} code={lang.code} auto />}>
        <Keyingi bitdi={bitdi} tuzat={tuzat} yozuv="Keyingi buyruq" onNext={onNext} />
      </OyinVaraq>
    </>
  );
}
