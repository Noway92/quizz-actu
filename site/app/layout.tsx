import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Roboto } from "next/font/google";
import { Navigation } from "@/components/Navigation";
import "./globals.css";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["500", "700", "900"],
  variable: "--font-roboto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Quiz Actu : le quiz de l'actualité du jour",
  description: "Chaque jour, 10 questions sur l'actualité. Joue au quiz de la vidéo TikTok, collectionne les Cartes Scoop et partage ton score.",
  icons: {
    icon: "/pigeon.svg",
    apple: "/pigeon.svg",
  },
  appleWebApp: {
    capable: true,
    title: "Quiz Actu",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#f4ead5",
};

export default function Racine({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${roboto.variable} ${roboto.className}`}>
      <body>
        <Navigation />
        <main>{children}</main>
        <Analytics />
      </body>
    </html>
  );
}
