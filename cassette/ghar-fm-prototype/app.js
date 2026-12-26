/* Screens and the live phone. Everything here is sample data: no sound recording, no calls, nothing is sent. */
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const P = { dadi: { bg: "#CFE8E3", skin: "#C98F65", hair: "#E9E6EA", top: "#8457B8", bun: 1, gl: 1, bindi: 1, sari: "#FFC94D" }, meera: { bg: "#FFE08A", skin: "#B0754C", hair: "#2B1B1B", top: "#F0437F", long: 1 }, rupa: { bg: "#FFD0B8", skin: "#BF8459", hair: "#241818", top: "#fff", long: 1, bindi: 1, sari: "#D2263B" }, kavin: { bg: "#C5DBFA", skin: "#8A583A", hair: "#17110F", top: "#FF8A3C" }, ravi: { bg: "#DCD3F2", skin: "#A56E48", hair: "#4a4248", top: "#2E7D78", mo: 1 } };
const NAME = { dadi: "Dadi", kavin: "Kavin", rupa: "Rupa Mashi", ravi: "Ravi Chacha", meera: "Meera" };
const av = (id, s = 48, on) => { const a = P[id]; return `<span class="av"><svg width="${s}" height="${s}" viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="${a.bg}"/>${a.bun ? `<circle cx="41" cy="11" r="7" fill="${a.hair}"/>` : ""}<path d="${a.long ? "M15 48V25a15 16 0 0 1 30 0v23z" : "M17 29v-6a13 14 0 0 1 26 0v6z"}" fill="${a.hair}"/><path d="M8 62c0-15 10-18 22-18s22 3 22 18z" fill="${a.top}"/>${a.sari ? `<path d="M14 47l8-2 22 17H31z" fill="${a.sari}"/>` : ""}<path d="M25 36h10v9a5 5 0 0 1-10 0z" fill="${a.skin}"/><path d="M25 40q5 4 10 0v3q-5 4-10 0z" opacity=".14"/><ellipse cx="30" cy="28" rx="11" ry="13" fill="${a.skin}"/><path d="M18.500 26c0-15 23-15 23 0-2-5-6-8-11.500-9-5.500 1-9.500 4-11.500 9z" fill="${a.hair}"/><g fill="#22161a"><circle cx="25.500" cy="28" r="1.300"/><circle cx="34.500" cy="28" r="1.300"/></g>${a.mo ? `<path d="M24 33q6-4 12 0-6 2-12 0z" fill="${a.hair}"/>` : ""}<path d="M25.500 ${a.mo ? 35 : 34}q4.500 4 9 0" stroke="#5b2a20" stroke-width="1.500" fill="none" stroke-linecap="round"/>${a.gl ? `<g fill="none" stroke="#3a2f38" stroke-width="1.200"><circle cx="25.500" cy="28" r="4"/><circle cx="34.500" cy="28" r="4"/></g>` : ""}${a.bindi ? `<circle cx="30" cy="21.500" r="1.300" fill="#C41E3A"/>` : ""}</svg>${on ? "<i></i>" : ""}</span>`; };
const ln = (w, h, d, s = 2) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" stroke-width="${s}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  back: ln(26, 26, '<path d="M16 5l-8 8 8 8"/>', 2.4), flip: ln(18, 18, '<path d="M2 6h13l-4-4M16 12H3l4 4"/>'),
  play: '<svg width="20" height="22" aria-hidden="true"><path d="M4 3v16l13-8z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
  pause: '<svg width="20" height="20" aria-hidden="true"><path d="M3 1h5v18H3zM12 1h5v18h-5z" fill="currentColor"/></svg>', stop: '<svg width="18" height="18" aria-hidden="true"><rect x="2" y="2" width="14" height="14" rx="2" fill="currentColor"/></svg>', dot: '<svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="7.500" fill="currentColor"/></svg>',
  rew: '<svg width="24" height="20" aria-hidden="true"><path d="M23 2v16L12 10zM12 2v16L1 10z" fill="currentColor"/></svg>', ff: '<svg width="24" height="20" aria-hidden="true"><path d="M1 2v16l11-8zM12 2v16l11-8z" fill="currentColor"/></svg>',
  call: '<svg width="21" height="21" viewBox="3 3 18 18" aria-hidden="true"><path fill="currentColor" d="M6.600 10.800a15 15 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.25 11.400 11.400 0 0 0 3.600.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.250.2 2.450.57 3.570a1 1 0 0 1-.25 1.020z"/></svg>',
  mic: ln(24, 26, '<rect x="8" y="2" width="8" height="13" rx="4" fill="currentColor"/><path d="M4 12a8 8 0 0 0 16 0M12 20v4"/>', 2.2), check: ln(20, 20, '<path d="M3 11l5 5L17 5"/>', 2.6),
};
const TAB = { home: ["Home", ln(24, 24, '<path d="M3 11l9-8 9 8v10H3z"/><path d="M10 21v-6h4v6"/>')], shows: ["Shows", ln(24, 24, '<rect x="2" y="5" width="20" height="14" rx="2.500"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/>')], record: ["Record"], question: ["Question", ln(24, 24, '<path d="M4 4h16v12h-8l-5 4v-4H4z"/><path d="M8 10h8"/>')], family: ["Family", ln(24, 24, '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-9 14-9 14 0M16.500 4.500a4 4 0 0 1 0 7M19 15c2 1 3 3 3 6"/>')] };
const tabs = (at) => `<nav class="tabs">${Object.entries(TAB).map(([k, [n, i]]) => k === "record" ? `<button class="rec" data-go="record"><b style="color:#fff">${I.mic}</b>Record</button>` : `<button data-go="${k}" ${k === at ? 'aria-current="page"' : ""}>${i}${n}</button>`).join("")}</nav>`;
const head = (t, to = "home", extra = "") => `<div class="r" style="height:44px;gap:4px"><button class="round" data-go="${to}" aria-label="Back">${I.back}</button><b class="g b6" style="font-size:19px">${t}</b>${extra}</div>`;

