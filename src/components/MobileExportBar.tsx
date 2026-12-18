"use client";

import { SlidersHorizontal } from "lucide-react";
import { useEditorStore } from "@/lib/store";
import { Button } from "./ui/Button";

interface MobileExportBarProps {
  onExport: () => void;
  onOpenOptions: () => void;
}

export function MobileExportBar({
  onExport,
  onOpenOptions,
}: MobileExportBarProps) {
  const hasTradeData = useEditorStore((s) => s.hasTradeData);
  const exportStatus = useEditorStore((s) => s.exportStatus);
  const exportProgress = useEditorStore((s) => s.exportProgress);

  return (
    <div className="lg:hidden sticky bottom-0 z-30 border-t border-[#1F1F1F] bg-[#0A0A0A] px-4 py-3 flex items-center gap-2.5">
      <Button
        variant="secondary"
        size="lg"
        onClick={onOpenOptions}
        className="min-w-[44px] min-h-[44px] px-3"
        aria-label="Open export options and customize"
      >
        <SlidersHorizontal className="w-4 h-4" strokeWidth={1.5} />
      </Button>
      <Button
        variant="primary"
        size="lg"
        disabled={!hasTradeData}
        loading={exportStatus === "exporting"}
        onClick={onExport}
        className="flex-1 min-h-[44px]"
      >
        {exportStatus === "exporting"
          ? `Exporting ${exportProgress?.percent ?? 0}%`
          : "Export MP4"}
      </Button>
    </div>
  );
}
