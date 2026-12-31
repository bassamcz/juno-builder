import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Tooltip } from "@base-ui/react/tooltip";
import { Popover } from "@base-ui/react/popover";
import { Combobox } from "@base-ui/react/combobox";
import { AiConnectProvider, builtInWebMessages, useAiConnect } from "@tensorpass/aiconnect-react";
import { answeringState } from "@tensorpass/aiconnect";
import { ArrowUp, Brain, Check, ChevronDown, Copy, History, LayoutGrid, LogOut, MessageSquare, RefreshCw, Repeat2, Search, Sparkles, Square, SquarePen, X } from "lucide-react";
import "@tensorpass/aiconnect-react/styles.css";
import "./app.css";
import { IDEAS, PROMISES, REMIX_IDEAS, VERBS, type Idea } from "./rules";
import { fonts, around, page, screenOf, split, type Version } from "./frame";
import { Fit, Stage, windowOf, type Size } from "./stage";
import { extent, measure, named, opensOn, type Place, type Screen } from "./sketch";
import * as store from "./store";
import { Television } from "./tv";
import type { Chat, Piece, Step, Turn } from "./store";

// ---- addresses: # is home and a new chat, #c/<id> a chat, #p/<id> a finished piece to remix
const go = (to: string) => { location.hash = to; };
const useHash = () => useSyncExternalStore((f) => (addEventListener("hashchange", f), () => removeEventListener("hashchange", f)), () => location.hash.slice(1));

function Tip({ text, children }: { text: string; children: React.ReactElement<Record<string, unknown>> }) {
  return <Tooltip.Root><Tooltip.Trigger render={children} />
    <Tooltip.Portal><Tooltip.Positioner sideOffset={6} className="over"><Tooltip.Popup className="tip">{text}</Tooltip.Popup></Tooltip.Positioner></Tooltip.Portal></Tooltip.Root>;
}

// ---- the question box
const drafts = new Map<string, string>(Object.entries(JSON.parse(sessionStorage["juno-drafts"] ?? "{}")));
const HINTS = ["A checkout form for a flower shop", "A chart of rain this week", "A player for a cat radio station"];
const keepDraft = (at: string, v: string) => { drafts.set(at, v); sessionStorage["juno-drafts"] = JSON.stringify(Object.fromEntries(drafts)); };

/** On a phone everything is made for a phone: a web page cannot be judged on a screen that small. */
const onPhone = () => matchMedia("(max-width:560px)").matches;
const placeNow = (): Place => onPhone() || localStorage["juno-place"] === "phone" ? "phone" : "web";

