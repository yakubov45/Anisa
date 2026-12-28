"use client";
/** Orol ekrani: darslar yo‘li. Namuna: dizayn/html/Orol.html; ko‘rinishi src/app/xarita.css da. */
import Link from "next/link";
import type { ReactNode } from "react";
import { LEVELS } from "@/engine/problems";
import { sinfOroli } from "@/lib/orollar";
import { useProfile } from "@/lib/store";
import { topicById, topics } from "@/lib/topics";
import { hozirgiMavzu, yol, type Bekat } from "@/lib/yol";
import { ORQAGA } from "./Ekran";
import { Daraja, MavzuQator, OrolRasm, OrqagaIkon, Tanga } from "./qismlar";

interface SahifaProps {
  rasm: string;
  nom: string;
  izoh: string;
  /** Fan foni: matematika osmon, ingliz tili pushti, rus tili yalpiz */
  fon: "osmon" | "pushti" | "yalpiz";
  children: ReactNode;
}

/** Hamma fanning darslar yo‘li uchun bitta qolip */
export const OrolSahifa = ({ rasm, nom, izoh, fon, children }: SahifaProps) => (
  <main className="orol-sahifa" data-fon={fon}>
    <div className="orol-tepa tolqin">
      <OrolRasm nom={rasm} />
      <div className="orol-tepa-tugmalar">
        <Link href="/" transitionTypes={ORQAGA} className="kichik-tugma bosiladi" aria-label="Xaritaga qaytish">
          <OrqagaIkon />
        </Link>
        <Tanga />
      </div>
    </div>
    <div className="orol-varaq">
      <div className="orol-ustun">
        <div className="orol-nom">
          <h1>{nom}</h1>
          <p>{izoh}</p>
        </div>
        {children}
      </div>
    </div>
  </main>
);

export const MavzuKarta = ({ nom, son, izoh, children }: { nom: string; son: string; izoh?: ReactNode; children: ReactNode }) => (
  <section className="mavzu-karta">
    <header>
      <h2>{nom}</h2>
      <span className="mavzu-son">{son}</span>
    </header>
    {izoh && <p className="mavzu-izoh">{izoh}</p>}
    {children}
  </section>
);

/** Matematika oroli. mavzu berilmasa, bolaning hozirgi mavzusi ochiq turadi */
export function Orol({ sinf, mavzu }: { sinf: number; mavzu?: string }) {
  const p = useProfile();
  if (!p) return null;
  const topic = mavzu ? topicById(mavzu)! : hozirgiMavzu(p, sinf);
  const { dars, birga, darajalar, hozir, otilgan } = yol(p, topic);
  const boshlanish = !dars.otildi || !birga.otildi;
  const { rasm, nom } = sinfOroli[sinf];
  const bekat = (b: Bekat) => (
    <Daraja
      key={b.key}
      href={b.href}
      yozuv={b.yulduz === undefined ? b.nom : Number(b.key)}
      nom={b.nom}
      holat={!b.ochiq ? "yopiq" : b === hozir ? "hozir" : "tugagan"}
      yulduz={b.yulduz}
      belgi={{ "data-bekat": b.key }}
    />
  );
  return (
    <OrolSahifa rasm={rasm} nom={`${sinf}-sinf`} izoh={`${nom} oroli`} fon="osmon">
      <MavzuKarta
        nom={topic.title}
        son={`${otilgan} / ${LEVELS}`}
        izoh={hozir === dars ? "Avval mini-darsdan boshlaymiz." : hozir === birga ? "Endi 3 ta misolni birga yechamiz." : !hozir && "Hamma daraja o‘tildi! Istaganingni qayta o‘yna."}
      >
        {boshlanish && <ul className="darajalar darajalar--bosh">{[dars, birga].map(bekat)}</ul>}
        <ol className="darajalar">{darajalar.map(bekat)}</ol>
      </MavzuKarta>
      {/* Bular o‘tilgach, takrorlash uchun pastda turadi */}
      {!boshlanish && (
        <>
          <MavzuQator href={dars.href} nom={dars.nom} izoh="Qoidani yana bir ko‘ramiz" belgi={{ "data-bekat": dars.key }} />
          <MavzuQator href={birga.href} nom={birga.nom} izoh="3 ta misol, qadam-baqadam" belgi={{ "data-bekat": birga.key }} />
        </>
      )}
      {topics
        .filter((t) => t.grade === sinf && t !== topic)
        .map((t) => (
          <MavzuQator key={t.id} href={`/mavzu/${t.id}`} nom={t.title} izoh={t.sign} son={`${yol(p, t).otilgan} / ${LEVELS}`} belgi={{ "data-mavzu": t.id }} />
        ))}
    </OrolSahifa>
  );
}
