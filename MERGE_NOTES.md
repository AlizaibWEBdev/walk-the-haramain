# Merge notes

Combined from three zips:
- virtual-umrah.zip          -> base (newest main: bigger mosque layout, camera look-up, three 0.187 / Vite 8)
- virtual-umrah-baqi.zip     -> Dev 1: Jannat al-Baqi at real size (baqi.js rewritten, BAQI layout, hotels moved,
                                visitors on the paths, info cards, travel menu, facts row). See BAQI_NOTES.md.
- virtual-umrah-realistic.zip-> Dev 2: realism/texture pass (macroVariation material weathering, sky, post-processing,
                                renderer, time of day, config, main, plaza/courtyard marble, hotels, crowd, palms,
                                people, head-bob camera, styles).

Both dev zips were branched from an OLDER snapshot than the base, so only each dev's own changes were applied on top
of the base; the base's newer work was kept. Notable choices:
- package.json, package-lock.json, vite.config.js: kept from the base (newer than both dev copies).
- layout.js: base layout (WALL_N 285, etc.) + Dev 1's BAQI definitions.
- places.js (travel menu): base Bab as-Salam / Bab al-Baqi positions + Dev 1's two Jannat al-Baqi entries.
- camera.js: base look-up feature + Dev 2's walking head-bob.
- Line endings normalised to LF.

Build: npm install && npm run build   (dist/ included, built from this merged source)