function Composer({ at, big, hint, ideas, busy, onStop, send }: { at: string; big?: boolean; hint: string; ideas?: Idea[]; busy?: boolean; onStop?: () => void; send: (text: string) => void }) {
  const [text, setText] = useState(drafts.get(at) ?? ""), [careful, setCareful] = useState(localStorage["juno-careful"] === "1");
  const field = useRef<HTMLTextAreaElement>(null);
  const [place, setPlace] = useState(placeNow), choose = (p: Place) => { setPlace(p); localStorage["juno-place"] = p; };
  const put = (v: string) => { const said = named(v); if (big && !onPhone() && said && said !== named(text)) choose(said); setText(v); keepDraft(at, v); }; // "for iPhone" turns the switch
  useLayoutEffect(() => { const f = field.current!; f.style.height = "0"; f.style.height = Math.min(f.scrollHeight, 220) + "px"; }, [text]);
  useEffect(() => { if (matchMedia("(pointer:fine)").matches) field.current!.focus({ preventScroll: true }); }, [at]);
  useEffect(() => { const clear = () => setText(drafts.get(at) ?? ""); addEventListener("juno-sent", clear); return () => removeEventListener("juno-sent", clear); }, [at]);
  useEffect(() => { // the empty box types what you could ask for
    if (!big || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const says = [hint, ...HINTS]; let n = 0, at = hint.length, back = true, timer = 0;
    const step = () => {
      at += back ? -1 : 1; field.current!.placeholder = says[n].slice(0, at) || "\u200b";
      const full = !back && at === says[n].length; if (full) back = true; else if (!at) { back = false; n = (n + 1) % says.length; }
      timer = window.setTimeout(step, full ? 2600 : back ? 18 : 45);
    };
    timer = window.setTimeout(step, 2600); return () => clearTimeout(timer);
  }, [big, hint]);
  const submit = () => { if (text.trim() && !busy) send(text.trim()); };
  const chips = ideas && ideas.length > 0 && <div className="ideas" data-off={Boolean(text)}>{ideas.map(([label, ask]) => <button key={ask} type="button" onClick={() => { put(ask); field.current!.focus(); }}>{label}</button>)}</div>;
  return <>
    {!big && chips}
    <form className={big ? "ask big" : "ask"} onSubmit={(e) => { e.preventDefault(); submit(); }} onPointerDown={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); field.current!.focus(); } }}>
      <textarea ref={field} rows={1} value={text} placeholder={hint} aria-label={hint} onChange={(e) => put(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} />
      {big && chips}
      <div className="tools">
        <ModelButton />
        <Tip text={careful ? "On: it plans first and looks at its work a second time" : "Plans first and looks at its work a second time. Slower, and uses more of your AI"}>
          <button type="button" className="pill" aria-label="Think longer" aria-pressed={careful} onClick={() => { setCareful(!careful); localStorage["juno-careful"] = careful ? "" : "1"; }}><Brain /><span>Think longer</span></button>
        </Tip>
        <i />
        {big && !onPhone() && <div className="switch" role="group" aria-label="Made for">{(["web", "phone"] as const).map((p) => <button key={p} type="button" aria-pressed={p === place} onClick={() => choose(p)}>{p === "web" ? "Web" : "Phone"}</button>)}</div>}
        {busy ? <Tip text="Stop"><button type="button" className="round" aria-label="Stop" onClick={onStop}><Square className="solid" /></button></Tip>
          : <button className="round" aria-label="Send" disabled={!text.trim()}><ArrowUp /></button>}
      </div>
    </form>
  </>;
}

// ---- whose AI answers, and with which model
const nice = (m = "") => m.split("/").pop()!.replace(/:.*/, "").replace(/(\d)-(?=\d\b)/g, "$1.").replace(/[-_]/g, " ").replace(/\b(gpt|glm)\b/gi, (x) => x.toUpperCase()).replace(/\b[a-z]/g, (x) => x.toUpperCase());
type Model = { value: string; label: string };
let models: Promise<Model[]> | undefined;
const loadModels = () => models ??= fetch("https://openrouter.ai/api/v1/models").then((r) => r.json()).then((j) => [{ value: "openrouter/auto", label: "Best for the request" },
  ...j.data.filter((m: any) => m.supported_parameters?.includes("tools") && !/batch/i.test(m.id + m.name) && m.id !== "openrouter/auto").map((m: any) => ({ value: m.id, label: m.name }))]).catch((e) => { models = undefined; throw e; });

/** TensorPass gives its level as the model ("quick"), which says nothing to a visitor: signed in, it goes by its own name. */
const whoAnswers = (s: { account?: string; status?: string; model?: string; providerName?: string }) => (s.account === "tensorpass" && s.status === "connected" ? "" : nice(s.model)) || s.providerName || "";

