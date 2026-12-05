/* Ground, roads, marble plaza, prayer carpets, mountains, the Archers' Hill and date palms. */
import * as THREE from 'three';
import { add, box, cylinder, lambert, instanced, repeated, macroVariation } from '../../core/helpers.js';
import { mats } from '../../core/materials.js';
import { solid, hill, groundAt } from '../../core/collision.js';
import { reflectsSky } from '../../core/sky.js';
import { fbm } from '../../core/noise.js';
import { photoTexture, photoDetail, LIMESTONE_PLAIN } from '../../core/photos.js';
import { rugTexture, GREEN, RUG_W, RUG_D } from './rugs.js';
import { buildPalms } from '../shared/palm.js';
import { WORLD, NORTH_ROAD_END, UHUD, AYR, RUMAH, AVENUE, PLAZA, WALL_X, WALL_S, WALL_N, OLD_X, WING_S, inBaqi } from './layout.js';

export function buildGround() {
  // desert ground, and the road from the mosque north through Bab al-Madinah to Uhud
  mats.sand.map.repeat.set(WORLD / 5, WORLD / 5);
  add(box(WORLD * 2, 1, WORLD * 2), mats.sand, 0, -.5, 0, null, true);
  const roadLen = NORTH_ROAD_END - PLAZA.n, roadZ = PLAZA.n + roadLen / 2;
  mats.road.map.repeat.set(2, roadLen / 12);
  add(box(24, .3, roadLen), mats.road, 0, .1, roadZ, null, true);
  const lineMat = lambert(0xf2f2f2), dashes = [];
  for (let z = PLAZA.n + 5; z <= NORTH_ROAD_END - 5; z += 10) dashes.push([0, .3, z]);
  instanced(box(.5, .05, 4.5), lineMat, dashes, false);
  for (const x of [-11.5, 11.5]) add(box(.4, .05, roadLen - 4), lineMat, x, .3, roadZ, null, true);

  // plaza: polished marble with dark geometric inlay, reflects the sky
  const pavement = photoTexture('limestone.jpg', 256, 256, (g, w, h, img) => {
    g.fillStyle = '#ddd8cd';
    g.fillRect(0, 0, w, h);
    if (img) photoDetail(g, img, 0, 0, w, h, 1.5, LIMESTONE_PLAIN);   // real stone veins
    else {
      for (let i = 0; i < 90; i++) {
        g.fillStyle = 'rgba(140,130,115,' + Math.random() * .12 + ')';
        g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 60, 2);
      }
    }
    g.strokeStyle = '#cfc8b6';
    g.lineWidth = 2;
    g.strokeRect(0, 0, w, h);
    g.strokeStyle = '#4d463b';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(128, 24); g.lineTo(232, 128); g.lineTo(128, 232); g.lineTo(24, 128);
    g.closePath();
    g.stroke();
    g.lineWidth = 2;
    g.strokeRect(78, 78, 100, 100);
    g.beginPath();
    g.arc(128, 128, 22, 0, 7);
    g.stroke();
  }, 1, 1);
  // Quba Avenue: a paved walking street south to Masjid Quba
  const avenueLen = AVENUE.z0 - AVENUE.z1;
  add(box(AVENUE.w, .3, avenueLen), lambert(0xffffff, { map: repeated(pavement, AVENUE.w / 8, avenueLen / 8) }), AVENUE.x, .15, (AVENUE.z0 + AVENUE.z1) / 2, null, true);
  for (const s of [-1, 1]) add(box(.6, .35, avenueLen), mats.band, AVENUE.x + s * AVENUE.w / 2, .17, (AVENUE.z0 + AVENUE.z1) / 2, null, true);

  // the plaza all around the mosque (8 m tiles)
  const PW = 2 * PLAZA.x, PD = PLAZA.n - PLAZA.s, PZ = (PLAZA.n + PLAZA.s) / 2;
  const plazaMat = new THREE.MeshStandardMaterial({ map: repeated(pavement, PW / 8, PD / 8), color: 0xfff7ea, roughness: .58, metalness: 0, envMapIntensity: .55 });
  macroVariation(plazaMat, { size: 9, amount: .16, dust: .35 });   // slightly uneven wear, no visible tiling
  reflectsSky(plazaMat);
  add(box(PW, .4, PD), plazaMat, 0, .2, PZ, null, true);

  // dark pavement bands: one following the mosque's outline 8 m out (round the notches beside the old hall),
  // and a frame near the plaza edge
  const bandX = (x0, x1, z) => add(box(x1 - x0, .1, .6), mats.band, (x0 + x1) / 2, .45, z, null, true);
  const bandZ = (x, z0, z1) => add(box(.6, .1, z1 - z0), mats.band, x, .45, (z0 + z1) / 2, null, true);
  const n = 8, X = WALL_X + n, OX = OLD_X + n, S = WALL_S - n, WS = WING_S - n, N = WALL_N + n;
  bandX(-X, X, N); bandX(-OX, OX, S);
  for (const s of [-1, 1]) { bandZ(s * X, WS, N); bandZ(s * OX, S, WS); bandX(Math.min(s * OX, s * X), Math.max(s * OX, s * X), WS); }
  const F = PLAZA.x - 8;
  for (const s of [-1, 1]) bandZ(s * F, WALL_S - 60, PLAZA.n - 8);
  bandX(-F, F, PLAZA.n - 8); bandX(-F, F, WALL_S - 60);
  for (const x of [-5, -3, 3, 5]) add(box(.5, .1, PLAZA.n - WALL_N), mats.band, x, .45, (PLAZA.n + WALL_N) / 2, null, true);   // path to the main gate

  // green prayer carpets in front of / beside the mosque: rows of patterned rugs
  const rug = rugTexture(GREEN);
  const sideD = WALL_N - WALL_S - 40, sideZ = (WALL_N + WALL_S) / 2;
  for (const [x, z, w, d] of [[-70, WALL_N + 30, 90, 30], [70, WALL_N + 30, 90, 30], [WALL_X + 45, sideZ, 50, sideD], [-WALL_X - 45, sideZ, 50, sideD]]) {
    const carpet = lambert(0xffffff, { map: repeated(rug, w / RUG_W, d / RUG_D) });
    add(new THREE.PlaneGeometry(w, d), carpet, x, .5, z, o => o.rotation.x = -Math.PI / 2, true);
  }

  // mountains: the long, rugged reddish ridge of Jabal Uhud (north) and the lower Jabal Ayr (south)
  ridge(0, UHUD.z, 2900, 340, 230, 0, 0x5e3a2c, 0xa06a4c);
  solid(0, UHUD.z + 20, 2900, 2 * (UHUD.z + 20 - 1495));       // the foot of the mountain
  ridge(0, AYR.z, 2600, 260, 110, 50, 0x6b5340, 0x947a5c);
  solid(0, AYR.z, 2600, 200);
  archersHill();

  // date palms (as across Madinah): along the roads, the plaza edge and the courtyards
  const palms = [];
  for (let z = PLAZA.n + 12; z <= NORTH_ROAD_END - 10; z += 20) for (const side of [-1, 1]) palms.push([side * 15, z]);
  for (let z = AVENUE.z0 - 30; z >= AVENUE.z1; z -= 20) for (const side of [-1, 1]) palms.push([AVENUE.x + side * (AVENUE.w / 2 + 3), z]);
  for (let x = -PLAZA.x + 5; x <= PLAZA.x - 5; x += 20) if (Math.abs(x) > 12) palms.push([x, PLAZA.n - 4]);      // north edge of the plaza
  for (const side of [-1, 1]) for (let z = PLAZA.s + 10; z <= PLAZA.n - 20; z += 20) palms.push([side * (PLAZA.x - 4), z]);   // west and east edges
  buildPalms(palms.filter(([x, z]) => !inBaqi(x, z, 6)));   // none inside Jannat al-Baqi
}

