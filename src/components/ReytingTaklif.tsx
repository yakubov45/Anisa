"use client";
/** Reytingga taklif: bola "Qo‘shilaman" demaguncha uning hech narsasi qurilmadan chiqmaydi. */
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import type { Profile } from "@/engine/profile";
import { korinadi, NOM_ENG, nomniTozala, nomTogri, qatorOf, taklifNom } from "@/lib/reyting";
import { qoshil, useReytingBor, type Xato } from "@/lib/reyting-mijoz";
import { actions } from "@/lib/store";
import { rasm, Varaq } from "./qismlar";
import "@/app/reyting/reyting.css";

const ESLATMA = "Bitta so‘z yoz. Familiyangni yozma.";
const KEYINROQ = "Hozir qo‘shib bo‘lmadi. Birozdan keyin yana bosib ko‘r.";
const XATO: Partial<Record<Xato, string>> = {
  nom: `Bitta so‘z yoz: faqat harflar, 2 tadan ${NOM_ENG} tagacha.`,
  soz: "Bu taxallus bo‘lmaydi. Boshqasini o‘ylab top.",
  tola: "Reytingda hozircha joy yo‘q. Keyinroq yana kirib ko‘r.",
  aloqa: "Internet yo‘qqa o‘xshaydi. Birozdan keyin yana bosib ko‘r.",
};

/** javob: bola tanlaganidan keyin. Reyting sahifasida ham, xaritadagi varaqda ham shu */
export function ReytingTaklif({ p, javob }: { p: Profile; javob?: (rozi: boolean) => void }) {
  const [nom, setNom] = useState(() => taklifNom(p.name));
  const [xato, setXato] = useState<Xato>();
  const [kutish, setKutish] = useState(false);
  const izoh = useId();

  async function yubor(e: FormEvent) {
    e.preventDefault();
    if (kutish) return;
    if (!nomTogri(nomniTozala(nom))) return setXato("nom");
    setKutish(true);
    const x = await qoshil(p, nom);
    setKutish(false);
    setXato(x);
    if (!x) javob?.(true);
  }

  return (
    <form className="reyting-taklif" onSubmit={yubor}>
      <div className="varaq-bosh">
        <span className="varaq-rasm">
          <img src={rasm("qoplon-salom")} alt="" width={733} height={820} />
        </span>
        <div>
          <h2>Reytingga qo‘shilasanmi?</h2>
          <p>Unda boshqa bolalar taxallusing, rasming, sinfing va yulduzlaringni ko‘radi. Qaysi darsga yetganing ham ko‘rinadi.</p>
        </div>
      </div>
      <p>Xatolaring ko‘rinmaydi. Istagan payting chiqib ketasan.</p>
      <label>
        Reytingdagi taxallusing
        <input
          value={nom}
          maxLength={NOM_ENG}
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
          placeholder="Masalan, Chaqqon"
          aria-describedby={izoh}
          onChange={(e) => {
            setNom(e.target.value);
            setXato(undefined);
          }}
        />
      </label>
      <p id={izoh} role="status" data-ogoh={xato ? "" : undefined}>
        {xato ? (XATO[xato] ?? KEYINROQ) : ESLATMA}
      </p>
      <div className="reyting-tugmalar">
        <button type="submit" className="tugma" aria-disabled={kutish}>
          Qo‘shilaman
        </button>
        <button
          type="button"
          className="tugma tugma--ikkinchi"
          onClick={() => {
            actions.setReyting(p.id, { rozi: false });
            javob?.(false);
          }}
        >
          Kerak emas
        </button>
      </div>
    </form>
  );
}

/** Xaritadagi bir martalik taklif: birinchi yulduz yoki tugatilgan til darsidan keyin, bola javob berguncha */
export function ReytingChaqiriq({ p }: { p: Profile }) {
  const router = useRouter();
  const kerak = useReytingBor() && !p.reyting && korinadi(qatorOf(p, ""));
  const [chiqdi, setChiqdi] = useState(kerak);
  if (kerak && !chiqdi) setChiqdi(true);
  if (!chiqdi) return null;
  return (
    <Varaq ochiq={kerak} data-reyting-taklif>
      <ReytingTaklif key={p.id} p={p} javob={(rozi) => rozi && router.push("/reyting")} />
    </Varaq>
  );
}
