/* Hotels around the Haram (beyond the plaza and the ring road, as in the real city) and the Bab al-Madinah arch. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { add, box, cylinder, canvasTexture, lambert, worldBox, macroVariation } from '../../core/helpers.js';
import { mats, signMaterial } from '../../core/materials.js';
import { solid } from '../../core/collision.js';
import { glowAtNight } from '../../core/timeOfDay.js';
import { GATE_Z, SHOW_CITY, PLAZA, BAQI, GHAMAMAH, AVENUE } from './layout.js';

// window rows by day, and the lit windows (random) at night
const windows = canvasTexture(64, 128, (g, w, h) => {
  g.fillStyle = '#dccaa5';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#6f8aa0';
  for (let y = 6; y < h - 8; y += 16) { g.fillRect(8, y, 18, 9); g.fillRect(38, y, 18, 9); }
}, 1, 1, 1);
const litWindows = canvasTexture(64, 128, (g, w, h) => {
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffc866';
  for (let y = 6; y < h - 8; y += 16) {
    if (Math.random() < .7) g.fillRect(8, y, 18, 9);
    if (Math.random() < .7) g.fillRect(38, y, 18, 9);
  }
});
const hotelMat = lambert(0xffffff, { map: windows, emissiveMap: litWindows, emissive: 0xffffff, emissiveIntensity: 0, roughness: .62, envMapIntensity: .7 });
macroVariation(hotelMat, { size: 16, amount: .24, dust: .5 });   // weathering and sun-fading: every wall is a little different

function buildHotels() {
  const hotels = [];
  const hotel = (x, z, w, h, d) => { hotels.push([x, h / 2, z, w, h, d]); solid(x, z, w, d); };
  const tall = k => 45 + Math.abs((k * 7) % 40);
  const ROAD = 40;   // the ring road between the plaza and the first row of hotels
  // south row (Quba Avenue runs through the middle; Masjid al-Ghamamah keeps an open square)
  for (let x = -315; x <= 315; x += 45) {
    if (Math.abs(x - AVENUE.x) < 40 || Math.abs(x - GHAMAMAH.x) < 45) continue;
    hotel(x, PLAZA.s - ROAD - 16, 34, tall(x), 32);
  }
  // north row, on both sides of the road to Bab al-Madinah
  for (let x = -315; x <= 315; x += 45) if (Math.abs(x) > 40) hotel(x, PLAZA.n + ROAD + 16, 34, tall(x + 3), 32);
  // west row
  for (let z = PLAZA.s - 10; z <= PLAZA.n + 10; z += 45) hotel(PLAZA.x + ROAD + 17, z, 34, tall(z), 34);
  // east: Jannat al-Baqi fills the east side of the plaza, so the hotels stand beyond its far wall; north and
  // south of it the usual row
  for (let z = PLAZA.s - 10; z <= PLAZA.n + 10; z += 45) {
    if (z > BAQI.z0 - 25 && z < BAQI.z1 + 25) hotel(BAQI.x1 - 40, z, 30, tall(z + 5) * .8, 30);
    else hotel(PLAZA.x * -1 - ROAD - 17, z, 34, tall(z + 5), 34);
  }

  // all hotels in one mesh (one draw call): windows keep the same size on every building, each has its own tint
  const bodies = [], roofs = [], c = new THREE.Color();
  hotels.forEach(([x, y, z, w, h, d]) => {
    const geo = box(w, h, d), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const face = i >> 2;
      if (face == 2 || face == 3) { uv.setXY(i, 0, 0); continue; }   // plain roof
      uv.setXY(i, uv.getX(i) * (face < 2 ? d : w) / 12, uv.getY(i) * h / 28);
    }
    geo.translate(x, y, z);
    c.setHSL(.09, .3, .68 + Math.random() * .18);
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(geo.attributes.position.count).fill(0).flatMap(() => [c.r, c.g, c.b]), 3));
    bodies.push(geo);
    roofs.push(box(w + .6, 1, d + .6).translate(x, h, z));   // roof edge
  });
  const m = hotelMat.clone();
  m.vertexColors = true;
  glowAtNight(m, .9);
  add(mergeGeometries(bodies), m, 0, 0, 0);
  add(mergeGeometries(roofs), mats.dark, 0, 0, 0);
}

function buildBabAlMadinah() {
  for (const s of [-1, 1]) {
    add(worldBox(10, 26, 10), mats.stone, s * 20, 13, GATE_Z);
    solid(s * 20, GATE_Z, 10, 10);
    add(box(11, 2, 11), mats.dark, s * 20, 26, GATE_Z);
    add(cylinder(0, 3.2, 7, 4), mats.green, s * 20, 30, GATE_Z, o => o.rotation.y = Math.PI / 4);
  }
  add(worldBox(50, 7, 8), mats.stone, 0, 23, GATE_Z);
  add(box(50, 1.5, 9), mats.gold, 0, 27, GATE_Z);
  add(box(24, 1.2, 5), mats.green, 0, 19, GATE_Z + 4.2);
  add(new THREE.PlaneGeometry(23, 4.3), signMaterial('BAB AL-MADINAH'), 0, 19, GATE_Z + 6.9, null, true);
}

export function buildCity() {
  if (SHOW_CITY) buildHotels();
  buildBabAlMadinah();
}
