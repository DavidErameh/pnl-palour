"use client";

import { useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  EyeOff,
  Loader2,
  VolumeX,
} from "lucide-react";
import { appConfig, type ExportTierId } from "@/config/app.config";
import { getPresetById } from "@/lib/config-loader";
import {
  estimateExportSizeMb,
  runExportPipeline,
} from "@/lib/export/export-pipeline";
import type { ExportProgress } from "@/lib/export/webcodecs-export";
import type { RenderMediaSources, RenderState } from "@/lib/renderer/types";
import { useEditorStore } from "@/lib/store";

interface ExpressExportPanelProps {
  mediaSources: RenderMediaSources;
  audioBuffer: AudioBuffer | null;
}

export function ExpressExportPanel({
  mediaSources,
  audioBuffer,
}: ExpressExportPanelProps) {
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
  const setAnonymizeDollarSize = useEditorStore((s) => s.setAnonymizeDollarSize);

  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [error, setError] = useState<string>("");
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [usedEncoder, setUsedEncoder] = useState<string>("");
  const abortRef = useRef<AbortController | null>(null);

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

      const blob = new Blob([new Uint8Array(result.bytes)], {
        type: "video/mp4",
      });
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

  return (
    <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-4 space-y-4">
      <div>
        <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-400">
          Export 9:16 MP4
        </h2>
        <p className="text-[11px] text-zinc-500 mt-0.5">
          Rendered locally in your browser · Preview = Export
        </p>
      </div>

      {/* Resolution Pills */}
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
              className={`p-2.5 rounded-xl border text-left transition-colors ${
                active
                  ? "bg-emerald-500/15 border-emerald-500 text-emerald-200"
                  : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              <div className="text-xs font-bold">{t.label}</div>
              <div className="text-[10px] text-zinc-400 mt-0.5">
                {t.width}×{t.height} · {t.watermarkEnabled ? "Watermark" : "Clean"}
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick Toggles */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setAnonymizeDollarSize(!anonymizeDollarSize)}
          className={`w-full px-3 py-2.5 rounded-xl border flex items-center justify-between text-left transition-colors ${
            anonymizeDollarSize
              ? "bg-amber-500/15 border-amber-500/70 text-amber-200"
              : "bg-zinc-950 border-zinc-800 text-zinc-300"
          }`}
        >
          <span className="text-xs font-semibold flex items-center gap-2">
            <EyeOff className="w-3.5 h-3.5" /> Hide $ Size (% Only)
          </span>
          <span className="text-[10px] font-mono">
            {anonymizeDollarSize ? "ON" : "OFF"}
          </span>
        </button>

        {appConfig.features.enableMuteForTrendingSound && (
          <button
            type="button"
            disabled={progress !== null}
            onClick={() => setMuteAudio(!muteAudio)}
            className={`w-full px-3 py-2.5 rounded-xl border flex items-center justify-between text-left transition-colors ${
              muteAudio
                ? "bg-sky-500/15 border-sky-500 text-sky-200"
                : "bg-zinc-950 border-zinc-800 text-zinc-300"
            }`}
          >
            <span className="text-xs font-semibold flex items-center gap-2">
              <VolumeX className="w-3.5 h-3.5" /> Mute Music (TikTok Sound)
            </span>
            <span className="text-[10px] font-mono">
              {muteAudio ? "MUTED" : "AUDIO"}
            </span>
          </button>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono bg-zinc-950/70 px-3 py-2 rounded-lg border border-zinc-800/70">
        <span>{(preset.totalDurationMs / 1000).toFixed(1)}s</span>
        <span>~{estMb.toFixed(1)} MB</span>
      </div>

      {progress && (
        <div className="space-y-1.5">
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
        <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/50 flex items-center justify-between">
          <span className="text-xs text-emerald-200 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Downloaded ({usedEncoder})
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

      {progress ? (
        <button
          type="button"
          onClick={() => abortRef.current?.abort()}
          className="w-full py-3 rounded-xl bg-rose-500/20 border border-rose-500/50 text-rose-200 font-bold text-xs hover:bg-rose-500/30"
        >
          Cancel Export
        </button>
      ) : (
        <button
          type="button"
          data-quick-export
          onClick={() => void handleStartExport()}
          className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-colors"
        >
          <Download className="w-4 h-4" /> Export MP4
        </button>
      )}
    </div>
  );
}
