/* Gold finial with a crescent, used on top of domes and minarets. */
import * as THREE from 'three';
import { mats } from '../../core/materials.js';

const base = new THREE.CylinderGeometry(.35, .5, .6, 12);
const rod = new THREE.CylinderGeometry(.08, .1, 3, 8);
const ball = new THREE.SphereGeometry(.5, 14, 10);
const drop = new THREE.SphereGeometry(.38, 14, 10);
// a 270° ring with the gap turned upwards = crescent
const crescent = new THREE.TorusGeometry(.5, .1, 8, 24, Math.PI * 1.5);
crescent.rotateZ(Math.PI * .75);

/** A finial standing at y = 0 (total height ≈ 4.6 × size). Add it to a group or the scene yourself. */
export function finial(size = 1) {
  const g = new THREE.Group();
  const part = (geo, y, sy = 1) => {
    const m = new THREE.Mesh(geo, mats.gold);
    m.position.y = y;
    m.scale.y = sy;
    m.castShadow = true;
    g.add(m);
  };
  part(base, .3);
  part(rod, 2);
  part(ball, 1.3);
  part(drop, 2.5, 1.5);
  part(crescent, 3.9);
  g.scale.setScalar(size);
  return g;
}
