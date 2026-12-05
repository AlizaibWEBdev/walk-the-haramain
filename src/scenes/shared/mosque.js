/* A simple mosque made to order: walls with an arcade of arched windows, flat roof with a parapet,
 * big domes on drums, rows of small roof domes, and minarets. Used for the mosques visited around
 * Madinah (Quba, al-Ghamamah, Sayyid al-Shuhada). It faces north: the qibla wall is to the south (-z).
 * Visitors walk around it; it cannot be entered. */
import * as THREE from 'three';
import { add, addObject, box, cylinder, lambert, instanced, litTextures, repeated } from '../../core/helpers.js';
import { mats, nightLitMaterial } from '../../core/materials.js';
import { solid } from '../../core/collision.js';
import { glowAtNight } from '../../core/timeOfDay.js';
import { paintPhoto, photoDetail } from '../../core/photos.js';
import { finial } from './finial.js';

const BAY = 6;   // wall units per window

/** One wall bay (6 units wide), in the given colours. The windows glow at night. */
function bayTexture(wall, trim, glass) {
  const t = litTextures(128, 256, (g, w, h, lit) => {
    const arch = (x0, x1, top, bottom) => {
      g.beginPath();
      g.moveTo(x0, bottom); g.lineTo(x0, top + 22);
      g.quadraticCurveTo(x0, top, (x0 + x1) / 2, top - 8);
      g.quadraticCurveTo(x1, top, x1, top + 22);
      g.lineTo(x1, bottom); g.closePath();
    };
    g.fillStyle = lit ? '#000' : wall;
    g.fillRect(0, 0, w, h);
    if (!lit) {
      g.fillStyle = trim;
      g.fillRect(0, 0, w, 12);                                     // cornice
      g.fillRect(0, h - 14, w, 14);                                // plinth
      arch(26, 102, 96, 214); g.fill();                            // window frame
    }
    arch(34, 94, 106, 206);
    g.fillStyle = lit ? '#ffcf82' : glass;
    g.fill();
    if (!lit) {                                                    // lattice in the arch head
      g.save(); arch(34, 94, 106, 206); g.clip();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5;
      for (let k = -60; k < 140; k += 9) { g.beginPath(); g.moveTo(k, 96); g.lineTo(k + 40, 136); g.stroke(); g.beginPath(); g.moveTo(k + 40, 96); g.lineTo(k, 136); g.stroke(); }
      g.restore();
    }
  }, 1, 1, 2);
  paintPhoto(t.map, 'limestone.jpg', (g, w, h, img) => photoDetail(g, img, 0, 0, w, w * 2, .6));
  return t;
}

/** Front of the entrance portal: a framed pointed arch with a lattice head over the doors. Glows at night. */
function portalTexture(wall, trim, glass) {
  return litTextures(128, 192, (g, w, h, lit) => {
    const arch = (x0, x1, top, spring) => {
      g.beginPath();
      g.moveTo(x0, h); g.lineTo(x0, spring);
      g.quadraticCurveTo(x0, top + (spring - top) * .3, w / 2, top);
      g.quadraticCurveTo(x1, top + (spring - top) * .3, x1, spring);
      g.lineTo(x1, h); g.closePath();
    };
    g.fillStyle = lit ? '#000' : trim;
    g.fillRect(0, 0, w, h);
    if (!lit) {
      g.strokeStyle = wall; g.lineWidth = 3;                       // panel frame and a band of script-like marks
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = 'rgba(60,70,60,.55)';
      g.fillRect(14, 14, w - 28, 12);
      g.fillStyle = trim;
      for (let x = 18; x < w - 18; x += 7) g.fillRect(x, 17 + (x * 7) % 5, 4, 3);
      arch(16, w - 16, 34, 80); g.fillStyle = wall; g.fill();     // outer arch moulding
    }
    arch(24, w - 24, 44, 86);
    g.fillStyle = lit ? '#5a3c16' : glass;                          // the deep recess
    g.fill();
    g.save(); arch(24, w - 24, 44, 86); g.clip();                   // lattice in the arch head
    g.fillStyle = lit ? '#ffcf82' : 'rgba(255,255,255,.22)';
    for (let y = 50; y < 104; y += 9) for (let x = 24 + (y / 9 % 2) * 4.5; x < w - 24; x += 9) {
      g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x + 3, y); g.lineTo(x, y + 3); g.lineTo(x - 3, y); g.fill();
    }
    g.restore();
    if (!lit) { g.fillStyle = trim; g.fillRect(24, 104, w - 48, 4); }   // lintel over the doors
  });
}

/** A dome on a drum, with a gold crescent finial. */
function dome(x, y, z, r, drum, material, trim) {
  add(cylinder(r * 1.02, r * 1.05, drum, 28), trim, x, y + drum / 2, z);
  add(new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), material, x, y + drum, z);
  const top = finial(Math.max(.35, r * .09));
  top.position.set(x, y + drum + r - .1, z);
  addObject(top);
}

