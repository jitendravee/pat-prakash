import type { Metadata } from "next";
import {
  Noto_Sans_Devanagari,
  Plus_Jakarta_Sans,
  Tiro_Devanagari_Hindi,
} from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const tiroDevanagari = Tiro_Devanagari_Hindi({
  weight: ["400"],
  subsets: ["devanagari", "latin"],
  variable: "--font-devotional",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Satlok Ashram — Path Prakash Seva Portal",
  description:
    "Synchronized Path Prakash Seva slot management, arrival tracking, and hierarchical ashram analytics inspired by Sant Rampal Ji Maharaj & Satlok Ashram.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${tiroDevanagari.variable} ${notoDevanagari.variable}`}
    >
      <body className="min-h-screen antialiased">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
