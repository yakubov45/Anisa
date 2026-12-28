import { notFound } from "next/navigation";
import { Ekran } from "@/components/Ekran";
import { Reyting } from "@/components/Reyting";
import { ombor } from "@/lib/reyting-ombor";

/** Baza ulanganmi, har safar qaraladi */
export const dynamic = "force-dynamic";

/** Baza ulanmagan bo‘lsa, bunday sahifa yo‘q */
export default function Page() {
  if (!ombor()) notFound();
  return (
    <Ekran>
      <Reyting />
    </Ekran>
  );
}
