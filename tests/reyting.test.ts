import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { newProfile, type Profile } from "@/engine/profile";
import { langs } from "@/lang";
import { emptyLang, type LangProgress } from "@/lang/types";
import { AVATARLAR, engKopYulduz, fanlar, joyMatni, nomniTozala, nomTogri, qatorOf, taklifNom, tartibla, type Qator } from "@/lib/reyting";
import { holati, KALIT, ombor, redis, xotira, type Ombor } from "@/lib/reyting-ombor";
import { bajar, ORALIQ, QATORLAR, SOATIGA, tekshir } from "@/lib/reyting-server";
import { yomonSoz } from "@/lib/reyting-sozlar";
import { topicById, topics } from "@/lib/topics";

const qator = (x: Partial<Qator> = {}): Qator => ({ nom: "Chaqqon", rasm: "🦊", sinf: 3, yulduz: 0, joy: {}, ...x });
const mavzu = (n: number, dars = true) => ({
  lessonDone: dars,
  guided: 3,
  levels: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, { stars: 3, passed: true }])),
  sessions: {},
  seen: [],
});
const bola = (t: Profile["topics"], l: Record<string, Partial<LangProgress>> = {}): Profile => ({
  ...newProfile("p", "Chaqqon", "🦊", 3),
  topics: t,
  langs: Object.fromEntries(Object.entries(l).map(([k, v]) => [k, { ...emptyLang(), ...v }])),
});

/* ---------- Qayerga yetgani ---------- */

test("joyi oddiy so‘z bilan aytiladi, xaritadagi navbatdagi daraja bilan bir xil", () => {
  const q = qatorOf(bola({ sub100: mavzu(10), divrem: mavzu(3) }, { en: { lessons: { tanish: 5, salomlashish: 2 }, tests: { tanish: 9 } }, ru: { lessons: { harflar: 1 } } }), "Chaqqon");
  expect(q.yulduz).toBe(39);
  expect(joyMatni("mat", q.joy.mat)).toBe("3-sinf, Qoldiqli bo‘lish, 4-daraja");
  expect(joyMatni("en", q.joy.en)).toBe("A1, Salomlashish, 3-dars");
  expect(joyMatni("ru", q.joy.ru)).toBe("A1, Harflar oroli, 2-dars");
});

test("faqat ochib ko‘rilgan qiyin mavzu yetilgan joy hisoblanmaydi", () => {
  expect(qatorOf(bola({ sub100: mavzu(2), negadd: mavzu(0) }), "a").joy.mat).toMatchObject({ mavzu: "sub100", otgan: 2 });
  expect(qatorOf(bola({ sub100: mavzu(0) }), "a").joy.mat).toMatchObject({ mavzu: "sub100", otgan: 0 });
  expect(qatorOf(bola({ sub100: mavzu(0, false) }), "a").joy).toEqual({});
});

test("tilda boshlangan dars hisob, takrorlash yoki poyga hisob emas", () => {
  const run = (kind: string) => ({ oila: { kind } }) as unknown as LangProgress["runs"];
  expect(qatorOf(bola({}, { en: { runs: run("dars") } }), "a").joy.en).toEqual({ mavzu: "oila", otgan: 0, tugadi: false });
  for (const k of ["takror", "poyga", "joy"]) expect(qatorOf(bola({}, { en: { lessons: { tanish: 1 }, runs: run(k) } }), "a").joy.en?.mavzu).toBe("tanish");
});

test("tugagan mavzu, katta sinov, boshlanmagan va notanish mavzu", () => {
  const en = langs.find((l) => l.code === "en")!;
  const t = en.topic("oila")!;
  expect(joyMatni("mat", { mavzu: "divrem", otgan: 10, tugadi: true })).toBe("3-sinf, Qoldiqli bo‘lish, to‘liq o‘tildi");
  expect(joyMatni("en", { mavzu: "oila", otgan: t.lessons.length, tugadi: false })).toBe(`${t.level}, ${t.title}, katta sinov`);
  expect(joyMatni("en", undefined)).toBe("hali boshlanmagan");
  expect(joyMatni("mat", { mavzu: "hali-yoq", otgan: 1, tugadi: false })).toBe("yangi mavzuda");
});

