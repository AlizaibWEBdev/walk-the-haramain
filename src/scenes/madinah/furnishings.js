/* Things you see everywhere in Masjid an-Nabawi (from visitor videos and photos):
 * Zamzam water coolers with cup dispensers, Quran bookshelves against the columns,
 * numbered shoe racks inside the doors, and small brass lanterns on the columns.
 * Positions are a simplified pattern, not a survey of the real hall. */
import * as THREE from 'three';
import { box, cylinder, instanced, canvasTexture } from '../../core/helpers.js';
import { mats, woodTexture } from '../../core/materials.js';
import { solid } from '../../core/collision.js';
import { onTimeOfDay } from '../../core/timeOfDay.js';
import { WALLS, inCourtyard, inMosque, nearDoorway, nearMinaret, WALL_X, WALL_N } from './layout.js';
import { FLOOR, BAY, IN_X, IN_Z0, IN_Z1, COL_X, COL_Z0, COL_Z1, BARRIER, MINBAR, inChamber, indoor, reserve, inside, giltInside } from './hall.js';

/* ---------- textures ---------- */

// cooler body: cream with a green "Zamzam" band (twice around)
const zamzamTex = canvasTexture(256, 128, (g, w, h) => {
  g.fillStyle = '#eee7d6';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#d8cfba';
  g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
  g.fillStyle = '#1d6a47';
  g.fillRect(0, 44, w, 40);
  g.fillStyle = '#d4b25a';
  g.fillRect(0, 42, w, 2); g.fillRect(0, 84, w, 2);
  g.fillStyle = '#f6efd8';
  g.textAlign = 'center';
  for (const cx of [w / 4, w * 3 / 4]) {
    g.font = 'bold 19px "Traditional Arabic", "Segoe UI", Arial, sans-serif';
    g.fillText('ماء زمزم', cx, 64);
    g.font = 'bold 10px Arial, sans-serif';
    g.fillText('ZAMZAM WATER', cx, 79);
  }
}, 1, 1, 0, 2);

// rows of Qurans: green, maroon and navy covers with gold lettering on the spines
const booksTex = woodTexture((g, w, h) => {
  const rows = 3, rh = (h - 16) / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = 8 + r * rh;
    g.fillStyle = '#1c120a';
    g.fillRect(10, y0 + 4, w - 20, rh - 10);
    let seed = r * 97 + 13;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let x = 12; x < w - 14;) {
      const bw = 5 + rand() * 4, bh = rh - 14 - rand() * 8;
      g.fillStyle = ['#1f5c3f', '#6d1f27', '#203a5c', '#2c5e46', '#7a2a2a'][rand() * 5 | 0];
      g.fillRect(x, y0 + rh - 6 - bh, bw - 1, bh);
      g.fillStyle = 'rgba(216,180,90,.9)';
      g.fillRect(x + 1, y0 + rh - 6 - bh + 4, bw - 3, 1.5);
      g.fillRect(x + 1, y0 + rh - 14, bw - 3, 1.5);
      x += bw;
    }
  }
}, 256, 176);

// shoe rack: numbered cubbies, some with shoes in them
const rackTex = woodTexture((g, w, h) => {
  const cols = 8, rows = 4, cw = (w - 12) / cols, ch = (h - 12) / rows;
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.textAlign = 'center';
  g.font = 'bold 7px Arial, sans-serif';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = 6 + c * cw, y = 6 + r * ch;
    g.fillStyle = '#140d07';
    g.fillRect(x + 2, y + 8, cw - 4, ch - 10);
    g.fillStyle = '#efe6cf';
    g.fillRect(x + cw / 2 - 7, y + 1, 14, 7);
    g.fillStyle = '#2b2b2b';
    g.fillText(String(100 + r * cols + c), x + cw / 2, y + 7);
    if (rand() < .55) {                                        // a pair of shoes or sandals
      g.fillStyle = ['#2a2420', '#6b4b2e', '#8a8378', '#1e1e1e'][rand() * 4 | 0];
      g.beginPath(); g.ellipse(x + cw / 2 - 5, y + ch - 7, 4, 3, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x + cw / 2 + 5, y + ch - 7, 4, 3, 0, 0, 7); g.fill();
    }
  }
}, 256, 122);

const plainWood = woodTexture(() => {});

