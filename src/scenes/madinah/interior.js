/* Inside Masjid an-Nabawi (from reference photos): white marble columns with gold capitals,
 * arches of alternating black and cream stone, a carved coffered ceiling, gold ring chandeliers,
 * red prayer carpets, the green-and-gold grille of the blessed chamber, the Rawdah and the minbar.
 * The layout is simplified; positions of the Rawdah, minbar and mihrab are approximate (needs verification). */
import * as THREE from 'three';
import { add, addObject, box, cylinder, instanced, canvasTexture, repeated, dummy, macroVariation } from '../../core/helpers.js';
import { standingBody, standingSkin, seatedBody, seatedSkin, capGeometry, drapeGeometry, clothingColour, headColour, headwear, STANDING_HEAD, SEATED_HEAD } from '../shared/people.js';
import { mats } from '../../core/materials.js';
import { solid, ceiling } from '../../core/collision.js';
import { onTimeOfDay } from '../../core/timeOfDay.js';
import { onQuality } from '../../core/quality.js';
import { photoTexture, photoDetail, LIMESTONE_PLAIN } from '../../core/photos.js';
import { finial } from '../shared/finial.js';
import { rugTexture, RED, GREEN, RUG_W, RUG_D } from './rugs.js';
import { COURTYARDS, inCourtyard, nearMinaret, nearDoorway, inMosque, SLIDING_DOMES, SLIDING_DOME_R, ROOF_Y, OLD_X, WING_S, WALL_X, WALL_S, WALL_N } from './layout.js';
import { reflectsSky } from '../../core/sky.js';
import { FLOOR, CEIL, BAY, IN_X, IN_Z0, IN_Z1, HALL_CZ, HALL_D, COL_X, COL_Z0, COL_Z1, CHAMBER, RAWDAH, MINBAR, BARRIER, OPENINGS, inChamber, indoor, isTaken, inside, giltInside } from './hall.js';
import { buildFurnishings } from './furnishings.js';

const PANEL_BOTTOM = 8.8, PANEL_H = CEIL - PANEL_BOTTOM;

/* ---------- textures ---------- */

const marbleTex = photoTexture('limestone.jpg', 64, 256, (g, w, h, img) => {
  g.fillStyle = '#ebeae6';
  g.fillRect(0, 0, w, h);
  if (img) { photoDetail(g, img, 0, 0, w, h / 2, 1.3, LIMESTONE_PLAIN); photoDetail(g, img, 0, h / 2, w, h / 2, 1.3, LIMESTONE_PLAIN); return; }
  g.strokeStyle = 'rgba(120,120,128,.25)';
  g.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    g.moveTo(Math.random() * w, 0);
    g.bezierCurveTo(Math.random() * w, h * .3, Math.random() * w, h * .7, Math.random() * w, h);
    g.stroke();
  }
}, 2, 1, 2);

const goldCarvedTex = canvasTexture(64, 64, (g, w, h) => {
  g.fillStyle = '#c9a23a';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#8f6f1f';
  g.lineWidth = 2;
  for (const [cx, cy] of [[16, 20], [48, 20], [32, 46]]) {
    g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.stroke();
    g.beginPath(); g.arc(cx, cy, 3, 0, 7); g.stroke();
  }
  g.strokeRect(2, 2, w - 4, h - 4);
});

const impostTex = canvasTexture(64, 32, (g, w, h) => {
  g.fillStyle = '#55565b';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#6c6d73';
  for (const cx of [16, 48]) {
    g.save();
    g.translate(cx, h / 2);
    g.fillRect(-7, -7, 14, 14);
    g.rotate(Math.PI / 4);
    g.fillRect(-7, -7, 14, 14);
    g.restore();
  }
});

