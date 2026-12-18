"use client";

interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  id?: string;
}

/**
 * 40x22 rounded rectangle switch (6px radius, never pill-shaped).
 */
export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  id,
}: SwitchProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="text-sm font-medium text-white block cursor-pointer"
        >
          {label}
        </label>
        {description && (
          <p className="text-xs text-[#6B6B6B] mt-0.5">{description}</p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={`relative shrink-0 w-[40px] h-[22px] rounded-[6px] transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 disabled:opacity-40 disabled:cursor-not-allowed ${
          checked ? "bg-white" : "bg-[#262626]"
        }`}
      >
        <span
          className={`block w-4 h-4 rounded-[4px] transition-transform duration-150 ease-out ${
            checked
              ? "translate-x-[21px] bg-black"
              : "translate-x-[3px] bg-white"
          }`}
        />
      </button>
    </div>
  );
}
