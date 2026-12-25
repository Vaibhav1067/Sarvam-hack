import { Sparrow } from "./Sparrow";

// The sparrow hops while something is on its way. Without motion it sits still.
const hop = "@keyframes hop { 0%, 55%, 100% { translate: 0 0; rotate: 0deg } 25% { translate: 0 -35%; rotate: -8deg } }";

export function Loading({ children = "One moment" }: { children?: React.ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-4 py-6 text-ink-soft">
      <style href="ghar-hop" precedence="default">
        {hop}
      </style>
      <Sparrow className="h-8 w-10 shrink-0 motion-safe:animate-[hop_0.9s_ease-in-out_infinite]" />
      {children}
    </p>
  );
}
