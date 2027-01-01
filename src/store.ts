// The visitor's chats, kept in their browser, and the runs of their AI. A run belongs to its chat, not to the screen, so
// opening another chat never stops it.
import { AiConnect, answeringState, runConversation, WalletRequestError } from "@tensorpass/aiconnect";
import type { ChatMessage, ToolSource } from "@tensorpass/aiconnect";
import { builtInFailureMessages, failureText } from "@tensorpass/aiconnect-react";
import { bare, CAREFUL, cardsFor, kindNames, mend, patch, PLAIN, SECOND_LOOK, remixAsk, sofar, startAsk, isHero, startFor, systemFor, unknown, withKit, written } from "./rules";
import { backdrop, check, groundOf, isDark, screenOf, split, type Version } from "./frame";
import { isPage, kindOf, screenFor, type Place, type Screen } from "./sketch";

export type Piece = { id: string; title: string; purpose: string; files: { name: string; text: string }[]; shadcn: string[] };
export type Step = { doing: string; done: string; detail?: string; state: "run" | "ok" | "fix" };
export type Turn = { ask: string; shown?: number; steps: Step[]; answer: string; version?: number; at: number; took?: number; state: "run" | "done" | "stopped" | "failed"; problem?: string };
export type Chat = { id: string; title: string; at: number; remix?: string; place?: Place; messages: ChatMessage[]; turns: Turn[]; versions: Version[] };

const KEY = "juno-chat:";
const chats = new Map<string, Chat>(), runs = new Map<string, AbortController>(), drafts = new Map<string, Version>(), listeners = new Set<() => void>();
let tick = 0;
export const subscribe = (f: () => void) => (listeners.add(f), () => void listeners.delete(f));
export const snapshot = () => tick;
const bump = () => { tick++; listeners.forEach((f) => f()); };

