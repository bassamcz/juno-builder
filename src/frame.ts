// The component runs in a frame with no access to the page, the visitor's sign in or the network. What the frame runs is
// what the copy buttons give, so a component never works here and breaks at home.

import { photoUrl } from "./rules";
import { SPACE } from "./design";
import { measure, SIZES, type Screen } from "./sketch";

/** `kit` marks a version made from the kit, which brings its own phone, window and ground. */
export type Version = { name: string; html: string; background: string; screen?: Screen; kit?: boolean; full?: boolean; next?: string[] };
/** `full` is how chats from before the screens said it. */
export const screenOf = (v: Version): Screen => v.screen ?? (v.full ? "web" : "part");
export type Problem = { plain: string; fix: string };
export type Report = { problems: Problem[]; pressed: number; width: number; height: number };

const BASE = `*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
:where(.c :is(h1,h2,h3,h4,p,ul,ol,figure,fieldset)){margin:0;padding:0}
:where(.c :is(button,input,select,textarea)){font:inherit;color:inherit;letter-spacing:inherit}
:where(.c svg[viewBox="0 0 24 24"]:not([width])){flex:none;width:20px;height:20px}
:where(.c button){padding:0;border:0;background:none;cursor:pointer}`;

const dedent = (s: string) => {
  const lines = s.replace(/^\s*\n|\s+$/g, "").split("\n");
  const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^\s*/)![0].length));
  return lines.map((l) => l.slice(Number.isFinite(pad) ? pad : 0)).join("\n");
};

export function split(whole: string) {
  const css: string[] = [], js: string[] = [], kit = { css: "", js: "" };
  const html = whole.replace(/<(style|script) data-kit>([\s\S]*?)<\/\1>\n?/g, (_, tag, t) => (kit[tag === "style" ? "css" : "js"] = t.trim(), ""));
  const rest = html
    .replace(/ data-ground="[^"]*"/, "") // the page around it is painted from the version
    .replace(/src="photo:([\w-]+)"/g, (all, name) => photoUrl(name) ? `src="${photoUrl(name)}"` : all)
    .replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (_, t) => (css.push(dedent(t)), ""))
    .replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, (_, t) => (js.push(dedent(t).replace(/document\.currentScript\??\.closest\(/g, "document.querySelector(").replace(/document\.currentScript\??\.previousElementSibling/g, 'document.querySelector(".c")')), ""))
    .replace(/<[a-z][^>]*>/i, (tag) => /\bclass="([^"]* )?c[ "]/.test(tag) ? tag : /\bclass="/.test(tag) ? tag.replace('class="', 'class="c ') : tag.replace(/^<[\w-]+/, '$& class="c"')); // some models name the root themselves, and the kit and the sizes hang on "c"
  return { html: dedent(rest), css: css.join("\n\n"), js: js.join("\n\n"), kit: { css: `${BASE}\n${kit.css}`, js: kit.js } };
}

const FONTS = new URL("fonts/", location.href).href, FACES: [string, string, string, RegExp | null][] = [["Geist", "geist-latin-wght-normal", "100 900", null], ["Geist Mono", "geist-mono-latin-wght-normal", "100 900", /"Geist Mono"/],
  ["Instrument Serif", "instrument-serif-latin-400-normal", "400", /class="c [^"]*\bcalm\b|class="lead"/], ["Bricolage Grotesque", "bricolage-grotesque-latin", "200 800", /class="c [^"]*\bfun\b/], ["Oswald", "oswald-latin", "200 700", /class="c [^"]*\bfast\b/]]; // the last three only with the word of feeling on the root
const face = (html: string) => FACES.filter(([, , , when]) => !when || when.test(html)).map(([n, f, w]) => `@font-face{font-family:"${n}";src:url("${FONTS}${f}.woff2") format("woff2");font-weight:${w};font-display:swap}`).join("\n");
// The frame counts as another site, and not every server lends its fonts to one, so the frame gets them written into the page.
const lent = new Map<string, string>();
export const fonts = Promise.all(FACES.map(([, f]) => FONTS + f + ".woff2").map((url) => fetch(url).then((r) => r.ok ? r.blob() : Promise.reject()).then((b) => { const f = new FileReader(); return new Promise<void>((ok) => { f.onload = () => { lent.set(url, String(f.result)); ok(); }; f.onerror = () => ok(); f.readAsDataURL(b); }); }).catch(() => {})));

