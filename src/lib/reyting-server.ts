/** Reyting serveri: tekshirish va yozish. Yo‘llari: src/app/api/reyting. IP manzil o‘qilmaydi va yozilmaydi. */
import { createHash, timingSafeEqual } from "node:crypto";
import { AVATARLAR, bosqichlar, engKopYulduz, fanlar, korinadi, nomniTozala, nomTogri, SINFLAR, type Joyi, type Qator, type RoyxatQatori } from "./reyting";
import type { Ombor } from "./reyting-ombor";
import { yomonSoz } from "./reyting-sozlar";

const TANA = 2000;
export const QATORLAR = 200;
/** Bir soatda shuncha bola qo‘shiladi: butun sinf birdan kirsa ham yetadi, ro‘yxatni to‘ldirib tashlab bo‘lmaydi */
export const SOATIGA = 60;
/** Bitta qator bundan tez-tez yozilmaydi (sayt bir daqiqada bir marta yuboradi) */
export const ORALIQ = 15_000;

/** Bazadagi ko‘rinishi. Kalitning o‘zi emas, izi saqlanadi */
interface Saqlangan extends Qator {
  iz: string;
  qoshildi: number;
  vaqt: number;
}
/**
 * ochiq: reyting ulanmagan yoki baza javob bermadi; kalit: qator boshqaniki; yoq: qator o‘chirilgan;
 * nom, soz: taxallus to‘g‘ri kelmaydi; tez: hali erta; tola: joy yo‘q; xato: noto‘g‘ri so‘rov
 */
export type XatoKodi = "ochiq" | "kalit" | "yoq" | "nom" | "soz" | "tez" | "tola" | "xato";

const HOLAT: Record<XatoKodi, number> = { ochiq: 503, kalit: 403, yoq: 404, nom: 422, soz: 422, tez: 429, tola: 409, xato: 400 };
const javob = (status: number, tana: object) => Response.json(tana, { status, headers: { "Cache-Control": "no-store" } });
const rad = (xato: XatoKodi) => javob(HOLAT[xato], { xato });

const izi = (kalit: string) => createHash("sha256").update(kalit).digest("hex");
const oziniki = (s: Saqlangan, kalit: string) => timingSafeEqual(Buffer.from(s.iz, "hex"), Buffer.from(izi(kalit), "hex"));

/** Bazada qo‘lda buzib qo‘yilgan qator qolganlarga xalaqit bermaydi */
function och(q: string | null): Saqlangan | null {
  try {
    const s = JSON.parse(q ?? "null") as Saqlangan | null;
    return s && /^[0-9a-f]{64}$/.test(s.iz) && typeof s.nom === "string" && Number.isInteger(s.yulduz) && obyekt(s.joy) ? s : null;
  } catch {
    return null;
  }
}
const ochHammasi = async (o: Ombor) => Object.entries(await o.hamma()).flatMap(([i, q]) => [och(q)].flatMap((s) => (s ? [[i, s] as const] : [])));

/* ---------- So‘rovni o‘qish ---------- */

/** "Bearer raqam.kalit". Manzilda emas, sarlavhada: manzillar jurnalga yoziladi */
function kim(req: Request) {
  const m = /^Bearer ([0-9a-f]{32})\.([0-9a-f]{64})$/.exec(req.headers.get("authorization") ?? "");
  return m && { id: m[1], kalit: m[2] };
}

/** Katta tana oxirigacha o‘qilmaydi */
async function tanasi(req: Request): Promise<unknown> {
  const oquv = req.body?.getReader();
  if (!oquv) return;
  const bolak: Uint8Array[] = [];
  for (let n = 0; ; ) {
    const { done, value } = await oquv.read();
    if (done) break;
    n += value.length;
    if (n > TANA) return void (await oquv.cancel());
    bolak.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(bolak).toString("utf8"));
  } catch {
    return;
  }
}

const obyekt = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const butun = (x: unknown, dan: number, gacha: number): x is number => Number.isInteger(x) && (x as number) >= dan && (x as number) <= gacha;

