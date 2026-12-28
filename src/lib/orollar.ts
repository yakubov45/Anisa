/** Xaritadagi orollar. Rasmi: public/rasmlar, joylari: dizayn/html/Main.html */

/** Kompyuter xaritasidagi joy, foizda: chapdan, tepadan, eni. Maydon 1440×800 */
export type Joy = [chap: number, tepa: number, en: number];

interface SinfOroli {
  rasm: string;
  nom: string;
  /** "Bozorda ish ko‘p!" uchun */
  joyda: string;
  joy: Joy;
  /** Shu orol hozirgi bo‘lgandagi, kattaroq joyi */
  katta: Joy;
}

export const sinfOroli: Record<number, SinfOroli> = {
  1: { rasm: "orol-bog", nom: "Mevali bog‘", joyda: "Bog‘da", joy: [1.94, 52.5, 20.83], katta: [1.4, 43.2, 25] },
  2: { rasm: "orol-bozor", nom: "Bozor", joyda: "Bozorda", joy: [21.8, 13.7, 20.83], katta: [18.19, 3, 28.06] },
  3: { rasm: "orol-tog", nom: "Tog‘lar", joyda: "Tog‘larda", joy: [51.04, 1, 20], katta: [47, -2, 26] },
  4: { rasm: "orol-shahar", nom: "Shahar", joyda: "Shaharda", joy: [55.56, 49.38, 20.56], katta: [53.5, 47.5, 25] },
  5: { rasm: "orol-koinot", nom: "Koinot", joyda: "Koinotda", joy: [77.22, 7.25, 20.28], katta: [73, 2, 26] },
};

export const tilOroli: Record<string, { rasm: string; joy: Joy }> = {
  en: { rasm: "orol-ingliz", joy: [31.6, 62.5, 16.11] },
  ru: { rasm: "orol-rus", joy: [80.42, 60.75, 16.53] },
};
