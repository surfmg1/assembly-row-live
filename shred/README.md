# Assembly Row Shred

Snowboarding in twelve places, from Big Bear to an alien ocean world, plus the original Assembly Row streets. One HTML file, Three.js, no server.

Places: Assembly Row (four runs), Big Bear, Aspen Highlands, Mammoth, Niseko, Yosemite, Fire and Ice (Iceland), Zermatt, Gulmarg, Megamall 99, Karakoram, Vesper b. The hard ones do not have to be survivable.

- Play the built file: `docs/shred/index.html` (or `npm run build` → `dist/index.html`)
- Runs: The Row, Marketplace (up the drift and along the roof), Draw Seven Pipe, Mystic Tow, Free ride
- `src/ride.ts` physics, tricks, score · `src/course.ts` layout, traffic, animals · `src/terrain.ts` the hill
- `src/city.ts`, `facade-*` buildings · `src/props.ts`, `src/rider.ts` models · `src/audio*`, `music.ts` synthesised sound
- `src/economy.ts`, `catalog.ts`, `art*` packs, items, artwork · `src/ui*` menus and HUD
- `src/levels/*` the places (`node tools/levels-index.mjs` after adding one) · `src/field.ts`, `world.ts` terrain and scenery · `src/drama.ts` patrol, avalanche, rescue · `src/pad.ts` controller · `src/songs.ts` the player's own music
- `blender/*.py` rebuild `assets/*.glb` with headless Blender 5.2 (`rider_*.py` also needs the CC0 MakeHuman base mesh, folder in `MH_DIR`)
- `npm test`, `npm run typecheck`, `node tools/play.mjs` (scripted screenshots), `node tools/live.mjs` (smoke test)

Controls: A/D steer and spin, W tuck / front flip, S brake / back flip, hold Space and release to jump, E grab, Shift butter, R restart, P pause, M next song. Touch and gamepad work too.
Coins are earned only by riding. The hill is steeper than the real street, on purpose.

PS5 controller: left stick steers, Cross or R2 jumps, right stick grabs, L1/R1 cork, L2 tweak or brake, Circle butter, Triangle camera, d-pad left/right songs, Options pause.
Your own music: Music tab, Choose files. Songs stay in the browser and are not part of this repository.
