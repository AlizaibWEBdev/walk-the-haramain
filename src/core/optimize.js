/* Draw only what the eye can see, the way big open-world games stay smooth on modest laptops.
 *
 * After a place is built, optimizeStatic() reorganises everything that never moves:
 *   - the map is cut into tiles (60-400 m, bigger for bigger things). Plain meshes that share a material in the same tile are merged
 *     into one mesh (hundreds of draw calls become a few), and big instanced sets (palms, columns, lamps) are
 *     split per tile, so the GPU only gets the tiles in front of the camera (frustum culling);
 *   - every tile is drawn only up to a distance that depends on the size of the things in it: small details
 *     vanish first, far away, where the eye cannot pick them out; minarets and domes stay on the skyline;
 *   - the inside of the mosque (columns, chandeliers, carpets, worshippers) is skipped while the player is
 *     outside and away from the doors, because the walls hide it anyway.
 * Objects marked userData.dynamic (walking crowds, opening umbrellas, things whose count changes with the
 * graphics setting) are left alone.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addFloorTriangles } from './floors.js';

// how far a thing of bounding radius r stays drawn (m)
const cullDistance = r => r < .6 ? 110 : r < 2 ? 230 : r < 6 ? 520 : r < 20 ? 1300 : Infinity;
// tile size for things drawn up to `cull` m: small things in small tiles (so they can be skipped one tile at a
// time), big things in big tiles (they are seen from far anyway, and fewer tiles = fewer draw calls)
const cellSize = cull => cull <= 110 ? 60 : cull <= 230 ? 100 : cull <= 520 ? 200 : 400;
// interior tiles further than this from the camera are skipped while the player is outside the mosque
const INTERIOR_FROM_OUTSIDE = 60;

const chunks = [], interiorDynamic = [];
let insideTest = () => false;

/** Tag everything under `obj` as part of the mosque interior. */
export function markInterior(obj) { obj.traverse(o => o.userData.interior = true); }

const v = new THREE.Vector3(), m4 = new THREE.Matrix4();
const cellKey = (p, size) => Math.floor(p.x / size) + ',' + Math.floor(p.z / size);

function finish(mesh, cull, interior, out) {
  mesh.frustumCulled = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  mesh.userData.cull = cull;
  mesh.userData.interior = interior;
  // the roof shades the whole hall, so nothing inside needs to cast sun shadows; the shadows of small details
  // are a few texels in the shadow map, not worth drawing everything again for
  if (interior || cull <= 110) mesh.castShadow = false;
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  if (mesh.isInstancedMesh) mesh.computeBoundingSphere();
  const bs = (mesh.isInstancedMesh ? mesh.boundingSphere : mesh.geometry.boundingSphere);
  mesh.userData.center = bs.center.clone();
  mesh.userData.radius = bs.radius;
  out.add(mesh);
  chunks.push(mesh);
}

