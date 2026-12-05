/* Virtual Umrah: entry point. Builds the current place, wires up the menu and runs the frame loop. */
import './styles.css';
import { renderer, scene, camera } from './core/renderer.js';
import { renderFrame, updateEye } from './core/post.js';
import { ceilingAt } from './core/collision.js';
import { updateCulling } from './core/optimize.js';
import { isTouchDevice } from './core/input.js';
import { ULTRA, savedQuality } from './core/detail.js';
import { applyRelief } from './core/relief.js';
import { updateSky } from './core/sky.js';
import { setQuality, updateResolution } from './core/quality.js';
import { setTimeOfDay } from './core/timeOfDay.js';
import { player, placePlayer, updatePlayer } from './player/player.js';
import { view, updateCamera, setFirstPerson } from './player/camera.js';
import { setupMenu } from './ui/menu.js';
import { audio } from './core/audio.js';
import { buildMadinah } from './scenes/madinah/index.js';

const place = buildMadinah();
if (ULTRA) applyRelief(scene);   // normal maps from every painted texture

function teleport(x, z, yaw) {
  view.yaw = yaw;
  placePlayer(x, z, yaw);
}
teleport(place.start.x, place.start.z, place.start.yaw);

setupMenu(place, teleport);
setFirstPerson(true);   // see through the pilgrim's eyes by default (V or the View button switches to 3rd person)

// while developing (npm run dev), poke at things from the browser console: umrah.teleport(0, 20, 0)
if (import.meta.env.DEV) {
  window.umrah = { player, view, teleport, place, renderer, scene, camera, setQuality, setTimeOfDay, setFirstPerson, audio };
  import('three').then(THREE => window.umrah.THREE = THREE);
}
// phones and tablets start light; whatever is picked in Settings is remembered on the device
setQuality(savedQuality() || (isTouchDevice ? 'Low' : 'Medium'));
setTimeOfDay('Day', true);

let last = performance.now();
function loop(t) {
  requestAnimationFrame(loop);
  const real = (t - last) / 1000, dt = Math.min(real, .05);
  last = t;
  if (!document.hidden && real < 1) updateResolution(real);

  updatePlayer(dt, t, view.yaw);
  const { x: px, z: pz } = player.position;
  place.update(dt, t, px, pz);
  updateCamera(dt, px, pz, player.position.y);
  updateSky(dt, camera.position, player.position);

  updateCulling(dt, camera);
  updateEye(dt, ceilingAt(px, pz) < Infinity);
  renderFrame(t);
}
requestAnimationFrame(loop);

// compile every shader before the first frames (otherwise the first seconds stutter), then lift the loading screen
const loading = document.getElementById('loading');
renderer.compileAsync(scene, camera).catch(() => { }).then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
  loading.classList.add('done');
  setTimeout(() => loading.remove(), 700);
})));
