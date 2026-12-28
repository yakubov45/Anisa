import { Ekran } from "@/components/Ekran";
import { GuidedPage } from "@/components/LearnPages";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Ekran>
      <GuidedPage id={(await params).id} />
    </Ekran>
  );
}