const WORDS = {
  dadi: ["Hindi", "आज मैंने गाजर का अचार डाला है। बिल्कुल वैसा, जैसा तुम्हारे दादाजी को पसंद था।", "Today I made carrot pickle, just the way your grandfather liked it."],
  kavin: ["Tamil", "பாட்டி, நான் இன்று முதல் முறையாக சாம்பார் செய்தேன். கொஞ்சம் உப்பு அதிகம்!", "Dadi, I made sambar for the first time today. A little too much salt!"],
  rupa: ["Bengali", "আজ খুব ঠান্ডা পড়েছে। একা বসে চা খাচ্ছি।", "It is very cold today. I am sitting alone, having my tea."],
};
const SEG = [[null, 7, "You're listening to Ghar FM, the Sharma family's own station."], [null, 4, "First, from Dadi's kitchen."], ["dadi", 13], [null, 4, "Next, a brand new cook."], ["kavin", 13], [null, 4, "And now, Rupa Mashi."], ["rupa", 13], [null, 12, "That was our show. Dadi has a question for you, Meera, and she is free now."]];
let t0 = 0; for (const s of SEG) { s.at = t0; t0 += s[1]; }
const LEN = t0, clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const segAt = (p) => { let i = SEG.length - 1; while (SEG[i].at > p) i--; return i; };
const TINT = { dadi: "#F0437F", kavin: "#E8791A", rupa: "#209686", null: "#8B8599" }, BARS = 56;
const wave = (pos) => `<svg class="wave" viewBox="0 0 ${BARS * 4} 36" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: BARS }, (_, i) => { const t = (i / BARS) * LEN, who = SEG[segAt(t)][0], v = who ? 7 + 26 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .63 + 1)) : 5; return `<rect data-t="${t}" x="${i * 4}" y="${18 - v / 2}" width="2.500" height="${v}" rx="1.200" fill="${TINT[who]}" opacity="${t <= pos ? 1 : .35}"/>`; }).join("")}</svg>`;
const SHOWS = [[12, "26 Dec", "Carrot pickle, salty", "sambar and tea for one"], [11, "19 Dec", "The scooter that", "would not start"], [10, "12 Dec", "Exam results and", "a new puppy"], [9, "5 Dec", "Three recipes for", "one lauki"]];
const label = (i = 0, side = "A") => ({ lines: SHOWS[i].slice(2), side, show: `Ghar FM, show ${SHOWS[i][0]}`, date: SHOWS[i][1] });
const PROMPTS = ["What did you cook today?", "What was your first job?"];

const key = (id, icon, text, cls = "", off) => `<button class="k ${cls}" data-key="${id}" ${off ? "disabled" : ""}><span>${icon}</span>${text}</button>`;
const deck = (tape, keys, count) => `<div class="deck"><div class="door"><div class="pocket">${tape}</div><div class="lid"></div><i class="hg" style="left:30px"></i><i class="hg" style="right:30px"></i></div><div class="strip"><span>Ghar FM</span><span class="air">On air</span><span class="cnt">${[...String(Math.floor(count)).padStart(3, "0")].map((d) => `<b>${d}</b>`).join("")}</span></div><div class="keys">${keys}</div></div>`;
const askCard = `<div class="card"><div class="r">${av("dadi", 50, 1)}<div class="g"><b class="b6" style="font-size:17px">Dadi asked you</b><div class="q">Free now, having tea</div></div></div><p class="big" style="margin:12px 0 14px">“Meera, did you<br>eat properly this week?”</p><button class="btn call" data-go="calling">${I.call}Call Dadi</button></div>`;

