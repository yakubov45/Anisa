import { ViewTransition, type ReactNode } from "react";

const TUR = { orqaga: "ekran-orqaga", default: "ekran" };
/** Orqaga olib boradigan havolaga beriladi: ekran teskari tomonga siljiydi */
export const ORQAGA = ["orqaga"];

/** Ekran almashishi (DIZAYN.md, 6-bo‘lim). Har bir page.tsx shunga o‘raladi; harakati qismlar.css da */
export const Ekran = ({ children }: { children: ReactNode }) => (
  <ViewTransition enter={TUR} exit={TUR} default="none">
    {children}
  </ViewTransition>
);
