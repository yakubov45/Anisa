import { ombor } from "@/lib/reyting-ombor";

/** Reyting ulanganmi. Baza o‘zgaruvchilari qo‘yilgan zahoti o‘zi yoqiladi */
export const dynamic = "force-dynamic";
export const GET = () => Response.json({ bor: !!ombor() }, { headers: { "Cache-Control": "no-store" } });
