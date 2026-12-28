import { packs } from "@/content.generated";
import { makeLang, type Lang } from "./pack";

export const langs: Lang[] = packs.map(makeLang);
export const langByCode = (code: string): Lang | undefined => langs.find((l) => l.code === code);
