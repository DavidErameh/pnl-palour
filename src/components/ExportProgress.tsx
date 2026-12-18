"use client";

import type { ExportProgressInfo } from "@/types/ui-contracts";
import { Button } from "./ui/Button";
import { ProgressBar } from "./ui/ProgressBar";

interface ExportProgressProps {
  progress: ExportProgressInfo;
  onCancel: () => void;
}

const PHASE_LABELS: Record<ExportProgressInfo["phase"], string> = {
  preparing: "Preparing frames",
  encoding_video: "Encoding video",
  encoding_audio: "Encoding audio",
  muxing: "Finalizing MP4",
};

export function ExportProgress({ progress, onCancel }: ExportProgressProps) {
  return (
    <div className="p-4 rounded-[14px] bg-[#141414] border border-[#2E2E2E] space-y-3">
      <ProgressBar
        value={progress.percent}
        label={`${PHASE_LABELS[progress.phase]} (${progress.encoder})`}
      />
      <Button
        variant="secondary"
        size="sm"
        className="w-full"
        onClick={onCancel}
      >
        Cancel
      </Button>
    </div>
  );
}
