/* The Green Dome (Qubbat al-Khadra) and the white dome next to it. Shapes follow reference photos. */
import * as THREE from 'three';
import { add, addObject, box, cylinder, lambert, canvasTexture } from '../../core/helpers.js';
import { glowAtNight } from '../../core/timeOfDay.js';
import { finial } from '../shared/finial.js';
import { DOME_X, DOME_Z, ROOF_Y } from './layout.js';

const RIBS = 24;

// fine vertical lines in the grooves between the ribs
const ribTexture = canvasTexture(512, 16, (g, w, h) => {
  g.fillStyle = '#1f8a5a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#146a42';
  for (let i = 0; i < RIBS; i++) g.fillRect((i + .5) * w / RIBS - 3, 0, 6, h);
});

// green drum with a ring of arched niches
const drumTexture = canvasTexture(1024, 64, (g, w, h) => {
  g.fillStyle = '#1f8a5a';
  g.fillRect(0, 0, w, h);
  const n = 32, cw = w / n;
  for (let i = 0; i < n; i++) {
    const x = i * cw + cw * .25, x1 = x + cw * .5;
    g.beginPath();
    g.moveTo(x, h - 8);
    g.lineTo(x, 26);
    g.quadraticCurveTo(x, 10, (x + x1) / 2, 8);
    g.quadraticCurveTo(x1, 10, x1, 26);
    g.lineTo(x1, h - 8);
    g.closePath();
    g.fillStyle = '#125c39';
    g.fill();
    g.strokeStyle = '#3aa673';
    g.lineWidth = 2;
    g.stroke();
  }
  g.fillStyle = '#17784c';
  g.fillRect(0, 0, w, 4);
  g.fillRect(0, h - 5, w, 5);
});

const green = lambert(0xffffff, { map: ribTexture, emissive: 0x1a8a5a, emissiveIntensity: 0 });
const drumMat = lambert(0xffffff, { map: drumTexture, emissive: 0x1a8a5a, emissiveIntensity: 0 });
const trim = lambert(0x17784c, { emissive: 0x1a8a5a, emissiveIntensity: 0 });
glowAtNight(green, .7);
glowAtNight(drumMat, .7);
glowAtNight(trim, .7);

/** Ribbed dome: a lathe profile (soft onion with a gentle point) with a ridge on every rib. */
function ribbedDomeGeometry(radius) {
  const profile = [[1, 0], [1.03, .12], [1.02, .3], [.96, .5], [.85, .7], [.68, .88], [.48, 1.02], [.26, 1.12], [.08, 1.18], [0, 1.2]];
  const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r * radius, y * radius)), RIBS * 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const ridge = Math.pow(1 - Math.abs(Math.sin(Math.atan2(z, x) * RIBS / 2)), 3);   // 1 on a rib, 0 between
    const f = 1 + .025 * ridge;
    pos.setXYZ(i, x * f, pos.getY(i), z * f);
  }
  geo.computeVertexNormals();
  return geo;
}

// the base: cream stone with a row of round green windows (oculi) under a moulded cornice
const CREAM = '#efe4cf';
const baseTexture = canvasTexture(256, 128, (g, w, h) => {
  g.fillStyle = CREAM; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(150,120,90,.18)';                            // stone courses
  for (let y = 16; y < h; y += 16) g.fillRect(0, y, w, 1.5);
  g.fillStyle = '#d9c9ab'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 12, w, 12);
  g.fillStyle = '#1f8a5a'; g.fillRect(0, 10, w, 3);
  for (let i = 0; i < 4; i++) {
    const cx = (i + .5) * w / 4, cy = 58;
    g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fillStyle = '#d9c9ab'; g.fill();
    g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.fillStyle = '#1f7a50'; g.fill();
    g.strokeStyle = '#7fc7a0'; g.lineWidth = 1.5;                  // a little grille in each window
    g.beginPath(); g.moveTo(cx - 15, cy); g.lineTo(cx + 15, cy); g.moveTo(cx, cy - 15); g.lineTo(cx, cy + 15); g.stroke();
    g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.stroke();
  }
}, 1, 1);
const baseMat = lambert(0xffffff, { map: baseTexture });
const creamMat = lambert(0xefe4cf);

/** A square tier that narrows upwards (a stepped, slightly pyramidal base). */
function tier(w0, w1, h, mat, x, y, z) {
  const geo = new THREE.CylinderGeometry(w1 / Math.SQRT2, w0 / Math.SQRT2, h, 4, 1);
  geo.rotateY(Math.PI / 4);
  add(geo, mat, x, y + h / 2, z);
}

