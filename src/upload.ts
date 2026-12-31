// Our finished upload. A request for one starts from it. Written by hand, against the parts of the kit in design.ts.
export const UPLOAD = `<style>
.up .drop{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 132px;align-items:center;gap:12px;width:100%;min-height:148px;padding:16px;border-radius:24px;background:var(--tray);transition:background .15s,box-shadow .15s}
.up .drop:hover{background:var(--fill)}.up .drop.in{background:var(--fill);box-shadow:inset 0 0 0 2px var(--main)}
.up .pile{position:relative;height:116px}
.up .pile img{position:absolute;left:50%;top:50%;width:80px;height:96px;margin:-48px 0 0 -40px;border-radius:10px;border:4px solid #fff;box-shadow:0 10px 20px -8px rgba(0,0,0,.35),0 0 0 1px rgba(0,0,0,.05);transition:transform .5s var(--spring)}
.up .pile img:nth-child(1){transform:translateX(-26px) rotate(-11deg)}.up .pile img:nth-child(2){transform:translateX(26px) rotate(9deg)}.up .pile img:nth-child(3){transform:rotate(-2deg)}
.up .drop:is(:hover,.in) img:nth-child(1){transform:translate(-34px,-2px) rotate(-16deg)}.up .drop:is(:hover,.in) img:nth-child(2){transform:translate(34px,-2px) rotate(14deg)}
.up .end .pile{height:216px}.up .end .pile img{width:140px;height:176px;margin:-88px 0 0 -70px;border-width:6px;border-radius:16px}
.up .end .pile img:nth-child(1){transform:translateX(-64px) rotate(-10deg)}.up .end .pile img:nth-child(2){transform:translateX(64px) rotate(8deg)}
.up .th{position:relative;display:grid;place-items:center;width:52px;height:52px;border-radius:14px;overflow:hidden;background:var(--fill)}
.up .th img{width:100%;height:100%}
.up .th::after{content:"";position:absolute;inset:0 0 auto;height:calc(100% - var(--p,100%));background:rgba(255,255,255,.74);transition:height .3s linear}
.up .file{position:relative}.up .file.bad small{color:var(--hot)}
.up .bar{position:absolute;left:64px;right:0;bottom:-1px;height:3px;border-radius:9px;background:var(--fill);overflow:hidden;transition:opacity .4s}
.up .bar i{display:block;height:100%;width:var(--p);border-radius:9px;background:var(--main);transition:width .3s linear}
.up .file.bad .bar i{background:var(--hot)}.up .file.ok .bar{opacity:0}
.up .file.ok .tick{color:var(--good)}
.up .rows{padding-bottom:12px}
@media(max-width:560px){.up .drop{min-height:104px;padding:8px 16px}.up .drop .pile{height:88px}.up .drop .pile img{width:64px;height:76px;margin:-38px 0 0 -32px}.up .th{width:44px;height:44px;border-radius:12px}.up .bar{left:56px}.up .rows{padding-bottom:4px}}
</style>

<div class="c part up" id="up" data-ground="#cdd6cf" style="--main:#23483a">
  <div class="stack wide">
    <div class="line">
      <div class="say grow"><h2 class="h1" id="title">Listing photos</h2><p class="dim" id="sub" role="status">1 of 3 uploaded</p></div>
      <p class="h1" id="all" aria-label="Uploaded so far">54%</p>
    </div>

    <button class="drop" id="drop" type="button">
      <span class="say"><b class="h2">Drop photos here</b><span class="dim sm">or choose from this device, up to 25 MB each</span></span>
      <span class="pile" aria-hidden="true"><img src="photo:courtyard" alt=""><img src="photo:living-room" alt=""><img src="photo:villa" alt=""></span>
    </button>
    <input type="file" id="pick" multiple hidden aria-label="Choose photos">

    <div class="rows" id="list" aria-label="Photos"></div>

    <div class="stack mid end" id="end" hidden>
      <div class="pile" style="width:100%" aria-hidden="true"><img src="photo:courtyard" alt=""><img src="photo:living-room" alt=""><img src="photo:villa" alt=""></div>
      <h2 class="h1" id="endTitle" style="text-align:center">3 photos are in</h2>
      <p class="dim" style="text-align:center">Villa Orsola goes live with them tonight at 20:00</p>
    </div>

    <button class="btn" id="send" type="button">Add 1 photo to Villa Orsola</button>
  </div>
</div>

<script>
(function(){
  const root = document.getElementById("up"), $ = id => document.getElementById(id), LIMIT = 25;
  /* p: how far in percent. stop: where it breaks off once. state: go, ok, bad */
  let n = 0, files = [], sent = false, busy = false, back = null;
  const add = f => { const x = Object.assign({id: ++n, p: 0, state: "go", speed: 2.2}, f); files.push(x); return x; };
  add({name: "Front of the house.jpg", photo: "villa", mb: 4.8, p: 100, state: "ok"});
  add({name: "Living room.jpg", photo: "living-room", mb: 6.4, p: 38, speed: .9});
  add({name: "Courtyard.jpg", photo: "courtyard", mb: 18.2, p: 46, state: "bad", why: "Connection lost at 46%"});

  const mb = v => v.toFixed(1) + " MB";
  const line = f => f.state === "ok" ? mb(f.mb) : f.state === "bad" ? f.why : Math.round(f.p) + "%, " + mb(f.mb * f.p / 100) + " of " + mb(f.mb);

  function row(f) {
    const el = document.createElement("div");
    el.className = "row file"; el.dataset.n = f.id;
    el.innerHTML = '<span class="th">' + (f.src || f.photo ? '<img src="' + (f.src || kit.photo(f.photo)) + '" alt="">' : '<i data-i="image"></i>') + '</span><span><b></b><small></small><span class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></span></span><span class="line" style="gap:4px"></span>';
    el.querySelector("b").textContent = f.name;
    el.querySelector(".bar").setAttribute("aria-label", f.name);
    return el;
  }
  function paint(f) {
    const el = $("list").querySelector('[data-n="' + f.id + '"]'); if (!el) return;
    el.style.setProperty("--p", f.p + "%");
    el.querySelector(".bar").setAttribute("aria-valuenow", Math.round(f.p));
    el.querySelector("small").textContent = line(f);
    if (el.dataset.state === f.state) return;
    el.dataset.state = f.state;
    el.classList.toggle("ok", f.state === "ok"); el.classList.toggle("bad", f.state === "bad");
    const side = el.querySelector(".line"); side.innerHTML = "";
    if (f.state === "ok") side.innerHTML = '<i class="tick" data-i="circle-check"></i>';
    if (f.state === "bad" && !f.big) { const b = document.createElement("button"); b.type = "button"; b.className = "btn small"; b.textContent = "Retry"; b.setAttribute("aria-label", "Retry " + f.name); b.onclick = () => { f.state = "go"; show(); const x = side.querySelector("button"); if (x) x.focus({preventScroll: true}); }; side.append(b); }
    const x = document.createElement("button"); x.type = "button"; x.className = "round"; x.style.background = "none"; x.innerHTML = '<i data-i="x"></i>';
    x.setAttribute("aria-label", (f.state === "go" ? "Cancel " : "Remove ") + f.name); x.onclick = () => remove(f); side.append(x);
    if (kit.icons) kit.icons(side);
  }
  function show() {
    files.forEach(paint);
    const ok = files.filter(f => f.state === "ok").length, bad = files.filter(f => f.state === "bad").length, size = files.reduce((s, f) => s + f.mb, 0);
    const all = Math.floor(files.reduce((s, f) => s + f.mb * f.p, 0) / (size || 1)) + "%";
    if ($("all").textContent !== all) $("all").textContent = all;
    $("all").hidden = !files.length || ok === files.length;
    const sub = !files.length ? "Nothing added yet" : ok === files.length ? "All " + ok + " uploaded" : ok + " of " + files.length + " uploaded" + (bad ? ", " + bad + " needs you" : "");
    if ($("sub").textContent !== sub) $("sub").textContent = sub;
    if (sent || busy) return;
    const word = ok ? "Add " + ok + (ok === 1 ? " photo" : " photos") + " to Villa Orsola" : "Waiting for the first photo";
    if ($("send").textContent !== word) $("send").textContent = word;
    $("send").hidden = !files.length;
  }
  function remove(f) {
    const at = files.indexOf(f), was = f.state; if (at < 0) return;
    kit.reorder($("list"), () => { files.splice(at, 1); $("list").querySelector('[data-n="' + f.id + '"]').remove(); });
    show();
    kit.toast(root, (was === "go" ? "Cancelled " : "Removed ") + f.name, "Undo", () => {
      if (sent) return;
      kit.reorder($("list"), () => { files.splice(at, 0, f); $("list").insertBefore(row(f), $("list").children[at] || null); });
      show();
    });
  }
  function take(list) {
    const next = [...list].map(x => { const size = x.size / 1048576, big = size > LIMIT; return add({name: x.name, src: x.type.startsWith("image/") ? URL.createObjectURL(x) : "", mb: Math.max(.1, size), big: big, state: big ? "bad" : "go", why: big ? mb(size) + ", the limit is " + LIMIT + " MB" : ""}); });
    kit.reorder($("list"), () => next.forEach(f => $("list").append(row(f))));
    show();
  }

  $("drop").addEventListener("click", () => $("pick").click());
  $("pick").addEventListener("change", e => { take(e.target.files); e.target.value = ""; });
  ["dragenter", "dragover"].forEach(k => root.addEventListener(k, e => { e.preventDefault(); $("drop").classList.add("in"); }));
  root.addEventListener("dragleave", e => { if (!root.contains(e.relatedTarget)) $("drop").classList.remove("in"); });
  root.addEventListener("drop", e => { e.preventDefault(); $("drop").classList.remove("in"); if (!sent && e.dataTransfer.files.length) take(e.dataTransfer.files); });

  $("send").addEventListener("click", async () => {
    if (busy) return;
    const ok = files.filter(f => f.state === "ok");
    if (!sent && !ok.length) { kit.toast(root, "One photo has to finish first"); return; }
    busy = true;
    if (!sent) {
      back = await kit.done($("send"), "Added");
      sent = true;
      await kit.scene(root, () => {
        $("title").closest(".line").hidden = true; $("drop").hidden = true; $("list").hidden = true; $("end").hidden = false;
        $("endTitle").textContent = ok.length === 1 ? "1 photo is in" : ok.length + " photos are in";
      });
      await back("Add more photos");
    } else {
      sent = false;
      await kit.scene(root, () => {
        files = files.filter(f => f.state !== "ok"); $("list").replaceChildren(...files.map(row));
        $("title").closest(".line").hidden = false; $("drop").hidden = false; $("list").hidden = false; $("end").hidden = true;
      });
    }
    busy = false; show();
  });

  /* stands in for the real upload: put your own progress events here */
  setInterval(() => {
    if (sent) return;
    const going = files.filter(f => f.state === "go"); if (!going.length) return;
    going.forEach(f => { f.p = Math.min(100, f.p + f.speed); if (f.p >= 100) f.state = "ok"; });
    show();
  }, 300);

  $("list").append(...files.map(row)); show();
})();
</script>`;