// one arch panel (8 wide, from the capitals up to the ceiling); the opening is transparent
const archTex = canvasTexture(256, 356, (g, w, h) => {
  const DARK = '#2a2a2e', LIGHT = '#efe6d4', SPRING = 236;
  g.fillStyle = '#e4d6bd';                                    // carved spandrel
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(140,110,70,.35)';
  g.lineWidth = 2;
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    g.beginPath(); g.arc(w / 2 + s * (72 + i * 6), 60 + i * 12, 14 + i * 3, 0, Math.PI * 1.5); g.stroke();
  }
  for (const cx of [46, w - 46]) {                            // round medallions
    g.beginPath(); g.arc(cx, 66, 17, 0, 7);
    g.fillStyle = '#f6efdc'; g.fill();
    g.strokeStyle = '#c9a23a'; g.lineWidth = 3; g.stroke();
  }
  g.fillStyle = '#d6c6a6';                                    // sawtooth frieze under the ceiling
  g.fillRect(0, 0, w, 28);
  g.fillStyle = '#b29c74';
  for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 28); g.lineTo(x + 8, 8); g.lineTo(x + 16, 28); g.fill(); }
  for (let y = 28, i = 0; y < h; y += 22, i++) {              // striped piers above the columns
    g.fillStyle = i % 2 ? DARK : LIGHT;
    g.fillRect(0, y, 24, 22);
    g.fillRect(w - 24, y, 24, 22);
  }
  const arch = (x0, x1, top) => {
    g.beginPath();
    g.moveTo(x0, h); g.lineTo(x0, SPRING);
    g.quadraticCurveTo(x0, top + 18, w / 2, top);
    g.quadraticCurveTo(x1, top + 18, x1, SPRING);
    g.lineTo(x1, h);
    g.closePath();
  };
  g.save();                                                   // voussoirs: alternating wedges around the arch
  arch(24, w - 24, 46);
  g.clip();
  const N = 13;
  for (let i = 0; i < N; i++) {
    const a0 = Math.PI + i * Math.PI / N;
    g.beginPath(); g.moveTo(w / 2, SPRING); g.arc(w / 2, SPRING, 400, a0, a0 + Math.PI / N); g.closePath();
    g.fillStyle = i % 2 ? DARK : LIGHT;
    g.fill();
  }
  for (let y = SPRING, i = 0; y < h; y += 22, i++) { g.fillStyle = i % 2 ? LIGHT : DARK; g.fillRect(0, y, w, 22); }
  g.restore();
  g.globalCompositeOperation = 'destination-out';             // cut out the opening
  arch(56, w - 56, 84);
  g.fill();
  g.globalCompositeOperation = 'source-over';
});

// one ceiling bay: beams with sawtooth edges, 3 × 3 coffers with stars and a central rosette
const ceilingTex = canvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#e8e2d5';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#d9d0bf';
  g.fillRect(0, 0, w, 20); g.fillRect(0, h - 20, w, 20); g.fillRect(0, 0, 20, h); g.fillRect(w - 20, 0, 20, h);
  g.fillStyle = '#bdb19a';
  const tri = (ax, ay, bx, by, cx, cy) => { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.fill(); };
  for (let x = 20; x < w - 20; x += 12) { tri(x, 20, x + 6, 30, x + 12, 20); tri(x, h - 20, x + 6, h - 30, x + 12, h - 20); }
  for (let y = 20; y < h - 20; y += 12) { tri(20, y, 30, y + 6, 20, y + 12); tri(w - 20, y, w - 30, y + 6, w - 20, y + 12); }
  const cs = (w - 60) / 3;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const x = 30 + i * cs, y = 30 + j * cs, cx = x + cs / 2, cy = y + cs / 2;
    g.fillStyle = '#cfc6b4'; g.fillRect(x + 3, y + 3, cs - 6, cs - 6);
    g.fillStyle = '#ddd5c6'; g.fillRect(x + 10, y + 10, cs - 20, cs - 20);
    g.save();
    g.translate(cx, cy);
    if (i === 1 && j === 1) {                                 // rosette
      g.fillStyle = '#f4f0e8'; g.strokeStyle = '#b9ae98'; g.lineWidth = 1.5;
      for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, -11, 6, 11, 0, 0, 7); g.fill(); g.stroke(); }
    } else {                                                  // eight-pointed star
      g.fillStyle = '#5f6d7a';
      g.fillRect(-11, -11, 22, 22); g.rotate(Math.PI / 4); g.fillRect(-11, -11, 22, 22);
      g.fillStyle = '#ddd5c6'; g.fillRect(-5, -5, 10, 10);
    }
    g.restore();
  }
  g.fillStyle = '#64707c';                                    // diamonds where the beams cross
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) { g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 14, y); g.lineTo(x, y + 14); g.lineTo(x - 14, y); g.fill(); }
}, 1, 1, 1);

