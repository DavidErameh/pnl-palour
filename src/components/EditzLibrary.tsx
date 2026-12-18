"use client";

import { useEditorStore } from "@/lib/store";
import { Button } from "./ui/Button";
import { SegmentedControl } from "./ui/SegmentedControl";

type EditzType = "anime" | "phonk" | "cinema" | "glitch";

export function EditzLibrary() {
  const setCenterView = useEditorStore((s) => s.setCenterView);

  return (
    <div className="w-full max-w-[520px] h-full flex flex-col justify-start space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">Editz Library</h3>
          <p className="text-xs text-[#A3A3A3]">
            Choose an editz style for your PnL
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setCenterView("preview")}
        >
          Back to Preview
        </Button>
      </div>

      <div className="space-y-2.5">
        <span className="block text-xs font-medium uppercase tracking-[0.04em] text-[#A3A3A3]">
          Editz Type
        </span>
        <SegmentedControl<EditzType>
          ariaLabel="Editz type"
          value="anime"
          onChange={() => {}}
          options={[
            { value: "anime", label: "Anime" },
            { value: "phonk", label: "Phonk (Soon)", disabled: true },
            { value: "cinema", label: "Cinema (Soon)", disabled: true },
            { value: "glitch", label: "Glitch (Soon)", disabled: true },
          ]}
        />
      </div>

      <div className="rounded-[14px] bg-[#141414] border border-[#1F1F1F] p-5 text-center space-y-1.5">
        <p className="text-sm font-medium text-white">Anime Editz Active</p>
        <p className="text-xs text-[#6B6B6B]">
          Curated anime clips &amp; audio packs will appear here once the clips
          backend is connected.
        </p>
      </div>
    </div>
  );
}
