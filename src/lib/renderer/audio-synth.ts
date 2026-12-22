import type { PresetManifest } from "@/lib/schemas";

/**
 * Renders a deterministic procedural dark synth buildup -> riser -> phonk 808 drop
 * into an AudioBuffer using OfflineAudioContext. Works with zero external audio files.
 */
export async function renderProceduralAudioBuffer(
  preset: PresetManifest,
  sampleRate = 48000
): Promise<AudioBuffer> {
  const durationSec = preset.totalDurationMs / 1000;
  const totalSamples = Math.ceil(durationSec * sampleRate);
  const ctx = new OfflineAudioContext(2, totalSamples, sampleRate);

  const master = ctx.createGain();
  master.gain.value = 0.72;
  master.connect(ctx.destination);

  const dropSec = preset.dropAtMs / 1000;
  const riserStartSec = preset.phases.riser.startMs / 1000;
  const isLoss = preset.mood === "loss";

  // 1. Buildup dark sub pad
  {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(isLoss ? 55 : 65.41, 0); // A1 or C2
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(180, 0);
    filter.frequency.exponentialRampToValueAtTime(
      420,
      Math.max(0.1, riserStartSec)
    );

    gain.gain.setValueAtTime(0.001, 0);
    gain.gain.exponentialRampToValueAtTime(0.22, Math.min(1.5, riserStartSec));
    gain.gain.setValueAtTime(0.22, Math.max(0.1, dropSec - 0.15));
    gain.gain.exponentialRampToValueAtTime(0.001, dropSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    osc.start(0);
    osc.stop(dropSec + 0.05);
  }

  // 2. Riser sweep + silence gap right before drop
  if (dropSec > riserStartSec) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(140, riserStartSec);
    osc.frequency.exponentialRampToValueAtTime(980, dropSec - 0.08);

    gain.gain.setValueAtTime(0.02, riserStartSec);
    gain.gain.exponentialRampToValueAtTime(0.32, dropSec - 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, dropSec);

    osc.connect(gain);
    gain.connect(master);
    osc.start(riserStartSec);
    osc.stop(dropSec);
  }

  // 3. Drop 808 kicks + phonk cowbell / lead hits on cutMarkersMs
  const dropMarkers = preset.cutMarkersMs.filter(
    (m) => m >= preset.dropAtMs
  );

  for (let i = 0; i < dropMarkers.length; i++) {
    const t = dropMarkers[i]! / 1000;
    if (t >= durationSec) continue;

    // 808 Kick / Sub Slam
    const kickOsc = ctx.createOscillator();
    const kickGain = ctx.createGain();
    kickOsc.type = "sine";
    kickOsc.frequency.setValueAtTime(145, t);
    kickOsc.frequency.exponentialRampToValueAtTime(isLoss ? 34 : 42, t + 0.12);

    kickGain.gain.setValueAtTime(0.85, t);
    kickGain.gain.exponentialRampToValueAtTime(0.001, Math.min(durationSec, t + 0.32));

    kickOsc.connect(kickGain);
    kickGain.connect(master);
    kickOsc.start(t);
    kickOsc.stop(Math.min(durationSec, t + 0.34));

    // Phonk cowbell / synth stab
    const bellOsc = ctx.createOscillator();
    const bellGain = ctx.createGain();
    bellOsc.type = isLoss ? "sawtooth" : "square";
    const notes = isLoss
      ? [220, 207.65, 196, 174.61]
      : [523.25, 622.25, 587.33, 466.16];
    const freq = notes[i % notes.length]!;
    bellOsc.frequency.setValueAtTime(freq, t);

    bellGain.gain.setValueAtTime(0.16, t);
    bellGain.gain.exponentialRampToValueAtTime(
      0.001,
      Math.min(durationSec, t + 0.18)
    );

    bellOsc.connect(bellGain);
    bellGain.connect(master);
    bellOsc.start(t);
    bellOsc.stop(Math.min(durationSec, t + 0.2));
  }

  return ctx.startRendering();
}

export async function decodeAudioFileToBuffer(
  fileOrUrl: File | Blob | string,
  sampleRate = 48000
): Promise<AudioBuffer> {
  const arrayBuf =
    typeof fileOrUrl === "string"
      ? await (await fetch(fileOrUrl)).arrayBuffer()
      : await fileOrUrl.arrayBuffer();

  const ctx = new OfflineAudioContext(2, sampleRate, sampleRate);
  return ctx.decodeAudioData(arrayBuf);
}
