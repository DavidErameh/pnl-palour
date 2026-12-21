"use client";

import { useEffect, useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { loadAssetManifest } from "@/lib/config-loader";
import type { ClipFitMode } from "@/lib/renderer/types";
import type { EditzItem } from "@/lib/schemas";
import { useEditorStore } from "@/lib/store";
import { Button } from "./ui/Button";
import { SegmentedControl } from "./ui/SegmentedControl";
import { Skeleton } from "./ui/Skeleton";

type EditzType = "anime" | "phonk" | "cinema" | "glitch";
type RatioFilter = "all" | "9:16" | "1:1" | "16:9";

export function EditzLibrary() {
  const [items, setItems] = useState<EditzItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [ratioFilter, setRatioFilter] = useState<RatioFilter>("all");

  const selectedEditId = useEditorStore((s) => s.selectedEditId);
  const clipFitMode = useEditorStore((s) => s.clipFitMode);
  const selectEdit = useEditorStore((s) => s.selectEdit);
  const setClipFitMode = useEditorStore((s) => s.setClipFitMode);
  const setCenterView = useEditorStore((s) => s.setCenterView);

  useEffect(() => {
    let cancelled = false;
    loadAssetManifest()
      .then((m) => {
        if (!cancelled) setItems(m?.editz ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    if (ratioFilter === "all") return items;
    return items.filter((item) => item.aspectRatio === ratioFilter);
  }, [items, ratioFilter]);

  function handlePick(item: EditzItem) {
    const defaultFit: ClipFitMode =
      item.aspectRatio === "9:16" ? "cover" : "contain_blur";
    selectEdit(item.id, defaultFit, item.durationMs);
    setCenterView("preview");
  }

  return (
    <div className="w-full max-w-[560px] h-full flex flex-col min-h-0 space-y-4">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div>
          <h3 className="text-sm font-semibold text-white">Editz Library</h3>
          <p className="text-xs text-[#A3A3A3]">
            {items.length} anime edits · hover to preview, click to apply
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={selectedEditId === null ? "primary" : "secondary"}
            size="sm"
            onClick={() => {
              selectEdit(null, "cover", null);
              setCenterView("preview");
            }}
          >
            <Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />
            Procedural
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCenterView("preview")}
          >
            Back to Preview
          </Button>
        </div>
      </div>

      {/* Editz Type Toggle (Anime active; others Coming Soon) */}
      <div className="space-y-1.5 shrink-0">
        <span className="block text-xs font-medium uppercase tracking-[0.04em] text-[#A3A3A3]">
          Editz Type
        </span>
        <SegmentedControl<EditzType>
          ariaLabel="Editz type"
          size="sm"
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

      {/* Aspect Ratio Filter + Fit Mode */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <SegmentedControl<RatioFilter>
          ariaLabel="Filter by aspect ratio"
          size="sm"
          value={ratioFilter}
          onChange={setRatioFilter}
          className="w-60"
          options={[
            { value: "all", label: "All" },
            { value: "9:16", label: "9:16" },
            { value: "1:1", label: "1:1" },
            { value: "16:9", label: "16:9" },
          ]}
        />
        <SegmentedControl<ClipFitMode>
          ariaLabel="Video fit mode"
          size="sm"
          value={clipFitMode}
          onChange={setClipFitMode}
          className="w-44"
          options={[
            { value: "contain_blur", label: "Fit + Blur" },
            { value: "cover", label: "Fill Crop" },
          ]}
        />
      </div>

      {/* Lazy-Loaded 3-Column Feed (3 videos per row x 9 rows = 27 edits) */}
      {loading ? (
        <div className="grid grid-cols-3 gap-2.5">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[9/14] w-full" />
          ))}
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-3 gap-2.5 content-start">
          {filtered.map((item) => {
            const active = selectedEditId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePick(item)}
                className={`group relative aspect-[9/14] rounded-[10px] border overflow-hidden bg-[#141414] text-left transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 ${
                  active
                    ? "border-white"
                    : "border-[#1F1F1F] hover:border-[#4A4A4A]"
                }`}
              >
                <video
                  src={`${item.src}#t=0.5`}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  onMouseEnter={(e) => {
                    void e.currentTarget.play().catch(() => {});
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.pause();
                    e.currentTarget.currentTime = 0.5;
                  }}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-2 bg-black/80 border-t border-[#1F1F1F] flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-white truncate">
                    {item.label}
                  </span>
                  <span className="text-[10px] text-[#A3A3A3] tabular-nums shrink-0">
                    {item.aspectRatio}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
