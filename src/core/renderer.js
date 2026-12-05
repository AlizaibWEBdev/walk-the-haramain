/* Renderer, scene and camera shared by every place in the app. */
import * as THREE from 'three';

// Realistic colour: hex colours and textures are sRGB, lighting is computed in linear light, and a filmic
// tone curve (ACES) maps bright sunlight to the screen the way a camera does.
THREE.ColorManagement.enabled = true;

export const canvas = document.createElement('canvas');
document.body.prepend(canvas);

export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .95;   // the eye-adaptation code in post.js moves this
renderer.shadowMap.type = THREE.PCFShadowMap;   // filtered shadow edges (PCFSoft was removed from three.js)

export const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xcbd9e4, .0006);

export const camera = new THREE.PerspectiveCamera(60, 1, .5, 4200);

/** Fit the view to the screen. On a wide screen the view is 60° high; on a tall one (a phone held upright) that
 *  would leave only ~30° side to side, like looking through a tube, so the view widens to keep at least 62°
 *  across (up to 88° high). */
export function resize() {
  const w = innerWidth, h = innerHeight, aspect = w / h;
  renderer.setSize(w, h, false);
  camera.aspect = aspect;
  const minAcross = 62 * Math.PI / 180;
  const fitAcross = 2 * Math.atan(Math.tan(minAcross / 2) / aspect) * 180 / Math.PI;
  camera.fov = Math.min(88, Math.max(60, fitAcross));
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(() => dispatchEvent(new Event('resize')), 250));
resize();
