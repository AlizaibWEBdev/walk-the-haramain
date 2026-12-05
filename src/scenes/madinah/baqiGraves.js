/* The graves of Jannat al-Baqi, drawn the way they really look: no names, no domes, no carved headstones.
 * Each grave is a low mound of packed earth and gravel, edged with a ring of rough, unshaped stones (much of the
 * stone around Madinah is dark volcanic basalt), with one rough upright stone at the head and a smaller one at
 * the foot. The body lies north-south, so the plot is long along z and the head stone is at the north (+z) end.
 *
 * There are about 26,000 of them, so they are drawn at two levels of detail:
 *   near  (around the player) every stone is a real rough rock: a few variants, rebuilt as the player walks;
 *   mid   (further out) a simple mound, a dark stone bed and a head stone, in 40 m tiles that are only drawn
 *         when in view and near enough. The simple shapes sit inside the detailed ones, so where both are drawn
 *         only the detailed one shows.
 * Beyond the mid distance the graves are too small to see and nothing is drawn. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { addObject, lambert, dummy } from '../../core/helpers.js';
import { onQuality } from '../../core/quality.js';

const TILE = 40;
// per graphics setting: radius of the detailed graves around the player, and how far the simple ones are drawn
const RANGE = { Low: [14, 110], Medium: [20, 170], High: [30, 260], Ultra: [45, 400] };

// seeded random numbers, so the shapes are the same on every visit
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

/** Paint a geometry in one colour (vertex colours), non-indexed so everything merges. */
function paint(geo, hex, jitter = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex), arr = [], n = g.attributes.position.count;
  for (let i = 0; i < n; i += 3) {   // per face, so rocks get a slightly uneven, mottled colour
    const k = 1 + (rand() - .5) * jitter;
    for (let j = 0; j < 3; j++) arr.push(c.r * k, c.g * k, c.b * k);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(arr, 3));
  g.deleteAttribute('uv');
  return g;
}

/** A rough, unshaped stone about sx × sy × sz, sitting on y = 0 (slightly sunk in). */
function rock(sx, sy, sz) {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, 0).deleteAttribute('normal').deleteAttribute('uv'));
  const p = g.attributes.position;
  const o = rand() * 100;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + hash3(x + o, y, z) * .5;   // same corner = same push
    p.setXYZ(i, x * sx * k, Math.max(y * sy * k, -sy * .25), z * sz * k);
  }
  g.computeVertexNormals();   // smooth normals: stones weathered round by sun and sand
  g.translate(0, sy * .5, 0);
  return g;
}

const STONE = [0x3f3c39, 0x4b4743, 0x58534c, 0x6b655c, 0x7a6f60];   // basalt greys to weathered brown-grey
const EARTH = 0x9d8a70, EARTH_DARK = 0x8a785f;

/** One detailed grave (variant v): mound + ring of stones + head and foot stones. About 1 × 2.1 m. */
function detailedGrave(v) {
  seed = 1000 + v * 7919;
  const parts = [];
  // the mound: half an ellipsoid, lumpy, of packed earth and gravel
  const mound = new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = mound.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = hash3(Math.round(x * 50) + v, Math.round(y * 50), Math.round(z * 50));
    p.setXYZ(i, x * .34 * (.92 + n * .16), y * (.2 + v * .02) * (.85 + n * .3), z * .92);
  }
  mound.computeVertexNormals();
  parts.push(paint(mound, v % 2 ? EARTH : EARTH_DARK, .12));
  // the ring of stones around the edge of the plot
  const ring = [];
  const W = .44, L = 1.02;
  for (let t = -L; t <= L + .01; t += .15 + rand() * .05) ring.push([-W, t], [W, t]);
  for (let t = -W + .15; t < W - .08; t += .16) ring.push([t, -L]);
  for (const [x, z] of ring) {
    const s = .055 + rand() * .045;
    const r = rock(s * (1 + rand() * .5), s * (.7 + rand() * .5), s * (1 + rand() * .5));
    r.rotateY(rand() * 6.28);
    r.translate(x + (rand() - .5) * .05, 0, z + (rand() - .5) * .05);
    parts.push(paint(r, STONE[rand() * STONE.length | 0], .25));
  }
  // head stone (north end) and foot stone: rough slabs standing upright, sometimes a little tilted
  const head = rock(.16 + rand() * .05, .17 + rand() * .08, .07 + rand() * .03);
  head.rotateZ((rand() - .5) * .2);
  head.rotateX((rand() - .5) * .15);
  head.translate((rand() - .5) * .06, 0, L - .04);
  parts.push(paint(head, STONE[rand() * 3 | 0], .2));
  const foot = rock(.11 + rand() * .04, .12 + rand() * .06, .05);
  foot.rotateZ((rand() - .5) * .25);
  foot.translate((rand() - .5) * .06, 0, -L + .04);
  parts.push(paint(foot, STONE[rand() * 3 | 0], .2));
  return mergeGeometries(parts, false);
}

