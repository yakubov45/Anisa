import { topics } from "@/lib/topics";

export const dynamicParams = false;
export const generateStaticParams = () => topics.map((t) => ({ id: t.id }));

export default function TopicLayout({ children }: { children: React.ReactNode }) {
  return children;
}