function ModelButton() {
  const { state, client, openPicker } = useAiConnect(), on = answeringState(state), [open, setOpen] = useState(false);
  // After a refresh the page looks for the visitor's AI for a moment. It says who that was, and never asks a signed in visitor to sign in.
  const looking = state.status === "checking", name = state.status === "connected" ? whoAnswers(state) : "";
  useEffect(() => { if (name) localStorage["juno-ai"] = name; else if (!/^(checking|connecting|signingIn)$/.test(state.status)) localStorage.removeItem("juno-ai"); }, [name, state.status]);
  if (!on) return <button type="button" className="pill" onClick={async () => { if (!looking || !answeringState(await client.settledState())) openPicker(); }}><Sparkles /><span>{looking ? localStorage["juno-ai"] || "Choose your AI" : state.status === "connecting" || state.status === "signingIn" ? "Connecting" : "Choose your AI"}</span></button>;
  if (on.account === "openrouter") return <OpenRouter open={open} setOpen={setOpen} />;
  const run = (f: () => unknown) => () => { setOpen(false); void f(); }, plan = on.account === "tensorpass" && state.status === "connected", who = plan ? on.providerName : whoAnswers(on);
  return <Popover.Root open={open} onOpenChange={setOpen}>
    <Popover.Trigger className="pill who" aria-label={plan ? `${who}. Change AI` : `${on.providerName}, ${nice(on.model)}. Change AI or model`}><span>{who}</span><ChevronDown /></Popover.Trigger>
    <Popover.Portal><Popover.Positioner side="top" align="start" sideOffset={8} className="over"><Popover.Popup className="pop">
      {on.account ? null : <button className="row" onClick={run(async () => { await client.disconnect(); await client.connect(); })}><RefreshCw /><span>Change AI or model<small>Opens your AI Wallet, where the model and its thinking level are set</small></span></button>}
      {state.status === "connected" && state.otherSource && <button className="row" onClick={run(() => client.answerWith(state.otherSource === "wallet" ? "wallet" : "web"))}><Repeat2 /><span>Answer with {state.otherSource === "wallet" ? "AI Wallet" : "my other account"}</span></button>}
      {on.account === "tensorpass" && state.status !== "connected" && <button className="row" onClick={run(openPicker)}><Sparkles /><span>Use my own AI</span></button>}
      {plan && <button className="row" onClick={run(async () => { await client.signOut(); openPicker(); })}><Sparkles /><span>Use another AI<small>Signs you out of TensorPass first</small></span></button>}
      {state.status === "connected" && <button className="row" onClick={run(() => client.disconnect())}><LogOut /><span>Sign out</span></button>}
    </Popover.Popup></Popover.Positioner></Popover.Portal>
  </Popover.Root>;
}