function said(S) {
  const i = segAt(S.pos), [who, secs, host] = SEG[i], words = who ? WORDS[who][S.side === "A" ? 1 : 2] : host, list = words.split(" ");
  const n = Math.ceil(((S.pos - SEG[i].at) / secs) * list.length * 1.12), order = ["dadi", "kavin", "rupa"].indexOf(who) + 1;
  return `<div class="r">${who ? av(who, 46) : `<span class="play s" style="width:46px;height:46px;background:#F0437F;color:#fff">${I.mic}</span>`}<div class="g"><b class="b6" style="font-size:17px">${who ? NAME[who] : "Your host"}</b><div class="q">${who ? (S.side === "A" ? `Speaking ${WORDS[who][0]}` : "The same words, in English") : "Ghar FM"}</div></div>${who ? `<span class="q">${order} of 3</span>` : ""}</div><p class="said"><b>${list.slice(0, n).join(" ")}</b> ${list.slice(n).join(" ")}</p>${who ? `<p class="q">${WORDS[who][S.side === "A" ? 2 : 1]}</p>` : ""}`;
}
const meter = (v) => `<svg data-meter width="150" height="92" viewBox="0 0 150 92" role="img" aria-label="Loudness of your voice"><rect width="150" height="92" rx="12" fill="#3b0f22"/><rect x="5" y="5" width="140" height="82" rx="8" fill="#FFF1D6"/><path d="M25 52a62 62 0 0 1 74-19" fill="none" stroke="#1A1626" stroke-width="2"/><path d="M99 33a62 62 0 0 1 27 19" fill="none" stroke="#D3123F" stroke-width="5"/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<path d="M75 24v7" stroke="#1A1626" stroke-width="1.500" transform="rotate(${-48 + k * 16} 75 90)"/>`).join("")}<g data-needle transform="rotate(${-50 + v * 95} 75 90)"><path d="M75 90V31" stroke="#D3123F" stroke-width="2"/></g><path d="M5 74h140v5a8 8 0 0 1-8 8H13a8 8 0 0 1-8-8z" fill="#3b0f22"/></svg>`;
const recLow = (S) => S.rec === "done"
  ? `<b class="big">Got ${Math.max(1, Math.round(S.recPos))} seconds. Ask someone something?</b><p class="q" style="margin:4px 0 12px">They hear it with your name, and it gives them a reason to call.</p><div class="chips">${["dadi", "kavin", "rupa", "ravi"].map((w) => `<button data-ask="${w}" aria-pressed="${S.ask === w}">${NAME[w]}</button>`).join("")}</div><p class="q" style="margin-top:14px">${S.ask ? `Your question goes to ${NAME[S.ask]}.` : "You can also send it as it is."}</p>`
  : `<div class="r" style="align-items:flex-start;gap:16px"><div class="g"><b class="big">${PROMPTS[S.prompt]}</b><p class="q" style="margin-top:6px">Speak any language, as you would at home.</p></div>${meter(S.level || 0)}</div><p class="big" data-left style="margin-top:20px">${S.rec === "on" ? `${Math.ceil(28 - S.recPos)} seconds left` : "Up to 28 seconds"}</p>`;
const recKeys = (S) => key("rec", I.dot, S.rec === "done" ? "Again" : "Record", `rd ${S.rec === "on" ? "dn" : ""}`) + key("stop", I.stop, "Stop", "", S.rec !== "on") + key("hear", I.play, "Listen", "", S.rec !== "done") + key("send", I.check, "Send", "cl", S.rec !== "done");
const playKeys = (S, ended) => key("back", I.rew, "Back") + key("play", S.on ? I.pause : I.play, S.on ? "Pause" : ended ? "Again" : "Play", S.on ? "dn" : "") + key("next", I.ff, "Next", "", ended) + key("call", I.call, "Call", "cl" + (ended ? " lit" : ""));

const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const SCREENS = {
  welcome: ["Welcome", () => `<div style="height:36px"></div>${tapeHTML({ lines: ["Everyone at home,", "one show a week"], show: "Ghar FM, show 1", date: "Your family" }, "lift")}<h3 style="margin-top:34px;font-size:34px">Your family's own radio station</h3><p class="q" style="font-size:18px;margin-top:10px">Everyone sends a short voice note. You all get one show, each in your own language, and a good reason to call home.</p><div class="foot"><button class="btn dark" data-go="join">Start your family's station</button><button class="btn" data-go="join">I have an invite</button></div>`],
  join: ["About you", (S) => `${head("About you", "welcome")}<h3 style="margin:18px 0 8px">What does your family call you?</h3><input class="field" id="${S.id}name" aria-label="Your name" value="Meera" maxlength="24" autocomplete="off"><h3 style="margin:34px 0 4px">Which language do you want to hear?</h3><p class="q" style="margin-bottom:14px">You can speak in any language.</p><div class="chips">${["English", "हिन्दी", "தமிழ்", "বাংলা", "తెలుగు", "मराठी"].map((l) => `<button data-lang="${l}" aria-pressed="${S.lang === l}">${l}</button>`).join("")}</div><div class="foot"><button class="btn dark" data-go="invite">Continue</button></div>`],
  invite: ["Invite", (S) => `${head("Bring everyone in", "join")}<div class="card" style="margin-top:16px;text-align:center;padding:22px"><span class="q">Your family's code</span><div style="font-size:36px;font-weight:700;letter-spacing:2px;margin:4px 0 14px">SHARMA 12</div><button class="btn dark" data-copy>${S.copied ? "Copied" : "Copy the code"}</button></div><div class="card" style="margin-top:16px"><div class="r">${av("rupa", 50)}<div class="g"><b class="b6" style="font-size:17px">No smartphone? No problem</b></div></div><p class="q" style="margin:10px 0 14px">Ghar FM rings them on a normal phone. They hear the show and speak their note on the call.</p><input class="field" id="${S.id}who" aria-label="Who should we ring?" placeholder="Who should we ring?" maxlength="24" autocomplete="off"><button class="btn pink" style="margin-top:10px" data-ring>${S.ring ? "Added to the family" : "Add them by phone"}</button></div><div class="foot"><button class="btn dark" data-go="home">Go to your station</button></div>`],
  home: ["Home", (S) => `<div class="r"><div class="g"><h3>This week's show</h3><span style="color:#5E3F50">The Sharma family</span></div><button data-go="profile" aria-label="Your profile">${av("meera", 44, S.free)}</button></div><div style="margin:10px 0">${tapeHTML(label(), "lift")}</div><div class="r"><button class="play" style="color:#fff" data-load aria-label="Play this week's show">${I.play}</button>${wave(LEN)}<span class="time">${clock(LEN)}</span></div><div style="margin-top:14px">${askCard}</div><button class="r" data-go="question" style="margin-top:16px;width:100%"><span class="g"><span class="q" style="font-size:14px">Question of the week</span><br><b class="b6" style="font-size:17px">What was your first job?</b></span><span class="btn pink sm">Answer</span></button>${tabs("home")}`],
  listen: ["Listen, side A", (S) => `${head(S.side === "A" ? "Side A, their voices" : "Side B, in English", "home", `<button class="btn sm" data-flip style="padding:0 15px;font-size:14px">${I.flip}Flip tape</button>`)}${deck(tapeHTML(label(0, S.side)), playKeys(S), S.pos)}<div class="low"><div data-said>${said(S)}</div><div class="r bar time"><span data-now>${clock(S.pos)}</span><button class="g" data-seek aria-label="Move through the show">${wave(S.pos)}</button><span>${clock(LEN)}</span></div></div>`],
  sideb: ["Listen, side B", null],
  end: ["The show ends", (S) => `${head("End of the show")}${deck(tapeHTML(label(0, S.side)), playKeys(S, 1), LEN)}<div class="low">${askCard}</div>`],
  calling: ["Call", () => `${head("Call Dadi", "home")}<div style="text-align:center;margin-top:18px"><div style="width:max-content;margin:auto">${av("dadi", 132, 1)}</div><h3 style="margin-top:14px">Dadi</h3><p class="q" style="font-size:17px">Free now, having tea</p></div><div class="card" style="margin-top:24px"><span class="q">She asked you</span><p class="big" style="margin-top:2px">“Did you eat properly this week?”</p><div style="border-top:1px solid #E7E4EE;margin:16px 0"></div><span class="q">Say it in Hindi</span><p class="big" style="margin-top:2px">हाँ दादी, मैंने अच्छे से खाया।</p><p class="q" style="font-size:16px">Haan Dadi, maine achhe se khaya.<br>Yes Dadi, I ate well.</p></div><p class="q" style="text-align:center;margin-top:18px">This is a mockup, so nobody is being called.</p><div class="foot"><button class="btn red" data-go="talked">${I.call}End call</button></div>`],
  talked: ["After the call", () => `${head("After the call", "home")}<div style="margin:60px auto 26px;width:max-content;display:flex">${av("meera", 104)}<span style="margin-left:-22px">${av("dadi", 104)}</span></div><h3 style="text-align:center">Did you and Dadi talk?</h3><p class="q" style="text-align:center;font-size:17px;margin-top:8px">If you did, your call becomes a bonus track on the next show.</p><div class="foot"><button class="btn dark" data-go="bonus">Yes, we talked</button><button class="btn" data-go="home">Not this time</button></div>`],
  bonus: ["Bonus track", (S) => `${head("Your bonus track", "home")}<div style="margin:10px 0 22px">${tapeHTML({ lines: ["Meera and Dadi", S.bonus ? `talked about ${S.bonus}` : ""], show: "Ghar FM, show 13", date: "2 Jan" }, "lift")}</div><h3>What did you two talk about?</h3><p class="q" style="margin:6px 0 14px">Just one line for the family. The call itself is never recorded.</p><div class="chips">${["the pickle", "my exams", "Dadaji", "food, obviously", "nothing much"].map((b) => `<button data-bonus="${b}" aria-pressed="${S.bonus === b}">${b[0].toUpperCase() + b.slice(1)}</button>`).join("")}</div><div class="foot"><button class="btn dark" data-go="home">${S.bonus ? "Add it to the next show" : "Skip this"}</button></div>`],
  record: ["Record", (S) => `${head(S.prompt ? "Your answer" : "Your voice note", S.prompt ? "question" : "home")}${deck(tapeHTML({ lines: ["Meera's track", ""], show: "Ghar FM, show 13", date: "2 Jan" }), recKeys(S), S.recPos)}<div class="low" data-low>${recLow(S)}</div>`],
  review: ["Check it", null],
  sent: ["Sent", (S) => `${head("Sent")}<div style="margin:14px 0 30px">${tapeHTML({ lines: ["Meera's track", S.ask ? `and one for ${NAME[S.ask]}` : ""], show: "Ghar FM, show 13", date: "2 Jan" }, "lift")}</div><h3>You're on the next show</h3><p class="q" style="font-size:17px;margin:8px 0 22px">Each person hears your real voice first, then your words in their language.</p>${[["dadi", "Hindi"], ["kavin", "Tamil"], ["rupa", "Bengali, by phone call"], ["ravi", "Telugu"]].map(([w, l]) => `<div class="r" style="height:50px">${av(w, 36)}<b class="g b6">${NAME[w]}</b><span class="q">${l}</span></div>`).join("")}<div class="foot"><button class="btn dark" data-go="home">Back to home</button></div>`],
  question: ["Question of the week", (S) => `<h3>Question of the week</h3><div class="card" style="margin-top:16px;background:#F0437F;background:linear-gradient(160deg,#D42F6B,#B01E57);color:#fff;padding:26px 22px"><p style="font-size:33px;line-height:1.12;font-weight:700;letter-spacing:-.6px">What was your first job?</p><p style="margin:12px 0 20px;font-size:16px">Everyone answers the same one. You'll hear things you never knew.</p><button class="btn" style="color:#1A1626" data-record="1">${I.mic}Record your answer</button></div><h4 style="font-size:18px;font-weight:600;margin:26px 0 4px">2 have answered</h4>${[["rupa", "Typist at the tram office"], ["kavin", "Fixing bikes for my uncle"]].map(([w, x]) => `<div class="row">${av(w, 48)}<div class="g"><b class="b6" style="font-size:16px">${NAME[w]}</b><div class="q">${x}</div></div><button class="play s" style="background:#F3F1F7" data-hear="${w}" aria-label="Play ${NAME[w]}'s answer">${S.hear === w ? I.pause : I.play}</button></div>`).join("")}${tabs("question")}`],
  family: ["Family", (S) => `<div class="r"><h3 class="g">Family</h3><button class="btn pink sm" data-go="invite">Invite</button></div><button class="card r" data-free aria-pressed="${!!S.free}" style="width:100%;margin-top:14px">${av("meera", 48, S.free)}<span class="g"><b class="b6" style="font-size:17px">${S.free ? "You're free to talk" : "Free to talk?"}</b><br><span class="q">${S.free ? "The family sees this for 30 minutes" : "Tap to let the family know"}</span></span><span style="width:52px;height:32px;border-radius:16px;padding:3px;background:${S.free ? "#0E7A45" : "#A9A3B8"};display:flex;justify-content:${S.free ? "flex-end" : "flex-start"}"><i style="width:26px;height:26px;border-radius:50%;background:#fff"></i></span></button>
${[["dadi", "Free now, having tea", "Call", "calling"], ["kavin", "Exam on Friday, wish him luck", "Remind me"], ["rupa", "Joins by normal phone call", ""], ["ravi", "Quiet for two weeks", "Ask him to speak"]].map(([w, x, b, to]) => { const done = S.did && S.did[w]; return `<div class="row" style="min-height:84px">${av(w, 52, w === "dadi")}<div class="g"><b class="b6" style="font-size:17px">${NAME[w]}</b><div class="q">${done ? (w === "ravi" ? "Asked just now" : "Reminder set for Friday") : x}</div></div>${b && !done ? `<button class="btn sm ${to ? "call" : "pink"}" ${to ? `data-go="${to}"` : `data-did="${w}"`}>${to ? I.call : ""}${b}</button>` : ""}</div>`; }).join("")}${tabs("family")}`],
  profile: ["Profile", (S) => { const times = S.times || ["Evenings", "Weekends"], sw = (on) => `<span class="sw${on ? " on" : ""}"><i></i></span>`; return `${head("Your profile")}
<div class="pass"><i class="slot"></i><div class="r" style="gap:16px">${av("meera", 92, S.free)}<div class="g"><h3 data-name>${esc(S.name)}</h3><p>Reporter for the<br>Sharma family's station</p></div></div><div class="stub"><span>Ghar FM</span><span>On air since show 1</span></div></div>
<div class="set"><label class="b6" for="${S.id}me">The family calls you</label><input class="field" id="${S.id}me" data-me value="${esc(S.name)}" maxlength="14" autocomplete="off"></div>
<div class="set"><b class="b6">You listen in</b><div class="chips">${["English", "हिन्दी", "தமிழ்", "বাংলা", "తెలుగు", "मराठी"].map((l) => `<button data-lang="${l}" aria-pressed="${S.lang === l}">${l}</button>`).join("")}</div></div>
<div class="set"><b class="b6">Good times to call you</b><p class="q">Your family sees this next to your name.</p><div class="chips">${["Mornings", "Evenings", "Weekends"].map((x) => `<button data-time="${x}" aria-pressed="${times.includes(x)}">${x}</button>`).join("")}</div></div>
<button class="set r" data-notify aria-pressed="${!S.quiet}"><span class="g"><b class="b6">Tell me when a show is ready</b></span>${sw(!S.quiet)}</button>
<p class="q" style="margin-top:14px">Only your family can hear your voice notes, and Ghar FM never copies your voice.</p>
<div class="foot" style="bottom:26px">${S.leaving ? `<div class="r"><button class="btn" data-stay>Stay</button><button class="btn red" data-go="welcome">Leave family</button></div>` : `<button class="btn" style="color:#B3172F;box-shadow:none;background:#FBEAED" data-leave>Leave this family</button>`}</div>`; }],
  shows: ["Past shows", (S) => { const i = S.show || 0; return `<h3>Your shows</h3><div style="margin:12px 0">${tapeHTML(label(i), "lift")}</div>${i ? `<p class="btn" style="box-shadow:none;background:#F3F1F7">Sample tape, only show 12 plays</p>` : `<button class="btn dark" data-load>${I.play}Play show 12</button>`}<div style="margin-top:16px;display:grid;gap:6px">${SHOWS.map((s, k) => `<button data-show="${k}" aria-pressed="${k === i}" style="height:58px;border-radius:9px;display:flex;align-items:center;overflow:hidden;background:linear-gradient(#4A4559,#24202E);color:#fff;box-shadow:inset 0 1px 0 #8F88A3,0 2px 3px #1a162655${k === i ? ",0 0 0 3px #F0437F" : ""}"><span style="width:52px;align-self:stretch;display:grid;place-items:center;font-weight:700;font-size:18px;background:${["#C92A63", "#A84B00", "#1F746A", "#2F5FC4"][k]}">${s[0]}</span><span class="hand g" style="background:#F6F3FA;color:#2438B8;margin:8px 10px;border-radius:4px;padding:5px 10px 0;height:42px;line-height:32px;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${s[2]} ${s[3]}</span></button>`).join("")}</div>${tabs("shows")}`; }],
};

/* A soft click for the keys and the door. */
let audio; const click = (low) => { try { audio ??= new AudioContext(); const n = audio.sampleRate * .03 | 0, b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 6; const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = b; f.type = "lowpass"; f.frequency.value = low ? 700 : 2600; g.gain.value = .35; s.connect(f).connect(g).connect(audio.destination); s.start(); } catch { /* no sound, no problem */ } };

/* A solid cassette: side A in front, side B behind, and a rim of narrow strips that follows the rounded outline. */
const DEEP = 30;
function solid(front, back, p, x) {
  const k = 304 / 344, [l, t, r, b, c] = [1 * k, 0, 343 * k, 219 * k, 16 * k], pts = [];
  for (const [cx, cy, a0] of [[r - c, t + c, -90], [r - c, b - c, 0], [l + c, b - c, 90], [l + c, t + c, 180]]) for (let i = 0; i <= 6; i++) { const a = (a0 + i * 15) * Math.PI / 180; pts.push([cx + c * Math.cos(a), cy + c * Math.sin(a)]); }
  const rim = pts.map(([x1, y1], i) => {
    const [x2, y2] = pts[(i + 1) % pts.length], len = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1), lit = .95 - .4 * Math.cos(a + Math.PI) - .12 * Math.sin(a);
    return `<i class="rim${len > 40 ? (Math.abs(Math.sin(a)) > .5 ? " side" : " long") : ""}" style="width:${len + .6}px;height:${DEEP}px;filter:brightness(${lit.toFixed(2)});transform:translate3d(${x1}px,${y1}px,${-DEEP / 2}px) rotateZ(${a}rad) rotateX(90deg)"></i>`;
  }).join("");
  const el = document.createElement("div"); el.className = `solid${x ? " x" : ""}`;
  el.innerHTML = rim + tapeHTML(front, `face${x ? " x" : ""}`) + tapeHTML(back, `face back${x ? " x" : ""}`);
  el.querySelectorAll(".tape").forEach((f) => makeReels(f, p));
  return el;
}
/* The same list of steps every time, so the browser can blend smoothly from one pose to the next. */
const pose = ({ x = 0, y = 0, s = 1, rx = 0, ry = 0, rz = 0 } = {}) => `translate(${x}px,${y}px) perspective(850px) translateZ(${-DEEP / 2}px) scale(${s}) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;

const part = (k, a, b) => { k = Math.max(0, Math.min(1, (k - a) / (b - a))); return k * k * k * (k * (k * 6 - 15) + 10); }, mix = (a, b, k) => a + (b - a) * k;
let count = 0;
/** One phone. A live one runs and answers taps, the others are pictures of a screen. */
function makePhone(host, live) {
  const S = { id: `p${count++}`, side: "A", pos: 0, on: false, rec: "idle", recPos: 0, prompt: 0, lang: "English", name: "Meera" };
  host.innerHTML = `<div class="phone"><div class="scr"></div><div class="island"></div></div>`;
  const phone = host.firstChild; let scr = phone.firstChild, reels, busy = 0, jump = null, at = "", timer, moves = [], skip = false;
  const $ = (s) => scr.querySelector(s), api = { S, rate: 1, x: false, onGo() {} };
  const draw = () => { scr.innerHTML = SCREENS[at][1](S); scr.querySelectorAll(".tape.lift").forEach((x) => makeReels(x)); const d = $(".deck .tape"); reels = d && makeReels(d, at === "record" ? S.recPos / 600 : S.pos / LEN); if (d) { d.classList.toggle("x", api.x); air(); } };
  const air = () => { const on = at === "record" ? S.rec === "on" : S.on; $(".air")?.classList.toggle("on", on); reels?.heads(on, !live); if (!live) reels?.draw(); };
  const tick = () => { const s = $("[data-said]"); if (!s) return; s.innerHTML = said(S); $("[data-now]").textContent = clock(S.pos); scr.querySelectorAll(".wave rect").forEach((r) => r.setAttribute("opacity", +r.dataset.t <= S.pos ? 1 : .35)); };
  const counter = (v) => { const t = String(Math.floor(v)).padStart(3, "0"); scr.querySelectorAll(".cnt b").forEach((b, i) => { if (b.textContent !== t[i]) b.textContent = t[i]; }); };
  const setKeys = () => { const k = $(".keys"); k.innerHTML = at === "record" ? recKeys(S) : playKeys(S, at === "end"); air(); };
  const play = (on) => { if (S.on !== on) click(); S.on = on; if ($(".keys")) setKeys(); };
  /* Motion that can be slowed down, and skipped with a tap. */
  const move = async (el, frames, ms, easing = "cubic-bezier(.3,.7,.3,1)") => { if (!el) return; const { offset, easing: _, ...end } = frames.at(-1); if (still || skip) { Object.assign(el.style, end); return; } const a = el.animate(frames, { duration: ms, easing, fill: "both" }); a.playbackRate = api.rate; moves.push(a); try { await a.finished; } catch { /* replaced */ } moves = moves.filter((m) => m !== a); Object.assign(el.style, end); a.cancel(); };
  /* The same, for motion drawn frame by frame. k runs from 0 to 1. */
  const tween = (ms, draw) => new Promise((done) => {
    if (still || skip) { draw(1); return done(); }
    let k = 0, last = performance.now(); const m = { finish() { k = 1; } }; moves.push(m);
    const f = (now) => { k = Math.min(1, k + Math.max(0, Math.min(50, now - last)) * api.rate / ms); last = now; draw(k); if (k < 1) requestAnimationFrame(f); else { moves = moves.filter((o) => o !== m); done(); } }; requestAnimationFrame(f);
  });
  /** Something that can move like a tape: the 3D model, or the simple one if the browser cannot draw it. */
  async function actor(el, front, back, parent) {
    const box = phone.getBoundingClientRect(), z = box.width / 410, b = el.getBoundingClientRect(), left = (b.left - box.left) / z - 10, top = (b.top - box.top) / z - 10;
    const put = (n, to, x, y) => { to.append(n); const o = to === phone ? { left: 0, top: 0 } : { left: (to.getBoundingClientRect().left - box.left) / z - 10, top: (to.getBoundingClientRect().top - box.top) / z - 10 }; n.style.left = `${x - o.left}px`; n.style.top = `${y - o.top}px`; };
    if (!api.x && await Tape3D.dress(el, front, back)) { const c = Tape3D.canvas(), me = Tape3D.owner = {}, mine = (f) => (...a) => { if (Tape3D.owner === me) f(...a); }; Tape3D.aim(left + 152, top + 97.2, z); Tape3D.set({}); put(c, parent, 0, 0); return { set: mine(Tape3D.set), into: mine((to) => put(c, to, 0, 0)), off: mine(() => c.remove()) }; }
    const s = solid(front, back, S.pos / LEN, api.x); s.style.transform = pose(); put(s, parent, left, top); return { set: (q) => { s.style.transform = pose(q); }, into: (to) => put(s, to, left, top), off: () => s.remove() };
  }
  const hold = (el, prop, v) => { if (el) el.style[prop] = v; };
  const OPEN = "perspective(700px) rotateX(-64deg)", SHUT = "perspective(700px) rotateX(0deg)";

  function go(to, keep) {
    clearTimeout(timer); jump = null; skip = false; busy++; if (live) phone.querySelectorAll(".gl,.solid").forEach((e) => e.remove()); if (live) [...phone.querySelectorAll(".scr")].forEach((e) => { if (e !== scr) e.remove(); });
    if (to === "sideb") { S.side = "B"; to = "listen"; }
    if (to === "review") { S.rec = "done"; S.recPos = 9; to = "record"; } else if (to === "record" && !keep) Object.assign(S, { rec: "idle", recPos: 0, ask: null });
    if (to !== "listen") S.on = false;
    S.leaving = false;
    if (to === "bonus") S.bonus = keep || null;
    at = to; draw(); api.onGo(to);
  }
  /** The tape leaves home, drops into the open player, the door shuts and the play key goes down. */
  async function load() {
    const mine = ++busy, home = $(".tape.lift"), old = scr; skip = still; S.side = "A"; S.pos = 0; S.on = false;
    const from = home.getBoundingClientRect(); at = "listen";
    scr = document.createElement("div"); scr.className = "scr"; scr.style.visibility = "hidden"; old.after(scr); draw(); api.onGo("listen");
    $(".pocket").classList.add("turning"); const now = scr, tape = $(".deck .tape"), lid = $(".lid"), dk = $(".deck"), low = $(".low"), to = tape.getBoundingClientRect(), z = phone.getBoundingClientRect().width / 410;
    const a = { x: (from.left + from.width / 2 - to.left - to.width / 2) / z, y: (from.top + from.height / 2 - to.top - to.height / 2) / z, s: from.width / to.width };
    const act = await actor(tape, label(), label(0, "B"), phone), quit = () => { act.off(); old.remove(); };
    if (mine !== busy) { quit(); if (now !== scr) now.remove(); return; }
    act.set({ ...a, pin: 0 }); home.style.visibility = "hidden"; hold(tape, "visibility", "hidden"); hold(lid, "transform", OPEN); hold(low, "opacity", 0); now.style.background = "none"; now.style.visibility = "";
    move(old, [{ opacity: 1 }, { opacity: 0 }], 420); move(now.firstElementChild, [{ opacity: 0 }, { opacity: 1 }], 400); hold(dk, "transform", "translateY(720px)");
    /* Up and towards you, then down behind the open door. */
    const up = { y: -138, s: .9, rx: -8, ry: 14, rz: -1.5 };
    await tween(760, (k) => { const e = part(k, 0, .72); hold(dk, "transform", `translateY(${720 * (1 - part(k, .2, 1))}px)`); act.set({ x: mix(a.x, 0, e), y: mix(a.y, up.y, e), s: mix(a.s, up.s, e), rx: up.rx * e, ry: up.ry * e, rz: up.rz * e, lift: e, pin: 0 }); });
    if (mine !== busy) return quit();
    hold(dk, "transform", ""); now.style.background = ""; old.remove(); act.into($(".pocket"));
    /* Straighten first, while it is still above the glass. */
    await tween(640, (k) => { const e = part(k, .12, .92), w = 1 - part(k, 0, .42); act.set({ y: mix(up.y, 0, e) + 3 * Math.sin(Math.PI * part(k, .84, 1)), s: mix(up.s, 1, e), rx: up.rx * w, ry: up.ry * w, rz: up.rz * w, lift: 1 - e }); });
    if (mine !== busy) return quit();
    hold(tape, "visibility", ""); act.off(); click(1);
    await move(lid, [{ transform: OPEN }, { transform: SHUT }], 280, "cubic-bezier(.5,0,.8,.6)"); if (mine !== busy) return; hold(lid, "transform", ""); click(1);
    await move(dk, [{ transform: "none" }, { transform: "translateY(3px)" }, { transform: "none" }], 130); if (mine !== busy) return;
    now.querySelector(".turning")?.classList.remove("turning"); hold(low, "opacity", ""); move(low, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], 320); play(true); skip = false;
  }
  /** The door opens, the tape rises clear of the glass, turns over, drops back behind the open door, and the door shuts. */
  async function flip() {
    if (scr.querySelector(".turning")) return;
    const mine = ++busy, was = jump ? jump.was : S.on; play(false); jump = null; skip = false;
    const tape = $(".deck .tape"), lid = $(".lid"), pocket = $(".pocket"), gone = () => mine !== busy; pocket.classList.add("turning"); click(1);
    const [act] = await Promise.all([actor(tape, label(0, S.side), label(0, S.side === "A" ? "B" : "A"), pocket), move(lid, [{ transform: SHUT }, { transform: OPEN }], 240, "ease-out")]);
    if (gone()) return act.off();
    hold(tape, "visibility", "hidden");
    /* One movement: it is still rising as it starts to turn, and still turning as it starts to fall. */
    await tween(1350, (k) => { const h = part(k, 0, .4) - part(k, .6, 1), e = part(k, .25, .75); act.set({ y: -142 * h, s: 1 - .16 * h, ry: 180 * e, rx: -6 * h, rz: 3 * Math.sin(2 * Math.PI * e) * h, lift: h }); });
    if (gone()) return act.off();
    S.side = S.side === "A" ? "B" : "A"; draw(); act.off(); click(1); api.onGo("listen");
    const l2 = $(".lid"); hold(l2, "transform", OPEN);
    await move(l2, [{ transform: OPEN }, { transform: SHUT }], 240, "cubic-bezier(.5,0,.8,.6)"); if (gone()) return;
    hold(l2, "transform", ""); click(1); play(was); skip = false;
  }
  function seek(p) { p = Math.max(0, Math.min(LEN - .05, p)); if (still) { S.pos = p; reels.p = p / LEN; reels.draw(); tick(); counter(p); return; } click(); jump = { from: S.pos, to: p, t: 0, was: jump ? jump.was : S.on }; S.on = false; air(); }
  function step(dt) {
    if (!reels) return; dt *= api.rate;
    reels.ease(dt);
    if (jump) {
      /* Fast wind: heads down, reels race. */
      jump.t += dt / .7; const k = Math.min(1, jump.t), e = k * k * (3 - 2 * k), dir = Math.sign(jump.to - jump.from) || 1;
      S.pos = jump.from + (jump.to - jump.from) * e; reels.turn(dt, dir * 16 * Math.sin(Math.PI * Math.min(.98, k + .02))); reels.p = S.pos / LEN; counter(S.pos);
      if (k === 1) { const was = jump.was; jump = null; tick(); if (was) play(true); else setKeys(); }
    } else if (S.on && at === "listen") {
      S.pos += dt; reels.turn(dt); reels.p = Math.min(1, S.pos / LEN); counter(S.pos); if ((step.n = (step.n || 0) + 1) % 8 === 0) tick();
      if (S.pos >= LEN) { S.pos = LEN; S.on = false; click(); go("end"); }
    } else if (at === "record" && S.rec === "on") {
      S.recPos += dt; reels.turn(dt); reels.p = S.recPos / 600; counter(S.recPos); const v = .35 + .3 * Math.abs(Math.sin(S.recPos * 5.3)) + .25 * Math.sin(S.recPos * 13) * Math.sin(S.recPos * 2.1);
      $("[data-needle]").setAttribute("transform", `rotate(${-50 + v * 95} 75 90)`); $("[data-left]").textContent = `${Math.ceil(28 - S.recPos)} seconds left`;
      if (S.recPos >= 28) { S.recPos = 28; stop(); }
    } else if (at === "record" && S.hearing > 0) { S.hearing -= dt; reels.turn(dt); if (S.hearing <= 0) { S.hearing = 0; setKeys(); } }
    reels.draw();
  }
  const stop = () => { click(); S.rec = "done"; setKeys(); $("[data-low]").innerHTML = recLow(S); };
  const KEYS = {
    play: () => at === "end" ? (S.pos = 0, go("listen"), S.pos = LEN, S.on = true, seek(0)) : play(!S.on),
    back: () => { if (at === "end") { S.pos = LEN; go("listen"); S.on = true; return seek(SEG[6].at); } const p = jump ? jump.to : S.pos, i = segAt(p); seek(p - SEG[i].at > 2.500 ? SEG[i].at : SEG[Math.max(0, i - 1)].at); },
    next: () => { const i = segAt(jump ? jump.to : S.pos); seek(i < SEG.length - 1 ? SEG[i + 1].at + .01 : LEN); },
    call: () => go("calling"),
    rec: () => { if (S.rec === "on") return stop(); click(); Object.assign(S, { rec: "on", recPos: 0, ask: null, hearing: 0 }); $("[data-low]").innerHTML = recLow(S); setKeys(); },
    stop, hear: () => { click(); S.hearing = S.recPos; $('[data-key="hear"]').classList.add("dn"); }, send: () => { click(); go("sent"); },
  };
  if (live) {
    host.addEventListener("pointerdown", (e) => { if (moves.length) { skip = true; moves.forEach((m) => m.finish()); e.preventDefault(); } }, true);
    host.addEventListener("click", (e) => {
      const b = e.target.closest("button"), t = e.target.closest(".deck .tape");
      if (!b) { if (t) api.see(!api.x); return; }
      const d = b.dataset;
      if (scr.querySelector(".turning") && !d.go) return;
      if (d.go) go(d.go === "record" ? (S.prompt = 0, "record") : d.go); else if ("load" in d) load(); else if (d.key) KEYS[d.key](); else if ("flip" in d) flip();
      else if ("seek" in d) { const r = b.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * LEN); }
      else if (d.record) { S.prompt = 1; go("record"); }
      else if (d.ask) { S.ask = S.ask === d.ask ? null : d.ask; $("[data-low]").innerHTML = recLow(S); }
      else if (d.bonus) { S.bonus = d.bonus; draw(); } else if (d.lang) { S.lang = d.lang; scr.querySelectorAll("[data-lang]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }
      else if (d.time) { const l = S.times || ["Evenings", "Weekends"]; S.times = l.includes(d.time) ? l.filter((x) => x !== d.time) : [...l, d.time]; b.setAttribute("aria-pressed", S.times.includes(d.time)); }
      else if ("notify" in d) { S.quiet = !S.quiet; b.setAttribute("aria-pressed", !S.quiet); b.querySelector(".sw").classList.toggle("on", !S.quiet); } else if ("leave" in d || "stay" in d) { S.leaving = "leave" in d; draw(); }
      else if (d.show) { S.show = +d.show; draw(); } else if ("free" in d) { S.free = !S.free; draw(); } else if (d.did) { S.did = { ...S.did, [d.did]: 1 }; draw(); }
      else if (d.hear) { S.hear = S.hear === d.hear ? null : d.hear; draw(); clearTimeout(timer); if (S.hear) timer = setTimeout(() => { S.hear = null; if (at === "question") draw(); }, 4000); }
      else if ("copy" in d) { navigator.clipboard?.writeText("SHARMA 12").then(() => { b.textContent = "Copied"; }, () => { b.textContent = "The code is SHARMA 12"; }); }
      else if ("ring" in d) { const f = b.previousElementSibling; if (!f.value.trim()) return f.focus(); b.textContent = `${f.value.trim()} is on the list`; f.value = ""; }
    });
    host.addEventListener("input", (e) => { if ("me" in e.target.dataset) { S.name = e.target.value; $("[data-name]").textContent = S.name.trim() || "You"; } });
    let last = 0; const loop = (now) => { step(Math.min(.05, (now - last) / 1000)); last = now; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  return Object.assign(api, { go, load, flip, seek, at: () => at, see(v) { api.x = v; $(".deck .tape")?.classList.toggle("x", v); api.onSee?.(v); } });
}

/* ---- the page ---- */
document.body.insertAdjacentHTML("afterbegin", DEFS);
const q1 = (s) => document.querySelector(s), stage = q1("#live"), fit = () => stage.style.setProperty("--z", Math.max(.55, Math.min(1, (innerWidth - 24) / 410, innerWidth > 900 ? (innerHeight - 50) / 864 : 1)).toFixed(3));
fit(); addEventListener("resize", fit);
const main = makePhone(stage, true); window.main = main;
const press = (id, v) => q1(id).setAttribute("aria-pressed", v);
main.onSee = (v) => press("#see", v);
main.onGo = (s) => { const n = s === "listen" && main.S.side === "B" ? "sideb" : s; try { history.replaceState(null, "", `#${n}`); } catch { /* sandboxed */ } };
q1("#slow").onclick = () => { main.rate = main.rate === 1 ? .25 : 1; press("#slow", main.rate !== 1); };
q1("#see").onclick = () => { if (!["listen", "record", "end"].includes(main.at())) main.go("listen"); main.see(!main.x); };
q1("#again").onclick = () => { main.go("home"); main.load(); };
const start = location.hash.slice(1); main.go(SCREENS[start] ? start : "home");

