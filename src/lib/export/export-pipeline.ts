import type { ExportTierConfig } from "@/config/app.config";
import { exportWithFfmpegFallback } from "./ffmpeg-fallback";
import { exportWithWebCodecs, type ExportParams } from "./webcodecs-export";

export function estimateExportSizeMb(
  tier: ExportTierConfig,
  durationMs: number,
  muteAudio: boolean
): number {
  const durationSec = durationMs / 1000;
  const totalBps =
    tier.videoBitrateBps + (muteAudio ? 0 : tier.audioBitrateBps);
  return Math.max(0.4, (totalBps * durationSec) / 8 / (1024 * 1024));
}

export async function runExportPipeline(params: ExportParams): Promise<{
  bytes: Uint8Array;
  encoder: "webcodecs" | "ffmpeg";
}> {
  if (typeof VideoEncoder !== "undefined") {
    try {
      const bytes = await exportWithWebCodecs(params);
      return { bytes, encoder: "webcodecs" };
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message === "EXPORT_ABORTED" || params.signal.aborted)
      ) {
        throw err;
      }
      // Fall through to ffmpeg.wasm fallback
    }
  }

  const bytes = await exportWithFfmpegFallback(params);
  return { bytes, encoder: "ffmpeg" };
}
