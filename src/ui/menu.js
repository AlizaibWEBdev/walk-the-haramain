/* Settings: one gear button (top right) that opens a small panel with time of day, graphics quality,
 * naats on/off, first/third person and quick travel. The panel stays out of the way until the gear is clicked. */
import { timeNames, currentTime, setTimeOfDay, onTimeOfDay } from '../core/timeOfDay.js';
import { qualityNames, qualityName, setQuality, onQuality } from '../core/quality.js';
import { ULTRA, saveQuality } from '../core/detail.js';
import { view, setFirstPerson, onViewChange } from '../player/camera.js';
import { audio } from '../core/audio.js';

const $ = id => document.getElementById(id);

/** place: the current scene (travel list). teleport(x, z, yaw) moves the player. */
export function setupMenu(place, teleport) {
  const gear = $('gear'), panel = $('settings');
  const open = on => {
    panel.hidden = !on;
    gear.setAttribute('aria-expanded', on);
    gear.classList.toggle('on', on);
  };
  gear.onclick = e => { e.stopPropagation(); open(panel.hidden); gear.blur(); };
  // a click in the 3D view, or Escape, closes the panel
  addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && e.target !== gear && !gear.contains(e.target)) open(false); });
  addEventListener('keydown', e => { if (e.code === 'Escape') open(false); });

  // after choosing, give the keyboard back to walking
  const done = el => el.blur();

  // time of day
  const time = $('tod');
  time.replaceChildren(...timeNames.map(n => new Option(n, n)));
  time.value = currentTime;
  time.onchange = () => { setTimeOfDay(time.value); done(time); };
  onTimeOfDay((t, name) => time.value = name);

  // graphics quality
  const gq = $('gq');
  gq.replaceChildren(...qualityNames.map(n => new Option(n, n)));
  gq.value = qualityName;
  gq.onchange = () => {
    // Ultra paints its textures while the place is built: going into or out of it means building again
    if ((gq.value === 'Ultra') !== ULTRA) {
      saveQuality(gq.value);
      location.reload();
      return;
    }
    setQuality(gq.value, true);
    done(gq);
  };
  onQuality((q, name) => gq.value = name);

  // naats on / off
  const naat = $('naat');
  naat.onchange = () => { audio.setNaats(naat.value === '1'); done(naat); };
  audio.onNaats(on => naat.value = on ? '1' : '0');
  if (!audio.hasNaats) naat.parentElement.hidden = true;

  // first / third person
  const pv = $('pv');
  pv.onchange = () => { setFirstPerson(pv.value === '1'); done(pv); };
  onViewChange(fp => pv.value = fp ? '1' : '0');

  // quick travel
  const select = $('tp');
  const first = new Option('Choose a place…', '', true, true);
  first.disabled = true;
  select.replaceChildren(first, ...place.travel.map((p, i) => new Option(p.label, i)));
  select.onchange = () => {
    const p = place.travel[select.value];
    teleport(p.x, p.z, p.yaw || 0);
    select.value = '';
    done(select);
    open(false);
  };
  if (view.firstPerson) pv.value = '1';

  // full screen (phones and tablets that allow it: hides the browser bars)
  const fs = $('fs'), root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const current = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (request) {
    fs.hidden = false;
    fs.onclick = () => {
      if (current()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else request.call(root).catch?.(() => { });
      open(false);
    };
    const label = () => fs.textContent = current() ? 'Exit full screen' : 'Full screen';
    addEventListener('fullscreenchange', label);
    addEventListener('webkitfullscreenchange', label);
  }
}
