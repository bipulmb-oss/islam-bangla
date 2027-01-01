{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#x${c.charCodeAt(0).toString(16)};`);
  const bn = n => String(n).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[d]);
  // য়/ড়/ঢ় দুইভাবে লেখা যায়, খোঁজার সময় এক করে নেয়
  const nfc = s => String(s).normalize("NFC");
  const norm = s => nfc(s).toLowerCase();
  const local = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }
  };
  const svg = d => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
  const copyBtn = `<button class="copy" type="button" data-do="copy" aria-label="কপি করুন">${svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V4h11v1"/>')}</button>`;
  const quick = id => `<span class="quick" data-id="${esc(id)}">` + [["editNow", "এডিট করুন", '<path d="M4 20l1-4L16 5l3 3L8 19z"/>'], ["up", "উপরে সরান", '<path d="M12 19V5M6 11l6-6 6 6"/>'], ["down", "নিচে সরান", '<path d="M12 5v14M6 13l6 6 6-6"/>'],
    ["below", "এর নিচে নতুন যোগ করুন", '<path d="M12 5v14M5 12h14"/>'], ["del", "মুছুন", '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>']].map(([a, n, d]) => `<button type="button" data-do="${a}" title="${n}" aria-label="${n}">${svg(d)}</button>`).join("") + "</span>";
  // এডিট চালু না থাকলেও মাউস নিলে সারির নিচে আসে
  const ins = '<span class="ins"><button type="button" data-do="below" title="এর নিচে নতুন রো">+ রো</button><button type="button" data-do="cell" title="এই রো-তে নতুন সেল">+ সেল</button></span>';
  const grip = `<i class="grip" title="ধরে টেনে সরান">${svg('<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>')}</i>`;
  const ren = id => `<span class="ren" role="button" data-do="rename" data-id="${esc(id)}" title="নাম বদলান" aria-label="নাম বদলান">${svg('<path d="M4 20l1-4L16 5l3 3L8 19z"/>')}</span>`;
  const dots = (id, what) => `<button class="copy more" type="button" data-do="menu" data-id="${esc(id)}" aria-label="${what} বদলান">${svg('<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>')}</button>`;

  // পাতার আইকন। ইউজার পাতা বদলানোর সময় বেছে নিতে পারেন (data.icon), না নিলে HOME_ICONS
  const ICONS = {
    page: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
    book: '<path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"/>',
    mosque: '<path d="M4 21V10M20 21V10M2.5 21h19M7 21v-8h10v8M7 13c-1-4 3-5.5 5-8 2 2.5 6 4 5 8M12 5V3M10.5 21v-3a1.5 1.5 0 0 1 3 0v3"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    star: '<path d="M6 6h12v12H6z"/><path d="M12 3.5l8.5 8.5-8.5 8.5L3.5 12z"/>',
    beads: '<circle cx="12" cy="10" r="7" stroke-width="3" stroke-dasharray=".1 4.3"/><path d="M12 18v4M9.5 22h5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    people: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-4 2.5-6 6-6s6 2 6 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3 2.7 3 5.5"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
    heart: '<path d="M12 20S3.5 15 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2c0 6-8.5 11-8.5 11z"/>',
    pen: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>'
  };
  const HOME_ICONS = { itihas: "clock", khalifa: "people", namaz: "beads", munajat: "moon", salat: "mosque", oboshyoi: "check", jibon: "hourglass", sura: "book", shifa: "heart", nam: "star", arbi: "pen" };
  const iconOf = t => ICONS[t.data.icon] ? t.data.icon : HOME_ICONS[t.id] || "page";
  const icon = name => svg(ICONS[name]);

  let tab = null, query = "", edit = false, raw = false;   // raw: লেখার ঘর আঁকা হচ্ছে, খালি ঘরও দেখায়
  const opened = new Set();

  // ---------- লেখার ধরন ----------
  const lines = s => s.split("\n").map(x => x.trim()).filter(Boolean);
  const TYPES = {
    text: { name: "সাধারণ লেখা", fields: [["s", "লেখা", 5]], to: d => ({ s: d }), from: f => f.s },
    head: { name: "ছোট শিরোনাম", fields: [["h", "শিরোনাম"]], to: d => ({ h: d.h }), from: f => ({ h: f.h }) },
    verse: {
      name: "দোয়া বা আয়াত", fields: [["t", "উচ্চারণ", 4], ["m", "অর্থ বা ফজিলত", 4], ["n", "আয়াত নম্বর (না দিলেও চলে)"], ["r", "কতবার (না দিলেও চলে)"]],
      to: d => ({ ...d }), from: f => Object.fromEntries(["n", "t", "m", "r"].filter(k => f[k]).map(k => [k, f[k]]))
    },
    fact: { name: "তথ্য (নাম ও বিবরণ)", fields: [["k", "নাম"], ["v", "বিবরণ (প্রতি লাইনে একটা)", 5]], to: d => ({ k: d.k, v: d.v.join("\n") }), from: f => ({ k: f.k, v: lines(f.v) }) },
    row: { name: "টেবিলের সারি", fields: [["c", "ঘরগুলো (প্রতি লাইনে একটা ঘর)", 4]], to: d => ({ c: d.join("\n") }), from: f => f.c.split("\n").map(x => x.trim()) },
    card: {
      name: "রঙিন কার্ড", fields: [["name", "নাম"], ["p", "প্রতি লাইনে: শিরোনাম = লেখা", 6]],
      to: d => ({ name: d.name, p: d.pairs.map(x => x.join(" = ")).join("\n") }),
      from: f => ({ name: f.name, pairs: lines(f.p).map(l => { const i = l.indexOf("="); return i < 0 ? ["", l] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }) })
    },
    img: { name: "ছবি", fields: [["cap", "ছবির নিচের লেখা (না দিলেও চলে)"]], to: d => ({ ...d }), from: f => ({ img: f.img, cap: f.cap }) }
  };
  const typeOf = d => typeof d === "string" ? "text" : Array.isArray(d) ? "row" : d.h !== undefined ? "head" : d.img ? "img" : d.pairs ? "card" : d.v ? "fact" : "verse";
  const KINDS = { notes: "সাধারণ", list: "নম্বর দেওয়া তালিকা", sura: "ভাঁজ করা (চাপলে খোলে)", waqt: "কার্ড পাশাপাশি", chips: "ছোট ছোট ট্যাগ", steps: "ধাপ (তীর চিহ্ন দিয়ে)", friday: "সবুজ বাক্স" };
  const DEFAULT_TYPE = { waqt: "card", table: "row", sura: "verse", verse: "verse", facts: "fact" };

  const plain = d => {
    const s = { text: () => d, head: () => d.h, row: () => d.join(", "), img: () => d.cap || "",
      fact: () => [d.k, ...d.v].filter(Boolean).join(": "), card: () => [d.name, ...d.pairs.map(p => p.filter(Boolean).join(": "))].join("\n"),
      verse: () => [d.t, d.m].filter(Boolean).join("\n") }[typeOf(d)]();
    return String(s).replaceAll("**", "");
  };

  // ---------- আঁকা ----------
  const hit = s => {
    if (raw) return esc(s);
    const t = nfc(s);
    if (!query) return esc(t);
    let out = "", at = 0, i;
    const low = t.toLowerCase();
    while ((i = low.indexOf(query, at)) >= 0) {
      out += esc(t.slice(at, i)) + "<mark>" + esc(t.slice(i, i + query.length)) + "</mark>";
      at = i + query.length;
    }
    return out + esc(t.slice(at));
  };
  const rich = s => String(s ?? "").split("**").map((p, i) => i % 2 ? `<b>${hit(p)}</b>` : hit(p)).join("");
  const safeImg = s => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : "";

  // কোন লেখার কোন ঘর: ডাবল ক্লিকে এটা দেখেই এডিট হয়
  const F = (id, f, hint) => ` data-f="${f}" data-n="${esc(id)}" data-ph="${hint}"`;
  function item(node, kind, n) {
    const d = node.data, type = typeOf(d), f = (k, hint) => F(node.id, k, hint), btn = raw ? "" : edit ? (kind === "chips" || kind === "steps" || type === "card" ? "" : quick(node.id)) + dots(node.id, "লেখা") : copyBtn;
    const li = (cls, body) => `<li class="${cls}" data-id="${esc(node.id)}">${body}${raw || edit || !node.id ? "" : ins}${raw || query || !node.id ? "" : grip}</li>`;
    if (type === "card") return li("card w" + n % 5, `<h3${f("name", "নাম")}>${rich(d.name)}</h3>${btn}<dl>${d.pairs.map(([a, b], i) => `<div>${a || raw ? `<dt${f(`p.${i}.0`, "শিরোনাম")}>${rich(a)}</dt>` : ""}<dd${f(`p.${i}.1`, "লেখা")}>${rich(b)}</dd></div>`).join("")}</dl>`);
    if (type === "text" && (kind === "chips" || kind === "steps")) return li("chip", `<span${f("s", "লেখা")}>${rich(d)}</span>` + (edit ? btn : ""));
    if (type === "row") return li("cells" + (edit && !raw ? " e" : ""), d.map((c, i) => i ? `<span${f("c." + i, "ঘর")}>${rich(c)}</span>` : `<strong${f("c.0", "ঘর")}>${rich(c)}</strong>`).join("") + (edit ? btn : "")).replace("<li ", `<li style="--n:${Math.max(1, d.length)}" `);
    if (type === "head") return li("sub" + (d.align === "center" ? " mid" : ""), `<h3${f("h", "ছোট শিরোনাম")}>${rich(d.h)}</h3>${edit ? btn : ""}`);
    if (type === "img") return li("pic", `<figure><img src="${safeImg(Store.img(d.img))}" alt="${esc(d.cap || "")}">${d.cap || raw ? `<figcaption${f("cap", "ছবির নিচের লেখা")}>${rich(d.cap)}</figcaption>` : ""}</figure>${edit ? btn : ""}`);
    let num = "", body;
    if (type === "fact") body = `<div class="fact">${d.k || raw ? `<h4${f("k", "নাম")}>${rich(d.k)}</h4>` : ""}${(raw && !d.v.length ? [""] : d.v).map((v, i) => `<p${f("v." + i, "বিবরণ")}>${rich(v)}</p>`).join("")}</div>`;
    else if (type === "verse") {
      num = kind === "sura" || d.n ? `<span class="num"${f("n", "নং")}>${esc(raw ? d.n || "" : bn(d.n || ""))}</span>` : "";
      body = `<div><p class="say"${f("t", "উচ্চারণ")}>${rich(d.t)}</p>${d.m || raw ? `<p class="mean"${f("m", "অর্থ বা ফজিলত")}>${rich(d.m)}</p>` : ""}${d.r || raw ? `<p class="mean"${f("r", "কতবার")}>${rich(d.r)}</p>` : ""}</div>`;
    } else {
      num = kind === "list" ? `<span class="num">${bn(n + 1)}</span>` : "";
      body = `<p${f("s", "লেখা")}>${rich(d)}</p>`;
    }
    return li("row" + (num ? " n" : ""), num + body + btn);
  }

  function section(s, rows, from) {
    const { title, kind, virtue } = s.data, el = kind === "list" ? "ol" : "ul";
    const vir = !query && virtue?.length ? `<div class="virtue"><h3>ফজিলত</h3>${virtue.map((v, i) => `<p${F(s.id, "virtue." + i, "ফজিলত")}>${rich(v)}</p>`).join("")}</div>` : "";
    const list = `${vir}<${el} class="${esc(kind)}">${rows.map(([it, n]) => item(it, kind, n)).join("")}</${el}>` +
      (query ? "" : `<button class="add${edit ? "" : " thin"}" type="button" data-do="add" data-id="${esc(s.id)}">+ নতুন রো</button>`);
    const name = `${query ? `<small>${esc(from)}</small>` : ""}<span${F(s.id, "title", "শিরোনাম")}>${esc(bn(nfc(title)))}</span>`;
    const more = edit ? dots(s.id, "অংশ") : "", mid = isMid(s) ? " mid" : "";
    return kind === "sura" && !query
      ? `<details id="${esc(s.id)}"${opened.has(s.id) ? " open" : ""}><summary class="${mid}"><h2>${name}</h2>${more}${grip}</summary>${list}</details>`
      : `<section id="${esc(s.id)}"><div class="h${mid}"><h2>${name}</h2>${more}${query ? "" : grip}</div>${list}</section>`;
  }

  const tabs = () => Store.children("");
  const total = t => Store.children(t.id).reduce((a, x) => a + Store.children(x.id).length, 0);
  // হোমের লেখা আর অ্যাপের নামও বদলানো যায়; বদলালে "app-home" নামের node হয়
  const HERO = { title: "আসসালামু আলাইকুম", ar: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", name: "ইসলাম" };
  const hero = () => { const n = Store.nodes.get("app-home"); return n && !n.del ? n.data : HERO; };
  // হেডলাইন মাঝে না বামে: অংশের নিজেরটা, না থাকলে মেনুর "সব হেডলাইন"
  const isMid = s => (s.data.align || hero().align) === "center";
  function home(all) {
    $("greet").textContent = hero().title; $("ar").textContent = hero().ar; $("ar").hidden = !hero().ar;
    $("heroEdit").hidden = !edit;
    $("today").textContent = new Date().toLocaleDateString("bn-BD", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const last = all.find(t => t.id === local.get("last"));
    $("resume").hidden = !last;
    if (last) { $("resume").href = "#" + last.id; $("resume").textContent = `পড়া চালিয়ে যান: ${nfc(last.data.title)}`; }
    $("cards").innerHTML = all.map(t => `<div class="cell" data-tab="${esc(t.id)}"><a class="tile" draggable="false" href="#${esc(t.id)}"><span class="ico">${icon(iconOf(t))}</span><strong>${esc(nfc(t.data.title))}</strong><small>${bn(Store.children(t.id).length)}টি অংশ, ${bn(total(t))}টি লেখা</small></a>${edit ? dots(t.id, "পাতা") : ""}${grip}</div>`).join("") +
      (edit ? '<button class="tile new" type="button" data-do="addTab">+ নতুন পাতা</button>' : "");
  }
  function draw() {
    if (ed || drag) { stale = true; return; }   // লেখার মাঝে সিঙ্ক থেকে কিছু এলে লেখা শেষে আঁকে
    stale = false;
    const all = tabs();
    if (!all.some(t => t.id === tab)) tab = "home";
    const cur = Store.nodes.get(tab), isHome = !cur && !query;
    const found = [];
    for (const t of query ? all : cur ? [cur] : [])
      for (const s of Store.children(t.id)) {
        const rows = Store.children(s.id).map((it, n) => [it, n]).filter(([it]) => !query || norm(plain(it.data)).includes(query));
        if (rows.length || !query) found.push([s, rows, t.data.title]);
      }
    const count = found.reduce((a, f) => a + f[1].length, 0);
    $("name").textContent = hero().name;
    $("tip").hidden = !edit;
    $("home").hidden = !isHome;
    if (isHome) home(all);
    $("head").hidden = isHome;
    if (cur && !query) { $("title").dataset.f = "title"; $("title").dataset.n = cur.id; } else { delete $("title").dataset.f; delete $("title").dataset.n; }
    $("title").textContent = query ? "খোঁজার ফল" : cur ? nfc(cur.data.title) : "";
    $("stats").textContent = `${bn(found.length)}টি অংশ, ${bn(count)}টি লেখা`;
    document.title = cur ? `${cur.data.title} | ${hero().name}` : hero().name;
    $("main").innerHTML = found.map(f => section(...f)).join("") +
      (!query && cur ? `<button class="add ${edit ? "big" : "thin"}" type="button" data-do="addSection">+ নতুন অংশ (হেডলাইন)</button>` : "");
    const jump = !query && found.length > 1;
    $("jump").hidden = !jump;
    $("jump").classList.toggle("folded", jump && found[0][0].data.kind === "sura");   // ভাঁজ করা তালিকা নিজেই সূচি, ছোট জানালায় আবার লাগে না
    $("body").classList.toggle("toc", jump);
    $("jump").innerHTML = jump ? "<h2>এই পাতায়</h2>" + found.map(([s]) => `<a href="#${esc(s.id)}" data-go="${esc(s.id)}">${esc(bn(nfc(s.data.title)))}</a>`).join("") : "";
    $("none").hidden = !query || found.length > 0;
    $("empty").hidden = isHome || !!query || edit || found.length > 0;
    $("tabs").innerHTML = `<a href="#home"${isHome ? ' aria-current="page"' : ""}>${svg('<path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6"/>')}<span>হোম</span></a>` +
      all.map(t => `<a href="#${esc(t.id)}" data-tab="${esc(t.id)}" draggable="false"${t.id === tab && !query ? ' aria-current="page"' : ""}>${icon(iconOf(t))}<span>${esc(nfc(t.data.title))}</span><small>${bn(total(t))}</small>${ren(t.id)}${grip}</a>`).join("") +
      '<button type="button" data-do="addTab">+ নতুন পাতা</button>';
    const at = all.findIndex(t => t.id === tab), step = (t, label) => t ? `<a href="#${esc(t.id)}"><small>${label}</small>${esc(nfc(t.data.title))}</a>` : "<span></span>";
    $("pager").hidden = !!query || !cur || all.length < 2;
    $("pager").innerHTML = step(all[at - 1], "আগের পাতা") + step(all[at + 1], "পরের পাতা");
    $("tabMenu").hidden = !edit || !cur || !!query;
    $("tabMenu").dataset.id = tab || "";
    $("editBtn").textContent = edit ? "এডিট শেষ" : "এডিট";
    $("editBtn").setAttribute("aria-pressed", edit);
    document.body.classList.toggle("editing", edit);
    spy();
  }
  // পড়তে পড়তে কোন অংশে আছি, সূচিতে সেটা জ্বলে
  function spy() {
    if ($("jump").hidden) return;
    const links = [...$("jump").querySelectorAll("a")];
    let on = links[0];
    for (const a of links) if ($(a.dataset.go).getBoundingClientRect().top < 140) on = a;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4 && scrollY > 0) on = links.at(-1);
    if (on.classList.contains("on")) return;
    links.forEach(a => a.classList.toggle("on", a === on));
    const j = $("jump");
    if (j.scrollHeight > j.clientHeight) j.scrollTop = on.offsetTop - j.clientHeight / 2;
  }
  // পাতার তালিকা লম্বা হলে চলতি পাতাটা যেন চোখের সামনে থাকে
  function centerTab() {
    const on = $("tabs").querySelector("[aria-current]");
    if (!on) return;
    const a = on.getBoundingClientRect(), b = $("tabs").getBoundingClientRect();
    if (a.top < b.top || a.bottom > b.bottom) $("tabs").scrollTop += a.top - b.top - b.height / 2;
  }
  const sideOpen = () => $("side").matches(":popover-open");
  function show(id) { finish(); if (sideOpen()) $("side").hidePopover(); tab = id; query = ""; $("q").value = ""; if (Store.nodes.get(id)?.type === "tab") local.set("last", id); draw(); centerTab(); scrollTo({ top: 0, behavior: "instant" }); }
  const route = () => show(location.hash.slice(1));

  // ---------- সিঙ্কের অবস্থা ----------
  function status() {
    const n = Store.pending().length, wait = n ? `${bn(n)}টি বদল জমা আছে` : "";
    const [cls, text] = Store.error ? ["bad", Store.error]
      : Store.state === "busy" ? ["busy", "সিঙ্ক হচ্ছে"]
      : n && !Store.token ? ["off", `${wait}, শুধু এই ডিভাইসে। অন্য ডিভাইসে পাঠাতে মেনু থেকে সিঙ্ক চালু করুন।`]
      : Store.state === "offline" ? ["off", "ইন্টারনেট পাওয়া যাচ্ছে না। " + (wait ? wait + ", পেলেই যাবে।" : "সব লেখা পড়া আর বদলানো যাবে।")]
      : n ? ["busy", wait] : ["ok", "সিঙ্ক হয়েছে"];
    $("sync").className = cls;
    $("sync").setAttribute("aria-label", "সিঙ্ক করুন। " + text);
    $("sync").title = text;
    $("note").hidden = !(cls === "bad" || (cls === "off" && n));
    $("note").textContent = text;
    $("upd").hidden = !(IN_APP && Store.update);
    if (Store.update) { $("updLink").href = Store.update.url; $("updName").textContent = bn(Store.update.name); }
    if ($("syncText")) $("syncText").textContent = text;
  }

  let timer;
  function toast(msg, undo, ms) {
    $("toast").innerHTML = `<span>${esc(msg)}</span>` + (undo ? '<button type="button">ফেরান</button>' : "");
    if (undo) $("toast").querySelector("button").onclick = () => { undo(); $("toast").classList.remove("on"); };
    $("toast").classList.add("on");
    clearTimeout(timer);
    timer = setTimeout(() => $("toast").classList.remove("on"), ms || (undo ? 7000 : 1800));
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* পুরনো পদ্ধতি */ }
    const t = document.createElement("textarea");
    t.value = text; t.style.cssText = "position:fixed;opacity:0";
    document.body.append(t); t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }

  // ---------- জানালা ----------
  const dlg = $("dlg");
  let dirtyForm = false;
  function open(title, html) {
    dirtyForm = false;
    dlg.innerHTML = `<div class="dh"><h2>${esc(title)}</h2><button type="button" data-close aria-label="বন্ধ করুন">✕</button></div>${html}`;
    dlg.querySelectorAll("[data-close]").forEach(b => b.onclick = close);
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }
  const close = () => { dirtyForm = false; dlg.close(); };
  // লেখা অর্ধেক থাকলে ভুল করে বন্ধ হয়ে যেন না হারায়
  function tryClose() {
    if (!dirtyForm) return close();
    if (dlg.querySelector(".lose")) return;
    dlg.insertAdjacentHTML("beforeend", '<div class="lose"><p>লেখা সেভ হয়নি।</p><button type="button" class="red">বাদ দিন</button><button type="button">লিখতে থাকুন</button></div>');
    const [a, b] = dlg.querySelectorAll(".lose button");
    a.onclick = close; b.onclick = () => dlg.querySelector(".lose").remove();
    b.scrollIntoView({ block: "center" });
  }
  dlg.addEventListener("cancel", e => { e.preventDefault(); tryClose(); });
  dlg.addEventListener("input", () => { dirtyForm = true; });
  dlg.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) dlg.querySelector("form .main")?.click(); });
  dlg.addEventListener("click", e => { if (e.target === dlg) tryClose(); });
  // Android-এর Back বোতাম
  window.appBack = () => { if (sideOpen()) { $("side").hidePopover(); return true; } if (dlg.open) { tryClose(); return true; } if (ed) { finish(); return true; } if (edit) { edit = false; draw(); return true; } return false; };

  const field = ([k, label, rows], v = "") => `<label>${esc(label)}${rows ? `<textarea name="${k}" rows="${rows}">${esc(v)}</textarea>` : `<input name="${k}" value="${esc(v)}" autocomplete="off">`}</label>`;
  const options = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(n)}</option>`).join("");
  const save = '<p class="err" role="alert"></p><div class="acts"><button class="main">সেভ করুন</button><button type="button" data-close>বাতিল</button></div>';
  function submit(fn) {
    const form = dlg.querySelector("form"), err = dlg.querySelector(".err"), btn = form.querySelector(".main");
    form.onsubmit = async e => {
      e.preventDefault(); err.textContent = ""; btn.disabled = true;
      try { await fn(Object.fromEntries(new FormData(form)), e.submitter); } catch (x) { err.textContent = x.message; }
      btn.disabled = false;
    };
  }

  // ---------- বদল ----------
  const mid = (a, b) => a && b ? (a.pos + b.pos) / 2 : a ? a.pos + 1000 : b ? b.pos - 1000 : 1000;
  /** ref-এর আগে/পরে জায়গা; ref না থাকলে শেষে */
  function place(parent, ref, before) {
    const l = Store.children(parent), i = ref ? l.findIndex(n => n.id === ref) : l.length - 1;
    return before ? mid(l[i - 1], l[i]) : mid(l[i], l[i + 1]);
  }
  function commit(list, msg) {
    finish(true);
    change(list);
    draw();
    toast(msg, undo);
  }
  // Ctrl+Z / Ctrl+Y: প্রতিটা কাজের আগের ও পরের অবস্থা। অ্যাপ বন্ধ করলে মুছে যায়, তখন "আগের লেখা" থেকে ফেরানো যায়
  const back = [], ahead = [];
  const snap = id => { const n = Store.nodes.get(id); return n ? { id, type: n.type, parent: n.parent, pos: n.pos, data: n.data, del: n.del } : { id, del: 1 }; };
  function record(before) {
    const after = before.map(b => snap(b.id));
    if (before.every((b, i) => b.del && after[i].del || (b.del === after[i].del && b.pos === after[i].pos && b.parent === after[i].parent && JSON.stringify(b.data) === JSON.stringify(after[i].data)))) return;
    back.push({ before, after }); if (back.length > 200) back.shift();
    ahead.length = 0; arrows();
  }
  const change = list => record(Store.change(list));
  function arrows() {
    document.querySelectorAll("[data-undo]").forEach(b => { b.disabled = !back.length; });
    document.querySelectorAll("[data-redo]").forEach(b => { b.disabled = !ahead.length; });
    $("steps").classList.toggle("none", !back.length && !ahead.length);
  }
  function step(from, to, side, msg, none) {
    // লেখার মাঝে থাকলে আগে ওই লেখার ভেতরের বদল ফেরে, সেটা শেষ হলে তার আগের কাজ
    if (ed) {
      const was = ed.box.innerHTML;
      document.execCommand(side === "before" ? "undo" : "redo");
      if (ed && ed.box.innerHTML !== was) return typed();
      finish(true);
    }
    const s = from.pop();
    if (!s) { if (stale) draw(); arrows(); return toast(none); }
    to.push(s); Store.change(s[side]);
    const id = s[side][0].id, n = Store.nodes.get(id);
    let p = n; while (p && p.type !== "tab") p = Store.nodes.get(p.parent);
    if (p && !p.del && (n.type !== "tab" || s.before[0].del !== s.after[0].del)) tab = p.id;
    query = ""; $("q").value = "";
    draw(); arrows();
    history.replaceState(null, "", "#" + tab);
    if (n.type !== "tab" && !n.del) reveal(id);
    toast(msg);
  }
  const undo = () => step(back, ahead, "before", "আগের অবস্থায় ফিরেছে", "এর আগে আর কিছু নেই");
  const redo = () => step(ahead, back, "after", "আবার সামনে এসেছে", "এর সামনে আর কিছু নেই");
  document.addEventListener("keydown", e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || dlg.open || e.target.matches?.("input, textarea")) return;
    // বাংলা কীবোর্ডে e.key অন্য অক্ষর হয়, তাই e.code
    const z = e.code === "KeyZ" || e.key.toLowerCase() === "z", y = e.code === "KeyY" || e.key.toLowerCase() === "y";
    if (!z && !y) return;
    e.preventDefault(); z && !e.shiftKey ? undo() : redo();
  });
  function reveal(id) {
    const el = document.querySelector(`[data-id="${CSS.escape(id)}"]`) || $(id);
    if (!el) return;
    const d = el.closest("details"); if (d) { opened.add(d.id); d.open = true; }
    el.scrollIntoView({ block: "center" }); el.classList.add("flash");
    setTimeout(() => el.classList.remove("flash"), 1600);
  }

  const shrink = file => new Promise((ok, no) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error("এই ছবিটা খোলা যাচ্ছে না। JPG বা PNG দিন।")); };
    im.onload = () => {
      URL.revokeObjectURL(url);
      let max = 1280, out;
      do {
        const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        out = c.toDataURL("image/jpeg", .82); max *= .75;
      } while (out.length > 600000 && max > 300);
      ok(out);
    };
    im.src = url;
  });

  /** node থাকলে এডিট, না থাকলে নতুন (at = {parent, ref, before}) */
  function editItem(node, at) {
    const kind = Store.nodes.get(node ? node.parent : at.parent).data.kind;
    let type = node ? typeOf(node.data) : DEFAULT_TYPE[kind] || "text", img = node ? Store.img(node.data.img) : "", picked = false;
    const where = {};
    for (const t of tabs()) for (const s of Store.children(t.id)) where[s.id] = `${t.data.title} › ${s.data.title}`;
    open(node ? "লেখা বদলান" : "নতুন লেখা", `<form><fieldset class="types"><legend>ধরন</legend>${Object.entries(TYPES).map(([k, t]) => `<label><input type="radio" name="type" value="${k}"${k === type ? " checked" : ""}>${t.name}</label>`).join("")}</fieldset>
      <div id="fields"></div><div id="look"></div>${node ? `<label>কোন অংশে থাকবে<select name="parent">${options(where, node.parent)}</select></label>` : ""}${node ? save : save.replace("</button>", '</button><button id="more">সেভ করে আরেকটা</button>')}</form>`);
    const box = $("fields");
    // লিখতে লিখতেই নিচে দেখা যায় অ্যাপে কেমন দেখাবে
    const sample = () => {
      const f = Object.fromEntries(new FormData(dlg.querySelector("form")));
      const any = type !== "img" && TYPES[type].fields.some(([k]) => f[k]?.trim());
      $("look").innerHTML = any ? `<h3>যেমন দেখাবে</h3><ul class="${esc(kind)}">${item({ id: "", data: TYPES[type].from(f) }, kind, 0)}</ul>` : "";
    };
    const fill = v => {
      box.innerHTML = (type === "img" ? `<label class="file">ছবি বাছুন<input type="file" id="pick" accept="image/*"></label><img id="prev" alt="" ${img ? `src="${safeImg(img)}"` : "hidden"}>` : "") +
        TYPES[type].fields.map(f => field(f, v[f[0]] ?? "")).join("") +
        (type === "img" || type === "row" ? "" : '<button type="button" id="mark">বাছা লেখা রঙিন করুন</button>');
      if (type === "img") $("pick").onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        dlg.querySelector(".err").textContent = "";
        try { img = await shrink(f); picked = true; $("prev").src = img; $("prev").hidden = false; } catch (x) { dlg.querySelector(".err").textContent = x.message; }
      };
      let last = box.querySelector("textarea,input:not([type=file])");
      box.onfocusin = e => { if (e.target.matches("textarea,input:not([type=file])")) last = e.target; };
      if ($("mark")) $("mark").onclick = () => {
        const a = last.selectionStart, b = last.selectionEnd, v = last.value;
        if (a === b) return toast("আগে লেখার কিছু অংশ বাছুন");
        const s = v.slice(a, b), put = s.includes("**") ? s.replaceAll("**", "") : `**${s}**`;
        last.value = v.slice(0, a) + put + v.slice(b); last.focus(); last.setSelectionRange(a, a + put.length); dirtyForm = true; sample();
      };
      sample();
    };
    fill(node ? TYPES[type].to(node.data) : {});
    box.oninput = sample;
    dlg.querySelector(".types").onchange = e => {
      // ধরন বদলালে লেখা যেন না হারায়
      const old = Object.fromEntries(new FormData(dlg.querySelector("form")));
      const all = TYPES[type].fields.map(f => old[f[0]]).filter(Boolean).join("\n");
      type = e.target.value;
      const keep = TYPES[type].fields, big = keep.find(f => f[2]) || keep[0];
      fill({ [big[0]]: all });
      dirtyForm = true;
    };
    submit((f, by) => {
      for (const k in f) if (typeof f[k] === "string") f[k] = f[k].trim();
      if (type === "img") { if (!picked && !node?.data.img) throw new Error("আগে একটা ছবি বাছুন।"); f.img = picked ? Store.addImg(img) : node.data.img; }
      else if (!TYPES[type].fields.some(([k]) => f[k])) throw new Error("কিছু লিখুন।");
      const data = TYPES[type].from(f);
      if (type === "head" && node?.data.align) data.align = node.data.align;
      close();
      let id;
      if (node) {
        id = node.id;
        commit([{ id, data, ...(f.parent !== node.parent ? { parent: f.parent, pos: place(f.parent) } : {}) }], "সেভ হয়েছে");
      } else {
        id = Store.newId();
        commit([{ id, parent: at.parent, type: "item", pos: place(at.parent, at.ref, at.before), data }], "যোগ হয়েছে");
      }
      if (!node || f.parent === node.parent) reveal(id);
      if (by?.id === "more") editItem(null, { parent: at.parent, ref: id });
    });
    if (!node) box.querySelector("textarea,input")?.focus();
  }

  function editSection(node, at) {
    const d = node?.data || { title: "", kind: "notes" };
    const kinds = d.kind in KINDS ? KINDS : { [d.kind]: "এখন যেমন আছে", ...KINDS };
    const where = Object.fromEntries(tabs().map(t => [t.id, t.data.title]));
    open(node ? "অংশ বদলান" : "নতুন অংশ", `<form>${field(["title", "অংশের শিরোনাম"], d.title)}<label>দেখতে কেমন হবে<select name="kind">${options(kinds, d.kind)}</select></label>
      ${field(["virtue", "ফজিলত (উপরে আলাদা বাক্সে, না দিলেও চলে)", 3], (d.virtue || []).join("\n"))}
      ${node ? `<label>কোন পাতায় থাকবে<select name="parent">${options(where, node.parent)}</select></label>` : ""}${save}</form>`);
    submit(f => {
      if (!f.title.trim()) throw new Error("শিরোনাম লিখুন।");
      const v = lines(f.virtue), data = { title: f.title.trim(), kind: f.kind, ...(d.align ? { align: d.align } : {}), ...(v.length ? { virtue: v } : {}) };
      const id = node?.id || Store.newId();
      close();
      if (node) commit([{ id, data, ...(f.parent !== node.parent ? { parent: f.parent, pos: place(f.parent) } : {}) }], "সেভ হয়েছে");
      else { opened.add(id); commit([{ id, parent: tab, type: "section", pos: place(tab, at?.ref, at?.before), data }], "অংশ যোগ হয়েছে"); reveal(id); }
    });
    if (!node) dlg.querySelector("input").focus();
  }
  /** এই পাতার সব অংশ অন্য পাতার শেষে বসায়, তারপর খালি পাতাটা সরায়। এক Ctrl+Z-এ সব ফেরে। */
  function joinTab(node) {
    const all = tabs(), i = all.findIndex(t => t.id === node.id), rest = all.filter(t => t.id !== node.id);
    open("দুই পাতা এক করুন", `<form><p>“${esc(nfc(node.data.title))}” পাতার সব লেখা নিচের পাতাটার শেষে যাবে। কোনো লেখা মুছবে না, শুধু “${esc(nfc(node.data.title))}” নামটা তালিকা থেকে সরে যাবে।</p>
      <label>কোন পাতার সাথে<select name="to">${options(Object.fromEntries(rest.map(t => [t.id, nfc(t.data.title)])), (all[i - 1] || all[i + 1]).id)}</select></label><p class="err" role="alert"></p><div class="acts"><button class="main">এক করুন</button><button type="button" data-close>বাতিল</button></div></form>`);
    submit(f => {
      const moved = Store.children(node.id), pos = place(f.to);
      close(); finish(true);
      tab = f.to; query = ""; $("q").value = "";
      commit([...moved.map((s, k) => ({ id: s.id, parent: f.to, pos: pos + k * 1000 })), { id: node.id, del: 1 }], "দুই পাতা এক হয়েছে");
      history.replaceState(null, "", "#" + tab); local.set("last", tab); centerTab();
      if (moved.length) reveal(moved[0].id);
    });
  }
  function editTab(node) {
    open(node ? "পাতা বদলান" : "নতুন পাতা", `<form>${field(["title", "পাতার নাম"], node?.data.title)}<fieldset><legend>আইকন</legend>${Object.keys(ICONS).map(k => `<label><input type="radio" name="icon" value="${k}"${k === (node ? iconOf(node) : "page") ? " checked" : ""}>${icon(k)}</label>`).join("")}</fieldset>${save}${node && tabs().length > 1 ? '<button type="button" class="join">অন্য পাতার সাথে এক করুন</button>' : ""}${node ? '<button type="button" class="red gone">এই পাতা মুছুন</button>' : ""}</form>`);
    if (node) dlg.querySelector(".gone").onclick = () => del(node);
    if (node && tabs().length > 1) dlg.querySelector(".join").onclick = () => joinTab(node);
    submit(f => {
      if (!f.title.trim()) throw new Error("নাম লিখুন।");
      const id = node?.id || Store.newId();
      close();
      if (!node) tab = id;
      commit([node ? { id, data: { ...node.data, title: f.title.trim(), icon: f.icon } } : { id, parent: "", type: "tab", pos: place(""), data: { title: f.title.trim(), icon: f.icon } }], node ? "সেভ হয়েছে" : "পাতা যোগ হয়েছে");
      if (!node) { location.hash = id; centerTab(); }
    });
    dlg.querySelector("input").focus();
  }

  // ---------- লেখার জায়গাতেই এডিট ----------
  // ডাবল ক্লিক করলে ওই লেখাটাই লেখার ঘর হয়ে যায়। থামলেই জমা হয় (saveNow), বাইরে চাপলে শেষ (finish)।
  // ed = {id, kind, box, draft, orig, at, dirty, t}; draft থাকলে node এখনো তৈরি হয়নি, কিছু লিখলে তবেই হয়।
  let ed = null, stale = false, down = false, drag = null;
  const fields = e => e.box.matches("[data-f]") ? [e.box] : [...e.box.querySelectorAll("[data-f]")];
  const textOf = el => {
    let s = "";
    for (const c of el.childNodes) {
      if (c.nodeType === 3) s += c.data;
      else if (c.tagName === "BR") s += "\n";
      else { const t = textOf(c); s += c.tagName === "B" && t.trim() ? `**${t}**` : (/^(DIV|P)$/.test(c.tagName) && s ? "\n" : "") + t; }
    }
    return s;
  };
  const val = el => textOf(el).replace(/\u00a0/g, " ").trim();
  const baseData = e => { const n = Store.nodes.get(e.id); return n && !n.del ? n.data : e.draft?.data ?? e.orig.data; };
  /** পর্দায় যা লেখা আছে তা থেকে node-এর data */
  function build(e) {
    const d = baseData(e), m = {}, many = {};
    for (const el of fields(e)) {
      const [k, , sub] = el.dataset.f.split("."), v = val(el);
      if (k === "p") { if (sub === "0") (many.p ??= []).push([v, ""]); else many.p.at(-1)[1] = v; }
      else if (el.dataset.f.includes(".")) (many[k] ??= []).push(v);
      else m[k] = v;
    }
    const full = l => (l || []).filter(Boolean);
    if (e.kind !== "item") {
      const out = { ...d };
      for (const k in m) out[k] = m[k].replace(/\s+/g, " ");
      if (many.virtue) { out.virtue = full(many.virtue); if (!out.virtue.length) delete out.virtue; }
      return out;
    }
    switch (typeOf(d)) {
      case "text": return m.s;
      case "head": return { ...d, h: m.h };
      case "row": return many.c;
      case "img": return { ...d, cap: m.cap };
      case "fact": return { k: m.k, v: full(many.v) };
      case "card": return { name: m.name, pairs: many.p.filter(p => p[0] || p[1]) };
      default: { const out = { ...d, ...m }; for (const k in m) if (!m[k]) delete out[k]; if (out.t === undefined) out.t = ""; return out; }
    }
  }
  function blank(e, d) {
    if (e.kind !== "item") return !d.title;
    return { text: () => !d, head: () => !d.h, row: () => !d.some(Boolean), img: () => false, fact: () => !d.k && !d.v.length,
      card: () => !d.name && !d.pairs.some(p => p[1]), verse: () => !d.t && !d.m && !d.r }[typeOf(baseData(e))]();
  }
  function saveNow() {
    if (!ed?.dirty) return;
    clearTimeout(ed.t); ed.dirty = false;
    const data = build(ed), cur = Store.nodes.get(ed.id);
    if (blank(ed, data) || (cur && !cur.del && JSON.stringify(cur.data) === JSON.stringify(data))) return;
    // একবার লেখার মধ্যে বারবার জমা হলেও "আগের লেখা"-য় একটাই থাকে; মাঝে অন্য ডিভাইসের বদল এলে সেটাও রাখে
    Store.change([cur ? { id: ed.id, data, del: 0 } : { ...ed.draft, data }], !(cur && cur.at === ed.at));
    ed.at = Store.nodes.get(ed.id).at; ed.changed = true;
  }
  function finish(quiet) {
    if (!ed) return;
    saveNow();
    const e = ed, empty = blank(e, build(e)), cur = Store.nodes.get(e.id);
    ed = null; stale = true;
    fields(e).forEach(el => el.removeAttribute("contenteditable"));
    $("pen").hidden = true; document.body.classList.remove("writing");
    if (empty && e.kind !== "item") { if (e.changed) Store.change([e.orig]); toast("এটা খালি রাখা যায় না, আগেরটাই আছে"); }
    else if (empty) { if (cur && !cur.del) { Store.change([{ id: e.id, del: 1 }]); if (!e.draft) toast("মোছা হয়েছে", undo); } }
    else if (e.changed && !quiet) toast("সেভ হয়েছে", undo);
    record([e.orig]);
    // যে চাপে লেখা শেষ হলো সেই চাপটা আগে কাজ করুক, তারপর নতুন করে আঁকা
    const later = () => setTimeout(() => { if (stale) draw(); });
    if (down) addEventListener("pointerup", later, { once: true }); else later();
  }
  function caret(el, pt) {
    el.focus({ preventScroll: !!pt });
    let r = null;
    if (pt && document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(pt.x, pt.y); if (p) { r = document.createRange(); r.setStart(p.offsetNode, p.offset); } }
    else if (pt) r = document.caretRangeFromPoint?.(pt.x, pt.y);
    if (!r || !el.contains(r.startContainer)) { r = document.createRange(); r.selectNodeContents(el); r.collapse(false); }
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    if (!pt) el.scrollIntoView({ block: "nearest" });
  }
  const canType = el => { try { el.contentEditable = "plaintext-only"; } catch { el.contentEditable = "true"; } };
  const html = (node, kind, n) => { raw = true; try { return item(node, kind, n); } finally { raw = false; } };
  const made = h => { const t = document.createElement("template"); t.innerHTML = h; return t.content.firstElementChild; };
  function begin(e, f, pt) {
    ed = e;
    const fs = fields(e);
    fs.forEach(canType);
    $("pen").hidden = false; document.body.classList.add("writing");
    const type = e.kind === "item" ? typeOf(baseData(e)) : e.kind, sec = Store.nodes.get(e.id);
    $("pen").querySelectorAll("[data-only]").forEach(b => b.hidden = ![type, e.kind].some(k => b.dataset.only.split(" ").includes(k)));
    $("pen").querySelector("[data-pen=mid]").textContent = (type === "head" ? baseData(e).align === "center" : type === "section" && isMid(sec)) ? "বামে নিন" : "মাঝে নিন";
    $("toast").classList.remove("on");
    caret(fs.find(x => x.dataset.f === f) || fs.find(x => x.dataset.f !== "n") || fs[0], pt);
    pen();
  }
  /** id-র f ঘরে লেখা শুরু; f না দিলে প্রথম ঘরে */
  function start(id, f, pt) {
    finish(true); if (stale) draw();
    const el = [...$("page").querySelectorAll("[data-f]")].find(x => x.dataset.n === id && (!f || x.dataset.f === f)), n = Store.nodes.get(id);
    const li = !el && document.querySelector(`#main li[data-id="${CSS.escape(id)}"]`);
    if (!el && !li) return;
    const kind = id === "app-home" ? "hero" : n.type;
    const orig = n ? { id, parent: n.parent, pos: n.pos, data: n.data, del: n.del } : { id, del: 1 };
    const e = { id, kind, orig, draft: null };
    if (kind === "item") {
      const old = li || el.closest("li"), box = made(html(n, Store.nodes.get(n.parent).data.kind, Store.children(n.parent).findIndex(x => x.id === id)));
      old.replaceWith(box); e.box = box;
    } else if (kind === "section" && f?.startsWith("virtue")) {
      e.box = el.closest(".virtue");
      fields(e).forEach((x, i) => { raw = true; x.innerHTML = rich(n.data.virtue[i]); raw = false; });
    } else {
      if (kind === "hero") e.draft = { id, parent: "app", type: "app", del: 0, data: hero() };
      e.box = el; el.textContent = (kind === "hero" ? hero() : n.data)[el.dataset.f];
      if (kind === "hero") { e.box = el.parentElement; fields(e).forEach(x => { x.textContent = hero()[x.dataset.f]; }); }
    }
    begin(e, f, pt);
  }
  /** নতুন লেখা, ref-এর মতো একই ধরনের। at = {parent, ref, before} */
  function startNew(at) {
    finish(true); if (stale) draw();
    const sec = Store.nodes.get(at.parent), box = $(at.parent), list = box?.querySelector(":scope > ul, :scope > ol");
    if (query || !list) return editItem(null, at);
    if (box.tagName === "DETAILS") { opened.add(box.id); box.open = true; }
    const l = Store.children(at.parent), ref = Store.nodes.get(at.ref) || l.at(-1), type = ref ? typeOf(ref.data) : "";
    const like = type && type !== "head" && type !== "img" ? type : DEFAULT_TYPE[sec.data.kind] || "text", same = like === type;
    const num = same && like === "verse" && ref === l.at(-1) && String(ref.data.n || "").replace(/[০-৯]/g, c => "০১২৩৪৫৬৭৮৯".indexOf(c));
    const data = { text: () => "", verse: () => ({ ...(/^\d+$/.test(num) ? { n: bn(+num + 1) } : {}), t: "" }), fact: () => ({ k: "", v: [""] }),
      row: () => (same ? ref.data : ["", ""]).map(() => ""), card: () => ({ name: "", pairs: same && ref.data.pairs.length ? ref.data.pairs.map(p => [p[0], ""]) : [["", ""]] }) }[like]();
    const draft = { id: Store.newId(), parent: at.parent, type: "item", pos: place(at.parent, at.ref, at.before), data, del: 0 };
    const li = made(html(draft, sec.data.kind, l.length)), by = at.ref && list.querySelector(`[data-id="${CSS.escape(at.ref)}"]`);
    if (by) by[at.before ? "before" : "after"](li); else list.append(li);
    begin({ id: draft.id, kind: "item", box: li, draft, orig: { id: draft.id, del: 1 } });
  }
  const below = () => ed.kind === "item" && Store.nodes.get(ed.id) ? { parent: Store.nodes.get(ed.id).parent, ref: ed.id } : null;
  function newBelow(before) {
    saveNow();
    // শিরোনাম থেকে চাপলে ওই অংশের সবার উপরে
    if (ed.kind === "section") return startNew({ parent: ed.id, ref: Store.children(ed.id)[0]?.id, before: true });
    const at = below();
    if (!at || blank(ed, build(ed))) return finish();   // খালি ঘরে আবার Enter মানে শেষ
    startNew({ ...at, before: before === true });
  }
  /** তথ্য, কার্ড বা ফজিলতে el-এর নিচে আরেকটা খালি লাইন */
  function grow(el) {
    const f = el.dataset.f, one = f.startsWith("p.") ? el.parentElement : el;
    const c = one.cloneNode(true), xs = c.matches("[data-f]") ? [c] : [...c.querySelectorAll("[data-f]")];
    xs.forEach(x => { x.textContent = ""; });
    one.after(c); caret(xs[0]);
  }
  /** একই রো-তে ডানে নতুন সেল। সাধারণ লেখা হলে রো-টা কয়েক সেলের টেবিল-রো হয়ে যায় */
  function addCell() {
    if (ed?.kind !== "item") return;
    const e = ed, el = document.activeElement, d = build(e), type = typeOf(baseData(e)), f = el.dataset.f || "";
    if (e.box.matches(".chip")) return newBelow();
    if (type === "fact" || type === "card") return grow(/^[vp]\./.test(f) ? el : fields(e).at(-1));
    if (type === "head" || type === "img") return toast("এই লেখায় সেল যোগ হয় না, নিচে নতুন রো নিন");
    if (blank(e, d)) return toast("আগে কিছু লিখুন, তারপর সেল যোগ করুন");
    const cells = type === "row" ? [...d] : type === "text" ? [d] : [bn(d.n || ""), d.t, d.m, d.r].filter(Boolean);
    const i = type === "row" && f.startsWith("c.") ? +f.slice(2) + 1 : cells.length;
    if (cells.length > 7) return toast("এক রো-তে ৮টার বেশি সেল ধরবে না");
    cells.splice(i, 0, "");
    reshape(e, cells, "c." + i);
  }
  function delCell() {
    const e = ed, el = document.activeElement, f = el.dataset.f || "", d = build(e);
    if (/^[vp]\./.test(f) && fields(e).filter(x => x.dataset.f[0] === f[0]).length > (f[0] === "p" ? 2 : 1)) {
      (f[0] === "p" ? el.parentElement : el).remove(); typed(); return caret(fields(e).at(-1));
    }
    if (!f.startsWith("c.")) { el.textContent = ""; return typed(); }
    if (d.length < 2) return PEN.del();
    const i = +f.slice(2); d.splice(i, 1);
    reshape(e, d.length > 1 ? d : d[0], d.length > 1 ? "c." + Math.max(0, i - 1) : "s");
  }
  function reshape(e, data, f) {
    finish(true);
    change([{ ...(Store.nodes.get(e.id) ? {} : e.draft), id: e.id, data, del: 0 }]);
    draw(); start(e.id, f);
  }
  function middle() {
    const e = ed; finish(true); draw();
    const n = Store.nodes.get(e.id); if (!n || n.del) return;
    const on = n.type === "section" ? isMid(n) : n.data.align === "center";
    change([{ id: n.id, data: { ...n.data, align: on ? "left" : "center" } }]);
    draw(); start(n.id);
  }
  /** Enter: পরের ঘর, শেষ ঘরে থাকলে নিচে নতুন লেখা */
  function enter(el) {
    const fs = fields(ed), i = fs.indexOf(el), f = el.dataset.f;
    const next = fs.slice(i + 1).find(x => x.dataset.f !== "r");
    if (next) return caret(next);
    const more = val(el) && (f.startsWith("v.") || f.startsWith("virtue.") ? el : f.startsWith("p.") ? el.parentElement : null);
    if (more) {
      return grow(el);
    }
    ed.kind === "item" ? newBelow() : finish();
  }
  function typed() { if (!ed) return; ed.dirty = true; clearTimeout(ed.t); ed.t = setTimeout(saveNow, 500); }
  function newline() { document.execCommand("insertLineBreak"); typed(); }
  function color() {
    const s = getSelection(), r = s.rangeCount && s.getRangeAt(0), el = document.activeElement;
    if (!r || r.collapsed || !el.contains(r.commonAncestorContainer)) return toast("আগে লেখার কিছু অংশ বাছুন");
    const c = r.commonAncestorContainer, inB = (c.nodeType === 1 ? c : c.parentElement).closest("b");
    if (inB && el.contains(inB)) inB.replaceWith(...inB.childNodes);
    else {
      const b = document.createElement("b"); b.append(r.extractContents());
      b.querySelectorAll("b").forEach(x => x.replaceWith(...x.childNodes));
      r.insertNode(b); el.querySelectorAll("b").forEach(x => { if (!x.textContent) x.remove(); });
    }
    typed();
  }
  const PEN = {
    undo: () => undo(), redo: () => redo(), done: () => finish(), new: () => newBelow(), above: () => newBelow(true), cell: addCell, nocell: delCell, mid: middle, line: newline, color,
    del: () => { const e = ed; ed.dirty = false; clearTimeout(ed.t); const n = Store.nodes.get(e.id); ed = null; stale = true; $("pen").hidden = true; document.body.classList.remove("writing");
      record([e.orig]);
      if (n && !n.del) { change([{ id: e.id, del: 1 }]); toast("মোছা হয়েছে", undo); } draw(); },
    more: () => { const e = ed, at = e.draft && { parent: e.draft.parent }; finish(true); draw(); const n = Store.nodes.get(e.id);
      if (e.kind === "hero") editHero(); else if (n && !n.del) editNode(n); else editItem(null, at); }
  };
  // ফোনের কীবোর্ড উঠলে বোতামগুলো তার ঠিক উপরে বসে
  function pen() {
    const v = window.visualViewport; if (!v || $("pen").hidden) return;
    const up = Math.max(0, document.documentElement.clientHeight - v.height - v.offsetTop);
    $("pen").style.setProperty("--up", up + "px"); $("pen").classList.toggle("kb", up > 80);
  }
  for (const k of ["resize", "scroll"]) window.visualViewport?.addEventListener(k, pen);
  $("pen").addEventListener("mousedown", e => e.preventDefault());   // লেখার ঘর থেকে কার্সর যেন না সরে
  $("pen").addEventListener("click", e => { const b = e.target.closest("[data-pen]"); if (b && ed) PEN[b.dataset.pen](); });
  addEventListener("pointerdown", () => { down = true; }, true);
  for (const k of ["pointerup", "pointercancel"]) addEventListener(k, () => { down = false; }, true);
  $("page").addEventListener("input", e => { if (ed?.box.contains(e.target)) { if (!e.target.textContent && e.target.childElementCount < 2) e.target.textContent = ""; typed(); } });
  $("page").addEventListener("focusout", e => {
    if (!ed || ed.box.contains(e.relatedTarget) || !ed.box.contains(e.target)) return;
    if (document.hasFocus()) finish(); else saveNow();   // অন্য অ্যাপে গেলে লেখা চলতেই থাকে
  });
  $("page").addEventListener("keydown", e => {
    if (!ed?.box.contains(e.target) || e.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter") { e.preventDefault(); if (e.ctrlKey || e.metaKey) newBelow(); else if (e.shiftKey) newline(); else enter(e.target); }
    else if (e.key === "Escape") { e.preventDefault(); finish(); }
    else if ((e.ctrlKey || e.metaKey) && (e.code === "KeyB" || e.key.toLowerCase() === "b")) { e.preventDefault(); color(); }
    else if (e.key === "Tab") {
      const all = [...$("page").querySelectorAll("[data-f]")].filter(x => x.offsetParent), to = all[all.indexOf(e.target) + (e.shiftKey ? -1 : 1)];
      if (!to) return;
      e.preventDefault();
      if (ed.box.contains(to)) caret(to); else start(to.dataset.n, to.dataset.f);
    }
  });
  const leave = () => { saveNow(); if (Store.pending().length) Store.sync(); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) leave(); });
  addEventListener("pagehide", saveNow);

  const editNode = n => n.type === "tab" ? editTab(n) : n.type === "section" ? editSection(n) : editItem(n);
  const addNear = (n, before) => n.type === "section" ? editSection(null, { ref: n.id, before }) : startNew({ parent: n.parent, ref: n.id, before });
  function move(n, by) {
    const l = Store.children(n.parent), i = l.findIndex(x => x.id === n.id);
    if (!l[i + by]) return toast(by < 0 ? "এটা সবার উপরেই আছে" : "এটা সবার নিচেই আছে");
    const pos = by < 0 ? mid(l[i - 2], l[i - 1]) : mid(l[i + 1], l[i + 2]);
    close(); commit([{ id: n.id, pos }], "সরানো হয়েছে"); if (n.type === "tab") centerTab(); else reveal(n.id);
  }
  function del(n) {
    const count = n.type === "item" ? 0 : Store.children(n.id).length, tabToo = n.type === "tab";
    const go = () => { close(); commit([{ id: n.id, del: 1 }], "মোছা হয়েছে"); if (tabToo) route(); };
    if (!count) return go();
    open(`${tabToo ? "পাতা" : "অংশ"} মুছবেন?`, `<p>“${esc(n.data.title)}”-এর ভেতরে ${bn(count)}টি ${tabToo ? "অংশ" : "লেখা"} আছে, সব একসাথে মুছে যাবে। পরে “আগের লেখা” থেকে ফেরানো যাবে।</p><div class="acts"><button type="button" class="red">মুছুন</button><button type="button" data-close>বাতিল</button></div>`);
    dlg.querySelector(".red").onclick = go;
  }
  function menu(id) {
    const n = Store.nodes.get(id); if (!n) return;
    const l = Store.children(n.parent), i = l.findIndex(x => x.id === id);
    const acts = [
      [n.type === "item" ? "ধরন, ছবি বা জায়গা বদলান" : "এডিট করুন", () => editNode(n)],
      ...(n.type === "tab" ? [] : [["এর উপরে নতুন যোগ করুন", () => { close(); addNear(n, true); }], ["এর নিচে নতুন যোগ করুন", () => { close(); addNear(n, false); }]]),
      ...(i > 0 ? [["উপরে সরান", () => move(n, -1)]] : []), ...(i < l.length - 1 ? [["নিচে সরান", () => move(n, 1)]] : []),
      ...(n.type === "item" ? [["কপি করুন", async () => { close(); toast(await copy(plain(n.data)) ? "কপি হয়েছে" : "কপি করা যায়নি"); }]] : []),
      ["মুছুন", () => del(n), "red"]
    ];
    const name = n.type === "item" ? plain(n.data) || "ছবি" : n.data.title;
    open({ tab: "পাতা", section: "অংশ", item: "লেখা" }[n.type], `<p class="peek">${esc(name.slice(0, 90))}</p><div class="list-acts">${acts.map(a => `<button type="button" class="${a[2] || ""}">${a[0]}</button>`).join("")}</div>`);
    dlg.querySelectorAll(".list-acts button").forEach((b, k) => b.onclick = acts[k][1]);
  }
  function editHero() {
    const d = hero();
    open("হোমের লেখা বদলান", `<form>${field(["ar", "আরবি লেখা (না দিলেও চলে)"], d.ar)}${field(["title", "বড় লেখা"], d.title)}${field(["name", "অ্যাপের ভেতরের নাম"], d.name)}${save}</form>`);
    submit(f => {
      if (!f.title.trim() || !f.name.trim()) throw new Error("বড় লেখা আর নাম দুটোই লিখুন।");
      close(); commit([{ id: "app-home", parent: "app", type: "app", del: 0, data: { ...hero(), title: f.title.trim(), ar: f.ar.trim(), name: f.name.trim() } }], "সেভ হয়েছে");
    });
  }

  // ---------- মেনু, সিঙ্ক চালু করা, আগের লেখা ----------
  function main() {
    const link = Store.token ? '<button type="button" data-m="off">সিঙ্ক বন্ধ করুন</button>' : '<button type="button" data-m="key">সিঙ্ক চালু করুন</button>';
    open("মেনু", `<div class="size"><span>লেখার মাপ</span><button type="button" id="minus" aria-label="লেখা ছোট করুন">অ−</button><button type="button" id="plus" aria-label="লেখা বড় করুন">অ+</button></div>
      <div class="size"><span>রং</span>${[["", "নিজে নিজে"], ["light", "আলো"], ["dark", "অন্ধকার"]].map(([k, n]) => `<button type="button" data-look="${k}">${n}</button>`).join("")}</div>
      <div class="size"><span>সেলের ভেতরের ফাঁকা</span>${[["s", "কম"], ["m", "মাঝারি"], ["l", "বেশি"]].map(([k, n]) => `<button type="button" data-gap="${k}">${n}</button>`).join("")}</div>
      <div class="size"><span>সব হেডলাইন</span>${[["left", "বামে"], ["center", "মাঝে"]].map(([k, n]) => `<button type="button" data-align="${k}">${n}</button>`).join("")}</div>
      <p class="peek" id="syncText"></p>
      <div class="list-acts">${link}<button type="button" data-m="hist">আগের লেখা ও মোছা লেখা ফেরান</button></div><button type="button" class="main upd" id="update">আপডেট করুন</button><p class="ver" id="updSay" role="status">ভার্সন ${bn(APP.name)}</p>`);
    $("update").onclick = update;
    $("minus").onclick = () => resize(-1); $("plus").onclick = () => resize(1); resize(0); status();
    dlg.querySelectorAll("[data-look]").forEach(b => b.onclick = () => look(b.dataset.look)); look(local.get("look") || "");
    dlg.querySelectorAll("[data-gap]").forEach(b => b.onclick = () => gap(b.dataset.gap)); gap(local.get("gap") || "s");
    const press = () => dlg.querySelectorAll("[data-align]").forEach(b => b.setAttribute("aria-pressed", b.dataset.align === (hero().align || "left")));
    dlg.querySelectorAll("[data-align]").forEach(b => b.onclick = () => {
      const own = [...Store.nodes.values()].filter(n => n.type === "section" && !n.del && n.data.align);
      commit([{ id: "app-home", parent: "app", type: "app", del: 0, data: { ...hero(), align: b.dataset.align } }, ...own.map(n => { const { align, ...data } = n.data; return { id: n.id, data }; })], "সব হেডলাইন বদলেছে");
      press();
    });
    press();
    const go = { hist, key, off };
    dlg.querySelectorAll("[data-m]").forEach(b => b.onclick = go[b.dataset.m]);
  }
  // নতুন ভার্সন আনা। আইফোনে বসিয়ে নিজেই আবার খোলে; অ্যান্ড্রয়েডে APK নামে (বসাতে ফোন নিজে জিজ্ঞেস করে)
  async function update() {
    const b = $("update"), say = t => { if (b.isConnected) $("updSay").textContent = t; };
    const again = () => { local.set("upd", APP.name); location.reload(); };
    b.disabled = true; say("নতুন ভার্সন খুঁজছি…");
    try {
      // কম্পিউটারে পাতা সরাসরি ফাইল থেকে চলে (file:), সেখানে service worker ডাকলেই ভুল দেয়; আবার খুললেই নতুনটা আসে
      if (location.protocol === "file:") return again();
      const v = await Store.checkVersion();
      if (IN_APP) {
        if (!v) throw 0;
        if (!Store.update) return say(`সবচেয়ে নতুন ভার্সনই আছে: ${bn(APP.name)}`);
        say(`ভার্সন ${bn(v.name)} নামছে। নামলে ফাইলটা খুলে Update চাপুন।`);
        return $("updLink").click();
      }
      const r = "serviceWorker" in navigator && await navigator.serviceWorker.getRegistration();
      if (!r) return again();
      await r.update();
      const w = r.installing || r.waiting;
      if (w) {
        say("নতুন ভার্সন বসছে…");
        await new Promise((ok, no) => {
          const look = () => w.state === "activated" ? ok() : w.state === "redundant" && no();
          w.addEventListener("statechange", look); look();
        });
        return again();
      }
      say(Store.update ? `ভার্সন ${bn(v.name)} আসছে। ৫ মিনিট পর আবার চাপুন।` : `সবচেয়ে নতুন ভার্সনই আছে: ${bn(APP.name)}`);
    } catch { say("আনা গেল না। ইন্টারনেট দেখে আবার চাপুন।"); }
    finally { b.disabled = false; }
  }
  const KEY_URL = "https://github.com/settings/personal-access-tokens/new?name=islam-app&description=Islam%20app%20sync&expires_in=none&contents=write";
  function key() {
    open("সিঙ্ক চালু করুন", `<form><p>GitHub থেকে একটা চাবি (token) বানিয়ে এখানে বসাতে হবে। প্রতি ডিভাইসে একবারই।</p>
      <ol class="how"><li><a href="${KEY_URL}" target="_blank" rel="noopener">এই লিংক খুলুন</a> আর GitHub-এ লগইন করুন। <button type="button" id="copyKey">লিংক কপি</button></li>
      <li><b>Repository access</b>-এ “Only select repositories” চেপে <b>islam-bangla</b> বাছুন।</li>
      <li><b>Permissions</b>-এ <b>Contents: Read and write</b> আছে কিনা দেখুন। না থাকলে “Add permissions” থেকে দিন।</li>
      <li>নিচে <b>Generate token</b> চাপুন। <b>github_pat_</b> দিয়ে শুরু লেখাটা কপি করে নিচে বসান। এটা কাউকে দেবেন না।</li></ol>
      <label>চাবি (token)<input name="key" type="password" autocomplete="off" required></label>
      <p class="err" role="alert"></p><div class="acts"><button class="main">চালু করুন</button><button type="button" data-close>বাতিল</button></div></form>`);
    $("copyKey").onclick = async () => toast(await copy(KEY_URL) ? "লিংক কপি হয়েছে" : "কপি করা যায়নি");
    submit(async f => { await Store.connect(f.key.trim()); close(); toast("সিঙ্ক চালু হয়েছে"); });
  }
  function off() {
    const n = Store.pending().length;
    open("সিঙ্ক বন্ধ করবেন?", `<p>লেখা সব এই ডিভাইসে থাকবে, কিন্তু এখানকার নতুন বদল আর কোথাও যাবে না।${n ? ` ${bn(n)}টি বদল এখনো যায়নি।` : ""}</p><div class="acts"><button type="button" class="red">বন্ধ করুন</button><button type="button" data-close>বাতিল</button></div>`);
    dlg.querySelector(".red").onclick = () => { close(); Store.disconnect(); };
  }
  function hist() {
    const l = Store.history();
    const when = t => new Date(t).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" });
    const txt = h => (h.type === "item" ? plain(h.data) || "ছবি" : h.data.title) || "";
    open("আগের লেখা", l.length ? `<p>শেষ ১০০টি বদলের আগের অবস্থা। যেটা চান সেটার “ফেরান” চাপুন।</p><ul class="hist">${l.map((h, i) => {
      const cur = Store.nodes.get(h.id), why = cur?.del && !h.del ? "মোছা হয়েছিল" : cur && JSON.stringify(cur.data) !== JSON.stringify(h.data) ? "লেখা বদলেছিল" : "জায়গা বদলেছিল";
      return `<li><small>${when(h.saved)} · ${why}</small><p>${esc(txt(h).slice(0, 160))}</p>${h.del ? "" : `<button type="button" data-i="${i}">ফেরান</button>`}</li>`;
    }).join("")}</ul>` : "<p>এখনো কিছু বদলানো হয়নি।</p>");
    dlg.querySelectorAll("[data-i]").forEach(b => b.onclick = () => {
      const h = l[b.dataset.i], list = [{ id: h.id, parent: h.parent, type: h.type, pos: h.pos, data: h.data, del: 0 }];
      // ভেতরের লেখা ফেরালে বাইরের মোছা অংশ বা পাতাও ফেরাতে হয়
      for (let p = Store.nodes.get(h.parent); p; p = Store.nodes.get(p.parent)) if (p.del) list.push({ id: p.id, del: 0 });
      const up = Store.nodes.get(h.parent);
      tab = h.type === "tab" ? h.id : h.type === "section" ? h.parent : up ? up.parent : tab;
      close(); commit(list, "ফেরানো হয়েছে"); centerTab(); reveal(h.id);
    });
  }

  let size = Math.min(26, Math.max(15, Number(local.get("fs")) || 17));
  function resize(by) {
    size = Math.min(26, Math.max(15, size + by));
    document.documentElement.style.setProperty("--fs", size + "px");
    if ($("minus")) { $("minus").disabled = size === 15; $("plus").disabled = size === 26; }
    if (by) local.set("fs", size);
  }

  function gap(v) {
    document.documentElement.dataset.gap = v;
    local.set("gap", v);
    dlg.querySelectorAll("[data-gap]").forEach(b => b.setAttribute("aria-pressed", b.dataset.gap === v));
  }

  function look(v) {
    document.documentElement.style.colorScheme = v || "light dark";
    local.set("look", v);
    dlg.querySelectorAll("[data-look]").forEach(b => b.setAttribute("aria-pressed", b.dataset.look === v));
  }

  // ---------- চাপ ----------
  const at = b => Store.nodes.get(b.closest("[data-id]").dataset.id);
  const DO = {
    copy: async b => toast(await copy(plain(Store.nodes.get(b.closest("[data-id]").dataset.id).data)) ? "কপি হয়েছে" : "কপি করা যায়নি"),
    menu: b => menu(b.dataset.id),
    editNow: b => { const n = at(b); n.data.img ? editNode(n) : start(n.id); }, up: b => move(at(b), -1), down: b => move(at(b), 1), below: b => addNear(at(b), false), cell: b => { const n = at(b); start(n.id, Array.isArray(n.data) ? "c." + (n.data.length - 1) : undefined); addCell(); }, del: b => del(at(b)),
    rename: b => { if (sideOpen()) $("side").hidePopover(); editTab(Store.nodes.get(b.dataset.id)); },
    hero: () => { if (sideOpen()) $("side").hidePopover(); editHero(); },
    add: b => startNew({ parent: b.dataset.id }),
    addSection: () => editSection(null), addTab: () => { if (sideOpen()) $("side").hidePopover(); editTab(null); }
  };
  let tapped = null;
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-do]");
    if (b) { e.preventDefault(); return DO[b.dataset.do](b); }
    const t = e.target, sum = t.closest("summary");
    if (t.closest("#main .grip, #cards .grip")) { e.preventDefault(); tapped = null; return; }
    // ভাঁজের শিরোনামে লেখার সময় স্পেস চাপলে ব্রাউজার নিজে একটা click পাঠায়, তাতে যেন ভাঁজ না বদলায়
    if (ed && (ed.box.contains(t) || sum?.contains(ed.box))) { if (sum) e.preventDefault(); return; }
    if (!$("page").contains(t) || t.closest("a, input, button")) { tapped = null; return; }
    // ডাবল ক্লিক বা ডাবল ট্যাপে লেখা শুরু। প্রথম চাপে কোন লেখা ছিল সেটা মনে রাখে, কারণ মাঝে পাতা আবার আঁকা হতে পারে।
    // এডিট চালু থাকলে এক চাপেই; লেখা বাছাই করার সময় নয়
    const f = t.closest("[data-f]"), li = t.closest("li[data-id]");
    const what = f ? [f.dataset.n, f.dataset.f] : li ? [li.dataset.id] : null, pt = { x: e.clientX, y: e.clientY };
    const twice = tapped && e.timeStamp - tapped.at < 450 && Math.hypot(pt.x - tapped.x, pt.y - tapped.y) < 30;
    const was = tapped?.open, go = twice ? tapped.what : edit && !sum && getSelection().isCollapsed ? what : null;
    tapped = twice ? null : { what, at: e.timeStamp, open: sum?.parentElement.open, ...pt };
    if (!go) return;
    e.preventDefault();
    if (sum) sum.parentElement.open = was;   // প্রথম চাপে ভাঁজ বদলেছিল, আগের মতো করে দেয়
    const n = Store.nodes.get(go[0]);
    if (n?.type === "item" && n.data.img && !go[1]) editNode(n); else start(...go, pt);
  });
  // iPhone-এর Safari এটা না থাকলে সাধারণ লেখায় চাপ টের পায় না
  $("page").addEventListener("click", () => {});
  $("main").addEventListener("toggle", e => { if (e.target.id) opened[e.target.open ? "add" : "delete"](e.target.id); }, true);
  $("q").addEventListener("input", e => { const q = norm(e.target.value.trim()); query = q.length > 1 ? q : ""; draw(); scrollTo({ top: 0, behavior: "instant" }); });
  $("undo").onclick = undo; $("redo").onclick = redo; arrows();
  $("menuBtn").addEventListener("click", main);
  $("editBtn").addEventListener("click", () => { finish(); edit = !edit; draw(); });
  $("sync").addEventListener("click", async () => { await Store.sync(); toast($("sync").title); });
  $("side").addEventListener("toggle", centerTab);
  $("jump").addEventListener("click", e => {
    const a = e.target.closest("[data-go]");
    if (!a) return;
    e.preventDefault();
    const el = $(a.dataset.go); if (el.tagName === "DETAILS") el.open = true;
    el.scrollIntoView();
  });
  // ---------- টেনে সাজানো ----------
  // সব জায়গায় একই: ফোঁটা (.grip) ধরে; মাউসে পাতা, হোমের কার্ড আর নামের ঘর যেকোনো জায়গা ধরেই।
  // টানার সময় DOM নড়ে না, শুধু #drop দাগটা দেখায় কোথায় বসবে; ছাড়লে একবারে জমা হয় (iPhone-এ টানা মাঝপথে ছোটে না)
  const TABS = "#tabs > [data-tab], #cards > [data-tab]", ITEM = "#main li[data-id]", SEC = "#main > section, #main > details";
  const idOf = el => el.dataset.tab || el.dataset.id || el.id;
  // popover, কারণ ফোনে পাতার তালিকাও popover, সাধারণ জিনিস তার নিচে ঢাকা পড়ে
  const float = (id, on) => { const el = $(id); if (el.matches(":popover-open") !== on) on ? el.showPopover() : el.hidePopover(); };
  addEventListener("pointerdown", e => {
    const t = e.target, g = t.closest?.(".grip");
    if (e.button || drag || dlg.open || !t.closest || (!g && (e.pointerType !== "mouse" || t.closest("button, [data-do], [contenteditable]")))) return;
    let el = t.closest(TABS) || t.closest(ITEM) || (g && t.closest(SEC));
    if (!el || (!g && !el.matches(TABS) && !el.matches(".chip")) || (query && $("main").contains(el))) return;
    if (ed || stale) {
      if (!g) return;
      const id = idOf(el), sel = el.matches(TABS) ? (el.closest("#tabs") ? "#tabs > [data-tab]" : "#cards > [data-tab]") : el.matches(ITEM) ? ITEM : SEC;
      finish(true); draw();
      el = [...document.querySelectorAll(sel)].find(x => idOf(x) === id); if (!el) return;
    }
    if (g) e.preventDefault();
    const id = idOf(el), kind = el.matches(TABS) ? "tab" : el.matches(ITEM) ? "item" : "section", root = el.parentElement;
    const x0 = e.clientX, y0 = e.clientY;
    let x = x0, y = y0, on = false, to = null, frame = 0;
    drag = el;
    const line = (r, side) => {
      const s = $("drop").style, w = 4;
      $("drop").className = side === "box" ? "box" : "";
      s.left = (side === "right" ? r.right + 2 : side === "left" ? r.left - 6 : r.left) + "px"; s.top = (side === "bottom" ? r.bottom - 2 : side === "top" ? r.top - 2 : r.top) + "px";
      s.width = (side === "left" || side === "right" ? w : r.width) + "px"; s.height = (side === "top" || side === "bottom" ? w : r.height) + "px";
      float("drop", true);
    };
    const aim = () => {
      const under = document.elementFromPoint(x, y);
      if (!under) return;
      let o = under.closest(kind === "tab" ? TABS : kind === "item" ? ITEM : SEC);
      if (kind === "tab" && o?.parentElement !== root) o = null;
      if (o === el) { to = null; float("drop", false); return; }
      if (o) {
        const r = o.getBoundingClientRect(), grid = kind !== "section" && r.width < o.parentElement.clientWidth * .7;
        const before = grid ? x < r.left + r.width / 2 : y < r.top + r.height / 2;
        to = { ref: idOf(o), before };
        return line(r, grid ? (before ? "left" : "right") : before ? "top" : "bottom");
      }
      if (kind === "tab") return;
      const page = under.closest("#tabs > [data-tab]");   // অন্য পাতায়
      if (page) { to = { page: page.dataset.tab }; return line(page.getBoundingClientRect(), "box"); }
      const s = kind === "item" && under.closest(SEC);   // খালি বা ভাঁজ করা অংশ, বা অংশের শেষে
      if (s && (!s.querySelector("li[data-id]") || under.closest("summary, .add"))) { to = { into: s.id }; line((s.querySelector("summary") || s).getBoundingClientRect(), "box"); }
    };
    // কিনারায় গেলে পাতা নিজে সরে
    const loop = () => {
      frame = requestAnimationFrame(loop);
      const box = $("tabs").getBoundingClientRect(), side = root === $("tabs") || (box.width && x < box.right && x >= box.left);
      const top = side ? box.top : 70, end = side ? box.bottom : innerHeight, edge = 60;
      const by = y < top + edge ? -Math.ceil((top + edge - y) / 5) : y > end - edge ? Math.ceil((y - end + edge) / 5) : 0;
      if (by) { const s = Math.max(-16, Math.min(16, by)); if (side) $("tabs").scrollTop += s; else scrollBy({ top: s, behavior: "instant" }); aim(); }
    };
    const move = m => {
      if (m.pointerId !== e.pointerId) return;
      x = m.clientX; y = m.clientY;
      if (!on) {
        if (Math.hypot(x - x0, y - y0) < 6) return;
        on = true; getSelection().removeAllRanges();
        el.classList.add("drag"); document.body.classList.add("sorting");
        const n = Store.nodes.get(id);
        $("ghost").textContent = (n.type === "item" ? plain(n.data) || "ছবি" : n.data.title).slice(0, 42); float("ghost", true);
        // পুরো অংশ টানার সময় সব অংশ গুটিয়ে শুধু হেডলাইন থাকে, দূরে নেওয়া সহজ হয়
        if (kind === "section") { document.body.classList.add("folding"); scrollBy({ top: el.getBoundingClientRect().top + 24 - y, behavior: "instant" }); }
        loop();
      }
      $("ghost").style.transform = `translate(${Math.min(x + 14, innerWidth - $("ghost").offsetWidth - 8)}px, ${y - 44}px)`;
      aim();
    };
    const esc = k => { if (k.key === "Escape") end({ pointerId: e.pointerId, type: "cancel" }); };
    const end = u => {
      if (u.pointerId !== e.pointerId) return;
      for (const [k, f] of [["pointermove", move], ["pointerup", end], ["pointercancel", end], ["keydown", esc]]) removeEventListener(k, f, true);
      cancelAnimationFrame(frame);
      drag = null; el.classList.remove("drag"); document.body.classList.remove("sorting", "folding"); float("drop", false); float("ghost", false);
      if (on) {
        // টানা শেষে যে click আসে তাতে যেন পাতা না খোলে
        const stop = c => { c.preventDefault(); c.stopPropagation(); };
        addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => removeEventListener("click", stop, true), 50);
      }
      setTimeout(() => {
        if (on && to && u.type === "pointerup" && settle(id, to)) return;
        if (on || stale) draw();
        if (on && kind === "section") $(id)?.scrollIntoView({ block: "center", behavior: "instant" });
      });
    };
    for (const [k, f] of [["pointermove", move], ["pointerup", end], ["pointercancel", end], ["keydown", esc]]) addEventListener(k, f, true);
  });
  /** টেনে ছাড়ার পর নতুন জায়গায় বসায়। to = {ref, before} বা {into: অংশ} বা {page: পাতা} */
  function settle(id, to) {
    const n = Store.nodes.get(id);
    let parent, l, i;
    if (to.ref) {
      const o = Store.nodes.get(to.ref); if (!o) return false;
      parent = o.parent; l = Store.children(parent);
      const a = l.findIndex(x => x.id === id), b = l.findIndex(x => x.id === to.ref);
      if (a >= 0 && a === b + (to.before ? -1 : 1)) return false;   // আগের জায়গাতেই
      l = l.filter(x => x.id !== id); i = l.findIndex(x => x.id === to.ref) + (to.before ? 0 : 1);
    } else {
      parent = to.into || (n.type === "section" ? to.page : Store.children(to.page).at(-1)?.id);
      if (!parent) { toast("ওই পাতায় আগে একটা অংশ (হেডলাইন) যোগ করুন"); return false; }
      if (parent === n.parent && to.page) return false;
      l = Store.children(parent).filter(x => x.id !== id); i = l.length;
    }
    const far = to.page && to.page !== tab;
    commit([{ id, parent, pos: mid(l[i - 1], l[i]) }], far ? `“${nfc(Store.nodes.get(to.page).data.title)}” পাতায় গেছে` : "সরানো হয়েছে");
    if (n.type !== "tab" && !far) reveal(id);
    return true;
  }
  // পাশের তালিকায় নামে ডাবল ক্লিক করলে নাম বদলানোর জানালা। dblclick ধরা যায় না:
  // প্রথম ক্লিকে পাতা খুলে তালিকা নতুন করে আঁকা হয়, তাই দুই ক্লিকের মাঝের সময় গোনা
  let named = null;
  $("side").addEventListener("click", e => {
    const a = e.target.closest("#tabs > [data-tab], .brand"), key = a && (a.dataset.tab || "brand");
    if (!a || e.target.closest(".ren, .grip")) { named = null; return; }
    if (named?.key !== key || e.timeStamp - named.at > 450) { named = { key, at: e.timeStamp }; return; }
    named = null; e.preventDefault();
    if (key === "brand") DO.hero(); else DO.rename({ dataset: { id: key } });
  });
  // কীবোর্ডে: পাতার নামে থেকে Alt+↑ বা Alt+↓
  $("tabs").addEventListener("keydown", e => {
    const a = e.target.closest("[data-tab]");
    if (!a || !e.altKey || !/^Arrow(Up|Down)$/.test(e.key)) return;
    e.preventDefault(); move(Store.nodes.get(a.dataset.tab), e.key === "ArrowUp" ? -1 : 1);
    $("tabs").querySelector(`[data-tab="${CSS.escape(a.dataset.tab)}"]`)?.focus();
  });
  let tick = 0;
  addEventListener("scroll", () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; spy(); }); }, { passive: true });
  // চলতি পাতায় আবার চাপ দিলে hash বদলায় না, তাই এখানে দেখায়
  $("side").addEventListener("click", e => {
    const a = e.target.closest("a");
    if (a && a.hash === location.hash) { e.preventDefault(); route(); }
  });
  addEventListener("hashchange", () => { if (location.hash.slice(1) !== tab || query) route(); });

  resize(0); look(local.get("look") || ""); gap(local.get("gap") || "s");
  Store.onState = status;
  Store.onData = draw;   // লেখার জানালা আলাদা <dialog>, তাই লেখার মাঝে আঁকলেও হারায় না
  Store.start().then(() => {
    route(); status(); Store.sync();
    const was = local.get("upd");
    if (was) { local.set("upd", ""); toast(was === APP.name ? `আবার খোলা হয়েছে, ভার্সন ${bn(APP.name)} চলছে` : `আপডেট হয়েছে: ভার্সন ${bn(APP.name)}`, null, 5000); }
    if (!local.get("dbl")) { local.set("dbl", 1); toast("যেকোনো লেখায় ডাবল ক্লিক করলেই বদলানো যায়", null, 6000); }
  });

  // আইফোন: পুরো পর্দা (খাঁজের জায়গা style.css ছাড়ে), আর ইন্টারনেট ছাড়া চলার জন্য sw.js
  if ("standalone" in navigator) document.querySelector("meta[name=viewport]").content += ",viewport-fit=cover";
  // লোকাল পরীক্ষায় জমা ফাইল যেন ঝামেলা না করে, তাই সেখানে শুধু ?sw দিলে চলে
  if ("serviceWorker" in navigator && !IN_APP && (TEST ? location.search === "?sw" : location.protocol === "https:")) {
    const sw = navigator.serviceWorker, had = sw.controller;
    sw.register("sw.js").then(r => document.addEventListener("visibilitychange", () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
    // নতুন ভার্সন এলে নিজে থেকেই খুলে যায়; লেখার মাঝে হলে লেখা শেষ হওয়া পর্যন্ত থামে
    const fresh = () => ed || dlg.open ? setTimeout(fresh, 2000) : location.reload();
    if (had) sw.addEventListener("controllerchange", fresh, { once: true });
  }
}
