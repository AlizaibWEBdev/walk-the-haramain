/* Small building helpers used by every scene. */
import * as THREE from 'three';
import { scene, renderer } from './renderer.js';
import { ULTRA, TEXTURE_DETAIL, MAX_TEXTURE_SIDE, MAX_TEXTURE_PIXELS } from './detail.js';

// add(), instanced() and addObject() put new objects into this group.
// Each place (Madinah, Makkah, ...) builds into its own group so it can be hidden or unloaded later.
let root = scene;
export function setBuildRoot(group) { root = group; }
export function addObject(obj) { root.add(obj); return obj; }

/** The everyday material (the name is historical): physically based, matte unless told otherwise, with a little
 *  wear, grain and contact shadow (macroVariation below), so nothing looks like flat plastic. */
export const lambert = (color, opts = {}) =>
  macroVariation(new THREE.MeshStandardMaterial({ color, roughness: .88, metalness: 0, ...opts }), { size: 6, amount: .07, dust: .08, grain: .05, contact: .24 });
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** A box whose texture keeps the same size on every face (one texture tile per `tile` units),
 *  so big and small stone boxes show stone blocks of the same size. Only faces in `faces` are changed
 *  (order: +x, -x, +y, -y, +z, -z). */
export function worldBox(w, h, d, tile = 4, faces = [0, 1, 2, 3, 4, 5]) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (const f of faces) for (let i = f * 4; i < f * 4 + 4; i++) {
    uv.setXY(i, uv.getX(i) * size[f][0] / tile, uv.getY(i) * size[f][1] / tile);
  }
  return geo;
}
export const cylinder = (top, bottom, h, segments = 20) => new THREE.CylinderGeometry(top, bottom, h, segments);

/** Make a mesh at (x, y, z). `setup(mesh)` can rotate/scale it. `noShadow` = receives shadows but casts none. */
export function add(geo, mat, x, y, z, setup, noShadow) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = !noShadow;
  mesh.receiveShadow = true;
  root.add(mesh);
  if (setup) setup(mesh);
  return mesh;
}

// Reusable object for building instance matrices.
export const dummy = new THREE.Object3D();

/** Many copies of one mesh in a single draw call.
 *  `list` holds [x, y, z, scaleX, scaleY, scaleZ, rotationY] (everything after z is optional). */
