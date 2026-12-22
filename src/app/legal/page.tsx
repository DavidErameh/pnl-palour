import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { appConfig } from "@/config/app.config";
import { CreateCta } from "@/components/landing/CreateCta";

export const metadata: Metadata = {
  title: "Legal",
  description:
    "Terms of use, privacy overview, and disclaimers for the pnlpalour crypto PnL edit studio.",
  alternates: { canonical: "/legal" },
};

const LAST_UPDATED = "December 22, 2026";

export default function LegalPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-black/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-lg text-base font-semibold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-white text-black">
              <Sparkles
                className="h-4 w-4"
                strokeWidth={2}
                aria-hidden="true"
              />
            </span>
            {appConfig.brand.name}
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-white/60 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Back home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-14 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#97FCE4]">
          Legal
        </p>
        <h1 className="mt-3 text-balance text-4xl font-bold tracking-[-0.035em] sm:text-5xl">
          The simple version.
        </h1>
        <p className="mt-4 text-sm text-white/60">
          Last updated: {LAST_UPDATED}
        </p>

        <div className="mt-10 space-y-5 rounded-2xl border border-white/10 bg-white/[0.025] p-6 text-sm leading-relaxed text-white/65">
          <section id="terms" className="scroll-mt-24">
            <h2 className="text-lg font-semibold tracking-tight text-white">
              Terms of use
            </h2>
            <p className="mt-3">
              {appConfig.brand.name} is a browser-based tool for turning crypto
              PnL data into short video edits. The studio is provided “as is”
              and “as available”, without warranties of any kind. You are
              responsible for the data you enter, the content you create, and
              how you publish it.
            </p>
            <p className="mt-3">
              Only upload screenshots, clips, audio, or other media that you own
              or have permission to use. Do not use the studio to create or
              distribute unlawful, misleading, infringing, or harmful content,
              or to misrepresent trading results. You remain solely responsible
              for any post or export you publish.
            </p>
            <p className="mt-3">
              We may update, suspend, or change the studio and these terms at
              any time. Continued use after changes means you accept the
              updated terms.
            </p>
          </section>

          <section
            id="privacy"
            className="scroll-mt-24 border-t border-white/10 pt-5"
          >
            <h2 className="text-lg font-semibold tracking-tight text-white">
              Privacy
            </h2>
            <p className="mt-3">
              No account is required. Draft state and preferences are stored
              locally in your browser’s storage. By default, screenshot OCR and
              video rendering run locally on your device; your screenshot is
              not uploaded to our servers. If an operator enables cloud OCR,
              screenshots may be sent to a third-party OCR provider for
              processing.
            </p>
            <p className="mt-3">
              Wallet lookup features send the public wallet address you enter
              to server API routes and relevant third-party data providers
              (such as Hyperliquid or Helius). Those addresses are public
              blockchain data. Never enter private keys, seed phrases, or other
              secrets. Standard hosting and access logs may be collected by our
              hosting provider for security and reliability.
            </p>
          </section>

          <section
            id="disclaimer"
            className="scroll-mt-24 border-t border-white/10 pt-5"
          >
            <h2 className="text-lg font-semibold tracking-tight text-white">
              Disclaimer
            </h2>
            <p className="mt-3">
              PnL cards, wallet lookups, and on-chain verification features are
              for entertainment and content creation only. They are not
              financial, investment, tax, or legal advice. On-chain trade
              histories may be incomplete, delayed, or estimated; always verify
              figures independently before relying on them.
            </p>
            <p className="mt-3">
              Platform names, logos, and trademarks belong to their respective
              owners. Their appearance in an edit or on this site does not imply
              affiliation with or endorsement by those platforms.
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <CreateCta label="Open the studio" placement="legal" />
          <Link
            href="/"
            className="inline-flex h-12 items-center justify-center rounded-[12px] border border-white/15 px-5 text-sm font-semibold text-white transition hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Back to home
          </Link>
        </div>
      </main>
    </div>
  );
}
