"use client";

import { useState } from "react";
import {
  Download,
  Eye,
  EyeOff,
  FileJson,
  Film,
  Music,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { appConfig } from "@/config/app.config";
import { SAFE_ZONES, type SafeZoneProfileId } from "@/config/safe-zones.config";
import { getPresetById } from "@/lib/config-loader";
import { PresetManifestSchema } from "@/lib/schemas";
import { useEditorStore } from "@/lib/store";

interface CustomizeDrawerProps {
  open: boolean;
  onClose: () => void;
  byoVideoName: string | null;
  byoAudioName: string | null;
  onSelectByoVideo: (file: File | null) => void;
  onSelectByoAudio: (file: File | null) => void;
}

export function CustomizeDrawer({
  open,
  onClose,
  byoVideoName,
  byoAudioName,
  onSelectByoVideo,
  onSelectByoAudio,
}: CustomizeDrawerProps) {
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);
  const subtitles = useEditorStore((s) => s.subtitles);
  const safeZoneId = useEditorStore((s) => s.safeZoneId);
  const showSafeZoneMask = useEditorStore((s) => s.showSafeZoneMask);
  const watermarkEnabled = useEditorStore((s) => s.watermarkEnabled);
  const watermarkText = useEditorStore((s) => s.watermarkText);

  const setSubtitles = useEditorStore((s) => s.setSubtitles);
  const setSafeZoneId = useEditorStore((s) => s.setSafeZoneId);
  const setShowSafeZoneMask = useEditorStore((s) => s.setShowSafeZoneMask);
  const setWatermarkEnabled = useEditorStore((s) => s.setWatermarkEnabled);
  const setWatermarkText = useEditorStore((s) => s.setWatermarkText);
  const importCustomPreset = useEditorStore((s) => s.importCustomPreset);

  const [presetError, setPresetError] = useState("");
  if (!open) return null;

  const activePreset = customPreset ?? getPresetById(presetId);

  function handleExportPresetJson() {
    const blob = new Blob([JSON.stringify(activePreset, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activePreset.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportPresetJson(file: File) {
    setPresetError("");
    try {
      const text = await file.text();
      const parsed = PresetManifestSchema.safeParse(JSON.parse(text));
      if (!parsed.success) {
        setPresetError("Invalid preset JSON schema.");
        return;
      }
      importCustomPreset(parsed.data);
    } catch {
      setPresetError("Could not parse JSON file.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-md bg-zinc-950 border-l border-zinc-800 h-full overflow-y-auto p-5 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <h2 className="text-sm font-bold text-zinc-100">
              Customize Edit
            </h2>
            <p className="text-[11px] text-zinc-400">
              Optional tweaks: Safe-zones, subtitles, watermark & BYO media
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Safe-Zone Mask */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
              Safe-Zone Mask
            </span>
            <button
              type="button"
              onClick={() => setShowSafeZoneMask(!showSafeZoneMask)}
              className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 flex items-center gap-1.5"
            >
              {showSafeZoneMask ? (
                <>
                  <Eye className="w-3.5 h-3.5 text-cyan-400" /> Visible
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-zinc-500" /> Hidden
                </>
              )}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(Object.keys(SAFE_ZONES) as SafeZoneProfileId[]).map((id) => {
              const z = SAFE_ZONES[id];
              const active = safeZoneId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSafeZoneId(id)}
                  className={`px-2 py-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                    active
                      ? "bg-cyan-500/15 border-cyan-500 text-cyan-200"
                      : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {z.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* BYO Clip & Audio */}
        <div className="space-y-2.5 p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800">
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
            BYO Clip & Audio
          </span>
          <div className="grid grid-cols-1 gap-2">
            <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 cursor-pointer text-xs text-zinc-200">
              <span className="flex items-center gap-1.5 truncate">
                <Film className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                {byoVideoName || "Upload Background Clip (.mp4/.webm)"}
              </span>
              <Upload className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={(e) => onSelectByoVideo(e.target.files?.[0] ?? null)}
              />
            </label>
            {byoVideoName && (
              <button
                type="button"
                onClick={() => onSelectByoVideo(null)}
                className="text-left text-[11px] text-zinc-400 hover:text-rose-400"
              >
                Clear custom clip (use procedural anime FX)
              </button>
            )}

            <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 cursor-pointer text-xs text-zinc-200">
              <span className="flex items-center gap-1.5 truncate">
                <Music className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                {byoAudioName || "Upload Audio Track (.mp3/.wav)"}
              </span>
              <Upload className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <input
                type="file"
                accept="audio/mpeg,audio/wav,audio/mp4,audio/x-m4a"
                className="hidden"
                onChange={(e) => onSelectByoAudio(e.target.files?.[0] ?? null)}
              />
            </label>
            {byoAudioName && (
              <button
                type="button"
                onClick={() => onSelectByoAudio(null)}
                className="text-left text-[11px] text-zinc-400 hover:text-rose-400"
              >
                Clear custom audio (use Web Audio synth)
              </button>
            )}
          </div>
          <p className="text-[11px] text-zinc-500">{appConfig.legal.byoNotice}</p>
        </div>

        {/* Subtitles */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
              Subtitles
            </span>
            <button
              type="button"
              onClick={() =>
                setSubtitles([
                  ...subtitles,
                  {
                    startMs: 500,
                    endMs: Math.min(3500, activePreset.totalDurationMs),
                    text: "NEW CAPTION",
                  },
                ])
              }
              className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Line
            </button>
          </div>
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {subtitles.map((cue, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={cue.text}
                    onChange={(e) => {
                      const next = [...subtitles];
                      next[idx] = { ...cue, text: e.target.value };
                      setSubtitles(next);
                    }}
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setSubtitles(subtitles.filter((_, i) => i !== idx))
                    }
                    className="p-1.5 text-zinc-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400">
                  <span>Start:</span>
                  <input
                    type="number"
                    value={cue.startMs}
                    min={0}
                    step={100}
                    onChange={(e) => {
                      const next = [...subtitles];
                      next[idx] = { ...cue, startMs: Number(e.target.value) };
                      setSubtitles(next);
                    }}
                    className="w-20 bg-zinc-950 border border-zinc-800 rounded px-2 py-0.5 text-zinc-200"
                  />
                  <span>End:</span>
                  <input
                    type="number"
                    value={cue.endMs}
                    min={100}
                    step={100}
                    onChange={(e) => {
                      const next = [...subtitles];
                      next[idx] = { ...cue, endMs: Number(e.target.value) };
                      setSubtitles(next);
                    }}
                    className="w-20 bg-zinc-950 border border-zinc-800 rounded px-2 py-0.5 text-zinc-200"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Watermark & Preset JSON */}
        <div className="space-y-3 p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-xs text-zinc-200">Corner Watermark</span>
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
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100 font-mono"
            />
          )}

          <div className="border-t border-zinc-800 pt-2.5 flex items-center justify-between">
            <span className="text-xs text-zinc-400">Preset Manifest</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleExportPresetJson}
                className="text-[11px] text-zinc-300 hover:text-white flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> Export
              </button>
              <label className="text-[11px] text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer">
                <FileJson className="w-3 h-3" /> Import
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleImportPresetJson(f);
                  }}
                />
              </label>
            </div>
          </div>
          {presetError && <p className="text-xs text-rose-400">{presetError}</p>}
        </div>
      </div>
    </div>
  );
}
