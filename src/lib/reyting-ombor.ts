/** Reyting bazasi: Redis, REST orqali. O‘zgaruvchilari yo‘q bo‘lsa, reyting o‘chiq turadi. Faqat serverda ishlaydi. */

export interface Ombor {
  bitta(id: string): Promise<string | null>;
  hamma(): Promise<Record<string, string>>;
  /** Faqat yangi qator. Bunday raqam bor bo‘lsa, false */
  qosh(id: string, qiymat: string): Promise<boolean>;
  /** Faqat bor qator: hozirgina o‘chirilgani qaytadan paydo bo‘lib qolmaydi */
  almashtir(id: string, qiymat: string): Promise<boolean>;
  ochir(id: string): Promise<void>;
}

/** Bazadagi yagona yozuv: "reyting" nomli hash, har bola bitta maydon */
export const KALIT = "reyting";
const ALMASHTIR = "if redis.call('HEXISTS', KEYS[1], ARGV[1]) == 0 then return 0 end redis.call('HSET', KEYS[1], ARGV[1], ARGV[2]) return 1";

export function redis(url: string, token: string): Ombor {
  async function buyruq(...args: (string | number)[]): Promise<unknown> {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const { result, error } = (await r.json()) as { result?: unknown; error?: string };
    if (!r.ok || error) throw new Error(`Redis ${args[0]}: ${r.status}`);
    return result;
  }
  return {
    bitta: async (id) => (await buyruq("HGET", KALIT, id)) as string | null,
    async hamma() {
      // Javob: [maydon, qiymat, maydon, qiymat...]
      const list = ((await buyruq("HGETALL", KALIT)) ?? []) as string[];
      return Object.fromEntries(list.flatMap((x, i) => (i % 2 ? [] : [[x, list[i + 1]]])));
    },
    qosh: async (id, q) => (await buyruq("HSETNX", KALIT, id, q)) === 1,
    almashtir: async (id, q) => (await buyruq("EVAL", ALMASHTIR, 1, KALIT, id, q)) === 1,
    ochir: async (id) => void (await buyruq("HDEL", KALIT, id)),
  };
}

export function xotira(map = new Map<string, string>()): Ombor {
  return {
    bitta: async (id) => map.get(id) ?? null,
    hamma: async () => Object.fromEntries(map),
    qosh: async (id, q) => !map.has(id) && !!map.set(id, q),
    almashtir: async (id, q) => map.has(id) && !!map.set(id, q),
    ochir: async (id) => void map.delete(id),
  };
}

type Muhit = Record<string, string | undefined>;
const joy = globalThis as { __reyting?: Map<string, string> };

/**
 * Vercel Marketplace KV_... nomlarini qo‘yadi, Upstash saytining o‘zi UPSTASH_... beradi.
 * REYTING_XOTIRA=1 faqat sinov uchun: tayyor saytda va Vercel ichida hech qachon ishlamaydi.
 */
export function ombor(env: Muhit = process.env): Ombor | null {
  if (env.NEXT_PUBLIC_REYTING !== "1") return null;
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return redis(url, token);
  if (env.REYTING_XOTIRA === "1" && env.NODE_ENV !== "production" && !env.VERCEL) return xotira((joy.__reyting ??= new Map()));
  return null;
}

/**
 * Sozlamalar bor-u, baza javob bermasa (o‘chirilgan, kaliti eskirgan), bolaga ishlamaydigan taklif chiqmasin.
 * sabab: egasi uchun qisqa kod, ichida manzil ham, kalit ham yo‘q.
 */
export async function holati(o: Ombor | null = ombor()): Promise<{ bor: boolean; sabab?: string }> {
  if (!o) return { bor: false };
  try {
    await o.bitta("tekshiruv");
    return { bor: true };
  } catch (e) {
    const kod = e instanceof Error ? /^Redis \w+: (\d{3})$/.exec(e.message)?.[1] : undefined;
    return { bor: false, sabab: kod ? `baza-${kod}` : e instanceof Error && e.name === "TimeoutError" ? "vaqt" : "aloqa" };
  }
}
