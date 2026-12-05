/* Key positions in the Madinah scene (1 unit ≈ 1 metre, but the scene is scaled down).
 *
 * Directions:  +z = north (Bab al-Madinah, King Fahd Gate)
 *              -z = south (qibla side)
 *              +x = west  (Bab as-Salam)
 *              -x = east  (Jannat al-Baqi)
 * The Ottoman-era hall with the Green Dome sits in the middle of the south (qibla) side, around (0, 0);
 * the 1994 King Fahd expansion surrounds it on the west, north and east.
 */

/* ---- the mosque at real size (1 unit = 1 m). The ground floor after the King Fahd expansion is about
 * 98,500 m²; this building is 332 × 330 m less the two open corners beside the old hall (about 98,000 m²).
 * Exact outline approximate. ---- */
export const WALL_X = 166;   // west wall at x = +166, east wall at x = -166 (centre lines)
export const WALL_S = -45;   // qibla wall
export const WALL_N = 285;   // north wall, with the King Fahd Gate
// The Ottoman-era hall (with the first Saudi expansion) still shows its own outside walls on the west and east,
// where the historic gates are (Bab as-Salam, Bab al-Baqi, ...): the King Fahd wings start north of them, and
// the corners in between are open plaza. Old walls at x = ±OLD_X from the qibla wall up to WING_S.
export const OLD_X = 62;
export const WING_S = 10;    // south wall of the west and east King Fahd wings

/** Inside the mosque's outline (centre lines of the outer walls), at least `m` from the walls. */
export const inMosque = (x, z, m = 0) =>
  z > WALL_S + m && z < WALL_N - m && Math.abs(x) < (z < WING_S + m ? OLD_X : WALL_X) - m;
// the open plaza (marble, umbrellas) around it; the city starts beyond the ring road outside it
export const PLAZA = { x: 285, s: -120, n: 412 };

// The 10 minarets [x, z, height factor, style]: 6 newer ones (104 m) at the corners of the King Fahd expansion and
// beside the King Fahd Gate, 4 older ones (~70 m) around the Ottoman-era hall. Two of those have their own older
// shapes: the main minaret (al-Ra'isiyyah) at the south-east corner near the Green Dome and the Bab as-Salam
// minaret at the south-west corner. Older positions approximate.
export const MINARETS = [
  [-WALL_X, WALL_N, 1.49], [WALL_X, WALL_N, 1.49], [-WALL_X, WING_S, 1.49], [WALL_X, WING_S, 1.49],
  [-18, WALL_N + 3, 1.49], [18, WALL_N + 3, 1.49],
  [-OLD_X, WALL_S, 1, 'main'], [OLD_X, WALL_S, 1, 'salam'], [-60, 44, 1], [60, 44, 1],
];
export const nearMinaret = (x, z, margin = 0) => MINARETS.some(([mx, mz]) => Math.abs(x - mx) < 2.7 + margin && Math.abs(z - mz) < 2.7 + margin);

export const GATE_Z = 510;   // Bab al-Madinah, where the walk starts (north, past the plaza and the hotels)
export const DOME_X = -42;   // Green Dome, south-east part of the mosque
export const DOME_Z = -26;
export const ROOF_Y = 21;    // height of the mosque roof

// The outer walls, each a straight run: along x (at z = `at`) or along z (at x = `at`), from `from` to `to`;
// `out` is the side the outside is on (+1 / -1 along the other axis); `doors` = doorway centres along the run.
// The historic gates are on the old walls; gate names are in masjid.js.
export const WALLS = [
  { name: 'north', alongX: true, at: WALL_N, from: -WALL_X, to: WALL_X, out: 1, doors: [-128, -72, -30, 0, 30, 72, 128] },
  { name: 'qibla', alongX: true, at: WALL_S, from: -OLD_X, to: OLD_X, out: -1, doors: [] },
  { name: 'oldWest', alongX: false, at: OLD_X, from: WALL_S, to: WING_S, out: 1, doors: [-38, -24, -10] },
  { name: 'oldEast', alongX: false, at: -OLD_X, from: WALL_S, to: WING_S, out: -1, doors: [-38, -18, 2] },
  { name: 'westWing', alongX: true, at: WING_S, from: OLD_X, to: WALL_X, out: -1, doors: [114] },
  { name: 'eastWing', alongX: true, at: WING_S, from: -WALL_X, to: -OLD_X, out: -1, doors: [-114] },
  { name: 'west', alongX: false, at: WALL_X, from: WING_S, to: WALL_N, out: 1, doors: [40, 100, 160, 216, 256] },
  { name: 'east', alongX: false, at: -WALL_X, from: WING_S, to: WALL_N, out: -1, doors: [60, 120, 180, 240] },
];
// every doorway: centre (x, z) on the wall line, and its wall
export const DOORWAYS = WALLS.flatMap(w => w.doors.map(d => ({ x: w.alongX ? d : w.at, z: w.alongX ? w.at : d, wall: w })));
/** Near a doorway: within `along` of its centre along the wall and `across` of the wall line. */
export const nearDoorway = (x, z, along, across) => DOORWAYS.some(({ x: dx, z: dz, wall }) =>
  wall.alongX ? Math.abs(x - dx) < along && Math.abs(z - dz) < across : Math.abs(z - dz) < along && Math.abs(x - dx) < across);

