"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { appConfig } from "@/config/app.config";
import { getPresetById, loadAssetManifest } from "@/lib/config-loader";
import { exportVideo, parseScreenshot } from "@/lib/mocks/pnl-mocks";
import {
  decodeAudioFileToBuffer,
  renderProceduralAudioBuffer,
} from "@/lib/renderer/audio-synth";
import type { RenderMediaSources, RenderState } from "@/lib/renderer/types";
import { useEditorStore } from "@/lib/store";
import { BottomSheet } from "@/components/BottomSheet";
import { CenterStage } from "@/components/CenterStage";
import { ExportPanel } from "@/components/ExportPanel";
import { GlobalDropTarget } from "@/components/GlobalDropTarget";
import { LeftPanel } from "@/components/LeftPanel";
import { MobileExportBar } from "@/components/MobileExportBar";
import { AppShell, TopBar } from "@/components/TopBar";
import { Toast } from "@/components/ui/Toast";

export default function StudioPage() {
  const hasTradeData = useEditorStore((s) => s.hasTradeData);
  const platformId = useEditorStore((s) => s.platformId);
  const cardHeroMode = useEditorStore((s) => s.cardHeroMode);
  const transparentCardBg = useEditorStore((s) => s.transparentCardBg);
  const fields = useEditorStore((s) => s.fields);
  const mood = useEditorStore((s) => s.mood);
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);
  const subtitles = useEditorStore((s) => s.subtitles);
  const safeZoneId = useEditorStore((s) => s.safeZoneId);
  const anonymizeDollarSize = useEditorStore((s) => s.anonymizeDollarSize);
  const exportTierId = useEditorStore((s) => s.exportTierId);
  const muteAudio = useEditorStore((s) => s.muteAudio);
  const watermarkEnabled = useEditorStore((s) => s.watermarkEnabled);
  const watermarkText = useEditorStore((s) => s.watermarkText);
  const verifiedMeta = useEditorStore((s) => s.verifiedMeta);
  const adjustments = useEditorStore((s) => s.adjustments);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const selectedEditId = useEditorStore((s) => s.selectedEditId);
  const selectedEditDurationMs = useEditorStore((s) => s.selectedEditDurationMs);
  const clipFitMode = useEditorStore((s) => s.clipFitMode);
  const selectedClipPackId = useEditorStore((s) => s.selectedClipPackId);
  const selectedAudioTrackId = useEditorStore((s) => s.selectedAudioTrackId);
  const selectEdit = useEditorStore((s) => s.selectEdit);

  const setIsPlaying = useEditorStore((s) => s.setIsPlaying);
  const setScreenshotState = useEditorStore((s) => s.setScreenshotState);
  const applyScreenshotFields = useEditorStore((s) => s.applyScreenshotFields);
  const setExportState = useEditorStore((s) => s.setExportState);
  const setActiveInputTab = useEditorStore((s) => s.setActiveInputTab);

  const preset = useMemo(() => {
    const base = customPreset ?? getPresetById(presetId);
    if (!selectedEditDurationMs) return base;
    const clamped = Math.max(4000, Math.min(30000, selectedEditDurationMs));
    return { ...base, totalDurationMs: clamped };
  }, [customPreset, presetId, selectedEditDurationMs]);

  const [helpOpen, setHelpOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [previewMuted, setPreviewMuted] = useState(true);
  const [toast, setToast] = useState<{
    message: string;
    tone: "default" | "error";
  } | null>(null);

  const [byoVideoEl, setByoVideoEl] = useState<HTMLVideoElement | null>(null);
  const [manifestVideo, setManifestVideo] = useState<{
    editId: string;
    el: HTMLVideoElement;
  } | null>(null);
  const [byoVideoName, setByoVideoName] = useState<string | null>(null);
  const [byoAudioFile, setByoAudioFile] = useState<File | null>(null);
  const [byoAudioName, setByoAudioName] = useState<string | null>(null);
  const [rawScreenshotImg, setRawScreenshotImg] =
    useState<HTMLImageElement | null>(null);
  const [cutoutCanvas, setCutoutCanvas] = useState<HTMLCanvasElement | null>(
    null
  );
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);

  const lastFileRef = useRef<File | null>(null);
  const abortExportRef = useRef<AbortController | null>(null);

  // Offline status toast
  useEffect(() => {
    function onOffline() {
      setToast({
        message: "You are offline. Local screenshot editing still works.",
        tone: "error",
      });
    }
    window.addEventListener("offline", onOffline);
    return () => window.removeEventListener("offline", onOffline);
  }, []);

  // Auto-select first lightweight anime edit when trade data loads if none selected
  useEffect(() => {
    if (!hasTradeData || selectedEditId !== null) return;
    let cancelled = false;
    loadAssetManifest().then((m) => {
      if (cancelled || !m?.editz?.length) return;
      const preferred =
        m.editz.find((e) => e.aspectRatio === "9:16") ??
        m.editz.find((e) => e.sizeMb <= 4) ??
        m.editz[0]!;
      selectEdit(
        preferred.id,
        preferred.aspectRatio === "9:16" ? "cover" : "contain_blur",
        preferred.durationMs
      );
    });
    return () => {
      cancelled = true;
    };
  }, [hasTradeData, selectedEditId, selectEdit]);

  // Load selected anime edit video + decode its built-in audio track
  useEffect(() => {
    const targetId = selectedEditId ?? selectedClipPackId;
    if (!targetId) return;
    const editId = targetId;

    let cancelled = false;
    let objectUrl: string | null = null;
    let loadedVideo: HTMLVideoElement | null = null;
    const controller = new AbortController();

    async function loadSelectedEdit() {
      const manifest = await loadAssetManifest();
      if (cancelled) return;
      const editItem = manifest?.editz?.find((e) => e.id === editId);
      const packClip = manifest?.clipPacks
        ?.find((p) => p.id === editId)
        ?.clips[0];
      const src = editItem?.src ?? packClip?.src;
      if (!src) return;

      // Fetch the clip once as a blob so video playback and audio extraction
      // never race each other with competing range/cache requests.
      const res = await fetch(src, { signal: controller.signal });
      if (!res.ok) {
        throw new Error(`Failed to load edit (${res.status})`);
      }
      const blob = await res.blob();
      if (cancelled) return;

      objectUrl = URL.createObjectURL(blob);
      const vid = document.createElement("video");
      loadedVideo = vid;
      vid.src = objectUrl;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.preload = "auto";

      await new Promise<void>((resolve, reject) => {
        if (vid.readyState >= 2) {
          resolve();
          return;
        }
        vid.onloadeddata = () => resolve();
        vid.onerror = () => reject(new Error("Failed to decode edit video"));
      });
      if (cancelled) return;
      setManifestVideo({ editId, el: vid });

      if (!byoAudioFile) {
        try {
          const decoded = await decodeAudioFileToBuffer(blob);
          if (!cancelled) setAudioBuffer(decoded);
        } catch {
          // If the MP4 has no decodable audio track, keep the preview silent
          if (!cancelled) setAudioBuffer(null);
        }
      }
    }

    void loadSelectedEdit().catch(() => {
      // Keep the previous frame state; the derived video ignores stale edits.
    });

    return () => {
      cancelled = true;
      controller.abort();
      if (loadedVideo) loadedVideo.pause();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedEditId, selectedClipPackId, byoAudioFile]);

  const manifestVideoEl =
    manifestVideo && manifestVideo.editId === (selectedEditId ?? selectedClipPackId)
      ? manifestVideo.el
      : null;

  // Fallback audio: BYO audio -> manifest audioTrack -> procedural synth
  useEffect(() => {
    if (selectedEditId && !byoAudioFile) return;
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

      const manifest = await loadAssetManifest();
      const targetAudioId = selectedAudioTrackId ?? preset.audioSlotId;
      const track = manifest?.audioTracks?.find((t) => t.id === targetAudioId);
      if (track) {
        try {
          const res = await fetch(track.src, { method: "HEAD" });
          if (res.ok) {
            const buf = await decodeAudioFileToBuffer(track.src);
            if (!cancelled) {
              setAudioBuffer(buf);
              return;
            }
          }
        } catch {
          // Missing asset -> procedural synth fallback
        }
      }

      const synth = await renderProceduralAudioBuffer(preset);
      if (!cancelled) setAudioBuffer(synth);
    }
    void prepareAudio();
    return () => {
      cancelled = true;
    };
  }, [preset, byoAudioFile, selectedAudioTrackId, selectedEditId]);

  const handleProcessScreenshot = useCallback(
    async (file: File) => {
      lastFileRef.current = file;
      setActiveInputTab("screenshot");
      const thumbUrl = URL.createObjectURL(file);
      setScreenshotState("processing", null, { name: file.name, thumbUrl });

      const img = new Image();
      img.onload = () => setRawScreenshotImg(img);
      img.src = thumbUrl;

      try {
        const result = await parseScreenshot(file);
        setCutoutCanvas(result.cutoutCanvas ?? null);

        const extracted: Record<string, string> = {};
        const confs: Record<string, number> = {};
        for (const [k, v] of Object.entries(result.fields)) {
          if (v) {
            extracted[k] = String(v.value);
            confs[k] = v.confidence;
          }
        }

        const isPartial =
          !extracted.ticker || !extracted.pnlPercent ||
          Object.values(confs).some((c) => c < 0.75);

        applyScreenshotFields(result.platform, extracted, confs);
        setScreenshotState(isPartial ? "partial" : "success", null, {
          name: file.name,
          thumbUrl,
        });
      } catch (err) {
        setScreenshotState(
          "error",
          err instanceof Error
            ? err.message
            : "Couldn't read this screenshot. Try a sharper crop or enter it manually."
        );
      }
    },
    [applyScreenshotFields, setActiveInputTab, setScreenshotState]
  );

  const handleRetryScreenshot = useCallback(() => {
    if (lastFileRef.current) {
      void handleProcessScreenshot(lastFileRef.current);
    }
  }, [handleProcessScreenshot]);

  const mediaSources: RenderMediaSources = useMemo(
    () => ({
      byoVideoEl,
      manifestVideoEl,
      rawScreenshotImg,
      cutoutCanvas,
    }),
    [byoVideoEl, manifestVideoEl, rawScreenshotImg, cutoutCanvas]
  );

  const canPreview =
    hasTradeData || Boolean(byoVideoEl ?? manifestVideoEl);

  const handleStartExport = useCallback(async () => {
    if (!hasTradeData) return;
    const controller = new AbortController();
    abortExportRef.current = controller;

    const tier = appConfig.exportTiers[exportTierId];
    const state: RenderState = {
      hasTradeData,
      platformId,
      cardHeroMode,
      transparentCardBg,
      clipFitMode,
      fields,
      mood,
      preset,
      subtitles,
      safeZoneId,
      anonymizeDollarSize,
      exportTierId,
      watermarkEnabled,
      watermarkText,
      verifiedMeta,
      adjustments,
      media: mediaSources,
    };

    setExportState("exporting", {
      phase: "preparing",
      percent: 0,
      encoder: "webcodecs",
    });

    try {
      const blob = await exportVideo(
        { state, tier, muteAudio, audioBuffer },
        (p) => setExportState("exporting", p),
        controller.signal
      );

      const sizeMb = blob.size / (1024 * 1024);
      const url = URL.createObjectURL(blob);
      const ticker = (fields.ticker || "pnl").replace(/[^a-zA-Z0-9_-]/g, "");
      const a = document.createElement("a");
      a.href = url;
      a.download = `${appConfig.brand.name.toLowerCase()}-${ticker}-${tier.height}p.mp4`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);

      setExportState("done", null, sizeMb, null);
    } catch (err) {
      if (err instanceof Error && err.message === "EXPORT_ABORTED") {
        setExportState("idle", null, null, null);
        setToast({ message: "Export cancelled.", tone: "default" });
      } else {
        setExportState(
          "error",
          null,
          null,
          err instanceof Error ? err.message : "Export failed. Try again."
        );
      }
    } finally {
      abortExportRef.current = null;
    }
  }, [
    hasTradeData,
    exportTierId,
    platformId,
    cardHeroMode,
    transparentCardBg,
    clipFitMode,
    fields,
    mood,
    preset,
    subtitles,
    safeZoneId,
    anonymizeDollarSize,
    watermarkEnabled,
    watermarkText,
    verifiedMeta,
    adjustments,
    mediaSources,
    muteAudio,
    audioBuffer,
    setExportState,
  ]);

  const handleCancelExport = useCallback(() => {
    abortExportRef.current?.abort();
  }, []);

  // Keyboard shortcuts: Space (play/pause), M (mute), Ctrl/Cmd+Enter (export)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";

      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        if (hasTradeData) {
          e.preventDefault();
          void handleStartExport();
        }
        return;
      }

      if (isTyping) return;

      if (e.code === "Space" && canPreview) {
        e.preventDefault();
        setIsPlaying(!isPlaying);
      } else if ((e.key === "m" || e.key === "M") && canPreview) {
        e.preventDefault();
        setPreviewMuted((m) => !m);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canPreview, hasTradeData, isPlaying, setIsPlaying, handleStartExport]);

  function handleSelectByoVideo(file: File | null) {
    if (!file) {
      setByoVideoEl(null);
      setByoVideoName(null);
      return;
    }
    if (file.size > appConfig.canvas.maxByoVideoBytes) {
      setToast({ message: "Video clip exceeds 150 MB limit.", tone: "error" });
      return;
    }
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
    };
  }

  function handleSelectByoAudio(file: File | null) {
    if (!file) {
      setByoAudioFile(null);
      setByoAudioName(null);
      return;
    }
    if (file.size > appConfig.canvas.maxByoAudioBytes) {
      setToast({ message: "Audio file exceeds 25 MB limit.", tone: "error" });
      return;
    }
    setByoAudioFile(file);
    setByoAudioName(file.name);
  }

  return (
    <>
      <GlobalDropTarget
        onFileAccepted={(file) => void handleProcessScreenshot(file)}
        onRejected={(reason) => setToast({ message: reason, tone: "error" })}
      />

      <AppShell
        topBar={<TopBar helpOpen={helpOpen} onHelpOpenChange={setHelpOpen} />}
        left={
          <LeftPanel
            onProcessScreenshot={(f) => void handleProcessScreenshot(f)}
            onRetryScreenshot={handleRetryScreenshot}
          />
        }
        center={
          <CenterStage
            mediaSources={mediaSources}
            audioBuffer={audioBuffer}
            previewMuted={previewMuted}
            onTogglePreviewMute={() => setPreviewMuted((m) => !m)}
          />
        }
        right={
          <ExportPanel
            onExport={() => void handleStartExport()}
            onCancelExport={handleCancelExport}
            byoVideoName={byoVideoName}
            byoAudioName={byoAudioName}
            hasCutout={cutoutCanvas !== null}
            onSelectByoVideo={handleSelectByoVideo}
            onSelectByoAudio={handleSelectByoAudio}
          />
        }
        mobileBar={
          <MobileExportBar
            onExport={() => void handleStartExport()}
            onOpenOptions={() => setMobileSheetOpen(true)}
          />
        }
      />

      <BottomSheet
        open={mobileSheetOpen}
        onClose={() => setMobileSheetOpen(false)}
        title="Export & Customize"
      >
        <ExportPanel
          onExport={() => {
            setMobileSheetOpen(false);
            void handleStartExport();
          }}
          onCancelExport={handleCancelExport}
          byoVideoName={byoVideoName}
          byoAudioName={byoAudioName}
          hasCutout={cutoutCanvas !== null}
          onSelectByoVideo={handleSelectByoVideo}
          onSelectByoAudio={handleSelectByoAudio}
        />
      </BottomSheet>

      <Toast
        message={toast?.message ?? null}
        tone={toast?.tone ?? "default"}
        onDismiss={() => setToast(null)}
      />
    </>
  );
}