// the chamber's brass grille, painted green and gold. On the qibla (south) side, al-Muwajaha: a gilded
// grille with three round openings, the largest in front of the Prophet ﷺ, then Abu Bakr, then Umar
// (may Allah be pleased with them), from west to east.
function grilleTexture(front) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = front ? '#6b5418' : '#123d2a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#b8963a';                                        // top band with green medallions
    g.fillRect(0, 0, w, 34);
    g.fillStyle = '#174f36';
    for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x, 17, 9, 0, 7); g.fill(); }
    g.fillStyle = '#e8cf7a';
    for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x, 17, 3, 0, 7); g.fill(); }
    g.fillStyle = '#0e2f20'; g.fillRect(0, h - 26, w, 26);
    g.fillStyle = '#b8963a'; g.fillRect(0, h - 29, w, 3);
    const pw = w / 4;
    for (let i = 0; i < 4; i++) {
      const x0 = i * pw + 6, y0 = 42, pwid = pw - 12, phei = h - 76;
      g.fillStyle = front ? '#14301f' : '#0b2619';
      g.fillRect(x0, y0, pwid, phei);
      g.save();
      g.beginPath(); g.rect(x0, y0, pwid, phei); g.clip();
      g.strokeStyle = front ? '#e0bf5c' : '#c9a23a'; g.lineWidth = front ? 2.4 : 2;
      for (let k = -h; k < w + h; k += 10) {
        g.beginPath(); g.moveTo(k, y0); g.lineTo(k + h, y0 + h); g.stroke();
        g.beginPath(); g.moveTo(k, y0 + h); g.lineTo(k + h, y0); g.stroke();
      }
      g.restore();
      g.strokeStyle = front ? '#c9a23a' : '#1f6b47'; g.lineWidth = 6; g.strokeRect(x0, y0, pwid, phei);
    }
    if (front) {
      // u runs from west (left) to east on this face
      // at about eye height (the chamber is 9 units tall, so y = 186 of 256 is ≈ 2.9 above the floor)
      [[64, 17], [128, 11], [192, 11]].forEach(([x, r]) => {
        g.beginPath(); g.arc(x, 186, r + 7, 0, 7); g.fillStyle = '#f1d27a'; g.fill();      // gilded ring
        g.beginPath(); g.arc(x, 186, r + 3, 0, 7); g.fillStyle = '#9c7a26'; g.fill();
        g.beginPath(); g.arc(x, 186, r, 0, 7); g.fillStyle = '#040a07'; g.fill();          // opening
      });
    }
  }, 1, 1, 0, 2);
}

const mihrabTex = canvasTexture(128, 224, (g, w, h) => {
  g.fillStyle = '#c9a23a'; g.fillRect(0, 0, w, h);            // gold frame
  g.fillStyle = '#efe8da'; g.fillRect(8, 8, w - 16, h - 16);  // marble surround
  g.fillStyle = '#1d5e3e'; g.fillRect(14, 14, w - 28, 22);    // decorative band
  g.strokeStyle = '#d4b25a'; g.lineWidth = 1.5;
  g.beginPath();
  for (let x = 16; x <= w - 16; x += 2) g.lineTo(x, 25 + Math.sin(x * .45) * 5);
  g.stroke();
  const niche = () => {
    g.beginPath();
    g.moveTo(28, h - 14); g.lineTo(28, 96);
    g.quadraticCurveTo(28, 56, w / 2, 48);
    g.quadraticCurveTo(w - 28, 56, w - 28, 96);
    g.lineTo(w - 28, h - 14);
    g.closePath();
  };
  niche();
  g.fillStyle = '#2a5a44'; g.fill();
  g.strokeStyle = '#c9a23a'; g.lineWidth = 4; g.stroke();
  g.save();
  niche(); g.clip();
  g.strokeStyle = 'rgba(212,178,90,.8)'; g.lineWidth = 1.5;     // muqarnas: rows of little arches
  for (let row = 0; row < 3; row++) for (let x = 28; x < w - 28; x += 12) {
    g.beginPath(); g.arc(x + 6, 70 + row * 12, 6, Math.PI, 0); g.stroke();
  }
  g.restore();
});

/* ---------- building ---------- */

/** Columns in the first row behind a doorway would block the way in, so they are left out. */
const inDoorway = (x, z) => nearDoorway(x, z, 6, 7);
/** Columns stand 5–6 m inside the outer walls (the outline has notches at the south-west and south-east). */
const inHall = (x, z) => inMosque(x, z, 4.5);

