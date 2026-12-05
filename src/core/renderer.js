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

export function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
