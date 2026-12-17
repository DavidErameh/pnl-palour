import type { PresetManifest } from "@/lib/schemas";
import type { TradeMood } from "./types";

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function renderProceduralAnimeBg(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeMs: number,
  preset: PresetManifest,
  mood: TradeMood,
  cutFlash: number
): void {
  const isDrop = timeMs >= preset.dropAtMs;
  const isRiser =
    timeMs >= preset.phases.riser.startMs &&
    timeMs < preset.phases.riser.endMs;

  const accentHex = mood === "win" ? "#22FF88" : "#FF3B5C";
  const accentSoft =
    mood === "win" ? "rgba(34, 255, 136, 0.22)" : "rgba(255, 59, 92, 0.24)";
  const accentStrong =
    mood === "win" ? "rgba(34, 255, 136, 0.65)" : "rgba(255, 59, 92, 0.7)";

  // 1. Base dark ink gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, "#050608");
  bgGrad.addColorStop(0.5, isDrop ? "#101318" : "#090B0F");
  bgGrad.addColorStop(1, "#030406");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.44;
  const t = timeMs / 1000;

  // 2. Manga radial aura behind the focal area
  const auraRadius = isDrop ? 760 + cutFlash * 220 : isRiser ? 520 : 420;
  const aura = ctx.createRadialGradient(cx, cy, 20, cx, cy, auraRadius);
  aura.addColorStop(0, isDrop ? accentStrong : accentSoft);
  aura.addColorStop(0.45, "rgba(255, 255, 255, 0.06)");
  aura.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, width, height);

  // 3. Perspective floor / horizon grid in lower third
  ctx.save();
  const horizonY = height * 0.62;
  ctx.strokeStyle = isDrop
    ? accentSoft
    : "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = isDrop ? 2 : 1.2;

  const numRays = 14;
  for (let i = -numRays; i <= numRays; i++) {
    const spread = (i / numRays) * width * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, horizonY);
    ctx.lineTo(cx + spread, height);
    ctx.stroke();
  }

  const speed = isDrop ? 2.8 : isRiser ? 1.8 : 0.7;
  const scrollPhase = (t * speed) % 1;
  for (let r = 0; r < 10; r++) {
    const p = (r + scrollPhase) / 10;
    const y = horizonY + Math.pow(p, 2.1) * (height - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Geometric anime crest / silhouette rings
  ctx.save();
  ctx.translate(cx, cy);
  const rot = t * (isDrop ? 1.1 : isRiser ? 0.6 : 0.18);
  ctx.rotate(rot);

  ctx.strokeStyle = isDrop
    ? "rgba(255, 255, 255, 0.28)"
    : "rgba(255, 255, 255, 0.11)";
  ctx.lineWidth = isDrop ? 3 : 1.5;

  const ringRadius = isDrop ? 380 + cutFlash * 50 : 330;
  ctx.beginPath();
  ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Inner rotating polygon
  ctx.rotate(-rot * 2.1);
  ctx.strokeStyle = isDrop ? accentHex : "rgba(255,255,255,0.16)";
  ctx.lineWidth = isDrop ? 2.5 : 1.2;
  ctx.beginPath();
  const sides = 6;
  for (let i = 0; i <= sides; i++) {
    const angle = (i / sides) * Math.PI * 2;
    const rad = ringRadius * 0.76;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  // 5. Kinetic anime speed-lines (converging toward center)
  ctx.save();
  const lineCount = isDrop ? 84 : isRiser ? 54 : 28;
  const frameBucket = Math.floor(timeMs / (isDrop ? 42 : 90));

  for (let i = 0; i < lineCount; i++) {
    const n1 = seededNoise(i * 3.1 + frameBucket * 1.7);
    const n2 = seededNoise(i * 7.3 + frameBucket * 2.9);
    const angle = n1 * Math.PI * 2;
    const innerDist = (isDrop ? 230 : 340) + n2 * 180;
    const outerDist = 1150;

    const x1 = cx + Math.cos(angle) * innerDist;
    const y1 = cy + Math.sin(angle) * innerDist;
    const x2 = cx + Math.cos(angle) * outerDist;
    const y2 = cy + Math.sin(angle) * outerDist;

    ctx.strokeStyle =
      i % 7 === 0 && isDrop
        ? accentStrong
        : `rgba(255, 255, 255, ${isDrop ? 0.12 + n2 * 0.28 : 0.05 + n2 * 0.09})`;
    ctx.lineWidth = isDrop ? 1.5 + n2 * 4.5 : 1 + n2 * 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();

  // 6. Katana slash / impact arcs on beat cuts
  if (isDrop && cutFlash > 0.15) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, cutFlash * 0.85);
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 6 * cutFlash;
    const slashSeed = Math.floor(timeMs / 120);
    const yStart = height * (0.2 + seededNoise(slashSeed) * 0.5);
    const yEnd = height * (0.2 + seededNoise(slashSeed + 5) * 0.5);
    ctx.beginPath();
    ctx.moveTo(-40, yStart);
    ctx.lineTo(width + 40, yEnd);
    ctx.stroke();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-40, yStart + 14);
    ctx.lineTo(width + 40, yEnd + 14);
    ctx.stroke();
    ctx.restore();
  }

  // 7. Subtle manga halftone dots in corners
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
  const step = 36;
  for (let y = 24; y < 340; y += step) {
    for (let x = 24; x < width; x += step) {
      const r = Math.max(0.8, 3.2 * (1 - y / 340));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