/* ---------- pieces (each geometry stands on y = 0 and faces +z) ---------- */

const moved = (geo, x, y, z) => { geo.translate(x, y, z); return geo; };

function zamzamCoolers(list) {
  const lid = new THREE.SphereGeometry(.42, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  instanced(moved(box(.8, .35, .8), 0, .175, 0), inside(0x3c3d40), list);                          // stand
  instanced(moved(cylinder(.42, .42, 1.05, 20), 0, .875, 0), indoor(zamzamTex, .12), list);
  instanced(moved(lid, 0, 1.4, 0), inside(0xf3eee2), list);
  instanced(moved(box(.12, .1, .16), 0, .56, .46), giltInside, list, false);                        // tap
  instanced(moved(box(.32, .04, .22), 0, .4, .44), inside(0x9a9fa4), list, false);                // drip tray
  instanced(moved(cylinder(.075, .075, .8, 10), .62, .95, .12), inside(0xf2f6f8), list, false);   // stack of paper cups
  instanced(moved(box(.36, .55, .36), -.66, .275, 0), inside(0x7f878f), list);                     // used-cups bin
}

function bookshelves(list) {
  const wood = indoor(plainWood, .12), books = indoor(booksTex, .18);
  instanced(moved(box(2.2, 1.5, .55), 0, .75, 0), [wood, wood, wood, wood, books, books], list);
}

function shoeRacks(list) {
  const wood = indoor(plainWood, .12), cubbies = indoor(rackTex, .18);
  instanced(moved(box(4, 1.9, .7), 0, .95, 0), [wood, wood, wood, wood, cubbies, cubbies], list);
}

// one glass panel of a lantern: brass frame, a pointed arch of warm glass, pierced brass above it
const lanternPanel = canvasTexture(64, 128, (g, w, h) => {
  g.fillStyle = '#b8902e';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffe6a8';
  g.beginPath();
  g.moveTo(10, 120); g.lineTo(10, 46);
  g.quadraticCurveTo(10, 24, 32, 12); g.quadraticCurveTo(54, 24, 54, 46);
  g.lineTo(54, 120); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(150,110,30,.9)';                       // thin glazing bars
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(32, 14); g.lineTo(32, 120); g.moveTo(10, 70); g.lineTo(54, 70); g.stroke();
  g.fillStyle = '#7a5a18';                                      // frame edges
  g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
}, 6, 1);
const turned = (pts, n = 6) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);

/** Six-sided brass lanterns on short arms: glass panels, a domed cap, a ring and a drop finial. */
function columnLanterns(list) {
  const glass = inside(0xffffff, { map: lanternPanel, emissiveMap: lanternPanel, emissive: 0xffe2a0, side: THREE.DoubleSide });
  onTimeOfDay(t => glass.emissiveIntensity = .35 + t.nightLights * .75);   // lit indoors all day, brighter at night
  const body = new THREE.CylinderGeometry(.24, .2, .62, 6, 1, true);
  body.rotateY(Math.PI / 6);
  instanced(moved(body, 0, .32, .26), glass, list, false);
  instanced(moved(turned([[.001, 1], [.06, .84], [.2, .74], [.29, .63], [.27, .61]]), 0, 0, .26), giltInside, list, false);   // domed cap
  instanced(moved(turned([[.25, .02], [.12, -.1], [.05, -.22], [.001, -.36]]), 0, 0, .26), giltInside, list, false);         // base and drop
  instanced(moved(box(.06, .06, .34), 0, 1.03, .03), giltInside, list, false);                                               // arm
  instanced(moved(box(.18, .26, .04), 0, .98, -.12), giltInside, list, false);                                                                     // wall plate
}

/* ---------- placing ---------- */

const overlaps = (x, z, hw, hd, x0, x1, z0, z1) => x + hw > x0 && x - hw < x1 && z + hd > z0 && z - hd < z1;

/** Is a column standing at (x, z)? (Same rule as interior.js, which leaves out the chamber and doorways.) */
function hasColumn(x, z) {
  if (inChamber(x, z, .5) || inCourtyard(x, z) || nearMinaret(x, z, 1)) return false;
  return inMosque(x, z, 4.5) && !nearDoorway(x, z, 6, 7);
}

