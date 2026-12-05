/* Date palms: a slightly curved ringed trunk, a crown of drooping fronds with leaflets (cut-out texture),
 * and hanging clusters of dates. All palms share three instanced meshes, so hundreds are cheap. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lambert, instanced, canvasTexture, macroVariation } from '../../core/helpers.js';
import { solid } from '../../core/collision.js';

const TRUNK_H = 9, BEND = .9;

const barkTex = canvasTexture(64, 128, (g, w, h) => {
  g.fillStyle = '#80664a';
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 8) {                     // the rings left by old fronds
    g.fillStyle = '#5c4329';
    g.fillRect(0, y, w, 3);
    g.fillStyle = 'rgba(160,128,88,.6)';
    for (let x = (y / 8 % 2) * 8; x < w; x += 16) { g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x + 8, y + 8); g.lineTo(x + 16, y + 3); g.fill(); }
  }
}, 1, 6, 1);

// one frond, drawn along the canvas width: rib in the middle, leaflets slanting out, narrower at the tip
const frondTex = canvasTexture(256, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let x = 14; x < w - 6; x += 4) {
    const len = (h / 2 - 3) * Math.sin(Math.PI * Math.min(1, (x + 20) / (w + 10))) ;
    const shade = 78 + (x * 7) % 26;   // dusty olive green, as palms look in dry air
    g.strokeStyle = `rgb(${shade},${100 + (x * 13) % 30},${52 + (x * 5) % 18})`;
    g.lineWidth = 2.2;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 12, h / 2 + s * len); g.stroke(); }
  }
  g.strokeStyle = '#9b8c52';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
});

function trunkGeometry() {
  const geo = new THREE.CylinderGeometry(.3, .5, TRUNK_H, 9, 8, true);
  geo.translate(0, TRUNK_H / 2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const k = pos.getY(i) / TRUNK_H; pos.setX(i, pos.getX(i) + BEND * k * k); }
  geo.computeVertexNormals();
  return geo;
}

function crownGeometry() {
  const fronds = [];
  const N = 16;
  for (let i = 0; i < N; i++) {
    const len = i % 2 ? 4.6 : 5.4, rise = i % 2 ? .75 : .35;   // two layers: upper fronds rise more
    const f = new THREE.PlaneGeometry(len, 1.5, 10, 2);
    f.rotateX(-Math.PI / 2);
    f.translate(len / 2, 0, 0);
    const pos = f.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k) / len, z = pos.getZ(k);
      pos.setY(k, x * len * rise - x * x * 3.2 - Math.abs(z) * .35);   // up, then drooping; folded along the rib
    }
    f.rotateY(i / N * Math.PI * 2 + (i % 2) * .2);
    fronds.push(f);
  }
  const geo = mergeGeometries(fronds);
  geo.computeVertexNormals();
  return geo;
}

/** Palms at [x, z] (each one gets a random height and turn). Palms block the player. */
export function buildPalms(spots) {
  const trunks = [], crowns = [], dates = [];
  spots.forEach(([x, z], i) => {
    const s = .85 + ((i * 37) % 10) / 25, ry = (i * 2.399) % (Math.PI * 2);
    const tx = x + Math.cos(ry) * BEND * s, tz = z - Math.sin(ry) * BEND * s, top = TRUNK_H * s;
    trunks.push([x, 0, z, s, s, s, ry]);
    crowns.push([tx, top, tz, s, s, s, ry * 1.7]);
    for (let k = 0; k < 3; k++) {
      const a = ry + k * 2.1;
      dates.push([tx + Math.cos(a) * .55, top - .7, tz + Math.sin(a) * .55, 1, 1.5, 1]);
    }
    solid(x, z, 1, 1);
  });
  const bark = lambert(0xffffff, { map: barkTex, roughness: 1, bumpMap: barkTex, bumpScale: 3 });
  macroVariation(bark, { size: 5, amount: .3 });
  instanced(trunkGeometry(), bark, trunks);
  instanced(crownGeometry(), lambert(0xe9eed8, { map: frondTex, alphaTest: .45, side: THREE.DoubleSide, roughness: .7 }), crowns);
  instanced(new THREE.SphereGeometry(.38, 8, 6), lambert(0x8c5a2e, { roughness: .6 }), dates);
}
