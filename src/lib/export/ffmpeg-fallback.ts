import { appConfig } from "@/config/app.config";
import { renderFrame } from "@/lib/renderer/render-frame";
import type { ExportParams } from "./webcodecs-export";

interface FfmpegInstance {
  load: (opts: {
    coreURL: string;
    wasmURL: string;
    workerURL?: string;
  }) => Promise<void>;
  writeFile: (path: string, data: Uint8Array) => Promise<void>;
  exec: (args: string[]) => Promise<number>;
  readFile: (path: string) => Promise<Uint8Array | string>;
  terminate: () => void;
}

declare global {
  interface Window {
    FFmpegWASM?: {
      FFmpeg: new () => FfmpegInstance;
    };
  }
}

async function toBlobURL(url: string, mimeType: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}`);
  const buf = await res.arrayBuffer();
  return URL.createObjectURL(new Blob([buf], { type: mimeType }));
}

async function loadFfmpegClass(): Promise<new () => FfmpegInstance> {
  if (window.FFmpegWASM?.FFmpeg) {
    return window.FFmpegWASM.FFmpeg;
  }

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src =
      "https://unpkg.com/@ffmpeg/ffmpeg@0.12.15/dist/umd/ffmpeg.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Failed to load @ffmpeg/ffmpeg fallback script"));
    document.head.appendChild(script);
  });

  if (!window.FFmpegWASM?.FFmpeg) {
    throw new Error("FFmpegWASM global not available after script load");
  }
  return window.FFmpegWASM.FFmpeg;
}

function audioBufferToWavBytes(buffer: AudioBuffer): Uint8Array {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const dataSize = length * numChannels * 2;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  const ch0 = buffer.getChannelData(0);
  const ch1 = numChannels > 1 ? buffer.getChannelData(1) : ch0;
  let offset = 44;
  for (let i = 0; i < length; i++) {
    const s0 = Math.max(-1, Math.min(1, ch0[i] ?? 0));
    view.setInt16(offset, s0 < 0 ? s0 * 0x8000 : s0 * 0x7fff, true);
    offset += 2;
    if (numChannels > 1) {
      const s1 = Math.max(-1, Math.min(1, ch1[i] ?? 0));
      view.setInt16(offset, s1 < 0 ? s1 * 0x8000 : s1 * 0x7fff, true);
      offset += 2;
    }
  }
  return new Uint8Array(out);
}

export async function exportWithFfmpegFallback({
  state,
  tier,
  muteAudio,
  audioBuffer,
  signal,
  onProgress,
}: ExportParams): Promise<Uint8Array> {
  onProgress({ phase: "preparing", percent: 2, encoder: "ffmpeg" });

  const FFmpegCtor = await loadFfmpegClass();
  const ffmpeg = new FFmpegCtor();
  const useMultiThread =
    typeof window !== "undefined" && window.crossOriginIsolated === true;

  const baseURL = useMultiThread
    ? "https://unpkg.com/@ffmpeg/core-mt@0.12.6/dist/umd"
    : "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";

  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
    ...(useMultiThread
      ? {
          workerURL: await toBlobURL(
            `${baseURL}/ffmpeg-core.worker.js`,
            "text/javascript"
          ),
        }
      : {}),
  });

  const logicalCanvas = document.createElement("canvas");
  logicalCanvas.width = appConfig.canvas.width;
  logicalCanvas.height = appConfig.canvas.height;
  const logicalCtx = logicalCanvas.getContext("2d");
  if (!logicalCtx) throw new Error("Failed to create 2D canvas");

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
  if (!exportCtx) throw new Error("Failed to create export canvas");

  const fps = Math.min(30, tier.fps);
  const totalFrames = Math.ceil((state.preset.totalDurationMs / 1000) * fps);

  for (let i = 0; i < totalFrames; i++) {
    if (signal.aborted) {
      ffmpeg.terminate();
      throw new Error("EXPORT_ABORTED");
    }

    const timeMs = (i / fps) * 1000;
    renderFrame(logicalCtx, state, timeMs);
    if (exportCanvas !== logicalCanvas) {
      exportCtx.clearRect(0, 0, tier.width, tier.height);
      exportCtx.drawImage(logicalCanvas, 0, 0, tier.width, tier.height);
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      exportCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Canvas toBlob failed"))),
        "image/png"
      );
    });
    const frameBytes = new Uint8Array(await blob.arrayBuffer());
    const name = `frame_${String(i).padStart(5, "0")}.png`;
    await ffmpeg.writeFile(name, frameBytes);

    if (i % 6 === 0 || i === totalFrames - 1) {
      const pct = Math.round(5 + (i / totalFrames) * 65);
      onProgress({ phase: "encoding_video", percent: pct, encoder: "ffmpeg" });
    }
  }

  const hasAudio = !muteAudio && audioBuffer !== null;
  if (hasAudio && audioBuffer) {
    onProgress({ phase: "encoding_audio", percent: 75, encoder: "ffmpeg" });
    await ffmpeg.writeFile("audio.wav", audioBufferToWavBytes(audioBuffer));
  }

  onProgress({ phase: "muxing", percent: 82, encoder: "ffmpeg" });

  const args = [
    "-framerate",
    String(fps),
    "-i",
    "frame_%05d.png",
    ...(hasAudio ? ["-i", "audio.wav"] : []),
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    "-pix_fmt",
    "yuv420p",
    ...(hasAudio ? ["-c:a", "aac", "-b:a", "128k", "-shortest"] : ["-an"]),
    "-movflags",
    "+faststart",
    "output.mp4",
  ];

  await ffmpeg.exec(args);
  const data = await ffmpeg.readFile("output.mp4");
  ffmpeg.terminate();

  onProgress({ phase: "muxing", percent: 100, encoder: "ffmpeg" });
  return data instanceof Uint8Array ? data : new Uint8Array();
}
