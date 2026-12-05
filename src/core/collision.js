/* Simple collision: the player is a circle, obstacles are boxes on the ground plane (x/z).
 * Ceilings tell the camera how high it may go inside buildings. */

// solids sorted into a grid of CELL × CELL squares, so a check only looks at the obstacles nearby
const CELL = 16, grid = new Map();
const key = (i, j) => i * 100003 + j;

/** Register an obstacle centred at (x, z), w wide (x) and d deep (z). Set `.enabled = false` to switch it off. */
export function solid(x, z, w, d) {
  const s = { x, z, w, d, enabled: true };
  for (let i = Math.floor((x - w / 2) / CELL); i <= Math.floor((x + w / 2) / CELL); i++) {
    for (let j = Math.floor((z - d / 2) / CELL); j <= Math.floor((z + d / 2) / CELL); j++) {
      const k = key(i, j);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(s);
    }
  }
  return s;
}

/** True if a circle of radius r at (x, z) touches any enabled obstacle. */
export function blocked(x, z, r) {
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) {
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
      const list = grid.get(key(i, j));
      if (!list) continue;
      for (const s of list) {
        if (!s.enabled) continue;
        const dx = Math.max(Math.abs(x - s.x) - s.w / 2, 0);
        const dz = Math.max(Math.abs(z - s.z) - s.d / 2, 0);
        if (dx * dx + dz * dz < r * r) return true;
      }
    }
  }
  return false;
}

const ceilings = [];

/** A ceiling at height y over the area centred at (x, z), w by d. */
export function ceiling(x, z, w, d, y) { ceilings.push({ x, z, w, d, y }); }

/** Height of the ceiling above (x, z), or Infinity in the open air. */
export function ceilingAt(x, z) {
  for (const c of ceilings) {
    if (Math.abs(x - c.x) <= c.w / 2 && Math.abs(z - c.z) <= c.d / 2) return c.y;
  }
  return Infinity;
}

/* Hills the player can walk up: smooth bumps on the flat ground. */
const hills = [];

/** A round-topped hill at (x, z): h high, rx × rz wide (where it has dropped to about 1/3 of its height). */
export function hill(x, z, h, rx, rz) { hills.push({ x, z, h, rx, rz }); }

/** Height of the ground at (x, z). */
export function groundAt(x, z) {
  let y = 0;
  for (const b of hills) {
    const dx = (x - b.x) / b.rx, dz = (z - b.z) / b.rz, d = dx * dx + dz * dz;
    if (d < 9) y = Math.max(y, b.h * Math.exp(-d));
  }
  return y;
}
