import { handDrawnOval } from './pencil-geometry';
import { prepareMaterial, selectedPaper } from './paper-material-loader';
import type { TransitionBeforePreparationEvent } from 'astro:transitions/client';

type Theme = 'paper' | 'night';

const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const activeMarks = new WeakMap<HTMLElement, Animation[]>();
const drawnMarks = new WeakMap<HTMLElement, Promise<void>>();
const paperColours: Record<Theme, string> = { paper: '#f5f1e7', night: '#0f1519' };
let changingTheme = false;

function syncTheme() {
  const night = root.dataset.theme === 'night';
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((toggle) => {
    toggle.setAttribute('aria-label', night ? 'Use paper theme' : 'Use night theme');
    const label = toggle.querySelector('[data-control-label]');
    if (label) label.textContent = night ? 'paper' : 'night';
  });
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', paperColours[night ? 'night' : 'paper']);
}

async function pencilFeedback(control: HTMLElement, onDrawn: () => void | Promise<void> = () => {}, ink?: string) {
  activeMarks.get(control)?.forEach((animation) => animation.cancel());
  control.removeAttribute('data-pencil-impressed');
  const mark = control.querySelector<SVGSVGElement>('.pencil-mark');
  const lines = Array.from(control.querySelectorAll<SVGPathElement>('[data-pencil-line]'));
  if (!mark || !lines.length || reducedMotion.matches || root.dataset.effects === 'false') {
    activeMarks.delete(control);
    control.removeAttribute('data-pencil-drawing');
    control.style.removeProperty('--pencil-ink');
    await onDrawn();
    return;
  }

  if (ink) control.style.setProperty('--pencil-ink', ink);
  const path = handDrawnOval();
  lines.forEach((line) => line.setAttribute('d', path));
  control.setAttribute('data-pencil-drawing', '');
  const animations = lines.map((line, index) => line.animate([
    { strokeDashoffset: '1', offset: 0 },
    { strokeDashoffset: '0.89', offset: 0.18 },
    { strokeDashoffset: '0.55', offset: 0.48 },
    { strokeDashoffset: '0.14', offset: 0.82 },
    { strokeDashoffset: '0', offset: 1 },
  ], {
    duration: 930,
    delay: index < 2 ? 0 : 18,
    easing: 'linear',
    fill: 'forwards',
  }));
  activeMarks.set(control, animations);

  const drawn = Promise.all(animations.map((animation) => animation.finished.catch(() => {}))).then(() => {});
  drawnMarks.set(control, drawn);
  await drawn;
  if (activeMarks.get(control) !== animations) return;
  await onDrawn();
  if (activeMarks.get(control) !== animations) return;
  control.style.removeProperty('--pencil-ink');
  const fade = mark.animate([{ opacity: 1 }, { opacity: 0 }], {
    delay: 220,
    duration: 380,
    easing: 'ease-out',
    fill: 'forwards',
  });
  animations.push(fade);
  await fade.finished.catch(() => {});
  if (activeMarks.get(control) !== animations) return;
  control.removeAttribute('data-pencil-drawing');
  control.setAttribute('data-pencil-impressed', '');
  animations.forEach((animation) => animation.cancel());
  activeMarks.delete(control);
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const control = event.target.closest<HTMLElement>('[data-pencil-control]');
  if (!control) return;

  if (control.matches('[data-theme-toggle]')) {
    if (changingTheme) return;
    changingTheme = true;
    control.setAttribute('aria-busy', 'true');
    const next: Theme = root.dataset.theme === 'night' ? 'paper' : 'night';
    let requestedPaper = selectedPaper();
    let textureReady = prepareMaterial(requestedPaper, next);
    void pencilFeedback(control, async () => {
      let ready = await textureReady;
      while (ready && requestedPaper !== selectedPaper()) {
        requestedPaper = selectedPaper();
        textureReady = prepareMaterial(requestedPaper, next);
        ready = await textureReady;
      }
      if (!ready) {
        control.removeAttribute('aria-busy');
        changingTheme = false;
        return;
      }
      root.dataset.theme = next;
      syncTheme();
      try {
        localStorage.setItem('portfolio-theme', next);
      } catch {
        // The current document still works without persistent storage.
      }
      control.removeAttribute('aria-busy');
      changingTheme = false;
    }, paperColours[next]);
    return;
  }

  if (event instanceof MouseEvent && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
  if (event.target instanceof HTMLInputElement && event.target.type === 'radio' && !event.target.checked) return;
  if (activeMarks.has(control)) return;
  void pencilFeedback(control);
});

// Fetch the destination concurrently, but do not capture the departing sheet
// until its pencil stroke is complete. History, hashes and modified clicks bypass it.
document.addEventListener('astro:before-preparation', (event: TransitionBeforePreparationEvent) => {
  const control = event.sourceElement?.closest<HTMLElement>('a[data-pencil-control]');
  if (!control || event.navigationType === 'traverse' || event.from.pathname === event.to.pathname
      || reducedMotion.matches || root.dataset.effects === 'false') return;
  if (!activeMarks.has(control)) void pencilFeedback(control);
  const drawn = drawnMarks.get(control);
  if (!drawn) return;
  const loader = event.loader;
  event.loader = async () => {
    const waiting = new Promise<void>(resolve => {
      const finish = () => {
        event.signal.removeEventListener('abort', finish);
        document.removeEventListener('visibilitychange', skip);
        document.removeEventListener('appearance:change', skip);
        reducedMotion.removeEventListener('change', skip);
        resolve();
      };
      const skip = () => {
        if (document.hidden || reducedMotion.matches || root.dataset.effects === 'false') {
          activeMarks.get(control)?.forEach(animation => animation.finish()); finish();
        }
      };
      event.signal.addEventListener('abort', finish, { once: true });
      document.addEventListener('visibilitychange', skip);
      document.addEventListener('appearance:change', skip);
      reducedMotion.addEventListener('change', skip);
      void drawn.then(finish);
      if (event.signal.aborted) finish(); else skip();
    });
    await Promise.all([loader(), waiting]);
  };
});

document.addEventListener('astro:after-swap', syncTheme);
syncTheme();

export {};
