/* Masjid an-Nabawi: outer walls, gates, roof (open over the two courtyards) and roof domes.
 * The Green Dome and the minarets have their own files.
 * Look (from reference renders): pinkish-beige stone blocks over a darker granite base, arches of
 * alternating navy and white stone with lattice in their heads, twin white columns with gold capitals,
 * round striped rosettes, and a white arcaded band under the roof. */
import * as THREE from 'three';
import { add, addObject, box, cylinder, lambert, instanced, litTextures, canvasTexture, repeated, worldBox } from '../../core/helpers.js';
import { mats, signMaterial } from '../../core/materials.js';
import { paintPhoto, photoDetail } from '../../core/photos.js';
import { solid } from '../../core/collision.js';
import { glowAtNight } from '../../core/timeOfDay.js';
import { DOME_X, DOME_Z, ROOF_Y, WALLS, COURTYARDS, inCourtyard, SLIDING_DOMES, WALL_X, WALL_S, WALL_N, OLD_X, WING_S } from './layout.js';
import { buildGreenDome, buildWhiteDome, WHITE_DOME_X } from './greenDome.js';
import { buildMinarets } from './minarets.js';

const BAY = 8, WALL_H = 20, DOOR = 8, DOOR_H = 13;
const NAVY = '#2f3747', WHITE = '#f4f1ea', STONE = '#d9c2a7', GRANITE = '#a8847a', OLD_STONE = '#c7aea6', OLD_GRANITE = '#8f7b7a';

/** Pointed arch outline from (x0..x1), rising to yTop, springing at ySpring, down to yBottom. */
function archPath(g, x0, x1, yTop, ySpring, yBottom, begin = true) {
  if (begin) g.beginPath();
  g.moveTo(x0, yBottom);
  g.lineTo(x0, ySpring);
  g.quadraticCurveTo(x0, yTop + (ySpring - yTop) * .25, (x0 + x1) / 2, yTop);
  g.quadraticCurveTo(x1, yTop + (ySpring - yTop) * .25, x1, ySpring);
  g.lineTo(x1, yBottom);
  g.closePath();
}

/** Alternating navy / white wedges around an arch (clipped to the ring between two arch outlines). */
function voussoirs(g, outer, inner, cx, cy, n) {
  g.save();
  g.beginPath(); outer(false); inner(false);
  g.clip('evenodd');
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI + i * Math.PI / n;
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 600, a0, a0 + Math.PI / n); g.closePath();
    g.fillStyle = i % 2 ? NAVY : WHITE;
    g.fill();
  }
  g.restore();
}

/** Diamond lattice (mashrabiya) over a dark or glowing fill, inside the current clip. */
function lattice(g, x0, y0, x1, y1, lit, glow = '#ffc46a', dark = '#555a61', step = 12) {
  g.fillStyle = lit ? glow : dark;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (lit) return;
  g.strokeStyle = '#f6f2ea';
  g.lineWidth = 3;
  for (let x = x0 - (y1 - y0); x < x1 + (y1 - y0); x += step) {
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (y1 - y0), y1); g.stroke();
    g.beginPath(); g.moveTo(x, y1); g.lineTo(x + (y1 - y0), y0); g.stroke();
  }
}

/** Round rosette of navy and white wedges. */
function rosette(g, cx, cy, r) {
  for (let i = 0; i < 12; i++) {
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, i * Math.PI / 6, (i + 1) * Math.PI / 6); g.closePath();
    g.fillStyle = i % 2 ? NAVY : WHITE; g.fill();
  }
  g.beginPath(); g.arc(cx, cy, r * .45, 0, 7); g.fillStyle = WHITE; g.fill();
  g.beginPath(); g.arc(cx, cy, r * .2, 0, 7); g.fillStyle = NAVY; g.fill();
}

/* ---- facade: one bay is 8 wide × 20 high (256 × 640, 32 px per unit) ---- */
const SPRING = 335, ARCH_TOP = 232, BAND = 392, OPENING = 410, PLINTH = 560;
const outerArch = (g, begin) => archPath(g, 26, 230, ARCH_TOP, SPRING, PLINTH, begin);
const innerArch = (g, begin) => archPath(g, 50, 206, ARCH_TOP + 26, SPRING + 8, PLINTH, begin);

