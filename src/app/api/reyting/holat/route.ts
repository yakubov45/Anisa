import { holati } from "@/lib/reyting-ombor";

/** Reyting ishlayaptimi. Baza ulanib, javob bergan zahoti o‘zi yoqiladi */
export const dynamic = "force-dynamic";
export const GET = async () => Response.json(await holati(), { headers: { "Cache-Control": "no-store" } });
