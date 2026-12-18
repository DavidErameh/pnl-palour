import { PLATFORMS } from "@/config/platforms.config";
import type { Rect } from "@/config/safe-zones.config";
import type { RenderState } from "./types";

function easeOutExpo(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.pow(2, -10 * t);
}

/**
 * Interpolates a formatted numeric string like "+$1.78K", "+505.94%", "-$1,420"
 * from 0 -> target value based on progress (0..1).
 */
export function interpolateFormattedValue(
  raw: string,
  progress: number
): string {
  if (progress >= 0.999) return raw;
  const match = raw.match(/^([+-]?\$?)([\d,]+(?:\.\d+)?)(.*)$/);
  if (!match) return raw;

  const prefix = match[1] ?? "";
  const numStr = (match[2] ?? "0").replace(/,/g, "");
  const suffix = match[3] ?? "";
  const target = parseFloat(numStr);
  if (Number.isNaN(target)) return raw;

  const current = target * progress;
  const decimals = numStr.includes(".")
    ? Math.min(2, numStr.split(".")[1]?.length ?? 0)
    : 0;

  const formatted =
    decimals > 0
      ? current.toFixed(decimals)
      : Math.round(current).toLocaleString("en-US");

  return `${prefix}${formatted}${suffix}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  weight = "800",
  family = "Inter, system-ui, sans-serif"
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 2;
  }
  return minSize;
}

export function renderPnlCard(
  ctx: CanvasRenderingContext2D,
  zone: Rect,
  state: RenderState,
  timeMs: number,
  cutFlash: number
): void {
  const platform = PLATFORMS[state.platformId];
  const isWin = state.mood === "win";
  const accent = isWin ? platform.colors.winAccent : platform.colors.lossAccent;
  const glow = isWin ? platform.colors.winGlow : platform.colors.lossGlow;

  const anim = state.preset.cardAnimation;
  const isDrop = timeMs >= state.preset.dropAtMs;
  const rollProgress = easeOutExpo(
    (timeMs - anim.rollUpStartMs) /
      Math.max(1, anim.rollUpEndMs - anim.rollUpStartMs)
  );

  const opacity = isDrop ? anim.dropOpacity : anim.introOpacity;
  const beatScale =
    isDrop && anim.auraPulseOnBeat
      ? anim.scaleOnDrop + cutFlash * 0.025
      : isDrop
        ? anim.scaleOnDrop
        : 1.0;

  const cx = zone.x + zone.width / 2;
  const cy = zone.y + zone.height / 2;

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(cx, cy);
  ctx.scale(beatScale, beatScale);
  ctx.translate(-cx, -cy);

  // Cutout Hero Mode (Background-Removed Screenshot)
  if (state.cardHeroMode === "cutout" && state.media.cutoutCanvas) {
    const cutout = state.media.cutoutCanvas;
    const scale = Math.min(
      zone.width / cutout.width,
      zone.height / cutout.height
    );
    const dw = cutout.width * scale;
    const dh = cutout.height * scale;
    const dx = zone.x + (zone.width - dw) / 2;
    const dy = zone.y + (zone.height - dh) / 2;

    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = isDrop ? 32 + cutFlash * 18 : 14;
    ctx.drawImage(cutout, dx, dy, dw, dh);
    ctx.restore();
    ctx.restore();
    return;
  }

  // Raw Screenshot Overlay Mode (uncropped fallback)
  if (state.platformId === "raw_screenshot") {
    const img = state.media.rawScreenshotImg;
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = isDrop ? 38 : 16;
    drawRoundedRect(ctx, zone.x, zone.y, zone.width, zone.height, 24);
    ctx.fillStyle = "rgba(10, 12, 16, 0.72)";
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.clip();

    if (img && img.complete && img.naturalWidth > 0) {
      const scale = Math.min(
        (zone.width - 24) / img.naturalWidth,
        (zone.height - 64) / img.naturalHeight
      );
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = zone.x + (zone.width - dw) / 2;
      const dy = zone.y + (zone.height - 44 - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.font = "600 26px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        "Drop a PnL screenshot in Step 1",
        cx,
        cy
      );
    }

    const handle = state.fields.refHandle?.trim();
    if (handle) {
      ctx.fillStyle = accent;
      ctx.font = "700 22px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(handle, cx, zone.y + zone.height - 18);
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // Vector Glassmorphic Card Container (skipped when transparentCardBg is true to match reference video)
  if (!state.transparentCardBg) {
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = isDrop ? 42 + cutFlash * 20 : 18;
    drawRoundedRect(ctx, zone.x, zone.y, zone.width, zone.height, 28);
    ctx.fillStyle = platform.colors.cardBg;
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, zone.x, zone.y, zone.width, zone.height, 28);
    ctx.strokeStyle = isDrop ? accent : platform.colors.cardBorder;
    ctx.lineWidth = isDrop ? 2.8 : 1.8;
    ctx.stroke();
    ctx.clip();

    const innerGrad = ctx.createLinearGradient(
      zone.x,
      zone.y,
      zone.x,
      zone.y + zone.height
    );
    innerGrad.addColorStop(0, isWin ? "rgba(34,255,136,0.12)" : "rgba(255,59,92,0.14)");
    innerGrad.addColorStop(0.5, "rgba(255,255,255,0.02)");
    innerGrad.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = innerGrad;
    ctx.fillRect(zone.x, zone.y, zone.width, zone.height);
  } else {
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 12;
  }

  const padX = 34;
  const padY = 30;
  const innerW = zone.width - padX * 2;
  let curY = zone.y + padY;

  // Header Row: Platform Badge + Optional Chain/Side/Leverage + Verified Badge
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillStyle = platform.colors.valueText;
  ctx.font = "800 22px Inter, system-ui, sans-serif";
  ctx.fillText(platform.badgeText, zone.x + padX, curY);

  const badgeW = ctx.measureText(platform.badgeText).width;

  // Chain or Side/Leverage pill
  const pillParts: string[] = [];
  if (state.fields.chain) pillParts.push(state.fields.chain);
  if (state.fields.side) pillParts.push(state.fields.side);
  if (state.fields.leverage) pillParts.push(state.fields.leverage);
  const pillText = pillParts.join(" · ");

  if (pillText) {
    const px = zone.x + padX + badgeW + 14;
    ctx.font = "700 17px Inter, system-ui, sans-serif";
    const pw = ctx.measureText(pillText).width + 20;
    drawRoundedRect(ctx, px, curY - 2, pw, 28, 8);
    ctx.fillStyle =
      state.fields.side === "SHORT"
        ? "rgba(255, 59, 92, 0.22)"
        : "rgba(255, 255, 255, 0.12)";
    ctx.fill();
    ctx.fillStyle =
      state.fields.side === "SHORT" ? "#FF5E7E" : platform.colors.valueText;
    ctx.fillText(pillText, px + 10, curY + 4);
  }

  // Verified On-Chain Badge (right-aligned)
  if (state.verifiedMeta && platform.supportsOnChainVerify) {
    const vText = "✓ VERIFIED ON-CHAIN";
    ctx.font = "700 15px Inter, system-ui, sans-serif";
    const vw = ctx.measureText(vText).width + 18;
    const vx = zone.x + zone.width - padX - vw;
    drawRoundedRect(ctx, vx, curY - 2, vw, 28, 8);
    ctx.fillStyle = "rgba(34, 255, 136, 0.18)";
    ctx.fill();
    ctx.strokeStyle = "rgba(34, 255, 136, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#4ADE80";
    ctx.fillText(vText, vx + 9, curY + 5);
  }

  curY += 52;

  // Ticker / Market Title
  const rawTicker = (state.fields.ticker || "TOKEN").toUpperCase();
  const tickerFontSize = fitFontSize(ctx, rawTicker, innerW, 44, 24, "800");
  ctx.font = `800 ${tickerFontSize}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = platform.colors.valueText;
  ctx.fillText(rawTicker, zone.x + padX, curY);
  curY += tickerFontSize + 18;

  // Hero ROI % (Always visible, rolls up on drop)
  const rawPercent = state.fields.pnlPercent || "+0.00%";
  const animPercent = interpolateFormattedValue(rawPercent, rollProgress);
  const pctSize = fitFontSize(ctx, animPercent, innerW, 82, 38, "900");
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = isDrop ? 24 : 8;
  ctx.font = `900 ${pctSize}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = accent;
  ctx.fillText(animPercent, zone.x + padX, curY);
  ctx.restore();
  curY += pctSize + 14;

  // Dollar PnL (Masked if anonymizeDollarSize is enabled)
  const rawUsd = state.fields.pnlUsd || "";
  if (rawUsd) {
    const displayUsd = state.anonymizeDollarSize
      ? "••••••"
      : interpolateFormattedValue(rawUsd, rollProgress);
    const usdSize = fitFontSize(ctx, displayUsd, innerW, 38, 22, "800");
    ctx.font = `800 ${usdSize}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = state.anonymizeDollarSize
      ? platform.colors.labelText
      : platform.colors.valueText;
    ctx.fillText(displayUsd, zone.x + padX, curY);
    curY += usdSize + 22;
  } else {
    curY += 16;
  }

  // Secondary Metrics Row (Invested / Entry vs Position / Exit)
  const secondarySpecs = platform.fields.filter(
    (f) => f.key === "invested" || f.key === "position"
  );
  if (secondarySpecs.length > 0 && curY + 70 < zone.y + zone.height - 64) {
    const colW = innerW / secondarySpecs.length;
    secondarySpecs.forEach((spec, idx) => {
      const colX = zone.x + padX + idx * colW;
      ctx.font = "600 17px Inter, system-ui, sans-serif";
      ctx.fillStyle = platform.colors.labelText;
      ctx.fillText(spec.label.toUpperCase(), colX, curY);

      const rawVal = state.fields[spec.key] || "—";
      const val =
        state.anonymizeDollarSize && spec.sensitiveDollarField
          ? "••••"
          : rawVal;
      const valSize = fitFontSize(ctx, val, colW - 14, 26, 16, "700");
      ctx.font = `700 ${valSize}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = platform.colors.valueText;
      ctx.fillText(val, colX, curY + 24);
    });
  }

  // Footer Bar: Referral Handle + Domain/Tagline + Optional QR Code
  const footerY = zone.y + zone.height - 56;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(zone.x + padX, footerY - 12);
  ctx.lineTo(zone.x + zone.width - padX, footerY - 12);
  ctx.stroke();

  const refHandle = state.fields.refHandle?.trim() || "";
  const footerLeft = refHandle
    ? `${refHandle}  ·  ${platform.defaultFooterDomain}`
    : platform.defaultFooterDomain || platform.defaultTagline;

  ctx.font = "600 19px Inter, system-ui, sans-serif";
  ctx.fillStyle = platform.colors.labelText;
  ctx.fillText(footerLeft, zone.x + padX, footerY + 6);

  if (state.media.qrCanvas && state.fields.refUrl) {
    const qrSize = 52;
    const qx = zone.x + zone.width - padX - qrSize;
    const qy = footerY - 6;
    ctx.fillStyle = "#FFFFFF";
    drawRoundedRect(ctx, qx - 3, qy - 3, qrSize + 6, qrSize + 6, 6);
    ctx.fill();
    ctx.drawImage(state.media.qrCanvas, qx, qy, qrSize, qrSize);
  } else if (platform.defaultTagline) {
    ctx.textAlign = "right";
    ctx.fillStyle = accent;
    ctx.font = "700 18px Inter, system-ui, sans-serif";
    ctx.fillText(
      platform.defaultTagline,
      zone.x + zone.width - padX,
      footerY + 6
    );
  }

  ctx.restore();
  ctx.restore();
}
