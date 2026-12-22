import { appConfig } from "@/config/app.config";
import { SAFE_ZONES, type Rect } from "@/config/safe-zones.config";
import {
  adjustGrayscaleForSaturation,
  buildMediaFilter,
} from "./adjustments";
import { renderPnlCard } from "./card-renderer";
import {
  applyCanvasSafeFx,
  computeCameraTransform,
  getCutFlashIntensity,
  getPhaseAtTime,
} from "./fx-engine";
import { renderProceduralAnimeBg } from "./procedural-bg";
import type { RenderState } from "./types";

let blurCanvas: HTMLCanvasElement | null = null;

function drawVideoWithFit(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  width: number,
  height: number,
  fitMode: "cover" | "contain_blur",
  filter: string
): boolean {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return false;
  }

  if (fitMode === "contain_blur") {
    // Downscale-upscale blur fill (Canvas-safe across Safari & Chrome without ctx.filter)
    if (typeof document !== "undefined") {
      if (!blurCanvas) {
        blurCanvas = document.createElement("canvas");
        blurCanvas.width = 48;
        blurCanvas.height = 85;
      }
      const bctx = blurCanvas.getContext("2d");
      if (bctx) {
        const bgScale = Math.max(48 / video.videoWidth, 85 / video.videoHeight);
        const bw = video.videoWidth * bgScale;
        const bh = video.videoHeight * bgScale;
        bctx.drawImage(video, (48 - bw) / 2, (85 - bh) / 2, bw, bh);
        ctx.save();
        if (filter !== "none") ctx.filter = filter;
        ctx.globalAlpha = 0.55;
        ctx.drawImage(blurCanvas, 0, 0, width, height);
        ctx.filter = "none";
        ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    }

    const scale = Math.min(width / video.videoWidth, height / video.videoHeight);
    const dw = video.videoWidth * scale;
    const dh = video.videoHeight * scale;
    const dx = (width - dw) / 2;
    const dy = (height - dh) / 2;
    ctx.save();
    if (filter !== "none") ctx.filter = filter;
    ctx.drawImage(video, dx, dy, dw, dh);
    ctx.restore();
    return true;
  }

  const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
  const dw = video.videoWidth * scale;
  const dh = video.videoHeight * scale;
  const dx = (width - dw) / 2;
  const dy = (height - dh) / 2;
  ctx.save();
  if (filter !== "none") ctx.filter = filter;
  ctx.drawImage(video, dx, dy, dw, dh);
  ctx.restore();
  return true;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0] ?? "";

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i] ?? "";
    }
  }
  if (current) lines.push(current);
  return lines;
}

function renderSubtitles(
  ctx: CanvasRenderingContext2D,
  zone: Rect,
  state: RenderState,
  timeMs: number
): void {
  const activeCue = state.subtitles.find(
    (s) => timeMs >= s.startMs && timeMs <= s.endMs && s.text.trim().length > 0
  );
  if (!activeCue) return;

  const text = activeCue.text.trim().toUpperCase();
  const maxWidth = zone.width - 24;

  // Dynamically shrink font size if needed so subtitles NEVER overflow zone
  let fontSize = 54;
  let lines: string[] = [];
  while (fontSize >= 26) {
    ctx.font = `900 ${fontSize}px Inter, Impact, system-ui, sans-serif`;
    lines = wrapTextLines(ctx, text, maxWidth);
    const totalHeight = lines.length * (fontSize * 1.18);
    if (totalHeight <= zone.height) break;
    fontSize -= 4;
  }

  ctx.save();
  // Clip strictly to subtitleZone so captions can NEVER touch pnlCardZone
  ctx.beginPath();
  ctx.rect(zone.x, zone.y, zone.width, zone.height);
  ctx.clip();

  const lineHeight = fontSize * 1.18;
  const blockHeight = lines.length * lineHeight;
  const startY = zone.y + (zone.height - blockHeight) / 2 + fontSize * 0.85;
  const centerX = zone.x + zone.width / 2;

  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;

  lines.forEach((line, idx) => {
    const y = startY + idx * lineHeight;
    ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
    ctx.shadowBlur = 14;
    ctx.lineWidth = Math.max(6, fontSize * 0.16);
    ctx.strokeStyle = "#000000";
    ctx.strokeText(line, centerX, y);

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(line, centerX, y);
  });

  ctx.restore();
}

function renderWatermark(
  ctx: CanvasRenderingContext2D,
  zone: Rect,
  text: string
): void {
  if (!text.trim()) return;
  ctx.save();
  ctx.font = "700 22px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
  ctx.shadowBlur = 6;
  ctx.fillText(text, zone.x, zone.y + zone.height / 2);
  ctx.restore();
}

/**
 * Single Source of Truth for both live 60fps preview and offline MP4 export.
 * Renders at canonical 1080x1920 logical resolution.
 */
export function renderFrame(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  timeMs: number
): void {
  const width = appConfig.canvas.width; // 1080
  const height = appConfig.canvas.height; // 1920

  const safeZone = SAFE_ZONES[state.safeZoneId];
  const { fx } = getPhaseAtTime(state.preset, timeMs);
  const cutFlash = getCutFlashIntensity(state.preset.cutMarkersMs, timeMs);
  const cam = computeCameraTransform(fx, cutFlash, timeMs);

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Background Visual Zone (with camera zoom & shake)
  ctx.save();
  ctx.translate(width / 2 + cam.offsetX, height / 2 + cam.offsetY);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-width / 2, -height / 2);

  const activeVideo = state.media.byoVideoEl ?? state.media.manifestVideoEl;
  const mediaFilter = buildMediaFilter(state.adjustments);
  const drewVideo = activeVideo
    ? drawVideoWithFit(
        ctx,
        activeVideo,
        width,
        height,
        state.clipFitMode ?? "cover",
        mediaFilter
      )
    : false;

  if (!drewVideo) {
    renderProceduralAnimeBg(
      ctx,
      width,
      height,
      timeMs,
      state.preset,
      state.mood,
      cutFlash
    );
  }
  ctx.restore();

  // 2. Apply Canvas-safe FX (grayscale, contrast, vignette, grain, RGB split, invert)
  const saturation = state.adjustments?.saturation ?? 1;
  const fxWithAdjustments =
    Math.abs(saturation - 1) > 0.001
      ? {
          ...fx,
          grayscale: adjustGrayscaleForSaturation(fx.grayscale, saturation),
        }
      : fx;
  applyCanvasSafeFx(
    ctx,
    width,
    height,
    state.preset,
    fxWithAdjustments,
    timeMs,
    cutFlash
  );

  // 3. PnL Vector Card Zone (non-overlapping) — hidden while previewing an edit before data is added
  if (state.hasTradeData) {
    renderPnlCard(ctx, safeZone.layoutSlots.pnlCardZone, state, timeMs, cutFlash);
  }

  // 4. Subtitle Track Zone (strictly separated from PnL Card Zone) — only once PnL data exists
  if (state.hasTradeData) {
    renderSubtitles(ctx, safeZone.layoutSlots.subtitleZone, state, timeMs);
  }

  // 5. Watermark Zone (optional)
  if (state.watermarkEnabled) {
    renderWatermark(
      ctx,
      safeZone.layoutSlots.watermarkZone,
      state.watermarkText
    );
  }

  ctx.restore();
}
