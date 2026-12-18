import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { appConfig } from "@/config/app.config";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${appConfig.brand.name} — 9:16 Crypto PnL Edit Studio`,
  description: appConfig.brand.tagline,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full bg-[#000000] text-white antialiased">
        {children}
      </body>
    </html>
  );
}
