"use client";

import { forwardRef, type InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  highlighted?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, highlighted = false, id, className = "", ...props },
  ref
) {
  const borderCls = error
    ? "border-[#F87171]"
    : highlighted
      ? "border-[#FBBF24]"
      : "border-[#2E2E2E] focus:border-white";

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium uppercase tracking-[0.04em] text-[#A3A3A3]"
        >
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={`w-full h-10 px-3 rounded-[10px] bg-[#141414] border text-sm text-white placeholder:text-[#6B6B6B] tabular-nums transition-colors duration-150 ease-out focus:outline-none focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 disabled:opacity-40 disabled:cursor-not-allowed ${borderCls} ${className}`}
        {...props}
      />
      {error && (
        <p className="text-xs text-[#F87171]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});