/** One facade bay. old = the Ottoman-era walls: pink-grey brick-like stone, a gold band, orange carved doors. */
function facadeTexture(old) {
const stone = old ? OLD_STONE : STONE;
const t = litTextures(256, 640, (g, w, h, lit) => {
  g.fillStyle = lit ? '#000' : stone;
  g.fillRect(0, 0, w, h);
  if (!lit) {
    // stone blocks (smaller, brick-like courses on the old walls, each block a slightly different shade)
    const course = old ? 12 : 24, block = old ? 28 : 64;
    for (let y = 112, row = 0; y < PLINTH; y += course, row++) {
      for (let x = (row % 2) * block / 2 - block; x < w; x += block) {
        g.fillStyle = `rgba(${old ? '120,90,95' : '110,78,58'},${(Math.random() * .12).toFixed(3)})`;
        g.fillRect(x, y, block, course);
      }
      g.fillStyle = old ? 'rgba(235,225,220,.55)' : 'rgba(110,78,58,.28)';
      g.fillRect(0, y, w, old ? 1.5 : 2);
      for (let x = (row % 2) * block / 2; x < w; x += block) g.fillRect(x, y, old ? 1.5 : 2, course);
    }
    // white arcaded band under the roof: cornice, small arches, blue-grey line
    g.fillStyle = '#efeae0'; g.fillRect(0, 0, w, 112);
    g.fillStyle = '#d8d1c4'; g.fillRect(0, 12, w, 4);
    for (let x = 6; x < w; x += 16) g.fillRect(x, 0, 8, 10);           // dentils
    g.fillStyle = '#5f7090'; g.fillRect(0, 104, w, 6);
    if (old) {                                                        // gold band along the wall
      g.fillStyle = '#c9a23a'; g.fillRect(0, 112, w, 9);
      g.fillStyle = '#8a6a1e'; for (let x = 4; x < w; x += 12) g.fillRect(x, 115, 6, 3);
    }
  }
  for (let i = 0; i < 4; i++) {
    const x0 = i * 64 + 16;
    g.save();
    archPath(g, x0, x0 + 32, 34, 52, 94);
    g.clip();
    lattice(g, x0, 30, x0 + 32, 94, lit, '#ffd79a', '#6a6863', 8);
    g.restore();
  }
  // the big arch: white frame, striped voussoirs, lattice head, inscription band, grilled opening
  if (!lit) {
    outerArch(g); g.fillStyle = WHITE; g.fill();
    voussoirs(g, b => outerArch(g, b), b => innerArch(g, b), 128, SPRING, 15);
  }
  g.save();
  innerArch(g); g.clip();
  lattice(g, 0, 200, w, BAND, lit);
  if (!lit) {
    g.fillStyle = '#f4efe4'; g.fillRect(0, BAND, w, OPENING - BAND);
    g.fillStyle = '#1f6b47'; g.fillRect(0, BAND + 7, w, 4);
    g.fillStyle = '#c9a23a'; for (let x = 60; x < 200; x += 14) g.fillRect(x, BAND + 8, 4, 2);
  }
  g.fillStyle = lit ? '#c98a44' : old ? '#b5652f' : '#3b322b';
  g.fillRect(0, OPENING, w, PLINTH - OPENING);
  if (!lit && old) {                                                  // orange carved double doors
    g.strokeStyle = '#7a3c16'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(w / 2, OPENING); g.lineTo(w / 2, PLINTH); g.stroke();
    for (const x0 of [56, 132]) for (let y = OPENING + 10; y < PLINTH - 20; y += 46) {
      g.strokeRect(x0, y, 68, 38);
      g.beginPath(); g.arc(x0 + 34, y + 19, 12, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(x0 + 34, y + 3); g.lineTo(x0 + 50, y + 19); g.lineTo(x0 + 34, y + 35); g.lineTo(x0 + 18, y + 19); g.closePath(); g.stroke();
    }
  } else if (!lit) {
    g.strokeStyle = '#c9a23a'; g.lineWidth = 2;
    for (let k = -200; k < w + 200; k += 16) {
      g.beginPath(); g.moveTo(k, OPENING); g.lineTo(k + 150, PLINTH); g.stroke();
      g.beginPath(); g.moveTo(k, PLINTH); g.lineTo(k + 150, OPENING); g.stroke();
    }
  }
  g.restore();
  if (!lit) {
    rosette(g, 0, 196, 24); rosette(g, w, 196, 24);                        // between the arches (half at each edge)
    g.fillStyle = old ? OLD_GRANITE : GRANITE; g.fillRect(0, PLINTH, w, h - PLINTH);   // granite base
    g.fillStyle = 'rgba(60,40,35,.35)';
    g.fillRect(0, PLINTH, w, 5);
    for (let y = PLINTH + 28; y < h; y += 28) g.fillRect(0, y, w, 2);
    for (let x = 0; x < w; x += 64) g.fillRect(x, PLINTH, 2, h - PLINTH);
  }
}, 1, 1, 2);

// real stone grain on the wall and base (not on the arch, lattice or white band)
paintPhoto(t.map, 'limestone.jpg', (g, w, h, img) => {
  g.save();
  g.beginPath();
  g.rect(0, 112, w, h - 112);
  outerArch(g, false);
  g.clip('evenodd');
  for (let y = 112; y < h; y += w) photoDetail(g, img, 0, y, w, w, .9);
  g.restore();
});
return t;
}
const facades = { new: facadeTexture(false), old: facadeTexture(true) };

// twin white columns with gold capitals stand in front of the piers between the arches
const facadeColumns = [];

function wall(x, z, len, rot, outward, old) {
  const s = mats.stone, facade = old ? facades.old : facades.new;
  const f = lambert(0xffffff, {
    map: repeated(facade.map, len / BAY, 1),
    emissiveMap: repeated(facade.glow, len / BAY, 1),
    emissive: 0xffffff, emissiveIntensity: 0,
  });
  glowAtNight(f, .9);
  add(worldBox(len, WALL_H, 2.4, 4, [0, 1, 2, 3]), [s, s, s, s, f, f], x, WALL_H / 2, z, o => o.rotation.y = rot);

  // where the bays start depends on which face is outside (texture u runs differently on each face)
  const alongX = rot === 0, mid = alongX ? x : z, fixed = alongX ? z : x;
  const fromLow = alongX ? outward > 0 : outward < 0;
  for (let k = 1; k * BAY < len - .5; k++) {
    const at = fromLow ? mid - len / 2 + k * BAY : mid + len / 2 - k * BAY;
    for (const d of [-.55, .55]) {
      const along = at + d, out = fixed + outward * 1.6;
      facadeColumns.push(alongX ? [along, out] : [out, along]);
    }
  }
}

function buildFacadeColumns() {
  const at = y => facadeColumns.map(([x, z]) => [x, y, z]);
  instanced(box(.6, .5, .6), mats.gold, at(2.75));                                  // base
  instanced(cylinder(.24, .26, 6.3, 12), lambert(0xf3f1ec), at(6.15));             // white marble shaft
  instanced(new THREE.CylinderGeometry(.42, .26, .7, 8), mats.gold, at(9.65));      // gold capital
  instanced(box(.75, .3, .75), lambert(0xe9e4da), at(10.15));                       // impost
}

/** Small stepped merlons along the roof edge. */
function parapet() {
  const list = [];
  for (const { alongX, at, from, to, out } of WALLS) for (let v = from - .4; v <= to + .5; v += 1.6) {
    list.push(alongX ? [v, 0, at + out * .7] : [at + out * .7, 0, v]);
  }
  // and around the courtyards
  for (const [x0, x1, z0, z1] of COURTYARDS) {
    for (let x = x0; x <= x1 + .01; x += 1.6) list.push([x, 0, z0], [x, 0, z1]);
    for (let z = z0 + 1.6; z < z1; z += 1.6) list.push([x0, 0, z], [x1, 0, z]);
  }
  const cream = lambert(0xece0c8);
  instanced(box(.9, .8, .5), cream, list.map(p => [p[0], ROOF_Y + .4, p[2]]));
  instanced(box(.45, .5, .5), cream, list.map(p => [p[0], ROOF_Y + 1.05, p[2]]));
}

// roof tiles: pale stone squares with darker joints, one per 8 × 8 bay
const roofTiles = canvasTexture(64, 64, (g, w, h) => {
  g.fillStyle = '#b9b4aa'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(80,76,70,.45)';
  g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
  g.fillRect(0, h / 2, w, 1); g.fillRect(w / 2, 0, 1, h);
});

/** Flat roof, open over the courtyards. Planes facing up (the ceiling inside hides them from below). */
function roof() {
  const mat = (w, d) => lambert(0xffffff, { map: repeated(roofTiles, w / 8, d / 8), shadowSide: THREE.DoubleSide });
  const piece = (x0, x1, z0, z1) => add(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat(x1 - x0, z1 - z0), (x0 + x1) / 2, ROOF_Y, (z0 + z1) / 2, o => o.rotation.x = -Math.PI / 2);
  const X = WALL_X + 1, OX = OLD_X + 1, S = WALL_S - 1, N = WALL_N + 1, WS = WING_S - 1;
  const [[ax0, ax1, cz0, cz1], [bx0, bx1]] = COURTYARDS;
  piece(-X, X, cz1, N);                                                       // the King Fahd expansion
  piece(-X, -OX, WS, cz1); piece(OX, X, WS, cz1);                             // south ends of its wings
  piece(-OX, ax0, cz0, cz1); piece(ax1, bx0, cz0, cz1); piece(bx1, OX, cz0, cz1);   // between the courtyards
  piece(-OX, OX, S, cz0);                                                     // the Ottoman-era hall
  // edges: along every outer wall and around the courtyard openings
  const edge = lambert(0xece0c8);
  for (const { alongX, at, from, to, out } of WALLS) {
    const len = Math.abs(to - from) + 2, mid = (from + to) / 2, line = at + out * .5;
    if (alongX) add(box(len, 1.1, 1), edge, mid, ROOF_Y - .5, line); else add(box(1, 1.1, len), edge, line, ROOF_Y - .5, mid);
  }
  for (const [x0, x1, z0, z1] of COURTYARDS) {
    add(box(x1 - x0 + .8, 1.6, .8), edge, (x0 + x1) / 2, ROOF_Y - .4, z0); add(box(x1 - x0 + .8, 1.6, .8), edge, (x0 + x1) / 2, ROOF_Y - .4, z1);
    add(box(.8, 1.6, z1 - z0), edge, x0, ROOF_Y - .4, (z0 + z1) / 2); add(box(.8, 1.6, z1 - z0), edge, x1, ROOF_Y - .4, (z0 + z1) / 2);
  }
  // each sliding dome runs north on a pair of rails onto the roof beside it
  const rails = SLIDING_DOMES.flatMap(([x, z]) => [[x - 4.6, ROOF_Y + .1, z + 8], [x + 4.6, ROOF_Y + .1, z + 8]]);
  instanced(box(.35, .2, 22), lambert(0x6d6a66), rails, false);
}

/** One outer wall run (see WALLS in layout.js), with doorways. */
function wallRun({ name, alongX, at: fixed, from, to, out: outward, doors }) {
  const old = name === 'qibla' || name.startsWith('old');           // walls of the Ottoman-era hall
  const segment = (a, b) => {
    if (b - a <= 0) return;
    const len = b - a, mid = (a + b) / 2;
    if (alongX) { wall(mid, fixed, len, 0, outward, old); solid(mid, fixed, len, 2.4); }
    else { wall(fixed, mid, len, Math.PI / 2, outward, old); solid(fixed, mid, 2.4, len); }
  };
  let cur = from;
  for (const d of [...doors].sort((a, b) => a - b)) {
    segment(cur, d - DOOR / 2);
    // wall above the doorway
    add(worldBox(DOOR, WALL_H - DOOR_H, 2.4), mats.stone, alongX ? d : fixed, (WALL_H + DOOR_H) / 2, alongX ? fixed : d, o => o.rotation.y = alongX ? 0 : Math.PI / 2);
    cur = d + DOOR / 2;
  }
  segment(cur, to);
}

/* ---- gates: a projecting portal with a carved white frame, striped arch over the door, twin columns
 * on each side, gold doors standing open, and the gate's name above ---- */
const PORTAL_W = DOOR + 4.4, PORTAL_H = 17;
const portalTex = canvasTexture(248, 340, (g, w, h) => {   // 20 px per unit
  const doorL = 44, doorR = 204, doorTop = h - DOOR_H * 20;
  g.fillStyle = '#f3efe7'; g.fillRect(0, 0, w, h);
  // carved frame: lattice of small diamonds
  g.save();
  g.beginPath(); g.rect(0, 0, w, h); g.rect(20, 20, w - 40, h - 20); g.clip('evenodd');
  g.strokeStyle = '#cfc6b6'; g.lineWidth = 1.5;
  for (let k = -h; k < w + h; k += 8) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke(); g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); }
  g.restore();
  g.strokeStyle = '#d9cfbd'; g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 20);
  // striped arch over the door, lattice in its head, gold band
  const outer = b => archPath(g, doorL - 14, doorR + 14, 30, doorTop - 6, doorTop + 20, b);
  const inner = b => archPath(g, doorL + 4, doorR - 4, 52, doorTop - 4, doorTop + 20, b);
  voussoirs(g, outer, inner, w / 2, doorTop, 13);
  g.save(); inner(); g.clip(); lattice(g, 0, 40, w, doorTop, false); g.restore();
  g.fillStyle = '#c9a23a'; g.fillRect(doorL, doorTop - 16, doorR - doorL, 16);
  g.fillStyle = '#1f6b47'; g.fillRect(doorL + 6, doorTop - 12, doorR - doorL - 12, 8);
  // the doorway itself is cut out
  g.globalCompositeOperation = 'destination-out';
  g.fillRect(doorL, doorTop, doorR - doorL, h - doorTop);
  g.globalCompositeOperation = 'source-over';
}, 1, 1, 0, 2);

