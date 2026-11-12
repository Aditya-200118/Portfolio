import { appearanceKey, preferenceDefaults, typefaces, validateAppearance } from '../data/typefaces';

const root = document.documentElement;
let state = { ...preferenceDefaults };
try { state = validateAppearance(JSON.parse(localStorage.getItem(appearanceKey) || '{}')); } catch { /* Storage is optional. */ }
let fontRequest = 0;
const status = document.querySelector<HTMLElement>('[data-type-status]');

function apply() {
  for (const [key, value] of Object.entries(state)) root.dataset[key] = String(value);
  document.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-appearance]').forEach(input => {
    const value = state[input.dataset.appearance as keyof typeof state];
    if (input instanceof HTMLInputElement && input.type === 'checkbox') input.checked = Boolean(value);
    else input.value = String(value);
  });
  const face = typefaces.find(face => face.id === state.typeface)!;
  if (status) status.textContent = face.note;
  document.dispatchEvent(new CustomEvent('appearance:change'));
}

document.addEventListener('change', async event => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement) || !input.dataset.appearance) return;
  const key = input.dataset.appearance;
  const value = input instanceof HTMLInputElement && input.type === 'checkbox' ? input.checked : input.value;
  const next = validateAppearance({ ...state, [key]: value });
  if (key === 'typeface') {
    const id = ++fontRequest;
    const face = typefaces.find(face => face.id === next.typeface)!;
    if (status) status.textContent = 'Loading typeface...';
    try {
      await document.fonts.load(`18px "${face.family}"`);
      if (id !== fontRequest) return;
    } catch {
      if (id !== fontRequest) return;
      input.value = state.typeface;
      if (status) status.textContent = 'Typeface unavailable. Your current choice is unchanged.';
      return;
    }
  }
  state = validateAppearance({ ...state, [key]: value });
  apply();
  try { localStorage.setItem(appearanceKey, JSON.stringify(state)); } catch { /* Keep in-memory settings. */ }
});
apply();
