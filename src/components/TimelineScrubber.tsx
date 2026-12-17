"use client";

import { Pause, Play, SkipBack } from "lucide-react";
import type { PresetManifest } from "@/lib/schemas";
import { useEditorStore } from "@/lib/store";

interface TimelineScrubberProps {
  preset: PresetManifest;
}

function formatTime(ms: number): string {
  const sec = ms / 1000;
  return `${sec.toFixed(1)}s`;
}

export function TimelineScrubber({ preset }: TimelineScrubberProps) {
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const currentTimeMs = useEditorStore((s) => s.currentTimeMs);
  const setIsPlaying = useEditorStore((s) => s.setIsPlaying);
  const setCurrentTimeMs = useEditorStore((s) => s.setCurrentTimeMs);

  const total = preset.totalDurationMs;
  const buildupPct = (preset.phases.buildup.endMs / total) * 100;
  const riserPct =
    ((preset.phases.riser.endMs - preset.phases.riser.startMs) / total) * 100;
  const dropPct = Math.max(0, 100 - buildupPct - riserPct);
  const playheadPct = Math.min(100, Math.max(0, (currentTimeMs / total) * 100));

  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!isPlaying && currentTimeMs >= total - 50) {
                setCurrentTimeMs(0);
              }
              setIsPlaying(!isPlaying);
            }}
            className="w-8 h-8 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center justify-center transition-colors"
            aria-label={isPlaying ? "Pause preview" : "Play preview"}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setCurrentTimeMs(0);
            }}
            className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center justify-center transition-colors"
            aria-label="Restart preview"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-zinc-300 ml-1">
            {formatTime(currentTimeMs)} / {formatTime(total)}
          </span>
        </div>

        <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-wider">
          <span className="flex items-center gap-1 text-zinc-400">
            <span className="w-2 h-2 rounded-full bg-sky-500/70" /> Buildup
          </span>
          <span className="flex items-center gap-1 text-zinc-400">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> Riser
          </span>
          <span className="flex items-center gap-1 text-zinc-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> Drop
          </span>
        </div>
      </div>

      {/* Phase Bar + Beat Cut Markers + Scrubber */}
      <div className="relative h-7 flex items-center">
        <div className="absolute inset-x-0 h-2.5 rounded-full overflow-hidden flex bg-zinc-800">
          <div
            style={{ width: `${buildupPct}%` }}
            className="bg-sky-500/40 h-full"
          />
          <div
            style={{ width: `${riserPct}%` }}
            className="bg-amber-400/65 h-full"
          />
          <div
            style={{ width: `${dropPct}%` }}
            className="bg-emerald-500/65 h-full"
          />
        </div>

        {/* Beat Cut Markers */}
        {preset.cutMarkersMs.map((m, idx) => (
          <div
            key={`${m}-${idx}`}
            style={{ left: `${(m / total) * 100}%` }}
            className={`absolute top-1.5 w-0.5 pointer-events-none ${
              m === preset.dropAtMs
                ? "h-4 bg-white shadow-[0_0_6px_#fff]"
                : "h-2.5 bg-zinc-200/50"
            }`}
          />
        ))}

        {/* Playhead */}
        <div
          style={{ left: `${playheadPct}%` }}
          className="absolute top-0.5 bottom-0.5 w-1 -ml-0.5 rounded bg-white shadow pointer-events-none"
        />

        <input
          type="range"
          min={0}
          max={total}
          step={16}
          value={currentTimeMs}
          onChange={(e) => {
            setIsPlaying(false);
            setCurrentTimeMs(Number(e.target.value));
          }}
          aria-label="Timeline scrubber"
          className="relative w-full h-7 opacity-0 cursor-pointer z-10"
        />
      </div>
    </div>
  );
}
