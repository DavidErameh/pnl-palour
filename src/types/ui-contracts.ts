import type { ExportTierConfig } from "@/config/app.config";
import type { PlatformId } from "@/config/platforms.config";
import type { RenderState } from "@/lib/renderer/types";

export type FieldKey =
  | "ticker"
  | "pnlPercent"
  | "pnlUsd"
  | "side"
  | "leverage"
  | "invested"
  | "position"
  | "refHandle"
  | "chain";

export type TradeSource = "screenshot" | "wallet" | "manual";

export interface ExtractedField {
  value: string | number;
  confidence: number; // 0..1
}

export interface ParsedScreenshotResult {
  fields: Partial<Record<FieldKey, ExtractedField>>;
  platform: PlatformId;
  cutout?: ImageBitmap;
  cutoutCanvas?: HTMLCanvasElement;
  rawImage?: HTMLImageElement;
}

export interface Trade {
  id: string;
  ticker: string;
  side?: "LONG" | "SHORT";
  leverage?: string;
  pnlUsd: string;
  pnlPercent: string;
  roiNumeric: number;
  invested?: string;
  position?: string;
  dateLabel: string;
  platformId: PlatformId;
  isWin: boolean;
  verified: boolean;
  source: "hyperliquid" | "solana";
}

export interface FetchTradesResult {
  trades: Trade[];
  verified: boolean;
  providerUnavailable?: boolean;
  unavailableReason?: string;
}

export interface ExportVideoOptions {
  state: RenderState;
  tier: ExportTierConfig;
  muteAudio: boolean;
  audioBuffer: AudioBuffer | null;
}

export interface ExportProgressInfo {
  phase: "preparing" | "encoding_video" | "encoding_audio" | "muxing";
  percent: number;
  encoder: "webcodecs" | "ffmpeg" | "mock";
}

export type MockMode =
  | "off"
  | "default"
  | "low_confidence"
  | "loss"
  | "empty_wallet"
  | "error";

export interface PnLServicesAdapter {
  parseScreenshot: (file: File) => Promise<ParsedScreenshotResult>;
  fetchTrades: (address: string) => Promise<FetchTradesResult>;
  exportVideo: (
    opts: ExportVideoOptions,
    onProgress: (p: ExportProgressInfo) => void,
    signal: AbortSignal
  ) => Promise<Blob>;
}