function buildColumnsAndArches() {
  const columns = [];
  for (let x = -COL_X; x <= COL_X; x += BAY) for (let z = COL_Z0; z <= COL_Z1; z += BAY) {
    if (inHall(x, z) && !inChamber(x, z, .5) && !inDoorway(x, z) && !inCourtyard(x, z) && !nearMinaret(x, z, 1)) columns.push([x, z]);
  }
  const at = y => columns.map(([x, z]) => [x, y, z]);   // indoors, under the roof's shadow: no sun shadows needed
  const capital = new THREE.CylinderGeometry(1.05, .72, 1.3, 4);
  capital.rotateY(Math.PI / 4);
  instanced(box(1.6, .7, 1.6), inside(0xd9d7d2), at(FLOOR + .35), false);                            // base
  instanced(cylinder(.6, .6, 5.6, 16), indoor(marbleTex, .2), at(FLOOR + 3.5), false);               // marble shaft
  instanced(capital, inside(0xffffff, { map: goldCarvedTex, emissive: 0x5a4410, emissiveIntensity: .5 }), at(7.35), false);  // gold capital
  instanced(box(1.7, .8, 1.7), inside(0xffffff, { map: impostTex }), at(8.4), false);               // dark impost block
  columns.forEach(([x, z]) => solid(x, z, 1.6, 1.6));

  // arches between neighbouring columns, both directions
  const arches = [], y = PANEL_BOTTOM + PANEL_H / 2;
  for (let x = -COL_X; x < COL_X; x += BAY) for (let z = COL_Z0; z <= COL_Z1; z += BAY) if (inHall(x + BAY / 2, z) && !inChamber(x + BAY / 2, z) && !inCourtyard(x + BAY / 2, z) && !nearMinaret(x + BAY / 2, z, 2)) arches.push([x + BAY / 2, y, z]);
  for (let x = -COL_X; x <= COL_X; x += BAY) for (let z = COL_Z0; z < COL_Z1; z += BAY) if (inHall(x, z + BAY / 2) && !inChamber(x, z + BAY / 2) && !inCourtyard(x, z + BAY / 2) && !nearMinaret(x, z + BAY / 2, 2)) arches.push([x, y, z + BAY / 2, 1, 1, 1, Math.PI / 2]);
  instanced(new THREE.PlaneGeometry(BAY, PANEL_H), indoor(archTex, .22, { alphaTest: .5, side: THREE.DoubleSide }), arches, false);
  return columns.length;
}

