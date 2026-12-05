/* Texture detail, decided once at start: textures are painted while the place is built, so changing it means
 * building again (the Settings panel reloads the page when you switch into or out of Ultra).
 *
 * Ultra is for strong graphics chips (gaming laptops, recent tablets): every painted texture is drawn at up to
 * 4 × the resolution, photos load at 2048 px, and each surface gets relief (a normal map, see relief.js). */

const KEY = 'umrah.quality';

/** The graphics setting saved on this device, or null. */
export function savedQuality() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
export function saveQuality(name) {
  try { localStorage.setItem(KEY, name); } catch { /* private mode: not remembered */ }
}

export const ULTRA = savedQuality() === 'Ultra';

/** How much sharper than normal the painted textures are. */
export const TEXTURE_DETAIL = ULTRA ? 4 : 1;
/** No texture side longer than this (every graphics chip of the last ten years handles 4096) ... */
export const MAX_TEXTURE_SIDE = 4096;
/** ... and no more pixels than a 2048 × 2048 one (16 MB on the graphics chip, 21 MB with its smaller copies). */
export const MAX_TEXTURE_PIXELS = 2048 * 2048;
/** Photos in public/textures/ (1024 px) or public/textures/2k/ (2048 px, the same photos). */
export const PHOTO_FOLDER = ULTRA ? 'textures/2k/' : 'textures/';
