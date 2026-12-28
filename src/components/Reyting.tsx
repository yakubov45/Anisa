"use client";
/** Reyting sahifasi: kim qayerga yetgan. Ko‘rinishi src/app/reyting/reyting.css da. */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { LEVELS } from "@/engine/problems";
import type { Profile } from "@/engine/profile";
import { fanlar, joyMatni, korinadi, qatorOf, tartibla, type Azo, type RoyxatQatori } from "@/lib/reyting";
import { chiq, royxatniOl } from "@/lib/reyting-mijoz";
import { sinfOroli } from "@/lib/orollar";
import { useProfile } from "@/lib/store";
import { hozirgiSinf, yulduzSoni } from "@/lib/yol";
import { ORQAGA } from "./Ekran";
import { KeyingiIkon, OrolRasm, OrqagaIkon, rasm, Varaq } from "./qismlar";
import { Rasm } from "./Rasm";
import { ReytingTaklif } from "./ReytingTaklif";
import "@/app/reyting/reyting.css";

export function Reyting() {
  const p = useProfile();
  if (!p) return null;
  return (
    <main className="orol-sahifa reyting" data-fon="osmon">
      <div className="orol-tepa tolqin">
        <OrolRasm nom={sinfOroli[hozirgiSinf(p)].rasm}>
          <img className="xarita-qoplon" src={rasm("qoplon-quvonch")} alt="" width={733} height={820} />
        </OrolRasm>
        <div className="orol-tepa-tugmalar">
          <Link href="/" transitionTypes={ORQAGA} className="kichik-tugma bosiladi" aria-label="Xaritaga qaytish">
            <OrqagaIkon />
          </Link>
          <div className="tanga">
            <img src={rasm("yulduz")} alt="Yulduz:" width={28} height={28} />
            <span>{yulduzSoni(p)}</span>
          </div>
        </div>
      </div>
      <div className="orol-varaq">
        <div className="orol-ustun">
          <div className="orol-nom">
            <h1>Reyting</h1>
            <p>Kim qayerga yetdi</p>
          </div>
          {p.reyting?.rozi ? <Royxat key={p.reyting.id} p={p} azo={p.reyting} /> : <Taklif p={p} />}
        </div>
      </div>
    </main>
  );
}

const Taklif = ({ p }: { p: Profile }) => (
  <section className="mavzu-karta">
    {p.reyting ? <Kirmagan p={p} /> : <ReytingTaklif key={p.id} p={p} />}
  </section>
);

/** "Kerak emas" degan bola ham fikrini o‘zgartirishi mumkin, lekin o‘zimiz qayta so‘ramaymiz */
function Kirmagan({ p }: { p: Profile }) {
  const [ochiq, setOchiq] = useState(false);
  if (ochiq) return <ReytingTaklif p={p} javob={() => setOchiq(false)} />;
  return (
    <>
      <p className="mavzu-izoh">Sen reytingda yo‘qsan, seni boshqa bolalar ko‘rmaydi. Ro‘yxatni faqat qo‘shilganlar ko‘radi.</p>
      <button type="button" className="tugma" onClick={() => setOchiq(true)}>
        Qo‘shilish
      </button>
    </>
  );
}

function Royxat({ p, azo }: { p: Profile; azo: Azo }) {
  const [qatorlar, setQatorlar] = useState<RoyxatQatori[]>();
  const [xato, setXato] = useState(false);

  const ol = useCallback(async () => {
    const r = await royxatniOl(p.id, azo);
    if (r) setQatorlar(r);
    setXato(!r);
  }, [p.id, azo]);

  // Sahifaga qaytilganda ham yangilanadi
  useEffect(() => {
    void ol();
    const korindi = () => document.visibilityState === "visible" && void ol();
    document.addEventListener("visibilitychange", korindi);
    return () => document.removeEventListener("visibilitychange", korindi);
  }, [ol]);

  if (!qatorlar)
    return (
      <section className="mavzu-karta" aria-busy={!xato}>
        <p className="mavzu-izoh" role="status">
          {xato ? "Ro‘yxat ochilmadi. Internet yo‘qqa o‘xshaydi, yulduzlaring esa joyida turibdi." : "Ro‘yxat ochilyapti."}
        </p>
        {xato && (
          <button type="button" className="tugma" onClick={() => void ol()}>
            Yana ochib ko‘rish
          </button>
        )}
      </section>
    );

  // O‘z qatori shu qurilmadan olinadi: hozirgina olingan yulduz ham hisobga kiradi
  const saf = tartibla(qatorlar.map((q) => (q.men ? { ...qatorOf(p, azo.nom), men: true } : q)));
  return (
    <>
      <p className="eslatma" data-xulosa>
        {xulosa(p, saf)}
      </p>
      <ol className="reyting-royxat">
        {saf.map((q, i) => (
          <Bola key={i} q={q} />
        ))}
      </ol>
      <Chiqish p={p} azo={azo} />
    </>
  );
}

