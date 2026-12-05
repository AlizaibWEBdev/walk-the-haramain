/* Jannat al-Baqi at real size (1 unit = 1 m).
 *
 * The real cemetery lies east of Masjid an-Nabawi, across the plaza from Bab al-Baqi and Bab Jibril, and covers
 * about 175,000-180,000 m2. Here it is a 380 x 450 m walled field (about 171,000 m2) with:
 *   - a boundary wall in plain cream stone, and three gates: the main one on the west (facing the mosque),
 *     smaller ones on the north and east;
 *   - a field of dusty earth full of plain graves: a low mound edged with rough stones and an unshaped stone at
 *     the head and foot (baqiGraves.js), no domes, no names
 *     (the old domes were removed in 1925/26);
 *   - paved paths between the blocks of graves. Visitors walk on the paths only, so the blocks are solid;
 *   - low stone enclosures at the places traditionally named (Ahl al-Bayt, Ibrahim, Halima, the martyrs of
 *     al-Harra, Uthman), each placed approximately.
 * Everything is drawn in code from descriptions and reference photos; no photo of the place is copied in.
 * Outline, path layout and the positions of the named graves are approximate and need review.
 */
import * as THREE from 'three';
import { add, box, cylinder, lambert, instanced, canvasTexture, repeated, worldBox } from '../../core/helpers.js';
import { mats, signMaterial } from '../../core/materials.js';
import { solid } from '../../core/collision.js';
import { photoTexture } from '../../core/photos.js';
import { BAQI, BAQI_SITES } from './layout.js';
import { buildGraves } from './baqiGraves.js';

const WALL_H = 3.2, GROUND_TOP = .12, PATH_W = 5, GATE_W = 10;
const { x0: X0, x1: X1, z0: Z0, z1: Z1, gateZ: GZ } = BAQI;   // x0 = west wall (nearest the mosque), x1 = east wall
const MID_X = (X0 + X1) / 2;

// seeded random numbers, so the graves are the same on every visit
let seed = 20261205;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// the path grid: N-S paths at these x, E-W paths at these z (the main axis runs from the west gate to the east gate)
const PATH_X = [-383, MID_X, -573];
const PATH_Z = [GZ, 95, 200, 300];
const XE = [X0, ...PATH_X, X1], ZE = [Z0, ...PATH_Z, Z1];   // block edges (east is -x, so XE decreases)

/** Split the run a..b (a < b) into pieces, leaving gaps [centre, width]. */
function pieces(a, b, gaps) {
  const out = [];
  let cur = a;
  for (const [c, w] of [...gaps].sort((p, q) => p[0] - q[0])) { out.push([cur, c - w / 2]); cur = c + w / 2; }
  out.push([cur, b]);
  return out;
}

