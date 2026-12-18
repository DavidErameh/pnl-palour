"use client";

import { appConfig, type ExportTierId } from "@/config/app.config";
import { estimateExportSizeMb } from "@/lib/export/export-pipeline";
import { useEditorStore } from "@/lib/store";
import { SegmentedControl } from "./ui/SegmentedControl";

interface QualitySelectorProps {
  durationMs: number;
  disabled?: boolean;
}

export function QualitySelector({
  durationMs,
  disabled = false,
}: QualitySelectorProps) {
  const exportTierId = useEditorStore((s) => s.exportTierId);
  const muteAudio = useEditorStore((s) => s.muteAudio);
  const watermarkEnabled = useEditorStore((s) => s.watermarkEnabled);
  const setExportTierId = useEditorStore((s) => s.setExportTierId);

  const tier = appConfig.exportTiers[exportTierId];
  const estMb = estimateExportSizeMb(tier, durationMs, muteAudio);

  return (
    <div className="space-y-2">
      <SegmentedControl<ExportTierId>
        ariaLabel="Export quality"
        value={exportTierId}
        onChange={(v) => {
          if (!disabled) setExportTierId(v);
        }}
        options={[
          { value: "free_720p", label: "720p Free", disabled },
          { value: "creator_1080p", label: "1080p Creator", disabled },
        ]}
      />
      <div className="flex items-center justify-between text-xs text-[#6B6B6B] tabular-nums">
        <span>{watermarkEnabled ? "Watermark on" : "Watermark off"}</span>
        <span>
          ~{estMb.toFixed(1)} MB · {(durationMs / 1000).toFixed(0)}s
        </span>
      </div>
    </div>
  );
}
