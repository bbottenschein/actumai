import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "ActumAI", template: "%s · ActumAI" },
  description: "Findet erbrachte, vertraglich vergütbare Leistungen, die noch nicht abgerechnet sind.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de" className={inter.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
