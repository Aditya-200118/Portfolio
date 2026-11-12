import { swapFunctions, type TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { presentTurn } from './page-turn';

// The material, sky, and masthead never leave the document during navigation.
document.addEventListener('astro:before-swap', (event: TransitionBeforeSwapEvent) => {
  const current = document.querySelector('[data-content-layer]');
  const next = event.newDocument.querySelector('[data-content-layer]');
  if (!current || !next) return;

  event.swap = () => {
    event.newDocument.documentElement.dataset.clientReady = 'true';
    const focused = document.activeElement;
    const keyboardNavigation = focused instanceof HTMLElement && focused.matches(':focus-visible');
    const theme = document.documentElement.dataset.theme;
    if (theme) event.newDocument.documentElement.dataset.theme = theme;
    const paper = document.documentElement.dataset.paper;
    if (paper) event.newDocument.documentElement.dataset.paper = paper;
    const forecastDisplay = document.documentElement.dataset.forecastDisplay;
    if (forecastDisplay) event.newDocument.documentElement.dataset.forecastDisplay = forecastDisplay;
    for (const key of ['typeface','readable','pencil','pressure','underlines','turns','printing','effects']) {
      const value = document.documentElement.dataset[key];
      if (value !== undefined) event.newDocument.documentElement.dataset[key] = value;
    }
    const graphite = document.documentElement.getAttribute('style');
    if (graphite) event.newDocument.documentElement.setAttribute('style', graphite);

    swapFunctions.deselectScripts(event.newDocument);
    swapFunctions.swapRootAttributes(event.newDocument);
    swapFunctions.swapHeadElements(event.newDocument);
    swapFunctions.swapBodyElement(next, current);
    presentTurn(event);

    const active = event.newDocument.querySelector('.site-nav [aria-current="page"]')?.getAttribute('href');
    document.querySelectorAll<HTMLAnchorElement>('.site-nav a').forEach((link) => {
      if (link.getAttribute('href') === active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    if (keyboardNavigation && focused?.isConnected) {
      (focused as HTMLElement).focus({ preventScroll: true });
    } else if (keyboardNavigation && !event.to.hash) {
      document.querySelector<HTMLElement>('#content')?.focus({ preventScroll: true });
    }
  };
});
