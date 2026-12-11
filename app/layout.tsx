import type { Metadata, Viewport } from "next";
import { Inter, Roboto_Condensed, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter", display: "swap" });
const robotoCondensed = Roboto_Condensed({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-roboto-condensed", display: "swap" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-jetbrains-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Provenance — Integrated Learning and Integrity Platform",
  description: "Provenance: a front-end demonstration of an integrated learning and integrity platform for higher education. Demo data only.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${robotoCondensed.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
