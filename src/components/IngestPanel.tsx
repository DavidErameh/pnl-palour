"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { appConfig } from "@/config/app.config";
import { PLATFORMS, type PlatformId } from "@/config/platforms.config";
import { runClientOcr } from "@/lib/ocr/worker";
import { useEditorStore } from "@/lib/store";

interface IngestPanelProps {
  onRawScreenshotLoaded: (img: HTMLImageElement | null) => void;
}

interface VerifiedPositionOption {
  ticker: string;
  side: string;
  leverage: string;
  pnlUsd: string;
  pnlPercent: string;
  invested: string;
  position: string;
  isWin: boolean;
}

export function IngestPanel({ onRawScreenshotLoaded }: IngestPanelProps) {
  const platformId = useEditorStore((s) => s.platformId);
  const fields = useEditorStore((s) => s.fields);
  const ocrConfidences = useEditorStore((s) => s.ocrConfidences);
  const verifiedMeta = useEditorStore((s) => s.verifiedMeta);

  const setPlatform = useEditorStore((s) => s.setPlatform);
  const setField = useEditorStore((s) => s.setField);
  const applyFieldsBulk = useEditorStore((s) => s.applyFieldsBulk);
  const setVerifiedMeta = useEditorStore((s) => s.setVerifiedMeta);
  const setActiveStep = useEditorStore((s) => s.setActiveStep);

  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [ocrStatus, setOcrStatus] = useState<string>("");

  const [hlAddress, setHlAddress] = useState("");
  const [hlLoading, setHlLoading] = useState(false);
  const [hlError, setHlError] = useState("");
  const [hlPositions, setHlPositions] = useState<VerifiedPositionOption[]>([]);

  const platform = PLATFORMS[platformId];

  async function handleScreenshotFile(file: File) {
    if (file.size > appConfig.canvas.maxScreenshotBytes) {
      setOcrStatus("Screenshot exceeds 15 MB limit.");
      return;
    }

    // Load image for Raw Screenshot Overlay fallback
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => onRawScreenshotLoaded(img);
    img.src = url;

    setOcrProgress(0);
    setOcrStatus("Running local Tesseract OCR...");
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

  async function handleVerifyHyperliquid() {
    setHlError("");
    setHlPositions([]);
    setHlLoading(true);
    try {
      const res = await fetch("/api/verify/hyperliquid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: hlAddress.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setHlError(data.error || "Verification failed");
        return;
      }
      const positions = (data.positions ?? []) as VerifiedPositionOption[];
      setHlPositions(positions);
      if (positions.length === 0) {
        setHlError("No open Hyperliquid perp positions found for this address.");
      } else {
        applyVerifiedPosition(positions[0]!, data.verifiedAtIso);
      }
    } catch {
      setHlError("Network error while verifying Hyperliquid address.");
    } finally {
      setHlLoading(false);
    }
  }

  function applyVerifiedPosition(
    pos: VerifiedPositionOption,
    verifiedAtIso: string
  ) {
    setPlatform("hyperliquid");
    applyFieldsBulk({
      ticker: pos.ticker,
      side: pos.side,
      leverage: pos.leverage,
      pnlUsd: pos.pnlUsd,
      pnlPercent: pos.pnlPercent,
      invested: pos.invested,
      position: pos.position,
    });
    setVerifiedMeta({
      address: hlAddress.trim(),
      verifiedAtIso,
      source: "hyperliquid",
    });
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
              Drop PnL Screenshot (Auto-Parse OCR)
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

      {/* Read-Only Hyperliquid On-Chain Verify */}
      {platformId === "hyperliquid" &&
        appConfig.features.enableHyperliquidVerify && (
          <div className="rounded-xl border border-teal-500/30 bg-teal-950/20 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-teal-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Read-Only On-Chain Verify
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
                value={hlAddress}
                onChange={(e) => setHlAddress(e.target.value)}
                placeholder="Paste public 0x... wallet address"
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100 font-mono focus:outline-none focus:border-teal-500"
              />
              <button
                type="button"
                onClick={() => void handleVerifyHyperliquid()}
                disabled={hlLoading || !hlAddress.trim()}
                className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-zinc-950 font-bold text-xs disabled:opacity-50"
              >
                {hlLoading ? "Checking..." : "Verify"}
              </button>
            </div>
            <p className="text-[11px] text-zinc-400">
              {appConfig.legal.verificationDisclaimer}
            </p>
            {hlError && <p className="text-xs text-rose-400">{hlError}</p>}
            {hlPositions.length > 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {hlPositions.map((pos) => (
                  <button
                    key={pos.ticker}
                    type="button"
                    onClick={() =>
                      applyVerifiedPosition(pos, new Date().toISOString())
                    }
                    className="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-zinc-200 hover:border-teal-400"
                  >
                    {pos.ticker} ({pos.pnlPercent})
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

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

      <button
        type="button"
        onClick={() => setActiveStep(2)}
        className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold text-xs transition-colors"
      >
        Next: Style & FX →
      </button>
    </div>
  );
}
