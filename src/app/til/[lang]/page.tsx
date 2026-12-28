import { Ekran } from "@/components/Ekran";
import { LangOrol } from "@/components/lang/LangPages";

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  return (
    <Ekran>
      <LangOrol code={(await params).lang} />
    </Ekran>
  );
}
