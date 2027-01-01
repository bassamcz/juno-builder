// What the stage draws while the AI works: grey shapes where the parts will be. First a guess from the words of the
// request, then the real places, measured in the component itself.
export type Bone = { x: number; y: number; w: number; h: number; r: number; card?: string; line?: boolean };

// The first match wins, so the particular ones come before "form" and "list".
const KINDS: [RegExp, string][] = [
  [/\bhalf\b|\bhalves\b|\bsplit/i, "split"],
  [/\blanding|\bwebsite|\bhome ?page|\bhero\b|\bportfolio/i, "landing"],
  [/\bdashboard|\badmin\b/i, "board"],
  [/\b(log|sign)[ -]?(in|up|on)\b|\bregist|\bpassword/i, "login"],
  [/\bpric(e|es|ing)\b|\bplans?\b|\bbilling\b|\bsubscri/i, "price"],
  [/\bupload|\bdrop ?zone|\battach/i, "upload"],
  [/\bcalendar|\bdate ?picker|\bbooking/i, "calendar"],
  [/\bcharts?\b|\bgraphs?\b|\brevenue|\banalytics|\bstats?\b|\bstatistics|\bdonut|\bdial\b/i, "chart"],
  [/\btables?\b|\bspreadsheet/i, "table"],
  [/\bchat\b|\bmessages?\b|\bconversation/i, "chat"],
  [/\bplayer\b|\bmusic|\bsong|\bpodcast|\bvideo|\bgallery|\bproduct card|\brecipe/i, "media"],
  [/\bforms?\b|\bcheckout|\bpayment|\baddress|\bcontact|\bfeedback|\bsettings?\b|\bfields?\b|\bsurvey/i, "form"],
  [/\blists?\b|\bpeople|\bteam|\bmembers?\b|\bnotifications?|\binbox|\bmenu|\bsearch|\bto-?dos?\b|\btasks?\b|\borders?\b|\bfiles?\b|\bhistory|\bfeed\b|\bpicker/i, "list"],
];
export const kindOf = (ask: string) => KINDS.find(([re]) => re.test(ask))?.[1] ?? "card";
/** Where a component lives. A part has no screen of its own. */
export type Screen = "part" | "web" | "tablet" | "phone";
export const SIZES: Record<Exclude<Screen, "part">, [number, number]> = { web: [1280, 800], tablet: [820, 1180], phone: [390, 844] };
/** These are tall, with a photo across the top. */
const HELD = new Set(["login", "chat", "media", "calendar", "form", "upload"]);
/** What the switch in the question box says. A chat from before the switch has none. */
export type Place = "web" | "phone";
/** The device the words name, if any. */
export const named = (ask: string): Place | undefined => /\b(i?phone|mobile|ios|android)\b(?! ?(number|field|input|no\b))/i.test(ask) ? "phone" : /\b(ipad|tablet|desktop|web(site|page)?s?)\b|\bmac app/i.test(ask) ? "web" : undefined;
/** The likely screen, from the words of the request, until the AI has said it. */
export const screenFor = (ask: string): Screen => /\b(i?phone|mobile|ios|android)\b(?! ?(number|field|input|no\b))/i.test(ask) ? "phone" : /\b(ipad|tablet)\b/i.test(ask) ? "tablet"
  : /\b(web)?(page|site)s?\b|\b(big|wide|full|half)[ -](of the )?screen|\bweb\b|\bdesktop|\bwindow\b|\bmac app/i.test(ask) || kindOf(ask) in PAGES ? "web" : /\bapp\b/i.test(ask) || (HELD.has(kindOf(ask)) && !/\b(button|toggle|switch|slider|dial|knob|tabs?|tooltip|badge|input|field|menu|picker|tv|television|robot)\b/i.test(ask)) ? "phone" : "part";
/** A whole page, which nobody gets who chose the phone. */
export const isPage = (ask: string, place?: Place) => place !== "phone" && /web|tablet/.test(screenFor(ask));
/** The screen it opens on: a tall one becomes two halves on the web. */
export const opensOn = (ask: string, place?: Place): Screen => isPage(ask, place) ? screenFor(ask) : place === "web" && screenFor(ask) === "phone" ? "web" : "part";
/** How much room its shapes take without a background that fills the window, and the page when that is longer than its window. */
export const extent = (all: Bone[], long = 0, b = all.filter((x) => x.x > 0 || x.y > 0)): [number, number] | undefined => b.length ? [Math.round(Math.max(...b.map((x) => x.x + x.w)) - Math.min(...b.map((x) => x.x))), Math.round(Math.max(long, Math.max(...b.map((x) => x.y + x.h)) - Math.min(...b.map((x) => x.y))))] : undefined;
export const wantsDark = (ask: string) => /\bdark\b/i.test(ask) && !/\blight\b/i.test(ask);