test("hozir bor har bir mavzu uchun matn chiqadi va server uni qabul qiladi", () => {
  for (const [fan, list] of [["mat", topics], ...langs.map((l) => [l.code, l.topics] as const)] as const)
    for (const t of list) {
      const j = { mavzu: t.id, otgan: 1, tugadi: false };
      expect(joyMatni(fan, j)).not.toMatch(/undefined|NaN|[!?.],/);
      expect(tekshir(qator({ joy: { [fan]: j } })), `${fan}/${t.id}`).toBeTypeOf("object");
    }
});

test("profildan faqat kerakli maydonlar olinadi", () => {
  const p = { ...bola({ sub100: mavzu(1) }), coins: 500, mistakes: { "sub100/x": { count: 4, day: 1 } } };
  const q = qatorOf(p, "Yulduzcha");
  expect(Object.keys(q).sort()).toEqual(["joy", "nom", "rasm", "sinf", "yulduz"]);
  expect(JSON.stringify(q)).not.toMatch(/Chaqqon|mistakes|500/);
  expect(tekshir(q)).toEqual(q);
  expect(qatorOf({ ...p, avatar: "👽" }, "a").rasm).toBe(AVATARLAR[0][0]);
});

/* ---------- O‘rinlar ---------- */

test("teng yulduzlilar bitta o‘rinda, yulduzi yo‘q bola ro‘yxatda yo‘q", () => {
  const saf = tartibla([qator({ nom: "Dono", yulduz: 5 }), qator({ nom: "Bahor", yulduz: 9 }), qator({ nom: "Nol" }), qator({ nom: "Anor", yulduz: 9 }), qator({ nom: "Gul", yulduz: 1 })]);
  expect(saf.map((q) => [q.orin, q.nom])).toEqual([[1, "Anor"], [1, "Bahor"], [3, "Dono"], [4, "Gul"]]);
});

test("faqat til o‘rganayotgan bola ham ro‘yxatda, shunchaki boshlagani esa yo‘q", () => {
  const til = (otgan: number) => ({ en: { mavzu: "oila", otgan, tugadi: false } });
  expect(tartibla([qator({ nom: "Til", joy: til(1) }), qator({ nom: "Endi", joy: til(0) }), qator({ nom: "Dono", yulduz: 2 })]).map((q) => q.nom)).toEqual(["Dono", "Til"]);
});

/* ---------- Taxallus ---------- */

test("taxallus: bitta so‘z, faqat harf", () => {
  for (const n of ["Chaqqon", "Ali", "O'g'iloy", "Oʻgʻiloy", "O`g`iloy", "Ma’mura", "Лайло", "Ғайрат", "Şirin"]) expect(nomTogri(nomniTozala(n)), n).toBe(true);
  expect(nomniTozala(" O'g`iloy ")).toBe("O‘g‘iloy");
  expect(nomniTozala("Ma'mura")).toBe("Ma’mura");
  for (const n of ["", "A", "Ali Valiyev", "Ali2", "Ali.uz", "www", "901234567", "Ali@", "🦊🦊", "<b>ali", "a".repeat(15), "‘’‘’", "Али\u202Eab", "עלי"].filter((x) => x !== "www"))
    expect(nomTogri(nomniTozala(n)), n).toBe(false);
});

test("profil nomi ikki so‘z bo‘lsa, familiya bo‘lishi mumkin: bola o‘zi yozadi", () => {
  expect(taklifNom("Chaqqon")).toBe("Chaqqon");
  expect(taklifNom("Karimov Anvar")).toBe("");
  expect(taklifNom("Ali 7")).toBe("");
});

