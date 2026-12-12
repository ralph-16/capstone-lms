import type { Metadata, Viewport } from "next";
import { Inter, Crimson_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter", display: "swap" });
const crimsonPro = Crimson_Pro({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-crimson", display: "swap" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-jetbrains-mono", display: "swap" });

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://provenance-lms.vercel.app");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Provenance",
  title: {
    default: "Provenance — Integrated Learning and Integrity Platform",
    template: "%s — Provenance",
  },
  description:
    "Provenance: a front-end demonstration of an integrated learning and integrity platform for higher education. Demo data only.",
  openGraph: {
    type: "website",
    siteName: "Provenance",
    title: "Provenance — Integrated Learning and Integrity Platform",
    description: "Courses, advisory writing review, and coding replay in one academic workspace. Demo data only.",
    locale: "en_PH",
  },
  twitter: {
    card: "summary_large_image",
    title: "Provenance — Integrated Learning and Integrity Platform",
    description: "Courses, advisory writing review, and coding replay in one academic workspace. Demo data only.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${crimsonPro.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
