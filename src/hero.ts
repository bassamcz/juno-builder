// Our finished first screen of a website: one photo from edge to edge, one very large headline at its foot. A request for a hero starts from HERO.
// Its look and its behaviour are part of the kit, so an AI writes only the words and picks the photo, and cannot lose the layout.
export const HERO = `<div class="c window calm hero" id="hero" data-ground="#d5d3cf" style="--main:#12304a">
  <section class="first">
    <img src="photo:raincoat" alt="">
    <div class="top"><span>Two shops, one coat</span><b>Halden</b></div>
    <div class="lead">
      <p>Raincoats since 1962</p>
      <h1 class="h1">Built for rain</h1>
      <p role="status">One coat in waxed cotton, sewn to order and mended free for life.</p>
    </div>
    <button class="btn" type="button" data-done="Ordered" data-then="We start sewing on Monday and send you the day it ships.">Order yours, €240</button>
  </section>
</div>`;

export const HERO_CSS = `.c.window:has(>.first){--shade:color-mix(in oklab,var(--main) 24%,#050505);display:block;overflow:auto;scrollbar-width:none}
.c.window>.first~.main{display:grid;grid-template-columns:minmax(0,1fr);gap:24px;overflow:visible;padding:72px 32px 56px}.c.window>.first~.main~.main{padding-top:0}.c.window>.main:last-child{padding-bottom:32px}
.c.window>.first~.main>*{width:100%;max-width:1040px;margin-inline:auto}.c.window>.first~.main :is(.stack,.rows){width:100%;max-width:720px;margin-inline:auto}
.c.window>.first~.main :is(h2,.say>.h2){font:400 clamp(32px,4cqw,44px)/1.05 "Instrument Serif","New York",Georgia,serif;letter-spacing:-.02em}.c.window>.first~.main .btn{justify-self:center;max-width:360px}
.c.window>.first{container-type:inline-size;position:relative;display:grid;grid-template-rows:auto 1fr;min-height:min(780px,100vh - 64px);padding:0;overflow:hidden;color:#fff;background:var(--shade)}
.c.window>.first>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:0;animation:settle 1.8s var(--out) both}
.c.window>.first::after{content:"";position:absolute;inset:0;background:linear-gradient(color-mix(in srgb,var(--shade) 46%,transparent),transparent 22%,transparent 46%,color-mix(in srgb,var(--shade) 30%,transparent) 72%,color-mix(in srgb,var(--shade) 74%,transparent))}
.c .first>:is(.top,.lead){position:relative;z-index:1}
.c .first>.top{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;min-height:96px;padding:0 32px;font-size:15px;text-shadow:0 1px 14px rgba(0,0,0,.45)}
.c .first>.top b{font:400 30px/1 "Instrument Serif","New York",Georgia,serif;letter-spacing:-.01em}
.c .first>.lead{align-self:end;display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;padding:0 32px 36px;text-align:center}
.c .first>.lead::before{content:"";position:absolute;z-index:-1;inset:-88px 0 -140px;pointer-events:none;background:linear-gradient(transparent,color-mix(in srgb,var(--shade) 48%,transparent) 88px,color-mix(in srgb,var(--shade) 62%,transparent))}
.c .first>.lead>*{animation:rise .8s var(--out) both}.c .first>.lead>:nth-child(2){animation-delay:.07s}.c .first>.lead>:nth-child(n+3){animation-delay:.14s}
.c.window>.first>.lead h1{max-width:100%;margin:0;color:#fff;font-style:normal;text-transform:none;font-family:"Instrument Serif","New York",Georgia,serif;font-weight:400;font-size:clamp(56px,calc(210cqw/var(--n,14)),156px);line-height:.94;letter-spacing:-.03em;text-wrap:balance;overflow-wrap:anywhere}
.c .first>.lead p{margin:0;color:#fff;font-size:17px;line-height:1.45;text-wrap:balance;text-shadow:0 1px 14px rgba(0,0,0,.55)}
.c .first>.lead h1+p{max-width:52ch;margin-top:18px}
.c .first>.lead form{display:flex;gap:8px;width:min(480px,100%);margin-top:20px;color:var(--ink)}.c .first>.lead form>:not(.btn){flex:1;min-width:0}
.c.window:has(>.first .btn.own){--shade:color-mix(in oklab,var(--main) 46%,#050505)}.c.window>.first .btn:not(.soft,.own){--main:#fff;--on:#141414}.c.window>.first .btn:not(.soft){width:auto;height:48px;padding:0 22px}.c.window>.first form :is(.btn:not(.soft),.input){height:52px}
.c.window>.first>.btn{position:absolute;z-index:2;right:32px;top:24px}
@keyframes settle{from{transform:scale(1.07)}}
@keyframes rise{from{opacity:0;transform:translateY(22px)}}
@media(max-width:700px){.c.window>.first{min-height:max(480px,100dvh);grid-template-rows:auto 1fr auto}.c .first>.top{display:flex;justify-content:space-between;min-height:72px;padding:0 20px}.c .first>.top b{order:-1;font-size:26px}.c .first>.lead{padding:0 20px 20px}.c.window>.first~.main{padding:48px 20px}.c.window>.first>.lead h1{font-size:clamp(38px,min(calc(330cqw/var(--n,14)),13dvh),84px)}.c .first>.lead h1+p{margin-top:12px;font-size:16px}.c.window>.first>.btn{position:relative;right:auto;top:auto;margin:0 20px 20px;height:56px}.c .first>.lead form{flex-direction:column}.c .first>.lead form>*{flex:none!important;width:100%!important}}
@media(max-width:700px) and (max-height:620px){.c .first>.lead:has(form)>p:first-child{display:none}.c.window>.first>.lead:has(form) h1{font-size:clamp(36px,calc(330cqw/var(--n,14)),9dvh)}}
@media(prefers-reduced-motion:reduce){.c .first>img,.c .first>.lead>*{animation:none!important}}`;

/** The headline is as large as its words allow: one line on a computer, two on a phone. The button answers with its data-done, then the sentence becomes its data-then. */
export const HERO_JS = `addEventListener("DOMContentLoaded", () => {
  const first = document.querySelector(".c.window>.first"), title = first?.querySelector(".lead h1"), button = first?.querySelector(".btn[data-done]"), phone = matchMedia("(max-width:700px)");
  const fit = () => { const words = title.textContent.trim(), long = Math.max(...words.split(/\\s+/).map((w) => w.length)); title.style.setProperty("--n", phone.matches ? Math.max(9, words.length / 2 + 2, long * 1.7) : Math.max(14, words.length)); };
  if (title) { phone.addEventListener("change", fit); new MutationObserver(fit).observe(title, { childList: true, characterData: true, subtree: true }); fit(); }
  if (!button) return;
  const form = button.closest("form"), field = form?.querySelector("input"), line = first.querySelector(".lead h1+p"); let busy = false;
  const act = async () => {
    if (busy) return;
    if (field && (!field.value.trim() || !field.checkValidity())) { if (line) line.textContent = field.type === "email" ? "Type your email, such as ana@mail.com" : "Fill this in first"; field.setAttribute("aria-invalid", "true"); return field.focus(); }
    field?.removeAttribute("aria-invalid"); busy = true;
    const label = button.textContent, back = await kit.done(button, button.dataset.done);
    if (line) line.textContent = button.dataset.then || button.dataset.done;
    setTimeout(() => { busy = false; back(label); }, 1600);
  };
  if (form) { form.noValidate = true; form.addEventListener("submit", (e) => { e.preventDefault(); act(); }); } else button.addEventListener("click", act);
});`;