export function buildGreenDome() {
  const X = DOME_X, Z = DOME_Z;
  let y = ROOF_Y;

  // cream stepped base over the blessed chamber, with round green windows
  add(box(17, 5.5, 17), [baseMat, baseMat, creamMat, creamMat, baseMat, baseMat], X, y + 2.75, Z);
  y += 5.5;
  tier(17.6, 17.6, .5, creamMat, X, y, Z); y += .5;               // cornice
  tier(17, 16.6, 1.2, creamMat, X, y, Z); y += 1.2;                // sloping step
  tier(16.8, 16.8, .4, creamMat, X, y, Z); y += .4;
  tier(16.6, 16.2, 1, creamMat, X, y, Z); y += 1;                   // second step
  // corner buttresses where the square turns into the round drum
  for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) add(box(1.4, 2.2, 1.4), creamMat, X + dx * 6.6, y + 1.1, Z + dz * 6.6);

  // drum: ledge, ring of arched niches, ledge
  add(cylinder(8.4, 8.4, .5, 64), trim, X, y + .25, Z);
  y += .5;
  add(cylinder(8, 8, 3.4, 64), drumMat, X, y + 1.7, Z);
  y += 3.4;
  add(cylinder(8.25, 8.25, .4, 64), trim, X, y + .2, Z);
  y += .4;

  // the dome itself
  const radius = 7.8;
  add(ribbedDomeGeometry(radius), green, X, y, Z);
  y += radius * 1.2;

  const top = finial(1.1);
  top.position.set(X, y - .1, Z);
  addObject(top);
}

// one face of the white dome's octagonal drum: an arched lattice window with a round one above it
const octagonDrumTexture = canvasTexture(1024, 128, (g, w, h) => {
  g.fillStyle = '#f2efe8'; g.fillRect(0, 0, w, h);
  const fw = w / 8;
  for (let i = 0; i < 8; i++) {
    const x0 = i * fw;
    g.fillStyle = '#d8d2c6'; g.fillRect(x0, 0, 4, h); g.fillRect(x0 + fw - 4, 0, 4, h);   // corner pilasters
    const cx = x0 + fw / 2;
    g.beginPath(); g.moveTo(cx - 22, h - 10); g.lineTo(cx - 22, 66); g.quadraticCurveTo(cx - 22, 46, cx, 40); g.quadraticCurveTo(cx + 22, 46, cx + 22, 66); g.lineTo(cx + 22, h - 10); g.closePath();
    g.fillStyle = '#5d6168'; g.fill();
    g.save(); g.clip(); g.strokeStyle = '#f2efe8'; g.lineWidth = 2;
    for (let k = -80; k < 80; k += 8) { g.beginPath(); g.moveTo(cx + k, 40); g.lineTo(cx + k + 80, h); g.moveTo(cx + k + 80, 40); g.lineTo(cx + k, h); g.stroke(); }
    g.restore();
    g.beginPath(); g.arc(cx, 20, 11, 0, 7); g.fillStyle = '#5d6168'; g.fill();
    g.strokeStyle = '#f2efe8'; g.lineWidth = 2; g.beginPath(); g.arc(cx, 20, 5, 0, 7); g.stroke();
  }
  g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 6, w, 6);
}, 1, 1);

/** The smaller white dome just west of the Green Dome (position approximate, from photos). */
export const WHITE_DOME_X = DOME_X + 16;

export function buildWhiteDome() {
  const X = WHITE_DOME_X, Z = DOME_Z;
  const white = lambert(0xf1f4f6);
  const ribs = lambert(0xffffff, {
    map: canvasTexture(256, 16, (g, w, h) => {
      g.fillStyle = '#f1f4f6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#d6dde3';
      for (let i = 0; i < 20; i++) g.fillRect(i * w / 20, 0, 2, h);
    }),
  });
  const drum = lambert(0xffffff, { map: octagonDrumTexture });
  add(box(11, 2.4, 11), creamMat, X, ROOF_Y + 1.2, Z);
  const oct = new THREE.CylinderGeometry(5.9, 5.9, 5, 8, 1);
  oct.rotateY(Math.PI / 8);
  add(oct, drum, X, ROOF_Y + 2.4 + 2.5, Z);                        // octagonal drum
  add(cylinder(6.2, 6.2, .45, 8), white, X, ROOF_Y + 7.6, Z, o => o.rotation.y = Math.PI / 8);
  add(new THREE.SphereGeometry(5.4, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), ribs, X, ROOF_Y + 7.8, Z, o => o.scale.y = 1.1);
  const top = finial(.6);
  top.position.set(X, ROOF_Y + 7.8 + 5.9, Z);
  addObject(top);
}
