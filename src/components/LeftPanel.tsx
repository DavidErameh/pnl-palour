"use client";

import { useEditorStore } from "@/lib/store";
import type { TradeSource } from "@/types/ui-contracts";
import { DetectedFieldsForm } from "./DetectedFieldsForm";
import { ManualEntryForm } from "./ManualEntryForm";
import { ScreenshotDropZone } from "./ScreenshotDropZone";
import { VerifiedBadge } from "./VerifiedBadge";
import { WalletLookup } from "./WalletLookup";
import { SegmentedControl } from "./ui/SegmentedControl";

interface LeftPanelProps {
  onProcessScreenshot: (file: File) => void;
  onRetryScreenshot: () => void;
}

export function LeftPanel({
  onProcessScreenshot,
  onRetryScreenshot,
}: LeftPanelProps) {
  const activeInputTab = useEditorStore((s) => s.activeInputTab);
  const setActiveInputTab = useEditorStore((s) => s.setActiveInputTab);
  const verifiedMeta = useEditorStore((s) => s.verifiedMeta);
  const hasTradeData = useEditorStore((s) => s.hasTradeData);
  const tradeSource = useEditorStore((s) => s.tradeSource);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">Input</h2>
        <VerifiedBadge
          show={hasTradeData && tradeSource === "wallet" && Boolean(verifiedMeta)}
        />
      </div>

      {/* Input Method Toggles above the input area */}
      <SegmentedControl<TradeSource>
        ariaLabel="Input method"
        value={activeInputTab}
        onChange={setActiveInputTab}
        options={[
          { value: "screenshot", label: "Upload" },
          { value: "wallet", label: "Wallet" },
          { value: "manual", label: "Manual" },
        ]}
      />

      {activeInputTab === "screenshot" && (
        <div className="space-y-4">
          <ScreenshotDropZone
            onFileSelected={onProcessScreenshot}
            onRetry={onRetryScreenshot}
          />
          <DetectedFieldsForm />
        </div>
      )}

      {activeInputTab === "wallet" && <WalletLookup />}
      {activeInputTab === "manual" && <ManualEntryForm />}
    </div>
  );
}
