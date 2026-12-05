/* People at real human size (no faces): about 1.70-1.80 m tall, a 23 cm head, shoulders 45 cm wide.
 *
 * Each person is drawn from a few shapes, each in one colour so thousands can share a draw call:
 *   body  the thobe or abaya, with the arms hanging at the sides (clothing colour)
 *   skin  head, neck and hands (skin colour; black for a woman's headscarf and gloves)
 *   cap   a white kufi, or
 *   drape a ghutra (men: white or red-checked) or a khimar (women: black) falling to the shoulders
 * All stand on y = 0 and face +z. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Height of the centre of the head: standing, and sitting cross-legged on the floor. */
export const STANDING_HEAD = 1.62, SEATED_HEAD = .88;

const lathe = (points, segments, phiStart, phiLength) =>
  new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments, phiStart, phiLength);
const merge = list => mergeGeometries(list, false);

/** A long robe from the ground to the neck, flattened front to back like a real body, with arms. */
export function standingBody(segments = 12) {
  const robe = lathe([[0, .03], [.25, .03], [.255, .1], [.236, .5], [.205, .9], [.195, 1.05], [.208, 1.24], [.22, 1.35], [.205, 1.42], [.12, 1.47], [.055, 1.5], [0, 1.5]], segments);
  robe.scale(1, 1, .66);
  const parts = [robe];
  for (const s of [-1, 1]) {
    const arm = new THREE.CapsuleGeometry(.052, .46, 2, 6);
    arm.rotateZ(-s * .07);
    arm.translate(s * .245, 1.11, 0);
    parts.push(arm);
  }
  return merge(parts);
}

/** Head, neck and hands for standingBody(). */
export function standingSkin(segments = 10) {
  const head = new THREE.SphereGeometry(.1, segments, Math.max(6, segments * .7 | 0));
  head.scale(.92, 1.16, 1.04);
  head.translate(0, STANDING_HEAD, .005);
  const neck = new THREE.CylinderGeometry(.048, .055, .14, 8, 1, true);
  neck.translate(0, 1.5, 0);
  const parts = [head, neck];
  for (const s of [-1, 1]) {
    const hand = new THREE.SphereGeometry(.045, 6, 5);
    hand.scale(.8, 1.3, .9);
    hand.translate(s * .272, .84, .01);
    parts.push(hand);
  }
  return merge(parts);
}

/** Sitting cross-legged on the carpet: knees spread wide, back straight. */
export function seatedBody(segments = 10) {
  const robe = lathe([[0, 0], [.46, 0], [.48, .07], [.42, .16], [.26, .24], [.2, .42], [.205, .58], [.215, .66], [.18, .71], [.1, .75], [0, .77]], segments);
  robe.scale(1, 1, .8);
  const parts = [robe];
  for (const s of [-1, 1]) {           // forearms resting on the knees
    const arm = new THREE.CapsuleGeometry(.05, .32, 2, 6);
    arm.rotateX(Math.PI / 2 - .5);
    arm.translate(s * .2, .4, .16);
    parts.push(arm);
  }
  return merge(parts);
}

/** Head, neck and hands for seatedBody(). */
export function seatedSkin(segments = 8) {
  const head = new THREE.SphereGeometry(.1, segments, Math.max(6, segments * .7 | 0));
  head.scale(.92, 1.16, 1.04);
  head.translate(0, SEATED_HEAD, .005);
  const neck = new THREE.CylinderGeometry(.048, .055, .14, 8, 1, true);
  neck.translate(0, .77, 0);
  const parts = [head, neck];
  for (const s of [-1, 1]) {
    const hand = new THREE.SphereGeometry(.045, 6, 5);
    hand.translate(s * .2, .3, .32);
    parts.push(hand);
  }
  return merge(parts);
}

/** White knitted kufi on a head whose centre is at y = `head`. */
export function capGeometry(head = STANDING_HEAD) {
  const g = new THREE.CylinderGeometry(.096, .101, .075, 12, 1);
  g.translate(0, head + .075, 0);
  return g;
}

/** Cloth over the head, open at the face, falling onto the shoulders (ghutra or khimar). */
export function drapeGeometry(head = STANDING_HEAD, long = false) {
  const pts = long
    ? [[0, .135], [.075, .128], [.11, .085], [.118, .02], [.12, -.06], [.15, -.13], [.21, -.17], [.24, -.21], [.25, -.3]]
    : [[0, .135], [.075, .128], [.11, .085], [.118, .02], [.122, -.07], [.16, -.15], [.22, -.2], [.235, -.23]];
  const g = lathe(pts, 14, .75, Math.PI * 2 - 1.5);   // the gap faces forwards (+z)
  g.translate(0, head, -.01);
  return g;
}

// clothing colours: mostly white thobes (never pure white: cotton in the sun is a warm off-white), some black
// abayas, some beige and grey
export const ABAYA = 0x161616;
export function clothingColour(r = Math.random()) {
  return r < .6 ? [0xe9e7e0, 0xe4e2da, 0xeeece5][r * 50 % 3 | 0] : r < .82 ? ABAYA : r < .93 ? 0xb9a688 : 0x83868b;
}
const SKIN = [0xb08463, 0x96694a, 0x7a5236, 0xc49a78, 0x5e3f2b, 0xa87a58];
/** Skin colour; a woman in an abaya has a black headscarf and gloves. */
export function headColour(clothing, r = Math.random()) {
  if (clothing === ABAYA) return 0x141414;
  return SKIN[r * SKIN.length | 0];
}
/** What a person wears on the head: 'cap', 'drape' or nothing; and its colour. */
export function headwear(clothing, r = Math.random()) {
  if (clothing === ABAYA) return { kind: 'drape', colour: 0x141414 };
  if (r < .4) return { kind: 'cap', colour: 0xefede6 };
  if (r < .58) return { kind: 'drape', colour: 0xece9e2 };            // white ghutra
  if (r < .72) return { kind: 'drape', colour: 0xb8484a };            // red-checked shemagh (seen from afar)
  return { kind: null };
}
