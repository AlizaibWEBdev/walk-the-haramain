/* Tall lantern pillars on the plaza: granite plinth, carved pink shaft, dark capital,
 * gold-framed glass lantern with a pyramid roof and spike (as in the reference photos). */
import * as THREE from 'three';
import { addObject, box, lambert, instanced, canvasTexture, litTextures } from '../../core/helpers.js';
import { mats, nightLitMaterial } from '../../core/materials.js';
import { solid } from '../../core/collision.js';
import { onTimeOfDay } from '../../core/timeOfDay.js';
import { PLAZA } from './layout.js';

const shaftTex = canvasTexture(64, 512, (g, w, h) => {
  g.fillStyle = '#c49a86';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#8f6652';
  g.lineWidth = 2;
  g.strokeRect(7, 10, w - 14, h - 110);       // long recessed panel
  g.strokeRect(7, h - 90, w - 14, 80);        // carved lower panel
  for (let y = h - 86; y < h - 14; y += 12) {
    g.beginPath(); g.moveTo(9, y); g.lineTo(w - 9, y + 12); g.moveTo(w - 9, y); g.lineTo(9, y + 12); g.stroke();
  }
}, 1, 1, 1);

const capitalTex = canvasTexture(64, 48, (g, w, h) => {
  g.fillStyle = '#6e6a66';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#4c4845';
  g.lineWidth = 2;
  g.strokeRect(4, 4, w - 8, h - 8);
  g.beginPath(); g.arc(w / 2, h / 2, 11, 0, 7); g.stroke();
  for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(w / 2, h / 2, 3, 10, i * Math.PI / 6, 0, 7); g.stroke(); }
}, 1, 1, 1);

// glass panes in a gold frame; the panes glow at night
const lanternTex = litTextures(64, 96, (g, w, h, lit) => {
  g.fillStyle = lit ? '#000' : '#c9a23a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = lit ? '#ffcf70' : '#fff3d0';
  g.beginPath();
  g.moveTo(9, h - 8); g.lineTo(9, 22);
  g.quadraticCurveTo(9, 9, w / 2, 7);
  g.quadraticCurveTo(w - 9, 9, w - 9, 22);
  g.lineTo(w - 9, h - 8);
  g.closePath();
  g.fill();
  g.fillStyle = lit ? '#000' : '#b58e2e';
  g.fillRect(w / 2 - 1.5, 7, 3, h - 15);
  g.fillRect(9, h * .55, w - 18, 3);
});

export function buildLanterns() {
  // around the edges of the plaza, between the palms
  const spots = [];
  for (const x of [30, 70, 110, 150, 190, 230, 270]) for (const s of [-1, 1]) spots.push([s * x, PLAZA.n - 4], [s * x, PLAZA.s + 4]);
  for (let z = PLAZA.s + 20; z <= PLAZA.n - 30; z += 40) for (const s of [-1, 1]) spots.push([s * (PLAZA.x - 4), z]);
  const at = y => spots.map(p => [p[0], y, p[1]]);

  const roof = new THREE.ConeGeometry(1.65, 1.3, 4);
  roof.rotateY(Math.PI / 4);

  instanced(box(2.6, 1.2, 2.6), lambert(0x6f6a66), at(.6));                               // plinth
  instanced(box(1.5, 12, 1.5), lambert(0xffffff, { map: shaftTex }), at(7.2));            // shaft
  instanced(box(2.1, 1.6, 2.1), lambert(0xffffff, { map: capitalTex }), at(14));          // capital
  instanced(box(2.4, .3, 2.4), mats.gold, at(14.95));
  instanced(box(1.9, 2.6, 1.9), nightLitMaterial(lanternTex, 1.4), at(16.4), false);      // lantern
  instanced(box(2.3, .3, 2.3), mats.gold, at(17.85));
  instanced(roof, mats.gold, at(18.65));
  instanced(new THREE.SphereGeometry(.3, 10, 8), mats.gold, at(19.5));
  instanced(new THREE.ConeGeometry(.18, 1.6, 8), mats.gold, at(20.4));                    // spike
  spots.forEach(p => solid(p[0], p[1], 2.6, 2.6));

  // glow sprites around each lantern
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(spots.flatMap(p => [p[0], 16.4, p[1]]), 3));
  const glow = new THREE.PointsMaterial({
    map: canvasTexture(64, 64, g => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,220,140,1)');
      r.addColorStop(.3, 'rgba(255,190,90,.5)');
      r.addColorStop(1, 'rgba(255,170,60,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    }),
    size: 30, sizeAttenuation: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0,
  });
  addObject(new THREE.Points(geo, glow));
  onTimeOfDay(t => glow.opacity = t.lanternGlow);
}
