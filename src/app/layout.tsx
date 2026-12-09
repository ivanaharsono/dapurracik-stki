import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DapurRacik | Resep dari Bahan yang Ada",
  description:
    "Temukan resep Nusantara dengan pencarian bahan pantry dan sistem temu kembali informasi.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${fraunces.variable} ${jakarta.variable}`}>
      <body>
        <a className="skip-link" href="#main-content">Lewati ke konten utama</a>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
