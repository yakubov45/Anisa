"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { actions, useAppState } from "@/lib/store";
import { Coin } from "./icons";
import { Rasm } from "./Rasm";
import { Page, Says } from "./ui";

const AVATARS = [
  ["🦊", "Tulki"],
  ["🐼", "Panda"],
  ["🦉", "Boyo‘g‘li"],
  ["🐬", "Delfin"],
  ["🦁", "Sher"],
  ["🐢", "Toshbaqa"],
  ["🦄", "Yakkashox"],
  ["🤖", "Robot"],
] as const;
export const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function ProfilePage() {
  const state = useAppState();
  const router = useRouter();
  const profiles = state?.profiles ?? [];
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [grade, setGrade] = useState(0);
  const form = adding || profiles.length === 0;
  const ready = name.trim() && avatar && grade;

  if (!form)
    return (
      <Page fon="otloq" jonli>
        <div className="pt-6">
          <Says text="Salom! Bugun kim o‘ynaydi?" mood="happy" />
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3">
          {profiles.map((p) => (
            <li key={p.id}>
              <button type="button" className="tugma tugma--oq w-full flex-col !p-4" onClick={() => (actions.chooseProfile(p.id), router.push("/"))}>
                <span className="text-5xl" aria-hidden>
                  <Rasm of={p.avatar} />
                </span>
                <span className="max-w-full truncate">{p.name}</span>
                <span className="flex items-center gap-1.5 text-base font-semibold text-siyoh-och">
                  {p.grade}-sinf <Coin size={20} /> {p.coins}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="tugma tugma--tilla mt-4" onClick={() => setAdding(true)}>
          Yangi o‘yinchi
        </button>
      </Page>
    );

  return (
    <Page fon="otloq" jonli>
      <div className="pt-6">
        <Says text={profiles.length ? "Yangi do‘st! Keling, tanishamiz." : "Salom! Men Momiqman. Sen-chi?"} mood="happy" />
      </div>
      <form
        className="mt-2 flex flex-col gap-6 pb-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          actions.addProfile(name.trim(), avatar, grade);
          router.push("/");
        }}
      >
        <label className="flex flex-col gap-2 text-xl font-bold">
          Taxallusing
          <input
            value={name}
            maxLength={14}
            autoComplete="off"
            onChange={(e) => setName(e.target.value)}
            placeholder="Masalan, Chaqqon"
            className="min-h-16 w-full rounded-2xl border-4 border-karta-lab bg-white px-4 text-2xl font-semibold placeholder:font-medium placeholder:text-siyoh-och/60 focus:border-lojuvard focus:outline-none"
          />
        </label>
        <fieldset>
          <legend className="mb-2 text-xl font-bold">Rasmingni tanla</legend>
          <div className="grid grid-cols-4 gap-2">
            {AVATARS.map(([a, label]) => (
              <button key={a} type="button" aria-label={label} aria-pressed={avatar === a} className={`tugma !min-h-18 !px-0 !text-4xl ${avatar === a ? "tugma--tilla" : "tugma--oq"}`} onClick={() => setAvatar(a)}>
                <Rasm of={a} />
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-xl font-bold">Nechanchi sinfsan?</legend>
          <div className="grid grid-cols-5 gap-2">
            {GRADES.map((g) => (
              <button key={g} type="button" aria-pressed={grade === g} className={`tugma !px-0 !text-2xl ${grade === g ? "tugma--tilla" : "tugma--oq"}`} onClick={() => setGrade(g)}>
                {g}
              </button>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="tugma tugma--yaproq" disabled={!ready}>
          Sayohatni boshlash
        </button>
        {profiles.length > 0 && (
          <button type="button" className="tugma tugma--oq" onClick={() => setAdding(false)}>
            Bekor qilish
          </button>
        )}
      </form>
    </Page>
  );
}
