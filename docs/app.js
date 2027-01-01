{
  const $ = id => document.getElementById(id);
  const esc = s => s.replace(/[&<>"']/g, c => `&#x${c.charCodeAt(0).toString(16)};`);
  const bn = n => String(n).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[d]);
  // য়/ড়/ঢ় dui bhabe lekha jay; khojar shomoy ek kore nei.
  const norm = s => s.normalize("NFC").toLowerCase();
  const inApp = location.protocol === "file:";
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }
  };
  const copyIcon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V4h11v1"/></svg>';
  const copyBtn = '<button class="copy" type="button" aria-label="কপি করুন">' + copyIcon + "</button>";

  let tab = TABS[0], query = "";

  const hit = s => {
    const t = norm(s);
    if (!query) return esc(t);
    let out = "", at = 0, i;
    const low = t.toLowerCase();
    while ((i = low.indexOf(query, at)) >= 0) {
      out += esc(t.slice(at, i)) + "<mark>" + esc(t.slice(i, i + query.length)) + "</mark>";
      at = i + query.length;
    }
    return out + esc(t.slice(at));
  };
  const rich = s => s.split("**").map((p, i) => i % 2 ? `<b>${hit(p)}</b>` : hit(p)).join("");
  const clean = s => s.replaceAll("**", "");
  const plain = (it, kind) => {
    if (kind === "waqt") return `${it.name}: নামাজ না পরলে ${it.miss} নামাজের পর ${it.sura}: ${it.gain}`;
    if (Array.isArray(it)) return it.join(", ");
    if (it.h) return it.h;
    if (it.v) return clean([it.k, ...it.v].filter(Boolean).join(": "));
    if (it.t) return clean(it.t + (it.m ? "\n" + it.m : ""));
    return clean(it);
  };

  const item = (it, kind, n) => {
    const data = `data-copy="${esc(plain(it, kind))}"`;
    if (kind === "waqt") return `<li class="w${n % 5}" ${data}><h3>${hit(it.name)}</h3>${copyBtn}<dl>
      <div><dt>নামাজ না পরলে</dt><dd>${hit(it.miss)}</dd></div>
      <div><dt>নামাজের পর পড়ুন</dt><dd>${hit(it.sura)}</dd></div>
      <div><dt>ফজিলত</dt><dd>${hit(it.gain)}</dd></div></dl></li>`;
    if (kind === "chips" || kind === "steps") return `<li>${rich(it)}</li>`;
    if (kind === "table") return `<li><b>${hit(it[0])}</b><span>${hit(it[1] || "")}</span><span>${hit(it[2] || "")}</span></li>`;
    if (it.h) return `<li class="sub"><h3>${rich(it.h)}</h3></li>`;
    let num = "", body;
    if (it.v) body = `<div class="fact">${it.k ? `<h4>${rich(it.k)}</h4>` : ""}${it.v.map(v => `<p>${rich(v)}</p>`).join("")}</div>`;
    else if (it.t) {
      num = kind === "sura" || it.n ? `<span class="num">${it.n ? bn(it.n) : ""}</span>` : "";
      body = `<div><p class="say">${rich(it.t)}</p>${it.m ? `<p class="mean">${rich(it.m)}</p>` : ""}${it.r ? `<p class="mean">${hit(it.r)}</p>` : ""}</div>`;
    } else {
      num = kind === "list" ? `<span class="num">${bn(n + 1)}</span>` : "";
      body = `<p>${rich(it)}</p>`;
    }
    return `<li class="row${num ? " n" : ""}" ${data}>${num}${body}${copyBtn}</li>`;
  };

  function section(s) {
    const el = s.kind === "list" ? "ol" : "ul";
    const virtue = !query && s.virtue?.length ? `<div class="virtue"><h3>ফজিলত</h3>${s.virtue.map(v => `<p>${rich(v)}</p>`).join("")}</div>` : "";
    const list = `${virtue}<${el} class="${s.kind}">${s.rows.map(([it, n]) => item(it, s.kind, n)).join("")}</${el}>`;
    const name = (query ? `<small>${esc(s.from)}</small>` : "") + esc(bn(s.title));
    return s.kind === "sura" && !query
      ? `<details id="${s.id}"><summary><h2>${name}</h2></summary>${list}</details>`
      : `<section id="${s.id}"><h2>${name}</h2>${list}</section>`;
  }

  function draw() {
    const found = (query ? TABS : [tab]).flatMap(t => t.sections.map(s => ({
      ...s, from: t.title, rows: s.items.map((it, n) => [it, n]).filter(([it]) => !query || norm(plain(it, s.kind)).includes(query))
    }))).filter(s => s.rows.length);
    $("title").textContent = tab.title;
    document.title = `${tab.title} | ইসলাম`;
    $("main").innerHTML = found.map(section).join("");
    const jump = !query && found.length > 1 && found[0].kind !== "sura";
    $("jump").hidden = !jump;
    $("jump").innerHTML = jump ? found.map(s => `<a href="#${s.id}" data-go="${s.id}">${esc(s.title)}</a>`).join("") : "";
    $("none").hidden = found.length > 0;
    $("tabs").innerHTML = TABS.map(t => `<a href="#${t.id}"${t === tab && !query ? ' aria-current="page"' : ""}>${esc(t.title)}</a>`).join("");
    const on = $("tabs").querySelector("[aria-current]");
    if (on) $("tabs").scrollLeft = on.offsetLeft - 60;
  }

  function show(next) {
    tab = next; query = ""; $("q").value = "";
    draw(); scrollTo({ top: 0, behavior: "instant" });
  }
  const route = () => show(TABS.find(t => t.id === location.hash.slice(1)) || TABS[0]);

  let timer;
  function toast(msg) {
    $("toast").textContent = msg;
    $("toast").classList.add("on");
    clearTimeout(timer);
    timer = setTimeout(() => $("toast").classList.remove("on"), 1600);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* file:// e purono poddhoti */ }
    const t = document.createElement("textarea");
    t.value = text; t.style.cssText = "position:fixed;opacity:0";
    document.body.append(t); t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }

  let size = Math.min(26, Math.max(15, Number(store.get("fs")) || 17));
  function resize(by) {
    size = Math.min(26, Math.max(15, size + by));
    document.documentElement.style.setProperty("--fs", size + "px");
    $("minus").disabled = size === 15;
    $("plus").disabled = size === 26;
    if (by) store.set("fs", size);
  }

  $("q").addEventListener("input", e => { const q = norm(e.target.value.trim()); query = q.length > 1 ? q : ""; draw(); });
  $("minus").addEventListener("click", () => resize(-1));
  $("plus").addEventListener("click", () => resize(1));
  $("jump").addEventListener("click", e => {
    const a = e.target.closest("[data-go]");
    if (a) { e.preventDefault(); $(a.dataset.go).scrollIntoView(); }
  });
  $("main").addEventListener("click", async e => {
    const b = e.target.closest(".copy");
    if (b) toast(await copy(b.closest("[data-copy]").dataset.copy) ? "কপি হয়েছে" : "কপি করা যায়নি");
  });
  // Khojar shomoy cholti tab-e chap dile hash bodlay na, tai click-eo dekhay.
  $("tabs").addEventListener("click", e => {
    const a = e.target.closest("a");
    if (a && a.hash === location.hash) { e.preventDefault(); route(); }
  });
  addEventListener("hashchange", route);

  if (inApp) $("foot").hidden = true;
  resize(0);
  route();
}
