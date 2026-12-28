"use client";
/** Do‘kon (dizayn/html/Dokon.html) va xarid varag‘i (Xarid.html) */
import { useEffect, useRef, useState } from "react";
import { subtractSteps } from "@/lib/columnSteps";
import { sameText } from "@/lib/number";
import { sfx } from "@/lib/sfx";
import { actions, useProfile } from "@/lib/store";
import { itemById, shopItems, type ShopItem, type Tur } from "@/shop/items";
import { Keypad } from "./Keypad";
import { Momiq } from "./Momiq";
import { Menyu, rasm, Tanga, TasdiqIkon, YopishIkon } from "./qismlar";
import { Column } from "./visuals";
import "./dokon.css";

const BOLIM: [Tur | "hammasi", string][] = [
  ["hammasi", "Hammasi"],
  ["kiyim", "Kiyim"],
  ["oyin", "O‘yin"],
  ["xona", "Xona"],
];

export function ShopPage() {
  const profile = useProfile();
  const [buying, setBuying] = useState<ShopItem | null>(null);
  const [bolim, setBolim] = useState<Tur | "hammasi">("hammasi");
  /** Tepadagi kartada gapirilayotgan narsa */
  const [tanlangan, setTanlangan] = useState<string>();
  if (!profile) return null;
  const { worn, owned, coins } = profile;
  const bought = (item: ShopItem) => {
    actions.buy(item);
    sfx("win");
    setBuying(null);
    setTanlangan(item.id);
    const tinch = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: tinch ? "auto" : "smooth" });
  };
  const bosildi = (item: ShopItem) => {
    if (!owned.includes(item.id)) return setBuying(item);
    sfx("pop");
    setTanlangan(item.id);
    if (worn[item.slot] !== item.id) actions.toggleWear(item);
    window.scrollTo({ top: 0 });
  };
  const narsa = itemById(tanlangan ?? worn.bosh ?? worn.koz ?? worn.boyin ?? Object.values(worn)[0]);
  const yonida = shopItems.filter((i) => i.tur !== "kiyim" && worn[i.slot] === i.id);

  return (
    <main className="dokon">
      <div className="ayvon" aria-hidden />
      <div className="dokon-ustun">
        <header className="dokon-tepa">
          <h1>Do‘kon</h1>
          <Tanga />
        </header>
        <section className="peshtaxta" data-yonida={yonida.length > 0 ? "" : undefined}>
          <Momiq worn={worn} className="peshtaxta-qoplon" />
          <div className="peshtaxta-gap">
            <Gap item={narsa} bor={!!narsa && worn[narsa.slot] === narsa.id} onBos={() => narsa && (sfx("pop"), setTanlangan(narsa.id), actions.toggleWear(narsa))} />
          </div>
          {yonida.length > 0 && (
            <ul className="peshtaxta-narsalar" aria-label="Qoplonvoyning narsalari">
              {yonida.map((i) => (
                <li key={i.id} data-turibdi={i.id} aria-label={i.name}>
                  {i.art}
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="bolimlar" role="group" aria-label="Bo‘limlar">
          {BOLIM.map(([id, nom]) => (
            <button key={id} type="button" className="bosiladi" aria-pressed={bolim === id} onClick={() => setBolim(id)}>
              {nom}
            </button>
          ))}
        </div>
        <ul className="tokcha">
          {shopItems
            .filter((i) => bolim === "hammasi" || i.tur === bolim)
            .map((item) => {
              const own = owned.includes(item.id);
              const kerak = item.price - coins;
              return (
                <li key={item.id} data-narsa={item.id}>
                  <button type="button" className="bosiladi" disabled={!own && kerak > 0} aria-pressed={own ? worn[item.slot] === item.id : undefined} onClick={() => bosildi(item)}>
                    <span className="tokcha-rasm">
                      <span style={{ width: item.en }}>{item.art}</span>
                    </span>
                    <span className="tokcha-nom">{item.name}</span>
                    {own ? (
                      <span className="tokcha-seniki">
                        <TasdiqIkon />
                        Seniki
                      </span>
                    ) : kerak > 0 ? (
                      <span className="tokcha-kerak">Yana {kerak} ta kerak</span>
                    ) : (
                      <span className="tokcha-narx">
                        <img src={rasm("tanga")} alt="Tanga:" width={23} height={24} />
                        {item.price}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
        </ul>
      </div>
      <Menyu joy="dokon" />
      {buying && <Purchase item={buying} coins={coins} quiz={profile.grade >= 2} onClose={() => setBuying(null)} onBuy={() => bought(buying)} />}
    </main>
  );
}

function Gap({ item, bor, onBos }: { item?: ShopItem; bor: boolean; onBos: () => void }) {
  if (!item) return <p>Menga nima yarashadi?</p>;
  const kiyim = item.tur === "kiyim";
  return (
    <>
      <p>{!bor ? `${item.name} seniki!` : kiyim ? `${item.name} yarashdi!` : `${item.name} zo‘r ekan!`}</p>
      <button type="button" className="tugma tugma--oq" data-yechish onClick={onBos}>
        {bor ? (kiyim ? "Yechish" : "Olib qo‘yish") : kiyim ? "Kiyish" : "Qo‘yish"}
      </button>
    </>
  );
}

/** To‘g‘ri javob va undan 10 taga farq qiladigan ikkitasi. To‘g‘risining o‘rni doim bir xil bo‘lmaydi */
export function qoldiqVariantlari(coins: number, price: number): number[] {
  const qoldi = coins - price;
  const orni = Math.min((coins + price) % 3, Math.floor(qoldi / 10));
  return [0, 1, 2].map((i) => qoldi + (i - orni) * 10);
}

/** Xarid varag‘i. 2-sinfdan boshlab qoldiqni bola hisoblaydi. */
function Purchase({ item, coins, quiz, onClose, onBuy }: { item: ShopItem; coins: number; quiz: boolean; onClose: () => void; onBuy: () => void }) {
  const [value, setValue] = useState("");
  const [step, setStep] = useState(-1); // -1: butun misol, 0..: xonama-xona
  const [tries, setTries] = useState(0);
  const [failed, setFailed] = useState(false);
  const [topdi, setTopdi] = useState(false);
  const steps = subtractSteps(coins, item.price);
  const qoldi = coins - item.price;
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = box.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const tanla = (v: number) => {
    if (topdi) return;
    if (v === qoldi) {
      sfx("coin");
      return setTopdi(true);
    }
    setFailed(true);
    setTries(0);
    setStep(0);
    sfx("hmm");
  };
  const send = () => {
    if (!value) return;
    const ok = sameText(value, steps[step].answer);
    setValue("");
    if (!ok) {
      setTries(tries + 1);
      return sfx("hmm");
    }
    sfx("coin");
    setTries(0);
    setStep(step + 1 < steps.length ? step + 1 : -1);
  };

  const done = step < 0 ? "" : steps.slice(0, step).map((s) => s.answer).reverse().join("");
  const s = steps[step];
  return (
    <dialog
      ref={box}
      className="xarid"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label={`${item.name}: sotib olish`}
    >
      <div className="xarid-varaq" data-qadam={s ? "" : undefined}>
        <button type="button" className="kichik-tugma bosiladi xarid-yopish" aria-label="Yopish" onClick={onClose}>
          <YopishIkon />
        </button>
        {s ? (
          <>
            <h1>Qani, birga ko‘ramiz!</h1>
            <p className="xarid-qadam">{s.ask}</p>
            <div className="xarid-ustun">
              <Column v={{ t: "column", a: coins, b: item.price, op: "−", result: `${value || "?"}${done}`, glow: s.place }} />
            </div>
            {tries > 0 && <p className="xarid-yordam">{tries > 2 ? `Bu xonaga ${s.answer} yozamiz.` : s.hint}</p>}
            <Keypad value={value} onChange={setValue} onSubmit={send} />
          </>
        ) : (
          <>
            <div className="xarid-rasm">{item.art}</div>
            <h1>{item.name}</h1>
            <p>
              {coins} tangang bor. {item.name} {item.price} tanga.
            </p>
            {quiz && (
              <>
                <p className="xarid-ifoda">
                  <img src={rasm("tanga")} alt="" width={40} height={42} />
                  {coins} − {item.price} = {topdi ? qoldi : "?"}
                </p>
                <h2>{failed && !topdi ? "Endi o‘zing top. Nechta tanga qoladi?" : "Nechta tanga qoladi?"}</h2>
                <div className="xarid-variantlar">
                  {qoldiqVariantlari(coins, item.price).map((v) => (
                    <button key={v} type="button" className="bosiladi" data-variant={v} aria-pressed={topdi && v === qoldi} onClick={() => tanla(v)}>
                      {v}
                    </button>
                  ))}
                </div>
              </>
            )}
            <button type="button" data-olish className="tugma tugma--tilla" disabled={quiz && !topdi} onClick={onBuy}>
              {item.price} tangaga olaman
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
