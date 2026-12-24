# Gnomefall

Deckbuilder and physics tower defence. Draw a hand each wave, place towers and traps, cast spells during the wave. Gnomes have no health: knock them off the road.

Static files, no build step. Run with `npx serve .` and open the printed address.

- `src/gfx.js` renderer and post effects (volumetric clouds, ambient occlusion, depth of field, bloom, lens effects)
- `src/world.js` map generator, `src/models.js` procedural models, `src/fx.js` particles and aim overlay
- `src/sim.js` physics, gnomes, statuses, towers, traps, spells
- `src/cards.js` cards, keywords, kits, trinkets, road conditions, daily gimmicks, prices
- `src/foes.js` gnome types, bosses, wave generator, levels per run (balance lives here)
- `src/main.js` run structure, hand, input, camera, screens
- `src/replay.js` best-moment replay and video export
- `src/dev.js` console helpers: `const D = await import('/src/dev.js')`, then `D.auto(seed, { kit: 'tinker' })` plays a run and reports the result, `D.level({...})` opens a level

Links: `#beat-<seed>-<score>` opens the same run with a score to beat, `#day-<date>-<score>` a daily.

Libraries in `vendor/`: three.js r180 (MIT), Rapier 0.19.3 (Apache-2.0).

Live at https://flwe.nl/gnomefall/. To update it, copy everything except `src/dev.js` and `README.md` to `Fweynschenk.github.io/astro/public/gnomefall/`, run `npm run build` in `Fweynschenk.github.io/astro`, then commit and push.
