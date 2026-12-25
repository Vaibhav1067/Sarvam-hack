import { SPARROW } from "@/lib/ui/sparrow";

/** The shapes of the sparrow, for use inside an svg. */
export function SparrowShapes() {
  const { beak, body, wing, eye, round } = SPARROW;
  return [
    <path key="beak" d={beak.d} fill={beak.colour} stroke={beak.colour} strokeWidth={round} strokeLinejoin="round" />,
    <path key="body" d={body.d} fill={body.colour} stroke={body.colour} strokeWidth={round} strokeLinejoin="round" />,
    <path key="wing" d={wing.d} fill={wing.colour} />,
    <circle key="eye" cx={eye.x} cy={eye.y} r={eye.r} fill={eye.colour} />,
  ];
}

export function Sparrow({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox={SPARROW.box.join(" ")} className={className}>
      <SparrowShapes />
    </svg>
  );
}