/** Whole windows, edge to edge: x, y, width, height, radius. */
const PAGES: Record<string, (w: number, h: number) => number[][]> = {
  split: (w, h) => { const x = w * 0.75 - 180, y = h / 2 - 145; return [[0, 0, w / 2, h, 0], [x, y, 120, 18], [x, y + 50, 52, 9], [x, y + 68, 360, 44, 10], [x, y + 130, 76, 9], [x, y + 148, 360, 44, 10], [x, y + 216, 360, 44, 10]]; },
  landing: (w, h) => { const c = w / 2; return [[40, 30, 84, 16], [w - 330, 33, 56, 10], [w - 246, 33, 56, 10], [w - 150, 20, 110, 36, 10], [c - 270, h * 0.2, 540, 38, 10], [c - 190, h * 0.2 + 52, 380, 38, 10], [c - 210, h * 0.2 + 114, 420, 11], [c - 75, h * 0.2 + 150, 150, 44, 10], [w * 0.14, h * 0.2 + 236, w * 0.72, h * 0.8 - 236, 16]]; },
  board: (w, h) => [[24, 28, 96, 16], ...[0, 1, 2, 3, 4].map((i) => [24, 84 + i * 40, 130 - (i % 2) * 28, 12]), [220, 28, 180, 18], ...[0, 1, 2].map((i) => [220 + i * ((w - 244) / 3), 80, (w - 244) / 3 - 16, 104, 14]), [220, 208, w - 260, h - 360, 14], ...[0, 1, 2].map((i) => [220, h - 124 + i * 36, w - 260, 14])],
};

/** The likely shape of a request, in the middle of a stage of this size, with the measures of the kit. */
export function guess(ask: string, width: number, height: number, place?: Place): Bone[] {
  const whole = kindOf(ask) in PAGES && screenFor(ask) === "web" && place !== "phone" && width > 760 ? PAGES[kindOf(ask)](width, height) : undefined;
  if (whole) return whole.map(([x, y, w, h, r = 6]) => ({ x, y, w, h, r }));
  const kind = kindOf(ask), held = !isPage(ask, place) && screenFor(ask) !== "part", full = Math.min(held ? 392 : kind === "table" ? 600 : 440, held ? width : width - 48), pad = 20, inner = full - 2 * pad, out: Bone[] = [];
  let y = held ? 270 : pad;
  const put = (x: number, w: number, h: number, r = 5, dy = 0) => out.push({ x: pad + x * inner, y: y + dy, w: w * inner, h, r });
  const down = (h: number, gap = 16) => { y += h + gap; };
  const title = (w = 0.42) => { put(0, w, 16, 6, 4); down(24); };
  const field = (w: number) => { put(0, w, 9); down(9, 10); put(0, 1, 44, 10); down(44); };
  const tabs = () => { out.push({ x: pad, y, w: inner, h: 48, r: 12, card: "" }); put(0.013, 0.48, 40, 9, 4); put(0.64, 0.22, 10, 5, 19); down(48); };
  const button = () => { put(0, 1, 44, 10); down(44); };
  const number = () => { put(0, 0.3, 32, 9); put(0.34, 0.2, 10, 5, 18); down(34); };
  const row = (w: number) => { put(0, 36 / inner, 36, 18); put(48 / inner, w, 11, 5, 4); put(48 / inner, w * 0.65, 9, 5, 22); put(0.84, 0.16, 11, 5, 13); down(36); };
  ({
    login() { /\bsign[ -]?up|\bregist|\bcreate/i.test(ask) && /\b(log|sign)[ -]?in\b/i.test(ask) ? tabs() : title(0.3); field(0.14); field(0.22); button(); },
    price() { title(0.34); tabs(); number(); button(); },
    upload() { title(); put(0, 1, 132, 12); down(132); row(0.46); put(0, 1, 6, 3); down(6); },
    calendar() { title(0.46); for (let r = 0; r < 5; r++) { for (let d = 0; d < 7; d++) put(d / 7 + 0.012, 0.118, inner * 0.118, 9); down(inner * 0.118, 8); } y += 8; button(); },
    chart() { title(0.36); number(); [0.42, 0.6, 0.5, 0.78, 0.66, 0.92, 0.74].forEach((v, i) => put(i / 7 + 0.015, 0.113, 140 * v, 7, 140 * (1 - v))); down(140); },
    table() { title(0.24); for (let r = 0; r < 6; r++) { [[0, 0.26], [0.36, 0.18], [0.62, 0.14], [0.88, 0.12]].forEach(([x, w]) => put(x, w * (r % 2 ? 0.8 : 1), r ? 11 : 8)); down(11, 23); } },
    chat() { title(0.32); put(0, 0.62, 40, 14); down(40, 10); put(0.42, 0.58, 40, 14); down(40, 10); put(0, 0.72, 58, 14); down(58); put(0, 1, 44, 10); down(44); },
    media() { put(0, 1, inner * 0.625, 12); down(inner * 0.625); title(0.5); put(0, 0.34, 10); down(10); button(); },
    form() { title(0.4); field(0.2); field(0.28); field(0.16); button(); },
    list() { title(0.36); [0.4, 0.32, 0.46, 0.36].forEach(row); },
    card() { title(); put(0, 0.92, 10); down(10, 12); put(0, 0.7, 10); down(10, 22); button(); },
  } as Record<string, () => void>)[{ split: "login", landing: "card", board: "chart" }[kind] ?? kind]();
  if (held && place === "web" && width >= 800) { // the photo is the left half, the parts are the right one
    const w = Math.min(960, width - 64), h = 600, x0 = (width - w) / 2, y0 = (height - h) / 2, up = Math.max(36, (h - (y - 270)) / 2) - 270;
    return [{ x: x0, y: y0, w, h, r: 28, card: wantsDark(ask) ? "#161616" : "#ffffff", line: true }, { x: x0, y: y0, w: w / 2, h, r: 28 }, ...out.filter((b) => b.y + b.h + up < h - 20).map((b) => ({ ...b, x: x0 + w / 2 + 36 + (b.x - pad) * (w / 2 - 72) / inner, y: b.y + y0 + up, w: b.w * (w / 2 - 72) / inner }))];
  }
  if (held) { // a photo on top, the parts under it
    const h = Math.min(Math.max(y + 8, 480), height - 48), x0 = (width - full) / 2, y0 = (height - h) / 2, r = 32;
    return [{ x: x0, y: y0, w: full, h, r, card: wantsDark(ask) ? "#161616" : "#ffffff", line: true }, { x: x0, y: y0, w: full, h: 236, r }, ...out.filter((b) => b.y + b.h < h - 20).map((b) => ({ ...b, x: b.x + x0, y: b.y + y0 }))];
  }
  const tall = y - 16 + pad, x0 = (width - full) / 2, y0 = Math.max(24, (height - tall) / 2);
  return [{ x: x0, y: y0, w: full, h: tall, r: 14, card: wantsDark(ask) ? "#191919" : "#ffffff", line: true }, ...out.map((b) => ({ ...b, x: b.x + x0, y: b.y + y0 }))];
}

