import { bounded, wetnessStep } from './weather-model';
import { randomFrom } from './paper-wear';
import { makeDrop, MAX_DROPS, MAX_MARKS, MARK_LIFETIME, SOAK_DELAY, type DropPlan } from './wet-drop-model';
import { createStainPainter, type WetMark } from './wet-stains';
import { createSurfaceDrop, dropRadius, paperSurface, stepDrops, FIXED_STEP, MIN_VOLUME, type SurfaceDrop } from './drop-physics';

interface PaperWeather { rate: number; storm: boolean; expiresAt: number; }
const layer = document.querySelector<HTMLElement>('[data-wet-paper]');
const canvas = document.querySelector<HTMLCanvasElement>('[data-wet-patches]');
const beads = document.querySelector<HTMLElement>('[data-wet-beads]');
const wash = document.querySelector<HTMLElement>('.wet-paper__wash');
const status = document.querySelector<HTMLElement>('[data-effect-status]');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const random = randomFrom(crypto.getRandomValues(new Uint32Array(1))[0]);
const painter = canvas ? createStainPainter(canvas, random) : null;
const marks: WetMark[] = [];
interface ActiveDrop { node: HTMLElement; lens: HTMLElement; mark: WetMark; baseSize: number; x: number; y: number; radius: number; }
const drops: SurfaceDrop[] = [];
const views = new Map<number, ActiveDrop>();
const joining = new Set<{ node: HTMLElement; animation: Animation }>();
let nextDrop = 0, physicsFrame = 0, lastFrame = 0, accumulator = 0;
let weather: PaperWeather = { rate: 0, storm: false, expiresAt: 0 };
let preview = 'live', enabled = true, wetness = 0, budget = 0, time = 0;
let firstImpact = Infinity, previousTime = performance.now();
let timer: ReturnType<typeof setTimeout> | undefined;
let bounds = { width: 0, height: 0 }, resizeFrame = 0;
let night = document.documentElement.dataset.theme === 'night';

function effectiveWeather() {
  const demo = preview !== 'live', live = weather.expiresAt > Date.now();
  const rate = !enabled ? 0 : demo ? ({ drizzle: 0.7, rain: 5, storm: 16 }[preview] ?? 0) : live ? weather.rate : 0;
  return { rate, storm: enabled && (demo ? preview === 'storm' : live && weather.storm), demo };
}

function measure() {
  if (!layer) return;
  const rect = layer.getBoundingClientRect();
  bounds = { width: rect.width, height: rect.height };
  painter?.resize(bounds.width, bounds.height);
}

function clearDrops() {
  cancelAnimationFrame(physicsFrame); physicsFrame = 0; accumulator = 0;
  for (const view of views.values()) view.node.remove();
  for (const ghost of joining) { ghost.animation.cancel(); ghost.node.remove(); }
  joining.clear(); views.clear(); drops.length = 0;
}

function addDrop(plan: DropPlan) {
  if (!beads || !bounds.width || motion.matches || drops.length >= MAX_DROPS) return;
  const state = createSurfaceDrop(++nextDrop, plan.x, plan.y, plan.size, random);
  drops.push(state);
  const node = document.createElement('div');
  node.className = 'wet-bead'; node.dataset.behavior = 'pinned'; node.dataset.dropId = String(state.id);
  node.style.left = '0'; node.style.top = '0';
  node.style.setProperty('--drop-size', `${plan.size}px`);
  node.style.setProperty('--drop-shape', `${43 + random() * 12}% ${43 + random() * 12}% ${43 + random() * 12}% ${43 + random() * 12}%`);
  const lens = document.createElement('span'); lens.className = 'wet-bead__lens';
  node.append(lens); beads.append(node);
  const mark: WetMark = { plan: { ...plan, kind: 'absorb' }, born: time, sprite: Math.floor(random() * 6), angle: random() * Math.PI,
    trail: [{ x: state.x, y: state.y, at: time, radius: plan.size / 2 }] };
  const view = { node, lens, mark, baseSize: plan.size, x: state.x, y: state.y, radius: plan.size / 2 };
  views.set(state.id, view); marks.push(mark);
  updateLens(view, state.x, state.y);
  renderDrop(state, view, 1);
  if (marks.length >= MAX_MARKS - 8) {
    for (const mark of marks.slice(0, 8)) mark.retireAt ??= time;
  }
  if (marks.length > MAX_MARKS) marks.shift();
  firstImpact = Math.min(firstImpact, time);
  startPhysics();
  return state;
}

function drop(rate: number) { addDrop(makeDrop(random, bounds.width, bounds.height, rate)); }

