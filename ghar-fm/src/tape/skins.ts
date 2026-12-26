/**
 * The players you can choose from. Body and glass are pictures; this says where on them the tape, the lamp, the counter
 * and the keys go. All of it is measured in the units of the drawings, in which a player is 350 wide and 372 high.
 */
import type { Picture } from "./pictures";

export type SkinId = "pink" | "hotline" | "sports" | "long" | "slant" | "clear" | "round" | "big" | "orange" | "dial" | "recorder";
export type Look = { up: readonly [string, string, string]; edge: string; shine: string; ink: string; /** Its ink while it can't be pressed. */ dim: string; /** Falls over it while it is held down. */ dark: string };
/** Where one of the four keys is, and what sets it apart. */
export type Slot = { x: number; y: number; w: number; h: number; r: number; icon?: number; text?: number; look?: Look; /** Its word stands below it, in this colour. */ under?: string; slant?: boolean };
type Lamp = { x: number; y: number; w?: number; s?: number; /** Unlit: the glass, the word and the lower lip. */ off: readonly [string, string, string?] };
export type Skin = {
  id: SkinId; name: string; from: string;
  /** How far it sticks out above its upper edge: knobs, a handle. */
  over: number;
  /** The middle of the tape, and how wide it is. */
  seat: { x: number; y: number; w: number };
  /** The door, which hangs on its lower edge. */
  lid: { x: number; y: number; w: number; h: number };
  lamp: Lamp;
  count?: { x: number; y: number; s?: number; back?: string; lip?: string };
  plain: Look; call?: Look; slots: readonly [Slot, Slot, Slot, Slot];
};

const look = (up: Look["up"], edge: string, shine = "#FFFFFF", ink = "#1A1626", dim = "#8B8599", dark = "rgba(98,88,122,0.24)"): Look => ({ up, edge, shine, ink, dim, dark });
const DARK = "rgba(0,0,0,0.26)", FADED = "rgba(255,255,255,0.5)";
export const CALL = look(["#1FA864", "#0E7A45", "#0B6A3B"], "#085530", "#7FE0AC", "#FFFFFF", FADED, DARK);
export const RED = look(["#EA4661", "#C01C39", "#AC1531"], "#7D0D21", "#FF9DAC", "#FFFFFF", FADED, DARK);

type Four = readonly [Slot, Slot, Slot, Slot];
/** Four keys side by side. The second and the fourth are the ones people press most, so they are wider. */
const row = (x: number, w: number, y: number, h: number, gap: number, r: number): Four => {
  const one = (w - 3 * gap) / 4.6, wide = one * 1.3;
  return [{ x, y, w: one, h, r }, { x: x + one + gap, y, w: wide, h, r }, { x: x + one + wide + 2 * gap, y, w: one, h, r }, { x: x + 2 * one + wide + 3 * gap, y, w: wide, h, r }];
};
const disc = (cx: number, cy: number, d: number, more?: Partial<Slot>): Slot => ({ x: cx - d / 2, y: cy - d / 2, w: d, h: d, r: d / 2, ...more });

const IVORY = look(["#FFFDF4", "#F1EAD8", "#D8CDB2"], "#8F866E", "#FFFFFF", "#1A1626", "#8C836C"), COAL = look(["#4A4550", "#2A262F", "#17141B"], "#08070A", "#8D8796", "#FFFFFF", "rgba(255,255,255,0.45)", "rgba(0,0,0,0.35)");
const small = { icon: 18, text: 11 };