function buildCeilingAndFloor() {
  // ceiling: one coffered bay per 8 × 8, lined up with the columns
  const ceil = repeated(ceilingTex, 2 * IN_X / BAY, HALL_D / BAY);
  const frac = v => ((v / BAY) % 1 + 1) % 1;                     // line the coffers up with the columns
  ceil.offset.set(frac(-IN_X), frac(IN_Z0));
  add(new THREE.PlaneGeometry(2 * IN_X, HALL_D), indoor(ceil, .3, { alphaMap: ceilingOpenings(), alphaTest: .5 }), 0, CEIL, HALL_CZ, o => o.rotation.x = Math.PI / 2, true);
  for (const [x0, x1, z0, z1] of COURTYARDS) ceiling((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, Infinity);   // open sky
  ceiling(0, (WALL_S + WING_S) / 2, 2 * OLD_X, WING_S - WALL_S, CEIL);        // the Ottoman-era hall
  ceiling(0, (WING_S + WALL_N) / 2, 2 * WALL_X, WALL_N - WING_S, CEIL);       // the King Fahd expansion

  // red prayer carpets in rows facing the qibla, and the green carpet of the Rawdah
  const floor = (tex, w, d, x, z, y) =>
    add(new THREE.PlaneGeometry(w, d), indoor(repeated(tex, w / RUG_W, d / RUG_D), .15), x, y, z, o => o.rotation.x = -Math.PI / 2, true);
  const red = rugTexture(RED), wingS = WING_S + 1.2;
  floor(red, 2 * (OLD_X - 1.2), wingS - IN_Z0, 0, (IN_Z0 + wingS) / 2, .52);
  floor(red, 2 * IN_X, IN_Z1 - wingS, 0, (IN_Z1 + wingS) / 2, .52);
  const rw = RAWDAH.x1 - RAWDAH.x0, rd = RAWDAH.z1 - RAWDAH.z0;
  floor(rugTexture(GREEN), rw, rd, RAWDAH.x0 + rw / 2, RAWDAH.z0 + rd / 2, .55);

  // courtyards: polished white marble with a dark geometric inlay, reflecting the sky
  const marble = new THREE.MeshStandardMaterial({ map: courtyardMarble, color: 0xfff7ea, roughness: .55, metalness: 0, envMapIntensity: .5 });
  reflectsSky(marble);
  for (const [x0, x1, z0, z1] of COURTYARDS) {
    const w = x1 - x0, d = z1 - z0;
    add(new THREE.PlaneGeometry(w, d), marble, (x0 + x1) / 2, .56, (z0 + z1) / 2, o => {
      o.rotation.x = -Math.PI / 2;
      o.material = marble.clone();
      o.material.map = repeated(courtyardMarble, w / 8, d / 8);
      macroVariation(o.material, { size: 8, amount: .14, dust: .3 });
      reflectsSky(o.material);
    }, true);
  }
}

/** White where the ceiling is, black where it opens: the courtyards and the bays under the sliding domes. */
function ceilingOpenings() {
  const PX = 4;   // pixels per unit
  return canvasTexture(2 * IN_X * PX, HALL_D * PX, (g, w, h) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#000';
    const cx = x => (x + IN_X) * PX, cy = z => (IN_Z1 - z) * PX;  // canvas top = north
    for (const [x0, x1, z0, z1] of COURTYARDS) g.fillRect(cx(x0), cy(z1), (x1 - x0) * PX, (z1 - z0) * PX);
    for (const s of [-1, 1]) {                                     // outside: the corners beside the old hall
      const x0 = s > 0 ? OLD_X - 1.2 : -IN_X, x1 = s > 0 ? IN_X : 1.2 - OLD_X;
      g.fillRect(cx(x0), cy(WING_S + 1.2), (x1 - x0) * PX, (WING_S + 1.2 - IN_Z0) * PX);
    }
    for (const [x, z] of SLIDING_DOMES) { g.beginPath(); g.arc(cx(x), cy(z), SLIDING_DOME_R * PX, 0, 7); g.fill(); }
  }, 1, 1, 0, 1, false);   // a mask: Ultra's extra detail would only cost memory
}

/* Seen from inside, each sliding dome is a painted dome (a sixteen-point star of brown, gold and turquoise)
 * over a ring of small arched windows. */
const domeStarTex = canvasTexture(512, 160, (g, w, h) => {      // u = around the dome, v = from the top down
  g.fillStyle = '#d6b88f'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2f9a9a'; g.fillRect(0, 0, w, 10);            // turquoise centre
  g.fillStyle = '#f2e3c4'; g.fillRect(0, 10, w, 6);
  const n = 16, pw = w / n;
  for (let i = 0; i < n; i++) {
    const x = i * pw;
    g.beginPath();                                              // star point
    g.moveTo(x + pw / 2, 16); g.lineTo(x + pw, 70); g.lineTo(x + pw / 2, 120); g.lineTo(x, 70); g.closePath();
    g.fillStyle = '#8a4a2e'; g.fill();
    g.strokeStyle = '#ecd08e'; g.lineWidth = 2.5; g.stroke();
    g.beginPath(); g.moveTo(x + pw / 2, 40); g.lineTo(x + pw * .7, 70); g.lineTo(x + pw / 2, 98); g.lineTo(x + pw * .3, 70); g.closePath();
    g.fillStyle = '#c9a463'; g.fill();
    g.fillStyle = '#35a7a7';                                    // turquoise accents
    g.beginPath(); g.moveTo(x + pw / 2, 24); g.lineTo(x + pw * .56, 34); g.lineTo(x + pw / 2, 44); g.lineTo(x + pw * .44, 34); g.fill();
  }
  g.fillStyle = '#6e2a20'; g.fillRect(0, 128, w, 26);          // band of scrolls near the rim
  g.strokeStyle = '#e0bf6a'; g.lineWidth = 2;
  g.beginPath();
  for (let x = 0; x <= w; x += 2) g.lineTo(x, 141 + Math.sin(x * .2) * 7);
  g.stroke();
  g.fillStyle = '#c9a23a'; g.fillRect(0, 126, w, 2); g.fillRect(0, 154, w, 3);
}, 1, 1, 0, 2);

