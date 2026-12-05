/* Sound. Files are set in data/config.js; empty = silent.
 *   naats   played in a random order, one after another, round and round. A new round is shuffled again, and
 *           never starts with the naat that just ended. On/off is remembered between visits.
 *   crowd   a crowd murmur, louder near the mosque
 *   adhan   played when the time of day changes
 * Browsers only allow sound after the user has clicked or pressed a key, so everything starts on the first one. */
import { AUDIO } from '../data/config.js';

// encodeURI keeps characters such as + as they are (some servers do not decode %2B in a path)
const url = name => /^https?:\/\//.test(name) ? name : import.meta.env.BASE_URL + encodeURI(name).replace(/#/g, '%23').replace(/\?/g, '%3F');
const KEY = 'umrah.naats';

const naats = (AUDIO.naats || []).filter(Boolean);
let order = [], index = -1, player = null, started = false;
let naatsOn = localStorage.getItem(KEY) !== 'off';
const naatFns = [];

function shuffle(last) {
  order = naats.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  if (order.length > 1 && order[0] === last) [order[0], order[1]] = [order[1], order[0]];
  index = 0;
}

const broken = new Set();   // files that failed to load (e.g. not added to public/): left out of the rotation

function playNext() {
  if (broken.size >= naats.length) return;
  const last = order[index];
  if (++index >= order.length) shuffle(last);
  if (!player) {
    player = new Audio();
    player.preload = 'auto';
    player.volume = AUDIO.naatVolume ?? .6;
    player.addEventListener('ended', playNext);
    player.addEventListener('error', () => { broken.add(order[index]); setTimeout(playNext, 300); });   // missing file: skip it
  }
  if (broken.has(order[index])) return playNext();
  player.src = url(naats[order[index]]);
  if (naatsOn) player.play().catch(() => { });
}

export const audio = {
  crowd: AUDIO.crowd ? Object.assign(new Audio(url(AUDIO.crowd)), { loop: true, volume: .1 }) : null,
  adhan: AUDIO.adhan ? new Audio(url(AUDIO.adhan)) : null,

  /** Start the sound (needs a click or key press first). Safe to call many times. */
  start() {
    if (started) return;
    started = true;
    if (this.crowd) this.crowd.play().catch(() => { });
    playNext();
  },
  setCrowd(v) { if (this.crowd) this.crowd.volume = Math.max(0, Math.min(1, v)); },
  callAdhan(prayer) {
    if (this.adhan) this.adhan.play().catch(() => { });
  },

  hasNaats: naats.length > 0,
  /** The naat player (an Audio element), once the sound has started. */
  get naatPlayer() { return player; },
  get naatsOn() { return naatsOn; },
  /** Switch the naats on or off (remembered for the next visit). */
  setNaats(on) {
    naatsOn = on;
    localStorage.setItem(KEY, on ? 'on' : 'off');
    if (player) on ? player.play().catch(() => { }) : player.pause();
    naatFns.forEach(fn => fn(on));
  },
  /** fn(on) whenever the naats are switched on or off. */
  onNaats(fn) { naatFns.push(fn); fn(naatsOn); },
};

// the first click, tap or key press anywhere starts the sound
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => audio.start(), { once: true, capture: true });
