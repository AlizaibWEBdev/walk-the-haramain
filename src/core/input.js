/* Keyboard, mouse and touch.
 *
 * Desktop: W A S D / arrows to walk, Shift to run, drag with the mouse to look, wheel to zoom (3rd person).
 * Phones and tablets (detected at start, or switched on by the first touch, so touchscreen laptops work too):
 *   left part of the screen   a see-through joystick appears under the thumb: walk, push to the edge to run
 *   right part of the screen  drag to look around; pinch with two fingers to zoom (3rd person)
 * Both thumbs work at the same time: every finger is followed separately (by its pointerId). */
import { canvas } from './renderer.js';

export const keys = {};
addEventListener('keydown', e => keys[e.code] = 1);
addEventListener('keyup', e => keys[e.code] = 0);
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });   // no key stuck down after switching apps

const dragFns = [], zoomFns = [], touchFns = [];
/** fn(dx, dy) in pixels while the user drags on the 3D view. */
export const onLookDrag = fn => dragFns.push(fn);
/** fn(deltaY) on mouse wheel or pinch (positive = further away). */
export const onZoom = fn => zoomFns.push(fn);

/* ---- phone / tablet detection ---- */
const ua = navigator.userAgent;
const touchDevice = matchMedia('(pointer: coarse)').matches
  || /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(ua)
  || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));   // iPadOS says it is a Mac
export let touchMode = false;
/** fn(on) when touch controls are switched on (and once at once). */
export const onTouchMode = fn => { touchFns.push(fn); fn(touchMode); };
export function setTouchMode(on) {
  if (on === touchMode) return;
  touchMode = on;
  document.body.classList.toggle('touch', on);
  touchFns.forEach(fn => fn(on));
}
/** True on phones and tablets (used to pick lighter graphics at start). */
export const isTouchDevice = touchDevice;
setTouchMode(touchDevice);

/* ---- joystick (floating: it appears where the left thumb touches) ---- */
export const joystick = { x: 0, y: 0, active: false };
const joy = document.getElementById('joy'), knob = document.getElementById('knob');
const RANGE = 42;          // how far the knob travels, px
const LEFT_SHARE = .45;    // touches in this left share of the screen move; the rest look around
let joyId = null, joyX = 0, joyY = 0;

function joyStart(e) {
  joyId = e.pointerId;
  joyX = e.clientX;
  joyY = e.clientY;
  joystick.active = true;
  joy.classList.add('active');
  joy.style.left = joyX + 'px';
  joy.style.top = joyY + 'px';
  joy.style.bottom = 'auto';
  joyMove(e);
}
function joyMove(e) {
  let x = (e.clientX - joyX) / RANGE, y = (e.clientY - joyY) / RANGE;
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  // a small dead zone, so resting the thumb does not creep forward
  const k = l < .12 ? 0 : 1;
  joystick.x = x * k;
  joystick.y = y * k;
  knob.style.transform = `translate(${x * RANGE}px,${y * RANGE}px)`;
}
function joyEnd() {
  joyId = null;
  joystick.active = false;
  joystick.x = joystick.y = 0;
  knob.style.transform = '';
  joy.classList.remove('active');
  joy.style.left = joy.style.top = joy.style.bottom = '';   // back to its resting place (CSS)
}

/* ---- looking (mouse drag or one finger), pinch zoom (two fingers) ---- */
const looks = new Map();   // pointerId -> last { x, y }
let pinch = 0;
const pinchDistance = () => { const [a, b] = [...looks.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };

canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' || e.pointerType === 'pen') setTouchMode(true);
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  if (touchMode && e.pointerType !== 'mouse' && joyId === null && e.clientX < innerWidth * LEFT_SHARE) { joyStart(e); return; }
  looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (looks.size === 2) pinch = pinchDistance();
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === joyId) { joyMove(e); return; }
  const last = looks.get(e.pointerId);
  if (!last) return;
  const dx = e.clientX - last.x, dy = e.clientY - last.y;
  last.x = e.clientX;
  last.y = e.clientY;
  if (looks.size === 2) {
    const d = pinchDistance();
    zoomFns.forEach(fn => fn((pinch - d) * 1.5));   // fingers apart = closer
    pinch = d;
    return;
  }
  // fingers cover more of a small screen than a mouse does, so touch turns a little faster
  const k = e.pointerType === 'mouse' ? 1 : 1.35;
  dragFns.forEach(fn => fn(dx * k, dy * k));
});
const release = e => {
  if (e.pointerId === joyId) joyEnd();
  looks.delete(e.pointerId);
  if (looks.size === 2) pinch = pinchDistance();
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('lostpointercapture', release);
canvas.addEventListener('wheel', e => zoomFns.forEach(fn => fn(e.deltaY)), { passive: true });

// no page zoom, text selection or long-press menu while playing
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('gesturestart', e => e.preventDefault());   // iOS pinch-zooming the page
addEventListener('dblclick', e => e.preventDefault());
