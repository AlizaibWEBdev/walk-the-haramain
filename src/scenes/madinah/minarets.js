/* The 10 minarets. Shape follows reference photos: square panelled base, octagonal shaft,
 * zigzag (chevron) section, balconies with railings, arched round sections, pointed cap, gold crescent. */
import * as THREE from 'three';
import { add, addObject, box, cylinder, lambert, litTextures, canvasTexture } from '../../core/helpers.js';
import { nightLitMaterial } from '../../core/materials.js';
import { solid } from '../../core/collision.js';
import { finial } from '../shared/finial.js';
import { MINARETS } from './layout.js';

const CREAM = '#ece0c8', TRIM = '#d6c3a0', DARK = '#4e4338', LIT = '#ffcf80';

/** Pointed arch path from (x0..x1), springing at ySpring, apex at yTop, down to yBottom. */
function archPath(g, x0, x1, yTop, ySpring, yBottom) {
  g.beginPath();
  g.moveTo(x0, yBottom);
  g.lineTo(x0, ySpring);
  g.quadraticCurveTo(x0, yTop + (ySpring - yTop) * .25, (x0 + x1) / 2, yTop);
  g.quadraticCurveTo(x1, yTop + (ySpring - yTop) * .25, x1, ySpring);
  g.lineTo(x1, yBottom);
  g.closePath();
}

// square base: tall arched panels and one small window per face
const baseTex = litTextures(64, 320, (g, w, h, lit) => {
  g.fillStyle = lit ? '#000' : CREAM;
  g.fillRect(0, 0, w, h);
  if (!lit) {
    g.fillStyle = TRIM;
    g.fillRect(0, 0, 4, h);
    g.fillRect(w - 4, 0, 4, h);
    for (const y of [70, 190]) g.fillRect(0, y, w, 3);
    archPath(g, 14, 50, 210, 236, 300);
    g.fillStyle = '#e2d3b6';
    g.fill();
    g.strokeStyle = '#bfa77e';
    g.lineWidth = 2;
    g.stroke();
  }
  archPath(g, 24, 40, 100, 114, 150);
  g.fillStyle = lit ? LIT : DARK;
  g.fill();
});

// zigzag band (lit warm at night, as in the photos)
const chevronTex = litTextures(128, 128, (g, w, h, lit) => {
  g.fillStyle = lit ? '#000' : CREAM;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = lit ? '#ff9c50' : '#a8774a';
  g.lineWidth = 7;
  for (let row = 0; row < 4; row++) {
    const y = 16 + row * 32;
    g.beginPath();
    for (let x = 0; x <= w; x += 16) g.lineTo(x, y + (x / 16 % 2 ? -9 : 9));
    g.stroke();
  }
}, 4, 2);

// round sections with arched openings
const archTex = litTextures(128, 128, (g, w, h, lit) => {
  g.fillStyle = lit ? '#000' : CREAM;
  g.fillRect(0, 0, w, h);
  if (!lit) {
    archPath(g, 34, 94, 18, 40, 120);
    g.fillStyle = TRIM;
    g.fill();
  }
  archPath(g, 42, 86, 28, 46, 120);
  g.fillStyle = lit ? LIT : DARK;
  g.fill();
}, 6, 1);

// railing: thin bars with see-through gaps
const railTex = canvasTexture(64, 32, (g, w, h) => {
  g.fillStyle = '#e8dcc4';
  g.fillRect(0, 0, w, 4);
  g.fillRect(0, h - 3, w, 3);
  for (let x = 2; x < w; x += 8) g.fillRect(x, 0, 2, h);
}, 12, 1);

const baseMat = nightLitMaterial(baseTex, .6);
const chevronMat = nightLitMaterial(chevronTex, .9);
const archMat = nightLitMaterial(archTex, .9);
const plain = lambert(0xece0c8);
const trim = lambert(0xd6c3a0);
const railMat = lambert(0xffffff, { map: railTex, alphaTest: .5, side: THREE.DoubleSide });

