"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { appConfig } from "@/config/app.config";
import {
  BUILTIN_PRESETS,
  getPresetById,
  loadAssetManifest,
} from "@/lib/config-loader";
import {
  decodeAudioFileToBuffer,
  renderProceduralAudioBuffer,
} from "@/lib/renderer/audio-synth";
import type { RenderMediaSources } from "@/lib/renderer/types";
import { useEditorStore } from "@/lib/store";
import { CustomizeDrawer } from "@/components/CustomizeDrawer";
import { ExpressExportPanel } from "@/components/ExpressExportPanel";
import { IngestPanel } from "@/components/IngestPanel";
import { PreviewCanvas } from "@/components/PreviewCanvas";
import { StudioHeader } from "@/components/StudioHeader";
import { TimelineScrubber } from "@/components/TimelineScrubber";

export default function StudioPage() {
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);
  const mood = useEditorStore((s) => s.mood);
  const setPresetId = useEditorStore((s) => s.setPresetId);
  const setMood = useEditorStore((s) => s.setMood);

  const preset = useMemo(
    () => customPreset ?? getPresetById(presetId),
    [customPreset, presetId]
  );

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [byoVideoEl, setByoVideoEl] = useState<HTMLVideoElement | null>(null);
  const [byoVideoName, setByoVideoName] = useState<string | null>(null);
  const [byoAudioFile, setByoAudioFile] = useState<File | null>(null);
  const [byoAudioName, setByoAudioName] = useState<string | null>(null);
  const [rawScreenshotImg, setRawScreenshotImg] =
    useState<HTMLImageElement | null>(null);
  const [cutoutCanvas, setCutoutCanvas] = useState<HTMLCanvasElement | null>(
    null
  );
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [usingProceduralMedia, setUsingProceduralMedia] = useState(true);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [incomingFile, setIncomingFile] = useState<{
    file: File;
    seq: number;
  } | null>(null);
  const seqRef = useRef(0);

  // Global Ctrl/Cmd+V Paste & Drag-and-Drop anywhere on page
  useEffect(() => {
    function acceptImageFile(file: File | null | undefined) {
      if (!file) return;
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        return;
      }
      seqRef.current += 1;
      setIncomingFile({ file, seq: seqRef.current });
    }

    function onPaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            acceptImageFile(file);
            return;
          }
        }
      }
    }

    function onDragOver(e: DragEvent) {
      e.preventDefault();
      setIsDraggingOver(true);
    }

    function onDragLeave(e: DragEvent) {
      if (e.relatedTarget === null) {
        setIsDraggingOver(false);
      }
    }

    function onDrop(e: DragEvent) {
      e.preventDefault();
      setIsDraggingOver(false);
      const file = e.dataTransfer?.files?.[0];
      acceptImageFile(file);
    }

    window.addEventListener("paste", onPaste);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  // Check asset manifest once on mount; fallback cleanly to procedural audio/visuals
  useEffect(() => {
    let cancelled = false;
    async function checkManifest() {
      const manifest = await loadAssetManifest();
      if (!manifest || cancelled) return;
      const track = manifest.audioTracks.find(
        (t) => t.id === preset.audioSlotId
      );
      if (track && !byoAudioFile) {
        try {
          const res = await fetch(track.src, { method: "HEAD" });
          if (res.ok && !cancelled) {
            const buf = await decodeAudioFileToBuffer(track.src);
            if (!cancelled) {
              setAudioBuffer(buf);
              setUsingProceduralMedia(false);
              return;
            }
          }
        } catch {
          // 404 or missing file -> fall through to procedural synth
        }
      }
    }
    void checkManifest();
    return () => {
      cancelled = true;
    };
  }, [preset.audioSlotId, byoAudioFile]);

  // Synthesize or decode audio buffer whenever preset or BYO audio changes
  useEffect(() => {
    let cancelled = false;
    async function prepareAudio() {
      if (byoAudioFile) {
        try {
          const decoded = await decodeAudioFileToBuffer(byoAudioFile);
          if (!cancelled) setAudioBuffer(decoded);
          return;
        } catch {
          // Fall back to synth
        }
      }
      const synth = await renderProceduralAudioBuffer(preset);
      if (!cancelled) setAudioBuffer(synth);
    }
    void prepareAudio();
    return () => {
      cancelled = true;
    };
  }, [preset, byoAudioFile]);

  function handleSelectByoVideo(file: File | null) {
    if (!file) {
      setByoVideoEl(null);
      setByoVideoName(null);
      setUsingProceduralMedia(true);
      return;
    }
    if (file.size > appConfig.canvas.maxByoVideoBytes) return;
    const url = URL.createObjectURL(file);
    const vid = document.createElement("video");
    vid.src = url;
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;
    vid.preload = "auto";
    vid.onloadeddata = () => {
      setByoVideoEl(vid);
      setByoVideoName(file.name);
      setUsingProceduralMedia(false);
    };
  }

  function handleSelectByoAudio(file: File | null) {
    if (!file) {
      setByoAudioFile(null);
      setByoAudioName(null);
      return;
    }
    if (file.size > appConfig.canvas.maxByoAudioBytes) return;
    setByoAudioFile(file);
    setByoAudioName(file.name);
  }

  const mediaSources: RenderMediaSources = useMemo(
    () => ({
      byoVideoEl,
      rawScreenshotImg,
      cutoutCanvas,
    }),
    [byoVideoEl, rawScreenshotImg, cutoutCanvas]
  );

  function triggerQuickExport() {
    const exportBtn = document.querySelector<HTMLButtonElement>(
      "[data-quick-export]"
    );
    exportBtn?.click();
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <StudioHeader
        onOpenCustomize={() => setCustomizeOpen(true)}
        onQuickExport={triggerQuickExport}
      />

      {isDraggingOver && (
        <div className="fixed inset-0 z-50 bg-emerald-500/15 backdrop-blur-xs border-4 border-dashed border-emerald-400 flex items-center justify-center pointer-events-none">
          <div className="bg-zinc-950/90 px-6 py-4 rounded-2xl border border-emerald-500 text-emerald-300 font-bold text-sm">
            Drop PnL Screenshot Anywhere to Auto-Build Edit
          </div>
        </div>
      )}

      {/* One-Screen 3-Column Layout: Input | Autoplay Preview | Export */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Input */}
        <section className="lg:col-span-4 bg-zinc-900/45 border border-zinc-800/80 rounded-2xl p-4 order-2 lg:order-1">
          <IngestPanel
            onRawScreenshotLoaded={setRawScreenshotImg}
            onCutoutLoaded={setCutoutCanvas}
            hasCutout={cutoutCanvas !== null}
            incomingFile={incomingFile}
          />
        </section>

        {/* Center: Autoplay Live 9:16 Preview + Preset Pills */}
        <section className="lg:col-span-5 space-y-3.5 order-1 lg:order-2 lg:sticky lg:top-18">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-mono text-zinc-400">
              1080×1920 AUTOPLAY
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMood(mood === "win" ? "loss" : "win")}
                className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                  mood === "win"
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                    : "bg-rose-500/15 border-rose-500/40 text-rose-300"
                }`}
              >
                {mood === "win" ? "WIN AURA" : "RED ARC"}
              </button>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                {usingProceduralMedia ? "Procedural FX" : "Custom Media"}
              </span>
            </div>
          </div>

          <PreviewCanvas
            mediaSources={mediaSources}
            audioBuffer={audioBuffer}
          />

          {/* Compact 1-Row Preset Pills */}
          <div className="grid grid-cols-3 gap-1.5">
            {BUILTIN_PRESETS.map((p) => {
              const active = presetId === p.id && !customPreset;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPresetId(p.id)}
                  className={`px-2.5 py-2 rounded-xl border text-center transition-colors ${
                    active
                      ? "bg-emerald-500/15 border-emerald-500 text-emerald-200"
                      : "bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <div className="text-[11px] font-bold truncate">{p.name}</div>
                  <div className="text-[10px] font-mono text-zinc-500">
                    {p.totalDurationMs / 1000}s
                  </div>
                </button>
              );
            })}
          </div>

          <TimelineScrubber preset={preset} />
        </section>

        {/* Right: 1-Click Export */}
        <section className="lg:col-span-3 order-3 lg:sticky lg:top-18">
          <ExpressExportPanel
            mediaSources={mediaSources}
            audioBuffer={audioBuffer}
          />
        </section>
      </main>

      <CustomizeDrawer
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        byoVideoName={byoVideoName}
        byoAudioName={byoAudioName}
        onSelectByoVideo={handleSelectByoVideo}
        onSelectByoAudio={handleSelectByoAudio}
      />
    </div>
  );
}