/** Reorganise the static content of `root`. isInside(x, z) says whether a point is inside the mosque. */
export function optimizeStatic(root, isInside) {
  if (isInside) insideTest = isInside;
  root.updateMatrixWorld(true);
  const plain = [], inst = [];
  const walk = o => {
    if (!o.visible) return;
    if (o.userData.dynamic) { if (o.userData.interior) interiorDynamic.push(o); return; }
    if (o.isInstancedMesh) inst.push(o);
    else if (o.isMesh && o.constructor === THREE.Mesh) plain.push(o);
    o.children.forEach(walk);
  };
  root.children.forEach(walk);

  // walkable surfaces, so people stand on the marble and carpets instead of sinking into them (core/floors.js)
  for (const o of plain) addFloorTriangles(o.geometry, o.matrixWorld);
  for (const im of inst) {
    const g = im.geometry, triangles = (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (triangles > 200 || triangles * im.count > 200000) continue;   // detailed things (palms, lamps) are not floors
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m4);
      addFloorTriangles(g, m4.premultiply(im.matrixWorld));
    }
  }

  const out = new THREE.Group();
  out.name = 'static';
  out.matrixAutoUpdate = false;

  // ---- instanced sets: split per tile ----
  for (const im of inst) {
    const g = im.geometry;
    if (g.morphAttributes.position || im.morphTexture || im.count === 0) continue;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const cells = new Map(), mats = [];
    let maxScale = 0;
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m4);
      m4.premultiply(im.matrixWorld);
      maxScale = Math.max(maxScale, m4.getMaxScaleOnAxis());
      mats.push(m4.clone());
    }
    const cull = cullDistance(g.boundingSphere.radius * maxScale), interior = !!im.userData.interior, size = cellSize(cull);
    mats.forEach((m, i) => {
      const k = cellKey(v.copy(g.boundingSphere.center).applyMatrix4(m), size);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push([i, m]);
    });
    for (const list of cells.values()) {
      const mesh = new THREE.InstancedMesh(g, im.material, list.length);
      list.forEach(([i, m], j) => {
        mesh.setMatrixAt(j, m);
        if (im.instanceColor) mesh.setColorAt(j, im.getColorAt(i, new THREE.Color()));
      });
      mesh.castShadow = im.castShadow;
      mesh.receiveShadow = im.receiveShadow;
      mesh.renderOrder = im.renderOrder;
      finish(mesh, cull, interior, out);
    }
    im.removeFromParent();
  }

  // ---- plain meshes: merge those with the same material in the same tile ----
  const groups = new Map();
  for (const o of plain) {
    const mat = o.material, g = o.geometry;
    if (Array.isArray(mat) || mat.transparent || Object.keys(g.morphAttributes).length || o.matrixWorld.determinant() <= 0) continue;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
    const cull = cullDistance(r), interior = !!o.userData.interior;
    const attrs = Object.entries(g.attributes).map(([n, a]) => n + a.itemSize + (a.normalized ? 'n' : '')).sort().join() + (g.index ? 'i' : 'n');
    const key = [mat.uuid, attrs, o.castShadow, o.receiveShadow, o.renderOrder, cull, interior, cellKey(v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld), cellSize(cull))].join('|');
    if (!groups.has(key)) groups.set(key, { items: [], cull, interior });
    groups.get(key).items.push(o);
  }
  for (const { items, cull, interior } of groups.values()) {
    const geos = items.map(o => {
      const c = o.geometry.clone().applyMatrix4(o.matrixWorld);
      for (const n of Object.keys(c.attributes)) if (c.attributes[n].isInterleavedBufferAttribute) c.setAttribute(n, c.attributes[n].clone());
      return c;
    });
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (geos.length > 1) geos.forEach(c => c.dispose());
    if (!merged) continue;
    const src = items[0], mesh = new THREE.Mesh(merged, src.material);
    mesh.castShadow = src.castShadow;
    mesh.receiveShadow = src.receiveShadow;
    mesh.renderOrder = src.renderOrder;
    finish(mesh, cull, interior, out);
    items.forEach(o => o.removeFromParent());
  }

  // drop groups left empty, and stop recomputing matrices of things that never move
  const prune = o => { [...o.children].forEach(prune); if (o !== root && !o.isMesh && !o.isPoints && !o.isLine && !o.isLight && o.children.length === 0) o.removeFromParent(); };
  prune(root);
  root.add(out);
  root.traverse(o => { if (!o.userData.dynamic && o !== root) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
  root.updateMatrixWorld(true);
  return out;
}

let timer = 0;
const cam = new THREE.Vector3();
/** Every frame: show only the tiles that are near enough (checked a few times a second). */
export function updateCulling(dt, camera) {
  timer -= dt;
  if (timer > 0) return;
  timer = .15;
  cam.copy(camera.position);
  const inside = insideTest(cam.x, cam.z);
  for (const o of interiorDynamic) o.visible = inside;   // e.g. the worshippers sitting in the hall
  for (const c of chunks) {
    const d = cam.distanceTo(c.userData.center) - c.userData.radius;
    c.visible = d < c.userData.cull && (inside || !c.userData.interior || d < INTERIOR_FROM_OUTSIDE);
  }
}
