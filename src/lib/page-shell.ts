import { swapFunctions, type TransitionBeforeSwapEvent } from 'astro:transitions/client';

// The material, sky, and masthead never leave the document during navigation.
document.addEventListener('astro:before-swap', (event: TransitionBeforeSwapEvent) => {
  const current = document.querySelector('[data-content-layer]');
  const next = event.newDocument.querySelector('[data-content-layer]');
  if (!current || !next) return;

  event.swap = () => {
    const focused = document.activeElement;
    const keyboardNavigation = focused instanceof HTMLElement && focused.matches(':focus-visible');
    const theme = document.documentElement.dataset.theme;
    const paper = document.documentElement.dataset.paper;
    if (theme) event.newDocument.documentElement.dataset.theme = theme;
    if (paper) event.newDocument.documentElement.dataset.paper = paper;

    swapFunctions.deselectScripts(event.newDocument);
    swapFunctions.swapRootAttributes(event.newDocument);
    swapFunctions.swapHeadElements(event.newDocument);
    swapFunctions.swapBodyElement(next, current);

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
