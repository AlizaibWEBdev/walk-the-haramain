/* Shared materials used across scenes. */
import * as THREE from 'three';
import { lambert, canvasTexture, macroVariation, CANVAS_OPTIONS } from './helpers.js';
import { glowAtNight } from './timeOfDay.js';
import { photoTexture } from './photos.js';

export const mats = {
  sand: lambert(0xcdb98e),
  stone: lambert(0xdcc29a),
  dark: lambert(0x8d7a55),
  gold: lambert(0xd9ac3c, { metalness: .9, roughness: .32, emissive: 0xd4a62a, emissiveIntensity: 0 }),   // polished gilt
  white: lambert(0xffffff),
  rose: lambert(0xc79b78),
  door: lambert(0x4a3a22),
  green: lambert(0x1f8a5a),
  skin: lambert(0xc09372, { roughness: .62 }),
  win: lambert(0xffe9a8, { emissive: 0xffb94d, emissiveIntensity: 0 }),   // glowing lantern glass
  road: lambert(0x4a4a4a),
  band: lambert(0x4d463b),                                                  // dark pavement bands
};

// desert ground (photo: dry ground with pebbles, warmed toward Madinah's sand)
mats.sand.map = photoTexture('desert_ground.jpg', 256, 256, (g, w, h, img) => {
  if (img) {
    g.drawImage(img, 0, 0, w, h);
    g.fillStyle = 'rgba(214,192,146,.32)';
    g.fillRect(0, 0, w, h);
    return;
  }
  g.fillStyle = '#d3bf94';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2000; i++) {
    g.fillStyle = 'rgba(' + (150 + Math.random() * 60 | 0) + ',' + (120 + Math.random() * 50 | 0) + ',80,.18)';
    g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2);
  }
}, 140, 140);
mats.sand.color.set(0xffffff);

// asphalt (photo)
mats.road.map = photoTexture('asphalt.jpg', 128, 128, (g, w, h, img) => {
  if (img) { g.drawImage(img, 0, 0, w, h); return; }
  g.fillStyle = '#4b4b4d';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1000; i++) {
    g.fillStyle = 'rgba(255,255,255,' + Math.random() * .12 + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}, 2, 20);
mats.road.color.set(0xffffff);

// cream limestone blocks (photo), slightly lightened to match the Haram's stone
mats.stone.map = photoTexture('limestone.jpg', 256, 256, (g, w, h, img) => {
  if (img) {
    g.drawImage(img, 0, 0, w, h);
    g.fillStyle = 'rgba(240,226,198,.25)';
    g.fillRect(0, 0, w, h);
    return;
  }
  g.fillStyle = '#dcc29a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(120,90,50,.2)';
  for (let y = 0; y < 4; y++) {
    g.fillRect(0, y * 64, w, 2);
    for (let x = (y % 2) * 64; x < w; x += 128) g.fillRect(x, y * 64, 2, 64);
  }
});   // use worldBox() for stone boxes so the blocks keep their size
mats.stone.color.set(0xffffff);

// carved dark wood doors: photo wood, raised panels and brass studs
mats.door.map = woodTexture((g, w, h) => {
  g.strokeStyle = 'rgba(20,12,6,.6)';
  g.lineWidth = 3;
  for (const [y, ph] of [[16, 70], [100, 110], [224, 70]]) g.strokeRect(14, y, w - 28, ph);
  g.strokeStyle = 'rgba(214,170,80,.85)';
  g.lineWidth = 1.5;
  for (const [y, ph] of [[20, 62], [104, 102], [228, 62]]) g.strokeRect(18, y, w - 36, ph);
  g.fillStyle = '#d6aa50';
  for (let y = 30; y < h - 10; y += 22) for (const x of [7, w - 7]) { g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); }
  g.beginPath(); g.arc(w / 2, 155, 12, 0, 7); g.strokeStyle = '#d6aa50'; g.lineWidth = 2; g.stroke();
});
mats.door.color.set(0xffffff);

/** Dark wood (photo) with extra carving painted on top by `decorate(ctx, w, h)`. 128 × 310 canvas. */
export function woodTexture(decorate, w = 128, h = 310, repeatX = 1, repeatY = 1) {
  return photoTexture('wood.jpg', w, h, (g, W, H, img) => {
    if (img) {
      g.drawImage(img, 0, 0, W, H);
      g.fillStyle = 'rgba(60,34,16,.35)';
      g.fillRect(0, 0, W, H);
    } else {
      g.fillStyle = '#4a3a22';
      g.fillRect(0, 0, W, H);
    }
    decorate(g, W, H);
  }, repeatX, repeatY);
}

// Real surfaces are never uniform: patchy wear and dust that doesn't repeat with the tiles, and fine relief
// (bump) that catches the sun at a low angle.
macroVariation(mats.sand, { size: 26, amount: .3, dust: .5 });
macroVariation(mats.road, { size: 18, amount: .22 });
macroVariation(mats.stone, { size: 11, amount: .2, dust: .45 });
mats.sand.bumpMap = mats.sand.map; mats.sand.bumpScale = 2.2; mats.sand.roughness = 1;
mats.road.bumpMap = mats.road.map; mats.road.bumpScale = 1.6; mats.road.roughness = .93;
mats.stone.bumpMap = mats.stone.map; mats.stone.bumpScale = 1.4; mats.stone.roughness = .94;
mats.door.roughness = .62;
mats.white.roughness = .75;

glowAtNight(mats.win, 1.3);
glowAtNight(mats.gold, .25);

/** Material from litTextures(): looks like `map` by day, `glow` lights up at night (× strength). */
export function nightLitMaterial({ map, glow }, strength, opts = {}) {
  const m = lambert(0xffffff, { map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 0, ...opts });
  glowAtNight(m, strength);
  return m;
}

/** Green sign with a gold border and cream text. */
export function signMaterial(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const g = c.getContext('2d', CANVAS_OPTIONS);
  g.fillStyle = '#0f6b4a';
  g.fillRect(0, 0, 512, 112);
  g.strokeStyle = '#d4a62a';
  g.lineWidth = 5;
  g.strokeRect(5, 5, 502, 102);
  g.fillStyle = '#f5e7b0';
  g.font = 'bold 46px Georgia';
  g.textAlign = 'center';
  g.fillText(text, 256, 72);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t });
}
