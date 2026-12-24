// No zoom on phones and tablets, on every screen (pinch or double tap anywhere: menus, track, HUD, buttons), as in
// La Favorita. Menus once stayed zoomable: on the iPhone a page zoomed by mistake in a menu stayed zoomed in the race,
// with no way back (tried on a real iPhone, 24/12). Now, on a touch screen, from the start:
// - class zoomlock (style.css): touch-action pan-x pan-y, so menus still scroll but never pinch or double-tap zoom;
// - the viewport capped at scale 1 (Android);
// - Safari's gesture events cancelled (Safari ignores user-scalable=no).
// While racing, class nozoom adds touch-action none (no scrolling under the fingers either); entering a race on a
// page that is zoomed anyway (iOS accessibility, an old tab) writes the viewport again, which brings Safari back to 1.

const TOUCH = typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || !!window.matchMedia?.('(pointer: coarse)').matches);
const viewport = TOUCH ? document.querySelector('meta[name="viewport"]') : null;
const freeViewport = viewport?.getAttribute('content') ?? '';
const lockedViewport = `${freeViewport}, maximum-scale=1, user-scalable=no`;
let noZoom = false;

if (TOUCH) {
  document.documentElement.classList.add('zoomlock');
  viewport?.setAttribute('content', lockedViewport);
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(type, e => e.preventDefault());
}

/** Called every frame: on while a race is being driven, off otherwise. */
export function setNoZoom(on) {
  if (!TOUCH || on === noZoom) return;
  noZoom = on;
  document.documentElement.classList.toggle('nozoom', on);
  if (on && (window.visualViewport?.scale ?? 1) > 1.01) {
    viewport?.setAttribute('content', freeViewport);
    requestAnimationFrame(() => viewport?.setAttribute('content', lockedViewport));
  }
}
