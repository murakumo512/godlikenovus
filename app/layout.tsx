import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "GODLIKE NOVUS — Esports Organization | Est. 2013",
  description:
    "Gamers Don't Die, They Respawn. Official website of Godlike Novus Esports — Honor of Kings & RF Online divisions, Brand Ambassador, Store, and Events.",
  icons: {
    icon: "/images/logo-red.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${spaceGrotesk.variable} antialiased`}
    >
      <body className="min-h-screen bg-[#08090d] text-zinc-100 font-sans selection:bg-[#E11D2E] selection:text-white">
        {children}
      </body>
    </html>
  );
}
