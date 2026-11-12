const root = document.documentElement;
const skip = document.querySelector<HTMLButtonElement>('[data-print-skip]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let animations: Animation[] = [];
let wrappers: HTMLElement[] = [];
let finished = false;
try { finished = sessionStorage.getItem('newspaper-printed') === 'true'; } catch { /* Memory-only session. */ }

function finish() {
  animations.forEach(animation => animation.cancel()); animations = [];
  const parents = new Set<Node>();
  wrappers.forEach(span => { if (span.parentNode) { parents.add(span.parentNode); span.replaceWith(document.createTextNode(span.textContent || '')); } });
  parents.forEach(parent => parent.normalize()); wrappers = [];
  if (skip) skip.hidden = true;
  finished = true;
  try { sessionStorage.setItem('newspaper-printed', 'true'); } catch { /* Optional. */ }
}

function start(replay = false) {
  if ((!replay && finished) || reduced.matches || root.dataset.printing === 'false' || root.dataset.effects === 'false' || document.hidden) return;
  finish();
  const main = document.querySelector('main');
  if (!main) return;
  let words = 0;
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const text = walker.currentNode as Text, parent = text.parentElement;
    if (!parent || !text.textContent?.trim() || parent.closest('a,button,code,pre,svg,.kicker,.row-meta,.row-date')) continue;
    const rect = parent.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < innerHeight && !parent.closest('[hidden]')) nodes.push(text);
  }
  for (const node of nodes) {
    const headline = Boolean(node.parentElement?.closest('h1'));
    const fragment = document.createDocumentFragment();
    for (const token of (node.textContent || '').split(/(\s+)/)) {
      if (!token.trim() || words >= 160) { fragment.append(document.createTextNode(token)); continue; }
      const span = document.createElement('span'); span.className = 'print-word'; span.textContent = token;
      fragment.append(span); wrappers.push(span);
      animations.push(span.animate([{ opacity: headline ? .22 : 0 }, { opacity: 1 }], { duration: 35, delay: words++ * 50, fill: 'backwards', easing: 'steps(1,end)' }));
    }
    node.replaceWith(fragment);
  }
  document.querySelectorAll<SVGPathElement>('.graphite-rule .graphite-pigment').forEach((path, i) => {
    const rect = path.getBoundingClientRect();
    if (rect.top < 0 || rect.top > innerHeight) return;
    animations.push(path.animate([{ strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDasharray: 1, strokeDashoffset: 0 }], { duration: 700 + i % 3 * 100, delay: i % 4 * 90, easing: 'ease-out' }));
  });
  if (skip) skip.hidden = !words;
  const current = animations;
  void Promise.all(current.map(animation => animation.finished.catch(() => {}))).then(() => { if (animations === current) finish(); });
}
skip?.addEventListener('click', finish);
document.querySelector('[data-print-replay]')?.addEventListener('click', () => {
  document.querySelector<HTMLButtonElement>('[data-appearance-close]')?.click(); start(true);
});
for (const event of ['pointerdown','keydown','wheel','touchstart','focusin']) {
  document.addEventListener(event, finish, { passive: true, capture: true });
}
document.addEventListener('astro:before-preparation', finish);
document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });
document.addEventListener('appearance:change', () => { if (root.dataset.effects === 'false' || root.dataset.printing === 'false') finish(); });
reduced.addEventListener('change', finish);
document.addEventListener('astro:page-load', () => start());
requestAnimationFrame(() => start());
