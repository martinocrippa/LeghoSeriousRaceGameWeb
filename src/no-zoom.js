// No zoom on phones and tablets while racing (pinch or double tap anywhere: track, HUD, buttons), as in La Favorita
// and ORSI: touch-action none on the page (class nozoom, style.css), the viewport capped at scale 1 (Android), and
// Safari's gesture events cancelled (Safari ignores user-scalable=no). Menus, pause and results stay zoomable.

const TOUCH = typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || !!window.matchMedia?.('(pointer: coarse)').matches);
const viewport = TOUCH ? document.querySelector('meta[name="viewport"]') : null;
const freeViewport = viewport?.getAttribute('content') ?? '';
let noZoom = false;

if (TOUCH) for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, e => { if (noZoom) e.preventDefault(); });

/** Called every frame: on while a race is being driven, off otherwise. */
export function setNoZoom(on) {
  if (!TOUCH || on === noZoom) return;
  noZoom = on;
  document.documentElement.classList.toggle('nozoom', on);
  viewport?.setAttribute('content', on ? `${freeViewport}, maximum-scale=1, user-scalable=no` : freeViewport);
}
