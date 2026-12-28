"use client";
/** O‘qish o‘yinlari: Detektiv va Tanlovli hikoya */
import { useEffect, useState } from "react";
import { rasm } from "../qismlar";
import { Keyingi, OvozTugma, OyinVaraq, savol, SozRasm, useTanlov, type OyinProps } from "./Oyin";
import { pop } from "./parts";

/* ---------- 5. Detektiv ---------- */

export function DetectiveGame(p: OyinProps) {
  const { lang, task, tuzat, onNext } = p;
  const { bosildi, bitdi, tanla } = useTanlov(p);
  const kim = task.suspects!;
  const javob = kim.find((k) => k.id === task.words[0])!;
  const xato = !bitdi && bosildi && bosildi !== javob.id ? kim.find((k) => k.id === bosildi) : null;
  /** Aynan qaysi ishora to‘g‘ri kelmadi */
  const sabab = () => {
    if (!xato) return "";
    if (xato.she !== javob.she) return `${lang.info.detective!.hint} Ishoralarni yana o‘qi.`;
    const yoq = javob.has.find((id) => !xato.has.includes(id))!;
    return `Bu odamda ${lang.word(yoq).uz} yo‘q. Ishoralarni yana o‘qi.`;
  };
  const s = bitdi
    ? { sarlavha: "Topding, detektiv!", izoh: javob.has.map((id) => lang.word(id).uz).join(", ") + "." }
    : xato
      ? { sarlavha: "Bu odam emas", izoh: sabab() }
      : tuzat
        ? { sarlavha: "Birga izlaymiz", izoh: `Unda ${javob.has.map((id) => lang.word(id).uz).join(" va ")} bor.` }
        : savol(p, "Kim yashiringan?", "Ikkala ishorani o‘qi va odamni top.");
  return (
    <>
      <div className="oyin-sahna" data-eslatma={tuzat ? javob.id : undefined}>
        <div className="oyin-kartalar">
          {kim.map((k) => (
            <button
              key={k.id}
              type="button"
              data-variant={k.id}
              data-esladim={tuzat && !bitdi && k === javob ? "" : undefined}
              data-holat={bitdi && k === javob ? "togri" : bosildi === k.id ? "bosildi" : undefined}
              className="oyin-karta gumon"
              disabled={bitdi}
              aria-label={`${k.she ? "Ayol" : "Erkak"}: ${k.has.map((id) => lang.word(id).uz).join(", ")}`}
              onClick={() => tanla(k.id, k === javob, [task.words[0]])}
            >
              <SozRasm of={k.pic} />
              <span>
                {k.has.map((id) => (
                  <SozRasm key={id} of={lang.word(id).pic!} />
                ))}
              </span>
            </button>
          ))}
        </div>
      </div>
      <OyinVaraq {...s} yon={<img src={rasm("qoplon-lupa")} alt="" className="soz-rasm" />}>
        <div className="flex items-center gap-3">
          <p className="ishoralar flex-1" lang={lang.code}>
            {task.say!.map((x) => (
              <span key={x}>{x}</span>
            ))}
          </p>
          <OvozTugma text={task.say!.join(" ")} code={lang.code} kichik />
        </div>
        <Keyingi bitdi={bitdi} tuzat={tuzat} yozuv="Keyingi ish" onNext={onNext} />
      </OyinVaraq>
    </>
  );
}

/* ---------- 6. Tanlovli hikoya ---------- */

export function TaleGame({ lang, task, locked, onDone, onNext }: OyinProps) {
  const tale = lang.info.tales!.find((t) => t.id === task.tale) ?? lang.info.tales![0];
  const [yol, setYol] = useState([0]);
  const [uz, setUz] = useState(false);
  const node = tale.nodes[yol[yol.length - 1]];
  const oxiri = !node.go;
  useEffect(() => {
    if (oxiri && !locked) onDone([]);
    // onDone har chizishda yangi, lekin hikoya bir marta tugaydi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oxiri]);
  const bor = (n: number) => {
    pop();
    setYol([...yol, n]);
    setUz(false);
  };
  return (
    <>
      <div className="oyin-sahna" key={yol.length} data-vidjet="hikoya">
        <SozRasm of={node.pic ?? tale.pic} className="hikoya-rasm" />
        <div className="hikoya-matn" lang={lang.code}>
          {node.t.map(([matn, tarjima]) => (
            <p key={matn}>
              {matn}
              {uz && <small lang="uz">{tarjima}</small>}
            </p>
          ))}
        </div>
      </div>
      <OyinVaraq
        sarlavha={oxiri ? "Hikoya tugadi!" : "Qaysi yo‘ldan boramiz?"}
        izoh={oxiri ? "Boshqa yo‘lda voqea boshqacha tugaydi." : "O‘qi va o‘zing tanla."}
        yon={<OvozTugma text={node.t.map(([m]) => m).join(" ")} code={lang.code} kichik />}
      >
        <button type="button" className="tugma tugma--ikkinchi" aria-pressed={uz} onClick={() => (pop(), setUz(!uz))}>
          {uz ? "Tarjimasini yashirish" : "Tarjimasini ko‘rish"}
        </button>
        {node.go?.map(([matn, tarjima, n], i) => (
          <button key={n} type="button" data-yol={i} lang={lang.code} className="tugma tugma--tilla" onClick={() => bor(n)}>
            <span>
              {matn}
              {uz && (
                <small lang="uz" className="block text-[15px] font-bold">
                  {tarjima}
                </small>
              )}
            </span>
          </button>
        ))}
        {oxiri && (
          <div className="oyin-tugmalar">
            <button type="button" className="tugma tugma--ikkinchi" onClick={() => (pop(), setYol([0]), setUz(false))}>
              Boshqa yo‘l
            </button>
            <Keyingi bitdi={locked} yozuv="Davom etamiz" onNext={onNext} />
          </div>
        )}
      </OyinVaraq>
    </>
  );
}
