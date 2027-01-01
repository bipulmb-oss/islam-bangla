// ডেটা আর সিঙ্ক। প্রতিটা পাতা, অংশ, লেখা একেকটা node: {id, parent, type, pos, data, del, at, dirty}
// সব বদল আগে এই ডিভাইসে (IndexedDB) জমা হয়, তারপর GitHub-এর "data" শাখার state.json-এ যায়।
// state.json-এ শুধু বদলানো node থাকে (at > 0); শুরুর লেখা (data.js) সব অ্যাপের ভেতরেই আছে। ছবি আলাদা ফাইলে: img/<নাম>.jpg
const APP = { code: 12, name: "3.0" };
const IN_APP = location.hostname === "appassets.androidplatform.net";
const TEST = location.hostname.endsWith("localhost");   // phone.localhost = পরীক্ষার দ্বিতীয় ডিভাইস
const REPO = "bipulmb-oss/islam-bangla";
const GH = (TEST ? location.origin : "https://api.github.com") + "/repos/" + REPO;
const VERSION_URL = TEST ? "/app-version.json" : `https://raw.githubusercontent.com/${REPO}/main/app-version.json`;

const Store = (() => {
  const nodes = new Map(), imgs = new Map();
  let kids = null, db = null, token = "", etag = "", sha = "", hist = [], unsent = [];
  let busy = false, again = false, timer = 0, last = 0, pushed = 0;
  const S = { state: "start", error: "", update: null, onData() {}, onState() {}, get token() { return token; } };

  const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function open() {
    const r = indexedDB.open("islam-app", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("nodes", { keyPath: "id" }); r.result.createObjectStore("meta"); r.result.createObjectStore("imgs"); };
    return req(r);
  }
  // জমা না হলে ব্যবহারকারীকে জানাতে হবে, চুপ করে থাকা যাবে না
  async function save(list, meta = {}, pics = {}) {
    if (!db) return;
    const tx = db.transaction(["nodes", "meta", "imgs"], "readwrite");
    for (const n of list) tx.objectStore("nodes").put(n);
    for (const [k, v] of Object.entries(meta)) tx.objectStore("meta").put(v, k);
    for (const [k, v] of Object.entries(pics)) tx.objectStore("imgs").put(v, k);
    await new Promise((ok, no) => { tx.oncomplete = ok; tx.onabort = tx.onerror = () => no(tx.error); });
  }
  const noSave = e => { S.error = "এই ডিভাইসে জমা রাখা যায়নি: " + (e?.message || e); S.onState(); };

  const live = n => n && !n.del;
  function children(id) {
    if (!kids) {
      kids = new Map();
      for (const n of nodes.values()) if (live(n)) { if (!kids.has(n.parent)) kids.set(n.parent, []); kids.get(n.parent).push(n); }
      for (const l of kids.values()) l.sort((a, b) => a.pos - b.pos || (a.id < b.id ? -1 : 1));
    }
    return kids.get(id) || [];
  }
  const pending = () => [...nodes.values()].filter(n => n.dirty);
  const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => "abcdefghijklmnopqrstuvwxyz012345"[b & 31]).join("");

  const bare = ({ id, parent, type, pos, data, del, at }) => ({ id, parent, type, pos, data, del, at });
  const same = (a, b) => a.parent === b.parent && a.pos === b.pos && a.del === b.del && JSON.stringify(a.data) === JSON.stringify(b.data);
  // বদলের আগের অবস্থা, শেষ ১০০টা
  function remember(...list) {
    const all = new Map([...hist, ...list].map(h => [h.id + h.at + "-" + h.saved, h]));
    hist = [...all.values()].sort((a, b) => b.saved - a.saved).slice(0, 100);
  }

  /** এক বা একাধিক node বদলায়: [{id, ...বদল}]। আগের অবস্থা ফেরত দেয় (Undo-র জন্য)। log = false দিলে hist-এ রাখে না। */
  function change(list, log = true) {
    const before = [], after = [];
    for (const c of list) {
      const old = nodes.get(c.id);
      before.push(old ? { id: old.id, parent: old.parent, pos: old.pos, data: old.data, del: old.del } : { id: c.id, del: 1 });
      const n = { parent: "", type: "item", pos: 0, data: {}, del: 0, ...old, ...c, dirty: 1 };
      n.at = Math.max(Date.now(), (old?.at || 0) + 1);
      if (old && log) remember({ ...bare(old), saved: n.at });
      nodes.set(n.id, n); after.push(n);
    }
    kids = null;
    save(after, { hist }).catch(noSave);
    S.onState();
    clearTimeout(timer); // পরপর কয়েকটা বদল একসাথে যায়; দুবার পাঠানোর মাঝে অন্তত ৮ সেকেন্ড, নইলে GitHub আটকে দেয় (ঘণ্টায় ৫০০)
    timer = setTimeout(sync, Math.max(2000, pushed + 8000 - Date.now()));
    return before;
  }
  function addImg(url) {
    const name = newId();
    imgs.set(name, url); unsent.push(name);
    save([], { unsent }, { [name]: url }).catch(noSave);
    return name;
  }

  // ---------- GitHub ----------
  async function gh(path, { method = "GET", body, headers = {}, key = token } = {}) {
    let r;
    try {
      r = await fetch(GH + path, { method, cache: "no-store", signal: AbortSignal.timeout(60000), body: body && JSON.stringify(body),
        headers: { Accept: "application/vnd.github.raw+json", ...(key ? { Authorization: "Bearer " + key } : {}), ...headers } });
    } catch { throw Object.assign(new Error("ইন্টারনেট পাওয়া যাচ্ছে না।"), { offline: true }); }
    if (r.ok || r.status === 304) return r;
    const slow = r.status === 429 || (r.status === 403 && (r.headers.get("X-RateLimit-Remaining") === "0" || r.headers.get("Retry-After")));
    throw Object.assign(new Error(r.status === 401 ? "GitHub-এর চাবি (token) চলছে না।" : slow ? "GitHub একটু পরে আবার চেষ্টা করতে বলেছে।"
      : r.status === 403 || r.status === 404 ? "এই চাবির লেখার অনুমতি নেই। চাবি বানানোর ধাপগুলো মিলিয়ে দেখুন।" : "GitHub-এ সমস্যা হয়েছে (" + r.status + ")।"),
      { code: r.status, offline: slow || r.status >= 500 });
  }
  const dataUrl = blob => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => no(f.error); f.readAsDataURL(blob); });
  const b64 = async text => (await dataUrl(new Blob([text]))).split(",")[1];
  const put = (path, content, message, old) => gh("/contents/" + path, { method: "PUT",
    body: { message, content, branch: "data", ...(old ? { sha: old } : {}), committer: { name: "Islam App", email: "app@islam.invalid" } } });

  /** নতুন কিছু থাকলে এনে মিলিয়ে নেয়। একই লেখা দুই জায়গায় বদলালে পরেরটা থাকে, অন্যটা hist-এ যায়। */
  async function pull() {
    const r = await gh("/contents/?ref=data", { headers: { Accept: "application/vnd.github+json", ...(etag ? { "If-None-Match": etag } : {}) } });
    if (r.status === 304) return;
    const tag = r.headers.get("ETag") || "", file = (await r.json()).find(f => f.name === "state.json");
    const got = [];
    if (file && file.sha !== sha) {
      const d = await (await gh("/git/blobs/" + file.sha)).json();
      remember(...d.hist);
      for (const n of d.nodes) {
        const mine = nodes.get(n.id);
        if (mine && mine.at > n.at) { if (!mine.dirty) { mine.dirty = 1; got.push(mine); } continue; }   // এখানকারটা নতুন, পাঠাতে হবে
        if (mine && mine.at === n.at) { if (mine.dirty) { delete mine.dirty; got.push(mine); } continue; }
        if (mine?.dirty && !same(mine, n)) remember({ ...bare(mine), saved: Date.now() });
        nodes.set(n.id, n); got.push(n);
      }
    }
    sha = file?.sha || "";
    await save(got, { sha, etag: tag, hist });
    etag = tag;
    if (got.length) { kids = null; S.onData(); }
  }
  async function pullImgs() {
    for (const n of nodes.values()) {
      const name = live(n) && n.data.img;
      if (!name || imgs.has(name) || !/^[a-z0-9]+$/.test(name)) continue;
      try {
        const url = (await dataUrl(await (await gh(`/contents/img/${name}.jpg?ref=data`)).blob())).replace(/^data:[^;,]*/, "data:image/jpeg");
        imgs.set(name, url); await save([], {}, { [name]: url }); S.onData();
      } catch (e) { if (e.code !== 404) throw e; }   // ছবিটা এখনো ওঠেনি, পরেরবার
    }
  }
  async function push() {
    while (unsent.length) {
      const name = unsent[0];
      try { await put(`img/${name}.jpg`, imgs.get(name).split(",")[1], "ছবি"); }
      catch (e) { if (e.code !== 422) throw e; }   // 422: আগেই উঠে গেছে
      unsent = unsent.filter(x => x !== name); await save([], { unsent });
    }
    for (let i = 0; pending().length; i++) {
      pushed = Date.now();
      const sent = pending().map(n => [n.id, n.at]);
      const text = JSON.stringify({ v: 1, nodes: [...nodes.values()].filter(n => n.at).map(bare), hist });
      try { sha = (await (await put("state.json", await b64(text), "লেখা বদল", sha)).json()).content.sha; }
      catch (e) {
        if ((e.code !== 409 && e.code !== 422) || i > 4) throw e;
        // এর মধ্যে অন্য ডিভাইস কিছু পাঠিয়েছে: আগে সেটা এনে মিলিয়ে নিই
        await new Promise(ok => setTimeout(ok, 800 * (i + 1)));
        etag = ""; await pull(); continue;
      }
      const done = [];
      for (const [id, at] of sent) { const n = nodes.get(id); if (n.at === at) { delete n.dirty; done.push(n); } }
      await save(done, { sha });
    }
  }
  async function sync() {
    if (busy) { again = true; return; }
    busy = true; last = Date.now(); S.state = "busy"; S.onState();
    try {
      await pull();
      if (token) await push();
      await pullImgs();
      S.state = "ok"; S.error = "";
    } catch (e) {
      if (e.code === 401) { await setToken(""); S.state = "error"; S.error = "GitHub-এর চাবির মেয়াদ শেষ বা চাবিটা মোছা হয়েছে। মেনু থেকে নতুন চাবি দিন। আপনার বদলগুলো জমা আছে।"; }
      else if (e.offline) { S.state = "offline"; S.error = ""; }
      else { S.state = "error"; S.error = e.message || String(e); }
    }
    busy = false; S.onState();
    if (again) { again = false; sync(); }
  }
  async function setToken(t) { token = t; await save([], { token }); S.onState(); }
  async function checkVersion() {
    try {
      const v = await (await fetch(VERSION_URL, { cache: "no-store" })).json();
      S.update = v.code > APP.code ? v : null; S.onState(); return v;
    } catch { return null; /* পরেরবার খোলার সময় দেখবে */ }
  }

  async function start() {
    try {
      db = await open();
      const all = await req(db.transaction("nodes").objectStore("nodes").getAll());
      for (const n of all) nodes.set(n.id, n);
      const t = db.transaction(["meta", "imgs"]), m = t.objectStore("meta"), p = t.objectStore("imgs");
      const [meta, names, urls] = await Promise.all([Promise.all(["token", "etag", "sha", "hist", "unsent"].map(k => req(m.get(k)))), req(p.getAllKeys()), req(p.getAll())]);
      token = meta[0] || ""; etag = meta[1] || ""; sha = meta[2] || ""; hist = meta[3] || []; unsent = meta[4] || [];
      names.forEach((k, i) => imgs.set(k, urls[i]));
      navigator.storage?.persist?.();
    } catch { db = null; S.error = "এই ডিভাইসে লেখা জমা রাখা যাচ্ছে না।"; }
    for (const n of SEED) if (!nodes.has(n.id)) nodes.set(n.id, { ...n, del: 0, at: 0 });
    // চাবি ছাড়া GitHub ঘণ্টায় ৬০ বারের বেশি উত্তর দেয় না
    const auto = () => { if (!document.hidden && Date.now() - last > (token ? 7500 : 180000)) sync(); };
    setInterval(auto, 8000);
    addEventListener("online", sync);
    document.addEventListener("visibilitychange", auto);
    checkVersion();
  }

  return Object.assign(S, { checkVersion,
    nodes, children, change, sync, start, pending, newId, addImg,
    img: name => imgs.get(name) || "",
    history: () => hist,
    /** চাবিটা সত্যিই লিখতে পারে কিনা আগে দেখে নেয় (এতে কোনো লেখা বদলায় না) */
    async connect(key) {
      await gh("/git/blobs", { method: "POST", key, body: { content: "ok", encoding: "utf-8" } });
      S.error = ""; await setToken(key); sync();
    },
    disconnect: () => setToken("")
  });
})();