const goldDoorTex = canvasTexture(128, 310, (g, w, h) => {
  g.fillStyle = '#b8902e'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e2c26a'; g.fillRect(6, 6, w - 12, h - 12);
  g.fillStyle = '#5a4416'; g.fillRect(14, 14, w - 28, h - 28);
  g.strokeStyle = '#e8c870'; g.lineWidth = 2.5;
  for (let y = 14; y < h - 14; y += 14) for (let x = 14; x < w - 14; x += 14) { g.beginPath(); g.arc(x + 7, y + 7, 6, 0, 7); g.stroke(); }
  g.beginPath(); g.arc(w / 2, h / 2, 26, 0, 7); g.fillStyle = '#e2c26a'; g.fill();
  g.beginPath(); g.arc(w / 2, h / 2, 16, 0, 7); g.fillStyle = '#9c7a26'; g.fill();
});
const goldDoor = lambert(0xffffff, { map: goldDoorTex, emissive: 0x3a2a08, emissiveIntensity: .4 });

// All gates share their pieces: each piece is collected here and drawn as one instanced mesh.
const gateParts = new Map();
function buildGateParts() {
  for (const { geo, mat, shadow, list } of gateParts.values()) {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((matrix, i) => m.setMatrixAt(i, matrix));
    m.castShadow = shadow;
    m.receiveShadow = true;
    addObject(m);
  }
}

