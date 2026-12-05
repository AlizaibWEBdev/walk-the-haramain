/* Real photo textures (CC0, from Poly Haven; see public/textures/CREDITS.md).
 *
 * Every photo texture is first painted by hand on a canvas, so the scene shows at once and still
 * works if a file is missing. When the photo has loaded, the same draw function runs again with
 * the image and the texture updates in place (clones made by repeated() update too).
 */
import { canvasTexture } from './helpers.js';
import { PHOTO_FOLDER, ULTRA } from './detail.js';
import { reliefRepainted } from './relief.js';

const cache = new Map();

/** Load public/textures/<name> once; resolves to the image. */
export function loadPhoto(name) {
  if (!cache.has(name)) {
    cache.set(name, new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('texture not found: ' + name));
      img.src = import.meta.env.BASE_URL + PHOTO_FOLDER + name;   // 2048 px in Ultra, else 1024 (same photos)
    }));
  }
  return cache.get(name);
}

/** When the photo has loaded, paint it into a canvasTexture with paint(ctx, w, h, img). */
export function paintPhoto(texture, name, paint) {
  loadPhoto(name).then(img => {
    const [w, h] = texture.userData.size;
    paint(texture.image.getContext('2d'), w, h, img);
    texture.needsUpdate = true;
    reliefRepainted(texture.image);   // its relief (Ultra) follows the new picture
  }).catch(e => console.warn(e.message));
}

/** A canvas texture drawn with draw(ctx, w, h, img): img is null for the painted fallback, then the photo. */
export function photoTexture(name, w, h, draw, repeatX = 1, repeatY = 1, scale = 2) {
  const t = canvasTexture(w, h, (g, W, H) => draw(g, W, H, null), repeatX, repeatY, 0, scale);
  paintPhoto(t, name, draw);
  return t;
}

const details = new Map();

/** Lay only the detail of a photo (veins, cracks, grain) over what is already painted, keeping its colours.
 *  crop = [x, y, w, h] in pixels of the 1024 px photo (the 2048 px one is cropped at the same place).
 *  strength 1 = as in the photo. */
export function photoDetail(g, img, x, y, w, h, strength = 1, crop = [0, 0, 1024, 1024]) {
  const key = img.src + crop.join() + strength;
  let layer = details.get(key);
  if (!layer) {
    const k = img.width / 1024, max = ULTRA ? 2048 : 1024;
    crop = crop.map(v => v * k);
    layer = document.createElement('canvas');
    layer.width = Math.min(crop[2], max);
    layer.height = Math.min(crop[3], max);
    const lg = layer.getContext('2d', { willReadFrequently: true });
    lg.drawImage(img, ...crop, 0, 0, layer.width, layer.height);
    const data = lg.getImageData(0, 0, layer.width, layer.height), p = data.data;
    let mean = 0;
    for (let i = 0; i < p.length; i += 4) mean += p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11;
    mean /= p.length / 4;
    // grey around 128: the overlay blend leaves 128 unchanged, lighter/darker pixels lighten/darken
    for (let i = 0; i < p.length; i += 4) {
      const v = 128 + (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11 - mean) * strength;
      p[i] = p[i + 1] = p[i + 2] = v;
    }
    lg.putImageData(data, 0, 0);
    details.set(key, layer);
  }
  g.save();
  g.globalCompositeOperation = 'overlay';
  g.drawImage(layer, x, y, w, h);
  g.restore();
}

// Inside one limestone block of limestone.jpg: marble-like veins without the block joints.
export const LIMESTONE_PLAIN = [70, 222, 398, 228];
