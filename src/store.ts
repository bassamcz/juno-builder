// The visitor's chats, kept in their browser, and the runs of their AI. A run belongs to its chat, not to the screen, so
// opening another chat never stops it.
import { AiConnect, answeringState, runConversation, WalletRequestError } from "@tensorpass/aiconnect";
import type { ChatMessage, ToolSource } from "@tensorpass/aiconnect";
import { builtInFailureMessages, failureText } from "@tensorpass/aiconnect-react";
import { CAREFUL, SECOND_LOOK, SYSTEM, remixAsk, withKit } from "./rules";
import { backdrop, check, isDark, screenOf, type Version } from "./frame";
import { screenFor, type Screen } from "./sketch";

export type Piece = { id: string; title: string; purpose: string; files: { name: string; text: string }[]; shadcn: string[] };
export type Step = { doing: string; done: string; detail?: string; state: "run" | "ok" | "fix" };
export type Turn = { ask: string; shown?: number; steps: Step[]; answer: string; version?: number; at: number; took?: number; state: "run" | "done" | "stopped" | "failed"; problem?: string };
export type Chat = { id: string; title: string; at: number; remix?: string; messages: ChatMessage[]; turns: Turn[]; versions: Version[] };

const KEY = "juno-chat:";
const chats = new Map<string, Chat>(), runs = new Map<string, AbortController>(), drafts = new Map<string, Version>(), listeners = new Set<() => void>();
let tick = 0;
export const subscribe = (f: () => void) => (listeners.add(f), () => void listeners.delete(f));
export const snapshot = () => tick;
const bump = () => { tick++; listeners.forEach((f) => f()); };