function updateLens(view: ActiveDrop, x: number, y: number) {
  const scale = Math.max(bounds.width / 1920, bounds.height / 2400);
  const width = 1920 * scale, height = 2400 * scale, zoom = 1.13;
  view.lens.style.backgroundSize = `${width * zoom}px ${height * zoom}px`;
  view.lens.style.backgroundPosition = `${-((x + (width - bounds.width) / 2) * zoom - view.baseSize / 2)}px ${-((y + (height - bounds.height) / 2) * zoom - view.baseSize / 2)}px`;
}

function renderDrop(state: SurfaceDrop, view: ActiveDrop, dt: number) {
  const settle = 1 - Math.exp(-dt / 0.065);
  view.x += (state.x - view.x) * settle; view.y += (state.y - view.y) * settle;
  view.radius += (dropRadius(state.volume) - view.radius) * settle;
  const scale = view.radius * 2 / view.baseSize;
  const stretch = Math.min(0.18, Math.hypot(state.vx, state.vy) / 450);
  view.node.style.transform = `translate(${(view.x - view.baseSize / 2).toFixed(2)}px, ${(view.y - view.baseSize * 0.41).toFixed(2)}px) scale(${(scale / Math.sqrt(1 + stretch)).toFixed(3)}, ${(scale * Math.sqrt(1 + stretch)).toFixed(3)})`;
  view.node.style.opacity = String(0.95 * Math.min(1, state.age / 0.16 + 0.65) * Math.min(1, state.volume / 0.18));
}

function startPhysics() {
  if (physicsFrame || !drops.length || motion.matches || document.hidden || !enabled || document.documentElement.dataset.effects === 'false') return;
  lastFrame = performance.now(); accumulator = 0;
  physicsFrame = requestAnimationFrame(simulate);
}

function simulate(now: number) {
  physicsFrame = 0;
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000)); lastFrame = now; accumulator += dt;
  const surface = paperSurface(document.documentElement.dataset.paper);
  while (accumulator >= FIXED_STEP) {
    for (const merge of stepDrops(drops, FIXED_STEP, surface, wetness)) {
      const kept = views.get(merge.kept), removed = views.get(merge.removed);
      if (!kept || !removed) continue;
      // A short neck-closing transition; volume and velocity are already merged.
      const animation = removed.node.animate([
        { transform: removed.node.style.transform, opacity: 0.9 },
        { transform: `translate(${merge.x - removed.baseSize / 2}px, ${merge.y - removed.baseSize * 0.41}px) scale(0.25)`, opacity: 0 },
      ], { duration: 180, fill: 'forwards', easing: 'ease-out' });
      const ghost = { node: removed.node, animation }; joining.add(ghost);
      void animation.finished.catch(() => {}).then(() => { ghost.node.remove(); joining.delete(ghost); });
      views.delete(merge.removed);
      kept.node.dataset.merges = String(drops.find(drop => drop.id === merge.kept)?.merged ?? 1);
      kept.mark.trail?.push({ x: merge.x, y: merge.y, at: time, radius: dropRadius(merge.volume) });
    }
    accumulator -= FIXED_STEP;
  }
  for (let i = drops.length - 1; i >= 0; i--) {
    const state = drops[i], view = views.get(state.id)!;
    if (state.volume <= MIN_VOLUME || state.y - dropRadius(state.volume) > bounds.height || state.x < -50 || state.x > bounds.width + 50) {
      view.node.remove(); views.delete(state.id); drops.splice(i, 1); continue;
    }
    renderDrop(state, view, dt);
  }
  if (drops.length) physicsFrame = requestAnimationFrame(simulate);
}

function recordTrails() {
  for (const state of drops) {
    const view = views.get(state.id)!;
    view.node.dataset.behavior = state.vy > 0.3 ? 'roll' : 'absorb';
    updateLens(view, state.x, state.y);
    const trail = view.mark.trail!, last = trail[trail.length - 1];
    if (Math.hypot(state.x - last.x, state.y - last.y) > 1.5) {
      // Downsample in place when necessary, preserving both ends of old streams.
      if (trail.length >= 128) view.mark.trail = trail.filter((_, i) => i % 2 === 0 || i === trail.length - 1);
      view.mark.trail!.push({ x: state.x, y: state.y, at: time, radius: dropRadius(state.volume) });
    }
  }
}

function paint() {
  if (!layer) return;
  const { rate, storm, demo } = effectiveWeather();
  layer.hidden = !enabled;
  const stormValue = String(storm);
  if (layer.dataset.storm !== stormValue) layer.dataset.storm = stormValue;
  const displayed = wetness.toFixed(3);
  if (layer.dataset.wetness !== displayed) {
    layer.dataset.wetness = displayed;
    if (wash) wash.style.opacity = displayed;
  }
  if (status) {
    const text = !enabled ? 'Paper effects off' : demo ? `Paper preview: ${preview}` : rate > 0 ? 'Paper follows current rain' : '';
    if (status.textContent !== text) status.textContent = text;
  }
}

