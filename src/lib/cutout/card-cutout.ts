export interface CutoutResult {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  method: "canvas_key";
  highVarianceWarning: boolean;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

/**
 * Estimates the dominant dark background color from the outer 6px border of the image,
 * then removes matching dark/flat background pixels with smooth edge feathering while
 * preserving bright text, colored pills (green/red), and saturated elements.
 */
export async function extractCardCutout(
  source: File | HTMLImageElement
): Promise<CutoutResult> {
  const img =
    source instanceof HTMLImageElement ? source : await loadImageFromFile(source);

  const maxDim = 1400;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const work = document.createElement("canvas");
  work.width = w;
  work.height = h;
  const ctx = work.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D context unavailable for cutout");

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // 1. Sample border pixels to estimate dominant background color
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  const border = Math.max(4, Math.min(16, Math.floor(Math.min(w, h) * 0.03)));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x < border || x >= w - border || y < border || y >= h - border) {
        const idx = (y * w + x) * 4;
        sumR += data[idx] ?? 0;
        sumG += data[idx + 1] ?? 0;
        sumB += data[idx + 2] ?? 0;
        count++;
      }
    }
  }

  const bgR = count > 0 ? sumR / count : 10;
  const bgG = count > 0 ? sumG / count : 12;
  const bgB = count > 0 ? sumB / count : 16;

  // Measure border variance to warn if image has complex non-uniform backdrop
  let varianceSum = 0;
  for (let y = 0; y < border; y++) {
    for (let x = 0; x < w; x += 2) {
      const idx = (y * w + x) * 4;
      const dr = (data[idx] ?? 0) - bgR;
      const dg = (data[idx + 1] ?? 0) - bgG;
      const db = (data[idx + 2] ?? 0) - bgB;
      varianceSum += Math.sqrt(dr * dr + dg * dg + db * db);
    }
  }
  const avgBorderDiff = varianceSum / Math.max(1, (border * w) / 2);
  const highVarianceWarning = avgBorderDiff > 42;

  // 2. Compute alpha mask & tight foreground bounding box
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  const lowThresh = 24;
  const highThresh = 72;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx] ?? 0;
      const g = data[idx + 1] ?? 0;
      const b = data[idx + 2] ?? 0;

      const dist = Math.sqrt(
        (r - bgR) * (r - bgR) +
          (g - bgG) * (g - bgG) +
          (b - bgB) * (b - bgB)
      );

      // Preserve saturated colors (e.g. green/red PnL pills) and bright text
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      const effectiveDist = Math.max(dist, sat * 1.15);

      let alpha = 255;
      if (effectiveDist <= lowThresh) {
        alpha = 0;
      } else if (effectiveDist < highThresh) {
        alpha = Math.round(
          ((effectiveDist - lowThresh) / (highThresh - lowThresh)) * 255
        );
      }

      data[idx + 3] = alpha;

      if (alpha > 40) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // 3. Crop to tight foreground bounds (with small padding)
  if (maxX <= minX || maxY <= minY) {
    return {
      canvas: work,
      width: w,
      height: h,
      method: "canvas_key",
      highVarianceWarning,
    };
  }

  const pad = 12;
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(w - cx, maxX - minX + pad * 2);
  const ch = Math.min(h - cy, maxY - minY + pad * 2);

  const cropped = document.createElement("canvas");
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext("2d");
  if (!cctx) {
    return {
      canvas: work,
      width: w,
      height: h,
      method: "canvas_key",
      highVarianceWarning,
    };
  }
  cctx.drawImage(work, cx, cy, cw, ch, 0, 0, cw, ch);

  return {
    canvas: cropped,
    width: cw,
    height: ch,
    method: "canvas_key",
    highVarianceWarning,
  };
}
