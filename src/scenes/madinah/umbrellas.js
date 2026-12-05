/* The retractable umbrellas: the big ones of the outer courtyards (pink granite pillars) and smaller ones
 * in the two inner courtyards (white marble pillars). Most are open by day and closed at night (time of day).
 * Fabric from reference renders: white, with blue edges and blue wave marks. */
import * as THREE from 'three';
import { addObject, box, cylinder, lambert, instanced, canvasTexture, dummy } from '../../core/helpers.js';
import { mats } from '../../core/materials.js';
import { solid } from '../../core/collision.js';
import { glowAtNight, onTimeOfDay } from '../../core/timeOfDay.js';
import { onQuality } from '../../core/quality.js';
import { COURTYARDS, DOORWAYS, WALL_X, WALL_S, WALL_N, OLD_X, WING_S, nearMinaret } from './layout.js';

const OPEN_SPEED = .12;   // fraction per second: a slow, mechanical unfolding (about 8 s)

/* ---- shared looks ---- */

const fabric = canvasTexture(1024, 512, (g, w, h) => {
  g.fillStyle = '#f7f7f4';
  g.fillRect(0, 0, w, h);
  const n = 16, cw = w / n, BLUE = '#3d68b0';
  for (let k = 0; k < n; k++) {
    const x = k * cw, cx = x + cw / 2;
    g.strokeStyle = 'rgba(120,130,150,.45)';                 // seams along the ribs
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    g.strokeStyle = BLUE;                                     // blue piping near the edge
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(x + 4, h - 14); g.quadraticCurveTo(cx, h - 40, x + cw - 4, h - 14); g.stroke();
    g.lineWidth = 2.5;                                        // three waves, twice up the panel
    for (const y0 of [300, 150]) for (let r = 0; r < 3; r++) {
      g.beginPath();
      for (let t = 0; t <= 1.001; t += .1) g.lineTo(cx - 18 + t * 36, y0 + r * 8 + Math.sin(t * Math.PI * 2) * 3);
      g.stroke();
    }
    g.fillStyle = BLUE;                                       // small diamond near the top
    g.beginPath(); g.moveTo(cx, 40); g.lineTo(cx + 5, 50); g.lineTo(cx, 60); g.lineTo(cx - 5, 50); g.fill();
  }
}, 1, 1, 0);
const canopyMat = lambert(0xffffff, { map: fabric, side: THREE.DoubleSide, emissive: 0x3a2a14, emissiveIntensity: 0 });
glowAtNight(canopyMat, .5);

// lotus-shaped canopy: ribs rise from the lantern, flare out, tips droop with a scalloped edge
const canopyGeo = new THREE.LatheGeometry(
  [[.05, -.5], [.09, -.4], [.2, -.22], [.4, .02], [.62, .22], [.82, .36], [.95, .4], [1, .33]].map(a => new THREE.Vector2(a[0], a[1])), 32);
{
  const pos = canopyGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    if (Math.hypot(x, z) > .98) pos.setY(i, pos.getY(i) + .035 * Math.sin(Math.atan2(z, x) * 16));
  }
  // closed: the fabric folds up around the ribs into a tall pointed column (same vertex layout, used as a morph target)
  const closedGeo = new THREE.LatheGeometry(
    [[.05, -.5], [.7, -.46], [.85, -.3], [.85, -.05], [.8, .12], [.6, .26], [.3, .36], [.02, .42]].map(a => new THREE.Vector2(a[0], a[1])), 32);
  canopyGeo.morphAttributes.position = [closedGeo.attributes.position];
  canopyGeo.morphAttributes.normal = [closedGeo.attributes.normal];
}

