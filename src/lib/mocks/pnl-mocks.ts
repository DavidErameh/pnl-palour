import type {
  ExportProgressInfo,
  ExportVideoOptions,
  FetchTradesResult,
  MockMode,
  ParsedScreenshotResult,
  Trade,
} from "@/types/ui-contracts";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getActiveMockMode(): MockMode {
  if (typeof window === "undefined") return "default";
  const param = new URLSearchParams(window.location.search).get("mock");
  if (
    param === "off" ||
    param === "default" ||
    param === "low_confidence" ||
    param === "loss" ||
    param === "empty_wallet" ||
    param === "error"
  ) {
    return param;
  }
  return "default";
}

const MOCK_TRADES_WIN: Trade[] = [
  {
    id: "hl-1",
    ticker: "ZOL-PERP",
    side: "LONG",
    leverage: "20x",
    pnlUsd: "+$1,780",
    pnlPercent: "+505.94%",
    roiNumeric: 505.94,
    invested: "$351",
    position: "$2,130",
    dateLabel: "Today, 01:14",
    platformId: "hyperliquid",
    isWin: true,
    verified: true,
    source: "hyperliquid",
  },
  {
    id: "hl-2",
    ticker: "HYPE-PERP",
    side: "LONG",
    leverage: "10x",
    pnlUsd: "+$8,920",
    pnlPercent: "+246.10%",
    roiNumeric: 246.1,
    invested: "$3,625",
    position: "$12,545",
    dateLabel: "Yesterday",
    platformId: "hyperliquid",
    isWin: true,
    verified: true,
    source: "hyperliquid",
  },
  {
    id: "hl-3",
    ticker: "SOL-PERP",
    side: "SHORT",
    leverage: "15x",
    pnlUsd: "-$420",
    pnlPercent: "-38.40%",
    roiNumeric: -38.4,
    invested: "$1,093",
    position: "$673",
    dateLabel: "2 days ago",
    platformId: "hyperliquid",
    isWin: false,
    verified: true,
    source: "hyperliquid",
  },
];

const MOCK_TRADES_LOSS: Trade[] = [
  {
    id: "hl-loss-1",
    ticker: "PEPE-PERP",
    side: "LONG",
    leverage: "25x",
    pnlUsd: "-$1,420",
    pnlPercent: "-88.40%",
    roiNumeric: -88.4,
    invested: "$1,606",
    position: "$186",
    dateLabel: "Today, 00:40",
    platformId: "hyperliquid",
    isWin: false,
    verified: true,
    source: "hyperliquid",
  },
];

export async function parseScreenshot(
  file: File
): Promise<ParsedScreenshotResult> {
  const mode = getActiveMockMode();

  if (mode === "off") {
    const [{ extractCardCutout }, { runClientOcr }] = await Promise.all([
      import("@/lib/cutout/card-cutout"),
      import("@/lib/ocr/worker"),
    ]);
    const [cutoutRes, ocrRes] = await Promise.all([
      extractCardCutout(file),
      runClientOcr(file),
    ]);
    const mapped: ParsedScreenshotResult["fields"] = {};
    for (const [k, v] of Object.entries(ocrRes.fields)) {
      mapped[k as keyof ParsedScreenshotResult["fields"]] = {
        value: v.value,
        confidence: v.confidence,
      };
    }
    return {
      fields: mapped,
      platform: ocrRes.detectedPlatform ?? "axiom",
      cutoutCanvas: cutoutRes.canvas,
    };
  }

  // Mock implementation with realistic 1.5s latency
  await delay(1500);

  if (mode === "error") {
    throw new Error(
      "Couldn't read this screenshot. Try a sharper crop or enter it manually."
    );
  }

  const { extractCardCutout } = await import("@/lib/cutout/card-cutout");
  const cutoutRes = await extractCardCutout(file).catch(() => null);

  if (mode === "loss") {
    return {
      platform: "mexc_futures",
      cutoutCanvas: cutoutRes?.canvas,
      fields: {
        ticker: { value: "PEPE/USDT", confidence: 0.96 },
        pnlPercent: { value: "-88.40%", confidence: 0.95 },
        pnlUsd: { value: "-$1,420", confidence: 0.91 },
        side: { value: "LONG", confidence: 0.98 },
        leverage: { value: "25x", confidence: 0.94 },
        refHandle: { value: "@trader", confidence: 0.89 },
      },
    };
  }

  if (mode === "low_confidence") {
    return {
      platform: "axiom",
      cutoutCanvas: cutoutRes?.canvas,
      fields: {
        ticker: { value: "ZOL", confidence: 0.94 },
        pnlPercent: { value: "+505.94%", confidence: 0.58 },
        pnlUsd: { value: "+$1.78K", confidence: 0.62 },
        side: { value: "LONG", confidence: 0.92 },
        leverage: { value: "1x", confidence: 0.88 },
        refHandle: { value: "@a6tive", confidence: 0.91 },
      },
    };
  }

  return {
    platform: "axiom",
    cutoutCanvas: cutoutRes?.canvas,
    fields: {
      ticker: { value: "ZOL", confidence: 0.97 },
      pnlPercent: { value: "+505.94%", confidence: 0.96 },
      pnlUsd: { value: "+$1.78K", confidence: 0.95 },
      side: { value: "LONG", confidence: 0.94 },
      leverage: { value: "1x", confidence: 0.91 },
      refHandle: { value: "@a6tive", confidence: 0.93 },
    },
  };
}