type Saf = ReturnType<typeof tartibla<RoyxatQatori>>;

/** Bitta mavzuda olsa bo‘ladigan yulduz. Bundan uzoqdagi o‘rin aytilmaydi: katta son umidni so‘ndiradi */
const YAQIN = LEVELS * 3;

/** Hech kim bilan solishtirib kamsitmaydi: faqat navbatdagi qadamni aytadi */
function xulosa(p: Profile, saf: Saf) {
  if (!korinadi(qatorOf(p, ""))) return "Sen ro‘yxatda hali ko‘rinmaysan. Bitta daraja yoki til darsini tugatsang, shu yerga chiqasan.";
  const men = saf.find((q) => q.men);
  if (!men) return "";
  if (men.orin === 1) return "Sen 1-o‘rindasan. Barakalla!";
  const oldingi = saf.filter((q) => q.yulduz > men.yulduz).at(-1)!;
  const yana = oldingi.yulduz - men.yulduz;
  return `Sen ${men.orin}-o‘rindasan. ${yana <= YAQIN ? `Yana ${yana} ta yulduz olsang, ${oldingi.orin}-o‘ringa chiqasan.` : "Har yangi yulduz seni oldinga olib boradi."}`;
}

/** "4-daraja" chiziqchadan ikkiga bo‘linib, keyingi qatorga tushmaydi */
const Butun = ({ matn }: { matn: string }) =>
  matn.split(/(\S*\d-\S+)/).map((x, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {x}
      </span>
    ) : (
      x
    ),
  );

const Bola = ({ q }: { q: Saf[number] }) => (
  <li className="reyting-qator" data-men={q.men ? "" : undefined}>
    <div className="reyting-bosh">
      <span className="reyting-orin" data-oldingi={q.orin <= 3 ? "" : undefined} role="img" aria-label={`${q.orin}-o‘rin`}>
        {q.orin}
      </span>
      <span className="reyting-yuz" aria-hidden>
        <Rasm of={q.rasm} />
      </span>
      <span className="reyting-nom" data-uzun={q.nom.length > 10 ? "" : undefined}>
        <b>{q.nom}</b>
        {q.sinf}-sinf{q.men && ", bu sen"}
      </span>
      <span className="reyting-yulduz">
        <img src={rasm("yulduz")} alt="Yulduz:" width={24} height={24} />
        {q.yulduz}
      </span>
    </div>
    <ul className="reyting-joy">
      {fanlar.map((f) => (
        <li key={f.kod} data-fan={f.kod}>
          <b>{f.nom}:</b> <Butun matn={joyMatni(f.kod, q.joy[f.kod])} />
        </li>
      ))}
    </ul>
  </li>
);

function Chiqish({ p, azo }: { p: Profile; azo: Azo }) {
  const [ochiq, setOchiq] = useState(false);
  const [holat, setHolat] = useState<"kutish" | "xato">();
  return (
    <>
      <button type="button" className="mavzu-qator bosiladi reyting-chiqish" onClick={() => setOchiq(true)}>
        <span className="mavzu-nom">
          <b>Reytingdan chiqish</b>
          <span>Qatoring ro‘yxatdan o‘chadi</span>
        </span>
        <KeyingiIkon />
      </button>
      <Varaq ochiq={ochiq} data-reyting-chiqish>
        <div className="reyting-taklif">
          <h2>Reytingdan chiqasanmi?</h2>
          <p>Qatoring ro‘yxatdan o‘chadi, uni boshqa hech kim ko‘rmaydi. O‘yindagi yulduz va tangalaring o‘zingda qoladi.</p>
          <p role="status" data-ogoh={holat === "xato" ? "" : undefined}>
            {holat === "xato" && "Hozir o‘chirib bo‘lmadi. Internet bo‘lganda yana bosib ko‘r."}
          </p>
          <div className="reyting-tugmalar">
            <button type="button" className="tugma" onClick={() => (setOchiq(false), setHolat(undefined))}>
              Qolaman
            </button>
            <button
              type="button"
              className="tugma tugma--ikkinchi"
              aria-disabled={holat === "kutish"}
              onClick={async () => {
                if (holat === "kutish") return;
                setHolat("kutish");
                if (!(await chiq(p.id, azo))) setHolat("xato");
              }}
            >
              Chiqaman
            </button>
          </div>
        </div>
      </Varaq>
    </>
  );
}
