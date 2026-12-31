// The stage: while the AI works it holds the shape of what is being built, and the finished component takes that place.
import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { isDark, live, type Version } from "./frame";
import { extent, guess, measure, SIZES, wantsDark, type Bone, type Place, type Screen } from "./sketch";

const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
const HUES = [[255, 150, 110], [245, 128, 190], [150, 130, 255], [96, 170, 255], [96, 214, 180]];

const MOVE = 460, REVEAL = 620;
type Slot = { from: Bone; to: Bone; at: number; a: number; b: number };

/** Draws the shapes with a soft light passing through them. `aim` sends them to new places, `leave` uncovers what is above. */
function skeleton(canvas: HTMLCanvasElement) {
  const g = canvas.getContext("2d")!, born = performance.now(); let slots: Slot[] = [], raf = 0, w = 0, h = 0, aimed = 0, dark = false, out: { at: number; step: (y: number) => void; gone: () => void } | undefined;
  const size = new ResizeObserver(() => { const d = Math.min(3, devicePixelRatio * Number(canvas.parentElement?.dataset.zoom ?? 1)); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * d; canvas.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); });
  size.observe(canvas);
  const place = ({ from, to, at, a, b }: Slot, ms: number) => { const t = calm() ? 1 : Math.min(1, Math.max(0, (ms - at) / MOVE)), k = 1 - (1 - t) ** 4, mid = (p: number, q: number) => p + (q - p) * k; return { ...to, x: mid(from.x, to.x), y: mid(from.y, to.y), w: mid(from.w, to.w), h: mid(from.h, to.h), r: mid(from.r, to.r), a: mid(a, b) }; };
  const draw = (ms: number) => {
    g.clearRect(0, 0, w, h);
    const left = Math.min(w, ...slots.map((s) => s.to.x)), right = Math.max(0, ...slots.map((s) => s.to.x + s.to.w)), t = calm() ? 0 : ((ms - born) / 1900) % 1, x = left - 170 + (right - left + 340) * t;
    const light = g.createLinearGradient(x - 150, 0, x + 150, 90), base = dark ? [46, 46, 46] : [233, 233, 233], strong = dark ? 0.34 : 0.42;
    light.addColorStop(0, `rgb(${base})`); light.addColorStop(1, `rgb(${base})`);
    if (!calm()) HUES.forEach((c, i) => light.addColorStop(0.2 + i * 0.15, `rgb(${base.map((v, k) => v + (c[k] - v) * strong * Math.sin(((i + 1) / 6) * Math.PI) | 0)})`));
    const root = slots.find((s) => s.b && s.to.card !== undefined), k = root && place(root, ms), near = (p: number, q: number) => Math.abs(p - q) < 2;
    for (const s of slots) {
      const b = place(s, ms); if (b.a < 0.01) continue;
      g.globalAlpha = b.a; g.beginPath(); const r = Math.max(0, Math.min(b.r, b.w / 2, b.h / 2)), top = k && near(b.y, k.y), foot = k && near(b.y + b.h, k.y + k.h), left = k && near(b.x, k.x), right = k && near(b.x + b.w, k.x + k.w);
      g.roundRect(b.x, b.y, Math.max(0, b.w), Math.max(0, b.h), k ? [[top, left], [top, right], [foot, right], [foot, left]].map(([p, q]) => p && q ? Math.max(r, k.r) : r) : r); // what fills a corner of the component has that corner
      if (b.card === undefined) { g.fillStyle = light; g.fill(); continue; }
      if (b.card) { g.fillStyle = b.card; g.fill(); } else if (!b.line) { g.fillStyle = dark ? "#242424" : "#f5f5f5"; g.fill(); }
      if (b.line) { g.strokeStyle = dark ? "#303030" : "#e6e6e6"; g.stroke(); }
    }
    g.globalAlpha = 1;
    if (out) {
      const p = calm() ? 1 : Math.min(1, Math.max(0, (ms - Math.max(out.at, aimed + MOVE)) / REVEAL)), top = Math.min(h, ...slots.map((s) => s.to.y)), foot = Math.max(0, ...slots.map((s) => s.to.y + s.to.h));
      out.step(top + (foot - top + 90) * (p * p * (3 - 2 * p)));
      if (p >= 1) { size.disconnect(); return out.gone(); }
    }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  return {
    aim(next: Bone[], onDark: boolean) {
      const ms = performance.now(), now = slots.map((s) => place(s, ms)).filter((b) => b.a > 0.02), free = new Set(now), mid = (b: Bone) => [b.x + b.w / 2, b.y + b.h / 2];
      g.fillStyle = next.find((b) => b.card)?.card || (onDark ? "#111111" : "#ffffff"); // the canvas turns any colour into #rrggbb
      const c = String(g.fillStyle), n = parseInt(c.slice(1), 16); dark = c[0] === "#" ? ((n >> 16) + ((n >> 8) & 255) + (n & 255)) / 3 < 128 : onDark;
      slots = next.map((to, i) => { // each new place takes the nearest shape that is still free
        let best: (typeof now)[number] | undefined, near = 220;
        for (const b of free) { const d = (b.card === undefined) === (to.card === undefined) ? Math.hypot(mid(b)[0] - mid(to)[0], mid(b)[1] - mid(to)[1]) + Math.abs(b.w - to.w) * 0.3 : 1e9; if (d < near) { near = d; best = b; } }
        if (best) { free.delete(best); return { from: best, to, at: ms, a: best.a, b: 1 }; }
        return { from: to.card === undefined ? { ...to, w: to.w * 0.35 } : to, to, at: ms + (now.length ? 100 : Math.min(i * 32, 600)), a: 0, b: 1 };
      });
      slots.unshift(...[...free].map((b) => ({ from: b, to: b, at: ms - MOVE / 2, a: b.a, b: 0 })));
      aimed = now.length ? ms : ms - MOVE;
    },
    leave(step: (y: number) => void, gone: () => void) { out ??= { at: performance.now(), step, gone }; },
    leaving: () => out !== undefined,
    kill() { cancelAnimationFrame(raf); size.disconnect(); canvas.remove(); },
  };
}

