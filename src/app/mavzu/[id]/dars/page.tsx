import { Ekran } from "@/components/Ekran";
import { LessonPage } from "@/components/LearnPages";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Ekran>
      <LessonPage id={(await params).id} />
    </Ekran>
  );
}
