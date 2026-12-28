"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import type { Interact } from "@/lib/types";
import { sfx } from "@/lib/sfx";
import { Train, Wagon } from "./visuals";

type Of<K extends Interact["t"]> = Extract<Interact, { t: K }>;
type Props<K extends Interact["t"]> = { it: Of<K>; onChange: (value: string) => void };

/** Gap poyezdi: vagonlarga tartib bilan tegiladi, teggan vagon qaytib tushadi. */
function TrainTask({ it, onChange }: Props<"train">) {
  const [used, setUsed] = useState<number[]>([]);
  const set = (list: number[]) => {
    sfx("pop");
    setUsed(list);
    onChange(list.map((i) => it.wagons[i]).join(" "));
  };
  return (
    <div data-vidjet="poyezd" className="flex flex-col gap-5">
      <Train>
        {used.map((i) => (
          <motion.button key={i} type="button" initial={{ x: 24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.2, ease: "easeOut" }} aria-label={`${it.wagons[i]}: qaytarish`} onClick={() => set(used.filter((x) => x !== i))}>
            <Wagon text={it.wagons[i]} lang={it.lang} />
          </motion.button>
        ))}
        {used.length === 0 && <span className="flex h-15 items-center text-base text-siyoh-och">Vagonlar shu yerga ulanadi</span>}
      </Train>
      <div className="flex flex-wrap justify-center gap-3">
        {it.wagons.map((w, i) => (
          <button key={i} type="button" data-vagon={w} disabled={used.includes(i)} lang={it.lang} className="tugma tugma--oq !min-h-14 !px-4 !text-2xl disabled:opacity-35" onClick={() => set([...used, i])}>
            {w}
          </button>
        ))}
      </div>
    </div>
  );
}

function PickTask({ it, onChange }: Props<"pick">) {
  const [value, setValue] = useState("");
  return (
    <div className="flex flex-wrap justify-center gap-3" data-vidjet="tanlash">
      {it.options.map((o) => (
        <button key={o} type="button" data-variant={o} lang={it.lang} aria-pressed={value === o} className={`tugma !min-h-20 !min-w-32 !text-3xl ${value === o ? "tugma--tilla" : "tugma--oq"}`} onClick={() => (sfx("pop"), setValue(o), onChange(o))}>
          {o}
        </button>
      ))}
    </div>
  );
}

/** Til bo‘limining vidjetlari. Matematikaniki Vidjet.tsx da. */
export function Widget({ it, onChange }: { it: Interact; onChange: (v: string) => void }) {
  if (it.t === "train") return <TrainTask it={it} onChange={onChange} />;
  if (it.t === "pick") return <PickTask it={it} onChange={onChange} />;
  return null;
}
