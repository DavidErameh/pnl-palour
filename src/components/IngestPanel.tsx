"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { appConfig } from "@/config/app.config";
import { PLATFORMS, type PlatformId } from "@/config/platforms.config";
import { extractCardCutout } from "@/lib/cutout/card-cutout";
import { runClientOcr } from "@/lib/ocr/worker";
import { useEditorStore } from "@/lib/store";

interface IngestPanelProps {
  onRawScreenshotLoaded: (img: HTMLImageElement | null) => void;
  onCutoutLoaded: (canvas: HTMLCanvasElement | null) => void;
  hasCutout: boolean;
  incomingFile?: { file: File; seq: number } | null;
}

interface WalletTradeOption {
  id?: string;
  ticker: string;
  side?: string;
  leverage?: string;
  pnlUsd: string;
  pnlPercent: string;
  invested: string;
  position: string;
  isWin: boolean;
  approximate?: boolean;
  verified?: boolean;
  source: "hyperliquid" | "solana";
  kindLabel: string;
}

export function IngestPanel({
  onRawScreenshotLoaded,
  onCutoutLoaded,
  hasCutout,
  incomingFile,
}: IngestPanelProps) {
  const platformId = useEditorStore((s) => s.platformId);
  const cardHeroMode = useEditorStore((s) => s.cardHeroMode);
  const transparentCardBg = useEditorStore((s) => s.transparentCardBg);
  const fields = useEditorStore((s) => s.fields);
  const ocrConfidences = useEditorStore((s) => s.ocrConfidences);
  const verifiedMeta = useEditorStore((s) => s.verifiedMeta);

  const setPlatform = useEditorStore((s) => s.setPlatform);
  const setCardHeroMode = useEditorStore((s) => s.setCardHeroMode);
  const setTransparentCardBg = useEditorStore((s) => s.setTransparentCardBg);
  const setField = useEditorStore((s) => s.setField);
  const applyFieldsBulk = useEditorStore((s) => s.applyFieldsBulk);
  const setVerifiedMeta = useEditorStore((s) => s.setVerifiedMeta);

  useEffect(() => {
    if (incomingFile?.file) {
      void handleScreenshotFile(incomingFile.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingFile?.seq]);

  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [ocrStatus, setOcrStatus] = useState<string>("");

  const [walletAddress, setWalletAddress] = useState("");
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [walletTrades, setWalletTrades] = useState<WalletTradeOption[]>([]);
  const [selectedTradeId, setSelectedTradeId] = useState<string>("");

  const platform = PLATFORMS[platformId];

  async function handleScreenshotFile(file: File) {
    if (file.size > appConfig.canvas.maxScreenshotBytes) {
      setOcrStatus("Screenshot exceeds 15 MB limit.");
      return;
    }

    // Load image for Raw Screenshot Overlay fallback & extract background-removed Cutout
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => onRawScreenshotLoaded(img);
    img.src = url;

    try {
      const cutout = await extractCardCutout(file);
      onCutoutLoaded(cutout.canvas);
      setCardHeroMode("cutout");
    } catch {
      onCutoutLoaded(null);
      setCardHeroMode("vector");
    }

    setOcrProgress(0);
    setOcrStatus("Cutting out card & reading PnL...");
    try {
      const result = await runClientOcr(file, (pct) => setOcrProgress(pct));
      if (result.detectedPlatform) {
        setPlatform(result.detectedPlatform);
      }
      const extractedValues: Record<string, string> = {};
      const confMap: Record<string, number> = {};
      for (const [k, v] of Object.entries(result.fields)) {
        extractedValues[k] = v.value;
        confMap[k] = v.confidence;
      }
      applyFieldsBulk(extractedValues, confMap);
      const count = Object.keys(extractedValues).length;
      setOcrStatus(
        count > 0
          ? `Extracted ${count} field${count > 1 ? "s" : ""} locally. Review & edit below.`
          : "No clear numbers detected—enter fields manually or switch to Raw Screenshot Overlay."
      );
    } catch {
      setOcrStatus("OCR failed—you can still edit all fields manually.");
    } finally {
      setOcrProgress(null);
    }
  }

  async function handleFetchWalletHistory() {
    const addr = walletAddress.trim();
    if (!addr) return;
    setWalletError("");
    setWalletTrades([]);
    setWalletLoading(true);

    const isEvm = /^0x[a-fA-F0-9]{40}$/.test(addr);
    const endpoint = isEvm
      ? "/api/verify/hyperliquid"
      : "/api/history/solana";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: addr }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWalletError(data.error || "Wallet lookup failed");
        return;
      }

      const list: WalletTradeOption[] = [];
      if (isEvm) {
        for (const t of data.closedTrades ?? []) {
          list.push({
            ...t,
            source: "hyperliquid",
            verified: true,
            kindLabel: "Closed",
          });
        }
        for (const p of data.positions ?? []) {
          list.push({
            ...p,
            id: `open-${p.ticker}`,
            source: "hyperliquid",
            verified: true,
            kindLabel: "Open",
          });
        }
      } else {
        for (const t of data.trades ?? []) {
          list.push({
            ...t,
            source: "solana",
            kindLabel: t.approximate ? "Approx" : "Closed",
          });
        }
      }

      setWalletTrades(list);
      if (list.length === 0) {
        setWalletError("No trades found for this wallet address.");
      } else {
        applyWalletTrade(list[0]!, data.verifiedAtIso);
      }
    } catch {
      setWalletError("Network error while fetching wallet history.");
    } finally {
      setWalletLoading(false);
    }
  }

  function applyWalletTrade(
    trade: WalletTradeOption,
    verifiedAtIso: string
  ) {
    setSelectedTradeId(trade.id ?? trade.ticker);
    setPlatform(trade.source === "hyperliquid" ? "hyperliquid" : "axiom");
    setCardHeroMode("vector");
    applyFieldsBulk({
      ticker: trade.ticker,
      ...(trade.side ? { side: trade.side } : {}),
      ...(trade.leverage ? { leverage: trade.leverage } : {}),
      pnlUsd: trade.pnlUsd,
      pnlPercent: trade.pnlPercent,
      invested: trade.invested,
      position: trade.position,
    });
    if (trade.verified !== false) {
      setVerifiedMeta({
        address: walletAddress.trim(),
        verifiedAtIso,
        source: trade.source,
      });
    } else {
      setVerifiedMeta(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Screenshot Dropzone */}
      <div className="rounded-xl border border-dashed border-zinc-700 bg-zinc-900/60 p-4 hover:border-emerald-500/60 transition-colors">
        <label className="flex flex-col items-center justify-center gap-2 cursor-pointer text-center">
          <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-emerald-400">
            {ocrProgress !== null ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Upload className="w-5 h-5" />
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-100">
              Paste (Ctrl+V) or Drop PnL Screenshot
            </p>
            <p className="text-xs text-zinc-400">
              PNG, JPG, or WebP · 100% local in-browser Tesseract.js
            </p>
          </div>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleScreenshotFile(f);
            }}
          />
        </label>
        {ocrProgress !== null && (
          <div className="mt-3 w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full transition-all"
              style={{ width: `${ocrProgress}%` }}
            />
          </div>
        )}
        {ocrStatus && (
          <p className="mt-2.5 text-xs text-center text-zinc-300">{ocrStatus}</p>
        )}
      </div>

      {/* Card Hero Mode Toggle (Cutout vs Vector Overlay) */}
      <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
            Card Style
          </span>
          {cardHeroMode === "vector" && (
            <button
              type="button"
              onClick={() => setTransparentCardBg(!transparentCardBg)}
              className="text-[11px] text-cyan-300 hover:text-cyan-200 font-mono"
            >
              {transparentCardBg ? "Borderless (Ref Style)" : "Glass Box"}
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={!hasCutout}
            onClick={() => setCardHeroMode("cutout")}
            className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-40 ${
              cardHeroMode === "cutout"
                ? "bg-emerald-500/15 border-emerald-500 text-emerald-300"
                : "bg-zinc-950 border-zinc-800 text-zinc-400"
            }`}
          >
            Cutout (BG Removed)
          </button>
          <button
            type="button"
            onClick={() => setCardHeroMode("vector")}
            className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              cardHeroMode === "vector"
                ? "bg-emerald-500/15 border-emerald-500 text-emerald-300"
                : "bg-zinc-950 border-zinc-800 text-zinc-400"
            }`}
          >
            Vector Template
          </button>
        </div>
      </div>

      {/* Platform Template Selector */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-2">
          Platform Card Skin
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {(Object.keys(PLATFORMS) as PlatformId[]).map((pid) => {
            const p = PLATFORMS[pid];
            const active = platformId === pid;
            return (
              <button
                key={pid}
                type="button"
                onClick={() => setPlatform(pid)}
                className={`px-2.5 py-2 rounded-lg text-xs font-semibold border text-left transition-colors ${
                  active
                    ? "bg-emerald-500/15 border-emerald-500 text-emerald-300"
                    : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {p.displayName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Read-Only Wallet History (Hyperliquid 0x or Solana) */}
      <div className="rounded-xl border border-teal-500/30 bg-teal-950/20 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-teal-300 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Wallet Trade History (Read-Only)
          </span>
          {verifiedMeta && (
            <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={walletAddress}
            onChange={(e) => setWalletAddress(e.target.value)}
            placeholder="Paste 0x... (Hyperliquid) or Solana address"
            className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100 font-mono focus:outline-none focus:border-teal-500"
          />
          <button
            type="button"
            onClick={() => void handleFetchWalletHistory()}
            disabled={walletLoading || !walletAddress.trim()}
            className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-zinc-950 font-bold text-xs disabled:opacity-50"
          >
            {walletLoading ? "Loading..." : "Fetch"}
          </button>
        </div>
        <p className="text-[11px] text-zinc-400">
          {appConfig.legal.verificationDisclaimer}
        </p>
        {walletError && <p className="text-xs text-rose-400">{walletError}</p>}
        {walletTrades.length > 0 && (
          <div className="space-y-1 max-h-40 overflow-y-auto pt-1 pr-1">
            {walletTrades.map((t) => {
              const id = t.id ?? t.ticker;
              const active = selectedTradeId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    applyWalletTrade(t, new Date().toISOString())
                  }
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between text-[11px] transition-colors ${
                    active
                      ? "bg-teal-500/20 border-teal-400 text-zinc-100"
                      : "bg-zinc-950/80 border-zinc-800 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  <span className="font-semibold truncate">
                    {t.ticker}{" "}
                    <span className="text-[10px] font-mono text-zinc-500">
                      ({t.kindLabel})
                    </span>
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      t.isWin ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {t.pnlPercent}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Editable Platform Fields */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
            Trade Details (100% Editable)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {platform.fields.map((spec) => {
            const conf = ocrConfidences[spec.key];
            const lowConf = typeof conf === "number" && conf < 0.75;
            return (
              <div key={spec.key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-300">
                    {spec.label}
                  </label>
                  {typeof conf === "number" && (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                        lowConf
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {lowConf && <AlertTriangle className="w-2.5 h-2.5" />}
                      {Math.round(conf * 100)}%
                    </span>
                  )}
                </div>

                {spec.type === "select" && spec.options ? (
                  <select
                    value={fields[spec.key] ?? spec.options[0] ?? ""}
                    onChange={(e) => setField(spec.key, e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
                  >
                    {spec.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={fields[spec.key] ?? ""}
                    placeholder={spec.placeholder}
                    onChange={(e) => setField(spec.key, e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