/** The page behind a component made from the kit: one of our photos, a colour or a gradient. */
export const groundOf = (html: string) => { const said = html.match(/ data-ground="([^"]*)"/)?.[1] ?? "", photo = photoUrl(said.replace(/^photo:/, "")); return photo ? `#cccccc url("${photo}") center/cover` : said && backdrop(said) !== "#ffffff" ? backdrop(said) : "#dcdcda"; };
/** A colour or a gradient, and nothing that could load a file or end the rule. */
export const backdrop = (s: unknown) => typeof s === "string" && s.length < 1500 && !/[;{}<>\\]|url|image|\/\*/i.test(s) && CSS.supports("background", s) ? s : "#ffffff";
export const isDark = (bg: string) => { const l = (bg.match(/#[0-9a-f]{6}/gi) ?? ["#ffffff"]).map((hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 10; }); return l.reduce((a, b) => a + b) / l.length < 128; };
const FULL = `body{display:block;padding:0;place-items:normal}
body>.c{width:100%;max-width:none;min-height:100vh;min-height:100dvh}`;
const body = (bg: string) => `:root{color-scheme:${isDark(bg) ? "dark" : "light"}}
body{margin:0;min-height:100vh;min-height:100dvh;padding:24px;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;background:${bg}}`;

const bareRoot = (html: string) => split(html).html.match(/<[a-z][^>]*>/i)?.[0] ?? "";
/** The whole component as one page that opens on its own. `head` is only for the frame. */
/** What the CSS tab adds for a component that owns the page around it. */
export const around = (v: Version) => v.kit ? `${face(v.html)}\n:root{color-scheme:${/<[a-z][^>]*class="[^"]*\bdark\b/i.test(bareRoot(v.html)) ? "dark" : "light"}}\nbody{background:${v.background}}` : (v.background.includes("gradient") ? `body{background:${v.background}}\n` : "") + (screenOf(v) !== "part" ? FULL + "\n" : "");

export function page(v: Version, head = "") {
  const { name, html, background } = v, p = split(html);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name.replace(/[<&]/g, "")}</title>
${head}<style>
${v.kit ? "" : body(background) + "\n"}${p.kit.css}
${v.kit ? around(v) + "\n" : ""}${p.css}
${!v.kit && screenOf(v) !== "part" ? FULL + "\n" : ""}</style>
</head>
<body>
${p.html}
${p.kit.js ? `<script>\n${p.kit.js}\n</script>\n` : ""}${p.js ? `<script>\n${p.js}\n</script>\n` : ""}</body>
</html>
`;
}

// Runs inside the frame, so it may use nothing from outside itself.
function watch(token: string, press: boolean, measure: (d: Document) => unknown, space: () => string[]) {
  const problems: { plain: string; fix: string }[] = [];
  const add = (plain: string, fix: string) => { if (problems.length < 10 && !problems.some((p) => p.fix === fix)) problems.push({ plain, fix }); };
  addEventListener("error", (e) => /-extension:/.test(e.filename) || /^ResizeObserver loop/.test(e.message) || add("a script error", `Script error: ${e.message || "a resource failed to load"}`));
  addEventListener("unhandledrejection", (e) => add("a script error", `Promise rejected: ${e.reason?.message ?? e.reason}`));
  addEventListener("securitypolicyviolation", (e) => /^photo/.test(e.blockedURI) || e.effectiveDirective === "font-src" || add("something that does not work on its own", e.effectiveDirective === "form-action" ? "A form was sent away from the page. Call preventDefault on submit." : `It tried to load ${e.blockedURI}. Nothing may be loaded from outside.`));
  document.addEventListener("click", (e) => { if ((e.target as Element).closest?.("a[href]")) e.preventDefault(); }); // a link would open a page inside the frame
  for (const f of ["alert", "confirm", "prompt"] as const) (window as any)[f] = () => add("a browser pop up", `${f}() is not allowed. Show the message inside the component.`);
  Object.defineProperty(SVGElement.prototype, "hidden", { configurable: true, get() { return this.hasAttribute("hidden"); },
    set(v) { this.toggleAttribute("hidden", Boolean(v)); add("two icons showing at once", "svg.hidden does nothing in browsers, because SVG has no hidden property. Switch the icon with a class or an aria attribute on its button."); } });
  if (!press) { // on the page: says where its parts are, so the shape on the stage can match
    const tell = () => { // measured where everything stands once it has come in, before anything is painted
      const moving = document.getAnimations().map((a) => ({ a, at: a.currentTime, end: Number(a.effect?.getComputedTiming().endTime) })).filter((m) => m.a.playState === "running" && Number.isFinite(m.end));
      moving.forEach((m) => { m.a.currentTime = m.end - 0.01; }); const long = document.documentElement.scrollHeight, bones = measure(document); moving.forEach((m) => { m.a.currentTime = m.at; });
      parent.postMessage({ juno: token, bones, long: long > innerHeight ? long : 0 }, "*"); };
    addEventListener("resize", () => tell());
    addEventListener("load", () => setTimeout(tell, 60));
    addEventListener("message", (e) => { if (e.source === parent && e.data?.juno === token && e.data.ask === "bones") tell(); });
    return;
  }

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const vis = (el: Element) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && (el as any).checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  const text = (el: Element) => ((el as HTMLElement).innerText ?? "").trim();
  const called = (el: Element) => `<${el.tagName.toLowerCase()}> "${(el.getAttribute("aria-label") || text(el) || (el as HTMLInputElement).name || el.className || "").toString().replace(/\s+/g, " ").slice(0, 40)}"`;
  const dot = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const seen = new Map<string, number[]>();
  const rgba = (c: string) => { let v = seen.get(c); if (!v) { dot.clearRect(0, 0, 1, 1); dot.fillStyle = c; dot.fillRect(0, 0, 1, 1); v = [...dot.getImageData(0, 0, 1, 1).data]; v[3] /= 255; seen.set(c, v); } return v; };
  const over = (a: number[], b: number[]) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const light = (c: number[]) => [0.2126, 0.7152, 0.0722].reduce((s, w, i) => { const v = c[i] / 255; return s + w * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);

  const made = () => document.querySelector(".c.phone,.c.window,.c.part");
  function contrast() {
    const see = document.createElement("style"); see.textContent = "*{pointer-events:auto!important}"; document.head.append(see); // so pills drawn behind text are found
    for (const el of document.body.querySelectorAll<HTMLElement>("*")) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) || !vis(el) || el.closest("svg,script,style,.clock,:disabled,[aria-disabled=true]")) continue;
      const r = el.getBoundingClientRect(), stack = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2), at = stack.indexOf(el);
      if (at < 0) continue;
      const under: number[][] = []; let skip = false;
      for (const b of stack.slice(at)) {
        const s = getComputedStyle(b);
        if ((s.backgroundImage !== "none" && !b.matches(".btn")) || b.matches(".book:has(img)") || /^(IMG|CANVAS|VIDEO)$/i.test(b.tagName)) { skip = true; break; }
        const c = rgba(s.backgroundColor); under.push(c); if (c[3] > 0.99) break;
      }
      if (skip) { // on a photo of a header only light words can be read, and only what the kit shades
        const c = rgba(getComputedStyle(el).color); if (el.closest(".cover:not(:has(>.map))") && !el.closest(".card,.tray,.input,.btn,.chip") && light(c) * c[3] < 0.45) add("text that is hard to read", `${called(el)} is dark on a photo. Words on a photo are white and stand in .words, or put them under the photo.`);
        continue;
      }
      const s = getComputedStyle(el), bg = under.reverse().reduce((b, a) => over(a, b), [255, 255, 255, 1]), ink = over(rgba(s.color), bg);
      const [hi, lo] = [light(bg), light(ink)].sort((a, b) => b - a), ratio = (hi + 0.05) / (lo + 0.05), size = parseFloat(s.fontSize), big = size >= 24 || (size >= 18.6 && Number(s.fontWeight) >= 700);
      if (ratio < (big ? 2.9 : 4.3)) add("text that is hard to read", `${called(el)} has a contrast of ${ratio.toFixed(1)}. Text needs ${big ? 3 : 4.5}.`);
    }
    see.remove();
  }

  function look(when: string) {
    for (const el of document.querySelectorAll("[hidden]")) if (getComputedStyle(el).display !== "none") add("something showing that should be hidden", `${when}, ${called(el)} has the hidden attribute but still shows.`);
    for (const b of document.querySelectorAll("button,[role=button]")) {
      if (!vis(b)) continue;
      if (!text(b) && [...b.querySelectorAll("svg")].filter(vis).length > 1) add("two icons showing at once", `${when}, ${called(b)} shows more than one icon at the same time. Show only the one that fits its state.`);
    }
  }

  const lines = (n: Node) => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()]; };
  const nodes = (el: Element) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), l: Text[] = []; while (w.nextNode()) if (w.currentNode.textContent!.trim() && !w.currentNode.parentElement!.closest("script,style,svg,textarea,select")) l.push(w.currentNode as Text); return l; };
  /** Words cut off by their own box, a box that shows none of its words, and words stuck to their neighbour. */
  function words() {
    const out = new Map<string, [string, string]>();
    const scrolls = (el: Element) => { const s = getComputedStyle(el); return /auto|scroll/.test(s.overflowX + s.overflowY) && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1); }; // what is further down is a scroll away, not lost
    const clips = (el: Element) => { const s = getComputedStyle(el); return { x: /hidden|clip/.test(s.overflowX) && s.textOverflow !== "ellipsis", y: /hidden|clip/.test(s.overflowY) && !s.webkitLineClamp?.match(/\d/) }; };
    for (const el of document.body.querySelectorAll("*")) {
      const c = clips(el); if ((!c.x && !c.y) || !vis(el)) continue;
      const b = el.getBoundingClientRect(), s = getComputedStyle(el); let whole = 0, cut = "", low = "", lost = "", any = "";
      for (const n of nodes(el)) {
        if (made() && n.parentElement!.closest(".work,.book")) continue; // the button is showing its ring or its tick, and a small book has no room for its title
        let up = n.parentElement!; while (up !== el && !clips(up).x && !clips(up).y && !scrolls(up)) up = up.parentElement!;
        if (up !== el) { whole++; continue; } // a closer box answers for these
        any ||= n.textContent!.trim();
        let slid = false; for (let e = n.parentElement!; e !== el; e = e.parentElement!) slid ||= getComputedStyle(e).transform !== "none"; // a carousel or a ticker hides words on purpose
        if (!vis(n.parentElement!) || rgba(getComputedStyle(n.parentElement!).color)[3] < 0.05) continue;
        for (const r of lines(n)) {
          const v = r.height * 0.24, x = [r.left + 1.5, r.right - 1.5], y = [r.top + v, r.bottom - v];
          if ((c.x && (x[1] <= b.left || x[0] >= b.right)) || (c.y && (y[1] <= b.top || y[0] >= b.bottom))) { if (c.y && (y[0] >= b.bottom || made() && el.matches(".cover") && y[1] <= b.top) && !slid && s.maxHeight === "none" && s.maskImage === "none") lost ||= n.textContent!.trim().slice(0, 30); continue; }
          if ((c.x && (x[0] < b.left - 0.5 || x[1] > b.right + 0.5)) || (c.y && (y[0] < b.top - 0.5 || y[1] > b.bottom + 0.5))) { cut ||= n.textContent!.trim().slice(0, 30); if (c.y && (y[0] < b.top - 0.5 || y[1] > b.bottom + 0.5) && s.maskImage === "none") low ||= cut; } else whole++;
        }
      }
      if (cut && (low || !whole || b.width < 200)) out.set("cut " + called(el), ["text that is cut off", `"${low || cut}" is cut off by ${called(el)}, which is ${Math.round(b.width)} by ${Math.round(b.height)} px and hides what sticks out. Let the box grow with its text.`]);
      else if (lost && whole > 1) out.set("lost " + called(el), ["text that is cut off", `"${lost}" does not fit in ${called(el)} and is hidden beyond its edge. Remove its height, aspect-ratio and overflow hidden, so it grows with its content.`]);
      else if (any && !whole && !cut && !(made() && el.matches(".cover")) && !el.matches(".count:not(.on)")) out.set("none " + called(el), ["an empty spot where text should be", `${called(el)} holds "${any.slice(0, 30)}" but none of it can be seen: it is moved out of its box or see through. Text must be visible once the motion has ended.`]);
    }
    const all = nodes(document.body).filter((n) => vis(n.parentElement!));
    if (made()) for (const f of document.querySelectorAll("input:not([type=checkbox],[type=radio],[type=range],[type=file]),select")) { const a = f.getBoundingClientRect(); // a button inside a field stands in the middle of it
      for (const b of f.parentElement!.querySelectorAll("button")) { const r = b.getBoundingClientRect(); if (vis(f) && vis(b) && r.left > a.left && r.right <= a.right + 2 && r.top < a.bottom - 4 && r.bottom > a.top + 4 && (r.top < a.top - 1 || r.bottom > a.bottom + 1)) out.set("hangs " + called(b), ["a button hanging out of its field", `${called(b)} stands inside the field but sticks out of it. Put only the input and the button in <div class="with-icon">, and the label above that div.`]); } }
    const page = made() && document.querySelector(".c.window"), edge = page && page.getBoundingClientRect();
    if (edge) for (const n of all) { // a page has margins, only a row that moves sideways may touch its sides
      let up = n.parentElement!, loose = false; while (up !== page && page.contains(up)) { const s = getComputedStyle(up); loose ||= s.transform !== "none" || s.overflowX !== "visible" || /absolute|fixed/.test(s.position); up = up.parentElement!; }
      if (loose) continue;
      const off = lines(n).find((r) => r.width > 1 && (r.right > edge.right + 1 || r.left < edge.left + 6));
      if (off) { out.set("side", ["text that touches the side", `"${n.textContent!.trim().slice(0, 30)}" ${off.right > edge.right + 1 ? "runs off the side of the page" : "stands against the side of the page"}. Put what is under the photo in <main class="main">, which has the margins, and let every row shrink or wrap on a 390 px phone.`]); break; }
    }
    for (const n of all) { const t = n.data.trim(), rows = new Set(lines(n).map((r) => Math.round(r.top))).size; if (rows > 2 && t.length / rows < 5) out.set("thin " + t, ["a column that is too narrow", `"${t.slice(0, 30)}" is broken into ${rows} lines, a few letters each. Its column has no room: make the other columns narrower or leave one out.`]); }
    if (made()) for (const b of document.querySelectorAll(".btn")) { const up = b.parentElement!, s = getComputedStyle(up), by = b.getBoundingClientRect().right - up.getBoundingClientRect().right + parseFloat(s.paddingRight); if (vis(b) && by > 3 && !/absolute|fixed/.test(getComputedStyle(b).position)) out.set("out " + called(b), ["a button wider than its place", `${called(b)} sticks ${Math.round(by)} px out of the box it is in. Give it fewer words.`]); }
    all.slice(1).forEach((n, i) => {
      const p = all[i], a = lines(p).at(-1), b = lines(n)[0]; if (!a || !b || /\s$/.test(p.data) || !/^[a-z]{3}/i.test(n.data) || !/[a-z\d]$/i.test(p.data)) return;
      const gap = b.left - a.right, size = (t: Text) => parseFloat(getComputedStyle(t.parentElement!).fontSize);
      if (gap > -2 && gap < 4 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4 && Math.abs(size(p) - size(n)) >= 2) out.set("near " + n.data, ["text too close together", `"${p.data.trim().slice(-20)}" and "${n.data.trim().slice(0, 20)}" are ${Math.round(gap)} px apart. Leave at least 8.`]);
    });
    return out;
  }
  /** Something small laid over words, and little shapes that belong to nothing. */
  function layers() {
    const see = document.createElement("style"); see.textContent = "*{pointer-events:auto!important}"; document.head.append(see);
    const words = nodes(document.body).filter((n) => vis(n.parentElement!)), paint = (e: Element) => rgba(getComputedStyle(e).backgroundColor)[3] > 0.5;
    for (const n of words) for (const r of lines(n)) for (const at of [0.1, 0.5, 0.9]) {
      const el = n.parentElement!, x = r.left + r.width * at, y = r.top + r.height / 2, stack = document.elementsFromPoint(x, y);
      const on = stack.slice(0, Math.max(0, stack.indexOf(el))).find((b) => !el.contains(b) && !b.contains(el) && vis(b) && !b.matches("input[type=range]") && b.getBoundingClientRect().height < 64 && !b.closest("dialog,[role=dialog],[role=menu],[role=listbox],[role=tooltip],[role=status],[role=alert]")
        && (paint(b) || [...b.childNodes].some((t) => t.nodeType === 3 && t.textContent!.trim() && lines(t).some((q) => x > q.left && x < q.right && y > q.top && y < q.bottom))));
      if (on) add("something lying on top of text", `${called(on)} covers "${n.data.trim().slice(0, 30)}". Take it out of position absolute and give it its own place in the row, or its own row.`);
    }
    see.remove();
    const all = [...document.body.querySelectorAll("*")].filter((e) => !e.closest("script,style") && vis(e));
    const solid = [...words.flatMap(lines), ...all.filter((e) => paint(e) || e.matches("svg,img,canvas,input,textarea,select,button")).map((e) => e.getBoundingClientRect())];
    for (const e of all) {
      const r = e.getBoundingClientRect(); if (r.width > 16 || r.height > 16 || e.childNodes.length || !paint(e) || e.closest("svg,button,a,label,li,input,[role]")) continue;
      let up = e.parentElement; while (up && up !== document.body && !paint(up)) up = up.parentElement;
      if (up && up !== document.body) continue; // it sits on something
      const near = Math.min(...solid.map((q) => q.left === r.left && q.top === r.top ? Infinity : Math.max(q.left - r.right, r.left - q.right, q.top - r.bottom, r.top - q.bottom, 0)));
      if (near > 24) add("a loose dot", `${called(e)} is a small shape of ${Math.round(r.width)} by ${Math.round(r.height)} px that floats on its own, ${near === Infinity ? "with nothing" : `${Math.round(near)} px from anything`} near it. Remove it, or put it where it belongs.`);
    }
  }
  /** A backdrop drawn in a box around the card stops short of the page. */
  function backdrops() {
    if (made()) return; // the kit has trays and cards on purpose
    if (parseFloat(getComputedStyle(document.querySelector(".c") ?? document.body).minHeight) >= innerHeight) return; // a whole page paints its own areas
    for (const card of document.querySelectorAll(".card")) for (let up = card.parentElement; up && up !== document.body; up = up.parentElement) {
      const s = getComputedStyle(up), r = up.getBoundingClientRect(), painted = [s, getComputedStyle(up, "::before"), getComputedStyle(up, "::after")].some((x) => x.backgroundImage !== "none") || rgba(s.backgroundColor)[3] > 0;
      if (painted && vis(up)) return add("a background that stops short of the page", `The background is drawn in ${called(up).split(" ")[0]} around the card, ${Math.round(r.width)} by ${Math.round(r.height)} px, so it ends in the middle of the page. Remove that box and pass its gradient or colour as "background" to show_component, which fills the whole page.`);
    }
  }
  /** Looks twice when something seems wrong, so motion that is still running is not blamed. */
  async function read(when: string) {
    const first = words(); if (!first.size) return;
    await wait(700);
    const still = words();
    for (const [k, [plain, fix]] of still) if (first.has(k)) add(plain, `${when}: ${fix}`);
  }

  /** Distances, as the kit measures them. Only of what stands still with nothing open over it. */
  async function spacing(when: string) {
    if (!made() || document.querySelector(".sheet.on,.drawer.on,.menu,.page.on")) return;
    const first = space(); if (!first.length) return;
    await wait(800);
    const still = space().filter((l) => first.includes(l)); if (still.length) add("uneven spacing", `${when}, distances: ${still.join("; ")}.`);
  }

  async function run() {
    await wait(450);
    const root = document.body, all = [...root.querySelectorAll<HTMLElement>("button,a[href],input,select,textarea,[role=button],[role=switch],[role=tab],[role=checkbox],[role=radio],[role=option],[role=menuitem]")];
    const size = [...root.children].filter((e) => !/^(STYLE|SCRIPT)$/.test(e.tagName)).map((e) => e.getBoundingClientRect());
    const box = { width: Math.round(Math.max(0, ...size.map((r) => r.width))), height: Math.round(size.reduce((s, r) => s + r.height, 0)) };
    if (!document.hidden) { // a hidden tab draws nothing, so there is nothing to look at
      if (!text(root) && !root.querySelector("svg,canvas,input,button")) add("an empty result", "Nothing visible was drawn.");
      if (document.documentElement.scrollWidth > innerWidth + 1) {
        const wide = [...root.querySelectorAll("*")].filter((e) => vis(e) && e.getBoundingClientRect().right > innerWidth + 1)[0];
        add(innerWidth > 700 ? "a part that is too wide" : "a part that is too wide for a phone", `At ${innerWidth} px wide the page scrolls sideways${wide ? `, because of ${called(wide)}` : ""}.`);
      }
      look("At rest"); await read("At rest"); await spacing("At rest");
      const odd = text(made() ?? root).match(/.{0,18}(\bNaN\b|\bundefined\b|\[object ).{0,12}/); if (odd) add("a broken value on screen", `It shows "${odd[0].trim()}".`);
      for (const a of document.getAnimations()) {
        const t = (a.effect as KeyframeEffect)?.target as Element | null;
        if (t && a.effect!.getTiming().iterations === Infinity && t.closest("button,[role=button]") && vis(t)) add("a loading spinner running at rest", `${called(t.closest("button,[role=button]")!)} has something spinning before anyone pressed it. Hide it until it loads.`);
      }
      for (const el of all) {
        if (!vis(el)) continue;
        const kind = (el as HTMLInputElement).type, small = el.getBoundingClientRect();
        const name = el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.title || text(el) || el.querySelector("svg title,img[alt]") || ("labels" in el && (el as HTMLInputElement).labels?.length);
        if (!name) add("a control without a name", `${called(el)} has no label. Add a visible label or an aria-label.`);
        if (el.tagName !== "A" && !/^(checkbox|radio|range|color|hidden|file)$/.test(kind) && small.height < 32) add("a button too small for a thumb", `${called(el)} is ${Math.round(small.height)} px tall. Make it at least 40.`);
        if (el.scrollWidth > el.clientWidth + 2 && el.matches("button") && getComputedStyle(el).textOverflow !== "ellipsis") add("a label that does not fit", `The label of ${called(el)} is wider than its button.`);
      }
      contrast(); backdrops(); layers();
      if (made()?.matches(".window")) for (const el of root.querySelectorAll(".cover")) {
        const r = el.getBoundingClientRect(), n = el.nextElementSibling?.getBoundingClientRect(), p = el.parentElement!.getBoundingClientRect();
        if (n && n.left >= r.right - 2 && n.top < r.bottom && r.height > p.height * .6 && p.bottom - r.bottom > 6) add("a photo that stops too early", `The photo ${called(el)} ends ${Math.round(p.bottom - r.bottom)} px above the bottom of its side. Beside other content on a wide screen it needs no height of its own: give it height:auto and align-self:stretch.`);
      }
      if (made()) for (const el of root.querySelectorAll("*")) if (el.scrollWidth > 40 && el.clientWidth < Math.min(90, el.scrollWidth * 0.55) && getComputedStyle(el).textOverflow === "ellipsis" && vis(el) && text(el)) { add("words cut to almost nothing", `Of "${text(el).slice(0, 30)}" only ${el.clientWidth} of ${el.scrollWidth} px can be read at ${innerWidth} px wide. Give the words the free width: fewer columns, or no fixed ones.`); break; }
      const tag = made() && (made() as HTMLElement).innerText.match(/<\/?[a-z][a-z0-9]*[^<>]{0,60}>/i)?.[0];
      if (tag) add("code showing as text", `"${tag}" can be read on the page. Set words with textContent or kit.roll, without tags in them.`);
      if (made()) for (const el of root.querySelectorAll(".bars")) if (vis(el) && !el.querySelector(":scope>.tip")) add("a chart with nothing in it", "The .bars box shows no bars, because it was filled by hand. Let the kit draw them: const b = kit.bars(el, { values: [120, 90, 160], labels: [\"Mon\", \"Tue\", \"Wed\"], show: (v) => \"€\" + v }).");
      if (made()) for (const el of root.querySelectorAll(".round,.row")) {
        if (!vis(el)) continue; const r = el.getBoundingClientRect(), kids = [...el.children].filter(vis).length;
        if (el.matches(".round") && Math.abs(r.width - r.height) > 3) add("a round button that is not round", `${called(el)} is ${Math.round(r.width)} by ${Math.round(r.height)} px. A .round keeps the same width and height: take away what stretches it.`);
        if (el.matches(".row") && kids > 3 && getComputedStyle(el).gridTemplateColumns.split(" ").length < kids) add("a row that breaks into two lines", `The row ${called(el)} has ${kids} children and room for three. Put the last ones together in one <span class="line">.`);
      }
      if (made()) for (const el of root.querySelectorAll("*")) { // a box drawn with a dashed line gets no padding from the kit
        const s = getComputedStyle(el), r = el.getBoundingClientRect(), in_ = [...el.children].filter(vis).map((c) => c.getBoundingClientRect()); if (!/dashed|dotted/.test(s.borderTopStyle) || !in_.length || r.height < 90) continue;
        const tight = Math.round(Math.min(Math.min(...in_.map((c) => c.top)) - r.top, r.bottom - Math.max(...in_.map((c) => c.bottom)))); if (tight < 14) add("words tight against the edge", `Inside ${called(el)} only ${tight} px are left between its line and what is in it. Give it a padding of 24px.`);
      }
      for (const b of root.querySelectorAll("button")) {
        const field = /password/i.test(b.getAttribute("aria-label") ?? "") && !text(b) && b.parentElement!.querySelector("input"); if (!field || !vis(b) || !vis(field)) continue;
        const f = field.getBoundingClientRect(), r = b.getBoundingClientRect(), y = r.top + r.height / 2;
        if (y < f.top || y > f.bottom || r.right > f.right + 2) add("a show button outside its field", `${called(b)} is not inside the password field. Wrap both in <span class="with-icon">, as in the kit.`);
      }
    }
    // Press everything, then fill in and send every form.
    if (innerWidth > 700) { // the second look at a whole page, at the size it is made for
      for (let el = made() ? null : root.querySelector(".c"); el; ) {
        const s = getComputedStyle(el), r = el.getBoundingClientRect(), kids = [...el.children].filter((k) => !/^(STYLE|SCRIPT)$/.test(k.tagName) && vis(k));
        if ((parseFloat(s.borderLeftWidth) > 0 || rgba(s.backgroundColor)[3] > 0 || s.boxShadow !== "none") && r.width > 560 && (r.width < innerWidth * 0.95 || r.height < innerHeight * 0.9)) { add("a page squeezed into a box", `They asked for a page, but ${called(el).split(" ")[0]} holds all of it in a box of ${Math.round(r.width)} by ${Math.round(r.height)} px in a window of ${innerWidth} by ${innerHeight}. Remove the box: no max-width, border, radius or shadow around the whole. Its areas fill the window, 100% wide and 100dvh tall.`); break; }
        el = kids.length === 1 ? kids[0] : null;
      }
      return parent.postMessage({ juno: token, problems, pressed: 0, ...box }, "*");
    }
    let pressed = 0, asked = false; // choosing a file opens the computer's own window, which counts as an answer
    document.addEventListener("click", (e) => { if ((e.target as Element).matches?.("input[type=file]")) { asked = true; e.preventDefault(); } }, true);
    const state = () => root.innerHTML + [...root.querySelectorAll("input,textarea,select")].map((i: any) => i.value + i.checked + i.type).join() + scrollY;
    const done = (el: Element) => ["aria-selected", "aria-pressed", "aria-checked", "aria-current"].some((k) => /^(true|page|step)$/.test(el.getAttribute(k) ?? "")) || (el as HTMLInputElement).checked;
    for (const el of all) {
      if (pressed >= 10 || performance.now() > 9000) break; // a slow computer is not a broken script
      const type = (el as HTMLInputElement).type;
      if (!el.isConnected || !vis(el) || el.matches(":disabled,[aria-disabled=true],a,select,textarea") || (el.matches("input") && !/^(checkbox|radio|button)$/.test(type)) || (type === "submit" && el.closest("form"))) continue;
      const was = done(el), before = state(), focus = document.activeElement;
      asked = false; let moved = false; const start = () => { moved = true; }; addEventListener("transitionrun", start, true); addEventListener("animationstart", start, true);
      const name = called(el);
      el.click(); pressed++;
      await wait(260);
      removeEventListener("transitionrun", start, true); removeEventListener("animationstart", start, true);
      if (!was && !moved && !asked && state() === before && document.activeElement === focus && !document.getAnimations().length) add("a button that does nothing", `Pressing ${name} changes nothing anyone can see. Make it do its job, or remove it.`);
      if (!document.hidden) { look(`After pressing ${name}`); await read(`After pressing ${name}`); }
    }
    for (const form of document.forms) {
      if (!vis(form)) continue; // the form of a tab nobody can see
      form.requestSubmit(); await wait(80);
      if (form.closest(".sheet,.drawer") && !form.closest(".on")) { pressed++; continue; } // it closed its sheet, which is an answer
      for (const i of form.querySelectorAll<HTMLInputElement>("input,textarea,select")) {
        if (/^(checkbox|radio)$/.test(i.type)) { if (!i.checked) i.click(); continue; }
        if (/^(hidden|file|submit|button|range|color)$/.test(i.type)) continue;
        i.value = i.matches("select") ? [...(i as unknown as HTMLSelectElement).options].findLast((o) => o.value)?.value ?? "" : { email: "ana@northwind.co", password: "Harbour-42-lane", tel: "+420 601 234 567", number: "12", date: "2027-03-14", url: "https://northwind.co" }[i.type] ?? (i.labels?.[0]?.textContent + i.placeholder).match(/\b[A-Z]{4,}\b/)?.[0] ?? "Northwind"; // "Type DELETE to confirm"
        i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true }));
      }
      (document.activeElement as HTMLElement | null)?.blur(); const before = state(); form.requestSubmit(); await wait(200); pressed++;
      if (state() === before && form.checkValidity() && !form.contains(document.activeElement) /* a form that points at the wrong field did answer */ && !document.querySelector(".work,[aria-busy=true]") && ![...document.querySelectorAll(".error,[role=alert]")].some((e) => vis(e) && text(e))) add("a form that does nothing", "Sending the filled in form changes nothing. Show loading, then the done state.");
      if (!document.hidden) { look("After sending the form"); await read("After sending the form"); }
    }
    if (!document.hidden && !problems.length) await spacing("After its buttons were pressed");
    parent.postMessage({ juno: token, problems, pressed, ...box }, "*");
  }
  addEventListener("load", () => run().catch((e) => { add("a script error", `The check stopped: ${e.message}`); parent.postMessage({ juno: token, problems, pressed: 0, width: 0, height: 0 }, "*"); }));
}

const CSP = () => `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob: ${new URL("photos/", location.href.split("#")[0]).href}; font-src data:; form-action 'none'">
<style>html{scrollbar-width:none}</style>
`;
export const live = (v: Version, token = "", press = false) => [...lent].reduce((all, [url, data]) => all.replaceAll(url, data), page(v, `${CSP()}<script>(${watch})(${JSON.stringify(token)},${press},${measure},()=>${SPACE.replace(/;$/, "")})</script>\n`));

/** Runs the component at phone size, presses everything and says what is wrong. A page is also seen at the size it is made for. */
export async function check(v: Version, signal: AbortSignal): Promise<Report> {
  const screen = screenOf(v), [phone, wide] = await Promise.all([run(v, signal, SIZES.phone), v.kit && screen === "part" ? run(v, signal, [760, 900]) : (screen === "web" || screen === "tablet") && run(v, signal, SIZES[screen])]); // the phone also as people see it here, standing on its ground
  if (wide) phone.problems.push(...wide.problems.filter((l) => !phone.problems.some((p) => p.plain === l.plain)));
  return phone;
}
function run(v: Version, signal: AbortSignal, [width, height]: [number, number]): Promise<Report> {
  return new Promise((resolve, reject) => {
    const token = crypto.randomUUID(), f = document.createElement("iframe");
    const end = (r: Report | null) => { removeEventListener("message", hear); signal.removeEventListener("abort", stop); clearTimeout(timer); f.remove(); r ? resolve(r) : reject(signal.reason); };
    const hear = (e: MessageEvent) => { if (e.source === f.contentWindow && e.data?.juno === token) end(e.data); };
    const stop = () => end(null);
    const timer = setTimeout(() => end({ problems: [{ plain: "a script that never finishes", fix: "The component did not answer within 20 seconds. A script may be stuck in a loop." }], pressed: 0, width: 0, height: 0 }), 20000);
    addEventListener("message", hear); signal.addEventListener("abort", stop);
    f.className = "check"; f.style.cssText = `width:${width}px;height:${height}px`; f.title = "Phone check"; f.tabIndex = -1; f.setAttribute("aria-hidden", "true"); f.setAttribute("sandbox", "allow-scripts allow-forms");
    f.srcdoc = live(v, token, true);
    document.body.append(f); // inside the window but see through: browsers stop drawing frames that are off screen
  });
}
