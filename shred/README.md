# Assembly Row Shred

Urban snowboarding down a snowed-in Assembly Row. One HTML file, Three.js, no server, no network.

- Play the built file: `docs/shred/index.html` (or `npm run build` → `dist/index.html`)
- Runs: The Row, Marketplace (up the drift and along the roof), Draw Seven Pipe, Mystic Tow, Free ride
- `src/ride.ts` physics, tricks, score · `src/course.ts` layout, traffic, animals · `src/terrain.ts` the hill
- `src/city.ts`, `facade-*` buildings · `src/props.ts`, `src/rider.ts` models · `src/audio*`, `music.ts` synthesised sound
- `src/economy.ts`, `catalog.ts`, `art*` packs, items, artwork · `src/ui*` menus and HUD
- `blender/*.py` rebuild `assets/*.glb` with headless Blender 5.2 (`rider_*.py` also needs the CC0 MakeHuman base mesh, folder in `MH_DIR`)
- `npm test`, `npm run typecheck`, `node tools/play.mjs` (scripted screenshots), `node tools/live.mjs` (smoke test)

Controls: A/D steer and spin, W tuck / front flip, S brake / back flip, hold Space and release to jump, E grab, Shift butter, R restart, P pause, M next song. Touch and gamepad work too.
Coins are earned only by riding. The hill is steeper than the real street, on purpose.
