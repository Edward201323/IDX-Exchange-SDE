// Page transitions between the results and a listing, using the View Transitions API where the
// browser has it and the visitor has not asked for reduced motion.
export function supportsViewTransitions() {
  return typeof document !== 'undefined' && typeof document.startViewTransition === 'function' &&
    !(typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

let running = false;       // a transition is between its two snapshots or animating
let rendered = null;       // resolves the running transition's "new page is on screen" promise
let named = null;          // the one element currently carrying the shared photo name
let lastListing = null;    // the listing most recently opened, i.e. where a return should land

// Called by a page in a layout effect once it has rendered (and restored scroll). The router
// commits a navigation asynchronously, so the transition waits for this before it takes the
// "after" snapshot; otherwise it would capture the old page and skip the animation.
export function routeRendered() {
  if (!rendered) return;
  const done = rendered;
  rendered = null;
  done();
}

export function viewTransition(update) {
  if (!supportsViewTransitions()) { update(); return; }
  running = true;
  const transition = document.startViewTransition(() => new Promise(resolve => {
    rendered = resolve;
    update();
    // Safety net: never hold the page frozen if the destination does not report in.
    setTimeout(() => { if (rendered === resolve) routeRendered(); }, 500);
  }));
  const settle = () => { running = false; nameSharedPhoto(null); };
  transition.finished.then(settle, settle);
}

// A shared-element name must be unique on the page, and an element that carries one becomes
// its own stacking layer, so the name is only held for the length of a transition.
export function nameSharedPhoto(element) {
  if (named && named !== element) named.style.viewTransitionName = '';
  named = element ?? null;
  if (element) element.style.viewTransitionName = 'listing-photo';
}
export function rememberListing(listingId) { lastListing = listingId; }
// True for the card a running "back" transition should land on.
export function isReturnTarget(listingId) { return running && lastListing !== null && lastListing === listingId; }