// outer pillars: carved pink-sandstone square shaft
const graniteTex = canvasTexture(128, 256, (g, w, h) => {
  g.fillStyle = '#c69a86';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#8f6652';
  g.lineWidth = 2;
  for (let y = 0; y < 90; y += 14) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 14); g.moveTo(w, y); g.lineTo(0, y + 14); g.stroke();
  }
  g.strokeRect(10, 110, 108, 120);
  g.beginPath(); g.arc(64, 170, 26, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(64, 170, 8, 24, i * Math.PI / 8, 0, 7); g.stroke(); }
}, 4, 1, 1);
// courtyard pillars: white marble with a gold band
const marbleTex = canvasTexture(64, 256, (g, w, h) => {
  g.fillStyle = '#f2f0eb'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(140,140,150,.25)';
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(Math.random() * w, 0); g.bezierCurveTo(Math.random() * w, h / 3, Math.random() * w, h / 2, Math.random() * w, h); g.stroke(); }
  g.fillStyle = '#c9a23a'; g.fillRect(0, 26, w, 6);
}, 4, 1, 1);

const shaftGeo = new THREE.CylinderGeometry(.7, .95, 6.6, 4);
shaftGeo.rotateY(Math.PI / 4);
const bandGeo = new THREE.CylinderGeometry(1, 1, 1, 4);
bandGeo.rotateY(Math.PI / 4);

