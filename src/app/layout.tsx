import type { Metadata, Viewport } from "next";
import { Archivo, Hind_Siliguri, IBM_Plex_Mono, Newsreader } from "next/font/google";
import { Suspense } from "react";
import { ProgressBar } from "@/components/ui/progress";
import { RevealObserver } from "@/components/ui/reveal";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const newsreader = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-newsreader", display: "swap" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });
const hind = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-hind", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "SUST Science Arena", template: "%s · SUST Science Arena" },
  description:
    "SUST Science Arena is the student science club of Shahjalal University of Science and Technology, Sylhet: study circles, school programs, hackathons, festivals and SSA Magazine.",
  openGraph: { siteName: "SUST Science Arena", type: "website", locale: "en_BD" },
};

export const viewport: Viewport = {
  themeColor: "#f4f2ec",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${newsreader.variable} ${plexMono.variable} ${hind.variable}`}>
      <body>
        <Suspense fallback={null}>
          <ProgressBar />
        </Suspense>
        <RevealObserver />
        {children}
      </body>
    </html>
  );
}
