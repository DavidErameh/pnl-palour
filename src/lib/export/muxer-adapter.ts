import { ArrayBufferTarget, Muxer } from "mp4-muxer";

export interface MuxerSessionOptions {
  width: number;
  height: number;
  fps: number;
  hasAudio: boolean;
  sampleRate?: number;
  channels?: number;
}

export interface Mp4MuxerSession {
  addVideoChunk: (chunk: EncodedVideoChunk, meta?: EncodedVideoChunkMetadata) => void;
  addAudioChunk: (chunk: EncodedAudioChunk, meta?: EncodedAudioChunkMetadata) => void;
  finalize: () => Uint8Array;
}

export function createMp4MuxerSession(
  opts: MuxerSessionOptions
): Mp4MuxerSession {
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: "avc",
      width: opts.width,
      height: opts.height,
      frameRate: opts.fps,
    },
    audio: opts.hasAudio
      ? {
          codec: "aac",
          numberOfChannels: opts.channels ?? 2,
          sampleRate: opts.sampleRate ?? 48000,
        }
      : undefined,
    fastStart: "in-memory",
  });

  return {
    addVideoChunk(chunk, meta) {
      muxer.addVideoChunk(chunk, meta);
    },
    addAudioChunk(chunk, meta) {
      muxer.addAudioChunk(chunk, meta);
    },
    finalize() {
      muxer.finalize();
      return new Uint8Array(target.buffer);
    },
  };
}
