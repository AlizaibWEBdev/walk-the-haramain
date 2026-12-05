/* Camera: third person (orbits the player, stops in front of walls, stays under ceilings)
 * or first person (at eye height, drag to look around and up at the ceiling). */
import { camera } from '../core/renderer.js';
import { onLookDrag, onZoom } from '../core/input.js';
import { blocked, ceilingAt } from '../core/collision.js';
import { showPlayer } from './player.js';

const CAMERA_RADIUS = .6, EYE = 1.64;   // eye height of a 1.75 m person
// third person: dragging down lowers the camera until pitch reaches LOW; dragging on (down to MIN_PITCH) keeps
// it low behind the player and turns the view upwards, to look up at minarets, domes and ceilings
const LOW = .05, MIN_PITCH = -1.1, MAX_UP = 1.15;

let bobPhase = 0, lastX = null, lastZ = null, bobAmt = 0;

export const view = {
  yaw: 0,              // left/right angle around the player
  pitch: .35,          // up/down angle (third person). Below LOW the camera stays low and tilts up to look up
  dist: 6,             // wanted distance from the player
  current: 6,          // actual distance (shorter when a wall is in the way)
  firstPerson: false,
  look: 0,             // up/down angle in first person (positive = up)
};

onLookDrag((dx, dy) => {
  view.yaw -= dx * .006;
  if (view.firstPerson) view.look = Math.max(-1.2, Math.min(1.35, view.look - dy * .004));
  else view.pitch = Math.max(MIN_PITCH, Math.min(1.2, view.pitch + dy * .004));
});
onZoom(dy => { view.dist = Math.max(2.5, Math.min(20, view.dist + dy * .01)); });

const viewFns = [];
/** fn(firstPerson) whenever the view changes. */
export const onViewChange = fn => { viewFns.push(fn); fn(view.firstPerson); };

export function setFirstPerson(on) {
  view.firstPerson = on;
  view.look = 0;
  showPlayer(!on);
  camera.near = on ? .15 : .5;     // so walls close by are not cut away
  camera.updateProjectionMatrix();
  viewFns.forEach(fn => fn(on));
}
addEventListener('keydown', e => {
  if (e.code === 'KeyV' && !e.repeat && !(e.target instanceof HTMLSelectElement)) setFirstPerson(!view.firstPerson);
});

/** px, py, pz: the player's feet. */
export function updateCamera(dt, px, pz, py = 0) {
  if (view.firstPerson) {
    // a person's head rises and falls with each step, and sways a little: a camera that glides looks fake
    const speed = lastX === null ? 0 : Math.hypot(px - lastX, pz - lastZ) / Math.max(dt, 1e-3);
    lastX = px; lastZ = pz;
    bobAmt += (Math.min(1, speed / 9) - bobAmt) * Math.min(1, dt * 8);
    bobPhase += Math.min(speed, 20) * dt * .55;
    const bob = Math.abs(Math.sin(bobPhase)) * .06 * bobAmt, sway = Math.sin(bobPhase) * .02 * bobAmt;
    const c = Math.cos(view.look), ey = py + EYE + bob - .03;
    camera.position.set(px + Math.cos(view.yaw) * sway, ey, pz - Math.sin(view.yaw) * sway);
    camera.lookAt(px - Math.sin(view.yaw) * c, ey + Math.sin(view.look), pz - Math.cos(view.yaw) * c);
    return;
  }
  const pitch = Math.max(LOW, view.pitch), up = Math.min(MAX_UP, LOW - Math.min(LOW, view.pitch));   // up: how far to look up
  const ox = Math.sin(view.yaw) * Math.cos(pitch), oz = Math.cos(view.yaw) * Math.cos(pitch);
  // walk out from the player and stop just before the first obstacle (so the camera never jumps past a wall)
  let want = 1.2;
  for (let d = 1.2; d <= view.dist; d += .4) {
    if (blocked(px + ox * d, pz + oz * d, CAMERA_RADIUS)) break;
    want = d;
  }
  view.current = want < view.current ? want : view.current + (want - view.current) * Math.min(1, dt * 4);
  const cx = px + ox * view.current, cz = pz + oz * view.current;
  // keep under the ceiling when the player or the camera is indoors
  const roof = Math.min(ceilingAt(px, pz), ceilingAt(cx, cz)) - 1;
  const low = Math.min(1, up * 3);                                   // sink to knee height as the view turns up
  const cy = Math.min(py + 1.8 + Math.sin(pitch) * view.current - low * 1.3, roof);
  camera.position.set(cx, cy, cz);
  // look at the player's head, or above it when looking up
  camera.lookAt(px, up > 0 ? py + 1.7 + Math.tan(up) * view.current : Math.min(py + 1.7, cy - .2), pz);
}
