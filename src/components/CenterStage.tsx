"use client";

import { useCallback, useMemo, useRef } from "react";
import { getPresetById } from "@/lib/config-loader";
import type { RenderMediaSources } from "@/lib/renderer/types";
import { useEditorStore } from "@/lib/store";
import { EditzLibrary } from "./EditzLibrary";
import { MediaAdjustmentsButton } from "./MediaAdjustmentsButton";
import { PreviewCanvas } from "./PreviewCanvas";
import { SafeZoneToggle } from "./SafeZoneToggle";
import { TransportBar, formatMmSs } from "./TransportBar";
import { SegmentedControl } from "./ui/SegmentedControl";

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
  const centerView = useEditorStore((s) => s.centerView);
  const setCenterView = useEditorStore((s) => s.setCenterView);
  const hasTradeData = useEditorStore((s) => s.hasTradeData);
  const canPreview =
    hasTradeData || Boolean(mediaSources.byoVideoEl ?? mediaSources.manifestVideoEl);
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);
  const selectedEditDurationMs = useEditorStore((s) => s.selectedEditDurationMs);
  const preset = useMemo(() => {
    const base = customPreset ?? getPresetById(presetId);
    if (!selectedEditDurationMs) return base;
    const clamped = Math.max(4000, Math.min(30000, selectedEditDurationMs));
    return { ...base, totalDurationMs: clamped };
  }, [customPreset, presetId, selectedEditDurationMs]);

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
      <div className="w-full max-w-[520px] flex items-center justify-between gap-3">
        <SegmentedControl<"preview" | "library">
          size="sm"
          ariaLabel="Center stage mode"
          value={centerView}
          onChange={setCenterView}
          className="w-52 shrink-0"
          options={[
            { value: "preview", label: "Preview" },
            { value: "library", label: "Editz Library" },
          ]}
        />
        {centerView === "preview" && (
          <div className="flex items-center gap-2">
            <SafeZoneToggle />
            <MediaAdjustmentsButton />
          </div>
        )}
      </div>

      {centerView === "library" ? (
        <div className="flex-1 min-h-0 w-full flex items-center justify-center py-2">
          <EditzLibrary />
        </div>
      ) : (
        <>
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
            canPreview={canPreview}
            previewMuted={previewMuted}
            onTogglePreviewMute={onTogglePreviewMute}
            fillRef={fillRef}
            thumbRef={thumbRef}
            timeTextRef={timeTextRef}
          />
        </>
      )}
    </div>
  );
}
