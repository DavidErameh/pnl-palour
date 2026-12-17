export type PlatformId =
  | "axiom"
  | "mexc_spot"
  | "mexc_futures"
  | "hyperliquid"
  | "fomo"
  | "trading_bot"
  | "raw_screenshot";

export interface PlatformFieldSpec {
  key: string;
  label: string;
  type: "text" | "number" | "select";
  placeholder?: string;
  options?: string[];
  sensitiveDollarField?: boolean; // Hidden when "Anonymize $ Size" is toggled ON
  required?: boolean;
}

export interface PlatformThemeConfig {
  id: PlatformId;
  displayName: string;
  badgeText: string;
  logoPath: string; // Optional SVG under public/assets/logos/; falls back to drawn mark
  supportsOnChainVerify: boolean;
  defaultFooterDomain: string;
  defaultTagline: string;
  colors: {
    cardBg: string;
    cardBorder: string;
    winAccent: string;
    winGlow: string;
    lossAccent: string;
    lossGlow: string;
    labelText: string;
    valueText: string;
  };
  fields: PlatformFieldSpec[];
  sampleValues: Record<string, string>;
}

export const PLATFORMS: Record<PlatformId, PlatformThemeConfig> = {
  axiom: {
    id: "axiom",
    displayName: "Axiom",
    badgeText: "AXIOM",
    logoPath: "/assets/logos/axiom.svg",
    supportsOnChainVerify: false,
    defaultFooterDomain: "axiom.trade",
    defaultTagline: "Save 10% on fees",
    colors: {
      cardBg: "rgba(10, 12, 16, 0.72)",
      cardBorder: "rgba(255, 255, 255, 0.14)",
      winAccent: "#22FF88",
      winGlow: "rgba(34, 255, 136, 0.45)",
      lossAccent: "#FF3B5C",
      lossGlow: "rgba(255, 59, 92, 0.45)",
      labelText: "rgba(226, 232, 240, 0.68)",
      valueText: "#FFFFFF",
    },
    fields: [
      { key: "chain", label: "Chain", type: "select", options: ["SOL", "BASE", "BNB", "ETH", "HYPE"] },
      { key: "ticker", label: "Token Ticker", type: "text", placeholder: "ZOL", required: true },
      { key: "pnlUsd", label: "PnL ($)", type: "text", placeholder: "+$1.78K", sensitiveDollarField: true },
      { key: "pnlPercent", label: "PNL (%)", type: "text", placeholder: "+505.94%", required: true },
      { key: "invested", label: "Invested ($)", type: "text", placeholder: "$351.3", sensitiveDollarField: true },
      { key: "position", label: "Position ($)", type: "text", placeholder: "$2.13K", sensitiveDollarField: true },
      { key: "refHandle", label: "Referral Handle", type: "text", placeholder: "@yourhandle" },
    ],
    sampleValues: {
      chain: "SOL",
      ticker: "ZOL",
      pnlUsd: "+$1.78K",
      pnlPercent: "+505.94%",
      invested: "$351.3",
      position: "$2.13K",
      refHandle: "@trader",
    },
  },
  mexc_spot: {
    id: "mexc_spot",
    displayName: "MEXC Spot",
    badgeText: "MEXC SPOT",
    logoPath: "/assets/logos/mexc.svg",
    supportsOnChainVerify: false,
    defaultFooterDomain: "mexc.com",
    defaultTagline: "Spot PnL Card",
    colors: {
      cardBg: "rgba(9, 14, 24, 0.78)",
      cardBorder: "rgba(59, 130, 246, 0.30)",
      winAccent: "#00D68F",
      winGlow: "rgba(0, 214, 143, 0.4)",
      lossAccent: "#FF4D4F",
      lossGlow: "rgba(255, 77, 79, 0.4)",
      labelText: "rgba(203, 213, 225, 0.70)",
      valueText: "#F8FAFC",
    },
    fields: [
      { key: "ticker", label: "Pair / Account", type: "text", placeholder: "BTC/USDT", required: true },
      { key: "pnlUsd", label: "Cumulative PnL ($)", type: "text", placeholder: "+$4,120.50", sensitiveDollarField: true },
      { key: "pnlPercent", label: "Cumulative PnL Ratio (%)", type: "text", placeholder: "+142.8%", required: true },
      { key: "invested", label: "Account Equity ($)", type: "text", placeholder: "$7,005.00", sensitiveDollarField: true },
      { key: "position", label: "Daily PnL ($)", type: "text", placeholder: "+$980.20", sensitiveDollarField: true },
      { key: "refHandle", label: "Ref Code / Handle", type: "text", placeholder: "mexc-ref" },
    ],
    sampleValues: {
      ticker: "SOL/USDT",
      pnlUsd: "+$4,120",
      pnlPercent: "+142.80%",
      invested: "$7,005",
      position: "+$980",
      refHandle: "@trader",
    },
  },
  mexc_futures: {
    id: "mexc_futures",
    displayName: "MEXC Futures",
    badgeText: "MEXC PERP",
    logoPath: "/assets/logos/mexc.svg",
    supportsOnChainVerify: false,
    defaultFooterDomain: "mexc.com",
    defaultTagline: "Incl. fees & funding",
    colors: {
      cardBg: "rgba(9, 14, 24, 0.80)",
      cardBorder: "rgba(56, 189, 248, 0.30)",
      winAccent: "#00E699",
      winGlow: "rgba(0, 230, 153, 0.4)",
      lossAccent: "#FF4265",
      lossGlow: "rgba(255, 66, 101, 0.4)",
      labelText: "rgba(203, 213, 225, 0.70)",
      valueText: "#FFFFFF",
    },
    fields: [
      { key: "ticker", label: "Contract", type: "text", placeholder: "PEPE/USDT", required: true },
      { key: "side", label: "Side", type: "select", options: ["LONG", "SHORT"] },
      { key: "leverage", label: "Leverage", type: "text", placeholder: "25x" },
      { key: "pnlUsd", label: "Realized PnL ($)", type: "text", placeholder: "+$3,450", sensitiveDollarField: true },
      { key: "pnlPercent", label: "ROI (%)", type: "text", placeholder: "+318.4%", required: true },
      { key: "invested", label: "Entry Price", type: "text", placeholder: "0.0000124" },
      { key: "position", label: "Exit / Mark Price", type: "text", placeholder: "0.0000140" },
      { key: "refHandle", label: "Ref Code", type: "text", placeholder: "@trader" },
    ],
    sampleValues: {
      ticker: "PEPE/USDT",
      side: "LONG",
      leverage: "25x",
      pnlUsd: "+$3,450",
      pnlPercent: "+318.40%",
      invested: "0.0000124",
      position: "0.0000140",
      refHandle: "@trader",
    },
  },
  hyperliquid: {
    id: "hyperliquid",
    displayName: "Hyperliquid",
    badgeText: "HYPERLIQUID",
    logoPath: "/assets/logos/hyperliquid.svg",
    supportsOnChainVerify: true,
    defaultFooterDomain: "app.hyperliquid.xyz",
    defaultTagline: "On-Chain Perps",
    colors: {
      cardBg: "rgba(7, 20, 19, 0.78)",
      cardBorder: "rgba(151, 252, 228, 0.28)",
      winAccent: "#97FCE4",
      winGlow: "rgba(151, 252, 228, 0.42)",
      lossAccent: "#FF5E7E",
      lossGlow: "rgba(255, 94, 126, 0.42)",
      labelText: "rgba(204, 251, 241, 0.65)",
      valueText: "#F0FDFA",
    },
    fields: [
      { key: "ticker", label: "Market", type: "text", placeholder: "HYPE-PERP", required: true },
      { key: "side", label: "Side", type: "select", options: ["LONG", "SHORT"] },
      { key: "leverage", label: "Leverage", type: "text", placeholder: "10x" },
      { key: "pnlUsd", label: "PnL ($)", type: "text", placeholder: "+$8,920", sensitiveDollarField: true },
      { key: "pnlPercent", label: "ROE (%)", type: "text", placeholder: "+246.1%", required: true },
      { key: "invested", label: "Entry Price", type: "text", placeholder: "$18.40" },
      { key: "position", label: "Mark / Exit Price", type: "text", placeholder: "$22.93" },
      { key: "refHandle", label: "Handle", type: "text", placeholder: "@hypewhale" },
    ],
    sampleValues: {
      ticker: "HYPE-PERP",
      side: "LONG",
      leverage: "10x",
      pnlUsd: "+$8,920",
      pnlPercent: "+246.10%",
      invested: "$18.40",
      position: "$22.93",
      refHandle: "@hypewhale",
    },
  },
  fomo: {
    id: "fomo",
    displayName: "fomo",
    badgeText: "fomo",
    logoPath: "/assets/logos/fomo.svg",
    supportsOnChainVerify: false,
    defaultFooterDomain: "fomo.family",
    defaultTagline: "Social Trade Card",
    colors: {
      cardBg: "rgba(18, 12, 24, 0.78)",
      cardBorder: "rgba(192, 132, 252, 0.30)",
      winAccent: "#4ADE80",
      winGlow: "rgba(74, 222, 128, 0.42)",
      lossAccent: "#FB7185",
      lossGlow: "rgba(251, 113, 133, 0.42)",
      labelText: "rgba(233, 213, 255, 0.68)",
      valueText: "#FFFFFF",
    },
    fields: [
      { key: "refHandle", label: "fomo Username", type: "text", placeholder: "@degen" },
      { key: "ticker", label: "Coin", type: "text", placeholder: "$BONK", required: true },
      { key: "pnlUsd", label: "Trade PnL ($)", type: "text", placeholder: "+$2,340", sensitiveDollarField: true },
      { key: "pnlPercent", label: "ROI (%)", type: "text", placeholder: "+412.5%", required: true },
      { key: "invested", label: "Cost Basis ($)", type: "text", placeholder: "$567", sensitiveDollarField: true },
      { key: "position", label: "Avg Buy / MC", type: "text", placeholder: "$420K MC" },
    ],
    sampleValues: {
      refHandle: "@degen",
      ticker: "$BONK",
      pnlUsd: "+$2,340",
      pnlPercent: "+412.50%",
      invested: "$567",
      position: "$420K MC",
    },
  },
  trading_bot: {
    id: "trading_bot",
    displayName: "Memecoin Bot (GMGN / BasedBot)",
    badgeText: "BOT PNL",
    logoPath: "/assets/logos/bot.svg",
    supportsOnChainVerify: false,
    defaultFooterDomain: "t.me/your_ref_bot",
    defaultTagline: "Scan QR to copy",
    colors: {
      cardBg: "rgba(8, 10, 12, 0.80)",
      cardBorder: "rgba(250, 204, 21, 0.30)",
      winAccent: "#A3FF12",
      winGlow: "rgba(163, 255, 18, 0.45)",
      lossAccent: "#FF2E54",
      lossGlow: "rgba(255, 46, 84, 0.45)",
      labelText: "rgba(229, 231, 235, 0.68)",
      valueText: "#FFFFFF",
    },
    fields: [
      { key: "chain", label: "Chain", type: "select", options: ["SOL", "BSC", "ETH", "TRON", "BASE"] },
      { key: "ticker", label: "Token Ticker", type: "text", placeholder: "WIF", required: true },
      { key: "pnlUsd", label: "Profit ($)", type: "text", placeholder: "+$6,150", sensitiveDollarField: true },
      { key: "pnlPercent", label: "Multiple / ROI", type: "text", placeholder: "+820.0% (9.2x)", required: true },
      { key: "invested", label: "Initial ($)", type: "text", placeholder: "$750", sensitiveDollarField: true },
      { key: "position", label: "Value ($)", type: "text", placeholder: "$6,900", sensitiveDollarField: true },
      { key: "refUrl", label: "Ref Link (QR Footer)", type: "text", placeholder: "https://t.me/your_ref_bot" },
      { key: "refHandle", label: "Bot / Trader Label", type: "text", placeholder: "GMGN · @handle" },
    ],
    sampleValues: {
      chain: "SOL",
      ticker: "WIF",
      pnlUsd: "+$6,150",
      pnlPercent: "+820.0%",
      invested: "$750",
      position: "$6,900",
      refUrl: "https://t.me/your_ref_bot",
      refHandle: "GMGN · @trader",
    },
  },
  raw_screenshot: {
    id: "raw_screenshot",
    displayName: "Raw Screenshot Overlay",
    badgeText: "CUSTOM",
    logoPath: "",
    supportsOnChainVerify: false,
    defaultFooterDomain: "",
    defaultTagline: "",
    colors: {
      cardBg: "transparent",
      cardBorder: "rgba(255,255,255,0.18)",
      winAccent: "#22FF88",
      winGlow: "rgba(34,255,136,0.3)",
      lossAccent: "#FF3B5C",
      lossGlow: "rgba(255,59,92,0.3)",
      labelText: "#CBD5E1",
      valueText: "#FFFFFF",
    },
    fields: [
      { key: "refHandle", label: "Optional Footer Handle", type: "text", placeholder: "@yourhandle" },
    ],
    sampleValues: {
      refHandle: "@yourhandle",
    },
  },
};
