"use client";
/** Bosh sahifa: fanlar xaritasi. Namuna: dizayn/html/Main.html, XaritaTelefon.html; ko‘rinishi src/app/xarita.css da. */
import Link from "next/link";
import type { CSSProperties } from "react";
import { langs } from "@/lang";
import { sinfOroli, tilOroli, type Joy } from "@/lib/orollar";
import { useProfile } from "@/lib/store";
import { grades } from "@/lib/topics";
import { hozirgiMavzu, hozirgiSinf, yol, yulduzSoni } from "@/lib/yol";
import { OrolRasm, QulfIkon, rasm, Tanga } from "./qismlar";
import { ReytingMenyu } from "./ReytingMenyu";
import { ReytingChaqiriq } from "./ReytingTaklif";

/** Kompyuterdagi yo‘l: 1–2–3–4–5-sinf (Main.html) */
const YOL = "M250 640C300 560 330 520 400 470M660 330C720 250 730 230 790 210M960 330C1000 380 1000 420 985 470M1090 560C1150 520 1180 470 1195 420";

/** Telefonda: tillar matematika ostida yonma-yon, keyin sinflar goh o‘ngda, goh chapda. Birlik namunadagi 1px (eni 390) */
const TIL_JOY: Joy[] = [[10, 0, 172], [208, 30, 172]];
/** Kartadan tillar orasidan o‘tib, birinchi sinf oroligacha */
const TIL_YOL = "M140 6C142 46 198 44 199 92C200 138 191 158 192 198C193 244 134 254 138 298C141 330 166 346 194 350";
const QADAM = 188;
const sinfJoy = (i: number): Joy => [i % 2 ? 6 : 186, i * QADAM, 192];
/** n ta orolni ketma-ket ulaydi */
const sinfYol = (n: number) =>
  Array.from({ length: n - 1 }, (_, i) => {
    const y = i * QADAM + 214;
    return i % 2 ? `M160 ${y}C190 ${y + 8} 204 ${y + 22} 212 ${y + 48}` : `M224 ${y}C196 ${y + 8} 184 ${y + 22} 176 ${y + 48}`;
  }).join("");

const joylar = (kompyuter: Joy, telefon?: Joy) =>
  Object.fromEntries([...["--x", "--y", "--w"].map((k, i) => [k, kompyuter[i]]), ...(telefon ? ["--tx", "--ty", "--tw"].map((k, i) => [k, telefon[i]]) : [])]) as CSSProperties;

export function Xarita() {
  const p = useProfile();
  if (!p) return null;
  const sinf = hozirgiSinf(p);
  const orol = sinfOroli[sinf];
  const mavzu = hozirgiMavzu(p, sinf);
  const { dars, hozir } = yol(p, mavzu);
  const hamma = Object.keys(sinfOroli).map(Number);
  const keyingi = hamma.filter((s) => s > sinf);
  const qolgan = [...keyingi, ...hamma.filter((s) => s < sinf)];
  return (
    <main className="xarita tolqin">
      <header className="xarita-tepa">
        <Link href="/profil" className="oyinchi bosiladi" aria-label={`${p.name}, ${p.grade}-sinf. O‘yinchini almashtirish`}>
          <span className="oyinchi-rasm">
            <img src={rasm("qoplon-bosh")} alt="" width={44} height={41} />
          </span>
          <span className="oyinchi-nom">
            <b>{p.name}</b>
            {p.grade}-sinf
          </span>
        </Link>
        <ReytingMenyu />
        <div className="boylik">
          <div className="tanga">
            <img src={rasm("yulduz")} alt="Yulduz:" width={28} height={28} />
            <span>{yulduzSoni(p)}</span>
          </div>
          <Tanga />
        </div>
      </header>

      <div className="dengiz">
        <svg className="yol yol--kompyuter" viewBox="0 0 1440 800" aria-hidden>
          <path d={YOL} />
        </svg>
        <section className="hozirgi">
          <Link href={`/orol/${sinf}`} data-orol={sinf} className="xarita-orol bosiladi orol" style={joylar(orol.katta)} aria-label={`Matematika, ${sinf}-sinf, ${orol.nom} oroli`}>
            <OrolRasm nom={orol.rasm}>
              <img className="xarita-qoplon" src={rasm("qoplon-salom")} alt="" width={733} height={820} />
            </OrolRasm>
            {/* Til orollari kabi avval fan nomi turadi. Telefonda uni pastdagi karta aytadi */}
            <span className="lavha">
              <b>Matematika</b>
              {sinf}-sinf, {orol.nom}
            </span>
          </Link>
          <div className="davom">
            <div className="davom-matn">
              <p className="davom-chaqiriq">{orol.joyda} ish ko‘p!</p>
              <h2>Matematika</h2>
              <p>{mavzu.title},</p>
              <p>{hozir ? `${sinf}-sinf, ${hozir.nom.toLowerCase()}` : "hammasi o‘tildi!"}</p>
            </div>
            <Link href={hozir?.href ?? `/orol/${sinf}`} data-davom className="tugma tugma--tilla">
              {!hozir ? "O‘ynash" : hozir === dars ? "Boshlash" : "Davom etish"}
            </Link>
          </div>
        </section>

        <section className="tillar">
          <svg className="yol yol--telefon" viewBox="0 0 390 262" preserveAspectRatio="none" aria-hidden>
            <path d={TIL_YOL} />
          </svg>
          {langs.map((l, i) => (
            <Link key={l.code} href={`/til/${l.code}`} data-til={l.code} className="xarita-orol bosiladi orol" style={joylar(tilOroli[l.code].joy, TIL_JOY[i])}>
              <OrolRasm nom={tilOroli[l.code].rasm} />
              <span className="lavha" data-til>
                <b>{l.info.name}</b>
                A1 dan {l.topics.at(-1)!.level} gacha
              </span>
            </Link>
          ))}
        </section>

        <section className="sinflar" style={{ "--boy": (qolgan.length - 1) * QADAM + 197 } as CSSProperties}>
          <svg className="yol yol--telefon" viewBox="0 0 390 100" aria-hidden>
            <path d={sinfYol(keyingi.length)} />
          </svg>
          {qolgan.map((s, i) => {
            const { rasm: r, nom, joy } = sinfOroli[s];
            const style = joylar(joy, sinfJoy(i));
            return grades.includes(s as never) ? (
              <Link key={s} href={`/orol/${s}`} data-orol={s} className="xarita-orol bosiladi orol" style={style}>
                <OrolRasm nom={r} />
                <span className="lavha">
                  <b>{s}-sinf</b>
                  {nom}
                </span>
              </Link>
            ) : (
              // Darsi hali yozilmagan sinf: bosilmaydi va buni yashirmaydi
              <div key={s} className="xarita-orol" style={style} data-yopiq>
                <OrolRasm nom={r} />
                <span className="lavha">
                  <b>
                    <QulfIkon />
                    {s}-sinf
                  </b>
                  Tez orada
                </span>
              </div>
            );
          })}
        </section>
      </div>
      <ReytingChaqiriq p={p} />
    </main>
  );
}
