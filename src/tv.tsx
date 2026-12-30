// The television on the home page works. It plays the pieces for real, starting with the visitor's own last build,
// the top knob changes the channel, and the glass opens what is on. Its places are measured on tv-lens.webp (app.css).
import { useEffect, useRef, useState } from "react";
import { live, type Version } from "./frame";
import { extent, type Bone } from "./sketch";
import * as store from "./store";

const key = (at: Element | null, name: string) => at?.dispatchEvent(new (at.ownerDocument.defaultView as any).KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
/** What each piece does on its own while it is on: how wide a view it gets, how often it moves in ms, and one step. */
const SHOW: Record<string, [number, number, (d: Document, step: number) => void]> = {
  "lost-zero": [470, 90, (d, n) => { const zero = d.querySelector("[aria-label^=Zero]"), at = n % 46; if (at > 4 && at < 17) { key(zero, "ArrowDown"); key(zero, "ArrowLeft"); } else if (at === 20) key(zero, "Enter"); }],
  "donut-dial": [424, 1700, (d, n) => { const rows = d.querySelectorAll("button"); rows[(n + 1) % rows.length]?.click(); }],
  "revenue-bars": [510, 2300, (d, n) => d.querySelectorAll("button")[(n + 1) % 2]?.click()],
  "line-chart": [510, 260, (d, n) => key(d.querySelector("[aria-label='Invoiced by month']"), n % 22 < 11 ? "ArrowLeft" : "ArrowRight")],
};
const STAY = 11000, calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

function snow(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!, dots = g.createImageData(c.width, c.height), all = new Uint32Array(dots.data.buffer); let raf = 0;
  const draw = () => { for (let i = 0; i < all.length; i++) { const v = (Math.random() * 215) | 0; all[i] = 0xff000000 | ((v + 14) << 16) | ((v + 10) << 8) | v; } g.putImageData(dots, 0, 0); raf = requestAnimationFrame(draw); };
  draw(); return () => cancelAnimationFrame(raf);
}

export function Television({ open }: { open: (at: string) => void }) {
  const [own] = useState(() => { const chat = store.allChats().find((c) => c.versions.at(-1)?.kit); return chat && { at: "c/" + chat.id, title: chat.title, version: chat.versions.at(-1)! as Version }; });
  const channels = [...(own ? [own] : []), ...store.pieces.filter((p) => SHOW[p.id]).sort((a, b) => Object.keys(SHOW).indexOf(a.id) - Object.keys(SHOW).indexOf(b.id)).map((p) => ({ at: "p/" + p.id, title: p.title, version: undefined }))];
  const [turns, setTurns] = useState(0), [on, setOn] = useState(false), hands = useRef(false); // turns 0 is the picture of the field
  const glass = useRef<HTMLButtonElement>(null), frame = useRef<HTMLIFrameElement>(null), noise = useRef<HTMLCanvasElement>(null);
  const now = turns ? channels[(turns - 1) % channels.length] : undefined, many = channels.length;
  const next = () => { setOn(false); setTurns((n) => n + 1); };

  useEffect(() => { // the page comes first, then the television goes on; it changes by itself until somebody takes the knob
    if (!many || (turns && (calm() || hands.current))) return;
    let t = 0; const later = (ms: number) => { t = window.setTimeout(() => (document.hidden || hands.current ? later(1000) : next()), ms); };
    later(turns ? STAY : 1500); return () => clearTimeout(t);
  }, [turns, many]);

  useEffect(() => {
    if (!now) return;
    const id = now.at.slice(2), f = frame.current!, still = calm(), born = performance.now(), token = crypto.randomUUID(); let done = false, beat = 0, t = 0;
    const fit = (w: number) => { const { clientWidth: W, clientHeight: H } = glass.current!; Object.assign(f.style, { width: `${w}px`, height: `${(w * H) / W}px`, transform: `scale(${W / w})` }); f.dataset.w = String(w); };
    const size = new ResizeObserver(() => fit(Number(f.dataset.w) || 480)); size.observe(glass.current!);
    const start = () => { if (done) return; done = true; t = window.setTimeout(() => {
      setOn(true);
      window.setTimeout(() => quiet?.(), 200);
      const show = SHOW[id]; let step = 0;
      if (show && !still) beat = window.setInterval(() => { if (!document.hidden && glass.current!.getBoundingClientRect().bottom > 0) show[2](f.contentDocument!, step++); }, show[1]);
    }, still ? 0 : Math.max(0, 420 - (performance.now() - born))); };
    const hear = (e: MessageEvent) => { // a build of the visitor says how large it is, and gets that much room
      if (e.source !== f.contentWindow || e.data?.juno !== token || !Array.isArray(e.data.bones) || done) return;
      const size = extent(e.data.bones.slice(0, 90) as Bone[], Number(e.data.long) || 0); if (size) { const h = Math.min(size[1], 780) + 48; fit(Math.max(size[0] + 48, (h * glass.current!.clientWidth) / glass.current!.clientHeight)); }
      start();
    };
    if (now.version) { fit(now.version.screen === "web" ? 1280 : 1000); addEventListener("message", hear); f.setAttribute("sandbox", "allow-scripts allow-forms"); f.srcdoc = live(now.version, token); f.onload = () => window.setTimeout(start, 900); }
    else { fit(SHOW[id][0]); f.onload = () => window.setTimeout(start, 60); f.src = `pieces/${id}.html?Theme=dark`; }
    const quiet = still ? undefined : snow(noise.current!);
    return () => { done = true; quiet?.(); clearTimeout(t); clearInterval(beat); size.disconnect(); removeEventListener("message", hear); };
  }, [turns, now?.at]);

  return <div className="tv">
    <button type="button" className="glass" ref={glass} data-on={Boolean(now) && on} data-off={!now} aria-label={now ? `Open ${now.title}` : "The television is about to go on"} disabled={!now} onClick={() => now && open(now.at)}>
      {now && <><iframe key={turns} ref={frame} title="" tabIndex={-1} aria-hidden="true" /><canvas ref={noise} width={150} height={124} /></>}
    </button>
    <button type="button" className="knob" aria-label="Change the channel" disabled={!many} onClick={() => { hands.current = true; next(); }}><i style={{ rotate: `${turns * 45}deg` }} /></button>
  </div>;
}
