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
  previewMuted: boolean;
  onTogglePreviewMute: () => void;
  onTimeTick?: (timeMs: number) => void;
}

export function PreviewCanvas({
  mediaSources,
  audioBuffer,
  previewMuted,
  onTogglePreviewMute,
  onTimeTick,
}: PreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const liveTimeRef = useRef(0);
  const onTimeTickRef = useRef(onTimeTick);

  useEffect(() => {
    onTimeTickRef.current = onTimeTick;
  }, [onTimeTick]);

  const [qrState, setQrState] = useState<{
    url: string;
    canvas: HTMLCanvasElement;
  } | null>(null);

  const hasTradeData = useEditorStore((s) => s.hasTradeData);
  const selectedEditId = useEditorStore((s) => s.selectedEditId);
  const platformId = useEditorStore((s) => s.platformId);
  const cardHeroMode = useEditorStore((s) => s.cardHeroMode);
  const transparentCardBg = useEditorStore((s) => s.transparentCardBg);
  const clipFitMode = useEditorStore((s) => s.clipFitMode);
  const selectedEditDurationMs = useEditorStore((s) => s.selectedEditDurationMs);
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
  const adjustments = useEditorStore((s) => s.adjustments);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const currentTimeMs = useEditorStore((s) => s.currentTimeMs);

  const activeVideoEl = mediaSources.byoVideoEl ?? mediaSources.manifestVideoEl;
  const hasVisual = hasTradeData || Boolean(activeVideoEl);

  const preset = useMemo(() => {
    const base = customPreset ?? getPresetById(presetId);
    if (!selectedEditDurationMs) return base;
    const clamped = Math.max(4000, Math.min(30000, selectedEditDurationMs));
    return { ...base, totalDurationMs: clamped };
  }, [customPreset, presetId, selectedEditDurationMs]);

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
      media: {
        ...mediaSources,
        qrCanvas,
      },
    }),
    [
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
      mediaSources,
      qrCanvas,
    ]
  );

  // Sync liveTimeRef when store currentTimeMs changes (seek / restart)
  useEffect(() => {
    liveTimeRef.current = currentTimeMs;
  }, [currentTimeMs]);

  // Web Audio playback synced to isPlaying
  useEffect(() => {
    if (!hasVisual || !isPlaying || muteAudio || previewMuted || !audioBuffer) {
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
    src.loop = true;
    src.connect(ctx.destination);
    const offsetSec = Math.max(
      0,
      Math.min(audioBuffer.duration - 0.05, liveTimeRef.current / 1000)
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
  }, [hasVisual, isPlaying, muteAudio, previewMuted, audioBuffer]);

  // Video element play/pause sync
  const activeVideoRef = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    activeVideoRef.current = activeVideoEl ?? null;
  }, [activeVideoEl]);

  useEffect(() => {
    const vid = activeVideoRef.current;
    if (!vid) return;
    if (isPlaying && hasVisual) {
      vid.currentTime = (liveTimeRef.current / 1000) % (vid.duration || 1);
      void vid.play().catch(() => {});
    } else {
      vid.pause();
      if (vid.duration) {
        vid.currentTime = (liveTimeRef.current / 1000) % vid.duration;
      }
    }
  }, [isPlaying, hasVisual, activeVideoEl]);

  // Single-frame render when paused / scrubbed
  useEffect(() => {
    if (!hasVisual || isPlaying) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    renderFrame(ctx, renderState, currentTimeMs);
  }, [hasVisual, isPlaying, currentTimeMs, renderState]);

  // 60fps requestAnimationFrame loop outside React state (zero per-frame rerenders)
  useEffect(() => {
    if (!hasVisual || !isPlaying) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let startPerf = performance.now();
    let baseTimeMs = liveTimeRef.current;

    const tick = (now: number) => {
      const elapsed = now - startPerf;
      let nextMs = baseTimeMs + elapsed;
      if (nextMs >= preset.totalDurationMs) {
        nextMs = 0;
        baseTimeMs = 0;
        startPerf = now;
      }
      liveTimeRef.current = nextMs;
      onTimeTickRef.current?.(nextMs);
      renderFrame(ctx, renderState, nextMs);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasVisual, isPlaying, renderState, preset.totalDurationMs]);

  const isLoadingEdit =
    !hasVisual && selectedEditId !== null;

  return (
    <div className="relative h-full max-h-[85vh] aspect-[9/16] rounded-[20px] overflow-hidden bg-[#141414] border border-[#2E2E2E]">
      {!hasVisual ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
          <div
            className={`w-24 h-40 rounded-[14px] border border-dashed border-[#2E2E2E] mb-4 ${
              isLoadingEdit ? "animate-pulse bg-white/[0.03]" : ""
            }`}
          />
          <p className="text-sm font-medium text-[#A3A3A3]">
            {isLoadingEdit ? "Loading your edit…" : "Your edit appears here"}
          </p>
          {!isLoadingEdit && (
            <p className="mt-1.5 text-xs text-[#6B6B6B]">
              Pick from the Editz Library or add PnL data to start.
            </p>
          )}
        </div>
      ) : (
        <>
          <canvas
            ref={canvasRef}
            width={appConfig.canvas.width}
            height={appConfig.canvas.height}
            className="w-full h-full block"
          />
          <SafeZoneOverlay safeZoneId={safeZoneId} visible={showSafeZoneMask} />

          {!muteAudio && audioBuffer && previewMuted && (
            <button
              type="button"
              onClick={onTogglePreviewMute}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-[8px] bg-black/80 border border-white/20 text-xs font-medium text-white hover:border-white/40 transition-colors"
            >
              Tap for sound
            </button>
          )}
        </>
      )}
    </div>
  );
}
