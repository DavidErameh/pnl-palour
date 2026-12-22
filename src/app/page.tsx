import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  CircleCheck,
  CirclePlay,
  Clapperboard,
  Download,
  Film,
  LockKeyhole,
  MonitorPlay,
  Plus,
  ScanLine,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Wallet,
  Zap,
} from "lucide-react";
import { appConfig } from "@/config/app.config";
import { CreateCta } from "@/components/landing/CreateCta";
import { LandingNav } from "@/components/landing/LandingNav";
import { PhoneMock } from "@/components/landing/PhoneMock";

const landingTitle = `Turn your crypto PnL into an anime edit — ${appConfig.brand.name}`;
const landingDescription =
  "Upload a PnL screenshot or enter a trade, pick an anime edit, preview it live in 9:16, and export a ready-to-post MP4 for TikTok, Reels, and Shorts.";

export const metadata: Metadata = {
  title: landingTitle,
  description: landingDescription,
  alternates: { canonical: "/" },
  openGraph: {
    title: landingTitle,
    description: landingDescription,
    url: "/",
  },
  twitter: {
    title: landingTitle,
    description: landingDescription,
  },
};

const STEPS = [
  {
    number: "01",
    icon: Upload,
    title: "Add your PnL",
    body: "Paste or drop a PnL screenshot for local OCR, enter the numbers manually, or pull a public Hyperliquid wallet.",
  },
  {
    number: "02",
    icon: Film,
    title: "Pick an anime edit",
    body: "Choose from the Editz Library or upload your own clip and audio. Procedural mode is always there as a fallback.",
  },
  {
    number: "03",
    icon: Download,
    title: "Export and post",
    body: "Preview in 9:16 with TikTok and Reels safe zones, toggle your watermark, and download a 720p or 1080p MP4.",
  },
];

const FEATURES = [
  {
    icon: ScanLine,
    title: "Screenshot OCR",
    body: "Drop a PnL screenshot and fields auto-fill right in your browser. No manual retyping for clean screenshots.",
    accent: "text-[#97FCE4] bg-[#97FCE4]/10",
  },
  {
    icon: Clapperboard,
    title: "Editz Library",
    body: "Browse anime edits in a 3-column feed across 16:9, 1:1, and 9:16. Pick one or bring your own clip.",
    accent: "text-[#C4B5FD] bg-[#C4B5FD]/10",
  },
  {
    icon: MonitorPlay,
    title: "Live 9:16 preview",
    body: "Every tweak updates the canvas instantly, with safe-zone guides for TikTok, Reels, and Shorts.",
    accent: "text-[#FDE68A] bg-[#FDE68A]/10",
  },
  {
    icon: Wallet,
    title: "Wallet lookups",
    body: "Fetch public Hyperliquid fills, or look up Solana wallet history when API access is configured.",
    accent: "text-[#FF8FA3] bg-[#FF8FA3]/10",
  },
  {
    icon: SlidersHorizontal,
    title: "Deep customization",
    body: "Card style, mood, subtitles, FX, watermark, clip fit, and dollar-size anonymizing in one panel.",
    accent: "text-[#97FCE4] bg-[#97FCE4]/10",
  },
  {
    icon: Download,
    title: "Ready-to-post MP4",
    body: "Export 720p or 1080p MP4 without leaving the tab. Your edit downloads straight to your device.",
    accent: "text-[#C4B5FD] bg-[#C4B5FD]/10",
  },
];