function joylar(x: unknown): Record<string, Joyi> | null {
  if (!obyekt(x)) return null;
  const out: Record<string, Joyi> = {};
  for (const [fan, j] of Object.entries(x)) {
    if (!fanlar.some((f) => f.kod === fan) || !obyekt(j) || typeof j.mavzu !== "string" || typeof j.tugadi !== "boolean") return null;
    const soni = bosqichlar(fan, j.mavzu);
    if (soni === undefined || !butun(j.otgan, 0, soni)) return null;
    out[fan] = { mavzu: j.mavzu, otgan: j.otgan, tugadi: j.tugadi };
  }
  return out;
}

/** Faqat tanish maydonlar olinadi, qolgani tashlab yuboriladi */
export function tekshir(x: unknown): Qator | "nom" | "soz" | "xato" {
  if (!obyekt(x) || typeof x.nom !== "string") return "xato";
  const joy = joylar(x.joy);
  if (!joy || !AVATARLAR.some(([a]) => a === x.rasm) || !butun(x.sinf, SINFLAR[0], SINFLAR.at(-1)!) || !butun(x.yulduz, 0, engKopYulduz)) return "xato";
  const nom = nomniTozala(x.nom);
  if (!nomTogri(nom)) return "nom";
  if (yomonSoz(nom)) return "soz";
  return { nom, rasm: x.rasm as string, sinf: x.sinf, yulduz: x.yulduz, joy };
}

/* ---------- Amallar ---------- */

async function royxat(o: Ombor, id: string, kalit: string) {
  const hammasi = await ochHammasi(o);
  const men = hammasi.find(([i]) => i === id)?.[1];
  if (!men) return rad("yoq");
  if (!oziniki(men, kalit)) return rad("kalit");
  const qatorlar = hammasi
    .filter(([i, q]) => i === id || (korinadi(q) && !yomonSoz(q.nom)))
    .map(([i, { nom, rasm, sinf, yulduz, joy }]): RoyxatQatori => ({ nom, rasm, sinf, yulduz, joy, ...(i === id && { men: true }) }));
  return javob(200, { qatorlar });
}

async function yoz(o: Ombor, id: string, kalit: string, req: Request, hozir: number) {
  const bor = och(await o.bitta(id));
  if (bor && !oziniki(bor, kalit)) return rad("kalit");
  if (!bor && req.method === "PUT") return rad("yoq");
  if (bor && hozir - bor.vaqt < ORALIQ) return rad("tez");

  const q = tekshir(await tanasi(req));
  if (typeof q === "string") {
    // Taqiqlangan so‘z keyin qo‘shilgan bo‘lsa, eski qator ham qolmaydi
    if (bor && q === "soz") await o.ochir(id);
    return rad(q);
  }
  const yozuv = JSON.stringify({ ...q, iz: izi(kalit), qoshildi: bor ? bor.qoshildi : hozir, vaqt: hozir } satisfies Saqlangan);
  if (bor) return (await o.almashtir(id, yozuv)) ? javob(200, {}) : rad("yoq");

  const hammasi = await ochHammasi(o);
  if (hammasi.length >= QATORLAR || hammasi.filter(([, x]) => hozir - x.qoshildi < 3_600_000).length >= SOATIGA) return rad("tola");
  return (await o.qosh(id, yozuv)) ? javob(201, {}) : rad("tez");
}

/** GET ro‘yxat, POST qo‘shilish, PUT yangilash, DELETE chiqish. Hammasi faqat o‘z kaliti bilan */
export async function bajar(o: Ombor | null, req: Request, hozir = Date.now()): Promise<Response> {
  if (!o) return rad("ochiq");
  const men = kim(req);
  if (!men) return rad("kalit");
  const { id, kalit } = men;
  try {
    if (req.method === "GET") return await royxat(o, id, kalit);
    if (req.method !== "DELETE") return await yoz(o, id, kalit, req, hozir);
    const q = och(await o.bitta(id));
    if (q && !oziniki(q, kalit)) return rad("kalit");
    if (q) await o.ochir(id);
    return javob(200, {});
  } catch (e) {
    console.error("Reyting bazasi:", e instanceof Error ? e.message : "xato");
    return rad("ochiq");
  }
}