test("so‘kinish o‘tmaydi: lotin, kirill, takror harf, belgi", () => {
  for (const n of ["jalab", "ЖАЛАБ", "qo‘toq", "Қўтоқ", "Ko‘t", "Jaalaab", "xuy", "Хуйло", "naxuy", "Сука", "suka", "blyat", "Блядь", "pidor", "Пидарас", "далбаёб", "Dalbayob", "ебать", "ahmoq", "Axmoq", "tentak", "fuck", "Fuuck", "shit", "bitch", "nigger", "sikaman", "haromi", "Gandon", "Дебил"])
    expect(yomonSoz(nomniTozala(n)), n).toBe(true);
});

test("oddiy ismlar va taxalluslar xato bilan to‘silmaydi", () => {
  const ismlar =
    "Ali Vali Laylo Anvar Samandar Sikandar Iskandar Kotiba Kotib Jamila Jalol Jaloliddin Jasur Shuhrat Suhrob Muhiddin Muhammad Ruhshona Nigora Nigar Nigina Nazira Ebadulla Ibodat Ibrohim Amina Amin Amir Amira Omina Umida Humoyun Hulkar Husan Husniya Hurshida Xurshid Xurshida Diyor Dilnoza Dildora Damir Daler Daniyor Doniyor Maftuna Madina Malika Mohinur Mahliyo Mardon Otabek Oybek Oysha Odina Ozoda Ohista Pahlavon Parizod Pari Qobil Qodir Qunduz Rano Ravshan Rustam Sardor Sarvinoz Sevara Sevinch Shahzod Shahlo Shohruh Shoira Sitora Sherzod Shirin Sulton Tohir Temur Timur Ulugbek Umar Yoqub Yusuf Yulduz Zebo Zebiniso Zarina Zafar Ziyoda Zilola Zulfiya Zuhra Bobur Bahodir Barno Behruz Bekzod Bilol Botir Eldor Elyor Farhod Farangiz Feruza Fotima Gulnoza Gulchehra Hasan Hamid Habiba Hilola Islom Isroil Kamola Kamron Komil Lola Lobar Анна Мадина Тимур Саша Маша Лайло Умид Шахзод Дима Настя Хуршид Шуҳрат Каролина Eva Emma Sonya Artur Marat Ruslan Chaqqon Botir Sehrli Yulduzcha Momiq Zukko Bilimdon Qahramon Quyoncha Sher Yo‘lbars Lochin Chaqmoq Shamol Quyosh Oydin Kapalak Asalari Raketa Kosmos Skay Panda Tulki Delfin Robot Mushuk Katta Kotleta Sariq Kok Moviy".split(" ");
  expect(ismlar.filter((n) => yomonSoz(nomniTozala(n)))).toEqual([]);
});

/* ---------- Tekshirish ---------- */

test("chegaradan chiqqan, notanish yoki ortiqcha narsa o‘tmaydi", () => {
  const ok = qator({ yulduz: 12, joy: { mat: { mavzu: "divrem", otgan: 3, tugadi: false } } });
  expect(tekshir({ ...ok, telefon: "901234567", familiya: "X" })).toEqual(ok);
  for (const x of [
    null, [], "x", { ...ok, nom: 5 }, { ...ok, rasm: "👽" }, { ...ok, rasm: "https://a.b/c.png" }, { ...ok, sinf: 0 }, { ...ok, sinf: 10 }, { ...ok, sinf: "3" },
    { ...ok, yulduz: -1 }, { ...ok, yulduz: 1.5 }, { ...ok, yulduz: engKopYulduz + 1 }, { ...ok, yulduz: NaN }, { ...ok, joy: undefined }, { ...ok, joy: [] }, { ...ok, joy: { fizika: ok.joy.mat } },
    { ...ok, joy: { mat: { mavzu: "yoq", otgan: 1, tugadi: false } } }, { ...ok, joy: { mat: { mavzu: "divrem", otgan: 11, tugadi: false } } },
    { ...ok, joy: { mat: { mavzu: "__proto__", otgan: 0, tugadi: false } } }, { ...ok, joy: { mat: { mavzu: "divrem", otgan: 3 } } }, { ...ok, joy: { en: { mavzu: "oila", otgan: 99, tugadi: false } } },
  ])
    expect(tekshir(x), JSON.stringify(x)).toBe("xato");
  expect(tekshir({ ...ok, nom: "Ali Valiyev" })).toBe("nom");
  expect(tekshir({ ...ok, nom: "Сука" })).toBe("soz");
  expect(engKopYulduz).toBe(topics.length * 30);
  expect(topicById("divrem")).toBeDefined();
  expect(fanlar.map((f) => f.kod)).toEqual(["mat", ...langs.map((l) => l.code)]);
});

