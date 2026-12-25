/** A soft, speech-paced hum as a WAV file. Stands in for generated speech when offline. */
export function toneWav(seconds: number, pitchHz: number): Buffer<ArrayBuffer> {
  const rate = 8_000;
  const samples = Math.round(seconds * rate);
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + samples * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    const t = i / rate;
    const syllable = Math.max(0, Math.sin(2 * Math.PI * 2.2 * t)) ** 0.5;
    const edge = Math.min(1, t * 10, (seconds - t) * 10);
    const pitch = pitchHz * (1 + 0.06 * Math.sin(2 * Math.PI * 0.7 * t));
    wav.writeInt16LE(Math.round(9_000 * syllable * edge * Math.sin(2 * Math.PI * pitch * t)), 44 + i * 2);
  }
  return wav;
}
