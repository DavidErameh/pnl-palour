export type ExportTierId = "free_720p" | "creator_1080p";

export interface ExportTierConfig {
  id: ExportTierId;
  label: string;
  width: number;
  height: number;
  fps: 30 | 60;
  videoBitrateBps: number;
  audioBitrateBps: number;
  watermarkEnabled: boolean;
}

export const appConfig = {
  brand: {
    name: process.env.NEXT_PUBLIC_APP_NAME || "pnlpalour",
    tagline: "Turn any PnL card into a beat-synced anime edit in seconds.",
    watermarkText: process.env.NEXT_PUBLIC_WATERMARK_TEXT || "@pnlpalour",
    siteUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  },
  features: {
    // Flip via .env when ready; zero-key defaults keep local dev & launch instant.
    enableCloudOcr: process.env.NEXT_PUBLIC_ENABLE_CLOUD_OCR === "true",
    enableHyperliquidVerify:
      process.env.NEXT_PUBLIC_ENABLE_HYPERLIQUID_VERIFY !== "false",
    enableWatermark: process.env.NEXT_PUBLIC_ENABLE_WATERMARK !== "false",
    enableProceduralFallback: true,
    enableByoClipUpload: true,
    enableByoAudioUpload: true,
    enableMuteForTrendingSound: true,
    enableQrFooter: true,
    defaultAnonymizeDollarSize: false,
  },
  canvas: {
    // Canonical logical render resolution; preview scales down via CSS.
    width: 1080,
    height: 1920,
    maxByoVideoBytes: 150 * 1024 * 1024, // 150 MB
    maxByoAudioBytes: 25 * 1024 * 1024, // 25 MB
    maxScreenshotBytes: 15 * 1024 * 1024, // 15 MB
  },
  exportTiers: {
    free_720p: {
      id: "free_720p",
      label: "Fast 720p (30 fps)",
      width: 720,
      height: 1280,
      fps: 30,
      videoBitrateBps: 5_000_000,
      audioBitrateBps: 128_000,
      watermarkEnabled: process.env.NEXT_PUBLIC_ENABLE_WATERMARK !== "false",
    },
    creator_1080p: {
      id: "creator_1080p",
      label: "Crisp 1080p (60 fps)",
      width: 1080,
      height: 1920,
      fps: (Number(process.env.NEXT_PUBLIC_MAX_EXPORT_FPS) === 30 ? 30 : 60) as
        | 30
        | 60,
      videoBitrateBps: 12_000_000,
      audioBitrateBps: 192_000,
      watermarkEnabled: false,
    },
  } satisfies Record<ExportTierId, ExportTierConfig>,
  affiliates: {
    axiom: process.env.NEXT_PUBLIC_REF_AXIOM || "",
    hyperliquid: process.env.NEXT_PUBLIC_REF_HYPERLIQUID || "",
    mexc: process.env.NEXT_PUBLIC_REF_MEXC || "",
    fomo: process.env.NEXT_PUBLIC_REF_FOMO || "",
    bot: process.env.NEXT_PUBLIC_REF_BOT || "",
  },
  legal: {
    byoNotice:
      "Only upload clips and audio you own or have permission to edit. Exports are generated locally in your browser.",
    verificationDisclaimer:
      "Verified badges read public on-chain state only. Never enter private keys or seed phrases.",
  },
} as const;
