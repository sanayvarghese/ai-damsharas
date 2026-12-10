import type { Metadata, Viewport } from "next";
import { Bungee, Karla } from "next/font/google";
import "./globals.css";

const bungee = Bungee({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-marquee",
  display: "swap",
});

const karla = Karla({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Prompt Pictures — AI Movie Charades",
  description:
    "Describe it. Generate it. Guess it. A live AI movie-charades game for two teams.",
  applicationName: "Prompt Pictures",
  keywords: ["AI", "movie charades", "game", "prompt", "stall", "college"],
  openGraph: {
    title: "Prompt Pictures — AI Movie Charades",
    description: "Describe it. Generate it. Guess it.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f5a83c",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bungee.variable} ${karla.variable}`}>
      <body>{children}</body>
    </html>
  );
}
