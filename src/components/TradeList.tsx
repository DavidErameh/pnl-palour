"use client";

import { useState, type KeyboardEvent } from "react";
import type { Trade } from "@/types/ui-contracts";
import { TradeRow } from "./TradeRow";
import { Button } from "./ui/Button";

interface TradeListProps {
  trades: Trade[];
  selectedId: string | null;
  onSelect: (trade: Trade) => void;
}

export function TradeList({ trades, selectedId, onSelect }: TradeListProps) {
  const [limit, setLimit] = useState(20);
  const visible = trades.slice(0, limit);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (visible.length === 0) return;
    const currentIdx = visible.findIndex((t) => t.id === selectedId);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = visible[Math.min(visible.length - 1, currentIdx + 1)];
      if (next) onSelect(next);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = visible[Math.max(0, currentIdx - 1)];
      if (prev) onSelect(prev);
    } else if (e.key === "Enter" && currentIdx >= 0) {
      e.preventDefault();
      const cur = visible[currentIdx];
      if (cur) onSelect(cur);
    }
  }

  return (
    <div className="space-y-2">
      <div
        role="listbox"
        aria-label="Wallet trades sorted by ROI"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="space-y-1.5 max-h-[260px] overflow-y-auto pr-0.5 focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded-[10px]"
      >
        {visible.map((trade) => (
          <TradeRow
            key={trade.id}
            trade={trade}
            selected={trade.id === selectedId}
            onSelect={() => onSelect(trade)}
          />
        ))}
      </div>

      {trades.length > limit && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full"
          onClick={() => setLimit((n) => n + 20)}
        >
          Show more ({trades.length - limit} remaining)
        </Button>
      )}
    </div>
  );
}
