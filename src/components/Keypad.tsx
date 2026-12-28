"use client";
import { useEffect, useRef } from "react";
import type { KeypadExtra } from "@/lib/types";
import { sfx } from "@/lib/sfx";
import { EraseIcon } from "./icons";
import { OchirIkon, TasdiqIkon } from "./qismlar";

const EXTRA: Record<KeypadExtra, { key: string; name: string }> = {
  minus: { key: "−", name: "minus" },
  comma: { key: ",", name: "vergul" },
  frac: { key: "/", name: "kasr chizig‘i" },
};
const MAX = 7;

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  extras?: KeypadExtra[];
}

const NONE: KeypadExtra[] = [];

/** Ekrandagi va kompyuterdagi tugmalar bitta joyga yozadi. */
function useRaqamlar({ value, onChange, onSubmit, extras = NONE, max = MAX, faol = true }: Props & { max?: number; faol?: boolean }) {
  const press = (key: string) => {
    sfx("pop");
    if (key === "del") return onChange(value.slice(0, -1));
    if (value.length < max) onChange(value === "0" && /\d/.test(key) ? key : value + key);
  };

  const live = useRef({ press, onSubmit, value });
  live.current = { press, onSubmit, value };
  useEffect(() => {
    if (!faol) return;
    const allowed: Record<string, string> = { ".": ",", ",": ",", "-": "−", "/": "/" };
    const signs = extras.map((e) => EXTRA[e].key);
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const now = live.current;
      if (/^\d$/.test(e.key)) now.press(e.key);
      else if (signs.includes(allowed[e.key])) now.press(allowed[e.key]);
      else if (e.key === "Backspace") now.press("del");
      else if (e.key === "Enter" && now.value && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) now.onSubmit();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [extras, faol]);
  return press;
}

const RAQAMLAR = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** 3×4 klaviatura (dizayn/DIZAYN.md). Matn maydoni yo‘q, shuning uchun telefon klaviaturasi ochilmaydi. */
export function Klaviatura(props: Props & { max?: number; faol?: boolean }) {
  const press = useRaqamlar(props);
  const { extras = NONE, value, onSubmit } = props;
  const raqam = (k: string) => (
    <button key={k} type="button" data-key={k} className="raqam bosiladi" onClick={() => press(k)}>
      {k}
    </button>
  );
  return (
    <div className="klaviatura" role="group" aria-label="Raqamlar">
      {extras.map((e) => (
        <button key={e} type="button" data-key={EXTRA[e].key} aria-label={EXTRA[e].name} className="raqam raqam--belgi bosiladi" onClick={() => press(EXTRA[e].key)}>
          {EXTRA[e].key}
        </button>
      ))}
      {RAQAMLAR.map(raqam)}
      <button type="button" data-key="del" aria-label="O‘chirish" className="raqam bosiladi" onClick={() => press("del")}>
        <OchirIkon />
      </button>
      {raqam("0")}
      <button type="button" data-tayyor aria-label="Tekshirish" className="raqam raqam--tasdiq bosiladi" onClick={() => value && onSubmit()}>
        <TasdiqIkon />
      </button>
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
          {EXTRA[e].key}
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
