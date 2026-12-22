import type { MediaAdjustments } from "./types";

const SVG_NS = "http://www.w3.org/2000/svg";
const SHARPEN_FILTER_ID = "pnlpalour-sharpen";

let sharpenMatrixEl: SVGFEConvolveMatrixElement | null = null;
let sharpenKernel = "";

/**
 * Lazily injects a 3x3 unsharp-mask convolution filter and returns its CSS
 * `url(#…)` reference. The kernel is only rewritten when the amount changes so
 * 60fps previews do not thrash the DOM.
 */
function getSharpenFilterUrl(sharpness: number): string | null {
  if (typeof document === "undefined") return null;

  const amount = Math.min(1, Math.max(0, sharpness)) * 1.5;
  if (amount < 0.01) return null;

  if (!sharpenMatrixEl) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.position = "absolute";
    svg.style.width = "0";
    svg.style.height = "0";
    svg.style.overflow = "hidden";
    svg.style.pointerEvents = "none";

    const defs = document.createElementNS(SVG_NS, "defs");
    const filter = document.createElementNS(SVG_NS, "filter");
    filter.setAttribute("id", SHARPEN_FILTER_ID);
    filter.setAttribute("x", "0");
    filter.setAttribute("y", "0");
    filter.setAttribute("width", "100%");
    filter.setAttribute("height", "100%");
    filter.setAttribute("color-interpolation-filters", "sRGB");

    const convolve = document.createElementNS(SVG_NS, "feConvolveMatrix");
    convolve.setAttribute("order", "3");
    convolve.setAttribute("preserveAlpha", "true");

    filter.appendChild(convolve);
    defs.appendChild(filter);
    svg.appendChild(defs);
    document.body.appendChild(svg);

    sharpenMatrixEl = convolve;
  }

  const edge = -amount;
  const center = 1 + 4 * amount;
  const kernel = `0 ${edge} 0 ${edge} ${center} ${edge} 0 ${edge} 0`;
  if (kernel !== sharpenKernel) {
    sharpenMatrixEl.setAttribute("kernelMatrix", kernel);
    sharpenKernel = kernel;
  }

  return `url(#${SHARPEN_FILTER_ID})`;
}

/**
 * Canvas `ctx.filter` value for the clip only (card, captions and watermark stay
 * untouched). Returns "none" when every adjustment is neutral.
 */
export function buildMediaFilter(
  adjustments?: MediaAdjustments | null
): string {
  if (!adjustments) return "none";

  const parts: string[] = [];
  if (Math.abs(adjustments.brightness - 1) > 0.001) {
    parts.push(`brightness(${adjustments.brightness.toFixed(3)})`);
  }
  if (Math.abs(adjustments.contrast - 1) > 0.001) {
    parts.push(`contrast(${adjustments.contrast.toFixed(3)})`);
  }
  if (Math.abs(adjustments.saturation - 1) > 0.001) {
    parts.push(`saturate(${adjustments.saturation.toFixed(3)})`);
  }

  const sharpen = getSharpenFilterUrl(adjustments.sharpness);
  if (sharpen) parts.push(sharpen);

  return parts.length > 0 ? parts.join(" ") : "none";
}

export function isNeutralAdjustments(
  adjustments?: MediaAdjustments | null
): boolean {
  if (!adjustments) return true;
  return (
    Math.abs(adjustments.brightness - 1) <= 0.001 &&
    Math.abs(adjustments.contrast - 1) <= 0.001 &&
    Math.abs(adjustments.saturation - 1) <= 0.001 &&
    adjustments.sharpness <= 0.01
  );
}

/**
 * Presets ship a monochrome grade (fx.grayscale ≈ 1). Let the user's saturation
 * control dial that grade down so raising Saturation actually brings color back
 * instead of grading an already-gray image:
 *   0 → fully gray, 1 → preset grayscale, 2 → full color.
 */
export function adjustGrayscaleForSaturation(
  presetGrayscale: number,
  saturation: number
): number {
  const g = Math.min(1, Math.max(0, presetGrayscale));
  const s = Math.max(0, Math.min(2, saturation));
  if (s <= 1) {
    return Math.min(1, g + (1 - g) * (1 - s));
  }
  return g * Math.max(0, 2 - s);
}