export type Size = [number, number];
/** The size of the window it is shown in. A part gets one of 4 by 3 that grows with it. */
export const windowOf = (screen: Screen, own?: Size): Size => { if (screen !== "part") return SIZES[screen]; const h = Math.max(600, Math.min(960, Math.max((own?.[1] ?? 0) + 64, ((own?.[0] ?? 0) + 64) * 0.75))); return [Math.round(h * 4 / 3), Math.round(h)]; };

type FitProps = { size: Size; screen: Screen; moved: boolean; children?: ReactNode; at?: RefObject<HTMLDivElement | null> };
/** A window with real measures in the middle of the room, as large as the room allows. On a phone the room itself is the window. */
export function Fit({ size: [w, h], screen, moved, children, at }: FitProps) {
  const own = useRef<HTMLDivElement>(null), ref = at ?? own;
  useLayoutEffect(() => {
    const el = ref.current!, room = el.parentElement!, set = () => {
      const { clientWidth: W, clientHeight: H } = room; if (!W) return;
      const fill = innerWidth <= 560, z = fill ? 1 : Math.min((W - 40) / w, (H - 40) / h, 2), [x, y] = fill ? [W, H] : [w, h];
      Object.assign(el.style, { width: `${x}px`, height: `${y}px`, left: `${(W - x * z) / 2}px`, top: `${(H - y * z) / 2}px`, transform: `scale(${z})`, borderRadius: fill ? "0" : `${(w < 400 ? 28 : 12) / z}px` }); el.dataset.zoom = String(z);
    };
    const size = new ResizeObserver(set); size.observe(room); set();
    return () => size.disconnect();
  }, [w, h, screen]);
  return <div className="fit" data-moved={moved} ref={ref}>{children}</div>;
}

