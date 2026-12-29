// The service worker: keeps a copy of the game, so that it opens without
// internet and always uses files of the same version.
//
// A new version is only used when all its files have arrived and match the
// list below. Do not edit the list: run "node scripts/update-files.js".

const FILES = {
  "index.html": "e278c650e33f4b33",
  "icon.svg": "c9a4138a040babc9",
  "manifest.webmanifest": "86b1cf14c18b03c0",
  "css/style.css": "2559558a06800ff0",
  "fonts/outfit-latin-500-normal.woff2": "f0798defa682f47e",
  "fonts/outfit-latin-600-normal.woff2": "5bfedc3097b26c54",
  "fonts/unbounded-latin-700-normal.woff2": "c360ac8002c9a04c",
  "icons/icon-192.png": "1bb621f0fae063d8",
  "icons/icon-512.png": "bc490effe7cd7f84",
  "icons/icon-maskable-512.png": "9a316286d4a29757",
  "js/learner.js": "e0b5ca50c294e8ed",
  "js/levels.js": "0880577cbb0a2d3b",
  "js/main.js": "3de1c6e0c3e04aaf",
  "js/physics.js": "47fd04a5a5ba2a18",
  "js/pictures.js": "d635ceb5b17b5035",
};

const PREFIX = "slingstar-";
// Any change in a file changes the name.
const CACHE = PREFIX + Object.values(FILES).map((hash) => hash.slice(0, 4)).join("");

async function hashOf(buffer) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", buffer));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

async function fetchChecked([path, hash]) {
  const response = await fetch(path, { cache: "reload" }); // not an old copy
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  if (await hashOf(await response.clone().arrayBuffer()) !== hash) throw new Error(`${path} is another version`);
  return [path, response];
}

// If one file is wrong, nothing is saved. The browser tries again later.
async function install() {
  const answers = await Promise.all(Object.entries(FILES).map(fetchChecked));
  const cache = await caches.open(CACHE);
  await Promise.all(answers.map(([path, response]) => cache.put(path, response)));
}

async function removeOldVersions() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE)
    .map((name) => caches.delete(name)));
}

async function answer(request) {
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);
  const path = url.href === self.registration.scope + url.search ? "index.html" : request;
  // ignoreSearch: links can have something after the "?".
  return await cache.match(path, { ignoreSearch: true }) ?? fetch(request);
}

self.addEventListener("install", (event) => event.waitUntil(install().then(() => self.skipWaiting())));
self.addEventListener("activate", (event) => event.waitUntil(removeOldVersions()));
self.addEventListener("fetch", (event) => {
  const isOurs = event.request.method === "GET" && event.request.url.startsWith(self.registration.scope);
  if (isOurs) event.respondWith(answer(event.request));
});
