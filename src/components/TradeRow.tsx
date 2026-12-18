"use client";

import type { Trade } from "@/types/ui-contracts";

interface TradeRowProps {
  trade: Trade;
  selected: boolean;
  onSelect: () => void;
}

export function TradeRow({ trade, selected, onSelect }: TradeRowProps) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={onSelect}
      className={`w-full h-[56px] px-3 rounded-[10px] border flex items-center justify-between gap-3 text-left transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 ${
        selected
          ? "bg-[#1C1C1C] border-white"
          : "bg-[#141414] border-[#1F1F1F] hover:bg-[#1C1C1C]"
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-medium text-white truncate">
            {trade.ticker}
          </span>
          {trade.side && (
            <span className="px-1.5 py-0.5 rounded-[6px] bg-[#262626] text-[10px] font-medium text-[#A3A3A3]">
              {trade.side}
            </span>
          )}
        </div>
        <p className="text-xs text-[#6B6B6B] truncate">{trade.dateLabel}</p>
      </div>

      <div className="text-right shrink-0 tabular-nums">
        <div
          className={`text-sm font-semibold ${
            trade.isWin ? "text-[#4ADE80]" : "text-[#F87171]"
          }`}
        >
          {trade.pnlPercent}
        </div>
        <div className="text-xs text-[#A3A3A3]">{trade.pnlUsd}</div>
      </div>
    </button>
  );
}
