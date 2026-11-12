import type { TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { foldFrame } from './turn-geometry';
import foldsPaper from '../assets/paper-materials/soft-folds-paper-reverse.webp?url';
import foldsNight from '../assets/paper-materials/soft-folds-night-reverse.webp?url';
import newsPaper from '../assets/paper-materials/newsprint-paper-reverse.webp?url';
import newsNight from '../assets/paper-materials/newsprint-night-reverse.webp?url';
import texturePaper from '../assets/paper-materials/textured-paper-paper-reverse.webp?url';
import textureNight from '../assets/paper-materials/textured-paper-night-reverse.webp?url';

const images = { 'soft-folds': [foldsPaper, foldsNight], newsprint: [newsPaper, newsNight], 'textured-paper': [texturePaper, textureNight] };
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const forced = matchMedia('(forced-colors: active)');
let current: { transition: ViewTransition; reverse: HTMLElement; animations: Animation[] } | undefined;
let reverseURL = '', decoded: HTMLImageElement | undefined;
let prepared = false;

function warm() {
  if (root.dataset.turns === 'false' || reduced.matches) return;
  const material = (root.dataset.paper ?? 'soft-folds') as keyof typeof images;
  const url = (images[material] ?? images['soft-folds'])[root.dataset.theme === 'night' ? 1 : 0];
  if (url === reverseURL) return;
  reverseURL = url; prepared = false;
  const image = new Image(); image.src = url; decoded = image;
  void image.decode().then(() => { if (decoded === image) prepared = true; }).catch(() => {});
}

function cleanup() {
  if (!current) return;
  const done = current; current = undefined;
  done.transition.skipTransition(); done.animations.forEach(animation => animation.cancel()); done.reverse.remove();
  delete root.dataset.turning;
}

export function presentTurn(event: TransitionBeforeSwapEvent) {
  cleanup();
  // A deliberate skip rejects ready, although the navigation itself succeeds.
  void event.viewTransition.ready.catch(() => {});
  if (!document.startViewTransition || !prepared || reduced.matches || forced.matches || root.dataset.effects === 'false' || root.dataset.turns === 'false' || document.hidden) {
    event.viewTransition.skipTransition(); return;
  }
  const surface = document.querySelector<HTMLElement>('[data-paper-surface]');
  if (!surface) return;
  const reverse = document.createElement('div');
  reverse.className = 'turn-reverse'; reverse.setAttribute('aria-hidden', 'true'); reverse.inert = true;
  reverse.style.backgroundImage = `url("${reverseURL}")`;
  const wear = surface.querySelector<HTMLElement>('.paper-wear')?.cloneNode(true) as HTMLElement | undefined;
  if (wear) {
    wear.removeAttribute('data-paper-wear'); wear.querySelectorAll('[data-wear-edge]').forEach(node => node.removeAttribute('data-wear-edge'));
    reverse.append(wear);
  }
  const source = surface.querySelector<HTMLCanvasElement>('canvas');
  if (source) {
    const copy = document.createElement('canvas'); copy.width = source.width; copy.height = source.height;
    copy.className = 'turn-stains'; copy.getContext('2d')?.drawImage(source, 0, 0); reverse.append(copy);
  }
  document.body.append(reverse);
  root.dataset.turning = 'true';
  const active = { transition: event.viewTransition, reverse, animations: [] as Animation[] }; current = active;
  const width = document.documentElement.clientWidth, height = innerHeight;
  const frames = Array.from({ length: 65 }, (_, i) => foldFrame(width, height, i / 64, event.direction === 'back'));
  void event.viewTransition.ready.then(() => {
    if (current !== active) return;
    const options = { duration: 920, easing: 'cubic-bezier(.32,.03,.22,1)', fill: 'both' as FillMode };
    active.animations.push(root.animate(frames.map(f => ({ clipPath: f.front })), { ...options, pseudoElement: '::view-transition-old(root)' }));
    active.animations.push(root.animate(frames.map(f => ({ clipPath: f.back, transform: f.transform })), { ...options, pseudoElement: '::view-transition-new(paper-reverse)' }));
    // Keep the incoming sheet fully readable underneath the departing leaf.
    active.animations.push(root.animate([{ opacity: 1 }, { opacity: 1 }], { ...options, pseudoElement: '::view-transition-new(root)' }));
  }).catch(() => { if (current === active) cleanup(); });
  void event.viewTransition.finished.finally(() => { if (current === active) { current = undefined; reverse.remove(); delete root.dataset.turning; } });
}

document.addEventListener('astro:before-preparation', cleanup);
document.addEventListener('pointerover', event => { if ((event.target as Element)?.closest?.('a[href]')) warm(); }, { passive: true });
document.addEventListener('focusin', warm);
document.addEventListener('keydown', event => { if (event.key === 'Escape') cleanup(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) cleanup(); });
window.addEventListener('resize', cleanup, { passive: true });
reduced.addEventListener('change', cleanup);
forced.addEventListener('change', cleanup);
document.addEventListener('appearance:change', () => { cleanup(); warm(); });
let surfaceKey = `${root.dataset.theme}/${root.dataset.paper}`;
new MutationObserver(() => {
  const next = `${root.dataset.theme}/${root.dataset.paper}`;
  if (next !== surfaceKey) { surfaceKey = next; cleanup(); warm(); }
}).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-paper'] });
// A selected reverse is prepared after the initial article has loaded, not before LCP.
window.addEventListener('load', () => setTimeout(warm, 1000), { once: true });
