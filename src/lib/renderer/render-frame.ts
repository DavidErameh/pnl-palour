import { appConfig } from "@/config/app.config";
import { SAFE_ZONES, type Rect } from "@/config/safe-zones.config";
import { renderPnlCard } from "./card-renderer";
import {
  applyCanvasSafeFx,
  computeCameraTransform,
  getCutFlashIntensity,
  getPhaseAtTime,
} from "./fx-engine";
import { renderProceduralAnimeBg } from "./procedural-bg";
import type { RenderState } from "./types";

function drawCoverVideo(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  width: number,
  height: number
): boolean {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return false;
  }
  const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
  const dw = video.videoWidth * scale;
  const dh = video.videoHeight * scale;
  const dx = (width - dw) / 2;
  const dy = (height - dh) / 2;
  ctx.drawImage(video, dx, dy, dw, dh);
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
  const drewVideo = activeVideo
    ? drawCoverVideo(ctx, activeVideo, width, height)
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
  applyCanvasSafeFx(ctx, width, height, state.preset, fx, timeMs, cutFlash);

  // 3. PnL Vector Card Zone (non-overlapping)
  renderPnlCard(ctx, safeZone.layoutSlots.pnlCardZone, state, timeMs, cutFlash);

  // 4. Subtitle Track Zone (strictly separated from PnL Card Zone)
  renderSubtitles(ctx, safeZone.layoutSlots.subtitleZone, state, timeMs);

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
