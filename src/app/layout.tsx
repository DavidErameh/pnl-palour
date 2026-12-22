import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { appConfig } from "@/config/app.config";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const defaultTitle = `${appConfig.brand.name} — 9:16 Crypto PnL Edit Studio`;

export const metadata: Metadata = {
  metadataBase: new URL(appConfig.brand.siteUrl),
  title: {
    default: defaultTitle,
    template: `%s — ${appConfig.brand.name}`,
  },
  description: appConfig.brand.tagline,
  applicationName: appConfig.brand.name,
  openGraph: {
    type: "website",
    siteName: appConfig.brand.name,
    title: defaultTitle,
    description: appConfig.brand.tagline,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: appConfig.brand.tagline,
  },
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