// shared geometries
const octagon = (r, h) => cylinder(r, r, h, 8);
const squareRail = new THREE.CylinderGeometry(4.15, 4.15, 1.1, 4, 1, true);
squareRail.rotateY(Math.PI / 4);
const octRail = new THREE.CylinderGeometry(3.5, 3.5, 1, 8, 1, true);
const roundRail = new THREE.CylinderGeometry(2.8, 2.8, .9, 24, 1, true);
const cap = new THREE.LatheGeometry(
  [[1.75, 0], [1.9, .7], [1.7, 1.8], [1.15, 3.1], [.5, 4.2], [.08, 4.9], [0, 5]].map(([r, y]) => new THREE.Vector2(r, y)), 24);

/** One minaret at (x, z). `k` stretches it vertically (1 = older ~70 m, 1.49 = newer 104 m). */
function minaret(x, z, k) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.y = k;
  addObject(g);
  let y = 0;
  // stack a piece on top of the last one
  const stack = (geo, mat, h) => { g.add(add(geo, mat, 0, y + h / 2, 0)); y += h; };
  // railing standing on the balcony just added
  const rail = (geo, h) => g.add(add(geo, railMat, 0, y + h / 2, 0, null, true));

  stack(box(5, 24, 5), baseMat, 24);
  stack(box(6, .8, 6), trim, .8);
  rail(squareRail, 1.1);
  stack(octagon(2.6, 7), plain, 7);
  stack(octagon(2.6, 8), chevronMat, 8);
  stack(octagon(3.6, .8), trim, .8);           // first balcony
  rail(octRail, 1);
  stack(cylinder(2.1, 2.1, 8, 24), archMat, 8);
  stack(cylinder(2.9, 2.9, .7, 24), trim, .7);  // second balcony
  rail(roundRail, .9);
  stack(cylinder(1.6, 1.6, 5, 20), archMat, 5);
  stack(cylinder(1.9, 1.9, .4, 20), trim, .4);
  g.add(add(cap, plain, 0, y, 0));
  y += 5;

  // the finial keeps its true shape: undo the group's vertical stretch
  const top = finial(1);
  top.position.y = y - .1;
  top.scale.y /= k;
  g.add(top);

  solid(x, z, 5.4, 5.4);
}

/* ---- the two older minarets ---- */

const GREEN = '#2f7d55';
// carved square shaft: stacked panels of small pointed arches and a diamond net (the main minaret's base)
const carvedTex = litTextures(64, 256, (g, w, h, lit) => {
  g.fillStyle = lit ? '#000' : CREAM;
  g.fillRect(0, 0, w, h);
  if (!lit) {
    g.strokeStyle = '#bfa77e'; g.lineWidth = 1.5;
    for (let y = 0; y < h; y += 64) {
      g.strokeRect(5, y + 5, w - 10, 54);
      g.save(); g.beginPath(); g.rect(9, y + 30, w - 18, 26); g.clip();
      for (let k = -40; k < w + 40; k += 8) { g.beginPath(); g.moveTo(k, y + 30); g.lineTo(k + 26, y + 56); g.moveTo(k + 26, y + 30); g.lineTo(k, y + 56); g.stroke(); }
      g.restore();
    }
  }
  for (let y = 0; y < h; y += 64) {
    archPath(g, 20, 44, y + 9, y + 16, y + 28);
    g.fillStyle = lit ? LIT : DARK; g.fill();
  }
}, 1, 2);

// fluted green and cream band (the Bab as-Salam minaret's upper shaft)
const flutedTex = canvasTexture(256, 16, (g, w, h) => {
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? GREEN : '#f0e6d0'; g.fillRect(i * w / 16, 0, w / 16, h); }
}, 1, 1);

const carvedMat = nightLitMaterial(carvedTex, .5);
const flutedMat = lambert(0xffffff, { map: flutedTex });
const spireMat = lambert(0x2f7d55, { roughness: .5 });

/** Muqarnas balcony: three corbelled tiers, each a little wider, under the balcony floor. */
function muqarnas(stack, r, sides) {
  const tier = (a, b) => new THREE.CylinderGeometry(a, b, .7, sides, 1);
  for (const [a, b] of [[r * 1.08, r], [r * 1.2, r * 1.08], [r * 1.34, r * 1.2]]) {
    const geo = tier(a, b);
    if (sides === 4) geo.rotateY(Math.PI / 4);
    stack(geo, trim, .7);
  }
}