export function buildBaqi() {
  const W = X0 - X1, D = Z1 - Z0, capMat = mats.dark;

  // ---- the ground: grey-beige gravel (the project's CC0 ground photo, toned greyer than the sand outside) ----
  const gravel = photoTexture('desert_ground.jpg', 256, 256, (g, w, h, img) => {
    if (img) {
      g.drawImage(img, 0, 0, w, h);
      g.fillStyle = 'rgba(184,166,136,.42)';   // the cemetery's dusty, light-brown earth
      g.fillRect(0, 0, w, h);
      return;
    }
    g.fillStyle = '#b3a78f';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = Math.random() < .5 ? 'rgba(90,82,70,.35)' : 'rgba(225,215,195,.35)';
      g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 2, 2);
    }
  }, W / 6, D / 6);
  add(box(W, .1, D), lambert(0xffffff, { map: gravel }), MID_X, GROUND_TOP - .05, (Z0 + Z1) / 2, null, true);

  // ---- paved paths ----
  const paving = canvasTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#c9c1b0';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(110,100,85,.55)';
    g.lineWidth = 1.5;
    g.strokeRect(0, 0, w, h);
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.moveTo(w / 2, 0); g.lineTo(w / 2, h / 2); g.stroke();
  }, 1, 1, 1);
  for (const z of PATH_Z) add(box(W - 2, .07, PATH_W), lambert(0xffffff, { map: repeated(paving, (W - 2) / 4, PATH_W / 4) }), MID_X, GROUND_TOP, z, null, true);
  for (const x of PATH_X) add(box(PATH_W, .07, D - 2), lambert(0xffffff, { map: repeated(paving, PATH_W / 4, (D - 2) / 4) }), x, GROUND_TOP, (Z0 + Z1) / 2, null, true);
  add(box(16, .07, 16), lambert(0xffffff, { map: repeated(paving, 4, 4) }), X0 - 10, GROUND_TOP + .005, GZ, null, true);   // forecourt inside the main gate

  // ---- boundary wall ----
  const wallRun = (alongX, fixed, a, b, gaps) => {
    for (const [s, e] of pieces(a, b, gaps)) {
      const len = e - s, c = (s + e) / 2;
      if (len < .5) continue;
      if (alongX) {
        add(worldBox(len, WALL_H, .8), mats.stone, c, WALL_H / 2, fixed);
        add(box(len + .1, .35, 1.2), capMat, c, WALL_H + .17, fixed);
        solid(c, fixed, len, 1.2);
      } else {
        add(worldBox(.8, WALL_H, len), mats.stone, fixed, WALL_H / 2, c);
        add(box(1.2, .35, len + .1), capMat, fixed, WALL_H + .17, c);
        solid(fixed, c, 1.2, len);
      }
    }
  };
  wallRun(true, Z0, X1, X0, []);                        // south
  wallRun(true, Z1, X1, X0, [[MID_X, 8]]);              // north (small gate)
  wallRun(false, X0, Z0, Z1, [[GZ, GATE_W]]);           // west (main gate)
  wallRun(false, X1, Z0, Z1, [[GZ, 8]]);                // east (small gate)
  // plain piers along the wall every 24 m (not at the gates)
  const piers = [];
  for (let x = X1 + 12; x < X0; x += 24) { piers.push([x, (WALL_H + .7) / 2, Z0]); if (Math.abs(x - MID_X) > 8) piers.push([x, (WALL_H + .7) / 2, Z1]); }
  for (let z = Z0 + 12; z < Z1; z += 24) if (Math.abs(z - GZ) > 8) piers.push([X0, (WALL_H + .7) / 2, z], [X1, (WALL_H + .7) / 2, z]);
  instanced(box(1.3, WALL_H + .7, 1.3), mats.stone, piers);

  // ---- gates: two stone piers with pyramid tops and a lintel; the main gate carries the name ----
  // alongX: the wall runs along x (the north gate); otherwise along z (the west and east gates)
  const gate = (cx, cz, alongX, width, h, signs) => {
    const at = off => alongX ? [cx + off, cz] : [cx, cz + off];
    for (const s of [-1, 1]) {
      const [x, z] = at(s * (width / 2 + 1.6));
      add(worldBox(3, h, 3), mats.stone, x, h / 2, z);
      add(box(3.5, .5, 3.5), capMat, x, h + .25, z);
      add(cylinder(0, .9, 1.4, 4), capMat, x, h + 1.2, z, o => o.rotation.y = Math.PI / 4);
      solid(x, z, 3, 3);
    }
    const [lx, lz] = at(0), span = width + 6.4, lh = signs ? 2.6 : 1.5;
    add(worldBox(alongX ? span : 1.6, lh, alongX ? 1.6 : span), mats.stone, lx, h - lh / 2 + .5, lz);
    add(box(alongX ? span + .4 : 2, .3, alongX ? 2 : span + .4), capMat, lx, h + .65, lz);
    if (!signs) return;
    for (const [ry, dir] of alongX ? [[0, 1], [Math.PI, -1]] : [[Math.PI / 2, 1], [-Math.PI / 2, -1]]) {
      for (const [text, y] of signs) {
        const off = .83 * dir;
        add(new THREE.PlaneGeometry(5.2, 1.14), signMaterial(text), alongX ? lx : lx + off, y, alongX ? lz + off : lz, o => o.rotation.y = ry, true);
      }
    }
  };
  gate(X0, GZ, false, GATE_W, 7.5, [['JANNAT AL-BAQI', 7.12], ['بَقِيعُ الغَرْقَد', 5.98]]);
  gate(MID_X, Z1, true, 8, 5.5, null);
  gate(X1, GZ, false, 8, 5.5, null);

  // a small gatehouse inside the main gate, where the attendants sit
  const house = [X0 - 7, GZ + 14, 5, 4];
  add(worldBox(house[2], 3.2, house[3]), mats.stone, house[0], 1.6, house[1]);
  add(box(house[2] + .6, .4, house[3] + .6), capMat, house[0], 3.4, house[1]);
  solid(house[0], house[1], house[2], house[3]);

  // ---- blocks of graves: cells between the paths, solid (visitors walk on the paths) ----
  const cells = [];
  for (let i = 0; i < XE.length - 1; i++) for (let j = 0; j < ZE.length - 1; j++) {
    const xw = XE[i] - (i === 0 ? 4 : PATH_W / 2), xe = XE[i + 1] + (i === XE.length - 2 ? 4 : PATH_W / 2);
    const zs = ZE[j] + (j === 0 ? 4 : PATH_W / 2), zn = ZE[j + 1] - (j === ZE.length - 2 ? 4 : PATH_W / 2);
    cells.push({ xw, xe, zs, zn });
    solid((xw + xe) / 2, (zs + zn) / 2, xw - xe, zn - zs);
  }

  // the low enclosures: a stone border round a raised plot with a few plain stones
  const sites = Object.values(BAQI_SITES), graves = [];
  for (const [sx, sz, sw, sd] of sites) {
    add(box(sw, .3, sd), lambert(0xa8957a, { roughness: 1 }), sx, GROUND_TOP + .15, sz, null, true);
    for (const s of [-1, 1]) {
      add(worldBox(sw + .5, .6, .45), mats.stone, sx, GROUND_TOP + .3, sz + s * (sd / 2 + .1));
      add(worldBox(.45, .6, sd + .5), mats.stone, sx + s * (sw / 2 + .1), GROUND_TOP + .3, sz);
    }
    const n = Math.max(2, Math.round(sw / 1.5));
    for (let k = 0; k < n; k++) graves.push([sx - sw / 2 + (k + .5) * sw / n, GROUND_TOP + .3, sz, Math.min(1, (sd - 1) / 2.2), 0]);
  }
  const keepClear = (x, z) => sites.some(([sx, sz, sw, sd]) => Math.abs(x - sx) < sw / 2 + 2.2 && Math.abs(z - sz) < sd / 2 + 2.2)
    || (Math.abs(x - house[0]) < house[2] / 2 + 2 && Math.abs(z - house[1]) < house[3] / 2 + 2);

  // the graves: bodies lie north-south (head to the north, facing the qibla), so each plot is longer along z.
  // Rows are slightly uneven, with gaps; see baqiGraves.js for how each one looks.
  for (const c of cells) {
    for (let x = c.xw - 1.4; x > c.xe + 1.4; x -= 1.55) {
      const rowJitter = (rand() - .5) * .35;
      for (let z = c.zs + 2; z < c.zn - 2; z += 3.3) {
        if (rand() < .07) continue;                       // gaps between graves
        const gx = x + rowJitter + (rand() - .5) * .25, gz = z + (rand() - .5) * .5;
        if (keepClear(gx, gz)) continue;
        graves.push([gx, GROUND_TOP, gz, .88 + rand() * .22, (rand() - .5) * .1]);
      }
    }
  }
  const graveField = buildGraves(graves);

  // ---- lamp posts along the main paths (the lamp heads light up at night) ----
  const lamps = [];
  for (let x = X0 - 40; x > X1 + 20; x -= 60) lamps.push([x, GZ + 2]);
  for (let z = Z0 + 40; z < Z1 - 10; z += 60) for (const x of PATH_X) lamps.push([x + 2, z]);
  instanced(cylinder(.1, .13, 7.6, 8), lambert(0x3a3a3a), lamps.map(([x, z]) => [x, 3.8, z]));
  instanced(box(.7, .5, .7), mats.win, lamps.map(([x, z]) => [x, 7.8, z]), false);

  return { graves: graveField.count, update: (px, pz) => graveField.update(px, pz) };
}
