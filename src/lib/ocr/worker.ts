import { createWorker } from "tesseract.js";
import type { PlatformId } from "@/config/platforms.config";
import type { OcrFieldConfidence } from "@/lib/renderer/types";

export interface OcrParseResult {
  rawText: string;
  detectedPlatform: PlatformId | null;
  fields: Record<string, OcrFieldConfidence>;
}

export function extractFieldsFromOcrText(
  text: string,
  baseConfidence = 0.75
): OcrParseResult {
  const upper = text.toUpperCase();
  const fields: Record<string, OcrFieldConfidence> = {};

  // Detect platform
  let detectedPlatform: PlatformId | null = null;
  if (upper.includes("AXIOM")) detectedPlatform = "axiom";
  else if (upper.includes("HYPERLIQUID")) detectedPlatform = "hyperliquid";
  else if (upper.includes("MEXC") && (upper.includes("LONG") || upper.includes("SHORT")))
    detectedPlatform = "mexc_futures";
  else if (upper.includes("MEXC")) detectedPlatform = "mexc_spot";
  else if (upper.includes("FOMO")) detectedPlatform = "fomo";
  else if (upper.includes("GMGN") || upper.includes("BASEDBOT"))
    detectedPlatform = "trading_bot";

  // Extract ROI %
  const pctMatch = text.match(/([+-]?\s*\d{1,5}(?:[.,]\d{1,2})?\s*%)/);
  if (pctMatch?.[1]) {
    fields.pnlPercent = {
      value: pctMatch[1].replace(/\s+/g, ""),
      confidence: Math.min(0.95, baseConfidence),
    };
  }

  // Extract Dollar PnL (+$1,780 or -$420.50 or +$1.78K)
  const usdMatch = text.match(/([+-]?\s*\$\s*\d[\d,]*(?:\.\d+)?\s*[KkMm]?)/);
  if (usdMatch?.[1]) {
    fields.pnlUsd = {
      value: usdMatch[1].replace(/\s+/g, ""),
      confidence: Math.min(0.9, baseConfidence),
    };
  }

  // Extract Side (LONG / SHORT)
  if (/\bLONG\b/i.test(text)) {
    fields.side = { value: "LONG", confidence: 0.92 };
  } else if (/\bSHORT\b/i.test(text)) {
    fields.side = { value: "SHORT", confidence: 0.92 };
  }

  // Extract Leverage (e.g., 25x, 10X)
  const levMatch = text.match(/\b(\d{1,3}\s*[xX])\b/);
  if (levMatch?.[1]) {
    fields.leverage = {
      value: levMatch[1].replace(/\s+/g, "").toLowerCase(),
      confidence: 0.88,
    };
  }

  // Extract Ticker (e.g., BTC/USDT, HYPE-PERP, $BONK, or uppercase 2-8 char token)
  const pairMatch = text.match(/\b([A-Z0-9]{2,10}(?:\/USDT|-PERP|\/USD))\b/i);
  const dollarTicker = text.match(/\$([A-Z]{2,10})\b/);
  if (pairMatch?.[1]) {
    fields.ticker = { value: pairMatch[1].toUpperCase(), confidence: 0.85 };
  } else if (dollarTicker?.[1]) {
    fields.ticker = { value: dollarTicker[1].toUpperCase(), confidence: 0.8 };
  }

  // Extract @handle
  const handleMatch = text.match(/(@[a-zA-Z0-9_]{2,24})/);
  if (handleMatch?.[1]) {
    fields.refHandle = { value: handleMatch[1], confidence: 0.82 };
  }

  return { rawText: text, detectedPlatform, fields };
}

export async function runClientOcr(
  file: File,
  onProgress?: (pct: number) => void
): Promise<OcrParseResult> {
  const worker = await createWorker("eng", 1, {
    logger: (m) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        onProgress?.(Math.round(m.progress * 100));
      }
    },
  });

  try {
    const {
      data: { text, confidence },
    } = await worker.recognize(file);
    const normConf = Math.max(0.3, Math.min(0.99, (confidence || 70) / 100));
    return extractFieldsFromOcrText(text, normConf);
  } finally {
    await worker.terminate();
  }
}
