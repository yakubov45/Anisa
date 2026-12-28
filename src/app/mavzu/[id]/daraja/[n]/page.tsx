import { Ekran } from "@/components/Ekran";
import { LevelPage } from "@/components/LearnPages";

export const generateStaticParams = () => Array.from({ length: 10 }, (_, i) => ({ n: String(i + 1) }));

export default async function Page({ params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  return (
    <Ekran>
      <LevelPage id={id} level={Number(n)} />
    </Ekran>
  );
}