/** The places of everything a component shows. Also runs inside the frame, so it may use nothing from outside itself. */
export function measure(doc: Document): Bone[] {
  const win = doc.defaultView!, out: Bone[] = [];
  const add = (r: DOMRect, round: number, more = {}) => { if (out.length < 90 && r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < win.innerHeight) out.push({ x: r.left, y: r.top, w: r.width, h: r.height, r: Math.min(round, r.width / 2, r.height / 2), ...more }); };
  const clear = (c: string) => c === "transparent" || /[,/]\s*0(\.0+)?\)$/.test(c);
  /** A photo is often square itself and gets its corners from the box around it. */
  const clipped = (e: Element, r: DOMRect): number => { const p = e.parentElement, b = p?.getBoundingClientRect(); if (!p || !b || Math.abs(b.left - r.left) + Math.abs(b.top - r.top) + Math.abs(b.right - r.right) + Math.abs(b.bottom - r.bottom) > 4) return 0; const s = win.getComputedStyle(p); return (s.overflow !== "visible" && parseFloat(s.borderTopLeftRadius)) || clipped(p, r); };
  const walk = (el: Element) => {
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.textContent!.trim()) {
        const range = doc.createRange(); range.selectNodeContents(n);
        for (const r of range.getClientRects()) add(new DOMRect(r.left, r.top + r.height * 0.25, r.width, r.height * 0.5), 6);
      }
      if (n.nodeType !== 1) continue;
      const e = n as HTMLElement; if (/^(script|style|template|option)$/i.test(e.tagName) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const s = win.getComputedStyle(e), r = e.getBoundingClientRect(), round = /%/.test(s.borderTopLeftRadius) ? 999 : parseFloat(s.borderTopLeftRadius) || 0;
      const line = parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0 && !clear(s.borderTopColor), painted = !clear(s.backgroundColor) || s.backgroundImage !== "none";
      if (e.tagName === "IMG" && e.nextElementSibling && r.width * r.height > 0.6 * win.innerWidth * win.innerHeight) { add(r, round || clipped(e, r), { card: "#d0d0ce" }); continue; } // words lie on it, so they stay visible
      if (/^(svg|canvas|img|video)$/i.test(e.tagName)) { add(r, round || clipped(e, r) || (e.tagName === "svg" && Math.abs(r.width - r.height) < 4 ? 999 : 0)); continue; }
      if (s.backgroundImage !== "none" && r.width * r.height > 40000 && !e.querySelector("input,button")) { add(r, round); continue; }
      if (e.getAttribute("role") === "img") { add(new DOMRect(r.left, r.top + r.height * 0.14, r.width, r.height * 0.72), 9); continue; }
      if (e.matches("input,select,textarea,progress,[role=switch]") || (painted && (e.matches("button,a,[role=button]") || !e.childNodes.length))) { add(r, round); continue; }
      if (painted || line) add(r, round, { card: clear(s.backgroundColor) ? "" : s.backgroundColor, line });
      walk(e);
    }
  };
  walk(doc.body);
  return out;
}
