"use client";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { subtractSteps } from "@/lib/columnSteps";
import { sameText } from "@/lib/number";
import { sfx } from "@/lib/sfx";
import { actions, useProfile } from "@/lib/store";
import { shopItems, type ShopItem } from "@/shop/items";
import { CheckIcon, Coin } from "./icons";
import { Keypad } from "./Keypad";
import type { Mood } from "./Momiq";
import { Room } from "./Room";
import { Page, TopBar } from "./ui";
import { Column, Expr } from "./visuals";

export function ShopPage() {
  const profile = useProfile();
  const [buying, setBuying] = useState<ShopItem | null>(null);
  const [mood, setMood] = useState<Mood>("idle");
  if (!profile) return null;
  const cheapest = Math.min(...shopItems.filter((i) => !profile.owned.includes(i.id)).map((i) => i.price));
  const bought = (item: ShopItem) => {
    actions.buy(item);
    sfx("win");
    setBuying(null);
    setMood("happy");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <Page>
      <TopBar back="/">
        <h1 className="truncate text-xl font-extrabold sm:text-3xl">Xona</h1>
      </TopBar>
      <Room profile={profile} mood={mood} />
      <p className="mt-4 text-lg font-medium">
        {profile.owned.length === shopItems.length
          ? "Hammasini olding! Kiyim va jihozlarni almashtirib ko‘r."
          : profile.coins >= cheapest
            ? "Tangang yetadi. Nimani tanlaysan?"
            : `Misol yechib tanga yig‘. Eng arzoni — ${cheapest} tanga.`}
      </p>
      <ul className="mt-3 mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {shopItems.map((item) => {
          const own = profile.owned.includes(item.id);
          const on = profile.worn[item.slot] === item.id;
          const enough = profile.coins >= item.price;
          return (
            <li key={item.id} data-narsa={item.id} className="flex flex-col rounded-3xl bg-white p-3">
              <svg viewBox={item.box} className="h-24 w-full" aria-hidden>
                {item.art}
              </svg>
              <h2 className="mt-2 flex-1 text-center text-lg leading-tight font-bold">{item.name}</h2>
              {own ? (
                <button type="button" aria-pressed={on} className={`tugma mt-2 !px-2 !text-lg ${on ? "tugma--yaproq" : "tugma--oq !shadow-[0_5px_0_var(--karta-lab)] ring-2 ring-karta-lab"}`} onClick={() => (sfx("pop"), actions.toggleWear(item))}>
                  {on ? (
                    <>
                      <CheckIcon size={22} /> Turibdi
                    </>
                  ) : (
                    "Qo‘yish"
                  )}
                </button>
              ) : (
                <button type="button" className="tugma tugma--tilla mt-2 !px-2" disabled={!enough} aria-label={`${item.name}: ${item.price} tanga${enough ? "" : ", tanga yetmaydi"}`} onClick={() => setBuying(item)}>
                  <Coin size={24} />
                  {item.price}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {buying && <Purchase item={buying} coins={profile.coins} quiz={profile.grade >= 2} onClose={() => setBuying(null)} onBuy={() => bought(buying)} />}
    </Page>
  );
}

/** Xarid oynasi. 2-sinfdan boshlab qoldiqni bola hisoblaydi. */
function Purchase({ item, coins, quiz, onClose, onBuy }: { item: ShopItem; coins: number; quiz: boolean; onClose: () => void; onBuy: () => void }) {
  const [value, setValue] = useState("");
  const [step, setStep] = useState(-1); // -1: butun misol, 0..: xonama-xona
  const [tries, setTries] = useState(0);
  const [failed, setFailed] = useState(false);
  const steps = subtractSteps(coins, item.price);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = box.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const send = () => {
    if (!value) return;
    const ok = sameText(value, step < 0 ? String(coins - item.price) : steps[step].answer);
    setValue("");
    if (step < 0) {
      if (ok) return onBuy();
      setFailed(true);
      setTries(0);
      setStep(0);
      return sfx("hmm");
    }
    if (!ok) {
      setTries(tries + 1);
      return sfx("hmm");
    }
    sfx("coin");
    setTries(0);
    setStep(step + 1 < steps.length ? step + 1 : -1);
  };

  const done = step < 0 ? undefined : steps.slice(0, step).map((s) => s.answer).reverse().join("");
  const s = steps[step];
  return (
    <dialog
      ref={box}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-label={`${item.name}ni sotib olish`}
      className="m-auto mb-0 max-h-dvh w-full max-w-xl overflow-y-auto rounded-t-[32px] bg-fon-osmon p-4 text-siyoh backdrop:bg-siyoh/60 sm:mb-auto sm:rounded-[32px]"
    >
      <motion.div initial={{ y: 40 }} animate={{ y: 0 }} transition={{ duration: 0.25, ease: "easeOut" }} className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <svg viewBox={item.box} className="h-20 w-24 shrink-0 rounded-2xl bg-white p-2" aria-hidden>
            {item.art}
          </svg>
          <p className="text-xl leading-snug font-semibold">
            {!quiz
              ? `${item.name} ${item.price} tanga. Olamizmi?`
              : step < 0
                ? failed
                  ? "Endi hammasini o‘zing hisobla. Nechta tanga qoladi?"
                  : `${coins} tangang bor. ${item.name} ${item.price} tanga. Nechta tanga qoladi?`
                : step === 0 && tries === 0
                  ? `Qani, birga ko‘ramiz! ${s.ask}`
                  : s.ask}
          </p>
        </div>
        {quiz && (
          <>
            {step < 0 ? (
              <Expr parts={[String(coins), "−", String(item.price), "=", "□"]} value={value} />
            ) : (
              <>
                <Column v={{ t: "column", a: coins, b: item.price, op: "−", result: `${value || "?"}${done}`, glow: s.place }} />
                {tries > 0 && <p className="text-center text-lg font-medium">{tries > 2 ? `Bu xonaga ${s.answer} yozamiz.` : s.hint}</p>}
              </>
            )}
            <Keypad value={value} onChange={setValue} onSubmit={send} />
          </>
        )}
        <div className="flex gap-3">
          <button type="button" className="tugma tugma--oq flex-1" onClick={onClose}>
            Keyinroq
          </button>
          {!quiz && (
            <button type="button" data-olish className="tugma tugma--yaproq flex-1" onClick={onBuy}>
              Olamiz
            </button>
          )}
        </div>
      </motion.div>
    </dialog>
  );
}
