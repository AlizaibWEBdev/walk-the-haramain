/* Prayer rug texture (one rug ≈ 4.4 × 2.2 units). Repeat it to cover an area with rows of rugs. */
import { canvasTexture } from '../../core/helpers.js';

export const RUG_W = 4.4, RUG_D = 2.2;

export const GREEN = { stripe: '#5aa874', border: '#1d6440', field: '#2a7a4e', medallion: '#3d9464', pale: 'rgba(226,238,206,.6)' };
export const RED = { stripe: '#c46a5a', border: '#6e1c26', field: '#8c2732', medallion: '#a8424a', pale: 'rgba(240,220,190,.6)' };

export function rugTexture(c) {
  return canvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = c.stripe;                 // light stripe between rugs
    g.fillRect(0, 0, w, h);
    g.fillStyle = c.border;                 // border band
    g.fillRect(5, 5, w - 10, h - 10);
    g.fillStyle = c.pale;                   // border motifs
    for (let x = 16; x < w - 12; x += 10) { g.fillRect(x, 10, 4, 4); g.fillRect(x, h - 14, 4, 4); }
    for (let y = 18; y < h - 14; y += 10) { g.fillRect(10, y, 4, 4); g.fillRect(w - 14, y, 4, 4); }
    g.fillStyle = c.field;                  // field
    g.fillRect(19, 19, w - 38, h - 38);
    g.strokeStyle = c.pale;
    g.lineWidth = 1.5;
    g.strokeRect(19, 19, w - 38, h - 38);
    g.globalAlpha = .45;                    // small scattered flowers
    for (let i = 0; i < 40; i++) {
      const x = 26 + Math.random() * (w - 52), y = 26 + Math.random() * (h - 52);
      g.fillStyle = c.pale;
      g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x + 3, y); g.lineTo(x, y + 3); g.lineTo(x - 3, y); g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = c.medallion;              // central medallion
    g.beginPath(); g.ellipse(w / 2, h / 2, 46, 26, 0, 0, 7); g.fill();
    g.strokeStyle = c.pale;
    g.lineWidth = 2;
    g.stroke();
    g.beginPath(); g.ellipse(w / 2, h / 2, 26, 14, 0, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(w / 2 - 60, h / 2); g.lineTo(w / 2 + 60, h / 2); g.stroke();
    g.fillStyle = c.medallion;              // corner pieces
    for (const [cx, cy] of [[19, 19], [w - 19, 19], [19, h - 19], [w - 19, h - 19]]) {
      g.beginPath(); g.arc(cx, cy, 18, 0, 7); g.fill();
    }
  }, 1, 1, 1);
}
