"use client";

import { useState } from "react";
import {
  EyeOff,
  Film,
  Music,
  Plus,
  Trash2,
  Upload,
  Download,
  FileJson,
} from "lucide-react";
import { appConfig } from "@/config/app.config";
import { BUILTIN_PRESETS, getPresetById } from "@/lib/config-loader";
import { PresetManifestSchema } from "@/lib/schemas";
import { useEditorStore } from "@/lib/store";

interface StylePresetPanelProps {
  byoVideoName: string | null;
  byoAudioName: string | null;
  onSelectByoVideo: (file: File | null) => void;
  onSelectByoAudio: (file: File | null) => void;
}

export function StylePresetPanel({
  byoVideoName,
  byoAudioName,
  onSelectByoVideo,
  onSelectByoAudio,
}: StylePresetPanelProps) {
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);
  const mood = useEditorStore((s) => s.mood);
  const subtitles = useEditorStore((s) => s.subtitles);
  const anonymizeDollarSize = useEditorStore((s) => s.anonymizeDollarSize);
  const setPresetId = useEditorStore((s) => s.setPresetId);
  const importCustomPreset = useEditorStore((s) => s.importCustomPreset);
  const setMood = useEditorStore((s) => s.setMood);
  const setSubtitles = useEditorStore((s) => s.setSubtitles);
  const setAnonymizeDollarSize = useEditorStore((s) => s.setAnonymizeDollarSize);
  const setActiveStep = useEditorStore((s) => s.setActiveStep);

  const [presetError, setPresetError] = useState("");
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
    <div className="space-y-5">
      {/* Preset Picker */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
            Anime Edit Preset
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportPresetJson}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1"
            >
              <Download className="w-3 h-3" /> JSON
            </button>
            <label className="text-[11px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1 cursor-pointer">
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

        <div className="space-y-2">
          {BUILTIN_PRESETS.map((p) => {
            const active = presetId === p.id && !customPreset;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPresetId(p.id)}
                className={`w-full text-left p-3 rounded-xl border transition-colors ${
                  active
                    ? "bg-emerald-500/12 border-emerald-500"
                    : "bg-zinc-900/70 border-zinc-800 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-100">
                    {p.name}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-400">
                    {p.totalDurationMs / 1000}s · {p.recommendedFps}fps
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">{p.description}</p>
              </button>
            );
          })}
        </div>
        {presetError && <p className="text-xs text-rose-400">{presetError}</p>}
      </div>

      {/* Theme & Privacy Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2">
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
            Card Theme
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setMood("win")}
              className={`py-1.5 rounded-lg text-xs font-bold border ${
                mood === "win"
                  ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                  : "bg-zinc-950 border-zinc-800 text-zinc-400"
              }`}
            >
              Win Aura
            </button>
            <button
              type="button"
              onClick={() => setMood("loss")}
              className={`py-1.5 rounded-lg text-xs font-bold border ${
                mood === "loss"
                  ? "bg-rose-500/20 border-rose-500 text-rose-300"
                  : "bg-zinc-950 border-zinc-800 text-zinc-400"
              }`}
            >
              Red Arc Loss
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAnonymizeDollarSize(!anonymizeDollarSize)}
          className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between ${
            anonymizeDollarSize
              ? "bg-amber-500/15 border-amber-500/70 text-amber-200"
              : "bg-zinc-900/70 border-zinc-800 text-zinc-300"
          }`}
        >
          <span className="text-xs font-semibold flex items-center gap-1.5">
            <EyeOff className="w-4 h-4" /> Anonymize $ Size
          </span>
          <span className="text-[11px] text-zinc-400 mt-1">
            {anonymizeDollarSize
              ? "Dollar amounts masked (% ROI visible)"
              : "Show dollar PnL & position size"}
          </span>
        </button>
      </div>

      {/* BYO Clip & Audio */}
      <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-3">
        <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
          Background Clip & Audio (Procedural Fallback Active)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 cursor-pointer text-xs text-zinc-200">
              <span className="flex items-center gap-1.5 truncate">
                <Film className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                {byoVideoName || "BYO Clip (.mp4/.webm)"}
              </span>
              <Upload className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  onSelectByoVideo(f);
                }}
              />
            </label>
            {byoVideoName && (
              <button
                type="button"
                onClick={() => onSelectByoVideo(null)}
                className="text-[11px] text-zinc-400 hover:text-rose-400"
              >
                Clear custom clip (use procedural anime FX)
              </button>
            )}
          </div>

          <div className="space-y-1">
            <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 cursor-pointer text-xs text-zinc-200">
              <span className="flex items-center gap-1.5 truncate">
                <Music className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                {byoAudioName || "BYO Audio (.mp3/.wav)"}
              </span>
              <Upload className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <input
                type="file"
                accept="audio/mpeg,audio/wav,audio/mp4,audio/x-m4a"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  onSelectByoAudio(f);
                }}
              />
            </label>
            {byoAudioName && (
              <button
                type="button"
                onClick={() => onSelectByoAudio(null)}
                className="text-[11px] text-zinc-400 hover:text-rose-400"
              >
                Clear custom audio (use Web Audio synth)
              </button>
            )}
          </div>
        </div>
        <p className="text-[11px] text-zinc-500">{appConfig.legal.byoNotice}</p>
      </div>

      {/* Subtitle Cues Editor */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
            Subtitles (Auto-Separated Zone)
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

        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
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
                  aria-label="Remove subtitle"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400">
                <span>Start (ms):</span>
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
                <span>End (ms):</span>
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

      <button
        type="button"
        onClick={() => setActiveStep(3)}
        className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold text-xs transition-colors"
      >
        Next: Safe-Zone Preview & Export →
      </button>
    </div>
  );
}
