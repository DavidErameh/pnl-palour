export interface HeliusTokenTransfer {
  fromUserAccount?: string;
  toUserAccount?: string;
  mint: string;
  tokenAmount: number;
}

export interface HeliusNativeTransfer {
  fromUserAccount?: string;
  toUserAccount?: string;
  amount: number; // lamports
}

export interface HeliusEnhancedTx {
  signature: string;
  timestamp: number;
  type: string;
  fee: number; // lamports
  tokenTransfers?: HeliusTokenTransfer[];
  nativeTransfers?: HeliusNativeTransfer[];
}

export interface SolanaTradeSummary {
  id: string;
  ticker: string;
  mint: string;
  pnlUsd: string;
  pnlPercent: string;
  roiNumeric: number;
  invested: string;
  position: string;
  isWin: boolean;
  approximate: boolean;
  verified: boolean;
  timestampMs: number;
}

const WSOL_MINT = "So11111111111111111111111111111111111111112";
const LAMPORTS_PER_SOL = 1_000_000_000;

/**
 * Weighted-average cost basis PnL calculation from Helius Enhanced Transactions.
 * Marks trades with unpriced token transfers-in as approximate (not verified).
 */
export function computeSolanaTokenPnl(
  txs: HeliusEnhancedTx[],
  walletAddress: string,
  solUsdEstimate = 180
): SolanaTradeSummary[] {
  const sorted = [...txs].sort((a, b) => a.timestamp - b.timestamp);
  const byMint = new Map<
    string,
    {
      boughtTokens: number;
      boughtSol: number;
      soldTokens: number;
      soldSol: number;
      hasTransferInWithoutSwap: boolean;
      lastTs: number;
    }
  >();

  for (const tx of sorted) {
    const transfers = tx.tokenTransfers ?? [];
    const native = tx.nativeTransfers ?? [];

    let netSolDelta = 0;
    for (const nt of native) {
      if (nt.fromUserAccount === walletAddress) {
        netSolDelta -= nt.amount / LAMPORTS_PER_SOL;
      }
      if (nt.toUserAccount === walletAddress) {
        netSolDelta += nt.amount / LAMPORTS_PER_SOL;
      }
    }

    const nonSolTransfers = transfers.filter((t) => t.mint !== WSOL_MINT);
    if (nonSolTransfers.length === 0) continue;

    for (const tt of nonSolTransfers) {
      const entry = byMint.get(tt.mint) ?? {
        boughtTokens: 0,
        boughtSol: 0,
        soldTokens: 0,
        soldSol: 0,
        hasTransferInWithoutSwap: false,
        lastTs: tx.timestamp * 1000,
      };

      entry.lastTs = Math.max(entry.lastTs, tx.timestamp * 1000);

      if (tt.toUserAccount === walletAddress && tt.tokenAmount > 0) {
        if (tx.type === "SWAP" && netSolDelta < 0) {
          entry.boughtTokens += tt.tokenAmount;
          entry.boughtSol += Math.abs(netSolDelta);
        } else {
          entry.boughtTokens += tt.tokenAmount;
          entry.hasTransferInWithoutSwap = true;
        }
      } else if (tt.fromUserAccount === walletAddress && tt.tokenAmount > 0) {
        if (tx.type === "SWAP" && netSolDelta > 0) {
          entry.soldTokens += tt.tokenAmount;
          entry.soldSol += netSolDelta;
        }
      }

      byMint.set(tt.mint, entry);
    }
  }

  const results: SolanaTradeSummary[] = [];
  for (const [mint, stats] of byMint.entries()) {
    if (stats.boughtSol <= 0.001 || stats.soldSol <= 0.001) continue;

    const avgBuySolPerToken = stats.boughtSol / Math.max(1e-9, stats.boughtTokens);
    const soldCostBasisSol = avgBuySolPerToken * Math.min(stats.soldTokens, stats.boughtTokens);
    const realizedPnlSol = stats.soldSol - soldCostBasisSol;
    const roiNumeric =
      soldCostBasisSol > 0 ? (realizedPnlSol / soldCostBasisSol) * 100 : 0;

    const pnlUsdNum = realizedPnlSol * solUsdEstimate;
    const investedUsd = soldCostBasisSol * solUsdEstimate;
    const positionUsd = stats.soldSol * solUsdEstimate;

    results.push({
      id: mint,
      ticker: `${mint.slice(0, 4)}..${mint.slice(-4)}`,
      mint,
      pnlUsd: `${pnlUsdNum >= 0 ? "+" : "-"}$${Math.abs(pnlUsdNum).toLocaleString(
        "en-US",
        { maximumFractionDigits: 0 }
      )}`,
      pnlPercent: `${roiNumeric >= 0 ? "+" : ""}${roiNumeric.toFixed(2)}%`,
      roiNumeric,
      invested: `$${investedUsd.toLocaleString("en-US", {
        maximumFractionDigits: 0,
      })}`,
      position: `$${positionUsd.toLocaleString("en-US", {
        maximumFractionDigits: 0,
      })}`,
      isWin: realizedPnlSol >= 0,
      approximate: stats.hasTransferInWithoutSwap,
      verified: !stats.hasTransferInWithoutSwap,
      timestampMs: stats.lastTs,
    });
  }

  return results.sort((a, b) => b.roiNumeric - a.roiNumeric).slice(0, 20);
}
