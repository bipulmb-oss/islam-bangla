// আইফোনের (Safari → Add to Home Screen) জন্য: পুরো অ্যাপ ফোনে জমা রাখে, তাই ইন্টারনেট ছাড়াও খোলে।
// V বদলালে তবেই ফোন নতুন ফাইল আনে। build-apk.sh নিজে V বসায়, হাতে বদলাতে হয় না।
const V = "99ae060d1a";
const FILES = ["index.html", "style.css", "data.js", "store.js", "app.js", "icon.svg", "icon-180.png"];
const url = f => new URL(f, registration.scope).href;

// সব ফাইল একসাথে না এলে পুরনোটাই থাকে, আধা-নতুন আধা-পুরনো হয় না
addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open("islam-" + V);
  await Promise.all(FILES.map(async f => {
    const r = await fetch(url(f) + "?v=" + V, { cache: "reload" });
    if (!r.ok) throw new Error(f + " " + r.status);
    await c.put(url(f), r);
  }));
  await skipWaiting();
})()));
addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("islam-") && k !== "islam-" + V) await caches.delete(k);
  await clients.claim();
})()));
addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;   // GitHub-এর সিঙ্ক এখান দিয়ে যায় না
  const key = u.href.split(/[?#]/)[0], page = key === registration.scope ? url("index.html") : key;
  if (!FILES.some(f => url(f) === page)) return;
  e.respondWith(caches.open("islam-" + V).then(c => c.match(page)).then(r => r || fetch(e.request)));
});
