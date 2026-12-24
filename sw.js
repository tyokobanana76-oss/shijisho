/* 簡易指図書：写真・動画・立体図の置き場（iPadの中）
   アプリ（index.html）は、置き場（Apps Script）から受け取った写真・動画・立体図の元ファイルを
   この端末の「shiji-media-v1」に残す（キー：./__m/ファイル番号）。
   このファイルは、ドライブのサムネイル（drive.google.com/thumbnail?id=… や lh3…/d/…）を読みに行く時に、
   同じファイル番号の元ファイルが端末に残っていればそれを返す（通信なし・元の画質のまま）。
   残っていなければ、今までどおり通信で読む。アプリの画面（index.html）そのものは残さない（更新がすぐ届くように）。
   動画の直リンク（uc?…）は触らない（iPadは動画を少しずつ区切って読むため）。 */
const MC = 'shiji-media-v1';
const BASE = new URL('./', self.location).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
function driveId(u) {
  try {
    const x = new URL(u);
    if (x.hostname === 'drive.google.com' && x.pathname === '/thumbnail') return x.searchParams.get('id');
    if (x.hostname === 'lh3.googleusercontent.com') { const m = x.pathname.match(/^\/d\/([^=/?]+)/); if (m) return decodeURIComponent(m[1]); }
  } catch (e) {}
  return null;
}
// 端末に残っているファイル番号の一覧。残っていない写真の通信には一切手を出さない（今までと全く同じ読み方になる）
const known = new Set();
const keyId = u => { const i = u.indexOf('/__m/'); return i < 0 ? null : decodeURIComponent(u.slice(i + 5)); };
caches.open(MC).then(c => c.keys()).then(ks => ks.forEach(r => { const id = keyId(r.url); if (id) known.add(id); })).catch(() => {});
self.addEventListener('message', e => { const d = e.data || {}; if (d.mcPut) known.add(String(d.mcPut)); if (d.mcClear) known.clear(); if (d.mcDel) known.delete(String(d.mcDel)); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const id = driveId(e.request.url);
  if (!id || !known.has(id)) return;
  e.respondWith((async () => {
    try {
      const hit = await (await caches.open(MC)).match(BASE + '__m/' + encodeURIComponent(id));
      if (hit) return hit;
    } catch (err) {}
    known.delete(id);
    return fetch(e.request);
  })());
});
