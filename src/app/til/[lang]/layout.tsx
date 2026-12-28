import { langs } from "@/lang";

export const dynamicParams = false;
export const generateStaticParams = () => langs.map((l) => ({ lang: l.code }));

export default function LangLayout({ children }: { children: React.ReactNode }) {
  return children;
}
