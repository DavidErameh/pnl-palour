"use client";

import { Download, Eye, EyeOff, ShieldAlert, VolumeX } from "lucide-react";
import { appConfig } from "@/config/app.config";
import { SAFE_ZONES, type SafeZoneProfileId } from "@/config/safe-zones.config";
import { useEditorStore } from "@/lib/store";

interface SafeZonePanelProps {
  onOpenExport: () => void;
}

export function SafeZonePanel({ onOpenExport }: SafeZonePanelProps) {
  const safeZoneId = useEditorStore((s) => s.safeZoneId);
  const showSafeZoneMask = useEditorStore((s) => s.showSafeZoneMask);
  const muteAudio = useEditorStore((s) => s.muteAudio);
  const watermarkEnabled = useEditorStore((s) => s.watermarkEnabled);
  const watermarkText = useEditorStore((s) => s.watermarkText);

  const setSafeZoneId = useEditorStore((s) => s.setSafeZoneId);
  const setShowSafeZoneMask = useEditorStore((s) => s.setShowSafeZoneMask);
  const setMuteAudio = useEditorStore((s) => s.setMuteAudio);
  const setWatermarkEnabled = useEditorStore((s) => s.setWatermarkEnabled);
  const setWatermarkText = useEditorStore((s) => s.setWatermarkText);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
          Platform Safe-Zone Mask
        </span>
        <button
          type="button"
          onClick={() => setShowSafeZoneMask(!showSafeZoneMask)}
          className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 flex items-center gap-1.5 hover:border-zinc-700"
        >
          {showSafeZoneMask ? (
            <>
              <Eye className="w-3.5 h-3.5 text-cyan-400" /> Mask On
            </>
          ) : (
            <>
              <EyeOff className="w-3.5 h-3.5 text-zinc-500" /> Mask Off
            </>
          )}
        </button>
      </div>

      <div className="space-y-2">
        {(Object.keys(SAFE_ZONES) as SafeZoneProfileId[]).map((id) => {
          const z = SAFE_ZONES[id];
          const active = safeZoneId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSafeZoneId(id)}
              className={`w-full p-3 rounded-xl border text-left transition-colors ${
                active
                  ? "bg-cyan-500/12 border-cyan-500 text-cyan-100"
                  : "bg-zinc-900/70 border-zinc-800 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              <div className="text-xs font-bold">{z.label}</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                {z.description}
              </div>
            </button>
          );
        })}
      </div>

      <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/30 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <p className="text-[11px] text-emerald-200/90 leading-relaxed">
          Non-overlapping layout engine active: PnL Vector Card, Subtitles, and
          Watermark are locked to separate bounding boxes and never collide.
        </p>
      </div>

      {/* Audio & Watermark */}
      <div className="space-y-3 p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800">
        {appConfig.features.enableMuteForTrendingSound && (
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-xs text-zinc-200 flex items-center gap-2">
              <VolumeX className="w-4 h-4 text-sky-400" />
              Mute Music (Use TikTok/IG Trending Sound)
            </span>
            <input
              type="checkbox"
              checked={muteAudio}
              onChange={(e) => setMuteAudio(e.target.checked)}
              className="accent-emerald-500 w-4 h-4"
            />
          </label>
        )}

        <div className="border-t border-zinc-800 pt-3 space-y-2">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-xs text-zinc-200">
              Show Corner Watermark
            </span>
            <input
              type="checkbox"
              checked={watermarkEnabled}
              onChange={(e) => setWatermarkEnabled(e.target.checked)}
              className="accent-emerald-500 w-4 h-4"
            />
          </label>
          {watermarkEnabled && (
            <input
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              placeholder="@pnlanime"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100 font-mono"
            />
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenExport}
        className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
      >
        <Download className="w-4 h-4" /> Export 9:16 MP4
      </button>
    </div>
  );
}
