import { appConfig, type ExportTierConfig } from "@/config/app.config";
import { renderFrame } from "@/lib/renderer/render-frame";
import type { RenderState } from "@/lib/renderer/types";
import { createMp4MuxerSession } from "./muxer-adapter";

export interface ExportProgress {
  phase: "preparing" | "encoding_video" | "encoding_audio" | "muxing";
  percent: number;
  encoder: "webcodecs" | "ffmpeg";
}

export interface ExportParams {
  state: RenderState;
  tier: ExportTierConfig;
  muteAudio: boolean;
  audioBuffer: AudioBuffer | null;
  signal: AbortSignal;
  onProgress: (p: ExportProgress) => void;
}

async function seekVideoIfNeeded(
  video: HTMLVideoElement | null | undefined,
  timeMs: number
): Promise<void> {
  if (!video || !video.duration || Number.isNaN(video.duration)) return;
  const targetSec = (timeMs / 1000) % video.duration;
  if (Math.abs(video.currentTime - targetSec) < 0.015) return;

  await new Promise<void>((resolve) => {
    const onSeeked = () => {
      video.removeEventListener("seeked", onSeeked);
      resolve();
    };
    const timer = setTimeout(() => {
      video.removeEventListener("seeked", onSeeked);
      resolve();
    }, 120);
    video.addEventListener(
      "seeked",
      () => {
        clearTimeout(timer);
        onSeeked();
      },
      { once: true }
    );
    video.currentTime = targetSec;
  });
}

async function encodeAudioBuffer(
  audioBuffer: AudioBuffer,
  audioEncoder: AudioEncoder,
  signal: AbortSignal
): Promise<void> {
  const sampleRate = audioBuffer.sampleRate;
  const channels = Math.min(2, audioBuffer.numberOfChannels);
  const totalFrames = audioBuffer.length;
  const chunkFrames = 1024;

  const ch0 = audioBuffer.getChannelData(0);
  const ch1 = channels > 1 ? audioBuffer.getChannelData(1) : ch0;

  for (let offset = 0; offset < totalFrames; offset += chunkFrames) {
    if (signal.aborted) throw new Error("EXPORT_ABORTED");
    const count = Math.min(chunkFrames, totalFrames - offset);
    const planar = new Float32Array(count * channels);
    planar.set(ch0.subarray(offset, offset + count), 0);
    if (channels > 1) {
      planar.set(ch1.subarray(offset, offset + count), count);
    }

    const audioData = new AudioData({
      format: "f32-planar",
      sampleRate,
      numberOfFrames: count,
      numberOfChannels: channels,
      timestamp: Math.round((offset / sampleRate) * 1_000_000),
      data: planar,
    });
    audioEncoder.encode(audioData);
    audioData.close();
  }
}