/** A minaret: tall shaft, two balconies, upper shafts, a pointed cap and a finial. h = total height. */
function minaret(x, z, h, r, material, trim) {
  const parts = [[r, .5], [r * .8, .25], [r * .62, .12]];   // [radius, share of the height]
  let y = 0;
  for (const [rad, share] of parts) {
    add(cylinder(rad, rad * 1.04, h * share, 8), material, x, y + h * share / 2, z);
    y += h * share;
    add(cylinder(rad * 1.45, rad * 1.1, .9, 16), trim, x, y + .45, z);            // balcony
    add(cylinder(rad * 1.45, rad * 1.45, .9, 16), trim, x, y + 1.3, z);           // its parapet
    y += .9;
  }
  add(new THREE.ConeGeometry(r * .7, h * .1, 8), material, x, y + h * .05, z);
  const top = finial(r * .35);
  top.position.set(x, y + h * .1 - .2, z);
  addObject(top);
  solid(x, z, r * 2, r * 2);
}

/**
 * @param o.x, o.z      centre          @param o.w, o.d  size (x, z)     @param o.h  wall height
 * @param o.wall, o.trim, o.glass       colours (CSS) for the walls
 * @param o.domeColour  hex             @param o.domes [[dx, dz, radius, drum]]
 * @param o.minarets    [[dx, dz]]      @param o.minaretHeight, o.minaretRadius
 * @param o.smallDomes  spacing of the small roof domes (0 = none)
 */
export function buildMosque(o) {
  const { x, z, w, d, h } = o;
  const bay = bayTexture(o.wall, o.trim, o.glass);
  const face = len => {
    const m = lambert(0xffffff, { map: repeated(bay.map, Math.max(1, Math.round(len / BAY)), 1), emissiveMap: repeated(bay.glow, Math.max(1, Math.round(len / BAY)), 1), emissive: 0xffffff, emissiveIntensity: 0 });
    glowAtNight(m, .8);
    return m;
  };
  const sideX = face(d), sideZ = face(w), roof = lambert(new THREE.Color(o.trim).getHex());
  add(box(w, h, d), [sideX, sideX, roof, roof, sideZ, sideZ], x, h / 2, z);
  solid(x, z, w, d);

  // parapet merlons along the roof edge
  const trimMat = lambert(new THREE.Color(o.trim).getHex()), merlons = [];
  for (let k = -w / 2; k <= w / 2 + .01; k += 1.6) merlons.push([x + k, h + .4, z + d / 2], [x + k, h + .4, z - d / 2]);
  for (let k = -d / 2; k <= d / 2 + .01; k += 1.6) merlons.push([x + w / 2, h + .4, z + k], [x - w / 2, h + .4, z + k]);
  instanced(box(.8, .8, .8), trimMat, merlons);

  // entrance on the north side: a tall arched portal (a little higher than the walls) with dark wooden doors
  const pw = Math.min(12, w * .3), ph = h * 1.12, dw = pw * .5, dh = ph * .45;
  const front = nightLitMaterial(portalTexture(o.wall, o.trim, o.glass), .9);
  add(box(pw, ph, 1.6), [trimMat, trimMat, trimMat, trimMat, front, trimMat], x, ph / 2, z + d / 2 + .7);
  add(box(dw, dh, .3), mats.door, x, dh / 2, z + d / 2 + 1.55);
  const pm = [];                                                   // merlons along the portal top
  for (let k = -pw / 2 + .4; k <= pw / 2 - .39; k += 1.6) pm.push([x + k, ph + .4, z + d / 2 + 1.3]);
  instanced(box(.8, .8, .8), trimMat, pm);

  // domes
  const domeMat = lambert(o.domeColour, { emissive: o.domeColour, emissiveIntensity: 0 });
  glowAtNight(domeMat, .12);
  for (const [dx, dz, r, drum] of o.domes) dome(x + dx, h, z + dz, r, drum, domeMat, trimMat);
  if (o.smallDomes) {
    const small = [], s = o.smallDomes;
    for (let px = -w / 2 + s; px <= w / 2 - s + .01; px += s) for (let pz = -d / 2 + s; pz <= d / 2 - s + .01; pz += s) {
      if (o.domes.some(([dx, dz, r]) => Math.hypot(px - dx, pz - dz) < r + s * .8)) continue;
      small.push([x + px, h, z + pz]);
    }
    instanced(new THREE.SphereGeometry(s * .36, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), domeMat, small);
  }
  const minaretMat = lambert(new THREE.Color(o.wall).getHex());
  for (const [dx, dz] of o.minarets || []) minaret(x + dx, z + dz, o.minaretHeight, o.minaretRadius || 1.6, minaretMat, trimMat);
}
