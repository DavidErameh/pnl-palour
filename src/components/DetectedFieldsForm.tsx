"use client";

import { useState } from "react";
import { useEditorStore } from "@/lib/store";
import { ConfidenceDot } from "./ConfidenceDot";
import { PlatformChip } from "./PlatformChip";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { SegmentedControl } from "./ui/SegmentedControl";

export function DetectedFieldsForm() {
  const hasTradeData = useEditorStore((s) => s.hasTradeData);
  const tradeSource = useEditorStore((s) => s.tradeSource);
  const platformId = useEditorStore((s) => s.platformId);
  const fields = useEditorStore((s) => s.fields);
  const ocrConfidences = useEditorStore((s) => s.ocrConfidences);
  const screenshotStatus = useEditorStore((s) => s.screenshotStatus);
  const setField = useEditorStore((s) => s.setField);

  const [manualExpand, setManualExpand] = useState(false);

  if (!hasTradeData || tradeSource !== "screenshot") {
    return null;
  }

  const confEntries = Object.entries(ocrConfidences);
  const hasLowConfidence =
    screenshotStatus === "partial" ||
    confEntries.some(([, c]) => typeof c === "number" && c < 0.75);

  const isExpanded = hasLowConfidence || manualExpand;

  return (
    <div className="rounded-[14px] bg-[#141414] border border-[#1F1F1F] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <PlatformChip platformId={platformId} suffix="detected" />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setManualExpand(!isExpanded)}
        >
          {isExpanded ? "Done" : "Edit"}
        </Button>
      </div>

      {!isExpanded ? (
        <div className="flex items-center justify-between gap-2 text-sm tabular-nums">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-medium text-white truncate">
              {fields.ticker || "—"}
            </span>
            {fields.side && (
              <span className="text-xs text-[#A3A3A3]">{fields.side}</span>
            )}
            {fields.leverage && (
              <span className="text-xs text-[#6B6B6B]">{fields.leverage}</span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`font-semibold ${
                (fields.pnlPercent || "").startsWith("-")
                  ? "text-[#F87171]"
                  : "text-[#4ADE80]"
              }`}
            >
              {fields.pnlPercent || "—"}
            </span>
            {fields.pnlUsd && (
              <span className="text-xs text-[#A3A3A3]">{fields.pnlUsd}</span>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-2 gap-3">
            <FieldWithConfidence
              id="ocr-ticker"
              label="Ticker"
              value={fields.ticker ?? ""}
              confidence={ocrConfidences.ticker}
              onChange={(v) => setField("ticker", v)}
              placeholder="ZOL"
            />
            <FieldWithConfidence
              id="ocr-roi"
              label="ROI %"
              value={fields.pnlPercent ?? ""}
              confidence={ocrConfidences.pnlPercent}
              onChange={(v) => setField("pnlPercent", v)}
              placeholder="+505.94%"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FieldWithConfidence
              id="ocr-pnl-usd"
              label="PnL $"
              value={fields.pnlUsd ?? ""}
              confidence={ocrConfidences.pnlUsd}
              onChange={(v) => setField("pnlUsd", v)}
              placeholder="+$1,780"
            />
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium uppercase tracking-[0.04em] text-[#A3A3A3]">
                  Side
                </span>
                <ConfidenceDot confidence={ocrConfidences.side} />
              </div>
              <SegmentedControl
                ariaLabel="Position side"
                value={fields.side === "SHORT" ? "SHORT" : "LONG"}
                onChange={(val) => setField("side", val)}
                options={[
                  { value: "LONG", label: "Long" },
                  { value: "SHORT", label: "Short" },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FieldWithConfidence
              id="ocr-leverage"
              label="Leverage"
              value={fields.leverage ?? ""}
              confidence={ocrConfidences.leverage}
              onChange={(v) => setField("leverage", v)}
              placeholder="20x"
            />
            <FieldWithConfidence
              id="ocr-handle"
              label="Handle"
              value={fields.refHandle ?? ""}
              confidence={ocrConfidences.refHandle}
              onChange={(v) => setField("refHandle", v)}
              placeholder="@handle"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function FieldWithConfidence({
  id,
  label,
  value,
  confidence,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  confidence?: number;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  const low = typeof confidence === "number" && confidence < 0.75;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <label
          htmlFor={id}
          className="text-xs font-medium uppercase tracking-[0.04em] text-[#A3A3A3]"
        >
          {label}
        </label>
        <ConfidenceDot confidence={confidence} />
      </div>
      <Input
        id={id}
        value={value}
        highlighted={low}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
