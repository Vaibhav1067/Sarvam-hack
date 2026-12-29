/** Which tour is on, and where in it somebody is. */
import { router, type Href } from "expo-router";
import { useSyncExternalStore } from "react";
import { get, set as keep } from "../lib/store";
import { TOURS, type Kind, type Stop } from "./stops";

type State = { on: Kind | null; at: number; /** The card that asks which tour. */ choosing: boolean; /** Goes up with every move, so that an old wait never ends up in a new stop. */ move: number };
let state: State = { on: null, at: 0, choosing: false, move: 0 };
const watchers = new Set<() => void>();
const set = (change: Partial<State>) => { state = { ...state, ...change }; watchers.forEach((tell) => tell()); };
export const tour = () => state;
export function useTour<V>(pick: (state: State) => V): V {
  return useSyncExternalStore((tell) => (watchers.add(tell), () => watchers.delete(tell)), () => pick(state), () => pick(state));
}
export const stopNow = (): Stop | null => (state.on ? TOURS[state.on][state.at] ?? null : null);

/** Somebody with a family of their own gets the short tour. In the demo they can choose. */
export function openTour() { if (get().me.demo) set({ choosing: true, on: null }); else startTour("quick"); }
/** The judges' tour starts with a fresh sample family, so that it goes the same way every time. */
export function startTour(kind: Kind) { if (kind === "judges" && get().me.demo) keep({ notes: [], shows: [], bonus: null }); set({ on: kind, choosing: false }); toStop(0); }
export function endTour() { set({ on: null, choosing: false, move: state.move + 1 }); }

const TABS = ["/home", "/shows", "/question", "/family"], here = { path: "/" };
/** The overlay keeps this up to date, because a plain function can't ask the router where it is. */
export const setPath = (path: string) => { here.path = path; };
/** Pages take each other's place, so that going back leads to the tabs and not through the whole tour. */
export function visit(href: Href) {
  const path = typeof href === "string" ? href : href.pathname;
  if (TABS.includes(path)) { if (router.canDismiss()) router.dismissAll(); router.navigate(href); }
  else if (TABS.includes(here.path)) router.push(href);
  else router.replace(href);
}
/** `there`: the page is already opening by itself. */
export function toStop(at: number, { there = false, back = false } = {}) {
  if (!state.on) return;
  const stops = TOURS[state.on];
  let next = at;
  while (stops[next]?.when && !stops[next]!.when!()) next += back ? -1 : 1;
  const stop = stops[Math.max(0, next)];
  if (!stop) { endTour(); return; }
  set({ at: Math.max(0, next), move: state.move + 1 });
  if (there || here.path === stop.path) return;
  const mine = state.move;
  void Promise.resolve(stop.go ? stop.go() : (stop.path as Href)).then((to) => { if (mine === state.move) visit(to); }, () => {});
}