export async function fetchTrades(address: string): Promise<FetchTradesResult> {
  const mode = getActiveMockMode();

  if (mode === "off") {
    const isEvm = /^0x[a-fA-F0-9]{40}$/.test(address.trim());
    const endpoint = isEvm
      ? "/api/verify/hyperliquid"
      : "/api/history/solana";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: address.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 503) {
        return {
          trades: [],
          verified: false,
          providerUnavailable: true,
          unavailableReason:
            "Wallet history isn't available right now. Use a screenshot instead.",
        };
      }
      throw new Error(data.error || "Failed to load wallet trades.");
    }

    const raw = isEvm
      ? [...(data.closedTrades ?? []), ...(data.positions ?? [])]
      : (data.trades ?? []);

    const trades: Trade[] = raw.map(
      (
        t: {
          id?: string;
          ticker: string;
          side?: "LONG" | "SHORT";
          leverage?: string;
          pnlUsd: string;
          pnlPercent: string;
          roiNumeric?: number;
          invested?: string;
          position?: string;
          isWin?: boolean;
          verified?: boolean;
        },
        idx: number
      ) => ({
        id: t.id ?? `${t.ticker}-${idx}`,
        ticker: t.ticker,
        side: t.side,
        leverage: t.leverage,
        pnlUsd: t.pnlUsd,
        pnlPercent: t.pnlPercent,
        roiNumeric:
          t.roiNumeric ??
          parseFloat((t.pnlPercent || "0").replace(/[^0-9.-]/g, "")),
        invested: t.invested,
        position: t.position,
        dateLabel: "On-chain",
        platformId: isEvm ? "hyperliquid" : "axiom",
        isWin: t.isWin ?? !t.pnlPercent.startsWith("-"),
        verified: t.verified !== false,
        source: isEvm ? "hyperliquid" : "solana",
      })
    );

    trades.sort((a, b) => b.roiNumeric - a.roiNumeric);
    return { trades, verified: trades.some((t) => t.verified) };
  }

  // Mock implementation with 1s latency
  await delay(1000);

  if (mode === "error") {
    throw new Error("Couldn't reach the wallet provider. Try again.");
  }
  if (mode === "empty_wallet") {
    return { trades: [], verified: true };
  }
  if (mode === "loss") {
    return { trades: MOCK_TRADES_LOSS, verified: true };
  }
  return { trades: MOCK_TRADES_WIN, verified: true };
}

export async function exportVideo(
  opts: ExportVideoOptions,
  onProgress: (p: ExportProgressInfo) => void,
  signal: AbortSignal
): Promise<Blob> {
  const { runExportPipeline } = await import("@/lib/export/export-pipeline");
  const result = await runExportPipeline({
    ...opts,
    signal,
    onProgress: (p) => onProgress(p),
  });
  return new Blob([new Uint8Array(result.bytes)], { type: "video/mp4" });
}
