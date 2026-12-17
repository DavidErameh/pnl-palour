"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { appConfig } from "@/config/app.config";
import { getPresetById } from "@/lib/config-loader";
import { renderFrame } from "@/lib/renderer/render-frame";
import type { RenderMediaSources, RenderState } from "@/lib/renderer/types";
import { useEditorStore } from "@/lib/store";
import { SafeZoneOverlay } from "./SafeZoneOverlay";

interface PreviewCanvasProps {
  mediaSources: RenderMediaSources;
  audioBuffer: AudioBuffer | null;
}

export function PreviewCanvas({
  mediaSources,
  audioBuffer,
}: PreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const [qrState, setQrState] = useState<{
    url: string;
    canvas: HTMLCanvasElement;
  } | null>(null);

  const platformId = useEditorStore((s) => s.platformId);
  const fields = useEditorStore((s) => s.fields);
  const mood = useEditorStore((s) => s.mood);
  const presetId = useEditorStore((s) => s.presetId);
  const customPreset = useEditorStore((s) => s.customPreset);
  const subtitles = useEditorStore((s) => s.subtitles);
  const safeZoneId = useEditorStore((s) => s.safeZoneId);
  const showSafeZoneMask = useEditorStore((s) => s.showSafeZoneMask);
  const anonymizeDollarSize = useEditorStore((s) => s.anonymizeDollarSize);
  const exportTierId = useEditorStore((s) => s.exportTierId);
  const muteAudio = useEditorStore((s) => s.muteAudio);
  const watermarkEnabled = useEditorStore((s) => s.watermarkEnabled);
  const watermarkText = useEditorStore((s) => s.watermarkText);
  const verifiedMeta = useEditorStore((s) => s.verifiedMeta);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const currentTimeMs = useEditorStore((s) => s.currentTimeMs);
  const setCurrentTimeMs = useEditorStore((s) => s.setCurrentTimeMs);
  const setIsPlaying = useEditorStore((s) => s.setIsPlaying);

  const preset = useMemo(
    () => customPreset ?? getPresetById(presetId),
    [customPreset, presetId]
  );

  // Generate QR code canvas when refUrl changes
  const refUrl = fields.refUrl;
  useEffect(() => {
    if (!refUrl || !appConfig.features.enableQrFooter) {
      return;
    }
    let cancelled = false;
    const c = document.createElement("canvas");
    QRCode.toCanvas(c, refUrl, { width: 120, margin: 1 }, (err) => {
      if (!err && !cancelled) {
        setQrState({ url: refUrl, canvas: c });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [refUrl]);

  const qrCanvas =
    refUrl && appConfig.features.enableQrFooter && qrState?.url === refUrl
      ? qrState.canvas
      : null;

  const renderState: RenderState = useMemo(
    () => ({
      platformId,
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
      media: {
        ...mediaSources,
        qrCanvas,
      },
    }),
    [
      platformId,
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
      mediaSources,
      qrCanvas,
    ]
  );

  // Web Audio playback synced to isPlaying
  useEffect(() => {
    if (!isPlaying || muteAudio || !audioBuffer) {
      try {
        audioSourceRef.current?.stop();
      } catch {
        // ignore
      }
      audioSourceRef.current = null;
      return;
    }

    const ctx = audioCtxRef.current ?? new AudioContext();
    audioCtxRef.current = ctx;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(ctx.destination);
    const offsetSec = Math.max(
      0,
      Math.min(audioBuffer.duration - 0.05, currentTimeMs / 1000)
    );
    src.start(0, offsetSec);
    audioSourceRef.current = src;

    return () => {
      try {
        src.stop();
      } catch {
        // ignore
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, muteAudio, audioBuffer]);

  // Video element play/pause sync
  const activeVideoEl = mediaSources.byoVideoEl ?? mediaSources.manifestVideoEl;
  const activeVideoRef = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    activeVideoRef.current = activeVideoEl ?? null;
  }, [activeVideoEl]);

  useEffect(() => {
    const vid = activeVideoRef.current;
    if (!vid) return;
    if (isPlaying) {
      vid.currentTime = (currentTimeMs / 1000) % (vid.duration || 1);
      void vid.play().catch(() => {});
    } else {
      vid.pause();
      if (vid.duration) {
        vid.currentTime = (currentTimeMs / 1000) % vid.duration;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, activeVideoEl]);

  // Single-frame render when paused / scrubbed
  useEffect(() => {
    if (isPlaying) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    renderFrame(ctx, renderState, currentTimeMs);
  }, [isPlaying, currentTimeMs, renderState]);

  // 60fps requestAnimationFrame loop when playing
  useEffect(() => {
    if (!isPlaying) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const startPerf = performance.now();
    const startTimeMs = currentTimeMs;

    const tick = (now: number) => {
      const elapsed = now - startPerf;
      const nextMs = startTimeMs + elapsed;
      if (nextMs >= preset.totalDurationMs) {
        setCurrentTimeMs(preset.totalDurationMs);
        setIsPlaying(false);
        renderFrame(ctx, renderState, preset.totalDurationMs);
        return;
      }
      setCurrentTimeMs(nextMs);
      renderFrame(ctx, renderState, nextMs);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, renderState, preset.totalDurationMs]);

  return (
    <div className="relative w-full max-w-[340px] sm:max-w-[370px] mx-auto aspect-[9/16] rounded-2xl overflow-hidden bg-black border border-zinc-800 shadow-2xl shadow-black/70">
      <canvas
        ref={canvasRef}
        width={appConfig.canvas.width}
        height={appConfig.canvas.height}
        className="w-full h-full block"
      />
      <SafeZoneOverlay safeZoneId={safeZoneId} visible={showSafeZoneMask} />
    </div>
  );
}
