import { Ekran } from "@/components/Ekran";
import { LangOrol } from "@/components/lang/LangPages";

export default async function Page({ params }: { params: Promise<{ lang: string; topic: string }> }) {
  const { lang, topic } = await params;
  return (
    <Ekran>
      <LangOrol code={lang} topicId={topic} />
    </Ekran>
  );
}
