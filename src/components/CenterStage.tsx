"use client";

import { useCallback, useMemo, useRef } from "react";
import { getPresetById } from "@/lib/config-loader";
import type { RenderMediaSources } from "@/lib/renderer/types";
import { useEditorStore } from "@/lib/store";
import { PreviewCanvas } from "./PreviewCanvas";
import { SafeZoneToggle } from "./SafeZoneToggle";
import { TransportBar, formatMmSs } from "./TransportBar";

interface CenterStageProps {
  mediaSources: RenderMediaSources;
  audioBuffer: AudioBuffer | null;
  previewMuted: boolean;
  onTogglePreviewMute: () => void;
}

export function CenterStage({
  mediaSources,
  audioBuffer,
  previewMuted,
  onTogglePreviewMute,
}: CenterStageProps) {
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);
  const preset = useMemo(
    () => customPreset ?? getPresetById(presetId),
    [customPreset, presetId]
  );

  const fillRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const timeTextRef = useRef<HTMLSpanElement | null>(null);

  const handleTimeTick = useCallback(
    (timeMs: number) => {
      const pct = Math.min(
        100,
        Math.max(0, (timeMs / Math.max(1, preset.totalDurationMs)) * 100)
      );
      if (fillRef.current) fillRef.current.style.width = `${pct}%`;
      if (thumbRef.current) thumbRef.current.style.left = `${pct}%`;
      if (timeTextRef.current) {
        timeTextRef.current.textContent = formatMmSs(timeMs);
      }
    },
    [preset.totalDurationMs]
  );

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3 min-h-0">
      <div className="w-full max-w-[360px]">
        <SafeZoneToggle />
      </div>

      <div className="flex-1 min-h-0 w-full flex items-center justify-center">
        <PreviewCanvas
          mediaSources={mediaSources}
          audioBuffer={audioBuffer}
          previewMuted={previewMuted}
          onTogglePreviewMute={onTogglePreviewMute}
          onTimeTick={handleTimeTick}
        />
      </div>

      <TransportBar
        preset={preset}
        previewMuted={previewMuted}
        onTogglePreviewMute={onTogglePreviewMute}
        fillRef={fillRef}
        thumbRef={thumbRef}
        timeTextRef={timeTextRef}
      />
    </div>
  );
}
