import Link from "next/link";
import { Sparkles } from "lucide-react";
import { appConfig } from "@/config/app.config";
import { CreateCta } from "./CreateCta";
import { MobileMenu } from "./MobileMenu";

const NAV_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#editz", label: "Editz Library" },
  { href: "#faq", label: "FAQ" },
];

export function LandingNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Link
          href="/"
          aria-label={`${appConfig.brand.name} home`}
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-white text-black">
            <Sparkles className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight text-white">
            {appConfig.brand.name}
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm text-white/60 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <CreateCta size="sm" placement="nav" />
          </div>
          <MobileMenu links={NAV_LINKS} />
        </div>
      </div>
    </header>
  );
}