type Props = { version?: Version; busy: boolean; caption: string; ask: string; place?: Place; like?: string; size: Size; screen: Screen; moved: boolean; onOwn: (own: Size) => void };
/** `version` may be a draft while busy: its shape is shown at once, itself only when it is finished. `like` is the page of the piece being remixed. */
export function Stage({ version, busy, caption, ask, place, like, size, screen, moved, onOwn }: Props) {
  const box = useRef<HTMLDivElement>(null), at = useRef<{ frame?: HTMLIFrameElement; shown?: Version; ready?: boolean; sized?: boolean; token?: string; bones?: ReturnType<typeof skeleton> }>({}).current;
  const latest = useRef({ version, busy }); latest.current = { version, busy };

  const back = (color: string) => { // the page behind the component, faded in over the last one
    const el = document.createElement("div"), old = [...box.current!.querySelectorAll(".back")]; el.className = "back"; el.style.background = color;
    if (old.length) old.at(-1)!.after(el); else box.current!.prepend(el);
    setTimeout(() => old.forEach((x) => x.remove()), 420);
  };
  const reveal = () => {
    const { bones, frame } = at, now = latest.current; if (!bones || bones.leaving() || now.busy) return;
    if (!now.version) { bones.kill(); at.bones = undefined; at.frame?.remove(); at.frame = undefined; return; }
    if (!at.ready || at.shown !== now.version) return;
    frame!.className = "coming";
    bones.leave((y) => frame!.style.setProperty("--p", `${y}px`), () => { bones.kill(); if (at.bones === bones) at.bones = undefined; frame!.className = ""; });
  };
  const settled = (f: HTMLIFrameElement, places?: Bone[], own?: Size) => { // the frame has said where its parts are
    if (at.frame !== f) return;
    if (!at.sized && own) { at.sized = true; onOwn(at.shown?.kit && /<[a-z][^>]*class="c phone\b/.test(at.shown.html) ? [own[0], Math.min(own[1], 780)] : own); /* what scrolls inside it does not count */ }
    if (!at.ready) { at.ready = true; box.current?.querySelectorAll("iframe").forEach((x) => x !== f && x.remove()); if (at.shown) back(at.shown.background); }
    if (!at.bones) { f.className = ""; return; }
    if (places?.length && !at.bones.leaving()) { at.bones.aim(places, at.shown ? isDark(at.shown.background) : false); f.className = "under"; }
    reveal();
  };

  useEffect(() => {
    const hear = (e: MessageEvent) => { if (at.frame && e.source === at.frame.contentWindow && e.data?.juno === at.token && Array.isArray(e.data.bones)) { const places = e.data.bones.slice(0, 90).filter((b: Bone) => [b?.x, b?.y, b?.w, b?.h, b?.r].every(Number.isFinite)); settled(at.frame, places, extent(places, Number(e.data.long) || 0)); } };
    addEventListener("message", hear);
    return () => { removeEventListener("message", hear); at.bones?.kill(); };
  }, []);

  const shape = () => { // before there is a draft: the piece being remixed, or a guess
    if (!at.bones || at.bones.leaving() || at.shown) return;
    const doc = at.ready ? at.frame?.contentDocument : undefined;
    at.bones.aim(doc ? measure(doc) : guess(ask, box.current!.clientWidth, box.current!.clientHeight, place), !doc && wantsDark(ask));
  };
  useEffect(() => { const t = setTimeout(shape, 60); return () => clearTimeout(t); }, [size[0], size[1]]);
  const drawn = useRef(shape); drawn.current = shape;
  useEffect(() => { // on a phone the stage is hidden behind the chat and has no size until somebody opens it
    const el = box.current!; let was = el.clientWidth;
    const seen = new ResizeObserver(() => { if (el.clientWidth && !was) drawn.current(); was = el.clientWidth; });
    seen.observe(el); return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!busy || (at.bones && !at.bones.leaving())) return;
    at.bones?.kill(); if (at.frame) at.frame.className = "";
    const canvas = document.createElement("canvas"); canvas.className = "bones"; box.current!.insertBefore(canvas, box.current!.querySelector("iframe"));
    const bones = at.bones = skeleton(canvas);
    if (at.frame && at.shown) at.frame.contentWindow!.postMessage({ juno: at.token, ask: "bones" }, "*"); // what is on the page turns into its own shape
    else if (like) {
      const f = document.createElement("iframe"); f.className = "under"; f.title = ""; f.src = like; at.frame = f; at.shown = undefined; at.ready = false;
      f.onload = () => setTimeout(() => { if (at.frame !== f || at.bones !== bones) return; at.ready = true; const own = extent(measure(f.contentDocument!), f.contentDocument!.body.scrollHeight > f.clientHeight ? f.contentDocument!.body.scrollHeight : 0); if (own) onOwn(own); shape(); }, 250);
      box.current!.append(f);
    } else if (!latest.current.version) { if (wantsDark(ask)) back("#0f0f0f"); shape(); }
  }, [busy]);

  useEffect(() => {
    if (version && version !== at.shown) {
      const f = document.createElement("iframe");
      f.title = version.name; f.setAttribute("sandbox", "allow-scripts allow-forms"); f.className = at.bones ? "under" : "fresh";
      at.frame = f; at.shown = version; at.ready = at.sized = false; at.token = crypto.randomUUID(); f.srcdoc = live(version, at.token);
      f.onload = () => setTimeout(() => { if (!at.ready) settled(f); }, 700); // a component that broke before it could answer
      box.current!.append(f); // the old one stays under it until this one is ready
    } else if (!version && at.shown) { at.frame?.remove(); at.frame = at.shown = undefined; box.current!.querySelectorAll(".back").forEach((x) => x.remove()); }
    if (!busy) reveal();
  }, [version, busy]);

  return <div className="stage" data-busy={busy}>
    <Fit at={box} size={size} screen={screen} moved={moved && !busy} />
    {!version && !busy && <p className="nothing">Your component shows up here.</p>}
    {busy && <span className="caption" key={caption}>{caption}</span>}
  </div>;
}
