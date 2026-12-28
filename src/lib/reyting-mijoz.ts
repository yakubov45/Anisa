"use client";
/** Reytingning brauzerdagi qismi: ulanganmi, qo‘shilish, chiqish va o‘zgarishni jimgina yuborish. */
import { useSyncExternalStore } from "react";
import type { Profile } from "@/engine/profile";
import { nomniTozala, qatorOf, REYTING_YOQ, type Azo, type Qator, type RoyxatQatori } from "./reyting";
import type { XatoKodi } from "./reyting-server";
import { load } from "./storage";
import { actions, kuzat } from "./store";

const YOL = "/api/reyting";
/** Ko‘pi bilan daqiqada bir marta yuboriladi */
const ORALIQ = 60_000;
/** Sahifa yopilayotganda oxirgi natija shuncha vaqtdan keyin ham ketadi */
const YOPILISH = 20_000;
/** Javobdan keyin darrov emas: mashq sekinlashmaydi */
const KECHIKISH = 3_000;
const ENG_UZOQ = 600_000;

/* ---------- Qurilmadagi yordamchi yozuv: o‘yin saqlanadigan joyga tegmaydi ---------- */

const KALIT = "momiq-reyting";
interface Yozuv {
  bor: boolean;
  /** Qator raqami -> oxirgi yuborilgani */
  yuborildi: Record<string, { vaqt: number; tana: string }>;
  /** Profil -> javobi kelmay qolgan qo‘shilish: qayta bosilganda ikkinchi qator ochilmaydi */
  kutmoqda: Record<string, Pick<Azo, "id" | "kalit">>;
}
let yozuv: Yozuv | null = null;
function oqi(): Yozuv {
  if (!yozuv) {
    yozuv = { bor: false, yuborildi: {}, kutmoqda: {} };
    try {
      yozuv = { ...yozuv, ...JSON.parse(localStorage.getItem(KALIT) ?? "{}") } as Yozuv;
    } catch {}
  }
  return yozuv;
}
function saqla(patch: Partial<Yozuv>) {
  yozuv = { ...oqi(), ...patch };
  try {
    localStorage.setItem(KALIT, JSON.stringify(yozuv));
  } catch {}
}

/* ---------- Server ---------- */

/** aloqa: internet yo‘q yoki server javob bermadi */
export type Xato = XatoKodi | "aloqa";
type Javob = { xato?: Xato; qatorlar?: RoyxatQatori[] };

async function sorov(method: string, k: Pick<Azo, "id" | "kalit">, tana?: string, keepalive = false): Promise<Javob> {
  try {
    const r = await fetch(YOL, {
      method,
      headers: { Authorization: `Bearer ${k.id}.${k.kalit}`, ...(tana && { "Content-Type": "application/json" }) },
      body: tana,
      cache: "no-store",
      keepalive,
      signal: AbortSignal.timeout?.(10_000),
    });
    const j = (await r.json()) as Javob;
    return r.ok ? j : { xato: j.xato ?? "aloqa" };
  } catch {
    return { xato: "aloqa" };
  }
}

/* ---------- Ulanganmi ---------- */

const kuzatuvchilar = new Set<() => void>();
const obuna = (cb: () => void) => {
  kuzatuvchilar.add(cb);
  return () => void kuzatuvchilar.delete(cb);
};
/** Oxirgi javob eslab qolinadi: xarita ochilganda menyu sakramaydi */
export const useReytingBor = () => useSyncExternalStore(obuna, () => REYTING_YOQ && oqi().bor, () => false);

async function borligi() {
  try {
    const { bor } = (await (await fetch(`${YOL}/holat`)).json()) as { bor: boolean };
    if (bor === oqi().bor) return;
    saqla({ bor });
    kuzatuvchilar.forEach((f) => f());
  } catch {}
}

/* ---------- Bolaning amallari ---------- */

const tasodif = (bayt: number) => Array.from(crypto.getRandomValues(new Uint8Array(bayt)), (b) => b.toString(16).padStart(2, "0")).join("");
const tanasi = (p: Profile, nom: string) => JSON.stringify(qatorOf(p, nom));

