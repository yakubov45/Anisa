import { notFound } from "next/navigation";
import { Ekran } from "@/components/Ekran";
import { Reyting } from "@/components/Reyting";
import { holati } from "@/lib/reyting-ombor";

/** Baza ulanganmi, har safar qaraladi */
export const dynamic = "force-dynamic";

/** Baza ulanmagan yoki javob bermayotgan bo‘lsa, bunday sahifa yo‘q */
export default async function Page() {
  if (!(await holati()).bor) notFound();
  return (
    <Ekran>
      <Reyting />
    </Ekran>
  );
}
