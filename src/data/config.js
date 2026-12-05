/* Global settings: graphics presets, audio files, time-of-day looks. */

// Graphics presets.
//   pixelRatio     highest screen pixel ratio to render at
//   shadowMapSize  sun shadow resolution, 0 = shadows off
//   umbrellas      how many Madinah umbrellas to show
//   reflections    shiny marble reflects the sky
//   clouds         number of clouds
//   crowd          number of pilgrims (walking crowds use a bit more, spread over the bigger map)
//   bloom          lamps and lit windows glow at dusk and night (only used with ambientOcclusion, i.e. High)
//   ambientOcclusion  soft shadows where surfaces meet (costly: High and Ultra)
//   shadowRange    sun shadows reach this far around the player, metres (default 60)
// Ultra also paints every texture up to 4 × sharper, loads 2048 px photos and gives surfaces relief (normal maps):
// for strong graphics chips. Switching into or out of it reloads the page (see src/core/detail.js).
export const GRAPHICS = {
  Low: { pixelRatio: 1.25, shadowMapSize: 0, umbrellas: 100, reflections: false, clouds: 6, crowd: 60, bloom: false, ambientOcclusion: false },
  Medium: { pixelRatio: 1.5, shadowMapSize: 1024, umbrellas: 999, reflections: true, clouds: 12, crowd: 150, bloom: true, ambientOcclusion: false },
  High: { pixelRatio: 2, shadowMapSize: 2048, umbrellas: 999, reflections: true, clouds: 20, crowd: 300, bloom: true, ambientOcclusion: true },
  Ultra: { pixelRatio: 3, shadowMapSize: 4096, shadowRange: 90, umbrellas: 999, reflections: true, clouds: 24, crowd: 400, bloom: true, ambientOcclusion: true },
};

// Audio: put your own recordings in public/ and write their file names here. Empty = silent.
export const AUDIO = {
  crowd: '',
  adhan: '',
  // naats: played one after another in a random order, round and round, while the game runs
  // (switch them off in ⚙ Settings). Any format the browser plays: mp3, m4a, ogg ...
  // A file name means a file in public/; a full https:// address plays a file hosted elsewhere.
  naats: [
    'Khula Hai Sabhi Ke Liye Baab e Rehmat  Slowed+Reverb  Vocals Only  Naat Sharif - Islamic Edits.mp3',
    'Wo Shehr e Mohabbat - Beautiful Naat Sharif - Zohaib Ashrafi - Zohaib Ashrafi.mp3',
    'videoplayback.m4a',
  ],
  naatVolume: .6,
};

// Time-of-day looks. Colours are hex. sunPosition is a direction (x, y, z).
//   lanternGlow  glow around lanterns + warm light around the player (0..1)
//   nightLights  how strongly windows, domes and minarets light up (0..1)
//   prayer       the prayer announced when switching to this time
//   exposure     base camera exposure (the eye is dark-adapted at night, so night is brighter)
//   grade        colour grade: saturation, tint (r, g, b), vignette, film grain
// The sky's horizon colour and the distance haze (fog) are the same colour on purpose, so far-away things
// fade into the sky the way they do in real air (aerial perspective).
export const TIMES_OF_DAY = {
  Day: {
    skyTop: 0x2a66bd, skyHorizon: 0xcbd9e4, sunColor: 0xfff0d4, sunIntensity: 1.05, sunPosition: [80, 120, 60],
    hemiSky: 0xbcd4f2, hemiGround: 0xc2ad82, hemiIntensity: .7, fog: 0xcbd9e4, fogDensity: .00062,
    cloudColor: 0xffffff, cloudOpacity: .9, lanternGlow: 0, nightLights: 0, prayer: 'Dhuhr',
    exposure: .82, grade: { sat: .94, tint: [1.02, 1.0, .965], vig: .3, grain: .012 },
  },
  // afternoon: the sun is in the west (+x)
  Golden: {
    skyTop: 0x3d63a0, skyHorizon: 0xf2b88a, sunColor: 0xffa24c, sunIntensity: .95, sunPosition: [140, 35, 40],
    hemiSky: 0xffc99a, hemiGround: 0x9a7a5a, hemiIntensity: .55, fog: 0xe9b58c, fogDensity: .0007,
    cloudColor: 0xffc79a, cloudOpacity: .85, lanternGlow: .3, nightLights: .25, prayer: 'Asr',
    exposure: .9, grade: { sat: .96, tint: [1.04, 1.0, .93], vig: .34, grain: .014 },
  },
  // dusk: sun just above the western horizon, lanterns and minarets already lit
  Maghrib: {
    skyTop: 0x1e3a74, skyHorizon: 0xdc9578, sunColor: 0xff7a3a, sunIntensity: .4, sunPosition: [160, 7, 30],
    hemiSky: 0x8a90c0, hemiGround: 0x6a5450, hemiIntensity: .55, fog: 0xc98a78, fogDensity: .0007,
    cloudColor: 0xf2a68a, cloudOpacity: .85, lanternGlow: .8, nightLights: .8, prayer: 'Maghrib',
    exposure: 1.25, grade: { sat: .92, tint: [1.02, .99, 1.0], vig: .38, grain: .02 },
  },
  Night: {
    skyTop: 0x040817, skyHorizon: 0x172552, sunColor: 0x7f95d0, sunIntensity: .2, sunPosition: [-60, 100, -80],
    hemiSky: 0x3a4a7a, hemiGround: 0x1a1a22, hemiIntensity: .34, fog: 0x0f1a3c, fogDensity: .0007,
    cloudColor: 0x303a5a, cloudOpacity: .35, lanternGlow: 1, nightLights: 1, prayer: 'Isha',
    exposure: 1.55, grade: { sat: .85, tint: [.94, .98, 1.07], vig: .42, grain: .025 },
  },
};
