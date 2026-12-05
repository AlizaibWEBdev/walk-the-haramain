/* Screen effects after the 3D render (three.js add-ons, MIT), tuned to look like what a human eye sees:
 *   ambient occlusion (GTAO): soft shadows where surfaces meet: column bases, corners, under people (High)
 *   bloom: glow around lamps and lit windows at dusk and night only (High). By day it made white
 *     clothes and marble look like they were glowing, so it is off in daylight.
 *   lens + film grade: slight colour fringing toward the edges, vignette, fine grain, warm/cool colour grade
 *   eye adaptation: stepping from bright sun into the mosque looks dark for a moment, then the eye adjusts
 *     (and stepping back out is dazzling); at night the eye is dark-adapted, so it sees more
 * Low and Medium draw the scene directly, which is much faster
 * (a plain CSS vignette is added in styles.css). */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { renderer, scene, camera } from './renderer.js';
import { onQuality } from './quality.js';
import { onTimeOfDay } from './timeOfDay.js';

// multisampled, so edges stay smooth like the normal render
const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, target);

const ao = new GTAOPass(scene, camera, 1, 1);
ao.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.4, thickness: 1.5, scale: 1.1, samples: 16, distanceFallOff: 1 });
ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 });
ao.blendIntensity = .85;
// The AO pass draws the scene once more with a plain material, which would fill in cut-out shapes
// (arch openings, palm fronds) and the sky. Leave those out of it.
ao._overrideVisibility = function () {
  const cache = this._visibilityCache;
  this.scene.traverse(o => {
    if (!o.visible) return;
    const m = o.material, cut = m && !Array.isArray(m) && (m.alphaTest > 0 || m.transparent || m.isShaderMaterial);
    if (o.isPoints || o.isLine || o.isSprite || cut) { o.visible = false; cache.push(o); }
  });
};

const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0, .65, .92);

composer.addPass(new RenderPass(scene, camera));
composer.addPass(ao);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// lens + film grade, applied to the finished picture (so it works in screen colours)
const grade = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null }, time: { value: 0 }, res: { value: new THREE.Vector2(1280, 720) },
    sat: { value: .94 }, tint: { value: new THREE.Vector3(1, 1, 1) }, vig: { value: .3 }, grain: { value: .03 }, ca: { value: .00012 },
  },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 res;
    uniform vec3 tint;
    uniform float time, sat, vig, grain, ca;
    varying vec2 vUv;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec2 c = vUv - .5;
      c.x *= res.x / res.y;
      float r2 = dot(c, c);
      vec2 off = (vUv - .5) * r2 * ca * 8.;                       // colour fringing grows toward the edges
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      float l = dot(col, vec3(.2126, .7152, .0722));
      col = mix(vec3(l), col, sat);                                // eyes see slightly muted colour in glare and haze
      col = (col - .5) * 1.06 + .5;                                // a touch more contrast
      col *= tint;
      col *= 1. - vig * smoothstep(.12, .62, r2);                  // soft darkening toward the corners
      col += (hash(vUv * res + fract(time) * 91.7) - .5) * grain * (1. - l * .55);
      gl_FragColor = vec4(max(col, 0.), 1.);
    }`,
});
composer.addPass(grade);

let aoAllowed = false, bloomAllowed = false, night = 0, direct = true;
let baseExposure = .95, adapt = 1;   // adapt: how bright the eye thinks the surroundings are (1 = open sun)

function resizeEffects() {
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(innerWidth, innerHeight);
  grade.uniforms.res.value.set(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio());
}
addEventListener('resize', resizeEffects);

const useDirect = () => {
  // Only High uses the effects chain. Switching between it and the direct path recompiles every material in the
  // scene (a freeze of seconds on a laptop), so the path never changes with the time of day.
  direct = !aoAllowed;
  document.body.classList.toggle('lowfx', direct);
};
onQuality(q => {
  aoAllowed = !!q.ambientOcclusion;
  bloomAllowed = !!q.bloom;
  useDirect();
  resizeEffects();
});
onTimeOfDay(t => {
  night = t.nightLights;
  useDirect();
  baseExposure = t.exposure;
  const g = t.grade;
  grade.uniforms.sat.value = g.sat;
  grade.uniforms.tint.value.set(...g.tint);
  grade.uniforms.vig.value = g.vig;
  grade.uniforms.grain.value = g.grain;
});

/** The eye adjusts to the light: call every frame. `indoors` = under a roof (about half as bright as open sun). */
export function updateEye(dt, indoors) {
  const target = indoors ? .5 : 1;
  // the pupil closes fast when it gets brighter, and opens slowly in the dark
  const rate = target > adapt ? 1.6 : .75;
  adapt += (target - adapt) * Math.min(1, dt * rate);
  renderer.toneMappingExposure = baseExposure * Math.pow(1 / adapt, .4);
}

/** Draw one frame, with whatever effects are switched on. */
export function renderFrame(t = 0) {
  if (direct) { renderer.render(scene, camera); return; }
  ao.enabled = aoAllowed;
  bloom.enabled = bloomAllowed && night > .2;  // only lamps and lit windows glow, and only after dark
  bloom.strength = .55 * night;
  bloom.threshold = .85;
  grade.uniforms.time.value = t / 1000;
  composer.render();
}