const clerestoryTex = canvasTexture(512, 64, (g, w, h) => {      // around the drum: 16 small arched windows
  g.fillStyle = '#efe8dc'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) {
    const x = i * 32 + 9;
    g.beginPath(); g.moveTo(x, 54); g.lineTo(x, 24); g.quadraticCurveTo(x, 12, x + 7, 10); g.quadraticCurveTo(x + 14, 12, x + 14, 24); g.lineTo(x + 14, 54); g.closePath();
    g.fillStyle = '#fffaf0'; g.fill();
    g.strokeStyle = '#b9ae98'; g.lineWidth = 1.5; g.stroke();
  }
  g.fillStyle = '#1f6b47'; g.fillRect(0, h - 6, w, 3);
  g.fillStyle = '#c9a23a'; g.fillRect(0, 0, w, 3);
}, 1, 1, 0, 2);

const courtyardMarble = photoTexture('limestone.jpg', 256, 256, (g, w, h, img) => {
  g.fillStyle = '#e9e6df'; g.fillRect(0, 0, w, h);
  if (img) photoDetail(g, img, 0, 0, w, h, 1.2, LIMESTONE_PLAIN);
  g.strokeStyle = '#4b4a52'; g.lineWidth = 3;                   // dark inlay: a square, a diamond and a star
  g.strokeRect(6, 6, w - 12, h - 12);
  g.beginPath(); g.moveTo(w / 2, 30); g.lineTo(w - 30, h / 2); g.lineTo(w / 2, h - 30); g.lineTo(30, h / 2); g.closePath(); g.stroke();
  g.save(); g.translate(w / 2, h / 2);
  for (let k = 0; k < 2; k++) { g.rotate(Math.PI / 4); g.strokeRect(-28, -28, 56, 56); }
  g.restore();
  g.fillStyle = '#9a7a3a'; g.beginPath(); g.arc(w / 2, h / 2, 8, 0, 7); g.fill();
});

function buildDomeInteriors() {
  const r = SLIDING_DOME_R, top = ROOF_Y + 1.4;   // inside the gold drum and the cream dome on the roof
  const at = y => SLIDING_DOMES.map(([x, z]) => [x, y, z]);
  const drum = new THREE.CylinderGeometry(r, r, top - CEIL, 32, 1, true);
  instanced(drum, indoor(clerestoryTex, .55, { side: THREE.BackSide }), at((top + CEIL) / 2), false);
  instanced(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), indoor(domeStarTex, .4, { side: THREE.BackSide }), at(top), false);
  // a gold ring where the dome meets the ceiling
  const ring = new THREE.TorusGeometry(r, .12, 8, 40);
  ring.rotateX(Math.PI / 2);
  instanced(ring, giltInside, at(CEIL - .05), false);
}

function buildChandeliers() {
  const spots = [];
  for (let x = -132; x <= 132; x += 24) for (let z = -20; z <= WALL_N - 25; z += 24) {
    if (inMosque(x, z, 6) && !inChamber(x, z) && !inCourtyard(x, z, 3) && !SLIDING_DOMES.some(([dx, dz]) => Math.hypot(x - dx, z - dz) < 8)) spots.push([x, z]);
  }
  const ringY = 14.2, at = (y, list = spots) => list.map(([x, z]) => [x, y, z]);
  const bigRing = new THREE.TorusGeometry(2.4, .12, 5, 32);
  bigRing.rotateX(Math.PI / 2);
  const smallRing = new THREE.TorusGeometry(1.2, .09, 5, 20);
  smallRing.rotateX(Math.PI / 2);
  const gold = inside(0xd4a62a, { emissive: 0x6a5010, emissiveIntensity: .6 });
  instanced(bigRing, gold, at(ringY), false);
  instanced(smallRing, gold, at(ringY - .5), false);
  instanced(cylinder(.05, .05, CEIL - ringY), gold, at((CEIL + ringY) / 2), false);
  instanced(new THREE.ConeGeometry(.45, .8, 12), gold, at(ringY + 1.45), false);

  const lamps = [];
  spots.forEach(([x, z]) => {
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; lamps.push([x + Math.cos(a) * 2.4, ringY + .3, z + Math.sin(a) * 2.4]); }
    for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * Math.PI * 2; lamps.push([x + Math.cos(a) * 1.2, ringY - .25, z + Math.sin(a) * 1.2]); }
  });
  const lampMat = inside(0xfff6e0, { emissive: 0xfff0cc, emissiveIntensity: .9 });
  instanced(cylinder(.14, .11, .45, 8), lampMat, lamps, false);
  instanced(cylinder(.35, .35, 1.3, 12), lampMat, at(ringY + .4), false);

  // soft glow around each chandelier (always on indoors, stronger at night)
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(spots.flatMap(([x, z]) => [x, ringY, z]), 3));
  const glow = new THREE.PointsMaterial({
    map: canvasTexture(64, 64, g => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,236,190,.9)');
      r.addColorStop(.4, 'rgba(255,220,150,.3)');
      r.addColorStop(1, 'rgba(255,210,140,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    }),
    size: 16, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .35,
  });
  addObject(new THREE.Points(geo, glow));
  onTimeOfDay(t => glow.opacity = .35 + .4 * t.nightLights);
}

