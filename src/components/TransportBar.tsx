"use client";

import type { RefObject } from "react";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { PresetManifest } from "@/lib/schemas";
import { useEditorStore } from "@/lib/store";
import { Button } from "./ui/Button";
import { Slider } from "./ui/Slider";

interface TransportBarProps {
  preset: PresetManifest;
  previewMuted: boolean;
  onTogglePreviewMute: () => void;
  fillRef: RefObject<HTMLDivElement | null>;
  thumbRef: RefObject<HTMLDivElement | null>;
  timeTextRef: RefObject<HTMLSpanElement | null>;
}

export function formatMmSs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function TransportBar({
  preset,
  previewMuted,
  onTogglePreviewMute,
  fillRef,
  thumbRef,
  timeTextRef,
}: TransportBarProps) {
  const hasTradeData = useEditorStore((s) => s.hasTradeData);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const currentTimeMs = useEditorStore((s) => s.currentTimeMs);
  const muteAudio = useEditorStore((s) => s.muteAudio);
  const setIsPlaying = useEditorStore((s) => s.setIsPlaying);
  const setCurrentTimeMs = useEditorStore((s) => s.setCurrentTimeMs);

  const total = preset.totalDurationMs;

  return (
    <div className="w-full max-w-[360px] flex items-center gap-2">
      <Button
        variant="icon"
        size="sm"
        disabled={!hasTradeData}
        onClick={() => setIsPlaying(!isPlaying)}
        aria-label={isPlaying ? "Pause preview" : "Play preview"}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4" strokeWidth={1.5} />
        ) : (
          <Play className="w-4 h-4" strokeWidth={1.5} />
        )}
      </Button>

      <Button
        variant="icon"
        size="sm"
        disabled={!hasTradeData}
        onClick={() => {
          setIsPlaying(false);
          setCurrentTimeMs(0);
        }}
        aria-label="Restart preview"
      >
        <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
      </Button>

      <Button
        variant="icon"
        size="sm"
        disabled={!hasTradeData || muteAudio}
        onClick={onTogglePreviewMute}
        aria-label={previewMuted || muteAudio ? "Unmute sound" : "Mute sound"}
      >
        {previewMuted || muteAudio ? (
          <VolumeX className="w-4 h-4" strokeWidth={1.5} />
        ) : (
          <Volume2 className="w-4 h-4 text-white" strokeWidth={1.5} />
        )}
      </Button>

      <div className="flex-1 px-1">
        <Slider
          min={0}
          max={total}
          value={currentTimeMs}
          ariaLabel="Timeline scrubber"
          tickMs={[preset.dropAtMs]}
          fillRef={fillRef}
          thumbRef={thumbRef}
          onChange={(val) => {
            setIsPlaying(false);
            setCurrentTimeMs(val);
          }}
        />
      </div>

      <span className="text-xs text-[#A3A3A3] tabular-nums shrink-0">
        <span ref={timeTextRef}>{formatMmSs(currentTimeMs)}</span> /{" "}
        {formatMmSs(total)}
      </span>
    </div>
  );
}
