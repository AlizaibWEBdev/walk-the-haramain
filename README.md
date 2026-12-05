# Walk the Haramain

A free, open-source 3D walk through Madinah: Masjid an-Nabawi, the Green Dome, the Rawdah, Jannat al-Baqi,
Quba and Uhud, at real scale in your browser. Built with [three.js](https://threejs.org) and
[Vite](https://vite.dev). Makkah is next. Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Run it

You need [Node.js](https://nodejs.org) 20.19 or newer.

```
npm install      # once
npm run dev      # opens http://localhost:5173 and reloads when you save a file
npm run build    # makes the finished site in dist/ (upload that folder to any web host)
npm run preview  # check the built site locally
```

Controls:

- **Computer:** W A S D or arrow keys to walk, Shift to run, drag with the mouse to look around, mouse wheel to
  zoom (third person), V for first / third person.
- **Phone and tablet** (detected automatically): touch the left part of the screen and a see-through joystick
  appears under your thumb (push it to the edge to run); drag on the right part to look around; pinch to zoom.
  Both thumbs work at the same time. Portrait and landscape both work; the view widens on tall screens.

Everything else (time of day, graphics, naats, view, quick travel, full screen) is in the ⚙ Settings button.

## Naats (background audio)

The game can play naats in a random order while you walk (switch them off in ⚙ Settings). **No recordings are
included in this repository**, because they belong to their reciters and producers. To add your own:

1. Put the audio files (mp3, m4a, ogg ...) in `public/`.
2. List their file names in `AUDIO.naats` in `src/data/config.js`.

Files that are listed but missing are skipped. Audio files in `public/` are ignored by git, so they are never
committed by accident. For a hosted site (e.g. Vercel builds from git, so it never sees those files), list full
`https://` addresses of audio you are allowed to share instead of file names.

## Deploy (Vercel)

`vercel.json` is set up: import the GitHub repository at [vercel.com/new](https://vercel.com/new) and deploy; no
settings need changing. Vercel runs `npm ci` and `npm run build` and serves `dist/`. Any other static host works
too: upload the `dist/` folder made by `npm run build`.

## Where things live

```
index.html                 page layout (title, buttons, panels)
src/
  main.js                  starts everything and runs the frame loop
  styles.css               look of the buttons and panels
  data/                    TEXT AND SETTINGS — scholars can review this without touching code
    config.js              graphics presets, audio files, Day/Golden/Night looks
    madinah/places.js      quick-travel points (Settings → Go to)
  core/                    shared by every place
    renderer.js            renderer, scene, camera
    helpers.js             add(), instanced(), canvasTexture(), worldBox() ...
    photos.js              real photo textures, with a painted fallback until they load
    materials.js           shared materials (stone, gold, sand, wood ...)
    sky.js                 sky, sun, clouds, sky reflections
    post.js                bloom at night (Medium/High), ambient occlusion (High); by day the scene is drawn directly
    optimize.js            draws only what can be seen: merges static meshes into map tiles, skips tiles out of view
                           or too far for their size, skips the mosque interior from outside
    timeOfDay.js           Day / Golden / Night
    quality.js             Low / Medium / High graphics, and dynamic resolution (keeps it at about 28+ fps)
    collision.js           walls the player can't walk through (kept in a grid for speed), and ground height (hills)
    input.js               keyboard, mouse, touch: phone/tablet detection, floating joystick, look, pinch
    audio.js               naats (random order, on/off in Settings), crowd sound and adhan hooks
  player/                  the pilgrim and the camera (3rd person, or 1st person with V)
  ui/menu.js               the ⚙ Settings panel: time of day, graphics, naats, view, go to
  scenes/
    madinah/               one file per area: masjid, interior, furnishings, umbrellas, baqi, city, ground, lanterns, crowd
      hall.js              prayer-hall layout: the blessed chamber, its barrier, al-Muwajaha, Rawdah, minbar
      ziyarah.js           wider map: Masjid Quba and Quba Avenue, al-Ghamamah, Uhud (cemetery, Sayyid al-Shuhada)
      layout.js            positions of everything: mosque walls and gates, minarets, plaza, Baqi, courtyards, sliding domes;
                           SHOW_CITY turns the hotels and city blocks on or off
      baqiGraves.js        the Baqi graves (earth mound, ring of rough stones, head and foot stone), near/far detail
    shared/                pieces any city can reuse: people.js (people at real human size), palm.js, mosque.js
public/                    put models/, audio (naats), textures/ here
  textures/                CC0 photo textures from Poly Haven (see textures/CREDITS.md)
```

## Adding a new place (e.g. Makkah)

1. Make `src/scenes/makkah/index.js` with a `buildMakkah()` that returns the same shape as `buildMadinah()`
   (`start`, `travel`, `update()`).
2. Put its text in `src/data/makkah/`.
3. Load it from `main.js`.

## Notes

- Masjid an-Nabawi is at real size (1 unit = 1 m): a 332 × 330 m building less two open corners, about
  98,000 m² (the real ground floor is about 98,500 m²), a plaza about 100 m wide around it with 25.5 m
  umbrellas, and hotels beyond the ring road. The exact outline and gate positions are approximate.
- As in reality, the Ottoman-era hall shows its own outside walls: the King Fahd wings start north of the
  historic gates (Bab as-Salam, Bab al-Baqi, ...), which open onto plazas through tall carved portals. The
  outer walls and their doors are listed in `WALLS` in `scenes/madinah/layout.js`; `inMosque()` tells whether a
  point is inside the outline.
- Old hall: pink-grey brick walls with a gold band and orange carved doors, a roof of small ribbed domes (on
  drums near the qibla wall), the white dome on an octagonal drum, the Green Dome on a cream stepped base,
  and the main minaret and Bab as-Salam minaret in their own older styles.
- Camera: drag up to look up (third person: the camera drops low behind you and tilts up); V for first person.
- The wider map is compressed: distances to Quba and Uhud are much shorter than in reality.
- Walking speed: 9 (walk) / 18 (Shift, run). Change `WALK` and `RUN` in `player/player.js`.
- Directions in Madinah: +z north, −z south (qibla), +x west, −x east. See `scenes/madinah/layout.js`.
- Positions of the named places (for example the graves in Jannat al-Baqi) are approximate. Corrections from
  people who know these places well are very welcome.
- The blessed chamber of the Prophet ﷺ cannot be entered: a barrier with collision surrounds it
  (`BARRIER` in `scenes/madinah/hall.js`).
- Textures: only use images whose licence allows it (CC0 or similar). Photos of the Haram found on
  the web are usually copyrighted. Credits are in `public/textures/CREDITS.md`.
- Performance: static objects are merged into map tiles and drawn only when in view and near enough for their
  size (`core/optimize.js`); the resolution drops a little when the frame rate falls under about 28 fps.

## Licence

The code is under the [MIT licence](LICENSE). The textures are CC0 (see `public/textures/CREDITS.md`).
