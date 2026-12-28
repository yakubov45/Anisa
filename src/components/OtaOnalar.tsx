"use client";
/** Ota-onalar sahifasi (dizayn/html/OtaOnalar.html). Tinch: harakat va bayram yo‘q. */
import Link from "next/link";
import { hafta, HAFTA, kopXato, kunlikVaqt, mavzular, VAQT, type KopXato } from "@/lib/ota";
import { actions, useProfile } from "@/lib/store";
import { ORQAGA } from "./Ekran";
import { OrqagaIkon, rasm, TasdiqIkon } from "./qismlar";
import { Son } from "./Son";
import "./ota.css";

export function OtaOnalar() {
  const p = useProfile();
  if (!p) return null;
  const { kunlar, jami } = hafta(p);
  const xato = kopXato(p);
  const vaqt = kunlikVaqt(p);
  return (
    <main className="ota">
      <div className="ota-ustun">
        <header>
          <Link href="/" transitionTypes={ORQAGA} className="kichik-tugma bosiladi" aria-label="Xaritaga qaytish">
            <OrqagaIkon />
          </Link>
          <h1>Ota-onalar uchun</h1>
        </header>

        <section>
          <div className="ota-bola">
            <span className="ota-yuz">
              <img src={rasm("qoplon-bosh")} alt="" width={48} height={44} />
            </span>
            <div className="min-w-0 flex-1">
              <b className="block truncate">{p.name}</b>
              <span>{p.grade}-sinf</span>
            </div>
            <div className="text-right">
              <b className="block whitespace-nowrap">{jami} daqiqa</b>
              <span>shu hafta</span>
            </div>
          </div>
          <ol className="ota-hafta">
            {kunlar.map((n, i) => (
              <li key={HAFTA[i]} aria-label={`${HAFTA[i]}: ${n} daqiqa`} data-bor={n > 0 ? "" : undefined}>
                <span>{n > 0 && <TasdiqIkon />}</span>
                {HAFTA[i]}
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2>Ko‘p uchragan xato</h2>
          {xato ? (
            <>
              {xato.misol && <Misol {...xato.misol} />}
              <p>
                {xato.nom}. {xato.soni} marta uchradi.{xato.qaytadi && " Shunday misol keyingi kunlarda yana so‘raladi."}
              </p>
              <div className="ota-uyda">
                <h3>Uyda 2 daqiqa</h3>
                <p>{xato.uyda}</p>
              </div>
            </>
          ) : (
            <p>Hali takrorlangan xato yo‘q. {p.name} mashq qilgach, shu yerda ko‘rinadi.</p>
          )}
        </section>

        <section>
          <h2>Mavzular</h2>
          <ul className="ota-mavzular">
            {mavzular(p).map((m) => {
              const holi = `${m.qildi} / ${m.jami}${m.birlik ? ` ${m.birlik}` : ""}`;
              return (
                <li key={m.nom}>
                  <p>
                    <span>{m.nom}</span>
                    <b>{holi}</b>
                  </p>
                  <div role="img" aria-label={`${m.nom}: ${holi}`}>
                    <span style={{ width: `${(100 * m.qildi) / m.jami}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="ota-vaqt">
          <div>
            <h2>Kunlik vaqt</h2>
            <span data-vaqt={vaqt}>{vaqt} daqiqa, keyin dam oladi</span>
          </div>
          <button type="button" className="kichik-tugma bosiladi" aria-label="5 daqiqa kamaytirish" disabled={vaqt <= VAQT.eng_kam} onClick={() => actions.setVaqt(vaqt - VAQT.qadam)}>
            <Belgi d="M6 12h12" />
          </button>
          <button type="button" className="kichik-tugma bosiladi" aria-label="5 daqiqa qo‘shish" disabled={vaqt >= VAQT.eng_kop} onClick={() => actions.setVaqt(vaqt + VAQT.qadam)}>
            <Belgi d="M12 6v12M6 12h12" />
          </button>
        </section>
      </div>
    </main>
  );
}

const Belgi = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" aria-hidden>
    <path d={d} />
  </svg>
);

/** Bola javobi tenglama ichida. Xonasi mos kelsa, faqat adashgan raqami ramkada */
function Misol({ parts, javob, togri, til }: NonNullable<KopXato["misol"]>) {
  const raqamma = /^\d+$/.test(javob) && javob.length === togri.length;
  const uzun = parts.join("").length + javob.length > 14;
  return (
    <p className="ota-misol" lang={til} data-uzun={til || uzun ? "" : undefined}>
      {til
        ? javob
        : parts.map((x, i) =>
            x !== "□" ? (
              <span key={i}>
                <Son of={x} />
              </span>
            ) : raqamma ? (
              <span key={i} className="ota-javob">
                {[...javob].map((r, j) => (r === togri[j] ? <span key={j}>{r}</span> : <mark key={j}>{r}</mark>))}
              </span>
            ) : (
              <mark key={i}>
                <Son of={javob} />
              </mark>
            ),
          )}
    </p>
  );
}