/** Free floor for a piece hw × hd (half sizes) at (x, z): away from the chamber barrier and the minbar. */
function free(x, z, hw, hd) {
  if (overlaps(x, z, hw, hd, BARRIER.x0 - 1, BARRIER.x1 + 1, BARRIER.z0 - 1, BARRIER.z1 + 1)) return false;
  if (overlaps(x, z, hw, hd, MINBAR.x - 2, MINBAR.x + 2, MINBAR.z - 4.5, MINBAR.z + 4.5)) return false;
  if (inCourtyard(x, z, Math.max(hw, hd))) return false;
  return true;
}

/** Put one piece on the floor: blocks the player and keeps worshippers off it. */
function place(list, x, z, w, d, ry = 0, y = FLOOR) {
  const turned = Math.abs(Math.sin(ry)) > .5, hw = (turned ? d : w) / 2, hd = (turned ? w : d) / 2;
  list.push([x, y, z, 1, 1, 1, ry]);
  solid(x, z, hw * 2, hd * 2);
  reserve(x, z, hw, hd);
}

export function buildFurnishings() {
  // Zamzam coolers on the north side of some columns (the hall faces south, so they are behind the rows)
  const coolers = [];
  for (let z = -16; z <= WALL_N - 21; z += 32) for (let x = -144; x <= 144; x += 24) {
    if (hasColumn(x, z) && free(x, z + 1.3, .9, .5)) place(coolers, x, z + 1.3, 1.7, .9);
  }
  // and outside, in pairs against the outer walls between the gates
  for (const x of [-100, -51, -15, 15, 51, 100]) for (const s of [-.9, .9]) place(coolers, x + s, WALL_N + 1.7, 1.7, .9, 0, 0);
  for (const z of [16, 70, 130, 188, 236]) for (const s of [-.9, .9]) place(coolers, WALL_X + 1.7, z + s, 1.7, .9, Math.PI / 2, 0);
  for (const z of [31, 90, 150, 210, 262]) for (const s of [-.9, .9]) place(coolers, -WALL_X - 1.7, z + s, 1.7, .9, -Math.PI / 2, 0);
  zamzamCoolers(coolers);

  // Quran shelves against the columns
  const shelves = [];
  for (let z = -32; z <= WALL_N - 21; z += 32) for (let x = -COL_X; x <= COL_X; x += 2 * BAY) {
    if (hasColumn(x, z) && free(x, z + 1.08, 1.1, .28)) place(shelves, x, z + 1.08, 2.2, .55);
  }
  bookshelves(shelves);

  // shoe racks inside each doorway, on both sides (racks that would meet between two doors become one)
  const racks = [], offsets = [];
  const nearby = (a, b) => Math.abs(a - b) < 4;
  for (const wall of WALLS) {
    const at = [], lo = Math.min(wall.from, wall.to) + 3.7, hi = Math.max(wall.from, wall.to) - 3.7;
    for (const d of wall.doors) for (const s of [-1, 1]) {
      const v = d + s * 6.6, other = at.findIndex(a => nearby(a, v));
      if (v < lo || v > hi) continue;
      if (other >= 0) at[other] = (at[other] + v) / 2; else at.push(v);
    }
    offsets.push([wall, at]);
  }
  for (const [{ alongX, at: line, out }, at] of offsets) for (const v of at) {
    const inner = line - out * 1.56;                                  // against the inside face of the wall
    if (alongX) place(racks, v, inner, 4, .7, out > 0 ? Math.PI : 0);
    else place(racks, inner, v, 4, .7, out > 0 ? -Math.PI / 2 : Math.PI / 2);
  }
  shoeRacks(racks);

  // brass lanterns on the piers above the gold capitals (plate on the impost block): a pair on every column of the
  // Ottoman-era hall (north and south faces), one facing the qibla on the columns of the expansion
  const lamps = [], old = (x, z) => Math.abs(x) <= 64 && z <= 40;
  for (let x = -COL_X; x <= COL_X; x += BAY) for (let z = COL_Z0; z <= COL_Z1; z += BAY) {
    if (!hasColumn(x, z)) continue;
    lamps.push([x, 7.18, z - 1.03, 1.25, 1.25, 1.25, Math.PI]);
    if (old(x, z)) lamps.push([x, 7.18, z + 1.03, 1.25, 1.25, 1.25, 0]);
  }
  columnLanterns(lamps);
}
