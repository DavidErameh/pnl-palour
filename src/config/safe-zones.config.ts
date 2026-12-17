export type SafeZoneProfileId = "tiktok" | "instagram_reels" | "universal";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SafeZoneProfile {
  id: SafeZoneProfileId;
  label: string;
  description: string;
  insetsPx: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  blockedRects: Array<{ label: string; rect: Rect }>;
  cropGuides: Array<{ label: string; rect: Rect }>;
  // Default non-overlapping anchor boxes at 1080x1920
  layoutSlots: {
    pnlCardZone: Rect;
    subtitleZone: Rect;
    watermarkZone: Rect;
  };
}

export const SAFE_ZONES: Record<SafeZoneProfileId, SafeZoneProfile> = {
  tiktok: {
    id: "tiktok",
    label: "TikTok In-Feed",
    description: "Clears top tabs, bottom caption stack, and right icon column.",
    insetsPx: { top: 240, bottom: 660, left: 120, right: 120 },
    blockedRects: [
      {
        label: "Action Buttons",
        rect: { x: 780, y: 840, width: 180, height: 420 },
      },
    ],
    cropGuides: [],
    layoutSlots: {
      pnlCardZone: { x: 120, y: 310, width: 640, height: 500 },
      subtitleZone: { x: 120, y: 860, width: 640, height: 190 },
      watermarkZone: { x: 120, y: 248, width: 320, height: 46 },
    },
  },
  instagram_reels: {
    id: "instagram_reels",
    label: "Instagram Reels",
    description: "Clears Reels UI and shows 3:4 / 1:1 profile grid crop guides.",
    insetsPx: { top: 269, bottom: 672, left: 65, right: 65 },
    blockedRects: [],
    cropGuides: [
      {
        label: "Profile Grid 3:4",
        rect: { x: 0, y: 240, width: 1080, height: 1440 },
      },
      {
        label: "Profile Square 1:1",
        rect: { x: 0, y: 420, width: 1080, height: 1080 },
      },
    ],
    layoutSlots: {
      pnlCardZone: { x: 110, y: 440, width: 860, height: 520 },
      subtitleZone: { x: 110, y: 1000, width: 860, height: 190 },
      watermarkZone: { x: 75, y: 278, width: 340, height: 46 },
    },
  },
  universal: {
    id: "universal",
    label: "Universal Cross-Post",
    description: "Safe across TikTok, IG Reels, and Shorts simultaneously.",
    insetsPx: { top: 288, bottom: 672, left: 120, right: 192 },
    blockedRects: [
      {
        label: "TikTok Icons",
        rect: { x: 780, y: 840, width: 180, height: 420 },
      },
    ],
    cropGuides: [
      {
        label: "IG 3:4 Grid",
        rect: { x: 0, y: 240, width: 1080, height: 1440 },
      },
    ],
    layoutSlots: {
      pnlCardZone: { x: 120, y: 340, width: 640, height: 490 },
      subtitleZone: { x: 120, y: 880, width: 640, height: 190 },
      watermarkZone: { x: 120, y: 296, width: 320, height: 44 },
    },
  },
};
