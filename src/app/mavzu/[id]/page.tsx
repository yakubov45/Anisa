import { Ekran } from "@/components/Ekran";
import { Orol } from "@/components/Orol";
import { topicById } from "@/lib/topics";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Ekran>
      <Orol sinf={topicById(id)!.grade} mavzu={id} />
    </Ekran>
  );
}