/* The historic gates of the Ottoman-era hall (Bab as-Salam, Bab al-Baqi, ...) have a tall carved portal
 * (pishtaq) rising above the wall: a lattice-carved frame, an inscription band, a pointed arch filled with
 * muqarnas over the gilded doors, rosettes in the spandrels, and a crown of merlons. */
const GRAND_W = PORTAL_W + 1.4, GRAND_H = 26;   // 13.8 wide: neighbouring gates are 14 m apart
const grandTex = canvasTexture(GRAND_W * 20, GRAND_H * 20, (g, w, h) => {
  const doorL = (w - DOOR * 20) / 2, doorR = w - doorL, doorTop = h - DOOR_H * 20;
  g.fillStyle = '#efe6de'; g.fillRect(0, 0, w, h);
  // carved frame: a band of fine diamond lattice all round
  g.save();
  g.beginPath(); g.rect(0, 0, w, h); g.rect(24, 24, w - 48, h - 24); g.clip('evenodd');
  g.fillStyle = '#e2d5ca'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#bba999'; g.lineWidth = 1.5;
  for (let k = -h; k < w + h; k += 7) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); }
  g.restore();
  g.strokeStyle = '#c9a23a'; g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 24);
  // inscription band: gold script-like strokes on green
  g.fillStyle = '#1f6b47'; g.fillRect(30, 32, w - 60, 30);
  g.strokeStyle = '#e2c26a'; g.lineWidth = 2.5;
  g.beginPath();
  for (let x = 40; x < w - 40; x += 3) g.lineTo(x, 47 + Math.sin(x * .45) * 5 + (x % 23 < 3 ? -9 : 0));
  g.stroke();
  // the arch: striped voussoirs, muqarnas in its head
  const top = 84, spring = 230, x0 = 46, x1 = w - 46;
  const outer = b => archPath(g, x0, x1, top, spring, doorTop, b);
  const inner = b => archPath(g, x0 + 16, x1 - 16, top + 18, spring + 6, doorTop, b);
  voussoirs(g, outer, inner, w / 2, spring, 17);
  g.save(); inner(); g.clip();
  g.fillStyle = '#d9cbbd'; g.fillRect(0, 0, w, h);
  for (let row = 0, y = top + 18; y < doorTop - 26; row++, y += 20) {     // rows of little niches, offset each row
    for (let x = x0 + 16 - (row % 2) * 9; x < x1; x += 18) {
      g.fillStyle = '#efe6de'; g.fillRect(x, y, 18, 20);
      g.beginPath(); g.moveTo(x + 2, y + 20); g.lineTo(x + 2, y + 10); g.quadraticCurveTo(x + 2, y + 2, x + 9, y + 1); g.quadraticCurveTo(x + 16, y + 2, x + 16, y + 10); g.lineTo(x + 16, y + 20); g.closePath();
      g.fillStyle = row % 2 ? '#a89584' : '#b8a693'; g.fill();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 2, y + 19, 14, 1);
    }
  }
  g.restore();
  g.fillStyle = '#c9a23a'; g.fillRect(doorL - 6, doorTop - 26, doorR - doorL + 12, 26);     // gold band over the doors
  g.fillStyle = '#1f6b47'; g.fillRect(doorL, doorTop - 21, doorR - doorL, 14);
  rosette(g, 30 + 16, 150, 16); rosette(g, w - 30 - 16, 150, 16);
  // the doorway itself is cut out
  g.globalCompositeOperation = 'destination-out';
  g.fillRect(doorL, doorTop, doorR - doorL, h - doorTop);
  g.globalCompositeOperation = 'source-over';
}, 1, 1, 0, 2);
const grandFront = lambert(0xffffff, { map: grandTex, alphaTest: .5 });

