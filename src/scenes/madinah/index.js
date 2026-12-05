/* Madinah: Bab al-Madinah to Masjid an-Nabawi and the Green Dome.
 *
 * Every place (Madinah, later Makkah, Miqat, ...) exports a build function that returns the same shape:
 *   { name, root, start, travel, update(dt, t, px, pz) }
 */
import * as THREE from 'three';
import { scene } from '../../core/renderer.js';
import { setBuildRoot } from '../../core/helpers.js';
import { optimizeStatic, markInterior } from '../../core/optimize.js';
import { audio } from '../../core/audio.js';
import { TRAVEL } from '../../data/madinah/places.js';
import { GATE_Z, inMosque } from './layout.js';
import { buildGround } from './ground.js';
import { buildMasjid } from './masjid.js';
import { buildInterior } from './interior.js';
import { buildBaqi } from './baqi.js';
import { buildLanterns } from './lanterns.js';
import { buildUmbrellas } from './umbrellas.js';
import { buildCity } from './city.js';
import { buildCrowd } from './crowd.js';
import { buildZiyarah } from './ziyarah.js';

export function buildMadinah() {
  const root = new THREE.Group();
  root.name = 'Madinah';
  scene.add(root);
  setBuildRoot(root);

  buildGround();
  buildMasjid();
  const before = new Set(root.children);
  buildInterior();
  root.children.filter(o => !before.has(o)).forEach(markInterior);
  const baqi = buildBaqi();
  buildLanterns();
  const umbrellas = buildUmbrellas();
  buildCity();
  buildZiyarah();
  const crowd = buildCrowd();

  setBuildRoot(scene);
  optimizeStatic(root, (x, z) => inMosque(x, z, -2));

  let audioTimer = 0;
  return {
    name: 'Madinah',
    root,
    start: { x: 0, z: GATE_Z + 22, yaw: 0 },
    travel: TRAVEL,
    update(dt, t, px, pz) {
      umbrellas.update(dt);
      crowd.update(dt, px, pz);
      baqi.update(px, pz);
      // crowd sound gets louder near the mosque
      audioTimer -= dt;
      if (audioTimer < 0) {
        audioTimer = 1;
        audio.setCrowd(.08 + .5 * (1 - Math.min(1, Math.hypot(px, pz - 120) / 400)));   // centre of the mosque
      }
    },
  };
}
