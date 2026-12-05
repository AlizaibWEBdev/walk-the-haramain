/* Relief (Ultra only): every painted texture gets a normal map made from its own picture, so stone joints, grout,
 * carpet weave, carving, gravel and bark catch the light like real, uneven surfaces instead of flat paint.
 *
 * The picture's brightness is read as height (light = raised, dark lines and joints = sunk in), softened a little
 * so the relief follows shapes rather than single pixels, and turned into surface directions. Textures repeat, so
 * the edges wrap around. Clones made by repeated() share the picture, and so share its normal map picture. */
import * as THREE from 'three';
import { CANVAS_OPTIONS } from './helpers.js';
import { renderer } from './renderer.js';

const pictures = new Map();   // painted canvas -> { canvas (normals), textures: Set of normal textures }
const normals = new Map();    // map texture -> its normal texture

/** Add relief to every material under `root` that has a painted texture and no relief of its own yet. */
export function applyRelief(root) {
  const seen = new Set();
  root.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (seen.has(m)) continue;
      seen.add(m);
      const map = m.map;
      if (!m.isMeshStandardMaterial || !map?.userData.size || m.normalMap || m.bumpMap) continue;
      m.normalMap = normalTexture(map);
      // polished marble and gilt: only a hint (they are smooth); matte stone, carpet, earth: the full relief
      const k = m.roughness < .45 || m.metalness > .5 ? .35 : .9;
      m.normalScale.set(k, k);
      m.needsUpdate = true;
    }
  });
}

/** The painted canvas was painted again (a photo arrived): redo its relief. */
export function reliefRepainted(canvas) {
  const p = pictures.get(canvas);
  if (!p) return;
  paintNormals(canvas, p.canvas, p.scale);
  p.textures.forEach(t => t.needsUpdate = true);
}

function normalTexture(map) {
  if (normals.has(map)) return normals.get(map);
  let p = pictures.get(map.image);
  if (!p) {
    p = { canvas: document.createElement('canvas'), textures: new Set(), scale: map.userData.scale || 1 };
    paintNormals(map.image, p.canvas, p.scale);
    pictures.set(map.image, p);
  }
  const t = new THREE.CanvasTexture(p.canvas);   // normals are directions, not colours: no colour space
  t.wrapS = map.wrapS;
  t.wrapT = map.wrapT;
  t.repeat.copy(map.repeat);
  t.offset.copy(map.offset);
  t.center.copy(map.center);
  t.rotation = map.rotation;
  t.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  p.textures.add(t);
  normals.set(map, t);
  return t;
}

/** `scale` = canvas pixels per drawing unit (see canvasTexture). Big pictures get relief at half their size:
 *  softened relief has no detail that fine, and it is 4 × quicker and smaller. */
function paintNormals(src, dst, scale) {
  const half = src.width * src.height > 1 << 20 ? .5 : 1;
  const w = Math.round(src.width * half), h = Math.round(src.height * half), n = w * h;
  scale *= half;
  dst.width = w;
  dst.height = h;
  const g = dst.getContext('2d', CANVAS_OPTIONS);
  g.drawImage(src, 0, 0, w, h);   // (the smaller copy goes through the normals canvas, then is painted over)
  const px = g.getImageData(0, 0, w, h).data;
  let H = new Float32Array(n);
  for (let i = 0; i < n; i++) H[i] = (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255;

  // soften over about half a drawing unit (the sharper the canvas, the more pixels that is)
  const r = Math.max(1, Math.round(scale / 2));
  H = blur(blur(H, w, h, r, 1), w, h, r, w);

  // central differences, wrapping around the edges; light = up. A hard edge of contrast c tilts by about c.
  const k = 2.6 * r, out = new ImageData(w, h), o = out.data;
  for (let y = 0; y < h; y++) {
    const up = ((y + h - 1) % h) * w, down = ((y + 1) % h) * w, row = y * w;
    for (let x = 0; x < w; x++) {
      const l = (x + w - 1) % w, rt = (x + 1) % w;
      const dx = (H[row + rt] - H[row + l]) * .5 * k;
      const dy = (H[down + x] - H[up + x]) * .5 * k;   // canvas rows run downwards, texture v upwards
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (row + x) * 4;
      o[i] = (-dx * inv * .5 + .5) * 255;
      o[i + 1] = (dy * inv * .5 + .5) * 255;
      o[i + 2] = (inv * .5 + .5) * 255;
      o[i + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);
}

/** Box blur of radius r along rows (step 1) or columns (step w), wrapping around. */
function blur(src, w, h, r, step) {
  const dst = new Float32Array(src.length), len = step === 1 ? w : h, lines = step === 1 ? h : w;
  const lineStep = step === 1 ? w : 1, size = 2 * r + 1;
  for (let line = 0; line < lines; line++) {
    const base = line * lineStep;
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += src[base + ((i + len) % len) * step];
    for (let i = 0; i < len; i++) {
      dst[base + i * step] = sum / size;
      sum += src[base + ((i + r + 1) % len) * step] - src[base + ((i - r + len) % len) * step];
    }
  }
  return dst;
}