function gate(x, z, ry, label, grand = false) {
  const base = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
  const at = (px, py, pz) => base.clone().multiply(new THREE.Matrix4().makeTranslation(px, py, pz));
  // key: one shared piece; makeGeo is only called for the first gate
  const part = (key, makeGeo, mat, px, py, pz, shadow = true) => {
    if (!gateParts.has(key)) gateParts.set(key, { geo: makeGeo(), mat, shadow, list: [] });
    gateParts.get(key).list.push(at(px, py, pz));
  };
  const solidAt = (lx, lz, w, d) => {
    const turned = Math.abs(Math.sin(ry)) > .5;
    solid(x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry), turned ? d : w, turned ? w : d);
  };
  const FRONT = 1.2 + 1.4;   // the portal stands out from the wall
  const H = grand ? GRAND_H : PORTAL_H, W = grand ? GRAND_W : PORTAL_W, k = grand ? 'grand-' : '';
  for (const side of [-1, 1]) {
    const pw = (W - DOOR) / 2, px = side * (DOOR + pw) / 2;
    part(k + 'pier', () => worldBox(pw, H, 1.4), mats.stone, px, H / 2, 1.9);                 // piers
    solidAt(px, 1.9, pw, 1.4);
    for (const cx of [4.5, 5.25]) {                                                             // twin columns
      part('column', () => cylinder(.22, .24, 11, 12), columnWhite, side * cx, 6.2, FRONT + .35);
      part('capital', () => box(.55, .7, .55), mats.gold, side * cx, 12, FRONT + .35);
      part('foot', () => box(.55, .4, .55), mats.gold, side * cx, .5, FRONT + .35);
      solidAt(side * cx, FRONT + .35, .5, .5);
    }
    // gold door leaf, open and folded back against the inside of the doorway
    const lx = side * (DOOR / 2 - .2), lz = -1.2 - DOOR / 4;
    part('leaf', () => box(.25, DOOR_H, DOOR / 2 - .1), goldDoor, lx, DOOR_H / 2, lz);
    solidAt(lx, lz, .4, DOOR / 2);
  }
  part(k + 'lintel', () => worldBox(DOOR, H - DOOR_H, 1.4), mats.stone, 0, (H + DOOR_H) / 2, 1.9);   // over the door
  part(k + 'front', () => new THREE.PlaneGeometry(W, H), grand ? grandFront : portalFront, 0, H / 2, FRONT + .02, false);
  part(k + 'cornice', () => box(W + .6, .6, 1.8), corniceWhite, 0, H + .3, 2);
  if (grand) for (let m = -W / 2 + .6; m <= W / 2 - .5; m += 1.2) {                         // crown of merlons
    part('merlon', () => box(.7, .9, .5), corniceWhite, m, H + 1.05, 2.4);
    part('merlonTop', () => box(.35, .45, .5), corniceWhite, m, H + 1.72, 2.4);
  }
  for (const [d, y] of [[3.6, .06], [4.4, .03]]) part(k + 'step' + d, () => box(W + 2, y * 2, .8), stepGrey, 0, y, d + .4);   // steps
  if (label) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(grand ? 7 : 9, grand ? 1.55 : 2), signMaterial(label));
    sign.applyMatrix4(grand ? at(0, DOOR_H + 2.3, FRONT + .08) : at(0, 18.7, 1.25));
    addObject(sign);
  }
}
const columnWhite = lambert(0xf3f1ec), corniceWhite = lambert(0xf3efe7), stepGrey = lambert(0x9a9590);
const portalFront = lambert(0xffffff, { map: portalTex, alphaTest: .5 });

