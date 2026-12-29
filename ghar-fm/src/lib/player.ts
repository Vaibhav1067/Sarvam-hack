/** Plays a list of sounds as one tape: one position, one play key, and a jump to any moment. */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { clipFile } from "./clip";
import { lengthOf, pieceAt, type Piece, type Voice } from "./family";

const sourceOf = async (id: string, voice: Voice) =>
  typeof voice.src !== "string" ? voice.src.asset : { uri: await clipFile(id, voice.src, voice.type ?? "audio/mpeg") };

/** Whoever talks over the page, such as Runner, stops when the page makes a sound of its own. */
export const others = { hush: () => {} };

/** Only one sound of the app is heard at a time. Whoever starts stops the one before. */
let speaker: { who: object; stop: () => void } | null = null;
function takeOver(who: object, stop: () => void) {
  others.hush();
  const before = speaker;
  speaker = { who, stop };
  if (before && before.who !== who) before.stop();
}
const letGo = (who: object) => { if (speaker?.who === who) speaker = null; };
/** Everything goes quiet, because the microphone is about to listen. */
export function silence() { others.hush(); const before = speaker; speaker = null; before?.stop(); }

const later = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
async function loaded(player: AudioPlayer) {
  for (let i = 0; i < 100 && !player.isLoaded; i++) await later(50);
  if (!player.isLoaded) throw new Error("The sound did not open.");
}

/** `id` names the show, so that sounds of two shows are never mixed up. */
export function useTape(id: string, pieces: Piece[], from: number, onEnd: () => void) {
  const total = useMemo(() => lengthOf(pieces), [pieces]);
  const [pos, setPos] = useState(from);
  const [playing, setPlaying] = useState(false);
  const player = useRef<AudioPlayer | null>(null);
  /** Goes up with every change of mind, so that a slow step never acts on an old wish. */
  const turn = useRef(0);
  /** The page is gone. A late timer must not start a sound that nobody can stop. */
  const gone = useRef(false);
  const now = useRef({ pos: from, playing: false, index: -1, pieces, onEnd });
  useEffect(() => { now.current.pieces = pieces; now.current.onEnd = onEnd; });

  const show = useCallback((at: number) => { now.current.pos = at; setPos(at); }, []);
  const state = useCallback((on: boolean) => { now.current.playing = on; setPlaying(on); }, []);

  const cue = useCallback(async (at: number, play: boolean) => {
    if (gone.current) return;
    if (play) takeOver(turn, () => { turn.current++; player.current?.pause(); now.current.index = -1; state(false); });
    const mine = ++turn.current, list = now.current.pieces, index = pieceAt(list, at), piece = list[index]!;
    show(at);
    state(play);
    if (!play) { player.current?.pause(); now.current.index = -1; return; }
    try {
      player.current ??= createAudioPlayer(null, { updateInterval: 100 });
      const tape = player.current;
      tape.pause();
      const source = await sourceOf(`${id}-${piece.key}`, piece);
      if (mine !== turn.current) return;
      tape.replace(source);
      now.current.index = -1;
      await later(0);
      await loaded(tape);
      if (mine !== turn.current) return;
      const into = at - piece.at;
      if (into > 0.05) await tape.seekTo(Math.min(into, Math.max(0, piece.secs - 0.1)));
      if (mine !== turn.current) return;
      now.current.index = index;
      tape.play();
    } catch {
      // A sound that will not open is skipped, so that one bad piece cannot stop a show.
      if (mine !== turn.current) return;
      const next = list[index + 1];
      if (next) void cue(next.at, true);
      else { state(false); now.current.onEnd(); }
    }
  }, [id, show, state]);

  useEffect(() => {
    const timer = setInterval(() => {
      const { playing: on, index, pieces: list } = now.current, tape = player.current, piece = list[index];
      if (!on || !tape || !piece) return;
      const into = tape.currentTime, over = tape.currentStatus?.didJustFinish || into >= piece.secs - 0.03 || (into > 0.2 && !tape.playing && into >= piece.secs - 0.3);
      if (!over) return show(piece.at + Math.min(into, piece.secs));
      const next = list[index + 1];
      now.current.index = -1;
      if (next) void cue(next.at, true);
      else { turn.current++; tape.pause(); show(lengthOf(list)); state(false); now.current.onEnd(); }
    }, 80);
    void setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
    const turns = turn;
    gone.current = false;
    return () => { gone.current = true; letGo(turns); clearInterval(timer); turns.current++; player.current?.remove(); player.current = null; };
  }, [cue, show, state]);
  // Another page lies over this one now, and it may have something to say itself.
  useFocusEffect(useCallback(() => () => { if (now.current.playing) void cue(now.current.pos, false); }, [cue]));

  const index = pieceAt(pieces, pos);
  return {
    pos, playing, total, index, piece: pieces[index]!,
    play: useCallback((at?: number) => void cue(at ?? now.current.pos, true), [cue]),
    pause: useCallback(() => void cue(now.current.pos, false), [cue]),
    /** Moves, and carries on only if it was playing. */
    seek: useCallback((at: number, on = now.current.playing) => void cue(Math.max(0, at), on), [cue]),
  };
}

/** One short sound, such as somebody's answer. Pressing again stops it. */
export function useSound() {
  const player = useRef<AudioPlayer | null>(null), turn = useRef(0), gone = useRef(false);
  const [on, setOn] = useState<string | null>(null);
  const stop = useCallback(() => { turn.current++; player.current?.pause(); setOn(null); }, []);
  useEffect(() => {
    const turns = turn;
    gone.current = false;
    return () => { gone.current = true; letGo(turns); turns.current++; player.current?.remove(); player.current = null; };
  }, []);
  useFocusEffect(useCallback(() => stop, [stop]));
  const play = useCallback(async (id: string, voice: Voice) => {
    if (gone.current) return;
    takeOver(turn, stop);
    const mine = ++turn.current;
    setOn(id);
    try {
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
      const tape = (player.current ??= createAudioPlayer(null));
      tape.pause();
      tape.replace(await sourceOf(id, voice));
      await later(0);
      await loaded(tape);
      if (mine !== turn.current) return;
      tape.play();
      await later(voice.secs * 1000 + 250);
    } catch { /* the button simply goes back */ }
    if (mine === turn.current) setOn(null);
  }, [stop]);
  return { on, stop, toggle: (id: string, voice: Voice) => (on === id ? stop() : void play(id, voice)), /** Comes back when it has been heard. */ whole: play };
}
