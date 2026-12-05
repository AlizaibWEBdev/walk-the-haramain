/* Places of ziyarah around Madinah, on the wider map:
 *   Masjid Quba (south, at the end of Quba Avenue), Masjid al-Ghamamah (near the Haram),
 *   and at Uhud: the cemetery of the martyrs, Sayyid al-Shuhada Mosque (Jabal ar-Rumah is in ground.js).
 * Plus street lamps along the roads and the city blocks that line them (blocks only when SHOW_CITY is on).
 * Shapes are simplified and distances compressed; details need verification. */
import * as THREE from 'three';
import { add, box, cylinder, lambert, instanced, canvasTexture, repeated } from '../../core/helpers.js';
import { mats } from '../../core/materials.js';
import { solid } from '../../core/collision.js';
import { glowAtNight } from '../../core/timeOfDay.js';
import { photoTexture, photoDetail, LIMESTONE_PLAIN } from '../../core/photos.js';
import { buildMosque } from '../shared/mosque.js';
import { buildPalms } from '../shared/palm.js';
import { QUBA, GHAMAMAH, SHUHADA, SAYYID, AVENUE, NORTH_ROAD_END, SHOW_CITY, PLAZA, GATE_Z } from './layout.js';

// light marble paving shared by the new plazas
const paving = photoTexture('limestone.jpg', 128, 128, (g, w, h, img) => {
  g.fillStyle = '#e4e0d6';
  g.fillRect(0, 0, w, h);
  if (img) photoDetail(g, img, 0, 0, w, h, 1.3, LIMESTONE_PLAIN);
  g.strokeStyle = 'rgba(120,110,95,.45)';
  g.lineWidth = 1.5;
  g.strokeRect(0, 0, w, h);
  g.strokeRect(w / 4, h / 4, w / 2, h / 2);
});
function plaza(x, z, w, d) {
  add(box(w, .3, d), lambert(0xd2cec6, { map: repeated(paving, w / 6, d / 6) }), x, .15, z, null, true);
}

function buildQuba() {
  plaza(QUBA.x, QUBA.z, 190, 170);
  buildMosque({
    x: QUBA.x, z: QUBA.z, w: 78, d: 64, h: 13,
    wall: '#f4f1ea', trim: '#e3ddd0', glass: '#4f5a63', domeColour: 0xf7f5ef,
    domes: [[0, -13, 9, 3.5], [-23, -13, 6.5, 2.5], [23, -13, 6.5, 2.5], [-23, 12, 5.5, 2], [23, 12, 5.5, 2], [0, 12, 6, 2]],
    smallDomes: 6.5,
    minarets: [[-41, 34], [41, 34], [-41, -34], [41, -34]], minaretHeight: 46, minaretRadius: 1.9,
  });
  // palms around the plaza
  const palms = [];
  for (let k = -80; k <= 80; k += 20) palms.push([QUBA.x + k, QUBA.z - 78], [QUBA.x + k, QUBA.z + 78]);
  for (let k = -60; k <= 60; k += 20) palms.push([QUBA.x - 88, QUBA.z + k], [QUBA.x + 88, QUBA.z + k]);
  buildPalms(palms.filter(([px]) => Math.abs(px - AVENUE.x) > AVENUE.w));
}

function buildGhamamah() {
  plaza(GHAMAMAH.x, GHAMAMAH.z + 4, 40, 32);
  buildMosque({
    x: GHAMAMAH.x, z: GHAMAMAH.z, w: 22, d: 16, h: 8,
    wall: '#5d5955', trim: '#ece6da', glass: '#2b2e30', domeColour: 0xf3f0e8,
    domes: [[0, -2.5, 4.2, 1.8], [-8, 5, 1.8, .7], [-4, 5, 1.8, .7], [0, 5, 1.8, .7], [4, 5, 1.8, .7], [8, 5, 1.8, .7]],
    minarets: [[-12.5, 8.5]], minaretHeight: 24, minaretRadius: 1.1,
  });
}

function buildUhud() {
  plaza(SHUHADA.x, SHUHADA.z - 40, 260, 50);                     // visitors' square in front of the cemetery

  // the cemetery: a walled enclosure with a grille on top; visitors look in from outside
  const W = 64, D = 36, wallH = 1.4, fenceH = 2.2;
  const gravel = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#a8916f';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const v = 120 + Math.random() * 80 | 0;
      g.fillStyle = `rgb(${v},${v * .86 | 0},${v * .68 | 0})`;
      g.beginPath();   // small rounded pebbles (squares would show as squares in Ultra's sharp textures)
      g.ellipse(Math.random() * w, Math.random() * h, .7 + Math.random() * .7, .5 + Math.random() * .6, Math.random() * 3, 0, 7);
      g.fill();
    }
  }, 8, 5);
  add(box(W, .2, D), lambert(0xffffff, { map: gravel }), SHUHADA.x, .1, SHUHADA.z, null, true);
  const stones = [];                                              // simple stones, the graves are unmarked
  for (let i = 0; i < 90; i++) stones.push([SHUHADA.x + (Math.random() - .5) * (W - 6), .25, SHUHADA.z + (Math.random() - .5) * (D - 6), 1 + Math.random(), .6 + Math.random() * .5, .8 + Math.random()]);
  instanced(new THREE.DodecahedronGeometry(.3, 0), lambert(0x6d6258), stones);

  const railTex = canvasTexture(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#2f5d45';
    g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
    for (let x = 4; x < w; x += 10) g.fillRect(x, 0, 3, h);
    g.strokeStyle = '#c9a23a'; g.lineWidth = 2;
    for (let x = 9; x < w; x += 20) { g.beginPath(); g.arc(x, h / 2, 6, 0, 7); g.stroke(); }
  });
  const stone = lambert(0xffffff, { map: mats.stone.map });
  for (const [cx, cz, len, along] of [[0, D / 2, W, true], [0, -D / 2, W, true], [W / 2, 0, D, false], [-W / 2, 0, D, false]]) {
    const x = SHUHADA.x + cx, z = SHUHADA.z + cz;
    add(along ? box(len + .8, wallH, .8) : box(.8, wallH, len), stone, x, wallH / 2, z);
    const fence = new THREE.PlaneGeometry(len, fenceH);
    add(fence, lambert(0xffffff, { map: repeated(railTex, len / 2.2, 1), alphaTest: .5, side: THREE.DoubleSide }), x, wallH + fenceH / 2, z, o => o.rotation.y = along ? 0 : Math.PI / 2);
    solid(x, z, along ? len + .8 : .8, along ? .8 : len);
  }

  buildMosque({
    x: SAYYID.x, z: SAYYID.z, w: 62, d: 46, h: 12,
    wall: '#ece0c8', trim: '#d9c7a4', glass: '#4f5a63', domeColour: 0xf2ece0,
    domes: [[0, -6, 8.5, 3]], smallDomes: 7,
    minarets: [[-33, 25], [33, 25]], minaretHeight: 42, minaretRadius: 1.8,
  });
  plaza(SAYYID.x, SAYYID.z, 100, 90);
}