function OpenRouter({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const { client } = useAiConnect(), [list, setList] = useState<Model[]>([]), [failed, setFailed] = useState(false);
  useEffect(() => { if (open && !list.length) { setFailed(false); loadModels().then(setList, () => setFailed(true)); } }, [open]);
  const id = store.model || "openrouter/auto", value = list.find((m) => m.value === id) ?? null;
  return <Combobox.Root items={list} value={value} open={open} onOpenChange={setOpen} onValueChange={(m: Model | null) => { if (m) store.pickModel(m.value); }}>
    <Combobox.Trigger className="pill who" type="button" aria-label="Model"><span>{id === "openrouter/auto" ? "OpenRouter" : nice(id)}</span><ChevronDown /></Combobox.Trigger>
    <Combobox.Portal><Combobox.Positioner side="top" align="start" sideOffset={8} className="over"><Combobox.Popup className="pop models">
      <label className="find"><Search /><Combobox.Input placeholder="Find a model" aria-label="Find a model" /></label>
      <Combobox.Empty className="none">{failed ? "The models did not load. Close this and open it again." : list.length ? "No model with that name." : "Loading models"}</Combobox.Empty>
      <Combobox.List className="list">{(m: Model) => <Combobox.Item key={m.value} value={m} className="row"><span>{m.label}</span><Combobox.ItemIndicator><Check /></Combobox.ItemIndicator></Combobox.Item>}</Combobox.List>
      <button type="button" className="row foot" onClick={() => { setOpen(false); void client.signOut(); }}><LogOut /><span>Sign out of OpenRouter</span></button>
    </Combobox.Popup></Combobox.Positioner></Combobox.Portal>
  </Combobox.Root>;
}

// ---- the AI at work
const clock = (s: number) => s < 60 ? `${s} s` : `${(s / 60) | 0} min ${s % 60} s`;

function Work({ turn }: { turn: Turn }) {
  const busy = turn.state === "run", [open, setOpen] = useState(busy), [verb, setVerb] = useState(() => (Math.random() * VERBS.length) | 0), [, tock] = useState(0);
  useEffect(() => {
    if (!busy) { const t = setTimeout(() => setOpen(false), 1200); return () => clearTimeout(t); } // folds once there is a result to look at
    const a = setInterval(() => setVerb((v) => (v + 1 + ((Math.random() * (VERBS.length - 1)) | 0)) % VERBS.length), 3200), b = setInterval(() => tock((n) => n + 1), 1000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [busy]);
  const secs = turn.took ?? Math.round((Date.now() - turn.at) / 1000);
  const head = busy ? <span className="verb" key={verb}>{VERBS[verb]}</span> : <span>{turn.state === "stopped" ? "Stopped" : turn.state === "failed" ? "Something went wrong" : `Done in ${clock(secs)}`}</span>;
  return <div className="worklog">
    <button className="head" aria-expanded={open} disabled={busy || !turn.steps.length} onClick={() => setOpen(!open)}>
      {busy && <i className="ring" />}{head}{busy ? <time>{clock(secs)}</time> : turn.steps.length > 0 && <ChevronDown />}
    </button>
    <div className="fold" data-open={open} inert={!open}><ol>{turn.steps.map((s, i) => <StepRow key={i} step={s} />)}</ol></div>
    <span className="sr" aria-live="polite">{turn.steps.at(-1)?.state === "run" ? turn.steps.at(-1)!.doing : ""}</span>
  </div>;
}
const StepRow = ({ step }: { step: Step }) => <li data-state={step.state}><b>{step.state === "ok" ? <Check /> : step.state === "fix" ? <Repeat2 /> : null}</b><span>{step.state === "run" ? step.doing : step.done}{step.detail && <small>{step.detail}</small>}</span></li>;

const Rich = ({ text }: { text: string }) => <>{text.split(/\n{2,}/).map((p, i) => <p key={i}>{p.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((s, k): ReactNode => s.startsWith("**") ? <strong key={k}>{s.slice(2, -2)}</strong> : s.startsWith("`") ? <code key={k}>{s.slice(1, -1)}</code> : s)}</p>)}</>;

function Talk({ chat, shown, show, careful }: { chat: Chat; shown: number; show: (i: number) => void; careful: () => boolean }) {
  const log = useRef<HTMLDivElement>(null), stick = useRef(true), last = chat.turns.at(-1);
  useLayoutEffect(() => { if (stick.current) log.current!.scrollTop = 1e9; });
  useEffect(() => { const l = log.current!, size = new ResizeObserver(() => { if (stick.current) l.scrollTop = 1e9; }); size.observe(l); return () => size.disconnect(); }, []);
  return <div className="log" ref={log} onScroll={(e) => { const l = e.currentTarget; stick.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }}>
    {chat.turns.map((t) => <article key={t.at}>
      <p className="mine">{t.ask}</p>
      <Work turn={t} />
      {t.version !== undefined && chat.versions[t.version] && <button className="made" aria-pressed={shown === t.version} onClick={() => show(t.version!)}><LayoutGrid /><span>{chat.versions[t.version].name}<small>Version {t.version + 1}</small></span></button>}
      {t.answer && (t.state !== "run" || t.version !== undefined) && <div className="said"><Rich text={t.answer} /></div>}
      {t.problem && <p className="wrong">{t.problem}</p>}
      {t === last && (t.state === "failed" || t.state === "stopped") && <button className="line" onClick={() => store.retry(chat, careful())}><RefreshCw />Try again</button>}
    </article>)}
  </div>;
}

// ---- code
// shortcut: one pattern colours tags, comments, strings, keywords and numbers; use a real highlighter if more languages come.
const TOKEN = /(\/\*[\s\S]*?\*\/|(?<![:\w])\/\/.*|<!--[\s\S]*?-->)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(<\/?[a-z][\w-]*|\/?>|\b(?:import|from|export|function|const|let|return|if|else|for|of|in|new|type|await|async|default|null|true|false|while|class)\b(?!=))|(\b\d+(?:\.\d+)?\b)/g;
function Paint({ text }: { text: string }) {
  const out: ReactNode[] = []; let at = 0;
  for (const m of text.matchAll(TOKEN)) { out.push(text.slice(at, m.index), <span key={m.index} className={m[1] ? "c" : m[2] ? "s" : m[3] ? "k" : "n"}>{m[0]}</span>); at = m.index + m[0].length; }
  return <>{out}{text.slice(at)}</>;
}

function CopyButton({ label, text, main, tip }: { label: string; text: string; main?: boolean; tip?: string }) {
  const [said, say] = useState(""), timer = useRef(0);
  const copy = async () => { try { await navigator.clipboard.writeText(text); say("Copied"); } catch { say("Copy was blocked"); } clearTimeout(timer.current); timer.current = window.setTimeout(() => say(""), 1600); };
  const b = <button className={main ? "line main" : "line"} onClick={copy}>{said === "Copied" ? <Check /> : <Copy />}<span aria-live="polite">{said || label}</span></button>;
  return tip ? <Tip text={tip}>{b}</Tip> : b;
}

type File = { name: string; text: string };
function Code({ files }: { files: File[] }) {
  const [at, setAt] = useState(0), f = files[Math.min(at, files.length - 1)], pre = useRef<HTMLPreElement>(null);
  const pick = (i: number) => { setAt(i); pre.current!.scrollTop = pre.current!.scrollLeft = 0; };
  return <div className="code">
    <div className="files"><div role="tablist" aria-label="Files" onKeyDown={(e) => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s) { const n = (at + s + files.length) % files.length; pick(n); (e.currentTarget.children[n] as HTMLElement).focus(); } }}>
      {files.map((x, i) => <button key={x.name} role="tab" aria-selected={x === f} tabIndex={x === f ? 0 : -1} onClick={() => pick(i)}>{x.name}</button>)}</div>
      <CopyButton key={f.name} label={`Copy ${f.name}`} text={f.text} /></div>
    <pre ref={pre} tabIndex={0} role="tabpanel" aria-label={f.name}><Paint text={f.text} /></pre>
  </div>;
}

const forAi = (name: string, files: File[], extra = "") => `Add this component, "${name}", to my project. Keep its look, its states and its motion exactly, and rewrite it in my project's framework and styling conventions.${extra}\n\n${files.map((f) => `${f.name}\n\n${f.text}`).join("\n\n")}`;
const filesOf = (v: Version): File[] => { const p = split(v.html), page = around(v); return [{ name: "HTML", text: p.html }, { name: "CSS", text: v.kit ? `${page}\n\n${p.css}` : `${p.kit.css}\n\n${p.css}${page && "\n\n" + page}` }, ...(p.js || (!v.kit && p.kit.js) ? [{ name: "JS", text: v.kit ? p.js : `${p.kit.js}\n\n${p.js}`.trim() }] : []), ...(v.kit ? [{ name: "Kit CSS", text: p.kit.css }, { name: "Kit JS", text: p.kit.js }] : [])]; };

/** As many of the AI's ideas as fit on one line: a letter is about 6.3 px, the rest of a button 32. */
const fitting = (next: string[] = []): Idea[] => { let room = 345; return next.slice(0, 3).filter((x) => (room -= x.length * 6.3 + 32) >= 0).map((x) => [x, x]); };

type View = "chat" | "see" | "code";
function Switch({ view, set, off }: { view: View; set: (v: View) => void; off: boolean }) {
  return <div className="switch" role="group" aria-label="View">
    <button className="phone" aria-pressed={view === "chat"} onClick={() => set("chat")}>Chat</button>
    <button aria-pressed={view === "see"} data-desk={view === "chat"} onClick={() => set("see")}>Preview</button>
    <button aria-pressed={view === "code"} disabled={off} onClick={() => set("code")}>Code</button></div>;
}

const SCREENS: [Screen, string][] = [["part", "Component"], ["web", "Web"], ["tablet", "Tablet"], ["phone", "Phone"]];
/** What it is made for, which the visitor can change to see it somewhere else. */
function Screens({ at, natural, place, set, size }: { at: Screen; natural: Screen; place?: Place; set: (s: Screen) => void; size: Size }) {
  const shown = SCREENS.filter(([s]) => s === "part" ? natural === "part" : !place || s === "phone" || natural !== "part"); // around a small one the web is only more background
  return <div className="screens">{place !== "phone" && <div className="switch" role="group" aria-label="Screen">
    {shown.map(([s, label]) => <button key={s} aria-pressed={s === at} onClick={() => set(s)}>{label}</button>)}</div>}
    <span>{size[0]} × {size[1]}</span></div>;
}

function Workspace({ chat, piece, send }: { chat?: Chat; piece?: Piece; send: (text: string) => void }) {
  const busy = store.running(chat?.id), turn = chat?.turns.at(-1), count = chat?.versions.length ?? 0;
  const [view, setView] = useState<View>(piece ? "see" : "chat"), [picked, setPicked] = useState<number | null>(null);
  const shown = picked ?? count - 1, version = chat?.versions[shown];
  const ready = turn?.version !== undefined ? chat!.versions[turn.version] : undefined;
  useEffect(() => { if (ready) { setPicked(null); setView((v) => v === "code" ? v : "see"); } }, [ready]); // a phone turns to the result
  useEffect(() => { if (turn?.state === "run") { setPicked(null); setView("chat"); } }, [turn?.at]);
  (Workspace as any).shown = version ? shown : undefined;
  const files = piece ? piece.files : version ? filesOf(version) : [], name = piece?.title ?? version?.name ?? "";
  const from = piece ?? store.pieces.find((p) => p.id === chat?.remix);
  const drawing = busy && turn!.version === undefined, step = turn?.steps.at(-1);
  const seen = (drawing && store.draft(chat!.id)) || version, natural = seen ? screenOf(seen) : chat && !from ? opensOn(turn?.ask ?? "", chat.place) : "part";
  const [pick, setPick] = useState<Screen | null>(null), [own, setOwn] = useState<Size>(), screen = pick ?? natural, size = windowOf(screen, own);
  useEffect(() => setPick(null), [natural]);
  useEffect(() => { // an iPhone lays its keyboard over the page: the work view ends above it, so the tabs and the last words stay in sight
    const v = visualViewport, root = document.documentElement.style; if (!v) return;
    const fit = () => { const typing = document.activeElement?.matches(".side textarea") && v.scale < 1.05 && v.height > 300 && v.height < document.documentElement.clientHeight - 120; if (typing) { root.setProperty("--vh", `${v.height}px`); scrollTo(0, 0); } else root.removeProperty("--vh"); };
    v.addEventListener("resize", fit); v.addEventListener("scroll", fit);
    return () => { v.removeEventListener("resize", fit); v.removeEventListener("scroll", fit); root.removeProperty("--vh"); };
  }, []);
  return <div className="work" data-view={view}>
    <section className="card side" aria-label="Chat">
      <div className="bar"><h1>{from ? "Remix" : chat!.title}</h1>{from && <span>{from.title}</span>}</div>
      {chat ? <Talk key={chat.id} chat={chat} shown={shown} show={(i) => { setPicked(i); setView("see"); }} careful={() => localStorage["juno-careful"] === "1"} />
        : <div className="log" />}
      <div className="foot"><Composer at={chat?.id ?? "p/" + piece!.id} key={chat?.id ?? piece!.id} busy={busy} onStop={() => store.stop(chat!.id)} send={send}
        hint={count ? "Ask for a change" : from ? "What should change?" : "Describe a component"} ideas={piece ? REMIX_IDEAS : busy ? undefined : fitting(version?.next)} /></div>
    </section>
    <section className="card result" aria-label="Component">
      <div className="bar"><Switch view={view} set={setView} off={!files.length} />{view !== "code" && <Screens at={screen} natural={natural} place={chat?.place} set={setPick} size={screen === "part" && own ? own : size} />}<h2><span data-twice={name === (from ?? chat)?.title}>{name}</span>{count > 1 && !piece && <small>Version {shown + 1} of {count}</small>}</h2>
        {files.length > 0 && <div className="take">
          <button className="line asks" onClick={() => { flushSync(() => setView("chat")); document.querySelector<HTMLElement>(".side textarea")!.focus(); }}>{piece ? "What should change?" : "Ask for a change"}</button>
          <CopyButton label="Copy for your AI" tip="The code with a note that tells your coding AI to add it to your project" text={forAi(name, files, piece?.shadcn.length ? ` It uses these shadcn/ui components: ${piece.shadcn.join(", ")}.` : "")} />
          <CopyButton main label="Copy code" tip={piece ? "All its files" : "HTML, CSS and JS in one file that runs on its own"} text={piece ? store.codeOf(piece) : page(version!)} /></div>}
      </div>
      <div className="body"><div className="see" hidden={view === "code"}>{piece ? <Fit size={size} screen={screen} moved={pick !== null}><iframe className="fresh" title={piece.title} src={`pieces/${piece.id}.html?Theme=light`} onLoad={(e) => { const f = e.currentTarget, doc = f.contentDocument!; doc.head.append(Object.assign(document.createElement("style"), { textContent: "html{scrollbar-width:none}" })); setTimeout(() => { setOwn(extent(measure(doc), doc.body.scrollHeight > f.clientHeight ? doc.body.scrollHeight : 0)); f.classList.remove("fresh"); }, 200); }} /></Fit>
        : <Stage key={chat!.id} version={seen} size={size} screen={screen} moved={pick !== null} onOwn={setOwn} busy={drawing} ask={turn?.ask ?? ""} place={chat!.place} like={from && `pieces/${from.id}.html?Theme=light`} caption={step?.state === "run" ? step.doing : ""} />}</div>
        {view === "code" && files.length > 0 && <Code key={name + shown} files={files} />}</div>
    </section>
  </div>;
}

function Home({ send }: { send: (text: string) => void }) {
  return <div className="home">
    <div className="sky" />
    <div className="hero"><h1>Build custom components.<span>Our references and rules, your AI.</span></h1><Composer at="" big hint="Describe a component" ideas={IDEAS} send={send} /></div>
    <Television open={go} />
    <h2 id="featured">Featured</h2>
    <p>Open one to use it or remix it.</p>
    <div className="tray refs">{store.pieces.map((r) => <button key={r.id} onClick={() => go("p/" + r.id)}><img src={`thumbs/${r.id}.png?v=${PICTURES}`} alt="" loading="lazy" /><span><b>{r.title}</b>{r.purpose}</span></button>)}
      {store.piecesFailed && <p className="none">The pieces did not load. Reload the page.</p>}</div>
    <h2>The rules it follows</h2>
    <ul className="rules">{PROMISES.map((t) => <li key={t}><Check />{t}</li>)}</ul>
  </div>;
}

function Chats({ now }: { now: string }) {
  const [open, setOpen] = useState(false), list = store.allChats(), away = useRef(0);
  if (!list.length) return null;
  const mouse = { // a mouse that leaves closes it; a finger or the keyboard closes it as usual
    onPointerEnter: () => clearTimeout(away.current),
    onPointerLeave: (e: React.PointerEvent) => { clearTimeout(away.current); if (e.pointerType === "mouse") away.current = window.setTimeout(() => setOpen(false), 220); },
  };
  return <Popover.Root open={open} onOpenChange={setOpen}>
    <Popover.Trigger className="line" aria-label="Chats" {...mouse}><History /><span className="wide">Chats</span></Popover.Trigger>
    <Popover.Portal><Popover.Positioner align="end" sideOffset={8} className="over"><Popover.Popup className="pop chats" {...mouse}><div className="list">
      {list.map((c) => <button key={c.id} className="row" aria-current={now === "c/" + c.id ? "page" : undefined} onClick={() => { setOpen(false); go("c/" + c.id); }}><MessageSquare /><span>{c.title}<small>{store.running(c.id) ? "Working on it" : new Date(c.at).toLocaleString("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })}</small></span></button>)}</div>
      <p className="note">Saved in this browser only</p>
    </Popover.Popup></Popover.Positioner></Popover.Portal>
  </Popover.Root>;
}

declare const PICTURES: string; // from build.mjs
type Pending = { text: string; at: string };
function App() {
  useSyncExternalStore(store.subscribe, store.snapshot);
  const hash = useHash(), { client, state, isPickerOpen, openPicker } = useAiConnect(), waiting = useRef<Pending | null>(JSON.parse(sessionStorage["juno-waiting"] ?? "null"));
  const chat = hash.startsWith("c/") ? store.getChat(hash.slice(2)) : undefined, piece = hash.startsWith("p/") ? store.pieces.find((p) => p.id === hash.slice(2)) : undefined;
  const home = !chat && !piece;
  const hold = (p: Pending | null) => { waiting.current = p; if (p) sessionStorage["juno-waiting"] = JSON.stringify(p); else sessionStorage.removeItem("juno-waiting"); };

  const start = ({ text, at }: Pending) => {
    hold(null);
    const c = (at.startsWith("c/") && store.getChat(at.slice(2))) || (at.startsWith("p/") ? store.create(at.slice(2)) : store.create(undefined, placeNow()));
    keepDraft(at.startsWith("c/") ? c.id : at, "");
    void store.ask(c, text, localStorage["juno-careful"] === "1", at.startsWith("c/") ? (Workspace as any).shown : undefined);
    dispatchEvent(new Event("juno-sent"));
    if (location.hash.slice(1) !== "c/" + c.id) go("c/" + c.id);
  };
  const send = async (text: string) => {
    const p = { text, at: home ? "" : hash };
    if (answeringState(await client.settledState())) return start(p);
    hold(p); openPicker(); // the question goes out once their AI is connected
  };
  useEffect(() => { if (waiting.current && answeringState(state)) start(waiting.current); }, [state]);
  const was = useRef(false);
  useLayoutEffect(() => { // every AI at once, also on the way back from "How it works": the library starts with a few and has no setting for it
    const all = () => document.querySelector<HTMLElement>(".aic-choice-more[aria-expanded=false]")?.click(), seen = new MutationObserver(all);
    if (isPickerOpen) { all(); seen.observe(document.getElementById("app")!, { childList: true, subtree: true }); } return () => seen.disconnect();
  }, [isPickerOpen]);
  useEffect(() => { if (was.current && !isPickerOpen && !/^(connecting|signingIn|connected)$/.test(client.state.status)) hold(null); was.current = isPickerOpen; }, [isPickerOpen]);
  useLayoutEffect(() => { scrollTo(0, 0); document.title = home ? "Juno: build a component with your own AI" : `${chat?.title ?? piece?.title} | Juno`; }, [hash, chat?.title, piece]);

  return <Tooltip.Provider delay={350}>
    <nav className={home ? "in" : ""}><a href="#" className="logo">Juno</a>{!home && <b className="where">{chat?.title ?? piece?.title}</b>}<i />{home && <a className="line" href="https://tensorpass.app" target="_blank" rel="noopener">Powered by TensorPass</a>}{!home && <a className="line" href="#featured" aria-label="Library" onClick={(e) => { e.preventDefault(); go(""); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("featured")?.scrollIntoView())); }}><LayoutGrid /><span className="wide">Library</span></a>}
      <Chats now={hash} />{!home && <Tip text={chat ? "This one stays under Chats" : "Start from an empty box"}><button className="line" onClick={() => go("")}><SquarePen /><span>New chat</span></button></Tip>}</nav>
    {home ? <Home send={send} /> : <Workspace key={chat ? chat.id : hash} chat={chat} piece={piece} send={send} />}
  </Tooltip.Provider>;
}

const WORDS = { ...builtInWebMessages.en, connect: { ...builtInWebMessages.en.connect, continueWith: "{account}", withApp: "the TensorPass app", byExtension: "Ext", byApp: "App" } };
function Root() {
  useSyncExternalStore(store.subscribe, store.snapshot);
  return <AiConnectProvider client={store.client} webMessages={WORDS}><App /></AiConnectProvider>;
}
fonts.then(() => createRoot(document.getElementById("app")!).render(<Root />)); // the same file the page itself is set in, so nothing waits longer
