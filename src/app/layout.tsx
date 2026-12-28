import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/Providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Qoplonvoy bilan o‘rganamiz",
  description: "Bolalar uchun o‘yinli darslar: har mavzu tushuntiriladi, har xato birga tuzatiladi.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#e6f1ff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
