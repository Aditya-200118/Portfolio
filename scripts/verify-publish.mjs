import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';

const root = new URL('../dist/', import.meta.url).pathname;
const base = '/Portfolio/';
const files = [];
function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) walk(path); else files.push(path);
  }
}
assert(existsSync(root), 'Build the site before verifying publication.');
walk(root);
const pages = files.filter(file => file.endsWith('.html'));
assert(pages.length > 0, 'No static pages were built.');
for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  assert(!/data-weather-preview|data-merge-preview/.test(html), `Development controls leaked into ${page}`);
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const href = match[1];
    if (!href || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(href)) continue;
    const pathname = decodeURIComponent(href.split(/[?#]/)[0]);
    if (!pathname) continue;
    assert(!pathname.startsWith('/') || pathname.startsWith(base), `Wrong base path: ${href} in ${page}`);
    const target = pathname.startsWith(base)
      ? resolve(root, pathname.slice(base.length))
      : resolve(page, '..', pathname);
    assert(existsSync(target), `Missing published asset or page: ${href} in ${page}`);
    if (statSync(target).isDirectory()) assert(existsSync(join(target, 'index.html')), `Missing index: ${href}`);
  }
}
for (const name of ['ideas', 'cache', 'node_modules', '.git', '.codex']) assert(!existsSync(join(root, name)), `${name} must not be published`);
for (const name of ['almendra', 'amarante', 'germania', 'grenze', 'metal', 'pirata', 'rye', 'unifraktur']) {
  assert(existsSync(join(root, 'licenses/typefaces', `${name}-OFL.txt`)), `Missing ${name} license`);
}
const sitemap = readFileSync(join(root, 'sitemap-0.xml'), 'utf8');
assert(sitemap.includes('https://aditya-200118.github.io/Portfolio/'), 'Sitemap has the wrong publication URL');
assert(!sitemap.includes('localhost') && !sitemap.includes('/ideas/'), 'Local URLs in sitemap');
console.log(`Publish checks passed: ${pages.length} pages, valid /Portfolio/ links, eight font licenses, no development controls or local folders.`);