// misting fan: housing, blades behind a grille, and a faint cone of mist
const fanFace = canvasTexture(64, 64, g => {
  g.fillStyle = '#dfe3e6'; g.fillRect(0, 0, 64, 64);
  const r = g.createRadialGradient(32, 32, 4, 32, 32, 30);
  r.addColorStop(0, '#6b7177'); r.addColorStop(1, '#9aa1a7');
  g.fillStyle = r; g.beginPath(); g.arc(32, 32, 29, 0, 7); g.fill();
  g.strokeStyle = 'rgba(240,244,246,.8)'; g.lineWidth = 1;
  for (let k = 6; k < 30; k += 5) { g.beginPath(); g.arc(32, 32, k, 0, 7); g.stroke(); }
  g.fillStyle = '#3f4448'; g.beginPath(); g.arc(32, 32, 5, 0, 7); g.fill();
});
const housingGeo = cylinder(.5, .5, .35, 20);
housingGeo.rotateX(Math.PI / 2);
housingGeo.translate(0, 0, .72);
const faceGeo = new THREE.CircleGeometry(.47, 20);
faceGeo.translate(0, 0, .9);
// The spray: a fine water mist, not a beam of light. A soft open cone that is densest just in front of the nozzle,
// spreads, sinks a little and thins out to nothing; its edges fade (seen side-on mist is thin), and slow
// noise drifting outwards makes it look like moving droplets. It is lit like the air around it, so it never glows.
const mistGeo = new THREE.ConeGeometry(1.5, 4.2, 14, 3, true);
mistGeo.rotateX(-Math.PI / 2 + .32);      // opens outward and sinks a little
mistGeo.translate(0, -.55, 2.9);
const mistUniforms = { time: { value: 0 }, color: { value: new THREE.Color(0xd9e0e4) }, strength: { value: .2 } };
const mistMat = new THREE.ShaderMaterial({
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, mistUniforms]),
  fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `
    varying vec2 vUv;
    varying float vFacing;
    #include <fog_pars_vertex>
    void main() {
      vUv = uv;
      vec4 p = vec4(position, 1.);
      vec3 n = normal;
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        n = mat3(instanceMatrix) * n;
      #endif
      vec4 mvPosition = modelViewMatrix * p;
      vFacing = abs(dot(normalize(normalMatrix * n), normalize(-mvPosition.xyz)));
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `
    uniform float time, strength;
    uniform vec3 color;
    varying vec2 vUv;
    varying float vFacing;
    #include <fog_pars_fragment>
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
    }
    void main() {
      float along = clamp(1. - vUv.y, 0., 1.);                      // 0 at the nozzle, 1 at the far end
      float a = smoothstep(0., .1, along) * pow(max(1. - along, 0.), 1.6);   // dense near the fan, thinning out
      // (pow() of a tiny negative rounding error is NaN, and bloom smears a NaN over the whole screen)
      a *= smoothstep(.05, .6, vFacing);                            // no hard outline at the cone's sides
      float drift = noise(vec2(vUv.x * 16., along * 6. - time * 1.4)) * .6 + noise(vec2(vUv.x * 40., along * 14. - time * 2.3)) * .4;
      a *= .35 + drift;
      gl_FragColor = vec4(color, clamp(a * strength, 0., 1.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
});
mistMat.uniforms.time = mistUniforms.time;   // shared, so update() can drive it

/** One set of umbrellas at [x, z], all of size k (1 = the big outer ones). Returns { update, setShown, count }. */
function umbrellaSet(spots, k, pillarMap, fans) {
  // each umbrella has a fixed place in the order they open: with openShare = .8 the first 80% are open. So the mix
  // stays the same while you walk, and changes only when the time of day changes.
  const list = spots.map(([x, z]) => ({ x, z, rank: Math.random(), a: 1, target: 1 }));
  const at = (y, sx = 1, sy = 1, sz = 1) => list.map(u => [u.x, y * k, u.z, sx * k, sy * k, sz * k]);
  const parts = [
    instanced(shaftGeo, lambert(0xffffff, { map: pillarMap }), at(3.3)),
    instanced(bandGeo, lambert(0x7d8584), at(7.1, 1.05, 1, 1.05)),
    instanced(box(1.9, .3, 1.9), mats.gold, at(7.75)),
    instanced(box(1.5, 1.5, 1.5), mats.gold, at(8.6)),
    instanced(box(1.25, 1.25, 1.8), mats.win, at(8.6), false),
    instanced(box(1.8, 1.25, 1.25), mats.win, at(8.6), false),
    instanced(box(1.7, .25, 1.7), mats.gold, at(9.45)),
  ];
  if (fans) {
    const fanAt = list.flatMap(u => [[u.x, 5.2 * k, u.z, k, k, k, 0], [u.x, 5.2 * k, u.z, k, k, k, Math.PI]]);
    for (const m of [
      instanced(housingGeo, lambert(0xe6e8ea), fanAt),
      instanced(faceGeo, lambert(0xffffff, { map: fanFace }), fanAt, false),
      instanced(mistGeo, mistMat, fanAt, false),
    ]) { m.userData.perUmbrella = 2; parts.push(m); }
  }
  parts.forEach(o => o.userData.dynamic = true);   // how many are shown depends on the graphics setting
  const canopy = new THREE.InstancedMesh(canopyGeo, canopyMat, list.length);
  canopy.userData.dynamic = true;
  canopy.castShadow = true;
  canopy.frustumCulled = false;
  addObject(canopy);

  // a = 0 closed (tall spike), 1 open (wide canopy)
  const morph = { morphTargetInfluences: [0] };
  function setCanopy(i) {
    const u = list[i], h = (14 - 11.4 * u.a) * k, s = (1.3 + 8.7 * u.a) * k;
    dummy.position.set(u.x, 9.4 * k + h / 2, u.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(s, h, s);
    dummy.updateMatrix();
    canopy.setMatrixAt(i, dummy.matrix);
    morph.morphTargetInfluences[0] = 1 - u.a;
    canopy.setMorphAt(i, morph);
  }
  list.forEach((u, i) => { u.solid = solid(u.x, u.z, 1.4 * k, 1.4 * k); });
  // three.js sizes the morph texture by `count` at the first setMorphAt: write them all now, while every umbrella is
  // still counted (lower graphics settings shrink `count` later, and the hidden ones would then fall off its end)
  list.forEach((u, i) => setCanopy(i));
  let animating = false, first = true;
  /** Open the share `openShare` (0..1) of the umbrellas, the rest closed. They move slowly, except the first time. */
  function setOpenShare(openShare) {
    list.forEach((u, i) => {
      u.target = u.rank < openShare ? 1 : 0;
      if (first) { u.a = u.target; setCanopy(i); }
    });
    if (first) canopy.morphTexture.needsUpdate = canopy.instanceMatrix.needsUpdate = true;
    first = false;
    animating = true;
  }

  let shown = list.length;
  return {
    count: list.length,
    shown: () => shown,
    setShown(n) {
      shown = Math.min(n, list.length);
      canopy.count = shown;
      parts.forEach(o => o.count = shown * (o.userData.perUmbrella || 1));
      list.forEach((u, i) => u.solid.enabled = i < shown);
    },
    setOpenShare,
    update(dt) {
      if (!animating) return;
      let moved = false;
      for (let i = 0; i < list.length; i++) {
        const u = list[i];
        if (u.a !== u.target) {
          u.a += Math.sign(u.target - u.a) * Math.min(Math.abs(u.target - u.a), dt * OPEN_SPEED);
          setCanopy(i);
          moved = true;
        }
      }
      if (moved) canopy.instanceMatrix.needsUpdate = canopy.morphTexture.needsUpdate = true;
      else animating = false;   // all in place: nothing to do until the time of day changes
    },
  };
}

export function buildUmbrellas() {
  // the plazas around the mosque, at real size: 25.5 m apart so the open canopies just touch. The grid is set so
  // no pillar stands in line with a gate (or on the path to the King Fahd Gate and Quba Avenue).
  // [x, z, i, j]: i, j count along the grid, so lower graphics settings can show every other one (a checkerboard).
  const G = 25.5, outer = [];
  for (let j = 0; j < 4; j++) for (let i = -10; i < 10; i++) outer.push([(i + .5) * G, WALL_N + 20 + j * G, i, j]);                 // north
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 11; j++) outer.push([s * (WALL_X + 20 + i * G), WING_S + 14 + j * G, i, j]);   // west, east
  // the open corners south of the King Fahd wings, in front of Bab as-Salam and Bab al-Baqi, out to the plaza's sides
  for (const s of [1, -1]) for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
    const x = s * (OLD_X + 20 + i * G);
    if (Math.abs(x) < WALL_X + 20 + 4 * G) outer.push([x, WING_S - 16 - j * G, i, j + 1]);
  }
  for (let j = 0; j < 2; j++) for (let i = -6; i < 6; i++) outer.push([(i + .5) * G, WALL_S - 20 - j * G, i, j]);                  // qibla side
  // no pillar in line with a gate: within 3 m of the gate's axis, outside the wall
  const inLine = ([x, z]) => DOORWAYS.some(({ x: dx, z: dz, wall: { alongX, out } }) =>
    alongX ? Math.abs(x - dx) < 3 && (z - dz) * out > 0 : Math.abs(z - dz) < 3 && (x - dx) * out > 0);
  const spots = outer.filter(p => !nearMinaret(p[0], p[1], 12) && !inLine(p));
  spots.sort((a, b) => ((a[2] + a[3]) & 1) - ((b[2] + b[3]) & 1));   // checkerboard: the first half is every other umbrella
  const big = umbrellaSet(spots, 1.2, graniteTex, true);

  // inner courtyards: 3 × 2 smaller umbrellas in each, always shown
  const inner = [];
  for (const [x0, x1, z0, z1] of COURTYARDS) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    inner.push([x0 + (x1 - x0) * (i * 2 + 1) / 6, z0 + (z1 - z0) * (j * 2 + 1) / 4]);
  }
  const small = umbrellaSet(inner, .55, marbleTex, false);

  // lower graphics shows fewer outer umbrellas; hidden ones don't block the player
  onQuality(q => big.setShown(q.umbrellas));
  // In reality the umbrellas open in the morning and fold up after sunset. Here most are open by day with a few
  // closed, and most are closed after dark.
  const OPEN = { Day: .8, Golden: .75, Maghrib: .3, Night: .15 };
  onTimeOfDay((t, name) => { const s = OPEN[name] ?? .8; big.setOpenShare(s); small.setOpenShare(s); });

  return {
    total: big.count + small.count,
    shown: () => big.shown() + small.count,
    fans: () => big.shown() * 2,
    update(dt) { big.update(dt); small.update(dt); mistUniforms.time.value += dt; },
  };
}