/* ---------- Server ---------- */

const raqam = (n: number) => n.toString(16).padStart(32, "0");
const kalit = (n: number) => (n + 1).toString(16).padStart(64, "a");
const sorov = (method: string, n: number, tana?: unknown, k = kalit(n)) =>
  new Request("http://x/api/reyting", { method, headers: { Authorization: `Bearer ${raqam(n)}.${k}` }, body: tana === undefined ? undefined : typeof tana === "string" ? tana : JSON.stringify(tana) });
const T = 1_800_000_000_000;
let baza: Map<string, string>;
let o: Ombor;
const qil = async (method: string, n: number, tana?: unknown, hozir = T, k?: string) => {
  const r = await bajar(o, sorov(method, n, tana, k), hozir);
  return { status: r.status, ...((await r.json()) as { xato?: string; qatorlar?: (Qator & { men?: boolean })[] }) };
};
beforeEach(() => {
  baza = new Map();
  o = xotira(baza);
});
afterEach(() => vi.restoreAllMocks());

test("qo‘shiladi, ko‘radi, yangilaydi, chiqadi", async () => {
  expect(await qil("POST", 1, qator({ yulduz: 5 }))).toEqual({ status: 201 });
  expect(await qil("POST", 2, qator({ nom: "Dono", yulduz: 8 }))).toEqual({ status: 201 });
  expect((await qil("GET", 1)).qatorlar).toEqual([{ ...qator({ yulduz: 5 }), men: true }, qator({ nom: "Dono", yulduz: 8 })]);
  expect(await qil("PUT", 1, qator({ yulduz: 6 }), T + ORALIQ)).toEqual({ status: 200 });
  expect((await qil("GET", 2)).qatorlar?.map((q) => q.yulduz)).toEqual([6, 8]);
  expect(await qil("DELETE", 1)).toEqual({ status: 200 });
  expect(baza.size).toBe(1);
  expect(await qil("DELETE", 1)).toEqual({ status: 200 });
  // O‘chirilgan qator jimgina qaytib kelmaydi
  expect(await qil("PUT", 1, qator(), T + 60_000)).toEqual({ status: 404, xato: "yoq" });
  expect(baza.size).toBe(1);
});

test("kalitsiz yoki birovning kaliti bilan hech narsa qilib bo‘lmaydi", async () => {
  await qil("POST", 1, qator({ yulduz: 5 }));
  for (const m of ["GET", "PUT", "POST", "DELETE"]) {
    expect(await qil(m, 1, m === "GET" || m === "DELETE" ? undefined : qator({ nom: "Boshqa" }), T + 60_000, kalit(9)), m).toEqual({ status: 403, xato: "kalit" });
    expect((await bajar(o, new Request("http://x/api/reyting", { method: m, body: m === "POST" ? "{}" : undefined }))).status, m).toBe(403);
  }
  expect((await qil("GET", 7)).status).toBe(404);
  expect(JSON.parse([...baza.values()][0]).nom).toBe("Chaqqon");
});

test("kalit ham, uning izi ham tashqariga chiqmaydi, bazada kalitning o‘zi yo‘q", async () => {
  await qil("POST", 1, qator({ yulduz: 5 }));
  await qil("POST", 2, qator({ nom: "Dono", yulduz: 8 }));
  const javob = JSON.stringify(await qil("GET", 2));
  const { iz } = JSON.parse(baza.get(raqam(1))!);
  expect(iz).toMatch(/^[0-9a-f]{64}$/);
  for (const x of [kalit(1), kalit(2), iz, raqam(1), raqam(2), "vaqt", "qoshildi"]) expect(javob).not.toContain(x);
  expect([...baza.values()].join()).not.toContain(kalit(1));
  expect(Object.keys(JSON.parse(baza.get(raqam(1))!)).sort()).toEqual(["iz", "joy", "nom", "qoshildi", "rasm", "sinf", "vaqt", "yulduz"]);
});