/* ---- the Ottoman roof: one small dome over each bay. Near the qibla wall they stand on octagonal drums with
 * little arched windows; further north they are low ribbed domes. Pale grey-white, each with a gold finial. ---- */
function ribbedDome(r, h, ribs) {
  const profile = [[1, 0], [.99, .18], [.94, .38], [.84, .58], [.68, .76], [.46, .9], [.22, .98], [0, 1.02]];
  const geo = new THREE.LatheGeometry(profile.map(([a, b]) => new THREE.Vector2(a * r, b * h)), ribs * 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const f = 1 + .05 * Math.pow(1 - Math.abs(Math.sin(Math.atan2(z, x) * ribs / 2)), 4);
    pos.setXYZ(i, x * f, pos.getY(i), z * f);
  }
  geo.computeVertexNormals();
  return geo;
}

const drumWindows = litTextures(512, 64, (g, w, h, lit) => {
  g.fillStyle = lit ? '#000' : '#efebe3';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    const x0 = i * 64 + 20;
    archPath(g, x0, x0 + 24, 12, 26, 54);
    g.fillStyle = lit ? '#ffcf82' : '#5d6168';
    g.fill();
  }
  if (!lit) { g.fillStyle = '#d3cabb'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 6, w, 6); }
});

function ottomanDomes() {
  const tall = [], low = [];
  for (let x = -56; x <= 56; x += 8) for (let z = -40; z <= -4; z += 8) {
    const nearGreen = Math.abs(x - DOME_X) <= 11 && Math.abs(z - DOME_Z) <= 11;
    const nearWhite = Math.abs(x - WHITE_DOME_X) <= 9 && Math.abs(z - DOME_Z) <= 9;
    if (nearGreen || nearWhite || inCourtyard(x, z, 3.5)) continue;
    (z <= -24 ? tall : low).push([x, z]);
  }
  const at = (list, y) => list.map(([x, z]) => [x, y, z]);
  const both = [...tall, ...low];
  const cream = lambert(0xe9e1d2), lead = lambert(0xe2e1dc, { roughness: .55 });
  instanced(box(6.6, .7, 6.6), cream, at(both, ROOF_Y + .35));                                    // square bay base
  const drum = new THREE.CylinderGeometry(2.75, 2.75, 1.8, 8, 1);
  drum.rotateY(Math.PI / 8);
  const drumMat = lambert(0xffffff, { map: drumWindows.map, emissiveMap: drumWindows.glow, emissive: 0xffffff, emissiveIntensity: 0 });
  glowAtNight(drumMat, .7);
  instanced(drum, drumMat, at(tall, ROOF_Y + 1.6));
  instanced(cylinder(2.95, 2.95, .25, 8), cream, at(tall, ROOF_Y + 2.6));                         // cornice
  instanced(ribbedDome(2.7, 2.6, 16), lead, at(tall, ROOF_Y + 2.7));
  instanced(ribbedDome(2.9, 1.9, 20), lead, at(low, ROOF_Y + .7));
  const tips = [...at(tall, ROOF_Y + 2.7 + 2.65), ...at(low, ROOF_Y + .7 + 1.94)];
  instanced(cylinder(.07, .12, .9, 6), mats.gold, tips.map(([x, y, z]) => [x, y + .4, z]), false);  // finials
  instanced(new THREE.SphereGeometry(.16, 8, 6), mats.gold, tips.map(([x, y, z]) => [x, y + .75, z]), false);
}

