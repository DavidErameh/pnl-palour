"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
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
  const [previewMuted, setPreviewMuted] = useState(true);
  const [qrState, setQrState] = useState<{
    url: string;
    canvas: HTMLCanvasElement;
  } | null>(null);

  const platformId = useEditorStore((s) => s.platformId);
  const cardHeroMode = useEditorStore((s) => s.cardHeroMode);
  const transparentCardBg = useEditorStore((s) => s.transparentCardBg);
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
      cardHeroMode,
      transparentCardBg,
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
      cardHeroMode,
      transparentCardBg,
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

  // Web Audio playback synced to isPlaying (only when unmuted)
  useEffect(() => {
    if (!isPlaying || muteAudio || previewMuted || !audioBuffer) {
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
  }, [isPlaying, muteAudio, previewMuted, audioBuffer]);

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

  // Autoplay loop at 60fps when playing
  useEffect(() => {
    if (!isPlaying) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let startPerf = performance.now();
    let baseTimeMs = currentTimeMs;

    const tick = (now: number) => {
      const elapsed = now - startPerf;
      let nextMs = baseTimeMs + elapsed;
      if (nextMs >= preset.totalDurationMs) {
        nextMs = 0;
        baseTimeMs = 0;
        startPerf = now;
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
    <div className="relative w-full max-w-[330px] sm:max-w-[360px] mx-auto aspect-[9/16] rounded-2xl overflow-hidden bg-black border border-zinc-800 shadow-2xl shadow-black/70">
      <canvas
        ref={canvasRef}
        width={appConfig.canvas.width}
        height={appConfig.canvas.height}
        className="w-full h-full block"
      />
      <SafeZoneOverlay safeZoneId={safeZoneId} visible={showSafeZoneMask} />

      {/* Autoplay Unmute Pill */}
      {!muteAudio && (
        <button
          type="button"
          onClick={() => {
            setPreviewMuted(!previewMuted);
            if (!isPlaying) setIsPlaying(true);
          }}
          className="absolute bottom-3 right-3 z-20 px-2.5 py-1.5 rounded-full bg-black/75 hover:bg-black/90 border border-zinc-700 text-[11px] font-semibold text-zinc-100 flex items-center gap-1.5 backdrop-blur-md transition-colors"
        >
          {previewMuted ? (
            <>
              <VolumeX className="w-3.5 h-3.5 text-amber-400" />
              <span>Tap to Unmute</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sound On</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
