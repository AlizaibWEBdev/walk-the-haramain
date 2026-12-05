/* Pilgrims walking up and down lanes: the courtyards, Quba Avenue, Quba and Uhud (no faces). */
import * as THREE from 'three';
import { addObject, lambert, dummy } from '../../core/helpers.js';
import { onQuality } from '../../core/quality.js';
import { standAt } from '../../core/floors.js';
import { standingBody, standingSkin, capGeometry, drapeGeometry, clothingColour, headColour, headwear } from '../shared/people.js';
import { AVENUE, QUBA, SHUHADA, WALL_X, WALL_S, WALL_N, OLD_X, WING_S, BAQI } from './layout.js';

const MAX = 400, DRAW_DISTANCE = 170;

export function buildCrowd() {
  // lanes: [x, z start, z end, spread]. The first lanes fill up first, so the Haram stays busy on Low.
  const lanes = [];
  for (let k = -6; k <= 6; k++) lanes.push([k * 25.5, WALL_N + 8, WALL_N + 110, 5]);        // north plaza
  for (const s of [-1, 1]) for (const d of [10, 33, 58]) lanes.push([s * (WALL_X + d), WALL_S - 10, WALL_N, 5]);   // west and east
  for (const s of [-1, 1]) lanes.push([s * (OLD_X + 9), WALL_S - 10, WING_S + 5, 3]);   // past Bab as-Salam and Bab al-Baqi
  for (let k = -5; k <= 5; k++) lanes.push([k * 25.5, WALL_S - 70, WALL_S - 8, 5]);        // qibla side
  lanes.push([AVENUE.x - 3, AVENUE.z1, AVENUE.z0 - 20, 4], [AVENUE.x + 3, AVENUE.z1, AVENUE.z0 - 20, 4]);
  lanes.push([QUBA.x - 40, QUBA.z + 45, QUBA.z + 70, 30], [QUBA.x + 40, QUBA.z + 45, QUBA.z + 70, 30]);
  lanes.push([SHUHADA.x - 30, SHUHADA.z - 50, SHUHADA.z - 32, 30], [SHUHADA.x + 30, SHUHADA.z - 50, SHUHADA.z - 32, 30]);
  lanes.push([BAQI.x, BAQI.z0 + 8, BAQI.z1 - 8, 2], [-383, BAQI.z0 + 8, BAQI.z1 - 8, 2]);   // visitors on the paths in Jannat al-Baqi

  const people = [];
  for (let i = 0; i < MAX; i++) {
    const [x, a, b, spread] = lanes[i % lanes.length];
    const colour = clothingColour();
    people.push({
      x: x + (Math.random() - .5) * spread,
      z: a + Math.random() * (b - a),
      a, b,
      speed: (Math.random() < .5 ? -1 : 1) * (1.05 + Math.random() * .5),   // a calm walk, 1.0-1.6 m/s
      phase: Math.random() * 6,
      scale: .94 + Math.random() * .1,
      colour, head: headColour(colour), wear: headwear(colour),
    });
  }

  // one instanced mesh per part; each frame only the people near the player are written into them
  const part = (geo, mat) => {
    const m = new THREE.InstancedMesh(geo, mat, MAX);
    m.frustumCulled = false;
    m.castShadow = true;
    m.userData.dynamic = true;   // they walk: see core/optimize.js
    m.count = 0;
    addObject(m);
    return m;
  };
  const bodies = part(standingBody(10), lambert(0xffffff, { roughness: .97 }));
  const skins = part(standingSkin(9), lambert(0xffffff, { roughness: .6 }));
  const caps = part(capGeometry(), lambert(0xffffff, { roughness: .95 }));
  const drapes = part(drapeGeometry(), lambert(0xffffff, { roughness: .95, side: THREE.DoubleSide }));
  skins.castShadow = caps.castShadow = false;

  let count = MAX;
  onQuality(q => count = Math.min(MAX, Math.round(q.crowd * 1.7)));

  const c = new THREE.Color();
  const put = (mesh, n, colour) => {
    mesh.setMatrixAt(n, dummy.matrix);
    if (mesh.userData.colour?.[n] !== colour) {   // colours only change when a slot gets a different person
      (mesh.userData.colour ||= [])[n] = colour;
      mesh.setColorAt(n, c.set(colour));
      mesh.instanceColor.needsUpdate = true;
    }
  };
  return {
    update(dt, px, pz) {
      let n = 0, nc = 0, nd = 0;
      for (let i = 0; i < count; i++) {
        const p = people[i];
        p.z += p.speed * dt;
        if (p.z > p.b || p.z < p.a) { p.speed = -p.speed; p.z = Math.max(p.a, Math.min(p.b, p.z)); }
        p.phase += Math.abs(p.speed) * dt * 2.6;
        // only people within DRAW_DISTANCE of the player are drawn (further away they are a few pixels)
        const dx = p.x - px, dz = p.z - pz;
        if (dx * dx + dz * dz > DRAW_DISTANCE * DRAW_DISTANCE) continue;
        const bob = Math.abs(Math.sin(p.phase)) * .025;
        dummy.rotation.set(0, p.speed > 0 ? 0 : Math.PI, Math.sin(p.phase) * .02);
        dummy.scale.setScalar(p.scale);
        dummy.position.set(p.x, standAt(p.x, p.z) + bob, p.z);
        dummy.updateMatrix();
        put(bodies, n, p.colour);
        put(skins, n, p.head);
        if (p.wear.kind === 'cap') put(caps, nc++, p.wear.colour);
        else if (p.wear.kind === 'drape') put(drapes, nd++, p.wear.colour);
        n++;
      }
      bodies.count = skins.count = n;
      caps.count = nc;
      drapes.count = nd;
      for (const m of [bodies, skins, caps, drapes]) m.instanceMatrix.needsUpdate = true;
    },
  };
}
