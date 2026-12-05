/* Sky dome, sun, ambient light, sky reflections and clouds. */
import * as THREE from 'three';
import { renderer, scene } from './renderer.js';

// Newer three.js measures light in physical units. Multiplying by π gives the same brightness
// as the original page (three r128).
export const LIGHT_SCALE = Math.PI;
// The player's warm night light: decay 0.3 with this factor closely matches the old falloff (1 - distance / 70).
export const POINT_LIGHT_SCALE = Math.PI * 1.7;

/* ---- sky: deep blue overhead, pale dusty haze at the horizon, a very bright sun with a soft halo, and
 * procedural clouds (layered noise, lit from the sun's side) ---- */
export const skyUniforms = {
  top: { value: new THREE.Color() },
  hor: { value: new THREE.Color() },
  sc: { value: new THREE.Color() },
  sd: { value: new THREE.Vector3(0, 1, 0) },
  cc: { value: new THREE.Color(0xffffff) },   // cloud colour
  co: { value: .9 },                          // cloud opacity
  cover: { value: .45 },                      // how much of the sky has cloud
  time: { value: 0 },
};
// sky shader; `desat` greys it a little for the light it casts (a hazy sky lights more neutrally than it looks).
// `glare` = how much of the sun's disc and halo to draw. The sky that lights and reflects on materials has none:
// the sun already lights everything through the directional light, and a second, blurred sun in every reflection
// made all surfaces (even cloth) look shiny and glowing.
const skyShader = (desat, glare = 1) => new THREE.ShaderMaterial({
  uniforms: { ...skyUniforms, desat: { value: desat }, glare: { value: glare } },
  side: THREE.BackSide,
  depthWrite: false,
  vertexShader: `
    varying vec3 v;
    void main() { v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `
    uniform vec3 top, hor, sc, sd, cc;
    uniform float desat, glare, co, cover, time;
    varying vec3 v;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vnoise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
    }
    float fbm(vec2 p) {
      float a = .5, s = 0.;
      for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= .5; }
      return s;
    }
    void main() {
      vec3 d = normalize(v);
      float h = clamp(d.y, 0., 1.);
      float s = max(dot(d, sd), 0.);
      // Rayleigh-like gradient: the zenith is deepest, the horizon is pale (more air in the way)
      vec3 c = mix(hor, top, pow(h, .46));
      // dusty haze hugging the horizon, whiter and brighter toward the sun
      c = mix(c, hor * 1.06, exp(-h * 11.) * .65);
      c += sc * pow(s, 5.) * .12 * exp(-h * 3.) * glare;
      // sun: soft halo (forward scattering) and a small bright disc
      c += sc * (pow(s, 14.) * .22 + pow(s, 120.) * .45 + pow(s, 2600.) * 12.) * glare;
      // clouds
      if (d.y > .004) {
        vec2 uv = d.xz / (d.y * .85 + .13) * .34 + vec2(time * .004, time * .0015);
        float n = fbm(uv);
        float thr = .8 - cover * .5;
        float dens = smoothstep(thr - .06, thr + .2, n);
        float nl = fbm(uv + sd.xz * .07);                      // same cloud nudged toward the sun
        float lit = clamp(.55 + (n - nl) * 3.4, 0., 1.);
        vec3 shade = mix(cc * .52, hor * .75, .35);
        vec3 col = mix(shade, cc * 1.08, lit);
        col += sc * pow(s, 6.) * .35 * (1. - dens * .55) * glare;   // bright rims when the sun is behind
        c = mix(c, col, dens * co * smoothstep(0., .2, d.y));
      }
      c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), desat);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const skyMat = skyShader(0);
const skyGeo = new THREE.SphereGeometry(3000, 32, 16);
const skyMesh = new THREE.Mesh(skyGeo, skyMat);
skyMesh.frustumCulled = false;
scene.add(skyMesh);

