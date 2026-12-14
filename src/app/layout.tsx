import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "e-Raport — Sistem Informasi Penilaian Akademik",
  description:
    "Aplikasi e-Raport untuk manajemen data guru, data murid, nilai semester, dan cetak raport resmi.",
  openGraph: {
    title: "e-Raport — Sistem Informasi Penilaian Akademik",
    description:
      "Aplikasi e-Raport untuk manajemen data guru, data murid, nilai semester, dan cetak raport resmi.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "e-Raport — Sistem Informasi Penilaian Akademik",
    description:
      "Aplikasi e-Raport untuk manajemen data guru, data murid, nilai semester, dan cetak raport resmi.",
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
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#FAFAFA] text-neutral-900 font-sans antialiased selection:bg-blue-800 selection:text-white">
        {children}
      </body>
    </html>
  );
}
