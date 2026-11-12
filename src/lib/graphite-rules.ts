import { graphiteStyle, graphiteRule } from './graphite-model';
import { randomFrom } from './paper-wear';

const root = document.documentElement;
const ns = 'http://www.w3.org/2000/svg';
const selector = '.site-header,.site-nav,.page-heading,.section-heading,.home-hero,.project-list,.project-row,.focus-row,.ruled-list>li,.education-row,.skill-row,.contact-row,.note-row,.site-footer,.quote-block,.weather-dateline,.weather-heading,.weather-report';
const seeds = new WeakMap<Element, number>();
const edges = new WeakMap<Element, string[]>();
let frame = 0;

function render() {
  const style = graphiteStyle(root.dataset.pencil || 'HB', root.dataset.pressure || 'normal', root.dataset.paper || 'soft-folds');
  root.style.setProperty('--graphite-width', `${style.width}px`);
  root.style.setProperty('--graphite-opacity', String(style.opacity));
  root.style.setProperty('--graphite-indent', String(style.indent));
  const noise = document.querySelector('#graphite-tooth feTurbulence');
  noise?.setAttribute('baseFrequency', `${(.85 / style.tooth).toFixed(2)} ${(1.3 / style.tooth).toFixed(2)}`);
  document.querySelector('#graphite-tooth feDisplacementMap')?.setAttribute('scale', (.32 * style.tooth).toFixed(2));
  document.querySelectorAll<HTMLElement>(selector).forEach(host => {
    const width = host.clientWidth;
    if (!width) return;
    if (!seeds.has(host)) seeds.set(host, crypto.getRandomValues(new Uint32Array(1))[0]);
    if (!edges.has(host)) {
      const css = getComputedStyle(host);
      edges.set(host, ['top', 'bottom'].filter(side => parseFloat(side === 'top' ? css.borderTopWidth : css.borderBottomWidth) > 0));
    }
    host.classList.add('graphite-host');
    for (const side of edges.get(host)!) {
      host.style.setProperty(`border-${side}-color`, 'transparent');
      const random = randomFrom(seeds.get(host)! + (side === 'top' ? 147 : 0));
      let svg = host.querySelector<SVGSVGElement>(`:scope > .graphite-rule--${side}`);
      if (!svg) { svg = document.createElementNS(ns, 'svg'); svg.classList.add('graphite-rule', `graphite-rule--${side}`); svg.setAttribute('aria-hidden', 'true'); host.append(svg); }
      svg.setAttribute('viewBox', `0 0 ${width} 8`);
      svg.setAttribute('preserveAspectRatio', 'none');
      const path = graphiteRule(width, random, style.tooth, innerWidth * .62 - host.getBoundingClientRect().left);
      const fragment = document.createDocumentFragment();
      for (const kind of ['groove', 'ridge', 'pigment', 'dust']) {
        const line = document.createElementNS(ns, 'path');
        line.setAttribute('d', path); line.setAttribute('class', `graphite-${kind}`); line.setAttribute('pathLength', '1');
        fragment.append(line);
      }
      svg.replaceChildren(fragment);
    }
  });
}
function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(render); }
document.addEventListener('astro:page-load', render);
document.addEventListener('appearance:change', render);
new MutationObserver(schedule).observe(root, { attributes: true, attributeFilter: ['data-paper'] });
window.addEventListener('resize', schedule, { passive: true });
render();
