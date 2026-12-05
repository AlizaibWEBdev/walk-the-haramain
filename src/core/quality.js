/* Graphics quality (Low / Medium / High). Scenes subscribe with onQuality(). */
import { GRAPHICS } from '../data/config.js';
import { renderer, scene, resize } from './renderer.js';
import { sun, setCloudCount, setReflections } from './sky.js';
import { saveQuality } from './detail.js';

export const qualityNames = Object.keys(GRAPHICS);
export let qualityName = 'Medium';
export let quality = GRAPHICS.Medium;

const listeners = [];
/** fn(preset, name) runs whenever the graphics quality changes. */
export function onQuality(fn) { listeners.push(fn); }

// Dynamic resolution: when frames get slow (under ~28 fps), draw fewer pixels (down to 60%) and scale the picture up; when there
// is time to spare, go back up. Consoles and PC games do the same to keep movement smooth.
let resolution = 1, frameTime = 0, frames = 0;
function applyPixelRatio() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality.pixelRatio) * resolution);
  resize();
  dispatchEvent(new Event('resize'));   // post-processing targets follow
}
/** Every frame, with the real (unclamped) frame time in seconds. */
export function updateResolution(dt) {
  frameTime += dt;
  frames++;
  if (frameTime < 1.5) return;
  const avg = frameTime / frames;
  frameTime = frames = 0;
  let next = resolution;
  // aim for at least 28-30 frames a second (smooth enough for walking); only then trade sharpness for speed
  if (avg > 1 / 28) next = Math.max(.6, resolution - .1);
  else if (avg < 1 / 42) next = Math.min(1, resolution + .05);
  if (next !== resolution) { resolution = next; applyPixelRatio(); }
}

/** Switch graphics quality. `remember`: keep it for the next visit on this device. */
export function setQuality(name, remember = false) {
  if (!GRAPHICS[name]) name = 'Medium';
  if (remember) saveQuality(name);
  qualityName = name;
  quality = GRAPHICS[name];
  resolution = 1;
  applyPixelRatio();
  renderer.shadowMap.enabled = !!quality.shadowMapSize;
  sun.castShadow = !!quality.shadowMapSize;
  if (quality.shadowMapSize) {
    const r = quality.shadowRange || 60, cam = sun.shadow.camera;
    Object.assign(cam, { left: -r, right: r, top: r, bottom: -r });
    cam.updateProjectionMatrix();
    sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  setCloudCount(quality.clouds);
  setReflections(quality.reflections);
  listeners.forEach(fn => fn(quality, name));
  // shadows on/off changes the shaders, so every material must recompile
  scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
}
