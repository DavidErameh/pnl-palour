"use client";

import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-6 rounded-[14px] border border-[#1F1F1F] bg-[#141414] space-y-2">
      {icon && <div className="text-[#6B6B6B]">{icon}</div>}
      <p className="text-sm font-medium text-white">{title}</p>
      {description && (
        <p className="text-xs text-[#A3A3A3] max-w-xs">{description}</p>
      )}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
