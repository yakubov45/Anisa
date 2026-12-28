import { Ekran } from "@/components/Ekran";
import { Orol } from "@/components/Orol";
import { grades } from "@/lib/topics";

export const dynamicParams = false;
export const generateStaticParams = () => grades.map((g) => ({ sinf: String(g) }));

export default async function Page({ params }: { params: Promise<{ sinf: string }> }) {
  return (
    <Ekran>
      <Orol sinf={Number((await params).sinf)} />
    </Ekran>
  );
}
