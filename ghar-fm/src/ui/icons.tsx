import type { ReactNode } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";

const line = (d: ReactNode) => d;
type Draw = (color: string) => ReactNode;
const stroke = (color: string, width = 2) => ({ fill: "none", stroke: color, strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round" }) as const;

const ICONS = {
  back: (c) => <Path d="M15 4.500 7.500 12l7.500 7.500" {...stroke(c, 2.6)} />,
  play: (c) => <Path d="M7 4.200v15.600a.9.9 0 0 0 1.400.750l12-7.800a.9.9 0 0 0 0-1.500l-12-7.800A.9.9 0 0 0 7 4.200Z" fill={c} />,
  pause: (c) => line(<><Rect x={5.5} y={4} width={4.6} height={16} rx={1.3} fill={c} /><Rect x={13.9} y={4} width={4.6} height={16} rx={1.3} fill={c} /></>),
  rew: (c) => line(<><Path d="M11.500 5.600v12.800a.7.7 0 0 1-1.100.570L2 12.600a.7.7 0 0 1 0-1.200l8.400-6.370a.7.7 0 0 1 1.100.570Z" fill={c} /><Path d="M22 5.600v12.800a.7.7 0 0 1-1.100.570l-8.400-6.370a.7.7 0 0 1 0-1.200l8.400-6.370a.7.7 0 0 1 1.100.570Z" fill={c} /></>),
  ff: (c) => line(<><Path d="M12.500 5.600v12.800a.7.7 0 0 0 1.100.570l8.400-6.370a.7.7 0 0 0 0-1.200l-8.400-6.370a.7.7 0 0 0-1.100.570Z" fill={c} /><Path d="M2 5.600v12.800a.7.7 0 0 0 1.100.570l8.400-6.370a.7.7 0 0 0 0-1.200L3.100 5.030A.7.7 0 0 0 2 5.600Z" fill={c} /></>),
  stop: (c) => <Rect x={5} y={5} width={14} height={14} rx={2.6} fill={c} />,
  dot: (c) => <Circle cx={12} cy={12} r={7.5} fill={c} />,
  check: (c) => <Path d="M4.500 12.500 10 18l9.500-11" {...stroke(c, 2.8)} />,
  flip: (c) => <Path d="M4 9h14.500M14.500 4.800 18.800 9M20 15H5.500M9.500 19.200 5.200 15" {...stroke(c, 2.2)} />,
  call: (c) => <Path d="M6.600 10.800a15 15 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.250 11.400 11.400 0 0 0 3.600.570 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.250.2 2.450.570 3.570a1 1 0 0 1-.250 1.020z" fill={c} />,
  mic: (c) => line(<><Rect x={8} y={2} width={8} height={12.500} rx={4} fill={c} /><Path d="M4.500 11.500a7.500 7.500 0 0 0 15 0M12 19v3" {...stroke(c, 2.2)} /></>),
  home: (c) => line(<><Path d="M3.500 11 12 3.500l8.500 7.500v9.500h-17z" {...stroke(c)} /><Path d="M9.500 20.500v-6h5v6" {...stroke(c)} /></>),
  shows: (c) => line(<><Rect x={2} y={5} width={20} height={14} rx={3} {...stroke(c)} /><Circle cx={8} cy={12} r={2.200} {...stroke(c)} /><Circle cx={16} cy={12} r={2.200} {...stroke(c)} /></>),
  question: (c) => line(<><Path d="M4 4h16v12h-8l-5 4v-4H4z" {...stroke(c)} /><Path d="M8 10h8" {...stroke(c)} /></>),
  family: (c) => line(<><Circle cx={9} cy={8} r={4} {...stroke(c)} /><Path d="M2 21c0-9 14-9 14 0M16.500 4.500a4 4 0 0 1 0 7M19 15c2 1 3 3 3 6" {...stroke(c)} /></>),
  lock: (c) => line(<><Rect x={4.500} y={10.500} width={15} height={10.500} rx={3} fill={c} /><Path d="M8 10.500V7.500a4 4 0 0 1 8 0v3" {...stroke(c, 2.200)} /></>),
  speaker: (c) => line(<><Path d="M4 9.500v5h3.500l5 4v-13l-5 4z" fill={c} /><Path d="M16 9a4.500 4.500 0 0 1 0 6M18.600 6.400a8 8 0 0 1 0 11.200" {...stroke(c, 2)} /></>),
  photo: (c) => line(<><Rect x={2.500} y={6} width={19} height={14} rx={3} {...stroke(c)} /><Path d="M8 6l1.500-2.500h5L16 6" {...stroke(c)} /><Circle cx={12} cy={13} r={3.600} {...stroke(c)} /></>),
  heart: (c) => line(<Path d="M12 20C5 15.500 3 12 3 8.800A4.600 4.600 0 0 1 12 7a4.600 4.600 0 0 1 9 1.800C21 12 19 15.500 12 20z" {...stroke(c)} />),
  clock: (c) => line(<><Circle cx={12} cy={12} r={9} {...stroke(c)} /><Path d="M12 7v5l3.500 2" {...stroke(c)} /></>),
  video: (c) => line(<><Rect x={2} y={6} width={13} height={12} rx={3} {...stroke(c)} /><Path d="m15 11 6.500-3.500v9L15 13" {...stroke(c)} /></>),
  search: (c) => line(<><Circle cx={10.500} cy={10.500} r={6.500} {...stroke(c, 2.200)} /><Path d="m15.500 15.500 5 5" {...stroke(c, 2.200)} /></>),
  send: (c) => <Path d="M3.500 11.200 20.500 3.500 15.500 20.500 11.300 13.200zM11.300 13.200 20.500 3.500" {...stroke(c, 2.200)} />,
  calendar: (c) => line(<><Rect x={3.5} y={5} width={17} height={15.5} rx={3.2} {...stroke(c)} /><Path d="M3.5 10h17M8 3v4M16 3v4" {...stroke(c)} /><Circle cx={12} cy={15} r={1.7} fill={c} /></>),
  copy: (c) => line(<><Rect x={8.5} y={8.5} width={12} height={12} rx={2.8} {...stroke(c)} /><Path d="M15.500 5.200A2.200 2.200 0 0 0 13.300 3.500H6A2.500 2.500 0 0 0 3.500 6v7.300a2.200 2.200 0 0 0 1.700 2.200" {...stroke(c)} /></>),
  close: (c) => <Path d="M6 6l12 12M18 6 6 18" {...stroke(c, 2.4)} />,
  list: (c) => <Path d="M4 6.500h16M4 12h16M4 17.500h10" {...stroke(c, 2.3)} />,
  mute: (c) => line(<><Path d="M4 9.500v5h3.500l5 4v-13l-5 4z" fill={c} /><Path d="m16.500 9.500 5 5M21.500 9.500l-5 5" {...stroke(c, 2)} /></>),
  again: (c) => <Path d="M4.500 12.500a7.500 7.500 0 1 0 2.600-5.700L4.500 9M4.500 4.200V9h4.800" {...stroke(c, 2.4)} />,
  full: (c) => <Path d="M4.500 9V4.500H9M15 4.500h4.500V9M19.500 15v4.500H15M9 19.500H4.500V15" {...stroke(c, 2.3)} />,
  small: (c) => <Path d="M9 4.500V9H4.500M19.500 9H15V4.500M15 19.500V15h4.500M4.500 15H9v4.500" {...stroke(c, 2.3)} />,
  next: (c) => <Path d="m9 5 7 7-7 7" {...stroke(c, 2.4)} />,
} satisfies Record<string, Draw>;

export type IconName = keyof typeof ICONS;
export const Icon = ({ name, size = 22, color = "#1A1626" }: { name: IconName; size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ flexShrink: 0 }}>{(ICONS[name] as Draw)(color)}</Svg>
);
