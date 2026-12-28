import { langByCode } from "@/lang";

export const dynamicParams = false;
export const generateStaticParams = ({ params }: { params: { lang: string } }) => langByCode(params.lang)!.topics.map((t) => ({ topic: t.id }));

export default function TopicLayout({ children }: { children: React.ReactNode }) {
  return children;
}
