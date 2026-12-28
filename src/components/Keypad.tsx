"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { KeypadExtra } from "@/lib/types";
import { sfx } from "@/lib/sfx";
import { EraseIcon } from "./icons";
import { KasrIkon, OchirIkon, TasdiqIkon } from "./qismlar";

const EXTRA: Record<KeypadExtra, { key: string; name: string; yozuv: ReactNode }> = {
  minus: { key: "−", name: "minus", yozuv: "−" },
  comma: { key: ",", name: "vergul", yozuv: "," },
  frac: { key: "/", name: "kasr chizig‘i", yozuv: <KasrIkon /> },
  butun: { key: " ", name: "butun qismi tayyor", yozuv: <small>butun</small> },
  qoldiq: { key: "q", name: "qoldiq", yozuv: <small>qoldiq</small> },
};
const BELGILAR = [["<", "kichik"], ["=", "teng"], [">", "katta"]] as const;
const MAX = 7;

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  extras?: KeypadExtra[];
}
interface Yangi extends Props {
  max?: number;
  faol?: boolean;
  /** Ustun usuli: raqamlar birliklardan boshlab, o‘ngdan chapga yoziladi */
  chapga?: boolean;
  /** Javob taqqoslash belgisi: raqamlar o‘rnida < = > turadi */
  belgi?: boolean;
}

const NONE: KeypadExtra[] = [];

/** Ekrandagi va kompyuterdagi tugmalar bitta joyga yozadi. */
function useRaqamlar({ value, onChange, onSubmit, extras = NONE, max = MAX, faol = true, chapga, belgi }: Yangi) {
  const press = (key: string) => {
    sfx("pop");
    if (key === "del") return onChange(chapga ? value.slice(1) : value.slice(0, -1));
    if (belgi) return onChange(key);
    // Minus istalgan paytda qo‘yiladi va qaytib olinadi, boshqa belgi faqat raqamdan keyin bir marta
    if (key === "−") return onChange(value.startsWith("−") ? value.slice(1) : `−${value}`);
    if (!/\d/.test(key) && (!/\d$/.test(value) || value.includes(key) || (key === " " && value.includes("/")))) return;
    if (value.length >= max) return;
    onChange(chapga ? key + value : value === "0" && /\d/.test(key) ? key : value + key);
  };

  const live = useRef({ press, onSubmit, value });
  live.current = { press, onSubmit, value };
  useEffect(() => {
    if (!faol) return;
    const allowed: Record<string, string> = { ".": ",", ",": ",", "-": "−", "/": "/", " ": " ", q: "q" };
    const signs = extras.map((e) => EXTRA[e].key);
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const now = live.current;
      const tugmada = e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement;
      if (belgi ? /^[<=>]$/.test(e.key) : /^\d$/.test(e.key)) now.press(e.key);
      else if (signs.includes(allowed[e.key]) && !(e.key === " " && tugmada)) now.press(allowed[e.key]);
      else if (e.key === "Backspace") now.press("del");
      else if (e.key === "Enter" && now.value && !tugmada) now.onSubmit();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [extras, faol, belgi]);
  return press;
}

const RAQAMLAR = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const joy = (ustun: string, qator: string) => ({ gridColumn: ustun, gridRow: qator });

/**
 * 3×4 klaviatura (dizayn/DIZAYN.md). Matn maydoni yo‘q, shuning uchun telefon klaviaturasi ochilmaydi.
 * Minus, vergul, kasr chizig‘i kerak bo‘lsa, o‘ngda to‘rtinchi ustun ochiladi: balandligi o‘zgarmaydi.
 */
export function Klaviatura(props: Yangi) {
  const press = useRaqamlar(props);
  const { extras = NONE, value, onSubmit, belgi } = props;
  const n = extras.length;
  const raqam = (k: string, style?: CSSProperties, sinf = "", ichi: ReactNode = k, nom?: string) => (
    <button key={k} type="button" data-key={k} aria-label={nom} style={style} className={`raqam bosiladi ${sinf}`} onClick={() => press(k)}>
      {ichi}
    </button>
  );
  const ochir = (style?: CSSProperties) => raqam("del", style, "", <OchirIkon />, "O‘chirish");
  const tasdiq = (style?: CSSProperties) => (
    <button type="button" data-tayyor aria-label="Tekshirish" style={style} className="raqam raqam--tasdiq bosiladi" onClick={() => value && onSubmit()}>
      <TasdiqIkon />
    </button>
  );
  if (belgi)
    return (
      <div className="klaviatura klaviatura--belgi" role="group" aria-label="Belgilar">
        {BELGILAR.map(([k, nom]) => (
          <button key={k} type="button" data-key={k} aria-label={nom} aria-pressed={value === k} className="raqam bosiladi" onClick={() => press(k)}>
            {k}
          </button>
        ))}
        <button type="button" data-tayyor className="tugma" disabled={!value} onClick={() => value && onSubmit()}>
          Tekshirish
        </button>
      </div>
    );
  if (!n)
    return (
      <div className="klaviatura" role="group" aria-label="Raqamlar">
        {RAQAMLAR.map((k) => raqam(k))}
        {ochir()}
        {raqam("0")}
        {tasdiq()}
      </div>
    );
  const joylar = [joy("4", "2"), joy("4", "3"), joy("1", "4")];
  return (
    <div className="klaviatura klaviatura--keng" data-belgi={n} role="group" aria-label="Raqamlar">
      {RAQAMLAR.map((k, i) => raqam(k, joy(String(1 + (i % 3)), String(1 + Math.floor(i / 3)))))}
      {ochir(joy("4", "1"))}
      {extras.map((e, i) => raqam(EXTRA[e].key, joylar[i], "raqam--belgi", EXTRA[e].yozuv, EXTRA[e].name))}
      {raqam("0", joy(n > 2 ? "2 / 4" : "1 / 4", "4"))}
      {tasdiq(joy("4", n > 1 ? "4" : "3 / 5"))}
    </div>
  );
}

/** Ikki qatorli eski klaviatura: hali yangi dizaynga o‘tmagan dars, do‘kon va til ekranlari uchun */
export function Keypad(props: Props) {
  const press = useRaqamlar(props);
  const { value, onSubmit, extras = NONE } = props;

  const key = (k: string) => (
    <button key={k} type="button" data-key={k} className="tugma tugma--oq !px-0 !text-3xl" onClick={() => press(k)}>
      {k}
    </button>
  );
  return (
    <div className="mx-auto grid w-full max-w-lg grid-cols-5 gap-2 sm:gap-3" role="group" aria-label="Raqamlar">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map(key)}
      {extras.map((e) => (
        <button key={e} type="button" data-key={EXTRA[e].key} aria-label={EXTRA[e].name} className="tugma tugma--tilla !px-0 !text-3xl" onClick={() => press(EXTRA[e].key)}>
          {EXTRA[e].yozuv}
        </button>
      ))}
      <button type="button" data-key="del" aria-label="O‘chirish" className="tugma tugma--oq !px-0" onClick={() => press("del")}>
        <EraseIcon />
      </button>
      <button type="button" data-tayyor className="tugma" style={{ gridColumn: extras.length === 3 ? "1 / -1" : `span ${4 - extras.length}` }} disabled={!value} onClick={onSubmit}>
        Tayyor
      </button>
    </div>
  );
}