/** Street lamps: pole, arm and a lamp that lights up at night. */
function buildStreetLamps() {
  const spots = [];
  for (let z = PLAZA.n + 10; z <= NORTH_ROAD_END - 20; z += 48) spots.push([-12.8, z, Math.PI / 2], [12.8, z, -Math.PI / 2]);
  for (let z = AVENUE.z0 - 40; z >= AVENUE.z1 + 10; z -= 40) spots.push([AVENUE.x - AVENUE.w / 2 - 1, z, Math.PI / 2], [AVENUE.x + AVENUE.w / 2 + 1, z, -Math.PI / 2]);
  const at = (y, list = spots) => list.map(([x, z, ry]) => [x, y, z, 1, 1, 1, ry]);
  const pole = cylinder(.12, .18, 8, 8);
  pole.translate(0, 4, 0);
  const arm = box(.12, .12, 2);
  arm.translate(0, 7.9, 1);
  const lamp = box(.5, .25, .9);
  lamp.translate(0, 7.75, 1.9);
  const metal = lambert(0x4a4e52);
  const light = lambert(0xfff4d8, { emissive: 0xffd9a0, emissiveIntensity: 0 });
  glowAtNight(light, 1.4);
  instanced(pole, metal, at(0));
  instanced(arm, metal, at(0), false);
  instanced(lamp, light, at(0), false);
  spots.forEach(([x, z]) => solid(x, z, .4, .4));
}

// window rows by day; random lit windows at night (one texture per building size keeps windows square)
function blockTextures() {
  const map = canvasTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7d8f9e';
    for (let y = 8; y < h; y += 20) { g.fillRect(8, y, 16, 9); g.fillRect(40, y, 16, 9); }
  });
  const glow = canvasTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffc866';
    for (let y = 8; y < h; y += 20) { if (Math.random() < .6) g.fillRect(8, y, 16, 9); if (Math.random() < .6) g.fillRect(40, y, 16, 9); }
  });
  return { map, glow };
}

/** City blocks along the north road and Quba Avenue (instanced: a few sizes, many copies). */
function buildBlocks() {
  const sizes = [[18, 12, 18], [24, 21, 20], [16, 8, 22], [30, 30, 24]];
  const lots = sizes.map(() => []);
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const put = (x, z) => {
    const k = rand() * sizes.length | 0, [w, , d] = sizes[k];
    lots[k].push([x, z]);
    solid(x, z, w, d);
  };
  for (let z = GATE_Z + 40; z <= NORTH_ROAD_END - 90; z += 36) for (const s of [-1, 1]) {
    put(s * (36 + rand() * 8), z + rand() * 6);
    if (rand() < .7) put(s * (82 + rand() * 30), z + rand() * 10);
  }
  for (let z = AVENUE.z0 - 110; z >= AVENUE.z1 + 30; z -= 34) for (const s of [-1, 1]) {
    put(AVENUE.x + s * (30 + rand() * 6), z);
    if (rand() < .7) put(AVENUE.x + s * (75 + rand() * 30), z + rand() * 8);
  }
  const { map, glow } = blockTextures();
  const c = new THREE.Color();
  sizes.forEach(([w, h, d], k) => {
    if (!lots[k].length) return;
    const geo = box(w, h, d), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const face = i >> 2;
      if (face === 2 || face === 3) { uv.setXY(i, 0, 0); continue; }   // roofs: plain
      uv.setXY(i, uv.getX(i) * (face < 2 ? d : w) / 8, uv.getY(i) * h / 7);
    }
    geo.translate(0, h / 2, 0);
    const mat = lambert(0xffffff, { map: repeated(map, 1, 1), emissiveMap: repeated(glow, 1, 1), emissive: 0xffffff, emissiveIntensity: 0 });
    glowAtNight(mat, .8);
    const mesh = instanced(geo, mat, lots[k].map(([x, z]) => [x, 0, z]));
    lots[k].forEach((_, i) => mesh.setColorAt(i, c.setHSL(.08 + rand() * .04, .25 + rand() * .2, .7 + rand() * .2)));
  });
}

export function buildZiyarah() {
  buildQuba();
  buildGhamamah();
  buildUhud();
  buildStreetLamps();
  if (SHOW_CITY) buildBlocks();
}