function buildChamber() {
  const side = indoor(grilleTexture(false), .25), front = indoor(grilleTexture(true), .3), top = inside(0x174f36);
  // box faces: +x, -x, +y, -y, +z, -z (south / qibla side = -z)
  add(box(CHAMBER.size, 9, CHAMBER.size), [side, side, top, top, side, front], CHAMBER.x, FLOOR + 4.5, CHAMBER.z);
  solid(CHAMBER.x, CHAMBER.z, CHAMBER.size + .4, CHAMBER.size + .4);

  // brass barrier all around: posts with two rails. Its collision box keeps visitors (and the camera) out.
  const { x0, x1, z0, z1 } = BARRIER, posts = [], brass = inside(0xc9a33e, { emissive: 0x4a3810, emissiveIntensity: .5 });
  const run = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 2.2);
    for (let i = 0; i <= n; i++) posts.push([ax + (bx - ax) * i / n, FLOOR + .6, az + (bz - az) * i / n]);
    for (const y of [1.15, .55]) add(box(bx === ax ? .09 : len, .09, bx === ax ? len : .09), brass, (ax + bx) / 2, FLOOR + y, (az + bz) / 2, null, true);
  };
  run(x0, z0, x1, z0); run(x0, z1, x1, z1); run(x0, z0, x0, z1); run(x1, z0, x1, z1);
  instanced(cylinder(.07, .07, 1.2, 8), brass, posts, false);
  instanced(new THREE.SphereGeometry(.12, 10, 8), brass, posts.map(p => [p[0], FLOOR + 1.25, p[2]]), false);
  instanced(cylinder(.22, .26, .1, 12), brass, posts.map(p => [p[0], FLOOR + .05, p[2]]), false);
  solid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0);

  // guards standing between the barrier and al-Muwajaha, beside the openings (never in front of them)
  const guards = [OPENINGS[0] + 2.6, (OPENINGS[1] + OPENINGS[2]) / 2, OPENINGS[2] - 2.6].map(x => [x, 0, (z0 + CHAMBER.z - CHAMBER.size / 2) / 2]);
  const at = guards.map(g => [g[0], FLOOR, g[2], 1, 1, 1, Math.PI]);
  instanced(standingBody(12), inside(0x6f6748), at);   // uniform
  instanced(standingSkin(10), mats.skin, at);
  instanced(cylinder(.105, .1, .07, 12), inside(0x2f2c26), guards.map(g => [g[0], FLOOR + STANDING_HEAD + .08, g[2]]));   // beret-like cap
}

function buildMinbar() {
  const { x, z } = MINBAR, marble = inside(0xf2eee6);
  // stairs rise from the door at the north end to the seat under the canopy at the south end
  for (let i = 0; i < 8; i++) add(box(1.6, (i + 1) * .5, .6), marble, x, FLOOR + (i + 1) * .25, z + 2.4 - i * .6);
  add(box(1.6, 4.4, 1.2), marble, x, FLOOR + 2.2, z - 2.8);
  for (const sx of [-.7, .7]) for (const sz of [-.5, .5]) add(cylinder(.07, .07, 2.6, 8), giltInside, x + sx, FLOOR + 5.7, z - 2.8 + sz);
  add(new THREE.ConeGeometry(1.15, 2.8, 8), giltInside, x, FLOOR + 8.4, z - 2.8);
  const top = finial(.35);
  top.position.set(x, FLOOR + 9.75, z - 2.8);
  addObject(top);
  for (const sx of [-.75, .75]) add(box(.25, 3.4, .25), marble, x + sx, FLOOR + 1.7, z + 2.9);   // door posts
  add(box(1.75, .5, .35), giltInside, x, FLOOR + 3.6, z + 2.9);
  solid(x, z, 1.8, 6.4);
}

