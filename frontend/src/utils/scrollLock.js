// Page scroll is locked by overlays (filter drawer, photo viewer, full-screen map on phones).
// They can overlap and close in any order, so the lock is counted: the page scrolls again
// only when the last one lets go.
let locks = 0;
let previous = '';

export function lockScroll() {
  if (locks === 0) {
    previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  locks += 1;
  let released = false;
  return function unlock() {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks === 0) document.body.style.overflow = previous;
  };
}
