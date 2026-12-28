// Ro‘yxatlarni o‘zi yig‘adi (dev, build va test oldidan ishlaydi):
//  1) src/topics/*.ts            -> src/topics.generated.ts
//  2) public/audio/*.mp3 fayllar -> src/lib/audio.generated.ts
//  5) public/rasmlar/*.webp      -> src/rasmlar.generated.ts
// Shu sabab yangi mavzu yoki ovoz qo‘shilganda boshqa kodga tegilmaydi.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const put = (file, text) => {
  if (!existsSync(file) || readFileSync(file, "utf8") !== text) writeFileSync(file, text);
};
const head = "// Bu fayl skript bilan yaratiladi (scripts/gen.mjs). Qo‘lda o‘zgartirmang.\n";

const topics = readdirSync("src/topics").filter((f) => f.endsWith(".ts")).map((f) => f.slice(0, -3)).sort();
const id = (f) => "t_" + f.replace(/[^a-z0-9]/gi, "_");
put(
  "src/topics.generated.ts",
  head +
    topics.map((f) => `import ${id(f)} from "./topics/${f}";`).join("\n") +
    `\n\nexport const topicModules = [${topics.map(id).join(", ")}];\n`,
);

const clips = existsSync("public/audio")
  ? readdirSync("public/audio").filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4)).sort()
  : [];
put("src/lib/audio.generated.ts", head + `export const audioClips: string[] = ${JSON.stringify(clips, null, 2)};\n`);

// 3) src/content/<til>/*.json -> src/content.generated.ts
const langs = readdirSync("src/content").sort();
const packs = langs.map((code) => {
  const files = readdirSync(`src/content/${code}`).filter((f) => /^\d.*\.json$/.test(f)).sort();
  return { code, files };
});
put(
  "src/content.generated.ts",
  head +
    packs.flatMap(({ code, files }) => [
      `import ${code}_info from "./content/${code}/lang.json";`,
      `import ${code}_rules from "./content/${code}/rules.json";`,
      ...files.map((f) => `import ${code}_${f.slice(0, 2)} from "./content/${code}/${f}";`),
    ]).join("\n") +
    `\nimport type { LangPack } from "./lang/types";\n\nexport const packs = [\n` +
    packs.map(({ code, files }) => `  { info: ${code}_info, rules: ${code}_rules, topics: [${files.map((f) => `${code}_${f.slice(0, 2)}`).join(", ")}] },\n`).join("") +
    `] as unknown as LangPack[];\n`,
);

// 4) Kod va so‘zlardagi har emoji uchun 3D rasm -> public/rasm/belgi
const EMOJI = /(?:[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*)/gu;
const pack = "node_modules/@lobehub/fluent-emoji-3d/assets";
const out = "public/rasm/belgi";
mkdirSync(out, { recursive: true });
const source = existsSync(pack) ? new Map(readdirSync(pack).map((f) => [f.replaceAll("-fe0f", ""), f])) : new Map();
const missing = new Set();
for (const f of readdirSync("src", { recursive: true, withFileTypes: true })) {
  if (!f.isFile() || !/\.(json|tsx?)$/.test(f.name) || f.name.includes("generated")) continue;
  for (const [e] of readFileSync(`${f.parentPath}/${f.name}`, "utf8").matchAll(EMOJI)) {
    const name = [...e].map((c) => c.codePointAt(0).toString(16).padStart(4, "0")).filter((c) => c !== "fe0f").join("-") + ".webp";
    if (existsSync(`${out}/${name}`)) continue;
    if (source.has(name)) copyFileSync(`${pack}/${source.get(name)}`, `${out}/${name}`);
    else missing.add(e);
  }
}
if (missing.size) console.warn(`Rasmi topilmadi: ${[...missing].join(" ")}. npm install qiling yoki boshqa emoji tanlang.`);

// 5) Dizayn rasmlari. Yetishmagani (kerak-rasmlar.md) papkaga tushsa, o‘zi ishlatiladi
const rasmlar = readdirSync("public/rasmlar").filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)).sort();
put("src/rasmlar.generated.ts", head + `export const rasmlar: string[] = ${JSON.stringify(rasmlar, null, 2)};\n`);

console.log(`Mavzular: ${topics.length}, ovoz fayllari: ${clips.length}`);
