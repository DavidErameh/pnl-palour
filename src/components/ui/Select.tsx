"use client";

import { forwardRef, type SelectHTMLAttributes } from "react";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: Array<{ value: string; label: string }>;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ label, options, id, className = "", ...props }, ref) {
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
        <select
          ref={ref}
          id={id}
          className={`w-full h-10 px-3 rounded-[10px] bg-[#141414] border border-[#2E2E2E] text-sm text-white transition-colors duration-150 ease-out focus:border-white focus:outline-none focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#141414]">
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    );
  }
);
