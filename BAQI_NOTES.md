# Jannat al-Baqi: what changed and what is approximate

Files: src/scenes/madinah/baqi.js (rewritten), layout.js (BAQI, BAQI_SITES, inBaqi), city.js (hotels moved behind the
Baqi), ground.js (no palms inside), crowd.js (visitors on the paths), data/madinah/places.js and facts.js (info cards,
travel menu, facts row), index.js (passes the grave count to Facts).

Real figures used: area about 175,000-180,000 m2 (older figure 56,000 m2); three gates (main one on the west);
plain graves, no domes (removed 1925/26). The model is 380 x 450 m = 171,000 m2.

Approximate (needs review): the outline, the path grid, the positions of the named graves (Ahl al-Bayt, Ibrahim,
Halima, martyrs of al-Harra, Uthman), the gate design, and all info-card text.

No photo of the Baqi is embedded: photos of it found online are copyrighted (see public/textures/CREDITS.md).
The ground reuses the project's CC0 desert_ground.jpg, toned greyer.

Build: dist/ is NOT included because it has to be rebuilt:  npm install && npm run build
(package.json and vite.config.js were added for that; if you already have your own, keep yours.)
Graves shown: Low 30%, Medium 70%, High 100% of about 26,000.
