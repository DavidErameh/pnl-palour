import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create your anime edit",
  description:
    "Open the pnlpalour studio: upload a PnL screenshot or enter a trade, pick an anime edit, customize overlays, and export a ready-to-post MP4.",
  alternates: { canonical: "/create" },
};

export default function CreateLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
