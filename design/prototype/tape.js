/* The cassette and how it moves.
   Real behaviour kept here: the tape leaves the left reel, runs along the bottom edge past the head and is pulled
   by the capstan at a constant speed onto the right reel. So each reel turns at speed / radius: the fuller, the slower.
   Both reels turn the same way (anticlockwise from the front). Only the running time is shortened. */
const HUB = 20, FULL = 55, SPEED = 104, LX = 114, RX = 228, CY = 114;
const packs = (p) => { const d = (FULL * FULL - HUB * HUB) * p; return [Math.sqrt(FULL * FULL - d), Math.sqrt(HUB * HUB + d)]; };

const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="s" x2=".35" y2="1"><stop stop-color="#57516A"/><stop offset=".25" stop-color="#3A3547"/><stop offset="1" stop-color="#201D29"/></linearGradient>
<linearGradient id="ed" x2="0" y2="1"><stop stop-color="#8F88A3"/><stop offset=".04" stop-color="#4A4559"/><stop offset=".9" stop-color="#16131C"/><stop offset="1" stop-color="#08070B"/></linearGradient>
<linearGradient id="l" x2=".3" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#E9E5EE"/></linearGradient>
<linearGradient id="mt" x2="1" y2="1"><stop stop-color="#F4F2F8"/><stop offset=".5" stop-color="#A39DB2"/><stop offset="1" stop-color="#5F596E"/></linearGradient>
<linearGradient id="hb" x2=".6" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#C9C4D4"/></linearGradient>
<linearGradient id="fr" x2="0" y2="1"><stop stop-color="#0B0910"/><stop offset="1" stop-color="#3E394B"/></linearGradient>
<linearGradient id="bk" x2="0" y2="1"><stop stop-color="#8F889E"/><stop offset="1" stop-color="#C6C0D2"/></linearGradient>
<linearGradient id="tr" x2="0" y2="1"><stop stop-color="#4C475A"/><stop offset="1" stop-color="#2A2634"/></linearGradient>
<linearGradient id="inn" x2="0" y2="1"><stop stop-opacity=".6"/><stop offset="1" stop-opacity="0"/></linearGradient>
<linearGradient id="gl" x2="1" y2="0"><stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>
${[LX, RX].map((x, i) => `<radialGradient id="wind${i}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${CY}" r="2.6" spreadMethod="repeat"><stop stop-color="#5E3928"/><stop offset=".55" stop-color="#6E4534"/><stop offset="1" stop-color="#40251A"/></radialGradient>`).join("")}
<filter id="gr" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .9 0 0 0 -.42"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="pg" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".5 .8" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .2  0 0 0 0 .3  .55 0 0 0 -.25"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="sh" x="-.1" y="-.1" width="1.2" height="1.3"><feDropShadow dy="1.6" stdDeviation="1.5" flood-opacity=".6"/></filter>
<clipPath id="w"><rect x="88" y="91" width="166" height="46" rx="8"/></clipPath><clipPath id="lb"><rect x="22" y="18" width="298" height="138" rx="7"/></clipPath></defs></svg>`;

const screw = (x, y, a) => `<circle cx="${x}" cy="${y + .7}" r="7" fill="#fff" opacity=".13"/><circle cx="${x}" cy="${y}" r="6.8" fill="#0D0B12"/><circle cx="${x}" cy="${y + .4}" r="5.2" fill="url(#mt)"/><path transform="rotate(${a} ${x} ${y})" d="M${x - 3.2} ${y + .4}h6.4M${x} ${y - 2.8}v6.4" stroke="#2B2833" stroke-width="1.5"/>`;
const hole = (x, y, sq) => sq
  ? `<rect x="${x - 5.5}" y="${y - 5}" width="11" height="11" rx="2.4" fill="#fff" opacity=".16"/><rect x="${x - 5.5}" y="${y - 5.5}" width="11" height="11" rx="2.4" fill="#060509"/><rect x="${x - 4}" y="${y - 2.5}" width="8" height="7" rx="1.5" fill="#1B1824"/>`
  : `<circle cx="${x}" cy="${y + .8}" r="6.5" fill="#fff" opacity=".16"/><circle cx="${x}" cy="${y}" r="6.4" fill="#060509"/><circle cx="${x}" cy="${y + 1.4}" r="4.6" fill="#1B1824"/>`;
const RIBS = [6.5, 328.5].map((x) => Array.from({ length: 15 }, (_, i) => `<path d="M${x} ${70 + i * 5}h7" stroke="#08070B" stroke-width="1.6"/><path d="M${x} ${71.2 + i * 5}h7" stroke="#fff" stroke-opacity=".17" stroke-width=".7"/>`).join("")).join("");
const VB = `viewBox="-1 0 344 220"`;

function shell({ lines, side = "A", show = "Ghar FM, show 12", date = "26 Dec" }) {
  const bars = side === "A" ? ["#F0437F", "#FF9A3D", "#FFCF4A", "#38B6A5"] : ["#2F6FE0", "#38B6A5", "#FFCF4A", "#F0437F"];
  return `<svg class="shell" ${VB}><rect y="5" width="342" height="214" rx="16" fill="#07060A"/><rect width="342" height="215" rx="16" fill="url(#ed)"/>
