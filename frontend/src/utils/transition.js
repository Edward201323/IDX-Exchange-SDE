import { flushSync } from 'react-dom';

// Runs a route change inside a View Transition where the browser supports it and the
// visitor has not asked for reduced motion; otherwise the update simply happens.
export function supportsViewTransitions() {
  return typeof document !== 'undefined' && typeof document.startViewTransition === 'function' &&
    !(typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function viewTransition(update) {
  if (!supportsViewTransitions()) { update(); return; }
  document.startViewTransition(() => flushSync(update));
}

// A shared-element name must be unique on the page, so only one photo carries it at a time:
// the card being opened, or the card being returned to.
let named = null;
let returnTarget = null;
export function nameSharedPhoto(element, listingId) {
  if (named && named !== element) named.style.viewTransitionName = '';
  named = element ?? null;
  if (element) element.style.viewTransitionName = 'listing-photo';
  if (listingId !== undefined) returnTarget = listingId;
}
export function isReturnTarget(listingId) { return returnTarget !== null && returnTarget === listingId; }