/** Bola "Qo‘shilaman" degandan keyingina chaqiriladi */
export async function qoshil(p: Profile, taxallus: string): Promise<Xato | undefined> {
  const nom = nomniTozala(taxallus);
  const kalitlar = oqi().kutmoqda[p.id] ?? { id: tasodif(16), kalit: tasodif(32) };
  saqla({ kutmoqda: { ...oqi().kutmoqda, [p.id]: kalitlar } });
  const tana = tanasi(p, nom);
  const { xato } = await sorov("POST", kalitlar, tana);
  // "tez": oldingi urinish yetib borgan ekan, faqat javobi kelmagan
  if (xato && xato !== "tez") return xato;
  const { [p.id]: _, ...kutmoqda } = oqi().kutmoqda;
  saqla({ kutmoqda, yuborildi: { ...oqi().yuborildi, [kalitlar.id]: { vaqt: Date.now(), tana: xato ? "" : tana } } });
  actions.setReyting(p.id, { rozi: true, ...kalitlar, nom });
}

/** Qator serverdan o‘chgandagina "chiqdi" deymiz */
export async function chiq(profil: string, azo: Azo): Promise<boolean> {
  const { xato } = await sorov("DELETE", azo);
  if (xato) return false;
  const { [azo.id]: _, ...yuborildi } = oqi().yuborildi;
  saqla({ yuborildi });
  actions.setReyting(profil, { rozi: false });
  return true;
}

/** Qator serverda yo‘q yoki taxallus endi to‘g‘ri kelmaydi: boladan qaytadan so‘raladi */
const qaytaSora = (xato?: Xato) => xato === "yoq" || xato === "kalit" || xato === "nom" || xato === "soz";
function unut(profil: string, azo: Azo) {
  const r = load().profiles.find((p) => p.id === profil)?.reyting;
  if (r?.rozi && r.id === azo.id) actions.setReyting(profil, undefined);
}

export async function royxatniOl(profil: string, azo: Azo): Promise<RoyxatQatori[] | null> {
  const j = await sorov("GET", azo);
  if (qaytaSora(j.xato)) unut(profil, azo);
  return j.qatorlar ?? null;
}

/* ---------- Jimgina yuborish ---------- */

/** Sayt ochilganda va yutuq o‘zgarganda bolaning qatorini yangilaydi. Javobi hech qayerda kutilmaydi */
export function reytingniKuzat(): () => void {
  if (!REYTING_YOQ) return () => {};
  let taymer: ReturnType<typeof setTimeout> | undefined;
  let oraliq = ORALIQ;
  let urinish = 0;
  let band = false;
  let tamom = false;
  /** Shu ochilishda yuborilganlari */
  const ochilishda = new Set<string>();

  /** Navbatdagi qator: yutug‘i o‘zgargan yoki sayt endi ochilgan. Bitta qurilmada bir necha bola bo‘lishi mumkin */
  const navbatdagi = () => {
    const { profiles, activeId } = load();
    for (const p of profiles) {
      if (!p.reyting?.rozi) continue;
      const tana = tanasi(p, p.reyting.nom);
      if (oqi().yuborildi[p.reyting.id]?.tana !== tana || (p.id === activeId && !ochilishda.has(p.reyting.id))) return { profil: p.id, azo: p.reyting, tana };
    }
  };
  const oxirgi = () => Math.min(Date.now(), Math.max(urinish, ...Object.values(oqi().yuborildi).map((y) => y.vaqt)));

  function rejala() {
    if (taymer || band || tamom || !oqi().bor || !load().profiles.some((p) => p.reyting?.rozi)) return;
    taymer = setTimeout(() => void yubor(), Math.max(KECHIKISH, oxirgi() + oraliq - Date.now()));
  }

  async function yubor(yopilmoqda = false) {
    clearTimeout(taymer);
    taymer = undefined;
    const q = navbatdagi();
    if (!q || band) return;
    band = true;
    urinish = Date.now();
    const { xato } = await sorov("PUT", q.azo, q.tana, yopilmoqda);
    band = false;
    if (!xato) {
      saqla({ yuborildi: { ...oqi().yuborildi, [q.azo.id]: { vaqt: Date.now(), tana: q.tana } } });
      ochilishda.add(q.azo.id);
      oraliq = ORALIQ;
    } else if (qaytaSora(xato)) unut(q.profil, q.azo);
    // Aloqa yo‘q: keyinroq, har safar kamroq urinib ko‘ramiz
    else oraliq = Math.min(oraliq * 2, ENG_UZOQ);
    if (navbatdagi()) rejala();
  }

  const yashirindi = () => {
    if (document.visibilityState === "hidden" && taymer && Date.now() - oxirgi() >= YOPILISH) void yubor(true);
  };
  const toxtat = kuzat(rejala);
  document.addEventListener("visibilitychange", yashirindi);
  void borligi().then(rejala);
  return () => {
    tamom = true;
    clearTimeout(taymer);
    toxtat();
    document.removeEventListener("visibilitychange", yashirindi);
  };
}