<rect x="3" y="2.5" width="336" height="208" rx="13.5" fill="url(#s)"/><rect x="3" y="2.5" width="336" height="208" rx="13.5" fill="#fff" filter="url(#gr)" opacity=".2"/><rect x="3.5" y="3" width="335" height="207" rx="13" fill="none" stroke="#fff" stroke-opacity=".16"/>
${RIBS}${screw(12.5, 12.5, 20)}${screw(329.5, 12.5, 65)}${screw(12.5, 200, 48)}${screw(329.5, 200, 8)}
<rect x="19" y="15" width="304" height="144" rx="9.5" fill="#0E0C13"/><path d="M28 159.4h286" stroke="#fff" stroke-opacity=".2"/>
<g filter="url(#sh)"><rect x="22" y="18" width="298" height="138" rx="7" fill="url(#l)"/></g>
<g clip-path="url(#lb)"><path d="M22 84h298v18H22z" fill="${bars[0]}"/><path d="M22 105h298v13H22z" fill="${bars[1]}"/><path d="M22 121h298v9H22z" fill="${bars[2]}"/><path d="M22 133h298v5H22z" fill="${bars[3]}"/><rect x="22" y="18" width="298" height="138" fill="#fff" filter="url(#pg)" opacity=".4"/></g>
<rect x="32" y="28" width="32" height="32" rx="7" fill="${bars[0]}"/><text x="48" y="51" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">${side}</text>
<text x="77" y="32" font-size="9.5" font-weight="600" fill="#4E495C">${show}</text><text x="307" y="32" font-size="9.5" font-weight="600" fill="#4E495C" text-anchor="end">${date}</text>
<path d="M76 54h231M76 75.5h231" stroke="#C4BED2" stroke-width=".9"/>
<g class="hand" font-size="18" fill="#2438B8"><text x="77" y="50.5" transform="rotate(-.8 77 50)">${lines[0]}</text><text x="78" y="72" transform="rotate(-.5 78 72)">${lines[1] || ""}</text></g>
<g filter="url(#sh)"><rect x="78" y="81" width="186" height="66" rx="14" fill="url(#s)"/></g><rect x="78.5" y="81.5" width="185" height="65" rx="13.5" fill="none" stroke="#fff" stroke-opacity=".28"/><rect x="85.5" y="88.5" width="171" height="51" rx="10" fill="url(#fr)"/>
<rect x="88" y="91" width="166" height="46" rx="8" fill="url(#bk)"/>
<path d="M72 212l11-45q.7-3 4-3h168q3.300 0 4 3l11 45z" opacity=".45"/><path d="M76 211l10.5-41q.6-2.5 3-2.5h163q2.400 0 3 2.500L266 211z" fill="url(#tr)"/><path d="M87 169.500q.8-1.500 2.500-1.500h163q1.700 0 2.500 1.500" fill="none" stroke="#fff" stroke-opacity=".45"/>
${hole(106, 196)}${hole(236, 196)}${hole(142, 193, 1)}${hole(200, 193, 1)}${screw(171, 184, 30)}</svg>`;
}

const hub = (x, i) => `<circle cx="${x + .6}" cy="${CY + 1.6}" r="16.2" opacity=".4"/><circle cx="${x}" cy="${CY}" r="15.6" fill="url(#hb)"/><circle cx="${x}" cy="${CY}" r="12.3" fill="none" stroke="#A9A3B8" stroke-width=".6"/><circle cx="${x}" cy="${CY}" r="10.3" fill="#0C0A11"/>
<g data-hub="${i}"><rect x="${x - 1.2}" y="${CY - 15}" width="2.4" height="2.2" rx=".6" fill="#8C869C"/>${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="${x - 1.7}" y="${CY - 10.6}" width="3.4" height="5.2" rx="1" fill="url(#hb)" transform="rotate(${k * 60} ${x} ${CY})"/>`).join("")}<g class="spindle"><circle cx="${x}" cy="${CY}" r="4" fill="#A9A3B8"/>${[0, 1, 2].map((k) => `<rect x="${x - 1.2}" y="${CY - 7.4}" width="2.4" height="5" rx="1" fill="#D9D5E2" transform="rotate(${30 + k * 120} ${x} ${CY})"/>`).join("")}<circle cx="${x}" cy="${CY}" r="1.600" fill="#5F596E"/></g></g>`;

const REELS = `<svg class="reels" ${VB}><g class="under"><rect x="3" y="2.5" width="336" height="208" rx="13.5" fill="#E9E4F2" fill-opacity=".16" stroke="#fff" stroke-opacity=".55"/><rect x="22" y="18" width="298" height="138" rx="7" fill="none" stroke="#fff" stroke-opacity=".25"/><path d="M76 211l10.500-41q.6-2.500 3-2.500h163q2.400 0 3 2.500L266 211z" fill="none" stroke="#fff" stroke-opacity=".35"/></g>
<g class="win"><circle data-pack="0" cx="${LX}" cy="${CY}" fill="url(#wind0)"/><circle data-pack="1" cx="${RX}" cy="${CY}" fill="url(#wind1)"/><path data-sheen="0" fill="#fff" opacity=".12"/><path data-sheen="1" fill="#fff" opacity=".12"/>${hub(LX, 0)}${hub(RX, 1)}</g>
<g class="under"><path data-path fill="none" stroke="#8A5640" stroke-width="2.200"/>${[27, 315].map((x, i) => `<circle cx="${x}" cy="190" r="8" fill="url(#hb)"/><g data-roll="${i}"><path d="M${x - 5} 190h10M${x} 185v10" stroke="#8C869C" stroke-width="1.400"/></g>`).join("")}
<path d="M147 187q24 9 48 0" fill="none" stroke="#D8A24A" stroke-width="2"/><rect x="161" y="191" width="20" height="5.500" rx="1.500" fill="#E2B98F"/><circle cx="236" cy="192.500" r="4" fill="url(#mt)" stroke="#5F596E" stroke-width=".6"/>
<g data-heads><rect x="154" y="200" width="34" height="24" rx="5" fill="url(#mt)"/><path d="M171 200v9" stroke="#2B2833" stroke-width="1.500"/><rect x="112" y="201" width="16" height="22" rx="3" fill="#6E687D"/><circle cx="236" cy="210.500" r="11" fill="#25212E"/><g data-pinch><path d="M236 203v15M228.500 210.500h15" stroke="#5F596E" stroke-width="1.500"/></g><circle cx="236" cy="210.500" r="3" fill="url(#mt)"/></g></g></svg>`;
const GLASS = `<svg class="glassy" ${VB}><g clip-path="url(#w)"><rect x="88" y="91" width="166" height="13" fill="url(#inn)"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${146 + i * 5} 135v${i % 5 ? -3.5 : -6}" stroke="#fff" stroke-opacity=".55" stroke-width=".7"/>`).join("")}<path d="M128 91h34l-24 46h-34z" fill="url(#gl)" opacity=".8"/><path d="M170 91h9l-24 46h-9z" fill="#fff" opacity=".2"/></g><rect x="88.500" y="91.500" width="165" height="45" rx="7.500" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width=".8"/></svg>`;

const tapeHTML = (label, cls = "") => `<div class="tape ${cls}">${shell(label)}${REELS}${GLASS}</div>`;

/** Where the tape leaves a pack, goes round the corner roller and along the bottom. */
function halfPath(r) {
  const dx = -87, dy = 76, D = Math.hypot(dx, dy), n = Math.atan2(dy, dx) + Math.acos((r - 8) / D);
  return [LX + r * Math.cos(n), CY + r * Math.sin(n), 27 + 8 * Math.cos(n), 190 + 8 * Math.sin(n)];
}
/** A moving tape: how far it has played (0 to 1), and the angle of each reel. */
function makeReels(el, p = 0) {
  const q = (s) => el.querySelector(s), pk = [0, 1].map((i) => q(`[data-pack="${i}"]`)), sh = [0, 1].map((i) => q(`[data-sheen="${i}"]`)), hb = [0, 1].map((i) => q(`[data-hub="${i}"]`)), rl = [0, 1].map((i) => q(`[data-roll="${i}"]`));
  const path = q("[data-path]"), heads = q("[data-heads]"), pinch = q("[data-pinch]"), a = [12, 38], X = [LX, RX];
  let roll = 0, up = 0, want = 0;
  const T = {
    p, a,
    draw() {
      const r = packs(T.p);
      r.forEach((v, i) => {
        pk[i].setAttribute("r", v); const x = X[i];
        sh[i].setAttribute("d", `M${x} ${CY}L${x - v * .55} ${CY - v * .83}A${v} ${v} 0 0 1 ${x - v * .1} ${CY - v * .99}zM${x} ${CY}L${x + v * .55} ${CY + v * .83}A${v} ${v} 0 0 1 ${x + v * .1} ${CY + v * .99}z`);
        hb[i].setAttribute("transform", `rotate(${a[i]} ${x} ${CY})`);
        rl[i].setAttribute("transform", `rotate(${roll * 7} ${i ? 315 : 27} 190)`);
      });
      const L = halfPath(r[0]), R = halfPath(r[1]).map((v, i) => (i % 2 ? v : 342 - v));
      path.setAttribute("d", `M${L[0]} ${L[1]}L${L[2]} ${L[3]}A8 8 0 0 0 27 198H315A8 8 0 0 0 ${R[2]} ${R[3]}L${R[0]} ${R[1]}`);
      heads.setAttribute("transform", `translate(0 ${(1 - up) * 26})`);
      pinch.setAttribute("transform", `rotate(${-roll * 5} 236 210.5)`);
    },
    /** dt in seconds. times: 1 is playing speed, negative rewinds. */
    turn(dt, times = 1) { const r = packs(T.p), d = SPEED * dt * times; a[0] -= (d / r[0]) * 57.3; a[1] -= (d / r[1]) * 57.3; roll -= d / 8 * 8; },
    heads(on, now) { want = on ? 1 : 0; if (now) up = want; },
    ease(dt) { up += Math.max(-dt * 5, Math.min(dt * 5, want - up)); },
  };
  T.draw();
  return T;
}