function buildMihrab() {
  add(new THREE.PlaneGeometry(4.5, 8), indoor(mihrabTex, .3), -27, FLOOR + 4, IN_Z0 + .05, null, true);
}

/** Worshippers sitting on the carpets, facing the qibla. How many depends on the graphics setting. */
function buildWorshippers() {
  const people = [];
  for (let tries = 0; people.length < 300 && tries < 15000; tries++) {
    const x = (Math.random() * 2 - 1) * (IN_X - 2), z = IN_Z0 + 2 + Math.random() * (HALL_D - 4);
    const dx = Math.abs(x - Math.round(x / BAY) * BAY), dz = Math.abs(z - Math.round(z / BAY) * BAY);
    if (dx < 1.7 && dz < 1.7) continue;                                            // a column
    if (people.some(q => Math.abs(q.x - x) < 1.5 && Math.abs(q.z - z) < 1.5)) continue;   // room to sit
    if (inChamber(x, z, 3)) continue;                                              // keep the grille clear
    if (Math.abs(x - MINBAR.x) < 2 && Math.abs(z - MINBAR.z) < 4.5) continue;
    if (z < -36) continue;                                                         // visitors' path along the qibla wall
    if (inCourtyard(x, z, 1.5) || nearMinaret(x, z, 1.5)) continue;
    if (x > BARRIER.x0 - 1 && x < BARRIER.x1 + 1 && z > BARRIER.z0 - 1 && z < BARRIER.z1 + 1) continue;
    if (isTaken(x, z, .6)) continue;                                               // furniture
    if (!inMosque(x, z, 2.5) || nearDoorway(x, z, 5, 11)) continue;              // inside, and the doorways kept free
    const colour = clothingColour();
    people.push({ x, z, colour, head: headColour(colour), turn: (Math.random() - .5) * .3 });
  }
  // each part in one colour, so all of them share a few draw calls; nobody wears anything = zero-size cap
  const part = (geo, mat) => {
    const m = new THREE.InstancedMesh(geo, mat, people.length);
    m.frustumCulled = false;
    m.userData.dynamic = true;   // how many sit depends on the graphics setting
    addObject(m);
    return m;
  };
  const bodies = part(seatedBody(10), inside(0xffffff, { roughness: .97 }));
  const skins = part(seatedSkin(8), inside(0xffffff, { roughness: .6 }));
  const caps = part(capGeometry(SEATED_HEAD), inside(0xffffff, { roughness: .95 }));
  const drapes = part(drapeGeometry(SEATED_HEAD), inside(0xffffff, { roughness: .95, side: THREE.DoubleSide }));
  const c = new THREE.Color(), hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  people.forEach((p, i) => {
    // facing the qibla (south, -z), each turned very slightly
    dummy.position.set(p.x, FLOOR + .13, p.z);
    dummy.rotation.set(0, Math.PI + p.turn, 0);
    dummy.scale.setScalar(.95 + Math.random() * .1);
    dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);
    skins.setMatrixAt(i, dummy.matrix);
    bodies.setColorAt(i, c.set(p.colour));
    skins.setColorAt(i, c.set(p.head));
    const wear = headwear(p.colour);
    caps.setMatrixAt(i, wear.kind === 'cap' ? dummy.matrix : hidden);
    drapes.setMatrixAt(i, wear.kind === 'drape' ? dummy.matrix : hidden);
    caps.setColorAt(i, c.set(wear.colour ?? 0xffffff));
    drapes.setColorAt(i, c.set(wear.colour ?? 0xffffff));
    p.solid = solid(p.x, p.z, 1.2, 1.2);
  });
  onQuality(q => {
    const n = Math.min(people.length, q.crowd);
    bodies.count = skins.count = caps.count = drapes.count = n;
    people.forEach((p, i) => p.solid.enabled = i < n);
  });
}

export function buildInterior() {
  const columns = buildColumnsAndArches();
  buildCeilingAndFloor();
  buildDomeInteriors();
  buildChandeliers();
  buildChamber();
  buildMinbar();
  buildMihrab();
  buildFurnishings();
  buildWorshippers();
  return { columns };
}
