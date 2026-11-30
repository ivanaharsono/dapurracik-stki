import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DapurRacik — Starter Repo (Orang 1 Ready)",
  description: "Fondasi Database PostgreSQL, Korpus 136 Resep, dan Text Preprocessing 5 Tahap.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