test("yulduzsiz bola ro‘yxatni ko‘radi, uni boshqalar ko‘rmaydi", async () => {
  await qil("POST", 1, qator({ nom: "Kuzatuvchi" }));
  await qil("POST", 2, qator({ nom: "Dono", yulduz: 8 }));
  expect((await qil("GET", 2)).qatorlar?.map((q) => q.nom)).toEqual(["Dono"]);
  expect((await qil("GET", 1)).qatorlar?.map((q) => q.nom)).toEqual(["Kuzatuvchi", "Dono"]);
});

test("juda tez yozilmaydi", async () => {
  await qil("POST", 1, qator());
  expect(await qil("PUT", 1, qator({ yulduz: 3 }), T + ORALIQ - 1)).toEqual({ status: 429, xato: "tez" });
  expect(await qil("POST", 1, qator({ yulduz: 3 }), T + 10)).toEqual({ status: 429, xato: "tez" });
  expect((await qil("PUT", 1, qator({ yulduz: 3 }), T + ORALIQ)).status).toBe(200);
});

test("qatorlar soni va bir soatda qo‘shiladiganlar cheklangan", async () => {
  let vaqt = T;
  let n = 0;
  for (; n < SOATIGA; n++) expect((await qil("POST", n, qator(), vaqt)).status).toBe(201);
  expect(await qil("POST", n, qator(), vaqt)).toEqual({ status: 409, xato: "tola" });
  vaqt += 3_600_000;
  for (; n < QATORLAR; n++) expect((await qil("POST", n, qator(), (vaqt += 120_000))).status).toBe(201);
  expect(await qil("POST", n, qator(), vaqt + 9e6)).toEqual({ status: 409, xato: "tola" });
  // Bor bola yangilanaveradi
  expect((await qil("PUT", 0, qator({ yulduz: 1 }), vaqt + 9e6)).status).toBe(200);
});

test("katta, buzuq yoki bo‘sh tana o‘tmaydi", async () => {
  for (const tana of ["", "{", "x".repeat(5000), JSON.stringify({ ...qator(), izoh: "a".repeat(3000) })]) expect(await qil("POST", 1, tana), tana.slice(0, 9)).toEqual({ status: 400, xato: "xato" });
  expect(baza.size).toBe(0);
});

test("yomon so‘z: yangi qator ochilmaydi, keyin taqiqlangan nom ro‘yxatda ko‘rinmaydi va yangilanganda o‘chadi", async () => {
  expect(await qil("POST", 1, qator({ nom: "Suka" }))).toEqual({ status: 422, xato: "soz" });
  await qil("POST", 1, qator({ yulduz: 5 }));
  await qil("POST", 2, qator({ nom: "Dono", yulduz: 8 }));
  baza.set(raqam(1), baza.get(raqam(1))!.replace("Chaqqon", "Suka"));
  expect((await qil("GET", 2)).qatorlar?.map((q) => q.nom)).toEqual(["Dono"]);
  expect((await qil("PUT", 1, qator({ nom: "Suka" }), T + 60_000)).xato).toBe("soz");
  expect(baza.has(raqam(1))).toBe(false);
});

test("bazada qo‘lda buzilgan qator ro‘yxatni to‘xtatib qo‘ymaydi", async () => {
  await qil("POST", 1, qator({ yulduz: 5 }));
  for (const [i, x] of ["{", "null", "5", "{}", '{"nom":1}'].entries()) baza.set(raqam(50 + i), x);
  expect((await qil("GET", 1)).qatorlar).toHaveLength(1);
  expect((await qil("PUT", 50, qator())).xato).toBe("yoq");
});

