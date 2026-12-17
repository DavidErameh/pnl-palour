"use client";

import { useEffect, useMemo, useState } from "react";
import { appConfig } from "@/config/app.config";
import { getPresetById, loadAssetManifest } from "@/lib/config-loader";
import {
  decodeAudioFileToBuffer,
  renderProceduralAudioBuffer,
} from "@/lib/renderer/audio-synth";
import type { RenderMediaSources } from "@/lib/renderer/types";
import { useEditorStore } from "@/lib/store";
import { ExportModal } from "@/components/ExportModal";
import { IngestPanel } from "@/components/IngestPanel";
import { PreviewCanvas } from "@/components/PreviewCanvas";
import { SafeZonePanel } from "@/components/SafeZonePanel";
import { StudioHeader } from "@/components/StudioHeader";
import { StylePresetPanel } from "@/components/StylePresetPanel";
import { TimelineScrubber } from "@/components/TimelineScrubber";

export default function StudioPage() {
  const activeStep = useEditorStore((s) => s.activeStep);
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);

  const preset = useMemo(
    () => customPreset ?? getPresetById(presetId),
    [customPreset, presetId]
  );

  const [exportOpen, setExportOpen] = useState(false);
  const [byoVideoEl, setByoVideoEl] = useState<HTMLVideoElement | null>(null);
  const [byoVideoName, setByoVideoName] = useState<string | null>(null);
  const [byoAudioFile, setByoAudioFile] = useState<File | null>(null);
  const [byoAudioName, setByoAudioName] = useState<string | null>(null);
  const [rawScreenshotImg, setRawScreenshotImg] =
    useState<HTMLImageElement | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [usingProceduralMedia, setUsingProceduralMedia] = useState(true);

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
    }),
    [byoVideoEl, rawScreenshotImg]
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <StudioHeader onOpenExport={() => setExportOpen(true)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Column */}
        <section className="lg:col-span-7 bg-zinc-900/45 border border-zinc-800/80 rounded-2xl p-4 sm:p-5">
          {activeStep === 1 && (
            <IngestPanel onRawScreenshotLoaded={setRawScreenshotImg} />
          )}
          {activeStep === 2 && (
            <StylePresetPanel
              byoVideoName={byoVideoName}
              byoAudioName={byoAudioName}
              onSelectByoVideo={handleSelectByoVideo}
              onSelectByoAudio={handleSelectByoAudio}
            />
          )}
          {activeStep === 3 && (
            <SafeZonePanel onOpenExport={() => setExportOpen(true)} />
          )}
        </section>

        {/* Right Preview & Timeline Column */}
        <section className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-mono text-zinc-400">
              1080×1920 LIVE RENDER
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
              {usingProceduralMedia ? "Procedural Anime FX" : "Custom Media"}
            </span>
          </div>

          <PreviewCanvas
            mediaSources={mediaSources}
            audioBuffer={audioBuffer}
          />

          <TimelineScrubber preset={preset} />
        </section>
      </main>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        mediaSources={mediaSources}
        audioBuffer={audioBuffer}
      />
    </div>
  );
}
