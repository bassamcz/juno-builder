// Our finished first screen of a website. A request for a hero starts from it. Written by hand, against the parts of the kit in design.ts.
export const HERO = `<style>
.hero{background:var(--main)!important;color:#fff}
.hero .first{display:grid;grid-template-rows:auto auto minmax(300px,1fr);overflow:hidden;min-height:min(760px,100vh - 64px)}
.hero .top{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:24px 32px}
.hero .top b{font-size:18px;letter-spacing:-.02em}
.hero .quiet{color:rgba(255,255,255,.78)}
.hero .lead{display:grid;justify-items:center;gap:18px;padding:20px 24px 0;text-align:center}
.hero .lead h1{max-width:15ch;font-size:clamp(40px,5.6vw,72px);line-height:1;font-weight:600;letter-spacing:-.045em;text-wrap:balance}
.hero .lead p{max-width:44ch;font-size:18px;line-height:1.45;text-wrap:balance}
.hero .lead .btn{width:auto;min-width:264px;margin-top:6px;--main:#fff;--on:#141414;background:#fff;color:#141414}
.hero .shelf{position:relative;margin-top:44px;touch-action:pan-y;--w:220px;--step:232px}
.hero .item{display:flex;align-items:flex-start;position:absolute;left:50%;top:0;width:var(--w);aspect-ratio:3/4.4;margin-left:calc(var(--w)/-2);padding:18px;border-radius:20px;overflow:hidden;text-align:left;color:#fff;background:#222;box-shadow:0 30px 50px -24px rgba(0,0,0,.6);transform:translate(calc(var(--at)*var(--step)),calc(var(--far)*22px + 14px)) rotate(calc(var(--at)*3deg));z-index:calc(9 - var(--far));transition:transform .55s var(--spring)}
.hero .item[aria-pressed=true]{transform:scale(1.06);transform-origin:50% 0}
.hero .item:active{filter:brightness(.92)}
.hero .item img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:0}
.hero .item::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,.62),rgba(0,0,0,.12) 42%,transparent)}
.hero .item span{position:relative;z-index:1;flex:1;display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:20px;font-weight:600;letter-spacing:-.02em}
.hero .item small{color:#fff;font-size:15px;font-weight:500;letter-spacing:0}
@media(max-width:560px){.hero .first{min-height:max(640px,100dvh)}.hero .top{padding:18px 20px}.hero .lead{gap:14px;padding:12px 20px 0}.hero .lead p{font-size:16px}.hero .shelf{margin-top:32px;--w:178px;--step:190px}.hero .item{padding:14px}.hero .item span{font-size:17px}.hero .item.left span{flex-direction:row-reverse}.hero .item.left b{text-align:right}}
</style>

<div class="c window hero" id="hero" data-ground="photo:rock" style="--main:#14264a">
  <section class="first">
    <div class="top"><b>Slow Rail</b><span class="quiet">Leaves Vienna at 21:40</span></div>
    <div class="lead">
      <h1 id="title">Fall asleep here, wake up by the sea</h1>
      <p class="quiet" id="sub" role="status">Five night trains with real beds, clean sheets and coffee before you arrive.</p>
      <button class="btn" id="go" type="button"></button>
    </div>
    <div class="shelf" id="shelf" role="group" aria-label="Where to"></div>
  </section>
</div>

<script>
(function(){
  const $ = id => document.getElementById(id);
  const items = [
    {name: "Seville", price: "€89", photo: "courtyard"},
    {name: "Zermatt", price: "€74", photo: "mountain"},
    {name: "Trieste", price: "€59", photo: "lido"},
    {name: "Avignon", price: "€82", photo: "lavender-field"},
    {name: "Siena", price: "€68", photo: "roofs"}
  ];
  const label = x => "Book a bed to " + x.name + ", " + x.price;
  const done = x => "Your bed to " + x.name + " is booked. Be at platform 2 by 21:20.";
  let on = 2, busy = false, from = null, slid = false;

  items.forEach((x, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "item";
    b.innerHTML = '<img alt=""><span><b></b><small></small></span>';
    b.querySelector("img").src = kit.photo(x.photo);
    b.querySelector("b").textContent = x.name; b.querySelector("small").textContent = x.price;
    b.onclick = () => { if (!slid) pick(i); };
    $("shelf").append(b);
  });
  /* The chosen one stands in the middle, the others move over for it. The button always names it. */
  function pick(i) {
    on = (i + items.length) % items.length;
    const n = items.length, half = n >> 1;
    [...$("shelf").children].forEach((b, k) => {
      const at = (k - on + half + n) % n - half; /* they stand in a ring, so both sides are always full */
      b.style.setProperty("--at", at); b.style.setProperty("--far", Math.abs(at));
      b.setAttribute("aria-pressed", String(k === on)); b.classList.toggle("left", at < 0);
    });
    if (!busy) $("go").textContent = label(items[on]);
  }
  $("shelf").addEventListener("keydown", e => {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (by) { e.preventDefault(); pick(on + by); $("shelf").children[on].focus({preventScroll: true}); }
  });
  $("shelf").addEventListener("pointerdown", e => { from = e.clientX; slid = false; });
  addEventListener("pointerup", e => {
    const by = from === null ? 0 : e.clientX - from; from = null;
    if (Math.abs(by) > 36) { slid = true; pick(on - Math.sign(by)); setTimeout(() => { slid = false; }, 60); }
  });
  $("go").addEventListener("click", async () => {
    if (busy) return; busy = true;
    const x = items[on], back = await kit.done($("go"), "Booked");
    $("sub").textContent = done(x);
    setTimeout(() => { busy = false; back(label(items[on])); }, 1600);
  });
  pick(on);
})();
</script>`;
