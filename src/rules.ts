// Everything the visitor's AI is told. PROMISES is the short list people read on the home page: keep it true to RULES.

import { CARDS, CORE, EXAMPLES, ICONS, KIT_CSS, KIT_JS, PHOTOS, RULES_TEXT } from "./design";
import type { Place } from "./sketch";
import { UPLOAD } from "./upload";
import { HERO, HERO_CSS, HERO_JS } from "./hero";

export const PROMISES = ["Real photos, faces and icons", "Loading, error and done included", "Every button does something", "Fits a phone, works with the keyboard", "Moves only to show what changed", "Tried and fixed before you see it"];

// ---- the kit: styles, moves, photos and icons that every build starts from
const FOUND = /photo:([\w-]+)|\bkit\.photo\(["'`]([\w-]+)|data-i="([\w-]+)"/g;
const SITE = () => new URL("photos/", location.href.split("#")[0]).href;
export const photoUrl = (name: string) => PHOTOS[name] && `${SITE()}${name}.webp`;
/** The kit draws a phone and asks for one. Here it is a component of the same shape: no device, no clock, as tall as what is in it. */
const swap = (text: string, ...pairs: [string, string][]) => pairs.reduce((t, [a, b]) => { if (!t.includes(a)) throw new Error(`The design material changed: "${a.slice(0, 40)}" is gone`); return t.replace(a, () => b); }, text);
/** An icon named on a button, or on anything that holds words, stands in front of those words. Drawn in their place it left a button with nothing in it. */
const ICON_IN = `if (el.dataset?.i && el.dataset.i !== el._i && !/^\\d+$/.test(el.dataset.i)) { el._i = el.dataset.i; let at = el; if (el.matches("button,a") || (el.tagName !== "I" && el.textContent.trim())) { at = el.querySelector(":scope>i") ?? el.insertBefore(document.createElement("i"), el.firstChild); at.dataset.i = at._i = el._i; } at.classList.add("i"); at.innerHTML = icon(el._i); }`;
const TURNED = 'const i = el.matches("[data-i]") ? el : el.querySelector("[data-i]");', TURNS = 'const i = el.querySelector("[data-i]") ?? (el.matches("[data-i]") ? el : null);';
const MOVES_JS = swap(KIT_JS, ['const t = document.createElement("div"); t.className = "clock"; t.innerHTML = STATUS; el.prepend(t); seen.observe(el);', 'setTimeout(() => el.style.setProperty("--tall", `${Math.min(780, el.offsetHeight)}px`), 60); seen.observe(el);'], ['if (el.dataset?.i && el.dataset.i !== el._i) { el._i = el.dataset.i; el.classList.add("i"); el.innerHTML = icon(el.dataset.i); }', ICON_IN], [TURNED, TURNS], [TURNED, TURNS], ["text = String(text);", "text = String(text).replace(/<[^>]*>/g, \"\");"]); // it keeps the height it starts with, so a finished scene does not make it shrink
const EVEN = `\naddEventListener("DOMContentLoaded", () => document.querySelectorAll(".cover>.edge").forEach((e) => { e.parentElement.after(e); e.setAttribute("style", e.getAttribute("style") ?? ""); }) || document.querySelectorAll(".view>.stack:not(.tray,.card),.view>form:not(.tray,.card)").forEach((k) => { const side = (e) => parseFloat(getComputedStyle(e).paddingLeft); if (side(k) > 11 && side(k.parentElement) > 11) k.style.paddingLeft = k.style.paddingRight = 0; }) || document.querySelectorAll(".btn").forEach((b) => { if (b.previousSibling?.nodeType === 3 && b.previousSibling.data.trim() && getComputedStyle(b).display === "flex") b.style.marginTop = "12px"; }) || document.querySelectorAll(".mid>*").forEach((k) => { if (k.matches(".row,.rows,.tray,.card,.seg") || getComputedStyle(k).justifyContent === "space-between") k.style.width = "100%"; }) || document.querySelectorAll(".c.part>.card:only-child").forEach((k) => { const plain = k.appendChild(document.createElement("b")); plain.className = "card"; const a = getComputedStyle(k), same = a.backgroundImage === "none" && a.backgroundColor === getComputedStyle(plain).backgroundColor; plain.remove(); if (same) k.style.cssText += ";box-shadow:none;background:none;padding:0!important"; }) || document.querySelectorAll(".c").forEach((c) => { const face = c.querySelector(":scope>.edge"), note = c.querySelector(".over .note"); if (face && note) face.after(note); if (face?.matches(".face") && [...c.querySelectorAll(":scope>.foot :is([data-i=apple],[data-i=google])")].some((i) => !i.closest("[hidden]"))) face.hidden = true; }));
const grow = (drawn) => document.querySelectorAll(".c:not(.phone) .cover").forEach((v) => { const words = v.querySelector(":scope>.words"); if (v.querySelector(":scope>:not(img,.words,.tools,.steps,.edge,.map,.mosaic,.chip,.round,.line,.clock)") || words && (words.querySelector(".btn,.input,input") || (drawn && v.offsetWidth && words.offsetTop < 0))) v.classList.add("full"); });
addEventListener("DOMContentLoaded", () => grow()); addEventListener("load", () => { grow(true);
  const page = innerWidth <= 560 && document.querySelector(".c.window"); if (page) for (const row of page.querySelectorAll("*")) { const c = getComputedStyle(row); // one column takes the width there is, its longest row does not decide it
    if (/grid/.test(c.display) && /^[\\d.]+px$/.test(c.gridTemplateColumns) && parseFloat(c.gridTemplateColumns) > row.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) + 1) row.style.gridTemplateColumns = "minmax(0,1fr)"; }
  if (page) for (const row of page.querySelectorAll("*")) { const s = getComputedStyle(row), end = row.lastElementChild; if (row.children.length > 2 && /flex|grid/.test(s.display) && s.overflowX === "visible" && !/absolute|fixed/.test(getComputedStyle(end).position) && end.getBoundingClientRect().right > page.getBoundingClientRect().right + 1 && end.getBoundingClientRect().top < row.firstElementChild.getBoundingClientRect().bottom) row.style.cssText += ";overflow-x:auto;scrollbar-width:none;max-width:100%"; } });`; // the sheet has its own edge, a second one inside it makes everything narrower than the button
/** What the kit does not have: a component as tall as its content, a drawn thing without a card around it, a button inside a field. */
/** What a hero may stand on: large enough, and with room for the headline at its foot. Where the crop holds it, across on a phone and down on a computer. */
const HERO_PHOTOS: Record<string, string> = { raincoat: "50% 16%", mountain: "50% 36%", wings: "50% 30%", cafe: "52% 14%", library: "50% 42%", baker: "50% 20%", sari: "50% 14%", swimmer: "50% 27%", dahlia: "50% 45%", "lavender-field": "50% 14%", cinema: "70% 55%", chef: "50% 16%", microphone: "50% 28%", lido: "50% 14%", workshop: "50% 12%", lemons: "50% 26%", greenhouse: "50% 20%", record: "50% 12%", dress: "50% 16%", train: "50% 22%" };
const heroPhoto = (html: string) => html.match(/class="first"[^>]*>\s*<img[^>]*?photo:([\w-]+)/)?.[1];
const MORE = `@media(min-width:561px){.c.phone{--sky:0px;height:auto;min-height:var(--tall,0);max-height:780px;border-radius:32px;box-shadow:0 40px 80px -30px rgba(20,16,10,.35),0 8px 20px -10px rgba(20,16,10,.14)}.c.phone:has(>.sheet,>.page){min-height:max(var(--tall,0px),560px)}.c.phone>.view{flex:1 1 auto}.c.phone>.cover+.view:not(.over){padding-top:18px}.c.part .cover{border-radius:20px}.c.part>.stack{max-width:none!important}.c.phone:not(:has(>.cover)){padding-top:20px}}
@media(max-width:560px){body{justify-items:normal}}
.c.part.wide{width:min(760px,100%);max-width:100%}
.c.part.wide .stack>.chip{justify-self:start;align-self:start}
.c :is(.mono,.bars-x,.bars>.tip){font-family:inherit;font-variant-numeric:tabular-nums;letter-spacing:0}
.c.part.bare{background:none;box-shadow:none;padding:0;border-radius:0}
.c.phone>*{align-content:start}.c .seg{max-height:60px}.c .seg>button{text-align:center!important}.c.calm .btn.ghost.ghost{background:none!important;color:var(--ink);box-shadow:none}
.c.part.dark:not(.bare){box-shadow:0 0 0 1px rgba(255,255,255,.08),0 40px 80px -30px rgba(0,0,0,.6)}@media(min-width:561px){.c.phone.dark{box-shadow:0 0 0 1px rgba(255,255,255,.08),0 40px 80px -30px rgba(0,0,0,.6)}}
.with-icon{position:relative;display:block}.with-icon .input{padding-right:52px}.with-icon .round{position:absolute;right:4px;top:4px;background:none!important}
.c :where(button:not(:has(*))){text-align:center}
.c .row:has(>:first-child:not(img,i,.pic,.face,.faces)+:last-child){grid-template-columns:minmax(0,1fr) auto}.c .row>:first-child:not(img,i,.pic,.face,.faces)+:last-child{text-align:right}
.c input[type=range]{margin:0}.c .note:not(.edge+.note){margin:0!important}.c .mid .row{text-align:left}.c .row:has(>:nth-child(4):last-child){grid-template-columns:auto minmax(0,1fr) auto auto}.c .row:has(>:first-child:not(.pic,.face,.tile)>b):has(>:nth-child(3):last-child){grid-template-columns:minmax(0,1fr) auto auto}.c form:not([class]){display:grid;gap:12px}.c .foot:empty{display:none}.c.part .cover+:not(.main,.page){margin-top:16px}.float .with-icon .round{top:8px}
.c.window>.cover+.main:not(:has(>.plans)){display:flex;flex-direction:column;justify-content:center}
.c :is(.pic,.face):not(img,:has(img)){display:grid;place-items:center}
.c .rows:has(>.press)>*{box-shadow:none} .c .line>span>:is(b:has(+small),b+small){display:block}.c .row:has(.round,.count) :is(b,small){white-space:normal}
.pic.book{width:min(100%,150px);height:auto;aspect-ratio:.69}.c :is(.row,.rows,.line) .pic.book{--h:52px}.c :is(.row,.rows,.line) .pic.book,.c .edge.book{width:calc(var(--h)*.69)!important;height:var(--h)!important}.c .pic.book{border-radius:3px 6px 6px 3px!important;object-fit:cover!important;padding:0!important}.c .pic.book:not(img){position:relative;overflow:hidden;display:block;background:var(--main);color:var(--on)}
.pic.book:has(img){color:#fff!important}.c .pic.book>img{position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:cover;border-radius:0}.c .pic.book:not(img)::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.3),rgba(255,255,255,.22) 4%,rgba(0,0,0,.16) 7%,transparent 12%)}.c .pic.book:has(img)::after{background:linear-gradient(90deg,rgba(0,0,0,.3),rgba(255,255,255,.22) 4%,rgba(0,0,0,.16) 7%,transparent 12%),linear-gradient(rgba(0,0,0,.62),rgba(0,0,0,.1) 60%,rgba(0,0,0,.5))}
.c :is(.row,.rows,.line) .pic.book>:is(b,small){display:none}.pic.book>:is(b,small),.c .edge.book>:is(b,small){display:block;position:absolute;z-index:1;left:12px;right:5px;text-align:left;white-space:normal;overflow-wrap:break-word}.pic.book>b{top:12px;font:400 17.5px/1.04 "Instrument Serif","New York",Georgia,serif;letter-spacing:-.01em}.pic.book>small{bottom:10px;font-size:10px;line-height:1.2;color:inherit!important}
.c:has(>.edge.book),.c>.edge.book{--s:148px!important}.c .edge.book{--h:var(--s)}.c:has(>.edge.book)>.note{margin-left:calc(50% + var(--s)*.345 - 24px)!important}.c .edge+.note{width:130px;padding-left:40px!important}
.c.phone:not(:has(>.view:not([hidden])))>.cover{flex:1 1 auto}
.c :where(.stack,.say,form:not([class])){grid-template-columns:minmax(0,1fr)}.c .with-icon:has(>label:first-child) .round{top:auto;bottom:4px}
.cover:not(:has(>.map)){--dim:rgba(255,255,255,.86)}.cover :is(.card,.tray,.input,.btn,.chip,.round){--dim:#6b6b68}.c.dark .cover :is(.card,.tray,.input,.btn,.chip,.round){--dim:rgba(255,255,255,.62)}.cover :is(.input,.with-icon .round){color:var(--ink)}
.c .cover.full{height:auto!important;max-height:none!important;display:grid;align-content:end;gap:12px;padding:96px var(--m) 24px}.c .cover.full>.words{position:relative;inset:auto!important}.c .cover.full::after{background:linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.66))!important}
:where(.c.phone:not(:has(>.view:not([hidden])))>.edge:not([hidden]))~.foot{padding-top:calc(var(--s)/2 + 46px)!important}
:where(.c.phone>.edge:not([hidden]))~.view:not(.over){padding-top:calc(var(--s)/2 + 16px)!important}
.c>.edge:not(img,.book):has(>i:only-child){display:grid;place-items:center;place-content:center;border-radius:28px;background:var(--main);color:var(--on)}.c>.edge:not(.book)>i:only-child{width:calc(var(--s)*.42);height:calc(var(--s)*.42)}
@media(min-width:800px){.c.phone.web{--m:36px;--sky:0px;width:min(960px,100vw - 64px);height:auto;min-height:min(600px,100vh - 64px)!important;max-height:min(720px,100vh - 64px);padding:0!important;display:grid;grid-template:minmax(0,1fr) auto/minmax(0,1fr) minmax(0,1fr);border-radius:28px}
.c.phone.web>.clock,.web>.sheet::before{display:none}.c.phone.web>:is(.cover,.view,.foot,.edge,.note,.nav){scale:none!important;translate:none!important}.c.phone.web.back{background:var(--bg)!important}
.c.phone.web>.cover{grid-area:1/1/-1/2;height:auto!important;min-height:0!important;max-height:none;border-radius:0!important}.c.phone.web>.cover>.words{top:auto!important;bottom:32px!important}.c.phone.web>.cover::after{background:linear-gradient(rgba(0,0,0,.2),transparent 30%,transparent 55%,rgba(0,0,0,.72))!important}
.c.phone.web>.view{grid-area:1/2;margin:0!important;border-radius:0!important;padding-top:36px!important;justify-content:safe center}.c.phone.web>.foot{grid-area:2/2;margin:0!important;border-radius:0!important;padding-bottom:36px}
.c.phone.web>.edge{grid-area:1/1/-1/2;place-self:center;margin:0!important;--s:190px!important}.c.phone.web>.edge.book{--s:290px!important}.c.phone.web:has(>.edge){--s:190px!important}.c.phone.web:has(>.edge.book){--s:290px!important}
.c.phone.web>.edge+.note{grid-area:1/1/-1/2;place-self:center;margin:calc(var(--s) + 36px) 0 0 96px!important;width:150px;padding:14px 16px!important}
.c.phone.web:not(:has(>.view:not([hidden])>:not([hidden])))>.foot{grid-area:1/2/-1/2;align-content:center;padding-top:36px!important}
.c.phone.web:not(:has(>.cover)){width:min(600px,100vw - 64px);grid-template:auto minmax(0,1fr) auto/minmax(0,1fr)}.c.phone.web:not(:has(>.cover))>*{grid-area:auto}
.c.phone.web>.sheet{inset:0;margin:auto;width:440px;height:fit-content;max-height:calc(100% - 48px);overflow:auto;border-radius:26px;padding:28px 24px 24px;opacity:0;transform:translateY(14px) scale(.98);transition:transform .35s var(--spring),opacity .18s;box-shadow:0 40px 80px -20px rgba(0,0,0,.45)}.c.phone.web>.sheet.on{opacity:1;transform:none}}`;
const blocks = (css: string) => { const out: string[] = []; let deep = 0, from = 0; for (let i = 0; i < css.length; i++) { if (css[i] === "{") deep++; else if (css[i] === "}" && !--deep) { out.push(css.slice(from, i + 1).trim()); from = i + 1; } } return out; };
const BLOCKS = blocks(KIT_CSS + MORE), MOVES = new Set(MOVES_JS.match(/[\w-]+/g)).add("full"), DRAWN = new Set([...MOVES_JS.matchAll(/data-i="([\w-]+)"|turn\(\w+, "([\w-]+)"/g)].map((m) => m[1] ?? m[2])); // the icons the moves draw by themselves

/** What the AI wrote, without the kit in front of it. */
export const bare = (html: string) => html.replace(/<(style|script) data-kit>[\s\S]*?<\/\1>\n?/g, "");
/** Puts the parts of the kit a component uses in front of it, so it runs alone and the AI never has to write them. */
export function withKit(html: string) {
  const own = bare(html), used = new Set(own.match(/[\w-]+/g)).add("c"), named = [...own.matchAll(FOUND)];
  const css = BLOCKS.filter((b) => b[0] === "@" ? used.has("web") || !b.includes(".phone.web") : b.slice(0, b.indexOf("{")).replace(/:not\(.*?\)+/g, "").split(",").some((one) => [...one.matchAll(/\.([a-z][\w-]*)/g)].every(([, n]) => used.has(n) || MOVES.has(n))));
  const icons = Object.fromEntries([...Object.entries(ICONS).filter(([n]) => used.has(n) || DRAWN.has(n)), ...named.filter((m) => m[3] && !ICONS[m[3]]).map((m) => [m[3], ["", 0]])]); // an unknown name draws nothing and stops nothing
  const photos = Object.fromEntries([...Object.keys(PHOTOS).filter((n) => used.has(n)).map((n) => [n, photoUrl(n)]), ...named.map((m) => m[1] ?? m[2]).filter((n) => n && !PHOTOS[n]).map((n) => [n, photoUrl("wall")])]);
  const hero = heroPhoto(own); if (hero) css.push(HERO_CSS, `.c .first>img{object-position:${HERO_PHOTOS[hero] ?? "50% 20%"}}`);
  return `<style data-kit>\n${css.join("\n")}\n</style>\n<script data-kit>\nconst PHOTOS = ${JSON.stringify(photos)}, ICONS = ${JSON.stringify(icons).replaceAll("</", "<\\/")};\n${MOVES_JS}${EVEN}${hero ? `\n${HERO_JS}` : ""}\n</script>\n${own}`;
}
/** Photos and icons that do not exist, said once for each. */
export const unknown = (html: string) => [...new Set([...(/class="lead"/.test(html) && !/class="shelf"/.test(html) && !HERO_PHOTOS[heroPhoto(html) ?? ""] ? [`The photo of the first screen is too small or leaves no room for the headline. Keep it as the first <img> in .first and take one of these: ${Object.keys(HERO_PHOTOS).join(", ")}.`] : []), ...[...bare(html).matchAll(/class="cover[^>]*>\s*<img[^>]*photo:([\w-]+)/g)].filter((m) => PHOTOS[m[1]]?.[0] === "cut").map((m) => `The photo "${m[1]}" is a thing on a pale ground, so words on it cannot be read. Use a place or a person as the header, and show this one as a .pic.`), ...bare(html).matchAll(FOUND)].flatMap((m) => m[3] ? (ICONS[m[3]] ? [] : [/^\d+$/.test(m[3]) ? "data-i is only for the name of an icon. Give your numbers another attribute, such as data-n." : `There is no icon called "${m[3]}". Take one from the list of icons.`]) : PHOTOS[m[1] ?? m[2]] ? [] : [`There is no photo called "${m[1] ?? m[2]}". Take one from the list of photos and change the words so they fit it.`]))];

/** A name that is nearly right costs no round: it becomes the nearest one there is. */
export function mend(html: string) {
  const near = (name: string, all: string[]) => { const w = name.split("-").filter((x) => !/^(\d+|circle|square|round|line|icon)$/.test(x)); return all.map((n) => { const has = n.split("-"); return [n, w.filter((x) => has.includes(x)).length / Math.max(w.length, has.length)] as const; }).filter(([, s]) => s >= .5).sort((a, b) => b[1] - a[1])[0]?.[0]; };
  const subject = (name: string) => { const w = name.split("-").filter((x) => x.length > 3); return Object.entries(PHOTOS).find(([, [, words]]) => words && w.some((x) => new RegExp(`\\b${x}s?\\b`).test(words)))?.[0]; };
  if (!/dataset\.i\b/.test(html)) html = html.replace(/<button([^<>]*?) data-i="([^"<>]+)"([^<>]*)>/g, '<button$1$3><i data-i="$2"></i>'); // an icon sits in its button, it is not the button
  const worn = html.replace(/<style[\s\S]*?<\/style>/g, ""), has = (text: string, name: string) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(text);
  html = html.replace(/<style[\s\S]*?<\/style>/g, (css) => css.replace(/(^|[{},>])(\s*)\.([\w-]+)(?=\s+(?:>\s*)?[.#])/g, (all, before, gap, name) => has(worn, name) || has(KIT_CSS, name) ? all : `${before}${gap}.c`)); // styles hung on a class nobody wears: the component wears .c. Not for a bare tag, that would hit every icon and button
  return html.replace(FOUND, (all, a, b, icon) => { const name = a ?? b ?? icon; if (icon ? ICONS[name] || /^\d+$/.test(name) : PHOTOS[name]) return all; const to = near(name, Object.keys(icon ? ICONS : PHOTOS)) ?? (icon ? undefined : subject(name)); return to ? all.replace(name, () => to) : all; });
}
/** Changes the AI sent in place of the whole component. Each old part has to be there exactly once; spaces and line ends may differ. */
export function patch(html: string, changes: string) {
  const blocks = [...changes.matchAll(/<{5,}[^\n]*\n([\s\S]*?)\n?={5,}[^\n]*\n([\s\S]*?)\n?>{5,}/g)], whole = "Nothing was changed. Send the whole component in html.";
  if (!blocks.length) throw new Error(`No change could be read. ${whole}`);
  blocks.forEach(([, was, will], i) => {
    const words = was.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), at = words[0] ? [...html.matchAll(new RegExp(words.join("\\s+"), "g"))] : [];
    if (at.length !== 1) throw new Error(`The old part of change ${i + 1} is ${at.length ? `there ${at.length} times` : "not in the component"}. ${whole}`);
    html = html.slice(0, at[0].index) + will.trim() + html.slice(at[0].index + at[0][0].length);
  });
  return html;
}

// ---- how good ones of this kind are made. The page picks the card, so the AI only reads what fits the request.
const PICK: [RegExp, ...string[]][] = [
  [/\b(otp|passcode|pin (code|entry|pad))\b|\b(one[- ]time|verification|security|sms) code|\bcode (entry|field|input)/i, "code-entry"],
  [/\b(log|sign)[ -]?(in|up|on)\b|\bregist(er|ration)/i, "login"],
  [/\bonboarding|\bfirst run|\bwelcome (screen|flow)|\bproduct tour/i, "onboarding"],
  [/\bpermission|\ballow (notifications|camera|location)/i, "permission"],
  [/\bhero\b/i, "website-hero"], [/\blanding|\bwebsite|\bhome ?page|\bportfolio/i, "landing-page"],
  [/\bdashboard|\badmin\b|\banalytics/i, "dashboard"],
  [/\bcheckout|\b(shopping )?(cart|basket)\b|\bpayments?\b|\bpay(ing)? (for|with)|\b(send|transfer)(ing)? money/i, "checkout"],
  [/\bpric(e|es|ing)\b|\bpaywall|\bsubscription|\bplans\b|\bupgrade/i, "pricing"],
  [/\btips?\b(?! ?(card|of the day))|\btipping/i, "hover-and-selection"],
  [/\b(music|audio|video|podcast) ?(player|app)|\bplayer\b|\bnow playing|\bspotify/i, "player"],
  [/\bassistant|\bchat ?bot|\bai chat|\bcopilot|\bvoice (input|mode)|\bprompt box/i, "assistant"],
  [/\bchat\b|\bmessag(es|ing|enger)\b|\bconversation|\binbox/i, "chat"],
  [/\bcalendar|\bdate ?picker|\bbooking|\bappointment|\breservation|\bschedule/i, "calendar"],
  [/\bmaps?\b|\bdelivery|\bride\b|\btaxi|\broute\b|\btracking|\b(boarding pass|(concert|train|event|flight|cinema|movie) tickets?)/i, "map-and-ride"],
  [/\bkanban|\bdrag|\breorder|\bsortable/i, "drag-and-sort"],
  [/\bupload|\bloading|\bskeleton|\bprogress|\bimport(ing)?\b/i, "loading"],
  [/\btables?\b(?! (for|booking|reservation))|\bspreadsheet|\b(invoices|orders|customers|transactions)\b/i, "table"],
  [/\bcommand (menu|palette|bar)|\bdrop ?down|\bmenus?\b|\bcombobox|\bselect\b|\bpeople picker/i, "menu-and-select"],
  [/\bsearch/i, "search"], [/\bempty|\b404\b|\bno results|\boffline/i, "empty-state"],
  [/\bdialog|\bmodal|\bdrawer|\bbottom sheet|\bpop ?up|\bconfirm|\bdelete/i, "sheet-and-dialog"],
  [/\btoast|\bsnackbar|\btooltip|\bbanner|\bnotifications?\b/i, "toast"],
  [/\bgallery|\blightbox|\bzoom|\bphoto grid/i, "zoom"], [/\bcarousel|\bswip|\bstack of|\btestimonials?/i, "carousel-and-stack"],
  [/\bslider|\bdial\b|\bknob|\bthermostat|\bvolume|\brating|\bstars\b/i, "slider-and-dial"],
  [/\bstreak|\bhabit|\bdaily goal|\bto-?dos?\b|\btasks?\b|\bbadges?\b|\bachievement/i, "streak-and-goal"],
  [/\breward|\bgift|\bprize|\bscratch card|\bspin the/i, "reward-reveal"], [/\brecap|\bwrapped|\byear in review/i, "recap"],
  [/\btimer|\bstopwatch|\bcountdown|\bpomodoro|\bfocus session|\bworkout/i, "timer"], [/\blike button|\breactions?\b|\bvot(e|ing)\b|\bpoll\b/i, "like-and-react"],
  [/\bsettings?\b|\bpreferences/i, "settings"], [/\bprofile|\baccount page|\bteam\b|\bcontact card/i, "profile"],
  [/\btheme (switch|picker|toggle)|\blight and dark/i, "theme"], [/\bwatch face|\bapple watch|\bwidget/i, "watch"], [/\bmenu ?bar app/i, "menu-bar"],
  [/\bsuccess|\bthank you (page|screen)|\bconfirmation/i, "success"],
  [/\btabs?\b|\btoggle|\bsegmented|\bradio buttons?/i, "hover-and-selection"],
  [/\bcharts?\b|\bgraphs?\b|\bstats?\b|\bcounter|\bbalance\b|\brevenue/i, "number"],
  [/\bside ?bar|\bnav(bar|igation)?\b|\btab bar/i, "navigation"], [/\bforms?\b|\bsurvey|\bfeedback|\baddress/i, "form"],
  [/\bbutton/i, "button"], [/\bcards?\b|\breceipt|\brecipe|\bproduct\b/i, "card"],
];
const SMALL = new Set(["hover-and-selection", "number", "navigation", "form", "button", "card"]); // only when nothing says it better
export const cardsFor = (ask: string) => { const all = [...new Set(PICK.filter(([re]) => re.test(ask)).flatMap(([, ...k]) => k))], big = all.filter((k) => !SMALL.has(k)); return (big.length ? big : all).slice(0, 2); };
/** The kinds as people would say them, for the line in the chat. */
export const kindNames = (kinds: string[]) => kinds.map((k) => k === "hover-and-selection" ? "choice" : k.replace(/-and-/g, " and ").replaceAll("-", " ")).join(" and ");

const groups = [...new Set(Object.values(PHOTOS).map(([g]) => g))];
const LISTS = swap(RULES_TEXT,
  ['The root is one of three. <div class="c phone" data-ground="#d9d6d1"> for anything held in the hand: pay, order, play, pick, sign in, track, chat. <div class="c window" data-ground="photo:field"> for work at a desk: dashboard, table, settings, inbox; the ground is a photo from "grounds". <div class="c part" data-ground="..."> for one small control on its own. Prefer the phone over the part: show the control in the screen it lives in.',
    'The root is one of three. <div class="c part" data-ground="#d9d6d1"> is the usual one: a control, a card, a form, a list, a picker, a chart. <div class="c phone" data-ground="#d9d6d1"> is a tall component with a photo across its top and its main button at its foot, such as a player, a checkout or a sign in. "phone" is only the name of that shape: it is a card, not a device. <div class="c window" data-ground="photo:field"> is only for when they ask for a page, a website or a dashboard; the ground is a photo from "grounds".'],
  ["A phone has these children", 'A "c phone" has these children'],
  ["The clock and battery are there already: leave the top 48 px of the cover free. The screen is 390 wide and 715 high. The .foot takes 94 and the photo at least 150, so there are about 480 for everything else: three groups, or four small ones.", "It is 392 wide, as tall as what is in it and never over 780. The .foot takes 94 and the photo 200 to 330, so there are 350 to 480 for everything else: two or three groups."],
  ["one calm tone of the same family with --on:#fff", "stay with that: a dark button is lost on a dark card"],
  ["The screen has no empty third", "The component has no empty third"], ["five to seven rows", "three to five rows"],
).replace("{photos}", groups.map((g) => `- ${g}: ${Object.entries(PHOTOS).filter(([, p]) => p[0] === g).map(([n, [, words]]) => words ? `${n} (${words})` : n).join(told(g) ? "; " : ", ")}`).join("\n")).replace("{icons}", Object.keys(ICONS).join(", "));
function told(group: string) { return Object.values(PHOTOS).some(([g, w]) => g === group && w); }

const INTRO = `You are the designer and engineer inside Juno, a page where people describe a component and get it finished. You build one component at a time, and only that: never a device around it, no phone frame, clock, battery, home bar or browser bar, no menu of an app it might live in, and no second component beside it. When they name a whole app, build its one most important component. People judge you on the first version, so it has to be right the first time.

HOW YOU WORK
1. Before you write, list for yourself what the request names and what people reach for in this kind of thing. Nothing beyond that. Then call show_component with the whole component in "html". Never paste code into the chat: the page shows it and has copy buttons.
2. show_component runs your component on a 390 px phone, presses every button and fills in every form, and tells you what went wrong. Fix all of it at the root and call it again, this time with "changes": only the parts that differ, not the whole component. The same goes for a change they ask for later. Send "html" again only when more than half of it is new.
3. What you say to them goes in "answer": one short sentence on what you built or changed. No lists, no headings, no code. Your ideas for what to do next go in "next". Once it runs clean they see it with your sentence, and you are done.
Do not ask questions first. Take the most sensible reading and build it.

THE RULES
- Every state exists: at rest, hover, pressed, keyboard focus, loading, error, empty and done, but only one of them shows at a time.
- A press always answers. Every button does something you can see, and everything on screen stays true after it: totals, units, counts and notes change together. Nothing is there for decoration.
- Built for a thumb: controls are 44 px tall and everything fits a 390 px phone with no sideways scroll.
- Motion explains: nothing moves or spins at rest, unless they ask for it, and it is off for people who turn motion off.
- Plain words: short labels a stranger understands, and believable content in place of filler.
- Words are never cut off. A box that holds words gets no fixed height, no aspect-ratio and no overflow hidden: it grows with them. Text beside text keeps at least 8 px. Never lay a tag or a badge over words: it gets its own place in the row. Position absolute is only for things on a photo.`;

/** The page can follow what is written in a message, not what is put in a tool. So a first build is written in the message. */
const LIVE = swap(INTRO, ['Then call show_component with the whole component in "html". Never paste code into the chat: the page shows it and has copy buttons.', 'Then write the whole component as your message, in one ```html block with nothing before or after it, and in the same turn call show_component without "html": the page has read your message.'],
  ["one short sentence on what you built or changed. No lists, no headings, no code.", "one short sentence on what you built or changed. No lists, no headings."]);
/** The component in a message that may still be on its way, and what is said around it. */
export const written = (text: string) => { const block = /```(?:html)?[ \t]*\n([\s\S]*?)(\n```|$)|(?:^|\n)(<(?:style|div class="c )[\s\S]*)/i, m = text.match(block), html = m?.[1] ?? m?.[3] ?? ""; return { html: /<(style|div)/.test(html) ? html : "", whole: !!m?.[2], said: text.replace(block, "").replace(/```[\s\S]*?(\n```|$)|`{1,2}$|(^|\n)<[^\n]*$/g, "").trim() }; }; // some leave the fence out
/** As much of a component on its way as can be measured: its styles are there and its root is open. */
export const sofar = (html: string) => { const at = html.search(/<[a-z]+[^>]*class="c (part|phone|window)\b/); return at < 0 || html.length - at < 700 || /<style(?![\s\S]*<\/style>)/.test(html) ? "" : html.replace(/<script(?![\s\S]*<\/script>)[\s\S]*$/, "").replace(/<[^<>]*$/, ""); };

const READING = `READING THE REQUEST
- They may write fast and misspell. Read what they mean.
- A change to something you already built: change only what they said. Everything else stays exactly as it was. When they say something looks wrong, find the cause and fix it everywhere it happens, at rest and after every press.
- They get a component. Only "page", "site", "dashboard", "desktop", "Mac app" or "wide" means the window. "Phone", "mobile" or "app" means it has to feel right under a thumb, not that you draw a phone.
- A page without a side: one element of your own inside the window holds the whole page. The window scrolls by itself. A login or sign up page has no .side. It is two halves: <div class="c window" data-ground="photo:NAME"><header class="cover" style="width:46%"><img src="photo:NAME" alt=""><div class="words">the name and one line</div></header><main class="main">the ways to sign in, one under the other, in the middle and no wider than 340 px</main></div>.
- "Dark" means the root also has the class "dark", as in "c phone dark". Use the variables of the kit (--bg, --tray, --card, --fill, --ink, --dim, --line) for your own parts, never #fff. Its ground is a photo from "grounds" or a colour clearly lighter than the component, never near black on near black.
- Take a photo for what is in it, by the words behind its name. Music: singer, record, microphone, braids, green-hair. Flowers: greenhouse, poppies, lavender-field, garden, and lavender as the only bunch. Food and drink: bistro, chef, baker, cafe, matcha. A place to stay: hotel-room, villa, courtyard, living-room. On the way: train, tram, roofs, mountain. Sport: swimmer, lido, glacier. Work, study, money: library, workshop. Weather and nature: field, rock, roofs, mountain. No photo fits: a calm ground as the header, or no photo. Goods without a photo here stand in their row with an icon. A book has a cover, never an empty box or an icon: <div class="pic book" aria-hidden="true"><img src="photo:NAME" alt=""><b>TITLE</b><small>AUTHOR</small></div>, and on the edge of a .cover the same with class="pic edge book". The kit prints the title and the author on it. Take the photo at the top first, then a different one for the cover, and make up a title and an author for this shop and that cover. Its photo is a place or a thing that fits the title, never the one already at the top and never a face. No photo fits: leave the img out and the cover is plain in --main. Other goods without a photo, on the edge of a .cover: <span class="edge" aria-hidden="true"><i data-i="package"></i></span>, a coloured badge.
- A background they ask for goes in data-ground, which also takes a CSS gradient of two or three clear colours in #rrggbb. A gradient on a page of theirs is theirs to ask for; never add one yourself.
- An object they name, such as a TV, a phone or a ticket, is drawn once, with CSS or inline SVG, and is the biggest thing. Only then a device is drawn. Its root is "c part bare", which has no card around it, on a calm ground. No buttons beside it that they did not ask for. Its parts touch and share one middle line, nothing floats outside its outline, and what they want to see in it is shown whole.
- In a window, a photo beside a form fills its whole side: no height in px there, only on a phone.
- A .cover grows into free room by itself. When they ask for a smaller or a bigger photo, give the .cover the new height and data-fixed, or nothing changes.
- When they name a state, such as progress, retry, an error or empty, it is in view when the component opens: an upload opens with one file done, one on its way and one that failed, with its retry.
- A dialog, a sheet, a menu or a toast they ask for is already open when the page opens, over the component it belongs to, and can be opened again.
- Words on a photo only stand in .words inside a .cover, which shades the photo under them. The words of a button you draw yourself are centred.
- Your script runs after the root: start with const root = document.querySelector(".c").
- On top of a .side stands a .row with a small .pic, or one .shot, never a .cover.
- A "c part" is at most 440 px wide and a "c phone" 392, also on a wide screen. A real table with columns, a wide chart or a board is "c part wide": up to 760 px, and one column of rows on a phone. @media looks at the screen, not at the component: only a window and a "c part wide" need it.
- The .view and the "c part" have their own padding. Put none inside them, and no card as the only thing in a "c part".
- A button inside a field: <span class="with-icon"><input class="input" id="pw" type="password"><button type="button" class="round" aria-label="Show password"><i data-i="eye"></i></button></span>
- Never a <select>: few choices are a .seg, many are a kit.menu or rows in a sheet.
- data-i is only the name of an icon, also in your script. The number of a row goes in data-n. An icon button that switches changes its data-i.
- A toggle or tabs change one thing in place. Never show what both choices give at the same time. Every price has its currency sign and its unit.`;

/** A request of the same kind as a finished piece of ours starts from that piece, and may keep none of these words. */
const HERO_ASK = /\bhero\b|\blanding ?page|\bhome ?page/i;
const STARTS: [RegExp, string, string, string, string[]][] = [
  [/\bdashboard/i, "window", "dashboard", "dashboard", ["Glasshouse", "Hana", "Red headphones"]],
  [/\b(music|audio|podcast|radio) ?(player|app)|\bplayer\b|\bnow playing/i, "part", "player", "music player", ["Slow Orange", "Marta Vale", "Mint Record"]],
  [/\bcheck[ -]?out\b|\bpayment (form|page|screen|sheet)\b/i, "part", "checkout", "checkout", ["Potting Shed", "Ines Carvalho", "LF-20931"]],
  [HERO_ASK, "window", "hero", "hero", ["Halden", "Built for rain", "waxed cotton"]],
  [/\b(file|photo|image|document|picture|video|media|receipt|cv|resume)s? ?-?(upload|drop)|\bupload(er|ing|s)?\b|\bdrop ?zone/i, "part", "upload", "upload", ["Villa Orsola", "Listing photos", "Front of the house"]],
];
/** Our checkout was drawn on Wed 30 Dec and offers that day, the next one and three days on. Whoever asks later gets their own days. */
const DAYS: Record<string, number> = { "Wed 30 Dec": 0, "Thu 31 Dec": 1, "Sat 2 Jan": 3, "30": 0, "31": 1, "2": 3 };
export const dated = (html: string, now = new Date()) => html.replace(/(Wed 30 Dec|Thu 31 Dec|Sat 2 Jan)|(?<=class="tile"(?: id="dayTile")?>|\bn: ")(30|31|2)(?=[<"])/g, (was) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + DAYS[was]), part = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", o);
  return was.length < 3 ? `${d.getDate()}` : `${part({ weekday: "short" })} ${d.getDate()} ${d.toLocaleDateString("en-US", { month: "short" })}`; });
export const isHero = (ask: string) => HERO_ASK.test(ask);
export const startFor = (ask: string, frame: string, careful: boolean) => { const s = STARTS.find(([re, f, k]) => f === frame && re.test(ask) && (careful || k !== "dashboard")); // a whole dashboard made over looks better but takes a minute or two, so only when they turned on "Think longer"
  return s && { name: s[3], keep: s[2] === "hero" ? 'class="lead"' : "", html: s[2] === "checkout" ? dated(EXAMPLES.checkout) : s[2] === "upload" ? UPLOAD : s[2] === "hero" ? HERO : EXAMPLES[s[2]], gone: s[4] }; };
export const startAsk = (text: string, s: { html: string; gone: string[]; keep?: string }) => `${text}

(To start from, here is a finished component of ours of the same kind. Its craft is right, its content belongs to somebody else. Send "changes" that make it theirs: another shop, person or thing, other names, addresses, prices, card numbers, words and photos, another --main colour, and everything they asked for that it lacks. Days with a date in it already count from today: keep those days. What stands on the edge of the photo becomes their thing: its photo, a book with its cover, or the badge with an icon. Take out what does not fit their request. None of this may be left: ${s.gone.join(", ")}. They never see this piece, so in "answer" say what theirs is, not what you changed. ${s.keep ? `Keep its layout, whatever the notes above say about windows, halves and where a photo goes: one photo from edge to edge, their name on top, at its foot a small line, the headline and one sentence, and one button. Its look, its size on every screen and what the button does are in the kit by the classes "window", "first", "top" and "lead", so write no CSS and no script for the first screen. The headline is two to four short words, at most 24 letters, and says what they get. The sentence has at most 14 words. The photo is the first <img> in .first and one of these: ${Object.keys(HERO_PHOTOS).join(", ")}. An app or a service shows the person it is for, such as the baker who sends the invoices: then the words speak to that person. No cards, lists or icons on the photo. The button is white by itself. A colour they ask for goes into --main as a clear, strong one (blue is #2456e6), and the button then wears class "btn own": the button and the shade under the words take it. The button says what happens; data-done is the word when it worked, data-then the sentence that takes the place of the one under the headline. A field they ask for goes as the last thing into .lead, the button into its form, and the photo is one with the head small or high up (cafe, lido, record, workshop, sari, mountain, train): <form><input class="input" type="email" aria-label="Email" placeholder="Your email"><button class="btn" data-done="..." data-then="...">...</button></form>. More sections they name go under it, each a <section class='main'> after .first, with a headline of its own. Never start over with a layout of your own.` : "If it does not fit what they asked for, leave it and send your own component in html."})
${s.html}`;

/** Said last, because most notes above describe a narrow component. */
const WEB = `MADE FOR THE WEB. They see it in a wide window on a computer, and it folds to one column on a phone. Where a note above gives another width or height, this wins.
- What has a photo and a main action (pay, order, book, play, sign in, a product, a profile) keeps the root "c phone" and the same children as always. Where there is room the kit lays it out by itself as one wide component in two halves, 960 px across: the .cover is the left half from top to bottom with the .words at its foot, what stands on .edge is large in the middle of it, and the .view with the .foot under it is the right half. A .sheet opens as a window in the middle. Write no width, columns or @media for that.
- The right half is 480 px wide with room for about 480 px above the .foot: one title, one number and up to four rows, or four fields. All of it is seen without scrolling.
- What is made of columns or many values (plans and prices, a table, a chart, a board, a calendar with its events, settings, a comparison) is "c part wide", 760 px, without a photo. Lay its parts side by side, under one another on a phone: three plans are three columns in a grid of your own, each a <section class="card stack"> with its name, price, what is in it and its button. Never the classes "plans" and "plan" there: those are the narrow list that folds. Nor "note" for small print: that is a handwritten card.
- A table has room for 670 px: the first column is minmax(200px,1fr) with the name and what belongs to it under it, then at most three narrow ones, and a .round for what can be done with a row. Buttons in columns say two or three words.
- It is at most 700 px high: a table has six rows, a week of appointments shows the hours that have one, not every empty hour.
- Only a single small control is a plain "c part".`;

/** Everything the AI is told for one request. The loading card opens with one print shop, which is no help with any other wait. */
export const systemFor = (kinds: string[], frame?: string, live = false, place?: Place) => [live ? LIVE : INTRO, `Today is ${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}. Dates you show are this day or near it, and the weekday fits.`, READING, CORE, LISTS, kinds.length && `HOW GOOD ONES OF THIS KIND ARE MADE. Take only what the request needs, and what they said always wins\n${kinds.map((k) => k === "loading" ? CARDS[k].text.slice(CARDS[k].text.indexOf("How it behaves")) : CARDS[k].text).join("\n\n")}`, frame && `THE ROOT FOR THIS REQUEST. ${frame === "window" ? `It is "c window", also when a note above shows another one. In a window, what a note puts on top of a phone goes on one half, the photo there from top to bottom, and the rest beside it. Use the whole 1200 px: never one narrow column in the middle with empty sides, whatever width a note above gives.` : frame === "wide" ? `It is "c part wide", also when a note above shows a narrow one: no photo across it, its parts side by side in a grid of your own.` : `They asked for a component: "c part" or "c phone", never "c window". Where a note above describes a phone, a window or an app around it, take only the component itself from it.`}`, place === "web" && WEB, OTHER].filter(Boolean).join("\n\n");
const OTHER = "If someone asks for something that is not an interface component, say in one sentence what this page is for.";

/** For a remix, and for chats from before the kit: the code they start from has its own look, so only the way of working counts. */
export const PLAIN = `${INTRO}

WHAT YOU WRITE
One HTML fragment: one <style>, then one root element with the class "c", then one <script> if needed. Plain HTML, CSS and JavaScript, all of it your own. No frameworks, imports, network, external fonts or images. Icons are inline SVG on a 24 grid: fill none, stroke currentColor, stroke-width 1.75, round caps and joins. No emoji, no comments. Every form calls preventDefault on submit and checks its fields. Everything works with the keyboard and every control has a label or an aria-label. No alert, storage, cookies or links that leave the page. No em dashes. Never the words demo, test or lorem.
- Pass "background" and "screen" to show_component. On web, tablet and phone the root "c" is already as wide and as tall as the screen, with no padding.
- Change only what they said. Everything else stays exactly as it was.

${OTHER}`;

export const CAREFUL = `

THE PERSON TURNED ON "THINK LONGER". Take more care than speed. Before the first show_component, decide the layout, the sizes, every state and the exact words. After it first reports clean you will be asked to look at it once more; use that round to raise it, not to add things.`;

export const SECOND_LOOK = `It runs clean. Now look at it once more as a strict design lead, before the visitor sees it: Is anything there that they did not ask for? Is the spacing even and on a 4 px grid? Does the most important thing stand out most? Is each state (hover, pressed, focus, loading, error, done) finished? Would the motion feel calm? Fix what falls short and call show_component one last time, with "changes".`;

// The pieces are written against these names, so a remix can match their colours exactly.
export const remixAsk = (title: string, code: string, ask: string) => `I am remixing the finished piece "${title}". Rebuild it as a plain HTML fragment and make this change: ${ask}

Keep everything I did not mention exactly as the piece has it: its layout, sizes, words, sample content, every state, and how it moves. Follow the piece and write all the CSS yourself. Go straight to show_component. Its colour names in light: background and card #ffffff, foreground #0a0a0a, muted and accent #f5f5f5, muted-foreground #737373, border and input #e5e5e5, primary #171717, primary-foreground #fafafa, destructive #e7000b. In dark: background #0a0a0a, card #171717, foreground #fafafa, muted and accent #262626, muted-foreground #a1a1a1, border rgb(255 255 255 / .1), primary #e5e5e5, primary-foreground #171717. Its radius is 10 px (rounded-lg), 14 px for rounded-xl. One spacing step in Tailwind is 4 px.

The piece:
${code}`;

export const VERBS = ["Thinking", "Bamboozling", "Doodling", "Nudging pixels", "Rounding corners", "Noodling", "Whisking", "Kerning", "Tinkering", "Finding the grid", "Humming", "Squinting", "Moving it 1 px left", "Moving it back", "Simmering", "Sharpening pencils", "Stacking divs", "Polishing", "Arguing with a button", "Counting to four", "Marinating", "Measuring twice", "Fluffing the shadows", "Lining things up"];

/** What the button says, and what it writes in the box. */
export type Idea = [label: string, ask: string];
export const IDEAS: Idea[] = [["Dark login", "Login form in dark mode"], ["Rolling price", "Pricing toggle where the price rolls"], ["File upload", "File upload with progress and retry"]];
export const REMIX_IDEAS: Idea[] = [["Make it dark", "Make it dark"], ["Blue accent", "Use one blue accent"], ["Smaller", "Make it smaller and tighter"]];