export async function exportWithWebCodecs({
  state,
  tier,
  muteAudio,
  audioBuffer,
  signal,
  onProgress,
}: ExportParams): Promise<Uint8Array> {
  if (typeof VideoEncoder === "undefined") {
    throw new Error("WEBCODECS_UNSUPPORTED");
  }

  const hasAudio = !muteAudio && audioBuffer !== null && typeof AudioEncoder !== "undefined";
  const sampleRate = audioBuffer?.sampleRate ?? 48000;
  const channels = audioBuffer ? Math.min(2, audioBuffer.numberOfChannels) : 2;

  onProgress({ phase: "preparing", percent: 2, encoder: "webcodecs" });

  // Verify H.264 codec support
  const codecCandidates = [
    "avc1.64002a", // High Profile L4.2 (1080p60)
    "avc1.4d002a", // Main Profile L4.2
    "avc1.42001f", // Baseline L3.1
  ];
  let selectedCodec = codecCandidates[0]!;
  for (const codec of codecCandidates) {
    const support = await VideoEncoder.isConfigSupported({
      codec,
      width: tier.width,
      height: tier.height,
      bitrate: tier.videoBitrateBps,
      framerate: tier.fps,
    });
    if (support.supported) {
      selectedCodec = codec;
      break;
    }
  }

  const muxer = createMp4MuxerSession({
    width: tier.width,
    height: tier.height,
    fps: tier.fps,
    hasAudio,
    sampleRate,
    channels,
  });

  let encoderError: Error | null = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err));
    },
  });

  videoEncoder.configure({
    codec: selectedCodec,
    width: tier.width,
    height: tier.height,
    bitrate: tier.videoBitrateBps,
    framerate: tier.fps,
  });

  let audioEncoder: AudioEncoder | null = null;
  if (hasAudio) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });
    audioEncoder.configure({
      codec: "mp4a.40.2",
      sampleRate,
      numberOfChannels: channels,
      bitrate: tier.audioBitrateBps,
    });
  }

  // Canonical 1080x1920 render canvas + target-resolution export canvas
  const logicalCanvas = document.createElement("canvas");
  logicalCanvas.width = appConfig.canvas.width;
  logicalCanvas.height = appConfig.canvas.height;
  const logicalCtx = logicalCanvas.getContext("2d");
  if (!logicalCtx) throw new Error("Failed to create 2D canvas context");

  const exportCanvas =
    tier.width === appConfig.canvas.width && tier.height === appConfig.canvas.height
      ? logicalCanvas
      : document.createElement("canvas");
  if (exportCanvas !== logicalCanvas) {
    exportCanvas.width = tier.width;
    exportCanvas.height = tier.height;
  }
  const exportCtx =
    exportCanvas === logicalCanvas ? logicalCtx : exportCanvas.getContext("2d");
  if (!exportCtx) throw new Error("Failed to create export canvas context");

  const totalFrames = Math.ceil(
    (state.preset.totalDurationMs / 1000) * tier.fps
  );
  const frameDurationUs = Math.round(1_000_000 / tier.fps);
  const activeVideo = state.media.byoVideoEl ?? state.media.manifestVideoEl;

  for (let i = 0; i < totalFrames; i++) {
    if (signal.aborted) {
      videoEncoder.close();
      audioEncoder?.close();
      throw new Error("EXPORT_ABORTED");
    }
    if (encoderError) throw encoderError;

    const timeMs = (i / tier.fps) * 1000;
    await seekVideoIfNeeded(activeVideo, timeMs);

    // Single source of truth: renderFrame at 1080x1920
    renderFrame(logicalCtx, state, timeMs);

    if (exportCanvas !== logicalCanvas) {
      exportCtx.clearRect(0, 0, tier.width, tier.height);
      exportCtx.drawImage(logicalCanvas, 0, 0, tier.width, tier.height);
    }

    const frame = new VideoFrame(exportCanvas, {
      timestamp: i * frameDurationUs,
      duration: frameDurationUs,
    });
    const keyFrame = i % (tier.fps * 2) === 0;
    videoEncoder.encode(frame, { keyFrame });
    frame.close();

    // Yield occasionally to keep UI responsive and prevent encoder queue overflow
    if (videoEncoder.encodeQueueSize > 8) {
      await new Promise((r) => setTimeout(r, 4));
    }

    if (i % 5 === 0 || i === totalFrames - 1) {
      const pct = Math.round(5 + (i / totalFrames) * (hasAudio ? 78 : 90));
      onProgress({ phase: "encoding_video", percent: pct, encoder: "webcodecs" });
    }
  }

  await videoEncoder.flush();
  videoEncoder.close();

  if (audioEncoder && audioBuffer) {
    onProgress({ phase: "encoding_audio", percent: 88, encoder: "webcodecs" });
    await encodeAudioBuffer(audioBuffer, audioEncoder, signal);
    await audioEncoder.flush();
    audioEncoder.close();
  }

  if (encoderError) throw encoderError;

  onProgress({ phase: "muxing", percent: 97, encoder: "webcodecs" });
  const bytes = muxer.finalize();
  onProgress({ phase: "muxing", percent: 100, encoder: "webcodecs" });
  return bytes;
}
