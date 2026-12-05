/* Madinah quick-travel points (the Settings panel's "Go to" list).
 * Coordinates use the scene layout (see scenes/madinah/layout.js).
 */
import { GATE_Z, DOME_X, QUBA, GHAMAMAH, SHUHADA, RUMAH, AVENUE, OLD_X, WALL_N, BAQI } from '../../scenes/madinah/layout.js';
import { OPENINGS, MUWAJAHA_Z } from '../../scenes/madinah/hall.js';

// Quick-travel menu. yaw = which way the camera looks (0 = towards the mosque from the north).
export const TRAVEL = [
  { label: 'Bab al-Madinah (gate)', x: 0, z: GATE_Z + 22 },
  { label: 'King Fahd Gate (north)', x: 0, z: WALL_N + 30 },
  { label: 'Green Dome (from the courtyard)', x: -36, z: 6 },
  { label: 'South plaza (qibla side)', x: DOME_X, z: -78, yaw: Math.PI },
  { label: 'Bab as-Salam', x: OLD_X + 30, z: -38, yaw: Math.PI / 2 },
  { label: 'Bab al-Baqi', x: -OLD_X - 30, z: -38, yaw: -Math.PI / 2 },
  { label: 'Jannat al-Baqi (main gate)', x: BAQI.x0 + 16, z: BAQI.gateZ, yaw: -Math.PI / 2 },
  { label: 'Inside Jannat al-Baqi', x: BAQI.x0 - 30, z: BAQI.gateZ, yaw: -Math.PI / 2 },
  { label: 'Inside: prayer hall', x: 4, z: 20 },
  { label: 'Inside: King Fahd expansion', x: 108, z: 124 },
  { label: 'Inside: the Rawdah', x: -22, z: -38, yaw: Math.PI / 2 },
  { label: 'Masjid al-Ghamamah', x: GHAMAMAH.x, z: GHAMAMAH.z + 30 },
  { label: 'Quba Avenue (start)', x: AVENUE.x, z: AVENUE.z0 - 30 },
  { label: 'Masjid Quba', x: QUBA.x, z: QUBA.z + 60 },
  { label: 'Uhud: martyrs’ cemetery', x: SHUHADA.x, z: SHUHADA.z - 45, yaw: Math.PI },
  { label: 'Uhud: Jabal ar-Rumah', x: RUMAH.x + 8, z: RUMAH.z - 40, yaw: Math.PI },
  { label: 'Inside: al-Muwajaha', x: OPENINGS[0], z: MUWAJAHA_Z - .3, yaw: Math.PI },
];
