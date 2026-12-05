/* Keyboard, mouse/touch drag, mouse wheel and the on-screen joystick. */
import { canvas } from './renderer.js';

export const keys = {};
addEventListener('keydown', e => keys[e.code] = 1);
addEventListener('keyup', e => keys[e.code] = 0);

const dragFns = [], zoomFns = [];
/** fn(dx, dy) in pixels while the user drags on the 3D view. */
export const onLookDrag = fn => dragFns.push(fn);
/** fn(deltaY) on mouse wheel. */
export const onZoom = fn => zoomFns.push(fn);

let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => drag = null);
addEventListener('pointermove', e => {
  if (!drag) return;
  dragFns.forEach(fn => fn(e.clientX - drag.x, e.clientY - drag.y));
  drag = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('wheel', e => zoomFns.forEach(fn => fn(e.deltaY)));

/* ---- joystick (shown on touch screens by CSS) ---- */
export const joystick = { x: 0, y: 0, active: false };
const joy = document.getElementById('joy'), knob = document.getElementById('knob');
let joyPointer = null;
joy.addEventListener('pointerdown', e => {
  joyPointer = e.pointerId;
  joystick.active = true;
  joy.setPointerCapture(joyPointer);
  e.stopPropagation();
});
joy.addEventListener('pointermove', e => {
  if (e.pointerId !== joyPointer) return;
  const r = joy.getBoundingClientRect();
  let x = (e.clientX - r.left - 55) / 45, y = (e.clientY - r.top - 55) / 45;
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  joystick.x = x;
  joystick.y = y;
  knob.style.transform = `translate(${x * 35}px,${y * 35}px)`;
});
joy.addEventListener('pointerup', () => {
  joyPointer = null;
  joystick.active = false;
  joystick.x = joystick.y = 0;
  knob.style.transform = '';
});
