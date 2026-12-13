type Scene = {
  node: SVGElement;
  paths: SVGElement[];
  stars: SVGElement[];
  label: SVGElement | null;
  born: number;
  lifespan: number;
  slot: number;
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

  const create = (node: SVGElement, slot: number, born: number): Scene => {
    node.dataset.slot = String(slot);
    node.dataset.startedAt = String(born);
    return {
      node, slot, born, lifespan: 23000 + Math.random() * 6000,
      paths: [...node.querySelectorAll<SVGElement>('.constellation__lines path')],
      stars: [...node.querySelectorAll<SVGElement>('.constellation__stars circle')],
      label: node.querySelector('.constellation__label')
    };
  };
  const now = performance.now();
  const scenes = nodes.filter(n => n.hasAttribute('data-slot'))
    .map(n => create(n, Number(n.dataset.slot), now - [18000, 10000, 5500][Number(n.dataset.slot)]));

  function place(scene: Scene) {
    const rect = document.querySelector('.page-frame')?.getBoundingClientRect();
    const margin = Math.max(20, rect?.left ?? innerWidth * 0.12);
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
    const alpha = ease(age / 1100) * (1 - ease((age - scene.lifespan + 1800) / 1800));
    scene.node.style.setProperty('--sky-alpha', alpha.toFixed(3));
    scene.node.dataset.phase = age < 4600 ? 'drawing' : age > scene.lifespan - 1800 ? 'fading' : 'holding';
    scene.stars.forEach((star, i) => { star.style.opacity = String(ease((age - i * 65) / 650)); });
    scene.paths.forEach((path, i) => {
      const progress = ease((age - 850 - i * 90) / (2300 + i * 65));
      path.style.strokeDashoffset = (1 - progress).toFixed(5);
      path.style.opacity = String(ease((age - 700) / 450));
    });
    if (scene.label) scene.label.style.opacity = String(ease((age - 3300) / 1100) * 0.8);
  }

  function cancel() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  }

  function tick() {
    cancel();
    if (document.hidden || pausedAt !== undefined) return;
    field.dataset.motion = motion.matches ? 'still' : 'animated';
    const now = performance.now();
    let moving = false;
    let next = 1000;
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

  scenes.forEach(place);
  motion.addEventListener('change', tick);
  compact.addEventListener('change', () => { scenes.forEach(place); tick(); });
  window.addEventListener('resize', () => scenes.forEach(place));
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', resume);
  tick();
}
