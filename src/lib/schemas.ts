import { z } from "zod";

export const RectSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
});

export const ExportTierSchema = z.object({
  id: z.enum(["free_720p", "creator_1080p"]),
  label: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  fps: z.union([z.literal(30), z.literal(60)]),
  videoBitrateBps: z.number().int().positive(),
  audioBitrateBps: z.number().int().positive(),
  watermarkEnabled: z.boolean(),
});

export const AppConfigSchema = z.object({
  brand: z.object({
    name: z.string().min(1),
    tagline: z.string(),
    watermarkText: z.string(),
    siteUrl: z.string(),
  }),
  features: z.object({
    enableCloudOcr: z.boolean(),
    enableHyperliquidVerify: z.boolean(),
    enableWatermark: z.boolean(),
    enableProceduralFallback: z.boolean(),
    enableByoClipUpload: z.boolean(),
    enableByoAudioUpload: z.boolean(),
    enableMuteForTrendingSound: z.boolean(),
    enableQrFooter: z.boolean(),
    defaultAnonymizeDollarSize: z.boolean(),
  }),
  canvas: z.object({
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    maxByoVideoBytes: z.number().int().positive(),
    maxByoAudioBytes: z.number().int().positive(),
    maxScreenshotBytes: z.number().int().positive(),
  }),
  exportTiers: z.object({
    free_720p: ExportTierSchema,
    creator_1080p: ExportTierSchema,
  }),
  affiliates: z.object({
    axiom: z.string(),
    hyperliquid: z.string(),
    mexc: z.string(),
    fomo: z.string(),
    bot: z.string(),
  }),
  legal: z.object({
    byoNotice: z.string(),
    verificationDisclaimer: z.string(),
  }),
});

export const SafeZoneProfileSchema = z.object({
  id: z.enum(["tiktok", "instagram_reels", "universal"]),
  label: z.string(),
  description: z.string(),
  insetsPx: z.object({
    top: z.number().nonnegative(),
    bottom: z.number().nonnegative(),
    left: z.number().nonnegative(),
    right: z.number().nonnegative(),
  }),
  blockedRects: z.array(
    z.object({
      label: z.string(),
      rect: RectSchema,
    })
  ),
  cropGuides: z.array(
    z.object({
      label: z.string(),
      rect: RectSchema,
    })
  ),
  layoutSlots: z.object({
    pnlCardZone: RectSchema,
    subtitleZone: RectSchema,
    watermarkZone: RectSchema,
  }),
});

export const SafeZonesConfigSchema = z.record(
  z.enum(["tiktok", "instagram_reels", "universal"]),
  SafeZoneProfileSchema
);

export const PlatformIdSchema = z.enum([
  "axiom",
  "mexc_spot",
  "mexc_futures",
  "hyperliquid",
  "fomo",
  "trading_bot",
  "raw_screenshot",
]);

export const PlatformFieldSpecSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(["text", "number", "select"]),
  placeholder: z.string().optional(),
  options: z.array(z.string()).optional(),
  sensitiveDollarField: z.boolean().optional(),
  required: z.boolean().optional(),
});

export const PlatformThemeConfigSchema = z.object({
  id: PlatformIdSchema,
  displayName: z.string().min(1),
  badgeText: z.string(),
  logoPath: z.string(),
  supportsOnChainVerify: z.boolean(),
  defaultFooterDomain: z.string(),
  defaultTagline: z.string(),
  colors: z.object({
    cardBg: z.string(),
    cardBorder: z.string(),
    winAccent: z.string(),
    winGlow: z.string(),
    lossAccent: z.string(),
    lossGlow: z.string(),
    labelText: z.string(),
    valueText: z.string(),
  }),
  fields: z.array(PlatformFieldSpecSchema),
  sampleValues: z.record(z.string(), z.string()),
});

export const PlatformsConfigSchema = z.record(
  PlatformIdSchema,
  PlatformThemeConfigSchema
);

export const PhaseRangeSchema = z.object({
  startMs: z.number().nonnegative(),
  endMs: z.number().positive(),
});

export const PhaseFxSchema = z.object({
  grayscale: z.number().min(0).max(1),
  contrast: z.number().min(0.1).max(4),
  brightness: z.number().min(0.1).max(3),
  vignette: z.number().min(0).max(1),
  grain: z.number().min(0).max(1),
  zoomPulse: z.number().min(0).max(0.5),
  shakePx: z.number().min(0).max(100),
  rgbSplitPx: z.number().min(0).max(60),
  invertFlash: z.boolean(),
});

export const SubtitleCueSchema = z.object({
  startMs: z.number().nonnegative(),
  endMs: z.number().positive(),
  text: z.string(),
});

export const PresetManifestSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  mood: z.enum(["win", "loss"]),
  description: z.string(),
  totalDurationMs: z.number().int().positive(),
  recommendedFps: z.union([z.literal(30), z.literal(60)]),
  phases: z.object({
    buildup: PhaseRangeSchema,
    riser: PhaseRangeSchema,
    drop: PhaseRangeSchema,
  }),
  dropAtMs: z.number().nonnegative(),
  cutMarkersMs: z.array(z.number().nonnegative()),
  fx: z.object({
    buildup: PhaseFxSchema,
    riser: PhaseFxSchema,
    drop: PhaseFxSchema,
  }),
  cardAnimation: z.object({
    introOpacity: z.number().min(0).max(1),
    dropOpacity: z.number().min(0).max(1),
    rollUpStartMs: z.number().nonnegative(),
    rollUpEndMs: z.number().positive(),
    scaleOnDrop: z.number().min(0.5).max(2),
    auraPulseOnBeat: z.boolean(),
  }),
  defaultSubtitles: z.array(SubtitleCueSchema),
  audioSlotId: z.string(),
  clipPackId: z.string(),
});

export const EditzItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  category: z.enum(["anime", "phonk", "cinema", "glitch"]).default("anime"),
  src: z.string().min(1),
  sizeMb: z.number().nonnegative(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  aspectRatio: z.enum(["9:16", "4:5", "1:1", "16:9"]),
  durationMs: z.number().int().positive(),
  recommendedFor: z.array(z.string()).default([]),
});

export const AssetManifestSchema = z.object({
  version: z.number().int().positive(),
  useProceduralFallbackIfMissing: z.boolean(),
  editz: z.array(EditzItemSchema).default([]),
  clipPacks: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        license: z.string(),
        clips: z.array(
          z.object({
            src: z.string().min(1),
            phase: z.enum(["buildup", "riser", "drop"]),
          })
        ),
      })
    )
    .default([]),
  audioTracks: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        src: z.string().min(1),
        bpm: z.number().positive(),
        dropAtMs: z.number().nonnegative(),
        license: z.string(),
      })
    )
    .default([]),
  fonts: z
    .array(
      z.object({
        family: z.string().min(1),
        src: z.string().min(1),
        fallback: z.string(),
      })
    )
    .default([]),
});

export type PresetManifest = z.infer<typeof PresetManifestSchema>;
export type SubtitleCue = z.infer<typeof SubtitleCueSchema>;
export type PhaseFx = z.infer<typeof PhaseFxSchema>;
export type EditzItem = z.infer<typeof EditzItemSchema>;
export type AssetManifest = z.infer<typeof AssetManifestSchema>;
