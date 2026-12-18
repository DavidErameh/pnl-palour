export interface HyperliquidFill {
  coin: string;
  px: string;
  sz: string;
  side: "B" | "A";
  time: number;
  startPosition?: string;
  dir?: string;
  closedPnl: string;
  fee: string;
}

export interface ReconstructedTrade {
  id: string;
  ticker: string;
  side: "LONG" | "SHORT";
  leverage: string;
  pnlUsd: string;
  pnlPercent: string;
  roiNumeric: number;
  invested: string;
  position: string;
  isWin: boolean;
  timestampMs: number;
}

/**
 * Groups Hyperliquid userFills into closed trade summaries, handling partial closes
 * and summing closedPnl + fees. Sorted by highest ROI % descending.
 */
export function groupHyperliquidFills(
  fills: HyperliquidFill[]
): ReconstructedTrade[] {
  // Group closing fills by coin + time window (or position close events)
  const sorted = [...fills].sort((a, b) => a.time - b.time);
  const byTradeKey = new Map<
    string,
    {
      coin: string;
      side: "LONG" | "SHORT";
      closedPnl: number;
      fees: number;
      notional: number;
      weightedExit: number;
      totalSz: number;
      lastTime: number;
    }
  >();

  let bucketIndex = 0;
  const activeBucketByCoin = new Map<string, string>();

  for (const f of sorted) {
    const pnl = parseFloat(f.closedPnl ?? "0");
    const sz = parseFloat(f.sz ?? "0");
    const px = parseFloat(f.px ?? "0");
    const fee = parseFloat(f.fee ?? "0");
    const dir = f.dir ?? "";

    // Only aggregate fills that realize PnL (closes / reductions)
    if (Math.abs(pnl) < 1e-6 && !dir.toLowerCase().includes("close")) {
      continue;
    }

    const side: "LONG" | "SHORT" =
      dir.toLowerCase().includes("short") || f.side === "B"
        ? "SHORT"
        : "LONG";

    let key = activeBucketByCoin.get(f.coin);
    if (!key) {
      bucketIndex += 1;
      key = `${f.coin}-${bucketIndex}`;
      activeBucketByCoin.set(f.coin, key);
    }

    const existing = byTradeKey.get(key) ?? {
      coin: f.coin,
      side,
      closedPnl: 0,
      fees: 0,
      notional: 0,
      weightedExit: 0,
      totalSz: 0,
      lastTime: f.time,
    };

    existing.closedPnl += pnl;
    existing.fees += fee;
    existing.notional += sz * px;
    existing.weightedExit += sz * px;
    existing.totalSz += sz;
    existing.lastTime = Math.max(existing.lastTime, f.time);
    byTradeKey.set(key, existing);

    // If full close, start a fresh bucket for the next trade on this coin
    if (dir.toLowerCase().startsWith("close")) {
      const startPos = Math.abs(parseFloat(f.startPosition ?? "0"));
      if (startPos > 0 && sz >= startPos * 0.98) {
        activeBucketByCoin.delete(f.coin);
      }
    }
  }

  const trades: ReconstructedTrade[] = [];
  for (const [id, t] of byTradeKey.entries()) {
    const netPnl = t.closedPnl - t.fees;
    const avgExit = t.totalSz > 0 ? t.weightedExit / t.totalSz : 0;
    const costBasis = Math.max(1, t.notional - netPnl);
    const roiNumeric = (netPnl / costBasis) * 100;

    trades.push({
      id,
      ticker: `${t.coin}-PERP`,
      side: t.side,
      leverage: "PERP",
      pnlUsd: `${netPnl >= 0 ? "+" : "-"}$${Math.abs(netPnl).toLocaleString(
        "en-US",
        { maximumFractionDigits: 2 }
      )}`,
      pnlPercent: `${roiNumeric >= 0 ? "+" : ""}${roiNumeric.toFixed(2)}%`,
      roiNumeric,
      invested: `$${costBasis.toLocaleString("en-US", {
        maximumFractionDigits: 0,
      })}`,
      position: avgExit > 0 ? `$${avgExit.toPrecision(4)}` : "",
      isWin: netPnl >= 0,
      timestampMs: t.lastTime,
    });
  }

  return trades.sort((a, b) => b.roiNumeric - a.roiNumeric).slice(0, 25);
}
