import { appConfig } from "@/config/app.config";

type PhoneTone = "emerald" | "rose" | "amber" | "violet";

interface PhoneMockProps {
  badge: string;
  ticker: string;
  roi: string;
  pnl: string;
  subtitle: string;
  handle: string;
  tone: PhoneTone;
  className?: string;
  label?: string;
}

const TONES: Record<
  PhoneTone,
  { bg: string; orb: string; accent: string; border: string }
> = {
  emerald: {
    bg: "from-[#0c2a25] via-[#071411] to-[#030605]",
    orb: "bg-[#97FCE4]/25",
    accent: "text-[#97FCE4]",
    border: "border-[#97FCE4]/20",
  },
  rose: {
    bg: "from-[#2a0d18] via-[#14070b] to-[#050203]",
    orb: "bg-[#FF5E7E]/25",
    accent: "text-[#FF8FA3]",
    border: "border-[#FF5E7E]/20",
  },
  amber: {
    bg: "from-[#2a1e06] via-[#151004] to-[#060402]",
    orb: "bg-[#FBBF24]/25",
    accent: "text-[#FDE68A]",
    border: "border-[#FBBF24]/20",
  },
  violet: {
    bg: "from-[#1b1236] via-[#0d0920] to-[#04030a]",
    orb: "bg-[#A78BFA]/25",
    accent: "text-[#C4B5FD]",
    border: "border-[#C4B5FD]/20",
  },
};

export function PhoneMock({
  badge,
  ticker,
  roi,
  pnl,
  subtitle,
  handle,
  tone,
  className = "",
  label,
}: PhoneMockProps) {
  const t = TONES[tone];

  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`relative aspect-[9/16] overflow-hidden rounded-[26px] border border-white/15 bg-gradient-to-b ${t.bg} shadow-[0_30px_80px_-24px_rgba(0,0,0,0.95)] ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "repeating-linear-gradient(115deg, transparent 0 14px, rgba(255,255,255,0.07) 14px 15px)",
        }}
      />
      <div
        aria-hidden="true"
        className={`absolute -right-12 top-10 h-44 w-44 rounded-full blur-3xl ${t.orb}`}
      />
      <div
        aria-hidden="true"
        className={`absolute -left-12 bottom-20 h-40 w-40 rounded-full blur-3xl ${t.orb}`}
      />

      <div className="relative flex h-full flex-col p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-md border border-white/15 bg-black/40 px-2 py-1 text-[8px] font-semibold uppercase tracking-wider text-white backdrop-blur sm:text-[9px]">
            {badge}
          </span>
          <span className="rounded-md border border-white/10 bg-black/35 px-2 py-1 text-[8px] font-medium text-white/70 backdrop-blur sm:text-[9px]">
            9:16
          </span>
        </div>

        <div className="mt-7 sm:mt-9">
          <p className="text-[8px] uppercase tracking-[0.2em] text-white/60 sm:text-[9px]">
            Ticker
          </p>
          <p className="mt-1 truncate text-xl font-extrabold tracking-tight text-white sm:text-2xl">
            {ticker}
          </p>

          <div
            className={`mt-4 rounded-2xl border bg-black/35 p-3 backdrop-blur-sm sm:mt-5 sm:p-4 ${t.border}`}
          >
            <p className="text-[9px] uppercase tracking-[0.16em] text-white/60 sm:text-[10px]">
              ROI
            </p>
            <p
              className={`mt-1 text-2xl font-black tracking-tight sm:text-3xl ${t.accent}`}
            >
              {roi}
            </p>
            <div className="mt-3 flex items-end justify-between border-t border-white/10 pt-2.5 sm:mt-4 sm:pt-3">
              <span className="text-[8px] uppercase tracking-[0.16em] text-white/60 sm:text-[9px]">
                PnL
              </span>
              <span className="text-base font-bold tabular-nums text-white sm:text-lg">
                {pnl}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-auto space-y-3 pb-1 text-center">
          <p className="text-balance text-xs font-bold uppercase tracking-wide text-white drop-shadow sm:text-sm">
            {subtitle}
          </p>
          <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-[8px] text-white/60 sm:text-[9px]">
            <span>{handle}</span>
            <span>{appConfig.brand.name}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
