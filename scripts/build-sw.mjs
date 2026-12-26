#!/usr/bin/env node
/* ==========================================================================
   Abri — génération du service worker (sw.js).
   Scanne les ressources de l'application, calcule une version à partir de
   leur contenu et écrit la liste de pré-cache. À relancer après toute
   modification livrée : `npm run build:sw`.
   ========================================================================== */
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const SCAN_DIRS = ['assets', 'css', 'js', 'features', 'data'];
const ROOT_FILES = ['index.html', 'manifest.webmanifest'];

async function walk(dir, base, out) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (err && err.code === 'ENOENT') return;
    throw err;
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, base, out);
    else if (entry.isFile()) out.push(path.relative(base, full).split(path.sep).join('/'));
  }
}

function renderSw(version, precache) {
  return `/* Généré par scripts/build-sw.mjs — ne pas modifier à la main. */
const VERSION = ${JSON.stringify('abri-' + version)};
const PRECACHE = ${JSON.stringify(precache, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.indexOf('abri-') === 0 && key !== VERSION)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match(req, { ignoreSearch: true })
        .then((hit) => hit || caches.match('index.html'))
        .then((hit) => hit || fetch(req))
        .catch(() => caches.match('index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (data && data.type === 'ABRI_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: VERSION, precache: PRECACHE.length });
  }
});
`;
}

export async function buildSw({ root = ROOT, write = true } = {}) {
  const rootAbs = path.resolve(root);
  const files = [...ROOT_FILES];
  for (const dir of SCAN_DIRS) await walk(path.join(rootAbs, dir), rootAbs, files);
  files.sort((a, b) => a.localeCompare(b));

  const pkg = JSON.parse(await readFile(path.join(rootAbs, 'package.json'), 'utf8'));
  const hash = createHash('sha256');
  hash.update('app:' + pkg.version + '\n');
  for (const rel of files) {
    hash.update(rel + '\n');
    hash.update(await readFile(path.join(rootAbs, rel)));
    hash.update('\n');
  }
  const version = pkg.version + '-' + hash.digest('hex').slice(0, 8);
  const precache = ['./', ...files];
  const source = renderSw(version, precache);
  if (write) await writeFile(path.join(rootAbs, 'sw.js'), source, 'utf8');
  return { version, precache, source, files };
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const { version, precache } = await buildSw();
  console.log(`sw.js généré — version abri-${version}, ${precache.length} entrées en pré-cache.`);
}