// Some chats from the first days were saved without the colours their kit needs.
const EARLY = `.c{--card:#fff;--fill:#f6f6f6;--line:#e6e6e6;--edge:#d6d6d6;--ink:#1c1c1c;--dim:#636363;--main:#1c1c1c;--main-hover:#363636;--on-main:#fff;--hover:#f3f3f3;--press:#e9e9e9;--good:#15803d;--bad:#c62a2f;
  width:100%;max-width:360px;color:var(--ink);font:15px/1.5 Geist,-apple-system,system-ui,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
.c.dark{--card:#191919;--fill:#222;--line:#2c2c2c;--edge:#3d3d3d;--ink:#ededed;--dim:#a3a3a3;--main:#ededed;--main-hover:#fff;--on-main:#141414;--hover:#262626;--press:#303030;--good:#4ade80;--bad:#ff8a8a}`;
for (const k of Object.keys(localStorage)) if (k.startsWith(KEY)) try {
  const c: Chat = JSON.parse(localStorage[k]);
  for (const t of c.turns) if (t.state === "run") { t.state = "stopped"; t.steps = t.steps.filter((s) => s.state !== "run"); t.problem = "The page closed before this was finished."; remember(c, t); }
  for (const v of c.versions) if (!v.kit && /<style data-kit>(?![\s\S]*\n\.c\{)/.test(v.html)) v.html = v.html.replace("<style data-kit>", () => `<style data-kit>\n${EARLY}`);
  for (const v of c.versions) if (v.kit) v.html = withKit(bare(v.html)); // what the kit has learned since also mends what was built before
  chats.set(c.id, c);
} catch { /* a chat this version cannot read stays where it is */ }

function save(c: Chat) {
  for (;;) try { localStorage.setItem(KEY + c.id, JSON.stringify(c)); return; } catch {
    const oldest = [...chats.values()].filter((x) => x.id !== c.id && !runs.has(x.id)).sort((a, b) => a.at - b.at)[0];
    if (!oldest) return; // private mode or one huge chat: it lives until the page closes
    chats.delete(oldest.id); localStorage.removeItem(KEY + oldest.id); // browsers give a page about 5 MB: the oldest chat makes room
  }
}

export let pieces: Piece[] = [];
export let piecesFailed = false;
fetch("refs.json", { cache: "no-cache" }).then((r) => r.json()).then((l) => { pieces = l; }, () => { piecesFailed = true; }).then(bump);

export const getChat = (id: string) => chats.get(id);
export const allChats = () => [...chats.values()].sort((a, b) => b.at - a.at);
export const running = (id?: string) => id !== undefined && runs.has(id);
/** What the AI sent last and nobody has seen yet. */
export const draft = (id: string) => drafts.get(id);
export const stop = (id: string) => runs.get(id)?.abort();

// ---- the connection
const SITE_KEY = document.querySelector<HTMLMetaElement>("meta[name=juno-site-key]")!.content || undefined; // public, starts with tpk_
export let model = localStorage["juno-model"] || "";
const connect = () => new AiConnect({ siteKey: SITE_KEY, openRouterModel: model || undefined });
export let client = connect();
/** Only for OpenRouter. A wallet keeps the model itself and does not let a page choose it. */
export function pickModel(id: string) { model = localStorage["juno-model"] = id; client = connect(); bump(); }

// ---- what the AI can do here
const words = (description: string) => ({ type: "string", description }), NEXT = { type: "array", items: { type: "string" }, description: "Exactly three changes this visitor would most likely ask for next, each two or three words and at most 14 characters, written as they would say it, such as: Add yearly. Never one they already asked for or that you offered before" };
/** Without the kit the AI says itself what is behind the component and which screen it is for. */
const tool = (kit: boolean, live: boolean) => ({ name: "show_component", description: `Run your component on a phone, press every button, fill in every form, and show it to the visitor once it is clean. Returns what to fix. The first time, ${live ? "write the whole component in your message and leave html out" : "send the whole component in html"}. After that, send only what differs in changes.`,
  inputSchema: { type: "object", properties: { name: words("What it is, in one to three words, such as: Pricing toggle"), answer: words("Always: one short sentence for the visitor on what you built or changed"),
    ...(kit ? {} : { background: words("What fills the whole page behind it, edge to edge: #ffffff, #0f0f0f for a dark component, or a CSS gradient in #rrggbb colours when they ask for a background"),
      screen: { ...words("What it is made for. web: a page, site or dashboard, 1280 by 800. tablet: 820 by 1180. phone: 390 by 844. part: one piece with no screen of its own"), enum: ["part", "web", "tablet", "phone"] } }),
    html: words(kit ? "One <style>, one root element with the class c and phone, window or part, and one <script>. No <html>, <head> or <body>." : "One <style>, one root element with the class c, and one <script> if needed. No <html>, <head> or <body>."),
    changes: words("In place of html, once there is a component: one block for each part that differs.\n<<<<<<< OLD\nlines copied exactly from the component, enough of them to be there only once\n=======\nthe new lines\n>>>>>>> NEW"), next: NEXT },
    required: ["name", ...(kit ? [] : ["background", "screen"]), "answer", "next"] } });

export const codeOf = (r: Piece) => r.files.map((f) => `// ${f.name}\n${f.text}`).join("\n");

/** Code leaves the conversation, so a long chat does not eat the visitor's usage. Every question brings the component as it is now. */
function compact(messages: ChatMessage[]): ChatMessage[] {
  return messages.map((m): ChatMessage => {
    if (m.role === "tool" && typeof m.content === "string" && m.content.length > 3000) return { ...m, content: "(You read this earlier.)" };
    if (m.role === "assistant" && typeof m.content === "string" && written(m.content).html) m = { ...m, content: written(m.content).said || "(I wrote the component.)" };
    if (m.role !== "assistant" || !m.toolCalls?.length) return m;
    return { ...m, toolCalls: m.toolCalls.map((c) => c.name === "show_component" ? { ...c, arguments: { ...c.arguments, ...(c.arguments.html ? { html: "(left out)" } : {}), ...(c.arguments.changes ? { changes: "(left out)" } : {}) } } : c) };
  });
}

/** A run that stopped halfway returns nothing, so the next question still needs to know what happened. */
function remember(c: Chat, t: Turn) {
  const v = t.version === undefined ? null : c.versions[t.version];
  c.messages.push({ role: "user", content: t.ask }, { role: "assistant", content: v ? `(I showed "${v.name}".) ${t.answer}` : "(Stopped before anything was shown.)" });
}

export function create(remix?: string, place?: Place): Chat {
  return { id: crypto.randomUUID().slice(0, 8), title: "", at: Date.now(), remix, place, messages: [], turns: [], versions: [] };
}

/** `shown` is the version the visitor was looking at when they asked. */
export async function ask(c: Chat, text: string, careful: boolean, shown?: number) {
  const session = answeringState(client.state)?.session;
  if (!session || runs.has(c.id)) return;
  const stopper = new AbortController(), enough = new AbortController(), { signal } = stopper, t: Turn = { ask: text, shown, steps: [], answer: "", at: Date.now(), state: "run" };
  runs.set(c.id, stopper); chats.set(c.id, c);
  c.title ||= text.slice(0, 60); c.at = t.at; c.turns.push(t);
  const changed = () => { save(c); bump(); };
  const now = (doing: string, done: string) => { t.steps.push({ doing, done, state: "run" }); changed(); };
  const end = (done?: string, detail?: string, state: Step["state"] = "ok") => { const s = t.steps.at(-1); if (s?.state === "run") Object.assign(s, { state, done: done ?? s.done, detail }); };
  const drop = () => { if (t.steps.at(-1)?.state === "run") t.steps.pop(); };

  const remixed = c.remix && !c.versions.length ? pieces.find((p) => p.id === c.remix) : undefined;
  const old = shown !== undefined && shown < c.versions.length - 1 ? c.versions[shown] : undefined;
  const kit = !c.remix && c.versions.every((v) => v.kit), kinds = kit ? [...new Set([...cardsFor(text), ...cardsFor(c.turns[0].ask)])].slice(0, 2) : []; // a chat from before the kit keeps its own look
  const before = old ?? c.versions.at(-1), code = before && (before.kit ? bare(before.html) : before.html);
  const question = remixed ? remixAsk(remixed.title, codeOf(remixed), text)
    : before ? `${text}\n\n(${old ? "I am looking at an earlier version and want the change made to that one. This is it:" : "This is the whole component as it is now:"})\n${code}` : text;
  const frame = c.versions.length ? undefined : isPage(text) || kit && isHero(text) ? "window" : "part", start = kit && frame ? startFor(text, frame, careful) : undefined; if (start?.keep) kinds.length = 0; // those notes describe another first screen
  const where = c.place === "web" ? "on a wide screen and a phone" : "on a phone";
  const again = c.versions.length > 0, live = !!kit && !!frame && !start;
  const rootOf = (own: string) => split(own).html.match(/<[a-z][^>]*>/i)?.[0] ?? "";
  const dress = (own: string): Pick<Version, "html" | "background" | "screen" | "kit"> => { const root = rootOf(own), wide = c.place === "web" && /\bc phone\b/.test(root); // the same component, which the kit lays out in two halves where there is room
    return { kit: true, html: withKit(wide ? own.replace(/(class="[^"]*\bc phone)(?! web\b)/, "$1 web") : own), background: groundOf(own), screen: wide ? "web" : !/\bwindow\b/.test(root) ? "part" : c.place === "phone" ? "phone" : screenFor(text) === "tablet" ? "tablet" : "web" }; };
  if (start) drafts.set(c.id, { name: "", ...dress(start.html) }); // only its shape is seen, until theirs is there
  const draw = () => remixed ? now(`Rebuilding ${remixed.title} your way`, `Rebuilt ${remixed.title} your way`) : again ? now("Making your change", "Made your change") : now("Drawing it", "Drew it");

  let tries = 0, last = "", source = code ?? start?.html ?? "", said = "", looked = false, turned = false, strayed = false, waiting: Version | null = null, wrote = "", drawn = 0, drawnAt = 0;
  /** What is written so far gives the grey shapes their real places. */
  const follow = () => { const own = sofar(written(wrote).html); if (own.length - drawn < 160 || Date.now() - drawnAt < 900) return; drawn = own.length; drawnAt = Date.now(); drafts.set(c.id, { name: "", ...dress(own) }); bump(); };
  const publish = (v: Version) => { waiting = null; if (t.version === undefined) t.version = c.versions.push(v) - 1; else c.versions[t.version] = v; if (c.versions.length === 1) c.title = v.name; };

  const tools: ToolSource = {
    async listTools() { return [tool(kit, live)]; },
    async callTool(name, args) {
      signal.throwIfAborted(); // a wallet may answer after the visitor pressed Stop
      if (t.version !== undefined) { enough.abort(); throw new Error("It is already shown."); } // some models never stop calling
      if (name !== "show_component") throw new Error(`Unknown tool ${name}`);
      const changes = String(args.changes ?? ""), html = String(args.html ?? "").trim() || changes.trim() ? String(args.html ?? "") : written(wrote).html; wrote = "";
      const own = mend(html.trim() || !changes.trim() || !source ? html : patch(source, changes)).replace(/<script(?: [^>]*)?>(?:(?!<\/script>)[\s\S])*$/i, "$&\n</script>").replace(/>[^<>]*$/, ">"); // some forget to close it, some write their ideas under it
      if (!own.trim()) throw new Error("html is empty.");
      if (start?.keep && !strayed && !own.includes(start.keep)) { strayed = true; throw new Error(`That is not made from the finished piece. Keep its layout and its classes, and send only "changes" to the piece they gave you: the names, the words, the photos, the prices, the --main colour, and what they asked for that it lacks.`); }
      source = own; if (!tries) said = String(args.answer ?? "").trim(); // the ones after a repair only say what was wrong
      if (own.length > 60000) throw new Error("html is over 60,000 characters. Make the component smaller.");
      const root = rootOf(own), asked = backdrop(args.background);
      const made: Pick<Version, "html" | "background" | "screen" | "kit"> = kit ? dress(own)
        : { html: own, background: /\bdark\b/.test(root) && !asked.includes("gradient") && !isDark(asked) ? "#0f0f0f" : asked, screen: ["part", "web", "tablet", "phone"].includes(String(args.screen)) ? args.screen as Screen : c.versions.length ? screenOf(c.versions.at(-1)!) : screenFor(text) };
      if (kit && !turned && frame && (frame === "window") !== /\bwindow\b/.test(root)) { turned = true; throw new Error(frame === "window" ? `They asked for a page. Build it again with the root "c window".` : `They asked for one component, not a page. Build only that, with the root "c part" or "c phone".`); }
      const v: Version = { name: String(args.name || "Your component").slice(0, 48), ...made, next: Array.isArray(args.next) ? args.next.filter((x) => typeof x === "string" && x.trim()).map((x) => (x as string).trim().replace(/\.$/, "")) : [] };
      drafts.set(c.id, v); end(); now(`Trying it ${where} and pressing every button`, `Tried it ${where}`);
      const r = await check(v, signal); signal.throwIfAborted(); tries++;
      if (kit) r.problems.unshift(...unknown(own).map((fix) => ({ plain: "a photo or an icon that does not exist", fix })), ...(/\bc (phone|window|part)\b/.test(root) ? [] : [{ plain: "a missing frame", fix: 'The root needs the class "c phone", "c window" or "c part".' }]));
      const left = start?.gone.filter((w) => own.includes(w)) ?? []; if (left.length) r.problems.unshift({ plain: "words of the piece it started from", fix: `Still there from the piece: ${left.join(", ")}. Put something of their own in each place.` });
      const found = r.problems.map((p) => p.fix).join("\n- "), same = found === last; last = found;
      if (!found && careful && !looked) {
        looked = true; waiting = v; end(`Tried it ${where} and pressed every button`); now("Looking at it once more with fresh eyes", "Looked at it once more with fresh eyes");
        return SECOND_LOOK;
      }
      const close = tries > 1 && r.problems.every((p) => p.plain === "uneven spacing"); // distances are worth one more round, not a long wait
      if (!found || same || close || tries >= 5) {
        publish(v);
        end(found ? `Tried it ${where}` : r.pressed ? `Tried it ${where} and pressed ${r.pressed === 1 ? "the button" : `all ${r.pressed} buttons`}` : `Tried it ${where}`, found ? `Still there: ${r.problems.map((p) => p.plain).join(", ")}` : undefined, found ? "fix" : "ok");
        if (found && !close) said = `${said || `${v.name} is here.`} Not right yet: ${[...new Set(r.problems.map((p) => p.plain))].join(", ")}.`;
        enough.abort(); // its sentence came with the component, so nobody waits for one more answer
        return "Shown to the visitor.";
      }
      waiting = v;
      end(`Found ${r.problems.length === 1 ? "something" : `${r.problems.length} things`} to fix`, [...new Set(r.problems.map((p) => p.plain))].join(", "), "fix");
      now(r.problems.length === 1 ? "Fixing it" : "Fixing them", r.problems.length === 1 ? "Fixed it" : "Fixed them");
      return `Not shown yet. Fix all of these at the root, then call show_component again with "changes", only the parts that differ:\n- ${found}`;
    },
  };

  const asked: ChatMessage[] = [...compact(c.messages), { role: "user", content: start ? startAsk(text, start) : question }];
  if (!again) t.steps.push({ doing: "", done: remixed ? `Read ${remixed.title}` : start ? `Read the rules and started from our ${start.name}` : kinds.length ? `Read the rules and how a good ${kindNames(kinds)} is made` : "Read your request and the rules", state: "ok" });
  draw();
  const either = AbortSignal.any([signal, enough.signal]);
  const stopped = new Promise<never>((_, no) => either.addEventListener("abort", () => no(either.reason))); // so Stop does not wait for the wallet
  try {
    const talk: ChatMessage[] = [{ role: "system", content: (kit ? systemFor(kinds, frame === "part" && c.place === "web" && /price|table|chart/.test(kindOf(text)) ? "wide" : frame, live, frame === "window" || /\bc window\b/.test(code ?? "") ? undefined : c.place) : PLAIN) + (careful ? CAREFUL : "") }, ...asked], added: ChatMessage[] = [];
    for (let round = 0; round < 6; round++) {
      added.push(...await Promise.race([stopped, runConversation({ session, signal: either, tools, maxSteps: 14, messages: [...talk, ...added],
        onText(d) { if (either.aborted) return; if (t.version !== undefined) drop(); if (!live) { t.answer += d; return bump(); } wrote += d; const { html, said: words } = written(wrote); if (html) follow(); if (words !== t.answer) { t.answer = words; bump(); } },
        onToolCall() { if (!either.aborted) t.answer = ""; } })]));
      if (!live || !written(wrote).html) break;
      added.push({ role: "user", content: String(await tools.callTool("show_component", { name: text[0].toUpperCase() + text.slice(1, 48), answer: t.answer }).catch((e: Error) => { either.throwIfAborted(); return e.message; })) }); // it wrote the component and stopped there: that counts as showing it
    }
    drop(); if (waiting) publish(waiting);
    const say = added.findLast((m) => m.role === "assistant"); t.answer = (typeof say?.content === "string" && written(say.content).said) || t.answer;
    c.messages = [...asked.slice(0, -1), { role: "user", content: text }, ...added]; t.state = "done";
  } catch (e) {
    drop(); if (waiting) publish(waiting);
    t.state = signal.aborted ? "stopped" : enough.signal.aborted ? "done" : "failed"; t.answer = t.state === "done" ? said || `${c.versions[t.version!].name} is ready.` : "";
    if (t.state === "failed") {
      const s = answeringState(client.state);
      t.problem = e instanceof WalletRequestError && e.code === "answer_interrupted" ? whyStopped(e, s?.providerName ?? "Your AI") : e instanceof WalletRequestError || navigator.onLine === false ? failureText(e, { account: s?.providerName ?? "Your AI", host: client.walletHost, messages: builtInFailureMessages.en }) : `Your AI stopped answering. ${(e as Error).message}`;
    }
    remember(c, t);
  }
  t.took = Math.round((Date.now() - t.at) / 1000); c.at = Date.now();
  runs.delete(c.id); drafts.delete(c.id); changed();
}

/** The library says only that an answer stopped. Why it stopped decides what helps. */
function whyStopped(e: WalletRequestError, who: string) {
  if (/token limit|finish reason length/.test(e.message)) return `${who} stopped because the answer got too long for it. Ask for something smaller, or use another AI.`;
  if (/finish signal|no byte|load failed|failed to fetch|network|abort/i.test(e.message)) return `The connection to ${who} closed before the answer was finished. Keep this page open until it is done, then try again.`;
  return `${who} stopped before the answer was finished. It said: ${e.message.replace(/^[^:]{1,20}: /, "").slice(0, 160)}`;
}

/** Asks the last question again after it failed or was stopped. */
export function retry(c: Chat, careful: boolean) {
  const t = c.turns.pop()!;
  c.messages.splice(-2);
  return ask(c, t.ask, careful, t.shown);
}
