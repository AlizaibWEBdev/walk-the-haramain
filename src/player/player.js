/* The player: a faceless pilgrim in a white thobe and kufi, walking with keys or joystick.
 * Arms swing and feet step while walking; the pilgrim follows the ground up hills. */
import * as THREE from 'three';
import { scene } from '../core/renderer.js';
import { cylinder, lambert } from '../core/helpers.js';
import { mats } from '../core/materials.js';
import { keys, joystick } from '../core/input.js';
import { blocked } from '../core/collision.js';
import { standAt } from '../core/floors.js';
import { capGeometry, STANDING_HEAD } from '../scenes/shared/people.js';

/** The thobe without arms (the player's arms swing, so they are separate). */
function robeOnly() {
  const pts = [[0, .03], [.25, .03], [.255, .1], [.236, .5], [.205, .9], [.195, 1.05], [.208, 1.24], [.22, 1.35], [.205, 1.42], [.12, 1.47], [.055, 1.5], [0, 1.5]];
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  g.scale(1, 1, .66);
  return g;
}

const WALK = 9, RUN = 18, RADIUS = .4, WORLD_LIMIT = 1900;   // speeds in units (m) per second

const group = new THREE.Group();
scene.add(group);   // the player is not part of any one place, so it goes straight into the scene

const figure = new THREE.Group();   // everything that bobs while walking
group.add(figure);

// a warm off-white cotton thobe (pure white looks like plastic in strong sun)
const cloth = lambert(0xe6e4dc, { roughness: .97 });
const body = new THREE.Mesh(robeOnly(), cloth);
const head = new THREE.Mesh(new THREE.SphereGeometry(.1, 18, 14), mats.skin);
head.scale.set(.92, 1.16, 1.04);
head.position.y = STANDING_HEAD;
const neck = new THREE.Mesh(cylinder(.048, .055, .14, 10), mats.skin);
neck.position.y = 1.5;
const cap = new THREE.Mesh(capGeometry(), lambert(0xf0eee8, { roughness: .95 }));
figure.add(body, head, neck, cap);

// arms hang from pivots at the shoulders, so they can swing
const arms = [-1, 1].map(side => {
  const pivot = new THREE.Group();
  pivot.position.set(side * .245, 1.38, 0);
  const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(.052, .44, 4, 10), cloth);
  sleeve.position.y = -.27;
  const hand = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), mats.skin);
  hand.scale.set(.8, 1.3, .9);
  hand.position.y = -.55;
  pivot.add(sleeve, hand);
  pivot.rotation.z = side * .07;
  figure.add(pivot);
  return pivot;
});
// sandals peeping out under the hem
const sandal = new THREE.BoxGeometry(.1, .035, .26);
const feet = [-1, 1].map(side => {
  const f = new THREE.Mesh(sandal, lambert(0x4a3a2a, { roughness: .8 }));
  f.position.set(side * .1, .018, .04);
  group.add(f);
  return f;
});
group.traverse(o => { if (o.isMesh) o.castShadow = true; });

export const player = {
  position: group.position,
  face: Math.PI,   // direction the pilgrim faces (radians)
};

/** Hide the pilgrim in first-person view. */
export function showPlayer(on) { group.visible = on; }

/** Put the player at (x, z), facing away from a camera that looks along `yaw`. */
export function placePlayer(x, z, yaw) {
  group.position.set(x, standAt(x, z), z);
  player.face = yaw + Math.PI;
}

let phase = 0, swing = 0;   // walk cycle and how strongly limbs move (0 standing … 1 running)

/** Move by keys/joystick relative to the camera direction `yaw`. `t` is time in ms. */
export function updatePlayer(dt, t, yaw) {
  let fx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joystick.x;
  let fz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joystick.y;
  const l = Math.hypot(fx, fz);
  let target = 0;
  if (l > .05) {
    fx /= Math.max(l, 1);
    fz /= Math.max(l, 1);
    const running = keys.ShiftLeft || keys.ShiftRight || (l > .95 && joystick.active);
    const step = (running ? RUN : WALK) * Math.min(l, 1) * dt;
    const dx = fx * Math.cos(yaw) + fz * Math.sin(yaw);
    const dz = -fx * Math.sin(yaw) + fz * Math.cos(yaw);
    const p = group.position;
    const nx = p.x + dx * step, nz = p.z + dz * step;
    // try x and z separately so the player slides along walls
    if (!blocked(nx, p.z, RADIUS)) p.x = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, nx));
    if (!blocked(p.x, nz, RADIUS)) p.z = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, nz));
    // feet on the floor under the player; stepping up and down kerbs and carpets is eased a little
    const floorY = standAt(p.x, p.z);
    p.y = Math.abs(floorY - p.y) > .6 ? floorY : p.y + (floorY - p.y) * Math.min(1, dt * 18);
    // turn smoothly towards the walking direction
    let d = Math.atan2(dx, dz) - player.face;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    player.face += d * Math.min(1, dt * 10);
    phase += step * (running ? .9 : 1.25);   // stride length: longer strides when running
    target = running ? 1 : .6;
  }
  swing += (target - swing) * Math.min(1, dt * 8);
  const s = Math.sin(phase);
  arms[0].rotation.x = s * .5 * swing;
  arms[1].rotation.x = -s * .5 * swing;
  feet[0].position.z = .04 + s * .22 * swing;
  feet[1].position.z = .04 - s * .22 * swing;
  feet[0].position.y = .018 + Math.max(0, s) * .06 * swing;
  feet[1].position.y = .018 + Math.max(0, -s) * .06 * swing;
  figure.position.y = Math.abs(Math.cos(phase)) * .035 * swing;
  figure.rotation.x = .05 * swing;   // lean forward a little
  group.rotation.y = player.face;
}