/** Jabal ar-Rumah, the Archers' Hill: a low rocky hill the player can climb. */
function archersHill() {
  const H = 15, RX = 30, RZ = 20;
  hill(RUMAH.x, RUMAH.z, H, RX, RZ);
  const geo = new THREE.PlaneGeometry(RX * 5, RZ * 5, 90, 64);
  geo.rotateX(-Math.PI / 2);
  // rocky surface: cracked, dark brown-grey stone on the slopes, sandy at the foot (the player walks on the smooth
  // hill underneath, so the rock relief stays within about half a metre of it)
  const pos = geo.attributes.position, colours = [], c = new THREE.Color();
  const sand = new THREE.Color(0xb39672), dark = new THREE.Color(0x4f3e31), light = new THREE.Color(0x8d725a);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = groundAt(RUMAH.x + x, RUMAH.z + z);
    const rocky = Math.min(1, y / 2.5);                                     // 0 at the foot, 1 up the slope
    const rough = fbm((x + 300) / 6, (z + 300) / 6, 4), crack = Math.abs(fbm((x - 90) / 3, (z + 40) / 3, 2) - .5);
    pos.setY(i, y - .15 + rocky * ((rough - .45) * 1.1 - (crack < .05 ? .25 : 0)));
    c.copy(dark).lerp(light, Math.min(1, Math.max(0, rough * 1.4 - .35)));
    c.lerp(sand, 1 - rocky);
    colours.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  // loose boulders, half sunk into the slope; the big ones block the way
  const boulders = [];
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 140; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 2.1;
    const x = RUMAH.x + Math.cos(a) * d * RX, z = RUMAH.z + Math.sin(a) * d * RZ, y = groundAt(x, z);
    if (y < .4) continue;
    const s = .5 + rand() * rand() * 2.6;
    if (Math.abs(x - RUMAH.x - 4) < 6 && z < RUMAH.z) continue;             // keep a way up from the south (the travel point) clear
    boulders.push([x, y - s * .3, z, s * (1 + rand() * .5), s * (.6 + rand() * .4), s, rand() * 6]);
    if (s > 1.6) solid(x, z, s * 1.4, s * 1.4);
  }
  instanced(new THREE.DodecahedronGeometry(.8, 0), lambert(0x6a5646, { flatShading: true }), boulders);
  const rock = photoTexture('rock.jpg', 256, 256, (g, W, Hh, img) => {
    g.fillStyle = '#ececec';
    g.fillRect(0, 0, W, Hh);
    if (img) photoDetail(g, img, 0, 0, W, Hh, 1.4);
  }, 4, 4, 1);
  add(geo, lambert(0xffffff, { vertexColors: true, flatShading: true, map: rock }), RUMAH.x, 0, RUMAH.z, null, true);
}

