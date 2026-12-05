# Contributing to Walk the Haramain

Thank you for helping. Anyone is welcome: programmers, 3D artists, and people who know Madinah and Makkah well.

## Ways to help

- **Accuracy.** You know these places: tell us what is wrong or missing (positions of gates, the Baqi, the
  Rawdah, colours, sizes). Open an issue, ideally with a description or a link to a source.
- **Realism.** Better models, materials or lighting that still run smoothly on an ordinary laptop.
- **Makkah.** The next place to build: see "Adding a new place" in the README.
- **Performance and phones.** Find what is slow and make it faster.
- **Bugs.** Open an issue saying what you did, what happened and which browser and device you used.

## Getting started

1. Fork the repository and clone your fork.
2. `npm install`, then `npm run dev` and open the address it prints.
3. Make your change on a new branch, check it in the browser (Day and Night, Low and Medium graphics), and run
   `npm run build` to be sure it still builds.
4. Open a pull request that says what you changed and why. Screenshots help a lot for visual changes.

## Guidelines

- **Respect.** These are the holiest places in Islam. Keep everything dignified: nothing comic, no music other
  than naats, and the blessed chamber of the Prophet ﷺ is never entered.
- **Only content you may share.** Textures and models must be CC0 or similarly free, with the source credited in
  `public/textures/CREDITS.md`. Photos and recordings found online are usually copyrighted. Do not commit naat
  recordings (audio files in `public/` are ignored by git on purpose).
- **Keep it smooth on modest hardware.** Aim for 30 fps or more on Medium on an integrated laptop GPU. Static
  objects are merged and culled automatically (`src/core/optimize.js`); anything that moves or changes with the
  graphics setting must set `userData.dynamic = true`.
- **Real scale.** 1 unit = 1 metre. Positions live in `src/scenes/madinah/layout.js`.
- **Code style.** Plain modern JavaScript (ES modules), short comments that say why, and names that read well.

By contributing you agree that your contribution is released under the project's [MIT licence](LICENSE).
