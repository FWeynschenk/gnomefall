# Gnomefall

Deckbuilder and physics tower defence. Campaign of 120 levels in 10 biomes, random runs and a daily road. Draw a hand each wave, place towers and traps, cast spells during the wave. Gnomes have no health: knock them off the road.

Static files, no build step. Run with `npx serve .` and open the printed address.

- `src/gfx.js` renderer and post effects (volumetric clouds, ambient occlusion, depth of field, bloom, lens effects)
- `src/world.js` map generator: single roads (`MAPS`) and networks (`NETS`) with forks, crossings, bridges and several burrows, `src/models.js` procedural models, `src/fx.js` particles and aim overlay
- `src/sim.js` physics, gnomes, statuses, towers, traps, spells
- `src/cards.js` cards, keywords, kits, trinkets, road conditions, daily gimmicks, prices
- `src/foes.js` gnome types, bosses, strengths and weaknesses per force, wave generator, levels per run
- `src/campaign.js` campaign levels, difficulty curve, goals, rewards, saved progress, suggested decks
- `src/biomes.js` biome palettes, scenery and hazards
- `src/shows.js` spells that play on the campaign map (pictures only, no physics engine)
- `src/map.js` 3D campaign map with a plot for every tower or spell a level unlocks, `src/campui.js` map, level, deck and gnome guide screens
- `src/main.js` run structure, hand, input, camera, screens
- `src/replay.js` best-moment replay and video export
- `src/dev.js` console helpers: `const D = await import('/src/dev.js')`, then `D.auto(seed, { kit: 'tinker' })` plays a run and reports the result, `D.level({...})` opens a level, `D.camp([0, 1, 2])` plays campaign levels and reports results, `D.progress(n)` sets the campaign as it would be at level n (overwrites saved progress)

Tower looks: `src/tiers.js` dresses each tower for levels 2 and 3 and merges its parts. `D.looks(['fan', 'glove'])` from `src/dev.js` shows them side by side.

Bounces: a gnome pushed by a spell starts a flight (`fly` in `sim.js`). Each tower, trap or gnome it hits scores at once and raises the multiplier on its fall, up to ×5. `#aim` steers spell pushes that would just miss a tower.

Roads: a network is a list of junctions and the roads between them. Each way from a burrow to the house is a route; a gnome stores its route (`g.r`) and the distance along it (`g.s`), and moves to another route when it is knocked onto another road. `from` is the campaign level where a network first appears, `k` its gnome count multiplier. `D.level({ road: { map: 'braid' } })` opens one.

Turning towers: dragging a tower sets `t.aim` (`AIMED` in `sim.js` lists the towers that can turn). `aimable` limits it to directions that reach a road.

Links: `#beat-<seed>-<score>` opens the same run with a score to beat, `#day-<date>-<score>` a daily.

Libraries in `vendor/`: three.js r180 (MIT), Rapier 0.19.3 (Apache-2.0).

Live at https://flwe.nl/gnomefall/. Every push to `main` publishes it (`.github/workflows/publish.yml`), without `README.md` and `src/dev.js`.
