import { paperMaterials, type PaperMaterial } from '../data/paper-materials';
import { prepareMaterial, selectedPaper } from './paper-material-loader';
import { clampWear, edgeOrigin, edgePaths, MAX_WEAR, wearStage } from './paper-wear';

const root = document.documentElement;
const controls = document.querySelector<HTMLElement>('[data-paper-controls]');
const panel = document.querySelector<HTMLElement>('#paper-settings');
const trigger = document.querySelector<HTMLButtonElement>('[data-paper-toggle]');
const status = document.querySelector<HTMLElement>('[data-paper-status]');
const wearLayer = document.querySelector<HTMLElement>('[data-paper-wear]');
const sessionKey = 'portfolio-paper-wear-v1';
const seed = crypto.getRandomValues(new Uint32Array(1))[0];
const state = {
  seed, enabled: true,
  counts: { 'soft-folds': 0, newsprint: 0, 'textured-paper': 0 } as Record<PaperMaterial, number>,
};

try {
  const saved = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null');
  if (saved && typeof saved === 'object') {
    if (Number.isInteger(saved.seed) && saved.seed >= 0 && saved.seed <= 0xffffffff) state.seed = saved.seed;
    state.enabled = saved.enabled !== false;
    for (const paper of paperMaterials) state.counts[paper.id] = clampWear(saved.counts?.[paper.id]);
  }
} catch { /* A private or storage-blocked tab still has an in-memory sheet. */ }

function saveWear() {
  try { sessionStorage.setItem(sessionKey, JSON.stringify(state)); } catch { /* Optional persistence. */ }
}

function positionWear() {
  const materialIndex = paperMaterials.findIndex((paper) => paper.id === selectedPaper());
  const material = paperMaterials[materialIndex];
  const bounds = document.querySelector('[data-paper-material-layer]')?.getBoundingClientRect();
  if (!bounds) return;
  // Match the texture's proportional cover crop, including portrait screens.
  const scale = Math.max(bounds.width / 1920, bounds.height / 2400);
  const crop = (2400 * scale - bounds.height) / 2;
  wearLayer?.querySelectorAll<SVGSVGElement>('[data-wear-edge]').forEach((edge, index) => {
    const origin = edgeOrigin(state.seed + materialIndex * 1709 + index * 8191);
    edge.style.top = `${material.fold[index] * scale - crop - origin}px`;
  });
}

function renderWear() {
  const id = selectedPaper();
  const count = state.counts[id];
  if (wearLayer) {
    wearLayer.hidden = !state.enabled;
    wearLayer.dataset.wearCount = String(count);
    wearLayer.style.setProperty('--wear-visibility', String(Math.min(0.85, Math.max(0, (count - 3) / 18))));
    wearLayer.querySelectorAll<SVGSVGElement>('[data-wear-edge]').forEach((edge, index) => {
      const materialIndex = paperMaterials.findIndex((paper) => paper.id === id);
      const paths = edgePaths(count, state.seed + materialIndex * 1709 + index * 8191);
      const fragment = document.createDocumentFragment();
      for (const item of paths) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('class', `paper-wear__${item.kind}`);
        path.setAttribute('d', item.d);
        if (item.opacity !== undefined) path.style.opacity = String(item.opacity);
        if (item.kind === 'ridge') path.setAttribute('transform', 'translate(0 1.1)');
        if (item.kind === 'fibre-shadow') path.setAttribute('transform', 'translate(0.4 0.8)');
        fragment.append(path);
      }
      edge.replaceChildren(fragment);
    });
  }
  const label = document.querySelector('[data-wear-label]');
  if (label) label.textContent = state.enabled ? wearStage(count) : 'Wear paused';
  const enabled = document.querySelector<HTMLInputElement>('[data-wear-enabled]');
  if (enabled) enabled.checked = state.enabled;
  positionWear();
}

function syncSelection() {
  document.querySelectorAll<HTMLInputElement>('[name="paper-material"]').forEach((input) => {
    input.checked = input.value === selectedPaper();
  });
  const selected = paperMaterials.find((paper) => paper.id === selectedPaper())!;
  trigger?.setAttribute('title', `Paper texture: ${selected.label}`);
}

function closePanel(restoreFocus = false) {
  if (panel) panel.hidden = true;
  trigger?.setAttribute('aria-expanded', 'false');
  if (restoreFocus) trigger?.focus({ preventScroll: true });
}
function fitPanel() {
  if (!panel || panel.hidden) return;
  panel.style.maxHeight = `${Math.min(760, Math.max(100, innerHeight - Math.max(12, panel.getBoundingClientRect().top) - 12))}px`;
}

trigger?.addEventListener('click', () => {
  if (!panel) return;
  panel.hidden = !panel.hidden;
  trigger.setAttribute('aria-expanded', String(!panel.hidden));
  if (status) status.textContent = '';
  fitPanel();
});
document.querySelector('[data-appearance-close]')?.addEventListener('click', () => closePanel(true));
document.addEventListener('pointerdown', (event) => {
  if (event.target instanceof Node && !controls?.contains(event.target)) closePanel();
});
document.addEventListener('focusin', (event) => {
  if (event.target instanceof Node && !controls?.contains(event.target)) closePanel();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && panel && !panel.hidden) {
    event.preventDefault();
    closePanel(true);
  }
});

let selectionRequest = 0;
document.addEventListener('change', async (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  if (input.name === 'paper-material') {
    const material = paperMaterials.find((paper) => paper.id === input.value);
    if (!material) return;
    const request = ++selectionRequest;
    panel?.setAttribute('aria-busy', 'true');
    let theme = root.dataset.theme === 'night' ? 'night' as const : 'paper' as const;
    let ready = await prepareMaterial(material.id, theme);
    // A theme may finish changing while a slower texture request is in flight.
    while (ready && request === selectionRequest && theme !== root.dataset.theme) {
      theme = root.dataset.theme === 'night' ? 'night' : 'paper';
      ready = await prepareMaterial(material.id, theme);
    }
    if (request !== selectionRequest) return;
    panel?.removeAttribute('aria-busy');
    if (ready) {
      root.dataset.paper = material.id;
      try { localStorage.setItem('portfolio-paper', material.id); } catch { /* Selection still works. */ }
      if (status) status.textContent = `${material.label} selected.`;
    } else if (status) status.textContent = 'Texture unavailable. Your current paper is unchanged.';
    syncSelection();
    renderWear();
  }
  if (input.matches('[data-wear-enabled]')) {
    state.enabled = input.checked;
    saveWear();
    renderWear();
  }
});

document.querySelector('[data-paper-reset]')?.addEventListener('click', () => {
  state.counts[selectedPaper()] = 0;
  saveWear();
  renderWear();
  if (status) status.textContent = 'Added wear cleared for this paper.';
});

let lastPath = location.pathname;
document.addEventListener('astro:page-load', () => {
  if (location.pathname !== lastPath) {
    lastPath = location.pathname;
    if (state.enabled) {
      const id = selectedPaper();
      state.counts[id] = Math.min(MAX_WEAR, state.counts[id] + 1);
      saveWear();
    }
    closePanel();
  }
  syncSelection();
  renderWear();
});

if (controls) controls.hidden = false;
window.addEventListener('resize', positionWear, { passive: true });
window.addEventListener('resize', fitPanel, { passive: true });
syncSelection();
renderWear();
saveWear();
