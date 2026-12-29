/** Written by scripts/make-sample.mts. The sample family's voices, made with Sarvam Bulbul. */
export const CLIPS = {
  "host-open": { src: require("../../assets/audio/host-open.mp3") as number, secs: 4.39 },
  "host-dadi": { src: require("../../assets/audio/host-dadi.mp3") as number, secs: 1.99 },
  "host-kavin": { src: require("../../assets/audio/host-kavin.mp3") as number, secs: 2.14 },
  "host-rupa": { src: require("../../assets/audio/host-rupa.mp3") as number, secs: 1.91 },
  "host-close": { src: require("../../assets/audio/host-close.mp3") as number, secs: 5.98 },
  "dadi-own": { src: require("../../assets/audio/dadi-own.mp3") as number, secs: 5.17 },
  "kavin-own": { src: require("../../assets/audio/kavin-own.mp3") as number, secs: 4.7 },
  "rupa-own": { src: require("../../assets/audio/rupa-own.mp3") as number, secs: 3.42 },
  "dadi-en": { src: require("../../assets/audio/dadi-en.mp3") as number, secs: 4.94 },
  "kavin-en": { src: require("../../assets/audio/kavin-en.mp3") as number, secs: 4.78 },
  "rupa-en": { src: require("../../assets/audio/rupa-en.mp3") as number, secs: 4 },
  "dadi-fell": { src: require("../../assets/audio/dadi-fell.mp3") as number, secs: 4.15 },
  "coach-hi": { src: require("../../assets/audio/coach-hi.mp3") as number, secs: 2.14 },
  "job-rupa": { src: require("../../assets/audio/job-rupa.mp3") as number, secs: 3.74 },
  "job-kavin": { src: require("../../assets/audio/job-kavin.mp3") as number, secs: 3.5 },
};
export type Clip = keyof typeof CLIPS;