/** The simple far version: fits inside every detailed variant. */
function simpleGrave() {
  seed = 99;
  const mound = new THREE.BoxGeometry(.56, .12, 1.7, 1, 1, 1);
  const p = mound.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * .45, p.getY(i), p.getZ(i) * .8);   // a low ridge
  mound.computeVertexNormals();
  mound.translate(0, .06, 0);
  const bed = new THREE.PlaneGeometry(.92, 2.08).rotateX(-Math.PI / 2).translate(0, .015, 0);   // the stone ring, seen from afar
  const head = new THREE.BoxGeometry(.24, .2, .05).translate(0, .1, .98);
  return mergeGeometries([paint(bed, 0x5e5850), paint(mound, EARTH), paint(head, 0x4b4743)], false);
}

/** graves: [x, y, z, scale, rotationY] for each grave. Returns { update(px, pz) }. */
export function buildGraves(graves) {
  const mat = lambert(0xffffff, { vertexColors: true, roughness: .97 });
  const tone = new THREE.Color();
  const toneOf = i => tone.setScalar(.84 + hash3(i, 1, 2) * .28);

  // ---- mid: tiles ----
  const simple = simpleGrave(), tiles = new Map();
  graves.forEach((g, i) => {
    const k = Math.floor(g[0] / TILE) + ',' + Math.floor(g[2] / TILE);
    if (!tiles.has(k)) tiles.set(k, []);
    tiles.get(k).push(i);
  });
  const tileMeshes = [];
  for (const list of tiles.values()) {
    const m = new THREE.InstancedMesh(simple, mat, list.length);
    list.forEach((i, j) => {
      const g = graves[i];
      dummy.position.set(g[0], g[1], g[2]);
      dummy.rotation.set(0, g[4], 0);
      dummy.scale.setScalar(g[3]);
      dummy.updateMatrix();
      m.setMatrixAt(j, dummy.matrix);
      m.setColorAt(j, toneOf(i));
    });
    m.computeBoundingSphere();
    m.receiveShadow = true;
    m.userData.dynamic = true;   // shown and hidden here, not by core/optimize.js
    m.matrixAutoUpdate = false;
    addObject(m);
    tileMeshes.push(m);
  }

  // ---- near: detailed variants, refilled as the player moves ----
  const VARIANTS = 4, MAX_NEAR = 1600;
  const near = Array.from({ length: VARIANTS }, (_, v) => {
    const m = new THREE.InstancedMesh(detailedGrave(v), mat, MAX_NEAR);
    m.count = 0;
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.userData.dynamic = true;
    addObject(m);
    return m;
  });
  // a finer grid to find the graves around the player quickly
  const CELL = 8, grid = new Map();
  graves.forEach((g, i) => {
    const k = Math.floor(g[0] / CELL) * 100003 + Math.floor(g[2] / CELL);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(i);
  });

  let [nearR, midR] = RANGE.Medium, lastX = Infinity, lastZ = Infinity;
  onQuality((q, name) => { [nearR, midR] = RANGE[name] || RANGE.Medium; lastX = Infinity; });

  function refillNear(px, pz) {
    const counts = new Array(VARIANTS).fill(0);
    const ci = Math.floor(px / CELL), cj = Math.floor(pz / CELL), r = Math.ceil(nearR / CELL);
    for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) {
      const list = grid.get(i * 100003 + j);
      if (!list) continue;
      for (const gi of list) {
        const g = graves[gi];
        if ((g[0] - px) ** 2 + (g[2] - pz) ** 2 > nearR * nearR) continue;
        const v = gi % VARIANTS, m = near[v];
        if (counts[v] >= MAX_NEAR) continue;
        dummy.position.set(g[0], g[1], g[2]);
        dummy.rotation.set(0, g[4], 0);
        dummy.scale.set(g[3], g[3] * (.9 + hash3(gi, 3, 4) * .2), g[3]);
        dummy.updateMatrix();
        m.setMatrixAt(counts[v], dummy.matrix);
        m.setColorAt(counts[v], toneOf(gi));
        counts[v]++;
      }
    }
    near.forEach((m, v) => {
      m.count = counts[v];
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  }

  return {
    count: graves.length,
    /** Call every frame with the player's position. */
    update(px, pz) {
      if ((px - lastX) ** 2 + (pz - lastZ) ** 2 < 4) return;   // refresh after every 2 m walked
      lastX = px; lastZ = pz;
      refillNear(px, pz);
      for (const m of tileMeshes) {
        const c = m.boundingSphere.center;
        m.visible = Math.hypot(c.x - px, c.z - pz) - m.boundingSphere.radius < midR;
      }
    },
  };
}