/** A rocky mountain ridge centred at (cx, cz): w long (x), d deep (z), up to h high. Colours go dark → light with height. */
function ridge(cx, cz, w, d, h, seed, dark, light) {
  const geo = new THREE.PlaneGeometry(w, d, 130, 40);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, colours = [], c0 = new THREE.Color(dark), c1 = new THREE.Color(light), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const across = Math.max(0, 1 - Math.pow(Math.abs(z) / (d / 2), 1.6));   // high in the middle, 0 at the edges
    const along = Math.max(0, 1 - Math.pow(Math.abs(x) / (w / 2), 6));
    const peaks = fbm((x + seed) / 110, (z + seed) / 110);                    // big peaks and saddles
    const crags = fbm((x - seed) / 22, (z + seed) / 22, 3);                   // rocky detail
    const y = h * across * along * (.25 + peaks * 1.1) + 14 * crags * across - 6;
    pos.setY(i, y);
    c.copy(c0).lerp(c1, Math.min(1, Math.max(0, .25 + crags * .9 - y / h * .3)));
    colours.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  // rock detail (photo, colour removed) on top of the height colours
  const rock = photoTexture('rock.jpg', 256, 256, (g, W, H, img) => {
    g.fillStyle = '#ececec';
    g.fillRect(0, 0, W, H);
    if (img) photoDetail(g, img, 0, 0, W, H, 1.6);
  }, w / 45, d / 45, 1);
  add(geo, lambert(0xffffff, { vertexColors: true, flatShading: true, map: rock }), cx, 0, cz, null, true);
}