export function buildMasjid() {
  // outer walls and roof
  for (const w of WALLS) wallRun(w);
  buildFacadeColumns();
  roof();
  parapet();

  // gates (order from sources; exact spacing approximate)
  // only the best-known gates carry a name sign; the others are left unnamed
  const names = {
    north: { 0: 'King Fahd Gate' },
    oldWest: { [-38]: 'Bab as-Salam', [-24]: 'Bab Abu Bakr', [-10]: 'Bab ar-Rahmah' },
    oldEast: { [-38]: 'Bab al-Baqi', [-18]: 'Bab Jibril', 2: 'Bab an-Nisa' },
  };
  for (const { name, alongX, at, out, doors } of WALLS) for (const d of doors) {
    const ry = alongX ? (out > 0 ? 0 : Math.PI) : (out > 0 ? Math.PI / 2 : -Math.PI / 2);
    gate(alongX ? d : at, alongX ? at : d, ry, names[name]?.[d], name.startsWith('old'));
  }
  buildGateParts();

  // sliding roof domes, each over one bay of the hall (seen from inside in interior.js): gold base + cream dome
  const sliding = SLIDING_DOMES.map(([x, z]) => [x, ROOF_Y + .7, z]);
  instanced(new THREE.CylinderGeometry(4.4, 4.4, 1.4, 20, 1, true), mats.gold, sliding);   // open: seen from inside the hall
  instanced(new THREE.SphereGeometry(4, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), lambert(0xf3f0e8), sliding.map(p => [p[0], p[1] + .7, p[2]]));

  ottomanDomes();

  buildGreenDome();
  buildWhiteDome();
  buildMinarets();

  return { slidingDomes: sliding.length };
}
