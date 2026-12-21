import type { ExportTierId } from "@/config/app.config";
import type { PlatformId } from "@/config/platforms.config";
import type { SafeZoneProfileId } from "@/config/safe-zones.config";
import type { PresetManifest, SubtitleCue } from "@/lib/schemas";

export type TradeMood = "win" | "loss";
export type CardHeroMode = "cutout" | "vector";
export type ClipFitMode = "cover" | "contain_blur";

export interface OcrFieldConfidence {
  value: string;
  confidence: number; // 0..1
}

export interface VerifiedPositionMeta {
  address: string;
  verifiedAtIso: string;
  source: "hyperliquid" | "solana";
}

export interface RenderMediaSources {
  byoVideoEl?: HTMLVideoElement | null;
  manifestVideoEl?: HTMLVideoElement | null;
  rawScreenshotImg?: HTMLImageElement | null;
  cutoutCanvas?: HTMLCanvasElement | null;
  qrCanvas?: HTMLCanvasElement | null;
  logoImages?: Partial<Record<PlatformId, HTMLImageElement>>;
}

export interface RenderState {
  platformId: PlatformId;
  cardHeroMode: CardHeroMode;
  transparentCardBg: boolean;
  clipFitMode?: ClipFitMode;
  fields: Record<string, string>;
  mood: TradeMood;
  preset: PresetManifest;
  subtitles: SubtitleCue[];
  safeZoneId: SafeZoneProfileId;
  anonymizeDollarSize: boolean;
  exportTierId: ExportTierId;
  watermarkEnabled: boolean;
  watermarkText: string;
  verifiedMeta: VerifiedPositionMeta | null;
  media: RenderMediaSources;
}