/* ---- light from the sky (image-based lighting): the sky and the sunlit sand below are captured into an
 * environment map that lights and reflects on every material, the way daylight really works ---- */
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(skyGeo, skyShader(.6, 0)));   // greyed, so shade is not too blue
export const groundBounce = new THREE.MeshBasicMaterial({ color: 0xb89c72, side: THREE.DoubleSide });
const groundDisc = new THREE.Mesh(new THREE.CircleGeometry(2900, 32), groundBounce);
groundDisc.rotation.x = -Math.PI / 2;
groundDisc.position.y = -30;
envScene.add(groundDisc);
const pmrem = new THREE.PMREMGenerator(renderer);
const reflectiveMats = [];
let envTarget = null, reflectionsOn = false;

/** Polished surfaces (marble): their mirror-like sky reflection is only shown with Reflections on. */
export function reflectsSky(material) {
  material.userData.envIntensity = material.envMapIntensity;
  reflectiveMats.push(material);
  material.envMapIntensity = reflectionsOn ? material.userData.envIntensity : .3;
}

/** Re-capture the sky into the environment map (call after the sky changes). */
export function refreshEnv() {
  if (envTarget) envTarget.dispose();
  envTarget = pmrem.fromScene(envScene, 0, .1, 4000);
  scene.environment = envTarget.texture;
}

/* ---- light inside the mosque: warm lamp light from a cream and gold ceiling, a little reflected red from the
 * carpets. Interior materials use this instead of the sky, so the hall glows the way it does in reality. ---- */
let interiorEnv = null;
export function interiorEnvironment() {
  if (interiorEnv) return interiorEnv;
  const room = new THREE.Scene();
  const shell = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 v; void main() { v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 v; void main() {
      vec3 ceiling = vec3(1.25, 1.02, .74), walls = vec3(.72, .6, .45), carpet = vec3(.32, .1, .09);
      vec3 c = v.y > 0. ? mix(walls, ceiling, smoothstep(0., .6, v.y)) : mix(walls, carpet, smoothstep(0., .4, -v.y));
      gl_FragColor = vec4(c, 1.); }`,
  });
  room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), shell));
  interiorEnv = pmrem.fromScene(room, 0, .1, 100).texture;
  return interiorEnv;
}
/** Light a material with the interior's warm light instead of the sky. */
export function litIndoors(material, intensity = 1) {
  material.envMap = interiorEnvironment();
  material.envMapIntensity = intensity;
  return material;
}

export function setReflections(on) {
  reflectionsOn = on;
  reflectiveMats.forEach(m => m.envMapIntensity = on ? m.userData.envIntensity : .3);
}

/* ---- lights ---- */
export const sunDir = new THREE.Vector3();
export const sun = new THREE.DirectionalLight(0xffffff, 1);
export const hemi = new THREE.HemisphereLight(0xbfd8ff, 0xc9b98a, .7 * LIGHT_SCALE);
scene.add(sun, sun.target, hemi);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 500 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -.0006;
sun.shadow.normalBias = .03;
sun.shadow.radius = 3;   // soft shadow edges

// warm light that follows the player at night
export const playerLight = new THREE.PointLight(0xffc27a, 0, 70, .3);
scene.add(playerLight);

/* ---- clouds are drawn in the sky shader; the graphics presets say how much of the sky they cover ---- */
export function setCloudCount(n) { skyUniforms.cover.value = Math.min(.75, n / 20 * .85); }

/** Every frame: keep the sky around the camera, the sun's shadow around the player, drift the clouds. */
export function updateSky(dt, cameraPos, playerPos) {
  skyMesh.position.copy(cameraPos);
  sun.position.copy(playerPos).addScaledVector(sunDir, 150);
  sun.target.position.copy(playerPos);
  sun.target.updateMatrixWorld();
  // above the player and a little towards the camera, so the side we see is lit (high enough not to burn out)
  const dx = cameraPos.x - playerPos.x, dz = cameraPos.z - playerPos.z, d = Math.hypot(dx, dz) || 1;
  playerLight.position.set(playerPos.x + dx / d * 6, playerPos.y + 11, playerPos.z + dz / d * 6);
  skyUniforms.time.value += dt;
}