/** Al-Ra'isiyyah, the main minaret: carved square shaft with balconies, a chevron octagon and an arcaded lantern. */
function mainMinaret(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addObject(g);
  let y = 0;
  const stack = (geo, mat, h) => { g.add(add(geo, mat, 0, y + h / 2, 0)); y += h; };
  const rail = (geo, h) => g.add(add(geo, railMat, 0, y + h / 2, 0, null, true));
  stack(box(6, 3, 6), trim, 3);                    // plinth
  stack(box(5.2, 26, 5.2), carvedMat, 26);
  muqarnas(stack, 3, 4);
  stack(box(6.6, .6, 6.6), trim, .6);              // square balcony
  rail(squareRail, 1.1);
  stack(octagon(2.5, 6), carvedMat, 6);
  stack(octagon(2.5, 9), chevronMat, 9);
  muqarnas(stack, 2.55, 8);
  stack(octagon(3.6, .6), trim, .6);               // octagonal balcony
  rail(octRail, 1);
  stack(cylinder(2, 2, 7, 24), archMat, 7);
  stack(cylinder(2.8, 2.8, .6, 24), trim, .6);     // round balcony
  rail(roundRail, .9);
  // the lantern: a ring of slender columns under a small ribbed dome
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    g.add(add(cylinder(.14, .14, 3.4, 8), plain, Math.cos(a) * 1.5, y + 1.7, Math.sin(a) * 1.5));
  }
  g.add(add(cylinder(.9, .9, 3.4, 12), archMat, 0, y + 1.7, 0));
  y += 3.4;
  stack(cylinder(1.9, 1.9, .4, 20), trim, .4);
  g.add(add(new THREE.SphereGeometry(1.8, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), plain, 0, y, 0, o => o.scale.y = 1.35));
  y += 1.8 * 1.35;
  const top = finial(.8);
  top.position.y = y - .1;
  g.add(top);
  solid(x, z, 6.4, 6.4);
}

/** The Bab as-Salam minaret: plain square shaft, muqarnas balconies, a green-and-cream fluted shaft and a
 * slender green conical spire (Ottoman style). */
function salamMinaret(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addObject(g);
  let y = 0;
  const stack = (geo, mat, h) => { g.add(add(geo, mat, 0, y + h / 2, 0)); y += h; };
  const rail = (geo, h) => g.add(add(geo, railMat, 0, y + h / 2, 0, null, true));
  stack(box(5.6, 3, 5.6), trim, 3);
  stack(box(4.8, 27, 4.8), baseMat, 27);
  muqarnas(stack, 2.75, 4);
  stack(box(6.2, .6, 6.2), trim, .6);
  rail(squareRail, 1.1);
  stack(cylinder(2.1, 2.1, 12, 24), archMat, 12);
  muqarnas(stack, 2.1, 16);
  stack(cylinder(3, 3, .6, 24), trim, .6);
  rail(roundRail, .9);
  stack(cylinder(1.7, 1.7, 7, 32), flutedMat, 7);  // fluted green and cream
  stack(cylinder(2.3, 2.3, .5, 24), trim, .5);
  rail(new THREE.CylinderGeometry(2.25, 2.25, .9, 20, 1, true), .9);
  stack(cylinder(1.4, 1.4, 3, 20), archMat, 3);
  stack(cylinder(1.65, 1.65, .4, 20), trim, .4);
  g.add(add(new THREE.ConeGeometry(1.65, 11, 16), spireMat, 0, y + 5.5, 0));   // pencil spire
  y += 11;
  const top = finial(.6);
  top.position.y = y - .2;
  g.add(top);
  solid(x, z, 6, 6);
}

export function buildMinarets() {
  for (const [x, z, k, style] of MINARETS) {   // positions in layout.js
    if (style === 'main') mainMinaret(x, z);
    else if (style === 'salam') salamMinaret(x, z);
    else minaret(x, z, k);
  }
}
