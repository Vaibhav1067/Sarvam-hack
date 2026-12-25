/** How loud an AnalyserNode is right now, for the moving bars on screen. */

type LevelSource = {
  fftSize: number;
  getByteTimeDomainData: (samples: Uint8Array<ArrayBuffer>) => void;
};

/** Speech is quiet on this scale, so it is lifted to fill more of the range. */
const GAIN = 3;

/** Returns 0 to 1. Call it from an animation frame. */
export function readLevel(analyser: LevelSource): number {
  const samples = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(samples);
  let sum = 0;
  for (const sample of samples) {
    const centred = (sample - 128) / 128;
    sum += centred * centred;
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * GAIN);
}
