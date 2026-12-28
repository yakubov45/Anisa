import { Ekran } from "@/components/Ekran";
import { LangRunPage } from "@/components/lang/LangPages";
import { langByCode } from "@/lang";

export const dynamicParams = false;
export const generateStaticParams = ({ params }: { params: { lang: string; topic: string } }) => [
  ...langByCode(params.lang)!.topic(params.topic)!.lessons.map((_, i) => ({ run: String(i + 1) })),
  { run: "sinov" },
  { run: "takror" },
];

export default async function Page({ params }: { params: Promise<{ lang: string; topic: string; run: string }> }) {
  const { lang, topic, run } = await params;
  return (
    <Ekran>
      <LangRunPage code={lang} topicId={topic} run={run} />
    </Ekran>
  );
}
