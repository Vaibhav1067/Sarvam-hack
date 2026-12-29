/** Marks a part of a page, so that Runner can find it and point at it, and lets a page say what Runner may do there. */
import { useEffect, useRef, useSyncExternalStore, type ComponentRef, type ReactNode } from "react";
import { View, type ScrollView, type StyleProp, type ViewStyle } from "react-native";

type Node = ComponentRef<typeof View>;
export type Rect = { x: number; y: number; width: number; height: number };
const spots = new Map<string, Set<{ current: Node | null }>>();

export function Spot({ id, children, style }: { id: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<Node>(null);
  useEffect(() => {
    const all = spots.get(id) ?? new Set();
    spots.set(id, all.add(ref));
    return () => { all.delete(ref); };
  }, [id]);
  return <View ref={ref} collapsable={false} style={style}>{children}</View>;
}
/** Where it is on the screen now. Pages that are hidden behind the current one have no size, or are not there. */
export async function find(id: string): Promise<Rect | null> {
  for (const { current } of spots.get(id) ?? []) {
    if (!current) continue;
    const at = await new Promise<Rect | null>((done) => { const late = setTimeout(() => done(null), 250); current.measureInWindow((x, y, width, height) => { clearTimeout(late); done({ x, y, width, height }); }); });
    if (at && at.width > 1 && at.height > 1) return at;
  }
  return null;
}

/** The page that can be scrolled now, and how far it is. */
export const scroller: { view: ComponentRef<typeof ScrollView> | null; y: number } = { view: null, y: 0 };
export function useScroller(focused: boolean) {
  const view = useRef<ComponentRef<typeof ScrollView>>(null), y = useRef(0);
  useEffect(() => {
    if (!focused) return;
    const mine = view.current;
    scroller.view = mine;
    scroller.y = y.current;
    return () => { if (scroller.view === mine) scroller.view = null; };
  }, [focused]);
  return { ref: view, scrollEventThrottle: 16, onScroll: ({ nativeEvent }: { nativeEvent: { contentOffset: { y: number } } }) => { y.current = nativeEvent.contentOffset.y; if (scroller.view === view.current) scroller.y = y.current; } };
}

/** What Runner can press for somebody, such as "read the sample letter". A page lists it only while it can really be done. */
const acts = new Map<string, () => unknown>(), watchers = new Set<() => void>();
export function useAct(id: string, run: (() => unknown) | null) {
  const now = useRef(run), can = run !== null;
  useEffect(() => { now.current = run; });
  useEffect(() => {
    if (!can) return;
    const mine = () => now.current?.();
    acts.set(id, mine);
    watchers.forEach((tell) => tell());
    return () => { if (acts.get(id) === mine) acts.delete(id); watchers.forEach((tell) => tell()); };
  }, [can, id]);
}
export const actOf = (id: string) => acts.get(id);
export const useCan = (id: string | undefined) => useSyncExternalStore((tell) => (watchers.add(tell), () => watchers.delete(tell)), () => !!id && acts.has(id), () => false);
