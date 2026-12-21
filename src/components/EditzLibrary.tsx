"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Play, Sparkles } from "lucide-react";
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
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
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

      {/* 3-column anime clip feed */}
      <div className="feed-scroll flex-1 min-h-0 overflow-y-auto pr-1">
        {loading ? (
          <div className="grid grid-cols-3 gap-2.5 pb-2 content-start">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="aspect-[9/14] w-full">
                <Skeleton className="h-full w-full rounded-[12px]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-[14px] border border-dashed border-[#2E2E2E] text-center">
            <p className="text-sm font-medium text-white">No edits found</p>
            <p className="mt-1 text-xs text-[#A3A3A3]">
              Try a different aspect ratio filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 pb-2 content-start">
            {filtered.map((item) => {
              const active = selectedEditId === item.id;
              const durationSec = (item.durationMs / 1000).toFixed(1);
              return (
                <div
                  key={item.id}
                  className="relative aspect-[9/14] w-full"
                >
                  <button
                    type="button"
                    onClick={() => handlePick(item)}
                    aria-pressed={active}
                    aria-label={`Apply ${item.label}, ${item.aspectRatio}, ${durationSec} seconds`}
                    className={`group absolute inset-0 block h-full w-full overflow-hidden rounded-[12px] border bg-[#141414] text-left transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 ${
                      active
                        ? "border-white ring-2 ring-white/90 ring-offset-2 ring-offset-black"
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
                        if (Number.isFinite(e.currentTarget.duration)) {
                          e.currentTarget.currentTime = 0.5;
                        }
                      }}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                    />

                    {/* Readability gradient for feed metadata */}
                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/25" />

                    {active && (
                      <span className="absolute left-2 top-2 z-10 inline-flex items-center gap-1 rounded-[6px] bg-white px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-black">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        Selected
                      </span>
                    )}

                    <span className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/55 backdrop-blur-sm">
                        <Play className="h-3.5 w-3.5 translate-x-[1px] text-white" fill="currentColor" />
                      </span>
                    </span>

                    <span className="absolute right-2 top-2 z-10 rounded-[6px] border border-white/15 bg-black/60 px-1.5 py-0.5 text-[9px] font-medium text-white backdrop-blur-sm tabular-nums">
                      {item.aspectRatio}
                    </span>

                    <span className="pointer-events-none absolute inset-x-0 bottom-0 z-10 block p-2">
                      <span className="block truncate text-[11px] font-semibold leading-tight text-white">
                        {item.label}
                      </span>
                      <span className="mt-1 flex items-center justify-between text-[10px] leading-none text-white/65 tabular-nums">
                        <span>{durationSec}s</span>
                        <span className="uppercase tracking-[0.04em]">
                          {item.category}
                        </span>
                      </span>
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
