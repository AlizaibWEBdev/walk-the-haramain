/* Layout of the prayer hall inside Masjid an-Nabawi, shared by interior.js and furnishings.js. */
import { lambert as plain } from '../../core/helpers.js';
import { mats } from '../../core/materials.js';
import { litIndoors } from '../../core/sky.js';
import { onTimeOfDay } from '../../core/timeOfDay.js';
import { DOME_X, DOME_Z, WALL_X, WALL_S, WALL_N } from './layout.js';

export const FLOOR = .4, CEIL = 19.9, BAY = 8;
// inside faces of the outer walls: x from -IN_X to IN_X, z from IN_Z0 (qibla wall) to IN_Z1 (north wall)
export const IN_X = WALL_X - 1.2, IN_Z0 = WALL_S + 1.2, IN_Z1 = WALL_N - 1.2;
export const HALL_CZ = (IN_Z0 + IN_Z1) / 2, HALL_D = IN_Z1 - IN_Z0;
// the outermost rows of columns
export const COL_X = WALL_X - 6, COL_Z0 = WALL_S + 5, COL_Z1 = WALL_N - 5;

// the blessed chamber under the Green Dome, the Rawdah to its west, the minbar at the Rawdah's western end
export const CHAMBER = { x: DOME_X, z: DOME_Z, size: 17 };
export const RAWDAH = { x0: DOME_X + 8.5, x1: -19.5, z0: IN_Z0, z1: -26 };
export const MINBAR = { x: -20, z: -30 };

// Visitors may not go into the chamber. A brass barrier keeps them back: further on the qibla (south)
// side, where guards stand between the barrier and al-Muwajaha.
export const BARRIER = {
  x0: CHAMBER.x - CHAMBER.size / 2 - 1.2, x1: CHAMBER.x + CHAMBER.size / 2 + 1.2,
  z0: CHAMBER.z - CHAMBER.size / 2 - 2.6, z1: CHAMBER.z + CHAMBER.size / 2 + 1.2,
};
// where visitors stand to send salam: in front of each opening of the grille, just outside the barrier
export const MUWAJAHA_Z = BARRIER.z0 - 1.4;
export const OPENINGS = [CHAMBER.x + CHAMBER.size / 4, CHAMBER.x, CHAMBER.x - CHAMBER.size / 4];   // west → east

export const inChamber = (x, z, margin = 0) =>
  Math.abs(x - CHAMBER.x) < CHAMBER.size / 2 + margin && Math.abs(z - CHAMBER.z) < CHAMBER.size / 2 + margin;

/** A material inside the hall: lit by the warm interior light (see sky.js) instead of the sky. */
export const inside = (color, opts = {}) => litIndoors(plain(color, opts));
/** Gilt for things inside the hall (reflects the warm interior, not the blue sky). */
export const giltInside = litIndoors(mats.gold.clone());

/** The roof blocks the sun, so indoor surfaces light themselves a little (the hall's lamps), more at night. */
export function indoor(map, base = .22, opts = {}) {
  const m = inside(0xffffff, { map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: base, ...opts });
  onTimeOfDay(t => m.emissiveIntensity = base + .15 * t.nightLights);
  return m;
}

// Spots taken by furniture, so worshippers are not seated on top of it: [x, z, half-width, half-depth].
const taken = [];
export const reserve = (x, z, hw, hd) => taken.push([x, z, hw, hd]);
export const isTaken = (x, z, margin = 0) =>
  taken.some(([tx, tz, hw, hd]) => Math.abs(x - tx) < hw + margin && Math.abs(z - tz) < hd + margin);