addEventListener("load", () => setTimeout(async () => { const t = document.createElement("div"); t.innerHTML = tapeHTML(label()); makeReels(t.firstChild); if (await Tape3D.dress(t.firstChild, label(), label(0, "B"))) { Tape3D.aim(195, 233, 1); Tape3D.set({ ry: 1 }); } }, 300));
const how = q1("#how"); how.innerHTML = tapeHTML(label(), "x"); const big = makeReels(how.firstChild, .3); big.heads(true, true);
how.firstChild.insertAdjacentHTML("beforeend", [["Left reel", 114, 40], ["Right reel", 228, 62], ["Guide roller", 34, 172], ["Felt pad", 171, 179], ["Head", 171, 232], ["Capstan", 270, 186], ["Rubber roller", 278, 228]].map(([t, x, y]) => `<span class="lab" style="left:${(x + 1) / 3.44}%;top:${y / 2.2}%">${t}</span>`).join(""));
let then = 0, dir = 1, seen = false; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(how); big.draw();
if (!still) requestAnimationFrame(function f(now) { const dt = Math.min(.05, (now - then) / 1000); then = now; if (seen) { big.p += dt / 60 * dir; if (big.p > .97) dir = -14; if (big.p < .03) dir = 1; big.turn(dt, dir); big.heads(dir > 0); big.ease(dt); big.draw(); } requestAnimationFrame(f); });

const grid = q1("#grid");
for (const [id, [name]] of Object.entries(SCREENS)) {
  const f = document.createElement("figure"); f.innerHTML = `<div class="fit" style="--z:.561" inert></div><button class="open" aria-label="Open ${name} in the big phone"></button><figcaption>${name}</figcaption>`; grid.append(f);
  const p = makePhone(f.firstChild, false);
  if (id === "listen") { p.S.pos = 17; p.S.on = true; } if (id === "sideb") { p.S.pos = 34; p.S.on = true; } if (id === "end") p.S.pos = LEN; if (id === "bonus") p.S.bonus = "the pickle"; if (id === "review" || id === "sent") p.S.ask = "ravi";
  const b = p.S.bonus; p.go(id); if (b) { p.S.bonus = b; p.go("bonus", b); }
  f.querySelector(".open").onclick = () => { if (id === "listen" || id === "sideb") Object.assign(main.S, { side: "A", pos: p.S.pos }); if (id === "end") main.S.pos = LEN; main.S.prompt = 0; main.go(id); if (id === "listen" || id === "sideb") main.S.on = false; stage.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" }); };
}
