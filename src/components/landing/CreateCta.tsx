import Link from "next/link";
import { ArrowRight } from "lucide-react";

type CtaSize = "sm" | "md" | "lg";

interface CreateCtaProps {
  label?: string;
  size?: CtaSize;
  placement: string;
  className?: string;
}

const SIZE_CLASSES: Record<CtaSize, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-5 text-sm",
  lg: "h-14 px-7 text-base",
};

export function CreateCta({
  label = "Create",
  size = "md",
  placement,
  className = "",
}: CreateCtaProps) {
  return (
    <Link
      href="/create"
      data-cta={placement}
      className={`group inline-flex shrink-0 items-center justify-center gap-2 rounded-[12px] bg-white font-semibold text-black transition-[background-color,transform] duration-150 ease-out hover:bg-[#E5E5E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] ${SIZE_CLASSES[size]} ${className}`}
    >
      {label}
      <ArrowRight
        className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
        strokeWidth={2}
        aria-hidden="true"
      />
    </Link>
  );
}