const FAQS = [
  {
    question: "Do I need an account?",
    answer:
      "No. The studio runs in your browser and drafts are saved locally on your device. There is no signup to create or export.",
  },
  {
    question: "How are screenshots processed?",
    answer:
      "By default, OCR runs locally in your browser, so your screenshot stays on your device. Wallet lookups send only the public wallet address you enter to the relevant API route.",
  },
  {
    question: "Can I use my own clips and music?",
    answer:
      "Yes. You can upload your own video clip and audio track. Only upload media you own or have permission to edit.",
  },
  {
    question: "Which export sizes are available?",
    answer:
      "Choose 720p for fast exports and smaller files, or 1080p for crisp vertical video. Exports download as MP4 directly from the studio.",
  },
  {
    question: "Is the PnL data financial advice?",
    answer:
      "No. PnL cards and wallet lookups are for entertainment and content creation. On-chain data may be estimated, so always verify before making financial decisions.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-black"
      >
        Skip to content
      </a>

      <LandingNav />

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="landing-grid pointer-events-none absolute inset-0"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[-18rem] h-[36rem] w-[52rem] -translate-x-1/2 rounded-full bg-[#97FCE4]/10 blur-[120px]"
          />

          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-16 pt-14 sm:pb-20 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-24 lg:pt-24">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/70">
                <span className="h-1.5 w-1.5 rounded-full bg-[#97FCE4]" />
                Crypto PnL × anime edits
              </div>

              <h1 className="mt-6 text-balance text-4xl font-bold tracking-[-0.035em] sm:text-5xl lg:text-[3.6rem] lg:leading-[1.04]">
                Turn your crypto PnL into an{" "}
                <span className="bg-gradient-to-r from-[#97FCE4] via-white to-[#C4B5FD] bg-clip-text text-transparent">
                  anime edit.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-white/60 sm:text-lg">
                Drop in a PnL screenshot or enter a trade. Choose an anime edit,
                preview it live in 9:16, and export a ready-to-post MP4 for
                TikTok, Reels, and Shorts.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <CreateCta
                  label="Create your edit"
                  size="lg"
                  placement="hero"
                  className="w-full sm:w-auto"
                />
                <a
                  href="#how-it-works"
                  className="inline-flex h-14 items-center justify-center gap-2 rounded-[12px] border border-white/15 px-6 text-sm font-semibold text-white transition hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <CirclePlay
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  See how it works
                </a>
              </div>

              <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/60">
                <li className="flex items-center gap-1.5">
                  <Check
                    className="h-3.5 w-3.5 text-[#97FCE4]"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  No signup needed
                </li>
                <li className="flex items-center gap-1.5">
                  <Check
                    className="h-3.5 w-3.5 text-[#97FCE4]"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  Local OCR by default
                </li>
                <li className="flex items-center gap-1.5">
                  <Check
                    className="h-3.5 w-3.5 text-[#97FCE4]"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  720p &amp; 1080p exports
                </li>
              </ul>
            </div>

            {/* Illustrative studio preview */}
            <div className="relative mx-auto w-full max-w-[460px]">
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#97FCE4]/15 blur-[110px]"
              />
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF5E7E]/10 blur-[90px]"
              />

              <div className="relative flex justify-center py-8">
                <div
                  aria-hidden="true"
                  className="absolute inset-x-14 bottom-6 top-14 rotate-6 rounded-[32px] border border-white/10"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-16 bottom-12 top-8 -rotate-6 rounded-[32px] border border-white/5"
                />

                <PhoneMock
                  tone="emerald"
                  badge="MEXC PERP"
                  ticker="PEPE/USDT"
                  roi="+318.4%"
                  pnl="+$3,450"
                  subtitle="when the leverage hits"
                  handle="@trader"
                  className="relative z-10 w-[236px] -rotate-1 sm:w-[250px]"
                  label="Illustrative preview of a 9:16 crypto PnL anime edit"
                />

                <div className="absolute left-0 top-20 z-20 hidden items-center gap-2 rounded-xl border border-white/10 bg-[#0A0A0A]/90 px-3 py-2 text-xs font-medium text-white shadow-xl backdrop-blur sm:flex">
                  <Film
                    className="h-3.5 w-3.5 text-[#97FCE4]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  9:16 · 1080p
                </div>

                <div className="absolute right-0 top-32 z-20 hidden items-center gap-2 rounded-xl border border-white/10 bg-[#0A0A0A]/90 px-3 py-2 text-xs font-medium text-white shadow-xl backdrop-blur sm:flex">
                  <CircleCheck
                    className="h-3.5 w-3.5 text-[#97FCE4]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  MP4 ready
                </div>

                <div className="absolute bottom-24 left-0 z-20 hidden items-center gap-2 rounded-xl border border-white/10 bg-[#0A0A0A]/90 px-3 py-2 text-xs font-medium text-white shadow-xl backdrop-blur sm:flex">
                  <Sparkles
                    className="h-3.5 w-3.5 text-[#C4B5FD]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  27 anime edits
                </div>

                <div className="absolute bottom-16 right-0 z-20 hidden items-center gap-2 rounded-xl border border-white/10 bg-[#0A0A0A]/90 px-3 py-2 text-xs font-medium text-white shadow-xl backdrop-blur sm:flex">
                  <LockKeyhole
                    className="h-3.5 w-3.5 text-[#97FCE4]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  Local export
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform strip */}
        <section
          aria-label="Supported PnL card platforms"
          className="border-y border-white/10 bg-white/[0.02]"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-7 gap-y-2.5 px-5 py-5 text-[11px] font-medium uppercase tracking-[0.16em] text-white/60">
            <span className="text-white/55">Works with</span>
            {[
              "Axiom",
              "MEXC Spot",
              "MEXC Futures",
              "Hyperliquid",
              "fomo",
              "GMGN / BasedBot",
              "Raw screenshots",
            ].map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-b border-white/10 py-20 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-5">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#97FCE4]">
                How it works
              </p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
                From screenshot to post in three steps.
              </h2>
              <p className="mt-4 text-pretty text-white/55">
                No timeline wrestling. Drop in your data, pick a vibe, and let
                the studio composite the rest.
              </p>
            </div>

            <ol className="mt-12 grid gap-4 md:grid-cols-3">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <li
                    key={step.number}
                    className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-transparent p-6 transition-colors hover:border-white/20"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold tabular-nums tracking-[0.18em] text-white/55">
                        {step.number}
                      </span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 transition-colors group-hover:text-[#97FCE4]">
                        <Icon
                          className="h-[18px] w-[18px]"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                    <h3 className="mt-10 text-lg font-semibold tracking-tight">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/55">
                      {step.body}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="scroll-mt-20 border-b border-white/10 bg-[#050505] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-5">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C4B5FD]">
                  Everything in the studio
                </p>
                <h2 className="mt-3 text-balance text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
                  Built for fast, scroll-stopping edits.
                </h2>
                <p className="mt-4 text-pretty text-white/55">
                  The inputs, edits, overlays, and export tools you need — in
                  one focused workspace.
                </p>
              </div>
              <Link
                href="/create"
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-white/70 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Open the studio
                <ArrowUpRight
                  className="h-4 w-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.title}
                    className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 transition-colors hover:border-white/20 hover:bg-white/[0.045]"
                  >
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${feature.accent}`}
                    >
                      <Icon
                        className="h-[18px] w-[18px]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>
                    <h3 className="mt-5 text-base font-semibold tracking-tight">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/55">
                      {feature.body}
                    </p>
                  </article>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.025] p-5 text-sm text-white/55 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#97FCE4]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <p>
                  Public wallet verification only reads on-chain data. Never
                  enter private keys or seed phrases anywhere.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-white/60">
                <Zap
                  className="h-3.5 w-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                No signup required
              </span>
            </div>
          </div>
        </section>

        {/* Editz Library showcase */}
        <section
          id="editz"
          className="relative scroll-mt-20 overflow-hidden border-b border-white/10 py-20 sm:py-24"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/3 h-[26rem] w-[42rem] -translate-x-1/2 rounded-full bg-[#C4B5FD]/10 blur-[120px]"
          />
          <div className="relative mx-auto max-w-6xl px-5">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#FDE68A]">
                Editz Library
              </p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
                One feed. Every vibe.
              </h2>
              <p className="mt-4 text-pretty text-white/55">
                27 anime edits in the library, from clean mono cards to full
                neon drops. Pick one and it snaps to your project length.
              </p>
            </div>

            <div className="mt-14 grid grid-cols-2 items-center gap-5 sm:grid-cols-3 sm:gap-10">
              <div className="flex justify-center">
                <PhoneMock
                  tone="emerald"
                  badge="MEXC PERP"
                  ticker="PEPE/USDT"
                  roi="+318.4%"
                  pnl="+$3,450"
                  subtitle="when the leverage hits"
                  handle="@trader"
                  className="w-full max-w-[190px] -rotate-2 sm:max-w-[210px]"
                />
              </div>
              <div className="hidden justify-center sm:flex">
                <PhoneMock
                  tone="rose"
                  badge="HYPERLIQUID"
                  ticker="HYPE-PERP"
                  roi="+246.1%"
                  pnl="+$8,920"
                  subtitle="short squeeze season"
                  handle="@hypewhale"
                  className="w-full max-w-[230px]"
                />
              </div>
              <div className="flex justify-center">
                <PhoneMock
                  tone="amber"
                  badge="BOT PNL"
                  ticker="WIF"
                  roi="+820.0%"
                  pnl="+$6,150"
                  subtitle="one wallet. one mission."
                  handle="GMGN · @trader"
                  className="w-full max-w-[190px] rotate-2 sm:max-w-[210px]"
                />
              </div>
            </div>

            <p className="mt-8 text-center text-xs text-white/55">
              Illustrative previews. Pick from the anime edits in the studio or
              bring your own clip.
            </p>

            <div className="mt-10 flex justify-center">
              <CreateCta
                label="Create with an anime edit"
                size="md"
                placement="editz"
              />
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="scroll-mt-20 border-b border-white/10 bg-[#050505] py-20 sm:py-24"
        >
          <div className="mx-auto grid max-w-6xl gap-10 px-5 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#97FCE4]">
                FAQ
              </p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
                Questions, answered.
              </h2>
              <p className="mt-4 text-pretty text-white/55">
                Everything you need to know before your first export.
              </p>
            </div>

            <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.02]">
              {FAQS.map((faq) => (
                <details key={faq.question} className="group px-5 py-1">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-left text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-base [&::-webkit-details-marker]:hidden">
                    {faq.question}
                    <Plus
                      className="h-4 w-4 shrink-0 text-white/60 transition-transform duration-200 group-open:rotate-45"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="pb-4 pr-8 text-sm leading-relaxed text-white/55">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="landing-grid pointer-events-none absolute inset-0 opacity-60"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[24rem] w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#97FCE4]/10 blur-[110px]"
          />
          <div className="relative mx-auto max-w-4xl px-5 py-20 text-center sm:py-28">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/70">
              <Sparkles
                className="h-3.5 w-3.5 text-[#97FCE4]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Ready when you are
            </p>
            <h2 className="mt-6 text-balance text-4xl font-bold tracking-[-0.035em] sm:text-5xl">
              Your PnL. Your edit. Your next post.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-pretty text-base text-white/55 sm:text-lg">
              Open the studio and export your first anime edit in under a
              minute.
            </p>
            <div className="mt-8 flex justify-center">
              <CreateCta
                label="Create your edit"
                size="lg"
                placement="final-cta"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-black">
        <div className="mx-auto max-w-6xl px-5 py-10">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 rounded-lg text-base font-semibold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-white text-black">
                  <Sparkles
                    className="h-3.5 w-3.5"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </span>
                {appConfig.brand.name}
              </Link>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/60">
                Anime edits for your crypto PnL. Created in your browser, ready
                for the feed.
              </p>
            </div>

            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-white/55"
            >
              <Link
                href="/create"
                className="transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Create studio
              </Link>
              <Link
                href="/legal#terms"
                className="transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Terms
              </Link>
              <Link
                href="/legal#privacy"
                className="transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Privacy
              </Link>
              <Link
                href="/legal#disclaimer"
                className="transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Disclaimer
              </Link>
              <a
                href="https://github.com/DavidErameh/pnl-palour"
                target="_blank"
                rel="noreferrer"
                className="transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                GitHub
              </a>
            </nav>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} {appConfig.brand.name}. All rights
              reserved.
            </p>
            <p>
              Not financial advice. Only upload media you own or have permission
              to use.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
