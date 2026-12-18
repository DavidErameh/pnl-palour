"use client";

import { useRef, useState } from "react";
import { Download, Loader2, VolumeX, X, CheckCircle2 } from "lucide-react";
import { appConfig, type ExportTierId } from "@/config/app.config";
import { getPresetById } from "@/lib/config-loader";
import {
  estimateExportSizeMb,
  runExportPipeline,
} from "@/lib/export/export-pipeline";
import type { ExportProgress } from "@/lib/export/webcodecs-export";
import type { RenderMediaSources, RenderState } from "@/lib/renderer/types";
import { useEditorStore } from "@/lib/store";

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  mediaSources: RenderMediaSources;
  audioBuffer: AudioBuffer | null;
}

export function ExportModal({
  open,
  onClose,
  mediaSources,
  audioBuffer,
}: ExportModalProps) {
  const platformId = useEditorStore((s) => s.platformId);
  const cardHeroMode = useEditorStore((s) => s.cardHeroMode);
  const transparentCardBg = useEditorStore((s) => s.transparentCardBg);
  const fields = useEditorStore((s) => s.fields);
  const mood = useEditorStore((s) => s.mood);
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);
  const subtitles = useEditorStore((s) => s.subtitles);
  const safeZoneId = useEditorStore((s) => s.safeZoneId);
  const anonymizeDollarSize = useEditorStore((s) => s.anonymizeDollarSize);
  const exportTierId = useEditorStore((s) => s.exportTierId);
  const muteAudio = useEditorStore((s) => s.muteAudio);
  const watermarkEnabled = useEditorStore((s) => s.watermarkEnabled);
  const watermarkText = useEditorStore((s) => s.watermarkText);
  const verifiedMeta = useEditorStore((s) => s.verifiedMeta);

  const setExportTierId = useEditorStore((s) => s.setExportTierId);
  const setMuteAudio = useEditorStore((s) => s.setMuteAudio);

  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [error, setError] = useState<string>("");
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [usedEncoder, setUsedEncoder] = useState<string>("");
  const abortRef = useRef<AbortController | null>(null);

  if (!open) return null;

  const preset = customPreset ?? getPresetById(presetId);
  const tier = appConfig.exportTiers[exportTierId];
  const estMb = estimateExportSizeMb(tier, preset.totalDurationMs, muteAudio);

  async function handleStartExport() {
    setError("");
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    const state: RenderState = {
      platformId,
      cardHeroMode,
      transparentCardBg,
      fields,
      mood,
      preset,
      subtitles,
      safeZoneId,
      anonymizeDollarSize,
      exportTierId,
      watermarkEnabled,
      watermarkText,
      verifiedMeta,
      media: mediaSources,
    };

    try {
      const result = await runExportPipeline({
        state,
        tier,
        muteAudio,
        audioBuffer,
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
      });

      const blob = new Blob([new Uint8Array(result.bytes)], { type: "video/mp4" });
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      setUsedEncoder(result.encoder);

      const ticker = (fields.ticker || "pnl").replace(/[^a-zA-Z0-9_-]/g, "");
      const a = document.createElement("a");
      a.href = url;
      a.download = `${appConfig.brand.name.toLowerCase()}-${ticker}-${tier.height}p.mp4`;
      a.click();
    } catch (err) {
      if (err instanceof Error && err.message === "EXPORT_ABORTED") {
        setError("Export cancelled.");
      } else {
        setError(
          err instanceof Error ? err.message : "Export failed in this browser."
        );
      }
    } finally {
      setProgress(null);
      abortRef.current = null;
    }
  }

  function handleCancel() {
    abortRef.current?.abort();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-zinc-950 border border-zinc-800 p-5 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-100">
            Export Vertical MP4 (9:16)
          </h2>
          <button
            type="button"
            onClick={() => {
              handleCancel();
              onClose();
            }}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tier Selector */}
        <div className="space-y-2">
          <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
            Resolution & Frame Rate
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(appConfig.exportTiers) as ExportTierId[]).map((id) => {
              const t = appConfig.exportTiers[id];
              const active = exportTierId === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={progress !== null}
                  onClick={() => setExportTierId(id)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    active
                      ? "bg-emerald-500/15 border-emerald-500 text-emerald-200"
                      : "bg-zinc-900 border-zinc-800 text-zinc-300"
                  }`}
                >
                  <div className="text-xs font-bold">{t.label}</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">
                    {t.width}×{t.height} · {t.watermarkEnabled ? "Watermark" : "Clean"}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mute Audio Toggle */}
        {appConfig.features.enableMuteForTrendingSound && (
          <button
            type="button"
            disabled={progress !== null}
            onClick={() => setMuteAudio(!muteAudio)}
            className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-colors ${
              muteAudio
                ? "bg-sky-500/15 border-sky-500 text-sky-200"
                : "bg-zinc-900 border-zinc-800 text-zinc-300"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <VolumeX className="w-4 h-4 shrink-0" />
              <div>
                <div className="text-xs font-semibold">
                  Mute Music (Use Trending Sound on TikTok/IG)
                </div>
                <div className="text-[11px] text-zinc-400">
                  Outputs clean video-only MP4 for native app audio
                </div>
              </div>
            </div>
            <span className="text-xs font-mono">
              {muteAudio ? "MUTED" : "AUDIO ON"}
            </span>
          </button>
        )}

        <div className="flex items-center justify-between text-xs text-zinc-400 font-mono bg-zinc-900/60 px-3 py-2 rounded-lg">
          <span>Duration: {(preset.totalDurationMs / 1000).toFixed(1)}s</span>
          <span>Est. Size: ~{estMb.toFixed(1)} MB</span>
        </div>

        {/* Progress Bar */}
        {progress && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-200 flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                {progress.phase.replace("_", " ")} ({progress.encoder})
              </span>
              <span className="font-mono text-emerald-400">
                {progress.percent}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-150"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        )}

        {error && <p className="text-xs text-rose-400">{error}</p>}

        {downloadUrl && !progress && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/50 flex items-center justify-between">
            <span className="text-xs text-emerald-200 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Ready ({usedEncoder})
            </span>
            <a
              href={downloadUrl}
              download="pnlanime-edit.mp4"
              className="text-xs font-bold text-emerald-400 underline"
            >
              Save Again
            </a>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          {progress ? (
            <button
              type="button"
              onClick={handleCancel}
              className="w-full py-2.5 rounded-xl bg-rose-500/20 border border-rose-500/50 text-rose-200 font-bold text-xs hover:bg-rose-500/30"
            >
              Cancel Export
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleStartExport()}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Render & Download MP4
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