export const SKINS: Record<SkinId, Skin> = {
  pink: {
    id: "pink", name: "Ghar pink", from: "The one you started with", over: 0,
    seat: { x: 175, y: 127, w: 304 }, lid: { x: 19, y: 20, w: 312, h: 214 }, lamp: { x: 202, y: 248.5, off: ["#4A1026", "#E79DB7", "#FF9DBD"] }, count: { x: 269, y: 246.5, back: "#2A0C18", lip: "#FF9DBD" },
    plain: look(["#FFFFFF", "#E9E5EF", "#CFC9D9"], "#B4ADC1"), slots: row(20, 310, 285, 63, 4, 10),
  },
  hotline: {
    id: "hotline", name: "Hotline", from: "Like the first Walkman, 1979", over: 12,
    seat: { x: 175, y: 123, w: 304 }, lid: { x: 19, y: 20, w: 312, h: 206 }, lamp: { x: 178, y: 243, off: ["#152A5E", "#9DB3E8"] }, count: { x: 270, y: 241 },
    plain: look(["#FFFFFF", "#DFE0E6", "#B4B6C1"], "#777986"), call: look(["#FFB255", "#F5811B", "#E06A05"], "#9A4600", "#FFE0BD", "#3A1700", "rgba(58,23,0,0.55)", DARK), slots: row(14, 322, 293, 58, 5, 6),
  },
  sports: {
    id: "sports", name: "Sports", from: "Like the yellow Sports Walkman, 1983", over: 14,
    seat: { x: 175, y: 123, w: 304 }, lid: { x: 19, y: 20, w: 312, h: 206 }, lamp: { x: 184, y: 239, off: ["#8A5E00", "#FFE79A"] }, count: { x: 258, y: 237 },
    plain: IVORY, slots: [disc(58, 312, 56, small), { x: 95, y: 280, w: 70, h: 64, r: 32, icon: 24 }, disc(202, 312, 56, small), { x: 252, y: 274, w: 78, h: 76, r: 24, icon: 26, text: 14 }],
  },
  long: {
    id: "long", name: "Long window", from: "Like the slim Walkman WM-10, 1983", over: 7,
    seat: { x: 175, y: 164, w: 292 }, lid: { x: 14, y: 68, w: 322, h: 192 }, lamp: { x: 184, y: 25, off: ["#8F8369", "#FFFDF6", "#FFFFFF"] }, count: { x: 262, y: 23 },
    plain: look(["#FFFEFA", "#EFE7D8", "#CFC3AB"], "#8F8369", "#FFFFFF", "#1A1626", "#8C836C"), slots: row(14, 322, 291, 61, 6, 8),
  },
  slant: {
    id: "slant", name: "Slant", from: "Like the JVC CX-F7K, 1985", over: 0,
    seat: { x: 175, y: 121, w: 290 }, lid: { x: 18, y: 18, w: 314, h: 212 }, lamp: { x: 142, y: 246, off: ["#2B1259", "#B99AE8"] }, count: { x: 212, y: 244 },
    plain: look(["#F7F6FB", "#D3D0DE", "#A9A4BA"], "#5B5570"),
    slots: [{ x: 10, y: 286, w: 78, h: 66, r: 7, slant: true }, { x: 79, y: 286, w: 100, h: 66, r: 7, slant: true }, { x: 170, y: 286, w: 78, h: 66, r: 7, slant: true }, { x: 239, y: 286, w: 94, h: 66, r: 7, slant: true }],
  },
  clear: {
    id: "clear", name: "See-through", from: "Like the clear FiiO CP13, 2024", over: 12,
    seat: { x: 175, y: 123, w: 304 }, lid: { x: 19, y: 20, w: 312, h: 206 }, lamp: { x: 112, y: 240, off: ["#8E99B2", "#FFFFFF"] }, count: { x: 271, y: 237 },
    plain: look(["rgba(255,255,255,0.93)", "rgba(248,250,255,0.8)", "rgba(222,229,243,0.84)"], "rgba(168,178,202,0.95)"), slots: row(14, 322, 290, 62, 6, 13),
  },
  round: {
    id: "round", name: "Round window", from: "Like today's We Are Rewind", over: 14,
    seat: { x: 138, y: 130, w: 250 }, lid: { x: 8, y: 8, w: 260, h: 244 }, lamp: { x: 281, y: 166, w: 64, off: ["#8F6500", "#FFEFB8"] }, count: { x: 282.5, y: 200 },
    plain: COAL, slots: [disc(46, 300, 58, { icon: 24, under: "#FFFFFF" }), disc(131, 298, 72, { icon: 29, under: "#FFFFFF" }), disc(216, 300, 58, { icon: 24, under: "#FFFFFF" }), disc(313, 298, 62, { icon: 25, under: "#3A2600" })],
  },
  big: {
    id: "big", name: "Big buttons", from: "Like My First Sony. Easy to press", over: 14,
    seat: { x: 175, y: 137, w: 304 }, lid: { x: 19, y: 34, w: 312, h: 206 }, lamp: { x: 246, y: -9, off: ["#8F6500", "#FFEFB8"] },
    plain: look(["#FFFDF5", "#F6EFDC", "#DDD2B6"], "#A3977A", "#FFFFFF", "#1A1626", "#8C836C"),
    slots: [disc(44, 308, 62, { icon: 22, text: 14 }), disc(121, 304, 82, { icon: 30, text: 17, look: look(["#FFE77E", "#FFCB22", "#EFAE00"], "#9C6C00", "#FFF6CF", "#12327F", "rgba(18,50,127,0.5)") }), disc(198, 308, 62, { icon: 22, text: 14 }), disc(286, 302, 102, { icon: 36, text: 17 })],
  },
  orange: {
    id: "orange", name: "Orange deck", from: "Like the JVC CQ-22K, 1983", over: 0,
    seat: { x: 175, y: 149, w: 304 }, lid: { x: 19, y: 18, w: 312, h: 232 }, lamp: { x: 190, y: 21.5, s: 0.9, off: ["#3A2A24", "#D29474", "#5A4038"] }, count: { x: 260, y: 20, s: 0.9 },
    plain: look(["#4B4651", "#29252E", "#17141B"], "#050406", "#8B8594", "#FF8A4A", "rgba(255,138,74,0.5)", "rgba(0,0,0,0.35)"), slots: row(18, 314, 276, 71, 5, 5),
  },
  dial: {
    id: "dial", name: "Radio dial", from: "Like the National RX-S41, 1985", over: 0,
    seat: { x: 175, y: 121, w: 304 }, lid: { x: 19, y: 18, w: 312, h: 206 }, lamp: { x: 149, y: 239.5, s: 0.86, off: ["#9A5614", "#FFE9C2", "rgba(255,255,255,0.4)"] },
    plain: look(["#FFF9EC", "#E9D9B8", "#BFA774"], "#6E5B34", "#FFFFFF", "#241D26", "#857650"), slots: row(15, 320, 301, 53, 5, 7),
  },
  recorder: {
    id: "recorder", name: "Home recorder", from: "Like the Panasonic RQ-2102, 1994", over: 18,
    seat: { x: 175, y: 165, w: 304 }, lid: { x: 19, y: 62, w: 312, h: 206 }, lamp: { x: 208, y: 21, off: ["#5B3A27", "#EBD2B8", "#FFFFFF"] }, count: { x: 273, y: 19 },
    plain: look(["#8A5F45", "#6B4630", "#4F3120"], "#22130A", "#C79C7F", "#FFF3DF", "rgba(255,243,223,0.45)", "rgba(0,0,0,0.3)"),
    slots: [{ x: 17, y: 288, w: 69, h: 69, r: 5 }, { x: 88, y: 288, w: 86, h: 69, r: 5 }, { x: 176, y: 288, w: 69, h: 69, r: 5 }, { x: 247, y: 288, w: 86, h: 69, r: 5 }],
  },
};
export const ALL = Object.values(SKINS);
/** A name that an older or newer app stored may not exist here. */
export const skinOf = (id?: string): Skin => SKINS[id as SkinId] ?? SKINS.pink;
export const artOf = (id: SkinId): Picture[] => [`${id}-body`, `${id}-lid`, ...(id === "long" ? ["long-glass" as const] : [])];
