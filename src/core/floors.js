/* Walkable surfaces: marble plazas, roads, paths, carpets, courtyards. They sit a few cm to half a metre above
 * the bare ground, so people must stand on them, not on y = 0 (their feet would sink in).
 *
 * After a place is built, addFloorTriangles() collects the upward-facing triangles of everything low enough to stand on
 * (top under MAX_Y) into a grid; floorAt(x, z) then finds the highest one under a point. It runs a few times per
 * frame (the player and the people near the player), so it only looks at the triangles in one small grid cell. */
import { groundAt } from './collision.js';

const CELL = 8, MAX_Y = 1.2, MIN_Y = .005;
const grid = new Map(), tris = [];
const key = (i, j) => i * 100003 + j;

/** Record the floor triangles of a geometry placed with `matrix` (world matrix, Matrix4). */
export function addFloorTriangles(geometry, matrix) {
  const pos = geometry.attributes.position, index = geometry.index, e = matrix.elements;
  const n = index ? index.count : pos.count;
  const p = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let t = 0; t < n; t += 3) {
    for (let k = 0; k < 3; k++) {
      const v = index ? index.getX(t + k) : t + k, x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
      p[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
      p[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      p[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = p;
    if (Math.max(ay, by, cy) > MAX_Y || Math.max(ay, by, cy) < MIN_Y) continue;
    // facing up? (normal from the cross product; either winding)
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, len = Math.hypot(nx, ny, nz);
    if (!len || Math.abs(ny) / len < .7) continue;
    const id = tris.length;
    tris.push(new Float32Array(p));
    const x0 = Math.floor(Math.min(ax, bx, cx) / CELL), x1 = Math.floor(Math.max(ax, bx, cx) / CELL);
    const z0 = Math.floor(Math.min(az, bz, cz) / CELL), z1 = Math.floor(Math.max(az, bz, cz) / CELL);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 40000) continue;   // a plane bigger than the map: not a floor
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const k = key(i, j);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(id);
    }
  }
}

/** Where a person standing at (x, z) has their feet: on a floor, or on the ground (hills included). */
export const standAt = (x, z) => Math.max(groundAt(x, z), floorAt(x, z));

/** Height of the highest floor at (x, z), or 0 where there is none. */
export function floorAt(x, z) {
  const list = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  if (!list) return 0;
  let best = 0;
  for (const id of list) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = tris[id];
    // barycentric coordinates in the ground plane
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (!d) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
    const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    if (u < -1e-4 || v < -1e-4 || u + v > 1 + 1e-4) continue;
    const y = u * ay + v * by + (1 - u - v) * cy;
    if (y > best) best = y;
  }
  return best;
}