test("baza yo‘q yoki yiqilgan bo‘lsa 503, sabab tashqariga chiqmaydi", async () => {
  const jurnal = vi.spyOn(console, "error").mockImplementation(() => {});
  expect((await bajar(null, sorov("GET", 1))).status).toBe(503);
  o = { ...o, bitta: async () => Promise.reject(new Error("Redis HGET: 401")) };
  expect(await qil("PUT", 1, qator())).toEqual({ status: 503, xato: "ochiq" });
  expect(jurnal.mock.calls.join()).not.toMatch(/Bearer|aaaa/);
});

/* ---------- Baza ---------- */

const YOQ = { NEXT_PUBLIC_REYTING: "1" };
test("reyting faqat baza o‘zgaruvchilari bilan yoqiladi", () => {
  expect(ombor({})).toBeNull();
  // To‘xtatilgan: baza ulangan bo‘lsa ham ishlamaydi
  expect(ombor({ KV_REST_API_URL: "https://x", KV_REST_API_TOKEN: "t" })).toBeNull();
  expect(ombor({ ...YOQ, KV_REST_API_URL: "https://x" })).toBeNull();
  expect(ombor({ ...YOQ, KV_REST_API_URL: "https://x", KV_REST_API_TOKEN: "t" })).not.toBeNull();
  expect(ombor({ ...YOQ, UPSTASH_REDIS_REST_URL: "https://x", UPSTASH_REDIS_REST_TOKEN: "t" })).not.toBeNull();
});

test("xotiradagi baza tayyor saytda hech qachon ishlamaydi", () => {
  expect(ombor({ ...YOQ, REYTING_XOTIRA: "1", NODE_ENV: "development" })).not.toBeNull();
  expect(ombor({ ...YOQ, NODE_ENV: "development" })).toBeNull();
  expect(ombor({ ...YOQ, REYTING_XOTIRA: "1", NODE_ENV: "production" })).toBeNull();
  expect(ombor({ ...YOQ, REYTING_XOTIRA: "1", NODE_ENV: "development", VERCEL: "1" })).toBeNull();
});

test("Redis buyruqlari REST ko‘rinishida ketadi", async () => {
  const javoblar: unknown[] = [null, ["a", "1", "b", "2"], 1, 0, 1];
  const f = vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json({ result: javoblar.shift() }));
  const r = redis("https://baza.test", "sir");
  expect(await r.bitta("a")).toBeNull();
  expect(await r.hamma()).toEqual({ a: "1", b: "2" });
  expect(await r.qosh("a", "q")).toBe(true);
  expect(await r.almashtir("a", "q")).toBe(false);
  await r.ochir("a");
  const [manzil, sozlama] = f.mock.calls[0] as [string, RequestInit];
  expect(manzil).toBe("https://baza.test");
  expect(sozlama).toMatchObject({ method: "POST", cache: "no-store", headers: { Authorization: "Bearer sir" } });
  expect(f.mock.calls.map((c) => JSON.parse(String((c[1] as RequestInit).body)))).toEqual([
    ["HGET", KALIT, "a"], ["HGETALL", KALIT], ["HSETNX", KALIT, "a", "q"], ["EVAL", expect.stringContaining("HEXISTS"), 1, KALIT, "a", "q"], ["HDEL", KALIT, "a"],
  ]);
  f.mockImplementation(async () => Response.json({ error: "ERR max requests limit exceeded" }, { status: 400 }));
  await expect(r.bitta("a")).rejects.toThrow("Redis HGET: 400");
});

test("sozlamasi bor, lekin javob bermaydigan baza: reyting o‘chiq turadi", async () => {
  const buzuq = (e: Error) => ({ ...xotira(), bitta: () => Promise.reject(e) });
  expect(await holati(null)).toEqual({ bor: false });
  expect(await holati(xotira())).toEqual({ bor: true });
  expect(await holati(buzuq(new Error("Redis HGET: 401")))).toEqual({ bor: false, sabab: "baza-401" });
  expect(await holati(buzuq(new TypeError("https://maxfiy.example ochilmadi")))).toEqual({ bor: false, sabab: "aloqa" });
});
