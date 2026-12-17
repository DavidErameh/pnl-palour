"use client";

import { appConfig } from "@/config/app.config";
import { SAFE_ZONES, type SafeZoneProfileId } from "@/config/safe-zones.config";

interface SafeZoneOverlayProps {
  safeZoneId: SafeZoneProfileId;
  visible: boolean;
}

export function SafeZoneOverlay({
  safeZoneId,
  visible,
}: SafeZoneOverlayProps) {
  if (!visible) return null;
  const profile = SAFE_ZONES[safeZoneId];
  const W = appConfig.canvas.width; // 1080
  const H = appConfig.canvas.height; // 1920

  const safeX = profile.insetsPx.left;
  const safeY = profile.insetsPx.top;
  const safeW = W - profile.insetsPx.left - profile.insetsPx.right;
  const safeH = H - profile.insetsPx.top - profile.insetsPx.bottom;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="absolute inset-0 w-full h-full pointer-events-none select-none z-10"
      aria-label={`${profile.label} Safe-Zone Mask`}
    >
      {/* Dimmed unsafe top/bottom/side margins */}
      <rect
        x={0}
        y={0}
        width={W}
        height={profile.insetsPx.top}
        fill="rgba(239, 68, 68, 0.16)"
      />
      <rect
        x={0}
        y={H - profile.insetsPx.bottom}
        width={W}
        height={profile.insetsPx.bottom}
        fill="rgba(239, 68, 68, 0.16)"
      />

      {/* Safe Boundary */}
      <rect
        x={safeX}
        y={safeY}
        width={safeW}
        height={safeH}
        fill="none"
        stroke="rgba(34, 211, 238, 0.75)"
        strokeWidth={4}
        strokeDasharray="16 10"
      />

      {/* Blocked Action Buttons */}
      {profile.blockedRects.map((b) => (
        <g key={b.label}>
          <rect
            x={b.rect.x}
            y={b.rect.y}
            width={b.rect.width}
            height={b.rect.height}
            rx={16}
            fill="rgba(239, 68, 68, 0.24)"
            stroke="rgba(248, 113, 113, 0.85)"
            strokeWidth={3}
          />
          <text
            x={b.rect.x + b.rect.width / 2}
            y={b.rect.y + b.rect.height / 2}
            textAnchor="middle"
            fill="#FCA5A5"
            fontSize={22}
            fontWeight={700}
          >
            {b.label}
          </text>
        </g>
      ))}

      {/* IG Crop Guides */}
      {profile.cropGuides.map((g) => (
        <g key={g.label}>
          <rect
            x={g.rect.x}
            y={g.rect.y}
            width={g.rect.width}
            height={g.rect.height}
            fill="none"
            stroke="rgba(250, 204, 21, 0.55)"
            strokeWidth={3}
            strokeDasharray="10 10"
          />
          <text
            x={g.rect.x + 24}
            y={g.rect.y + 34}
            fill="rgba(250, 204, 21, 0.9)"
            fontSize={22}
            fontWeight={700}
          >
            {g.label}
          </text>
        </g>
      ))}

      {/* Non-Overlapping Layout Zone Outlines */}
      <rect
        x={profile.layoutSlots.pnlCardZone.x}
        y={profile.layoutSlots.pnlCardZone.y}
        width={profile.layoutSlots.pnlCardZone.width}
        height={profile.layoutSlots.pnlCardZone.height}
        rx={24}
        fill="none"
        stroke="rgba(52, 211, 153, 0.5)"
        strokeWidth={2.5}
      />
      <rect
        x={profile.layoutSlots.subtitleZone.x}
        y={profile.layoutSlots.subtitleZone.y}
        width={profile.layoutSlots.subtitleZone.width}
        height={profile.layoutSlots.subtitleZone.height}
        rx={12}
        fill="none"
        stroke="rgba(167, 139, 250, 0.55)"
        strokeWidth={2.5}
      />
    </svg>
  );
}