function stop() {
  if (timer) clearTimeout(timer); timer = undefined;
  cancelAnimationFrame(physicsFrame); physicsFrame = 0;
}
function tick() {
  timer = undefined;
  if (document.hidden || !enabled || document.documentElement.dataset.effects === 'false') return;
  const now = performance.now(), elapsed = Math.max(0, (now - previousTime) / 1000);
  const dt = Math.min(2, elapsed);
  previousTime = now; time += elapsed;
  const { rate, demo } = effectiveWeather();
  const paper = document.documentElement.dataset.paper;
  const absorbency = paper === 'newsprint' ? 1.25 : paper === 'textured-paper' ? 1.1 : 1;
  // Moisture follows an actual impact, never the preview selector alone.
  const absorbedRate = time > firstImpact + SOAK_DELAY ? rate : 0;
  wetness = wetnessStep(wetness, absorbedRate, dt, absorbency * (demo ? 4 : 1));
  budget += rate > 0 ? Math.min(1.15, 0.12 + Math.sqrt(rate) * 0.18) * dt : 0;
  if (budget >= 1 && rate > 0) { budget -= 1; drop(rate); }
  while (marks.length && time - marks[0].born > MARK_LIFETIME) marks.shift();
  recordTrails();
  painter?.paint(marks, time, night);
  paint();
  if (rate > 0 || wetness > 0 || marks.length || drops.length) timer = setTimeout(tick, 250);
}

function start(immediate = false) {
  if (timer && !motion.matches) time += Math.max(0, (performance.now() - previousTime) / 1000);
  stop(); paint();
  const paused = !enabled || document.hidden || document.documentElement.dataset.effects === 'false';
  for (const ghost of joining) {
    if (paused) ghost.animation.pause(); else if (ghost.animation.playState === 'paused') ghost.animation.play();
  }
  if (paused) return;
  const { rate } = effectiveWeather();
  if (!bounds.width && rate > 0) measure();
  if (motion.matches) {
    clearDrops(); marks.length = 0;
    wetness = rate > 0 ? Math.min(0.35, rate * 0.03) : 0;
    painter?.paint([], time, night); paint();
    // Still check freshness while displaying a static reduced-motion wash.
    if (rate > 0) timer = setTimeout(() => start(), 1000);
    return;
  }
  if (immediate && rate > 0) drop(rate);
  startPhysics();
  previousTime = performance.now();
  if (rate > 0 || wetness > 0 || marks.length || drops.length) timer = setTimeout(tick, 250);
}

export function setPaperWeather(next: PaperWeather) {
  const wasRaining = effectiveWeather().rate > 0;
  weather = { ...next, rate: bounded(next.rate, 0, 40) };
  start(!wasRaining && effectiveWeather().rate > 0);
}

document.querySelector<HTMLInputElement>('[data-wet-enabled]')?.addEventListener('change', event => {
  enabled = (event.target as HTMLInputElement).checked; start(enabled && !drops.length);
});
document.querySelector<HTMLSelectElement>('[data-weather-preview]')?.addEventListener('change', event => {
  preview = (event.target as HTMLSelectElement).value;
  budget = 0; start(true);
});
document.querySelector('[data-dry-paper]')?.addEventListener('click', () => {
  wetness = 0; budget = 0; firstImpact = Infinity;
  clearDrops(); marks.length = 0; painter?.paint([], time, night); paint();
});
document.querySelector('[data-merge-preview]')?.addEventListener('click', () => {
  if (!enabled || document.documentElement.dataset.effects === 'false' || motion.matches) return;
  measure();
  if (drops.length > MAX_DROPS - 2) return;
  const center = bounds.width > 1100 ? Math.max(50, (bounds.width - 920) / 4) : 50;
  const y = Math.min(210, bounds.height * 0.35);
  for (const direction of [-1, 1]) {
    const state = addDrop({ ...makeDrop(random, bounds.width, bounds.height, 5), x: center + direction * 12.5, y, size: 24 });
    if (state) { state.phase = -direction * Math.PI / 2 - y / 63; state.hold = 2; state.roughness = 1; }
  }
  start();
});
document.addEventListener('visibilitychange', () => start());
document.addEventListener('appearance:change', () => start());
window.addEventListener('pagehide', () => { stop(); for (const ghost of joining) ghost.animation.pause(); });
window.addEventListener('pageshow', () => start());
motion.addEventListener('change', () => start(!motion.matches));
new MutationObserver(() => {
  const next = document.documentElement.dataset.theme === 'night';
  if (night !== next) { night = next; painter?.paint(marks, time, night); }
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
window.addEventListener('resize', () => {
  if (resizeFrame || !bounds.width) return;
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = 0;
    const previous = bounds; measure();
    // Do not reset drops when a phone's browser toolbar merely slides away.
    if (Math.abs(previous.width - bounds.width) > 2 || Math.abs(previous.height - bounds.height) > 120) clearDrops();
    painter?.paint(marks, time, night);
  });
}, { passive: true });
paint();
