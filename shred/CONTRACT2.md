# Shred v2: build contract (supersedes CONTRACT.md where they differ)

The game grows from one hill to twelve places, ridden with a PS5 controller on a big monitor. Quality target set by the owner: the look of the best open-mountain snowboard games. Low raking sun across real-looking snow, long blue tree shadows, carved trenches with thrown-up edges, powder, haze between ridges, lens flare, huge readable peaks. Machine: MacBook with an A18 Pro (6-core CPU, 5-core GPU, 8 GB), 1080p to 4K monitor; phones second.

**Rules**
- Everything still ships as ONE html file (<= 16 MB, now ~6 MB), no network, no fetch, no workers, no WASM, no eval. GLBs import through esbuild's binary loader (`import glb from '../assets/x.glb'`), no textures inside. Prefer compact quantised data. Your asset budget is in your brief.
- Work only in /home/claude/assembly-row-live/shred. Touch ONLY files you own. No git commands, no installs unless your brief says so, no publishing. Leave other people's processes alone. Two slow shared CPU cores: few screenshots, no idle loops, no full test suites in a loop, heavy number crunching in C (gcc -O3).
- World frame, headings: `src/types.ts`, `src/level-types.ts` (READ BOTH FULLY). Metres. Downhill is -z. Models face -z, origin on the ground.
- three r183, TypeScript strict; `npx tsc --noEmit -p .` clean for your files. MeshStandard/Physical materials lit by the engine's sun, sky light and environment. ACES tone mapping and bloom happen in the engine (emissive above ~1 blooms). Canvas colour textures need SRGBColorSpace. Snow resting on things: `applySnow` in `src/snow.ts`.
- Merge and instance. No per-frame allocation. Whole frame target: <= 350 draws, <= 1.6 M triangles on high, half on medium.
- Originality: real place names are fine as plain text. No brand or resort logos, no copied trail-map art, no existing game's assets, characters or HUD. Culture is shown with respect and accuracy.
- Blender: `/home/claude/w/bl/bin/python script.py` (`import bpy`, 5.2). Scripts in `blender/`, output in `assets/`. Existing helpers worth reading: `blender/props_lib.py`, `src/props.ts` (uber material with surface class in vertex alpha: one draw per prop), `blender/rider_lib.py`.
- Look at your work with `node tools/shot.mjs tools/demo-<you>.ts shots/<you> 1280x720 <n>` (entry sets `window.__ready`, `window.__shot(i)`), view the JPEGs, criticise them against real photographs of the subject, iterate at least three real rounds. Use the engine's `src/sky.ts` + `src/post.ts` + snow ground from `src/ground.ts` for honest light.
- Finish with a SHORT report: files, sizes, API deviations, weak spots. Work so that a half-finished state still compiles; write files early.
