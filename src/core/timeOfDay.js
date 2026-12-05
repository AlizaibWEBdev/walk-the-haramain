/* Day / Golden / Night. Scenes subscribe with onTimeOfDay() or glowAtNight(). */
import { TIMES_OF_DAY } from '../data/config.js';
import { scene } from './renderer.js';
import { skyUniforms, sun, sunDir, hemi, playerLight, refreshEnv, groundBounce, LIGHT_SCALE, POINT_LIGHT_SCALE } from './sky.js';

// Most soft light now comes from the sky itself (environment map); the hemisphere light only tops it up.
const SUN_BOOST = 1, HEMI_SHARE = .35;
import { audio } from './audio.js';

export const timeNames = Object.keys(TIMES_OF_DAY);
export let currentTime = 'Day';

const listeners = [];
/** fn(preset, name) runs whenever the time of day changes. */
export function onTimeOfDay(fn) { listeners.push(fn); }

/** Make a material light up at night: emissive = nightLights × strength. */
export function glowAtNight(material, strength) {
  onTimeOfDay(t => material.emissiveIntensity = t.nightLights * strength);
}

export function setTimeOfDay(name, silent) {
  currentTime = name;
  const t = TIMES_OF_DAY[name];
  skyUniforms.top.value.set(t.skyTop);
  skyUniforms.hor.value.set(t.skyHorizon);
  skyUniforms.sc.value.set(t.sunColor);
  sunDir.set(...t.sunPosition).normalize();
  skyUniforms.sd.value.copy(sunDir);
  sun.color.set(t.sunColor);
  sun.intensity = t.sunIntensity * LIGHT_SCALE * SUN_BOOST;
  hemi.color.set(t.hemiSky);
  hemi.groundColor.set(t.hemiGround);
  hemi.intensity = t.hemiIntensity * LIGHT_SCALE * HEMI_SHARE;
  groundBounce.color.set(t.hemiGround);   // sunlit sand seen in the lower half of the sky light
  scene.fog.color.set(t.fog);
  scene.fog.density = t.fogDensity;
  playerLight.intensity = t.lanternGlow * .35 * POINT_LIGHT_SCALE;
  skyUniforms.cc.value.set(t.cloudColor);
  skyUniforms.co.value = t.cloudOpacity;
  listeners.forEach(fn => fn(t, name));
  refreshEnv();
  if (!silent) audio.callAdhan(t.prayer);
}
