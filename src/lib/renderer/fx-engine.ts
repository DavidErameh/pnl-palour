import type { PhaseFx, PresetManifest } from "@/lib/schemas";

export type TimelinePhase = "buildup" | "riser" | "drop";

export function getPhaseAtTime(
  preset: PresetManifest,
  timeMs: number
): { phase: TimelinePhase; fx: PhaseFx } {
  if (timeMs >= preset.phases.drop.startMs) {
    return { phase: "drop", fx: preset.fx.drop };
  }
  if (timeMs >= preset.phases.riser.startMs) {
    return { phase: "riser", fx: preset.fx.riser };
  }
  return { phase: "buildup", fx: preset.fx.buildup };
}

export function getCutFlashIntensity(
  cutMarkersMs: number[],
  timeMs: number
): number {
  let maxFlash = 0;
  for (const marker of cutMarkersMs) {
    const dt = timeMs - marker;
    if (dt >= 0 && dt < 220) {
      const flash = 1 - dt / 220;
      if (flash > maxFlash) maxFlash = flash;
    }
  }
  return maxFlash;
}

export function isInvertImpactFrame(
  preset: PresetManifest,
  fx: PhaseFx,
  timeMs: number
): boolean {
  if (!fx.invertFlash) return false;
  // Brief 48ms negative-invert flash right at dropAtMs and every 2nd drop cut
  const dropDt = timeMs - preset.dropAtMs;
  if (dropDt >= 0 && dropDt < 55) return true;

  for (let i = 0; i < preset.cutMarkersMs.length; i++) {
    const marker = preset.cutMarkersMs[i]!;
    if (marker >= preset.dropAtMs && i % 2 === 0) {
      const dt = timeMs - marker;
      if (dt >= 0 && dt < 40) return true;
    }
  }
  return false;
}

export function computeCameraTransform(
  fx: PhaseFx,
  cutFlash: number,
  timeMs: number
): { scale: number; offsetX: number; offsetY: number } {
  const pulse = Math.sin((timeMs / 1000) * 6.2) * 0.5 + 0.5;
  const scale = 1 + fx.zoomPulse * (0.4 + 0.6 * cutFlash + 0.25 * pulse);

  const shakeAmp = fx.shakePx * (0.25 + 0.75 * cutFlash);
  const offsetX =
    shakeAmp > 0 ? Math.sin(timeMs * 0.173) * shakeAmp : 0;
  const offsetY =
    shakeAmp > 0 ? Math.cos(timeMs * 0.239) * shakeAmp : 0;

  return { scale, offsetX, offsetY };
}

let grainCanvas: HTMLCanvasElement | null = null;

function getGrainPatternCanvas(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  if (grainCanvas) return grainCanvas;

  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const gctx = c.getContext("2d");
  if (!gctx) return null;

  const img = gctx.createImageData(size, size);
  let seed = 1337;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = (seed & 255) > 128 ? 255 : 0;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 28;
  }
  gctx.putImageData(img, 0, 0);
  grainCanvas = c;
  return grainCanvas;
}

/**
 * Applies Canvas-safe visual FX without relying on CSS filters or ctx.filter,
 * ensuring identical output across Safari, Chrome, Firefox, and offline export.
 */
export function applyCanvasSafeFx(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  preset: PresetManifest,
  fx: PhaseFx,
  timeMs: number,
  cutFlash: number
): void {
  // 1. Monochrome / Desaturation pass (Canvas-safe composite)
  if (fx.grayscale > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = "saturation";
    ctx.fillStyle = `rgba(128, 128, 128, ${Math.min(1, fx.grayscale)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 2. Contrast & Brightness boost (Canvas-safe soft-light / multiply)
  if (fx.contrast > 1.05) {
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = Math.min(0.45, (fx.contrast - 1) * 0.35);
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (fx.brightness < 0.98) {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.65, 1 - fx.brightness)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 3. RGB Split / Chromatic Aberration edge ghosting
  const split = fx.rgbSplitPx * (0.35 + 0.65 * cutFlash);
  if (split >= 1.5) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#FF004D";
    ctx.fillRect(-split, 0, split * 2.5, height);
    ctx.fillRect(width - split * 1.5, 0, split * 2.5, height);
    ctx.fillStyle = "#00F0FF";
    ctx.fillRect(split, 0, split * 2, height);
    ctx.fillRect(width - split * 3, 0, split * 2, height);
    ctx.restore();
  }

  // 4. Radial Flash on beat cuts
  if (cutFlash > 0.2) {
    ctx.save();
    const flashAlpha = (cutFlash - 0.2) * 0.38;
    const radGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      10,
      width * 0.5,
      height * 0.45,
      width * 0.85
    );
    radGrad.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha})`);
    radGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 5. Negative-Invert Impact Frame
  if (isInvertImpactFrame(preset, fx, timeMs)) {
    ctx.save();
    ctx.globalCompositeOperation = "difference";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 6. Vignette
  if (fx.vignette > 0.02) {
    ctx.save();
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      width * 0.25,
      width * 0.5,
      height * 0.48,
      height * 0.72
    );
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, `rgba(0, 0, 0, ${Math.min(0.95, fx.vignette)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 7. Film Grain / Halftone Noise
  if (fx.grain > 0.02) {
    const grain = getGrainPatternCanvas();
    if (grain) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.6, fx.grain * 1.6);
      const pattern = ctx.createPattern(grain, "repeat");
      if (pattern) {
        const ox = Math.floor(Math.sin(timeMs * 0.7) * 48);
        const oy = Math.floor(Math.cos(timeMs * 1.1) * 48);
        ctx.translate(ox, oy);
        ctx.fillStyle = pattern;
        ctx.fillRect(-ox, -oy, width, height);
      }
      ctx.restore();
    }
  }
}