for (const k of Object.keys(localStorage)) if (k.startsWith(KEY)) try {
  const c: Chat = JSON.parse(localStorage[k]);
  for (const t of c.turns) if (t.state === "run") { t.state = "stopped"; t.steps = t.steps.filter((s) => s.state !== "run"); t.problem = "The page closed before this was finished."; remember(c, t); }
  for (const v of c.versions) if (/<style data-kit>(?![\s\S]*\n\.c\{)/.test(v.html)) v.html = withKit(v.html); // its root had its own name, so the colours of the kit were left out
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
const TOOLS = [
  { name: "get_reference", description: "Read one finished piece: what it is for and its full code in React and Tailwind.",
    inputSchema: { type: "object", properties: { id: { type: "string", description: "An id from the list of finished pieces" } }, required: ["id"] } },
  { name: "show_component", description: "Run your component on a phone, press every button, fill in every form, and show it to the visitor once it is clean. Returns what to fix. Always send the whole component.",
    inputSchema: { type: "object", properties: {
      name: { type: "string", description: "What it is, in one to three words, such as: Pricing toggle" },
      background: { type: "string", description: "What fills the whole page behind it, edge to edge: #ffffff, #0f0f0f for a dark component, or a CSS gradient in #rrggbb colours when they ask for a background" },
      screen: { type: "string", enum: ["part", "web", "tablet", "phone"], description: "What it is made for. web: a page, site, dashboard, desktop app, half of the screen or anything for a big or wide screen, shown in a window of 1280 by 800. tablet: 820 by 1180. phone: a screen of a mobile app, 390 by 844. part: one piece with no screen of its own, such as a card, a toggle, a list or a small form" },
      html: { type: "string", description: "One <style>, one root element with the class c, and one <script> if needed. No <html>, <head> or <body>." },
      next: { type: "array", items: { type: "string" }, description: "Exactly three changes this visitor would most likely ask for next, each two or three words and at most 14 characters, written as they would say it, such as: Add yearly. Never one they already asked for or that you offered before" } }, required: ["name", "background", "screen", "html", "next"] } },
];

const listed = () => `\n\nTHE FINISHED PIECES\n${pieces.map((p) => `- ${p.id}: ${p.title}. ${p.purpose}`).join("\n")}`;
export const codeOf = (r: Piece) => r.files.map((f) => `// ${f.name}\n${f.text}`).join("\n");

/** Old versions and references leave the conversation, so a long chat does not eat the visitor's usage. */
function compact(messages: ChatMessage[]): ChatMessage[] {
  let latest = true;
  return messages.toReversed().map((m): ChatMessage => {
    if (m.role === "tool" && typeof m.content === "string" && m.content.length > 3000) return { ...m, content: "(You read this earlier.)" };
    if (m.role !== "assistant" || !m.toolCalls?.length) return m;
    return { ...m, toolCalls: m.toolCalls.map((c) => {
      if (c.name !== "show_component") return c;
      if (latest) { latest = false; return c; }
      return { ...c, arguments: { ...c.arguments, html: "(an older version, left out)" } };
    }) };
  }).reverse();
}

/** A run that stopped halfway returns nothing, so the next question still needs to know what happened. */
function remember(c: Chat, t: Turn) {
  const v = t.version === undefined ? null : c.versions[t.version];
  c.messages.push({ role: "user", content: t.ask }, { role: "assistant", content: v ? `(The version on the page is "${v.name}":)\n${v.html}` : "(Stopped before anything was shown.)" });
}

export function create(remix?: string): Chat {
  return { id: crypto.randomUUID().slice(0, 8), title: "", at: Date.now(), remix, messages: [], turns: [], versions: [] };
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
  const question = remixed ? remixAsk(remixed.title, codeOf(remixed), text)
    : old ? `${text}\n\n(I am looking at an earlier version and want the change made to that one. This is it:)\n${old.html}` : text;
  const again = c.versions.length > 0;
  const draw = () => remixed ? now(`Rebuilding ${remixed.title} your way`, `Rebuilt ${remixed.title} your way`) : again ? now("Making your change", "Made your change") : now("Drawing it", "Drew it");

  let tries = 0, last = "", looked = false, waiting: Version | null = null;
  const publish = (v: Version) => { waiting = null; if (t.version === undefined) t.version = c.versions.push(v) - 1; else c.versions[t.version] = v; if (c.versions.length === 1) c.title = v.name; };

  const tools: ToolSource = {
    async listTools() { return TOOLS; },
    async callTool(name, args) {
      signal.throwIfAborted(); // a wallet may answer after the visitor pressed Stop
      if (name === "get_reference") {
        const r = pieces.find((x) => x.id === String(args.id));
        if (!r) throw new Error(`No piece has the id ${args.id}. Use an id from the list.`);
        drop(); t.steps.push({ doing: "", done: `Studied ${r.title}`, state: "ok" }); draw();
        return JSON.stringify({ title: r.title, purpose: r.purpose, code: codeOf(r) });
      }
      if (t.version !== undefined) { enough.abort(); throw new Error("It is already shown."); } // some models never stop calling
      if (name !== "show_component") throw new Error(`Unknown tool ${name}`);
      const own = String(args.html ?? ""), html = c.remix ? own : withKit(own), asked = backdrop(args.background), background = /class="c [^"]*\bdark\b/.test(own) && !asked.includes("gradient") && !isDark(asked) ? "#0f0f0f" : asked;
      if (!own.trim()) throw new Error("html is empty.");
      if (html.length > 60000) throw new Error("html is over 60,000 characters. Make the component smaller.");
      const v: Version = { name: String(args.name || "Your component").slice(0, 48), html, background, screen: ["part", "web", "tablet", "phone"].includes(String(args.screen)) ? args.screen as Screen : c.versions.length ? screenOf(c.versions.at(-1)!) : screenFor(text), next: Array.isArray(args.next) ? args.next.filter((x) => typeof x === "string" && x.trim()).map((x) => (x as string).trim().replace(/\.$/, "")) : [] };
      drafts.set(c.id, v); end(); now("Trying it on a phone and pressing every button", "Tried it on a phone");
      const r = await check(v, signal); signal.throwIfAborted(); tries++;
      const found = r.problems.map((p) => p.fix).join("\n- "), same = found === last; last = found;
      if (!found && careful && !looked) {
        looked = true; waiting = v; end("Tried it on a phone and pressed every button"); now("Looking at it once more with fresh eyes", "Looked at it once more with fresh eyes");
        return SECOND_LOOK;
      }
      if (!found || same || tries >= 5) {
        publish(v);
        end(found ? "Tried it on a phone" : r.pressed ? `Tried it on a phone and pressed ${r.pressed === 1 ? "the button" : `all ${r.pressed} buttons`}` : "Tried it on a phone", found ? `Still there: ${r.problems.map((p) => p.plain).join(", ")}` : undefined, found ? "fix" : "ok");
        now("Writing you a note", "");
        return `${found ? `Shown, but this is still there:\n- ${found}\nTell the visitor in plain words. Do not call show_component again.` : `Shown to the visitor. It ran clean on a phone, ${r.width} by ${r.height} px.`} Now write your short answer.`;
      }
      waiting = v;
      end(`Found ${r.problems.length === 1 ? "something" : `${r.problems.length} things`} to fix`, [...new Set(r.problems.map((p) => p.plain))].join(", "), "fix");
      now(r.problems.length === 1 ? "Fixing it" : "Fixing them", r.problems.length === 1 ? "Fixed it" : "Fixed them");
      return `Not shown yet. Fix all of these at the root, then call show_component again with the whole component:\n- ${found}`;
    },
  };

  const asked: ChatMessage[] = [...compact(c.messages), { role: "user", content: question }];
  if (!again) t.steps.push({ doing: "", done: remixed ? `Read ${remixed.title}` : "Read your request and the rules", state: "ok" });
  draw();
  const either = AbortSignal.any([signal, enough.signal]);
  const stopped = new Promise<never>((_, no) => either.addEventListener("abort", () => no(either.reason))); // so Stop does not wait for the wallet
  try {
    const added = await Promise.race([stopped, runConversation({ session, signal: either, tools, maxSteps: 14, messages: [{ role: "system", content: SYSTEM + listed() + (careful ? CAREFUL : "") }, ...asked],
      onText(d) { if (either.aborted) return; if (t.version !== undefined) drop(); t.answer += d; bump(); }, onToolCall() { if (!either.aborted) t.answer = ""; } })]);
    drop(); if (waiting) publish(waiting);
    const say = added.findLast((m) => m.role === "assistant"); t.answer = (typeof say?.content === "string" && say.content.trim()) || t.answer;
    c.messages = [...asked, ...added]; t.state = "done";
  } catch (e) {
    drop(); if (waiting) publish(waiting);
    t.state = signal.aborted ? "stopped" : enough.signal.aborted ? "done" : "failed"; t.answer = t.state === "done" ? `${c.versions[t.version!].name} is ready.` : "";
    if (t.state === "failed") {
      const s = answeringState(client.state);
      t.problem = e instanceof WalletRequestError || navigator.onLine === false ? failureText(e, { account: s?.providerName ?? "Your AI", host: client.walletHost, messages: builtInFailureMessages.en }) : `Your AI stopped answering. ${(e as Error).message}`;
    }
    remember(c, t);
  }
  t.took = Math.round((Date.now() - t.at) / 1000); c.at = Date.now();
  runs.delete(c.id); drafts.delete(c.id); changed();
}

/** Asks the last question again after it failed or was stopped. */
export function retry(c: Chat, careful: boolean) {
  const t = c.turns.pop()!;
  c.messages.splice(-2);
  return ask(c, t.ask, careful, t.shown);
}