export function instanced(geo, mat, list, castShadow = true) {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((p, i) => {
    dummy.position.set(p[0], p[1], p[2]);
    dummy.rotation.set(0, p[6] || 0, 0);
    dummy.scale.set(p[3] || 1, p[4] || 1, p[5] || 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  root.add(mesh);
  return mesh;
}

const ANISOTROPY = Math.min(ULTRA ? 16 : 8, renderer.capabilities.getMaxAnisotropy());

// Texture canvases are kept in ordinary memory (willReadFrequently): copying a GPU-accelerated 2D canvas into
// WebGL comes out black on some graphics drivers.
export const CANVAS_OPTIONS = { willReadFrequently: true };

/** True when the browser hands back different pixels than were drawn: a privacy extension or setting that
 *  blocks "canvas fingerprinting" does this, and it can turn every painted texture black or noisy. */
export const canvasTampered = (() => {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 4;
    const g = c.getContext('2d', CANVAS_OPTIONS);
    g.fillStyle = 'rgb(10,200,30)';
    g.fillRect(0, 0, 4, 4);
    const p = g.getImageData(0, 0, 4, 4).data;
    for (let i = 0; i < p.length; i += 4) if (p[i] !== 10 || p[i + 1] !== 200 || p[i + 2] !== 30) return true;
    return false;
  } catch { return true; }
})();
if (canvasTampered) console.warn('Walk the Haramain: this browser changes canvas pixels (a privacy extension or setting that blocks canvas fingerprinting). Textures may look black: allow this site in that extension.');

/** Paint a texture in code. `draw(ctx, w, h)` paints it; `grain` adds light speckle noise.
 *  `scale` makes the canvas sharper while the drawing still uses w × h coordinates.
 *  In Ultra (detail.js) the canvas is up to TEXTURE_DETAIL × sharper again, unless `detail` is false
 *  (night-glow twins: they only glow, nobody sees their fine detail). */
export function canvasTexture(w, h, draw, repeatX = 1, repeatY = 1, grain = 0, scale = 1, detail = true) {
  const baseScale = scale;
  if (detail) {
    const fit = Math.min(MAX_TEXTURE_SIDE / Math.max(w, h), Math.sqrt(MAX_TEXTURE_PIXELS / (w * h)));
    scale = Math.max(scale, Math.min(scale * TEXTURE_DETAIL, fit));
  }
  const c = document.createElement('canvas');
  c.width = w * scale;
  c.height = h * scale;
  const g = c.getContext('2d', CANVAS_OPTIONS);
  g.scale(scale, scale);   // stays on the context, so later repaints (photos.js) use the same coordinates
  draw(g, w, h);
  if (grain) {
    // speckle meant to be soft mottling: in Ultra paint it at the normal size and blow it up smoothly
    // (painted 4 × sharper, its little squares would show as squares)
    const layer = baseScale === scale ? c : document.createElement('canvas');
    if (layer !== c) { layer.width = Math.ceil(w * baseScale); layer.height = Math.ceil(h * baseScale); }
    const lg = layer === c ? g : layer.getContext('2d');
    if (layer !== c) lg.scale(baseScale, baseScale);
    for (let i = 0; i < w * h / 5; i++) {
      lg.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.07)';
      lg.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
    }
    if (layer !== c) {
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.imageSmoothingQuality = 'high';
      g.drawImage(layer, 0, 0, c.width, c.height);
      g.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = ANISOTROPY;   // sharp at grazing angles (floors, roads, walls seen from the side)
  t.repeat.set(repeatX, repeatY);
  t.userData.size = [w, h];
  t.userData.scale = scale;
  return t;
}

/** Paint a day texture and its night-glow twin with one function: draw(ctx, w, h, lit).
 *  When `lit` is true, paint everything black except what should glow at night. */
export function litTextures(w, h, draw, repeatX = 1, repeatY = 1, scale = 1) {
  return {
    map: canvasTexture(w, h, (g, W, H) => draw(g, W, H, false), repeatX, repeatY, 0, scale),
    glow: canvasTexture(w, h, (g, W, H) => draw(g, W, H, true), repeatX, repeatY, 0, scale, false),
  };
}

/** Clone a texture with its own repeat (the canvas is shared, so this is cheap). */
export function repeated(texture, repeatX, repeatY) {
  const t = texture.clone();
  t.needsUpdate = true;
  t.repeat.set(repeatX, repeatY);
  return t;
}

/** Real surfaces are never one flat colour. This patches a material's shader (fixed in world space, so it never
 *  repeats with the texture tiles):
 *    size, amount  big irregular patches of wear and sun-fading (`size` m wide; 0.2 = about ±10%)
 *    dust          fine dust, a little warmer and darker, collecting in the hollows of that pattern
 *    grain         speckle a few cm across, seen up close (it fades out with distance, where it would shimmer)
 *    contact       how much walls, columns, people and everything standing on the ground darken just above it,
 *                  where the light from the open sky is blocked (soft contact shadow)
 *  Calling it again on the same material just changes the settings. */
const patched = new WeakSet();
export function macroVariation(material, opts = {}) {
  const o = { size: 14, amount: .25, dust: 0, grain: .05, contact: .22, ...opts };
  material.userData.macro = o;
  material.customProgramCacheKey = () => 'macro' + Object.values(o).join('_');
  if (patched.has(material)) { material.needsUpdate = true; return material; }
  patched.add(material);
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (prev) prev.call(material, shader, renderer);
    const { size, amount, dust, grain, contact } = material.userData.macro, f = x => x.toFixed(3);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vMacroPos;
        varying float vMacroUp;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 macroP = vec4(transformed, 1.);
        vec3 macroN = objectNormal;
        #ifdef USE_INSTANCING
        macroP = instanceMatrix * macroP;
        macroN = mat3(instanceMatrix) * macroN;
        #endif
        vMacroPos = (modelMatrix * macroP).xyz;
        vMacroUp = normalize(mat3(modelMatrix) * macroN).y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vMacroPos;
        varying float vMacroUp;
        float mHash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float mNoise(vec3 x) {
          vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
          return mix(mix(mix(mHash(i), mHash(i + vec3(1,0,0)), f.x), mix(mHash(i + vec3(0,1,0)), mHash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(mHash(i + vec3(0,0,1)), mHash(i + vec3(1,0,1)), f.x), mix(mHash(i + vec3(0,1,1)), mHash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec3 mp = vMacroPos / ${f(size)};
          float mn = mNoise(mp) * .65 + mNoise(mp * 3.7) * .35;
          diffuseColor.rgb *= 1. + (mn - .5) * ${f(amount)} * 2.;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.9, .84, .74), ${f(dust)} * smoothstep(.45, .8, 1. - mn));
          float fw = length(fwidth(vMacroPos));
          diffuseColor.rgb *= 1. + (mNoise(vMacroPos * 31.) - .5) * ${f(grain)} * 2. * (1. - smoothstep(.015, .07, fw));
          float side = 1. - abs(vMacroUp);
          diffuseColor.rgb *= 1. - ${f(contact)} * side * (1. - smoothstep(.03, 1.3, vMacroPos.y));
        }`);
  };
  return material;
}