/* ---- the wider map: places of ziyarah around Madinah ----
 * Real directions, compressed distances (the real ones are several km). Positions need verification. */
export const WORLD = 2200;                        // half-size of the ground
export const NORTH_ROAD_END = 1300;               // the road north from Bab al-Madinah ends at Uhud
export const UHUD = { z: 1660 };                  // centre of the Jabal Uhud ridge (north)
export const SHUHADA = { x: 0, z: 1395 };         // cemetery of the martyrs of Uhud, at the foot of the mountain
export const RUMAH = { x: -95, z: 1300 };         // Jabal ar-Rumah (the Archers' Hill), facing the cemetery
export const SAYYID = { x: 120, z: 1385 };        // Sayyid al-Shuhada Mosque, beside the cemetery
export const AVENUE = { x: 0, z0: -125, z1: -980, w: 16 };   // Quba Avenue, walking street south to Quba
export const QUBA = { x: 0, z: -1090 };           // Masjid Quba (south)
export const AYR = { z: -1800 };                  // Jabal Ayr (south, beyond Quba)
export const GHAMAMAH = { x: 240, z: -165 };      // Masjid al-Ghamamah, south-west of Masjid an-Nabawi
/* Jannat al-Baqi at real size (1 unit = 1 m): about 380 x 450 m = 171,000 m2 here; the real cemetery is given as
 * about 175,000-180,000 m2. Its west wall stands at the edge of the plaza (Bayn al-Haramayn), facing the old east
 * wall of the mosque with Bab al-Baqi and Bab Jibril; the main gate is on the west side (as in reality), with
 * smaller gates on the north and east. Outline and inner layout approximate. */
export const BAQI = { x0: -288, x1: -668, z0: -70, z1: 380, gateZ: -19 };
BAQI.x = (BAQI.x0 + BAQI.x1) / 2; BAQI.z = (BAQI.z0 + BAQI.z1) / 2;
BAQI.w = BAQI.x0 - BAQI.x1; BAQI.d = BAQI.z1 - BAQI.z0;
/** Inside the cemetery's walls (at least `m` from them). */
export const inBaqi = (x, z, m = 0) => x < BAQI.x0 + m && x > BAQI.x1 - m && z > BAQI.z0 - m && z < BAQI.z1 + m;
// Graves that are marked by a low enclosure: [x, z, w (along x), d (along z)]. Positions approximate: the exact
// places are not precisely known. Each stands beside a path so it can be seen from it.
export const BAQI_SITES = {
  ahlBayt: [-312, -9, 14, 7],     // near the main gate (west)
  ibrahim: [-352, -29, 7, 5],
  halima: [-527, -29, 6, 5],
  harra: [-430, 86, 22, 8],       // the martyrs of al-Harra
  uthman: [-640, -29, 10, 6],     // east end, beside the east gate
};

/* ---- inside the mosque (columns stand every 8 units, on multiples of 8, up to 6 from the walls) ---- */
// The two open courtyards (sahn) north of the Ottoman prayer hall, with their small umbrellas: [x0, x1, z0, z1]
export const COURTYARDS = [[-48, -16, -8, 16], [16, 48, -8, 16]];
export const inCourtyard = (x, z, margin = 0) =>
  COURTYARDS.some(([x0, x1, z0, z1]) => x > x0 - margin && x < x1 + margin && z > z0 - margin && z < z1 + margin);
// The 27 sliding roof domes of the King Fahd expansion: a grid on the west and east wings and three in the
// north. Each sits over one 8 × 8 bay (bay centres are 4 + multiples of 8); real ones are 18 m wide.
export const SLIDING_DOMES = [];
for (const z of [36, 100, 164, 228]) for (const x of [84, 116, 148]) SLIDING_DOMES.push([x, z], [-x, z]);
for (const x of [-28, 4, 36]) SLIDING_DOMES.push([x, 164]);
export const SLIDING_DOME_R = 3.6;   // radius of the opening in the ceiling

// Hotels around the Haram (beyond the plaza, as in the real city) and city blocks along the roads.
// Set to false to show the mosque alone on its plaza.
export const SHOW_CITY = true;
