type Scene = {
  node: SVGElement;
  paths: SVGElement[];
  stars: SVGElement[];
  label: SVGElement | null;
  born: number;
  lifespan: number;
  slot: number;
  detailComplete: boolean;
  detailEnd: number;
  alpha?: string;
  phase?: string;
  starOpacity: string[];
  pathOpacity: string[];
  pathOffset: string[];
  labelOpacity?: string;
};

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };

export function startConstellationScene(field: HTMLElement) {
  if (field.dataset.running) return;
  field.dataset.running = 'true';
  const nodes = [...field.querySelectorAll<SVGElement>('[data-constellation]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 1079px)');
  let frame = 0;
  let timer = 0;
  let pausedAt: number | undefined;
  let resizeFrame = 0;
  let margin = 20;

  function measure() {
    margin = Math.max(20, document.querySelector('.page-frame')?.getBoundingClientRect().left ?? innerWidth * 0.12);
  }

  const create = (node: SVGElement, slot: number, born: number): Scene => {
    node.dataset.slot = String(slot);
    node.dataset.startedAt = String(born);
    const paths = [...node.querySelectorAll<SVGElement>('.constellation__lines path')];
    const stars = [...node.querySelectorAll<SVGElement>('.constellation__stars circle')];
    return {
      node, slot, born, lifespan: 23000 + Math.random() * 6000,
      paths, stars, detailComplete: false,
      starOpacity: [], pathOpacity: [], pathOffset: [],
      detailEnd: Math.max(4400, 650 + (stars.length - 1) * 65, 3150 + (paths.length - 1) * 155),
      label: node.querySelector('.constellation__label')
    };
  };
  const now = performance.now();
  const scenes = nodes.filter(n => n.hasAttribute('data-slot'))
    .map(n => create(n, Number(n.dataset.slot), now - [18000, 10000, 5500][Number(n.dataset.slot)]));

  function place(scene: Scene) {
    const side = scene.slot === 1 ? 1 : 0;
    const inset = margin * (0.34 + Math.random() * 0.36);
    const x = compact.matches ? (side ? innerWidth - 14 : 12) : side ? innerWidth - inset : inset;
    const ranges = compact.matches ? [[22, 31], [68, 87], [76, 90]] : [[13, 30], [40, 65], [75, 91]];
    const [low, high] = ranges[scene.slot];
    scene.node.style.setProperty('--sky-x', x.toFixed(1) + 'px');
    scene.node.style.setProperty('--sky-y', (low + Math.random() * (high - low)).toFixed(1) + 'vh');
    scene.node.style.setProperty('--sky-size', (compact.matches ? 105 : 128 + Math.random() * 60).toFixed(0) + 'px');
    scene.node.style.setProperty('--sky-rotation', (Math.random() * 24 - 12).toFixed(1) + 'deg');
  }

  function paint(scene: Scene, age: number) {
    const alpha = (ease(age / 1100) * (1 - ease((age - scene.lifespan + 1800) / 1800))).toFixed(3);
    if (alpha !== scene.alpha) { scene.node.style.setProperty('--sky-alpha', alpha); scene.alpha = alpha; }
    const phase = age < 4600 ? 'drawing' : age > scene.lifespan - 1800 ? 'fading' : 'holding';
    if (phase !== scene.phase) { scene.node.dataset.phase = phase; scene.phase = phase; }
    // Once drawn, the stars and paths are static; only the outer fade changes.
    if (scene.detailComplete && age >= scene.detailEnd) return;
    scene.stars.forEach((star, i) => {
      const opacity = String(ease((age - i * 65) / 650));
      if (opacity !== scene.starOpacity[i]) { star.style.opacity = opacity; scene.starOpacity[i] = opacity; }
    });
    scene.paths.forEach((path, i) => {
      const progress = ease((age - 850 - i * 90) / (2300 + i * 65));
      const offset = (1 - progress).toFixed(5);
      const opacity = String(ease((age - 700) / 450));
      if (offset !== scene.pathOffset[i]) { path.style.strokeDashoffset = offset; scene.pathOffset[i] = offset; }
      if (opacity !== scene.pathOpacity[i]) { path.style.opacity = opacity; scene.pathOpacity[i] = opacity; }
    });
    const labelOpacity = String(ease((age - 3300) / 1100) * 0.8);
    if (scene.label && labelOpacity !== scene.labelOpacity) { scene.label.style.opacity = labelOpacity; scene.labelOpacity = labelOpacity; }
    scene.detailComplete = age >= scene.detailEnd;
  }

  function cancel() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  }

  function tick() {
    cancel();
    if (document.hidden || pausedAt !== undefined || document.documentElement.dataset.effects === 'false') return;
    field.dataset.motion = motion.matches ? 'still' : 'animated';
    const now = performance.now();
    let moving = false;
    let next = Infinity;
    scenes.forEach((scene, i) => {
      if (compact.matches && scene.slot === 2) return;
      let age = motion.matches ? 6000 : now - scene.born;
      if (age > scene.lifespan) {
        const candidates = nodes.filter(n => !n.hasAttribute('data-slot'));
        const incoming = candidates[Math.floor(Math.random() * candidates.length)];
        delete scene.node.dataset.slot;
        scenes[i] = scene = create(incoming, scene.slot, now);
        place(scene);
        age = 0;
      }
      paint(scene, age);
      moving ||= age < 4600 || age > scene.lifespan - 1800;
      next = Math.min(next, Math.max(16, scene.lifespan - 1800 - age));
    });
    if (motion.matches) return;
    if (moving) frame = requestAnimationFrame(tick);
    else timer = window.setTimeout(tick, next);
  }

  function pause() {
    pausedAt ??= performance.now();
    cancel();
  }
  function resume() {
    if (pausedAt !== undefined) {
      const delta = performance.now() - pausedAt;
      scenes.forEach(scene => {
        scene.born += delta;
        scene.node.dataset.startedAt = String(scene.born);
      });
      pausedAt = undefined;
    }
    tick();
  }

  function resize() {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      measure();
      scenes.forEach(place);
      tick();
    });
  }
  measure();
  scenes.forEach(place);
  motion.addEventListener('change', tick);
  compact.addEventListener('change', resize);
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', resume);
  document.addEventListener('appearance:change', () => document.documentElement.dataset.effects === 'false' ? pause() : resume());
  tick();
}
