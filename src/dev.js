// Dev helper, not published: const D = await import('/src/dev.js') in the console.
const g = window.__gnomefall;
const cond = (o = {}) => ({ seed: 5, cond: 'quiet', foes: ['runner', 'powder'], boss: 'king', ...o });
// Drops straight into a level with a kit and trinkets.
export function level(o = {}) {
  const { kit = 'brawler', trinkets = [], lv = 0, mode = 'random', day = null, seed = 5, deck } = o; g.start(mode, seed, { day }); Object.assign(g.G, { kit, trinkets, level: lv, hist: Array.from({ length: lv + 1 }, () => []) });
  g.G.deck = (deck || ['shove', 'shove', 'glove', 'fan', 'cracker', 'mine', 'spring', 'plan']).map(x => (typeof x === 'string' ? g.mk(x) : x)); g.enter(cond(o.road)); Object.assign(g.rig, { c: g.rig.fit.c.clone(), d: g.rig.fit.d, az: g.rig.fit.az, pt: g.rig.fit.pt });
}
export function run(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { g.advance(1 / 60); g.gfx.waves.forEach(w => { w.t += 1 / 60; }); } }
export function crowd(n = 40, a = 20, b = 32, kinds = ['gnome', 'gnome', 'runner', 'powder', 'gnome', 'brute', 'gnome', 'balloon']) { for (let i = 0; i < n; i++) g.sim.spawn(kinds[i % kinds.length], a + (b - a) * i / n, Math.sin(i * 2.4) * 1.2); }
export function zoom(s, d = 24) { const p = g.sim.world.at(s); g.rig.c.set(p.x, p.y + 1, p.z); g.rig.d = d; const f = g.rig.fit; f.c.copy(g.rig.c); f.d = d; }
// Shows towers side by side at levels 1, 2 and 3 on a plain background, as a picture over the page.
export async function looks(ids, w = 330, hgt = 300) {
  const THREE = await import('three'), { tower } = await import('./tiers.js'), s = new THREE.Scene(), l = new THREE.DirectionalLight(0xffe6c4, 3.4), cam = new THREE.PerspectiveCamera(26, w / hgt, 0.1, 100), c = document.createElement('canvas'), x = c.getContext('2d'), r = g.gfx.r; g.hold = true; l.position.set(-3, 5, 4); s.add(l); s.environment = g.gfx.env; s.environmentIntensity = 0.8; s.background = new THREE.Color(0x2f8b98); c.width = w * 3; c.height = hgt * ids.length; const info = []; r.setPixelRatio(1); r.setSize(w, hgt, false);
  ids.forEach((id, j) => { for (let lv = 1; lv < 4; lv++) { const m = tower(id, lv); m.tick(1.3); let n = 0, t = 0; m.group.traverse(o => { if (o.isMesh) { n++; t += o.geometry.attributes.position.count / 3; } }); info.push(`${id}${lv}: ${n} parts ${Math.round(t)} tris`); s.add(m.group); const b = new THREE.Box3().setFromObject(m.group), z = b.getSize(new THREE.Vector3()), o = b.getCenter(new THREE.Vector3()), R = Math.max(z.y, Math.hypot(z.x, z.z) * 0.72) * 0.5; cam.position.copy(o).addScaledVector(new THREE.Vector3(0.75, 0.5, 1).normalize(), R / Math.tan(0.2269) * 1.05); cam.lookAt(o); cam.updateMatrixWorld(); r.setRenderTarget(null); r.render(s, cam); x.drawImage(r.domElement, (lv - 1) * w, j * hgt, w, hgt); s.remove(m.group); } });
  g.gfx.resize(); let i = document.getElementById('looks'); if (!i) { i = document.createElement('img'); i.id = 'looks'; i.style.cssText = 'position:fixed;left:0;top:0;z-index:99;max-height:100vh;max-width:100vw'; document.body.append(i); } i.src = c.toDataURL(); return info.join(', ');
}
// Falls caused by one card against a crowd of a given type.
export function test(id, kinds = ['gnome'], { up = false, n = 24, sec = 6, lat = 1, pre = null, opt = {} } = {}) {
  g.hold = true; level(opt); g.G.phase = 'test'; const L = g.sim.world.len, s = L * 0.5; g.G.falls = 0; const d = g.mk(id, up), type = { banana: 1, mine: 1, ice: 1, tar: 1, spring: 1, wall: 1, domino: 1, door: 1, puddle: 1, coals: 1, bumper: 1, geyser: 1 }[id];
  if (g.CARDS[id].type === 'tower') { const P = g.sim.world.pads, p = P[P.length >> 1]; g.sim.addTower(p, d); g.G.phase = 'test'; crowd(n, Math.max(p.s - 16, 1), p.s - 3, kinds); run(sec); return g.G.falls; }
  if (type) { g.sim.beginWave(); g.sim.addTrap(d, { s, lat }); crowd(n, s - 14, s - 3, kinds); run(sec); } else { crowd(n, s - 5, s + 3, kinds); run(0.3); pre?.(); g.cast(id, s, lat, up); run(sec); } return g.G.falls;
}
// Plays a whole run without drawing.
export function auto(seed, { kit, mode = 'random', day = null, skill = 1, up = true, brief = false } = {}) {
  g.hold = true; while (document.getElementById('bSpeed').textContent !== '1×') document.getElementById('bSpeed').click(); g.bot.kit = kit; g.bot.skill = skill; if (mode === 'camp') { const c = progress(seed, { up }); g.playLevel(seed); } else g.start(mode, seed, { day }); g.bot.on = true; const log = [], dur = []; let k = '', t = 0, t0 = 0, st = 0;
  while (g.G && g.G.phase !== 'over' && t < 4000) { g.advance(1 / 60); t += 1 / 60; if (g.G.wt > 45 && !window.slowLog) window.slowLog = 'SLOW' + JSON.stringify(g.sim.g.map(q => [q.kind, q.st, +q.s.toFixed(1), +(q.downT || 0).toFixed(1), +(q.near?.lat || 0).toFixed(1), +q.y.toFixed(1), +q.dizzy.toFixed(1), +q.chill.toFixed(1), q.ground, +Math.hypot(q.vx, q.vz).toFixed(1)])) + g.sim.towers.map(x => x.id + x.pad.s.toFixed(0)); const w = g.G.level + '.' + g.G.wave + g.G.phase; if (w !== k) { if (g.G.phase === 'wave') t0 = t; if (k.endsWith('wave')) { dur.push(t - t0); log.push(g.G.lives); } k = w; st = t; } if (t - st > 90) { log.push('STUCK ' + k + JSON.stringify(g.sim.g.map(q => [q.kind, q.st, +q.s.toFixed(1)]).slice(0, 4))); break; } }
  g.bot.on = false; if (window.slowLog) log.push(window.slowLog); window.slowLog = null; const G = g.G, s = dur.slice().sort((a, b) => a - b); if (brief) return { n: seed + 1, won: !!G.won, lost: 10 - G.lives, w: G.wave, chain: G.best, built: G.built, cast: G.cast, bn: G.bounces, sc: G.score, med: Math.round(s[s.length >> 1] || 0), max: Math.round(s.at(-1) || 0), stars: G.won ? 1 + (G.lives >= 7) + g.K.GOALS[g.K.LEVELS[seed].goal.t].ok({ lost: 10 - G.lives, best: G.best, built: G.built, cast: G.cast, bounces: G.bounces }, g.K.LEVELS[seed].goal.n) : 0, stuck: log.find(x => typeof x === 'string') }; const z = dur.slice(); return `${G.kit} ${G.won ? 'WON' : `L${G.level + 1}.${G.wave + 1}`} lives[${log.join(' ')}] waves ${s[0]?.toFixed(0)}/${s[s.length >> 1]?.toFixed(0)}/${s.at(-1)?.toFixed(0)}s score ${G.score} chain ${G.best} deck ${G.deck.length} gold ${G.gold} towers ${g.sim.towers.map(x => x.id + x.lv).join()}`;
}
// Lists visible buttons that something else covers. Points sampled: centre and near each corner.
export function covered() {
  const out = [], seen = []; for (const b of document.querySelectorAll('button')) {
    let r = b.getBoundingClientRect(); if (!r.width || b.disabled) continue; b.scrollIntoView({ block: 'nearest' }); r = b.getBoundingClientRect(); seen.push(b.id || b.textContent.slice(0, 14)); if (b.closest('#hand')) { const t = document.elementFromPoint(r.x + r.width * 0.4, r.y + r.height * 0.3); if (t?.closest('button') !== b) out.push('card ' + b.textContent.slice(0, 14)); continue; }
    for (const [x, y] of [[0.5, 0.5], [0.12, 0.2], [0.88, 0.2], [0.12, 0.8], [0.88, 0.8]]) { const t = document.elementFromPoint(r.x + r.width * x, r.y + r.height * y); if (!t || t.closest('button') !== b) { out.push(`${b.id || b.textContent.slice(0, 14)} <- ${t ? t.id || t.className || t.tagName : 'offscreen'}`); break; } }
  } return `${g.screen} ${innerWidth}x${innerHeight}: ${seen.length} buttons, covered: ${out.join('; ') || 'none'}`;
}
// Campaign progress as it would be on reaching level n. Upgrades follow from the coins earned.
export function progress(n, { stars = 2.2, up = true } = {}) {
  const K = g.K, c = K.fresh(); c.top = n; for (let i = 0; i < n; i++) c.st[i] = stars > 2.5 ? 7 : i % 5 ? 3 : 7; K.setCamp(c); let coins = K.LEVELS.slice(0, n).reduce((a, l) => a + 30 + 15 * stars + 38 + (l.reward.coins || 0), 0);
  const deck = n ? K.autoDeck(K.LEVELS[Math.min(n, 119)]) : c.deck; if (up) for (const id of [...new Set([...deck, ...K.cards()])]) { const p = K.UP_PRICE[Math.max(0, g.CARDS[id].rar)]; if (coins >= p) { coins -= p; c.up.push(id); } }
  c.coins = Math.round(coins); if (n) { c.deck = K.autoDeck(K.LEVELS[Math.min(n, 119)]); c.trk = K.trinkets().filter(t => ['gloves', 'oil', 'watch', 'lunch', 'wax', 'fuse', 'umbrella'].includes(t)).slice(0, K.slots()); const k = K.kits(); c.kit = k.includes('tinker') ? 'tinker' : 'brawler'; } return c;
}
// Share of a crowd that one card knocks off: neutral, weak and resistant gnomes.
export function counters(ids, { n = 16, sec = 9 } = {}) {
  const out = {}; for (const id of ids) { const d = g.CARDS[id], by = (lo, hi) => Object.keys(g.KINDS).filter(k => { const K = g.KINDS[k]; if (K.boss || K.trio || K.totem || !d.f) return false; const v = Math.max(...d.f.map(f => K.res?.[f] ?? 1)) * (K.by?.[d.type] ?? 1); return v >= lo && v <= hi && k !== 'gnome'; }), f = k => k + ' ' + Math.round(100 * test(id, [k], { n, sec, up: false }) / n); out[id] = [f('gnome'), '| ' + by(1.4, 9).slice(0, 3).map(f).join(' '), '| ' + by(0, 0.7).slice(0, 3).map(f).join(' ')].join(' '); } g.hold = false; return out;
}
// Row of gnomes standing still, for screenshots.
export function lineup(kinds, s0 = 14, gap = 1.7) { g.hold = false; g.G.phase = 'test'; kinds.forEach((k, i) => { const q = g.sim.spawn(k, s0 + i * gap, 0); if (q) { q.speed = 0.02; q.digAt = 1e9; q.lane = 0; } }); }
// Plays campaign levels one after another; stops after max seconds of real time.
export function camp(list, max = 38) { const t = performance.now(), out = []; for (const n of list) { if (performance.now() - t > max * 1000) { out.push('time, stopped before ' + (n + 1)); break; } const r = auto(n, { mode: 'camp', brief: true }); out.push([r.n, r.won ? 'W' + r.stars : 'LOST w' + r.w, '-' + r.lost, 'ch' + r.chain, 'b' + r.built, 'bn' + r.bn + ' sc' + r.sc, 'c' + r.cast, r.med + '/' + r.max + 's', r.stuck || ''].join(' ')); } return out.join('\n'); }
// Finishes the current level with the autoplayer, at full speed.
export function finish() { g.hold = true; g.bot.on = true; let t = 0; while (g.G.phase !== 'over' && t < 900) { g.advance(1 / 60); t += 1 / 60; } g.bot.on = false; g.hold = false; return `won ${g.G.won} lives ${g.G.lives} ${Math.round(t)} s`; }
// Milliseconds per rendered frame, waiting for the GPU each time.
export function cost(n = 40) { const c = g.gfx.r.getContext(), px = new Uint8Array(4), draw = () => { g.G?.road ? (g.advance(1 / 60), g.render()) : g.frame(1 / 60); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px); }; g.hold = true; for (let i = 0; i < 8; i++) draw(); const t = performance.now(); for (let i = 0; i < n; i++) draw(); g.hold = false; const i = g.gfx.r.info; return +((performance.now() - t) / n).toFixed(1) + ' ms'; }
