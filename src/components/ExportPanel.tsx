"use client";

import { useMemo } from "react";
import { getPresetById } from "@/lib/config-loader";
import { useEditorStore } from "@/lib/store";
import { CustomizeAccordion } from "./CustomizeAccordion";
import { ExportProgress } from "./ExportProgress";
import { QualitySelector } from "./QualitySelector";
import { Button } from "./ui/Button";
import { Tooltip } from "./ui/Tooltip";

interface ExportPanelProps {
  onExport: () => void;
  onCancelExport: () => void;
  byoVideoName: string | null;
  byoAudioName: string | null;
  hasCutout: boolean;
  onSelectByoVideo: (file: File | null) => void;
  onSelectByoAudio: (file: File | null) => void;
}

export function ExportPanel({
  onExport,
  onCancelExport,
  byoVideoName,
  byoAudioName,
  hasCutout,
  onSelectByoVideo,
  onSelectByoAudio,
}: ExportPanelProps) {
  const hasTradeData = useEditorStore((s) => s.hasTradeData);
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);
  const selectedEditDurationMs = useEditorStore((s) => s.selectedEditDurationMs);
  const exportStatus = useEditorStore((s) => s.exportStatus);
  const exportProgress = useEditorStore((s) => s.exportProgress);
  const exportSizeMb = useEditorStore((s) => s.exportSizeMb);
  const exportError = useEditorStore((s) => s.exportError);

  const preset = useMemo(() => {
    const base = customPreset ?? getPresetById(presetId);
    if (!selectedEditDurationMs) return base;
    const clamped = Math.max(4000, Math.min(30000, selectedEditDurationMs));
    return { ...base, totalDurationMs: clamped };
  }, [customPreset, presetId, selectedEditDurationMs]);

  const isExporting = exportStatus === "exporting";
  const webCodecsUnsupported =
    typeof window !== "undefined" && typeof VideoEncoder === "undefined";

  const exportButton = (
    <Button
      variant="primary"
      size="lg"
      className="w-full h-12"
      disabled={!hasTradeData || isExporting}
      loading={isExporting}
      onClick={onExport}
    >
      {isExporting ? "Exporting..." : "Export MP4"}
    </Button>
  );

  return (
    <div className="space-y-5">
      {/* Pinned Primary Export CTA */}
      <div className="space-y-2.5">
        {!hasTradeData ? (
          <Tooltip content="Add a screenshot or trade first">
            {exportButton}
          </Tooltip>
        ) : (
          exportButton
        )}

        {webCodecsUnsupported && (
          <p className="text-xs text-[#A3A3A3]">
            WebCodecs unavailable — export will use the slower WASM fallback.
          </p>
        )}

        {isExporting && exportProgress && (
          <ExportProgress progress={exportProgress} onCancel={onCancelExport} />
        )}

        {exportStatus === "done" && exportSizeMb !== null && (
          <div className="flex items-center justify-between px-3 py-2 rounded-[10px] bg-[#141414] border border-[#1F1F1F] text-xs">
            <span className="text-white tabular-nums">
              Saved. Size {exportSizeMb.toFixed(1)} MB.
            </span>
            <Button variant="ghost" size="sm" onClick={onExport}>
              Export again
            </Button>
          </div>
        )}

        {exportStatus === "error" && exportError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-[#141414] border border-[#F87171]/60 text-xs"
          >
            <span className="text-[#F87171]">{exportError}</span>
            <Button variant="ghost" size="sm" onClick={onExport}>
              Retry
            </Button>
          </div>
        )}
      </div>

      {/* Single-line Quality Selector */}
      <QualitySelector
        durationMs={preset.totalDurationMs}
        disabled={isExporting}
      />

      {/* Collapsed-by-default Customize Accordion */}
      <CustomizeAccordion
        byoVideoName={byoVideoName}
        byoAudioName={byoAudioName}
        hasCutout={hasCutout}
        onSelectByoVideo={onSelectByoVideo}
        onSelectByoAudio={onSelectByoAudio}
      />
    </div>
  );
}
