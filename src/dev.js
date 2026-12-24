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
// Falls caused by one card against a crowd of a given type.
export function test(id, kinds = ['gnome'], { up = false, n = 24, sec = 6, lat = 1, pre = null, opt = {} } = {}) {
  g.hold = true; level(opt); g.G.phase = 'test'; const L = g.sim.world.len, s = L * 0.5; g.G.falls = 0; const d = g.mk(id, up), type = { banana: 1, mine: 1, ice: 1, tar: 1, spring: 1, wall: 1, domino: 1, door: 1 }[id];
  if (type) { g.sim.addTrap(d, { s, lat }); crowd(n, s - 14, s - 3, kinds); run(sec); } else { crowd(n, s - 5, s + 3, kinds); run(0.3); pre?.(); g.cast(id, s, lat, up); run(sec); } return g.G.falls;
}
// Plays a whole run without drawing.
export function auto(seed, { kit, mode = 'random', day = null, skill = 1 } = {}) {
  g.hold = true; if (document.getElementById('bSpeed').textContent !== '1×') document.getElementById('bSpeed').click(); g.bot.kit = kit; g.bot.skill = skill; g.start(mode, seed, { day }); g.bot.on = true; const log = [], dur = []; let k = '', t = 0, t0 = 0, st = 0;
  while (g.G && g.G.phase !== 'over' && t < 4000) { g.advance(1 / 60); t += 1 / 60; if (g.G.wt > 45 && !window.slowLog) window.slowLog = 'SLOW' + JSON.stringify(g.sim.g.map(q => [q.kind, q.st, +q.s.toFixed(1), +(q.downT || 0).toFixed(1), +(q.near?.lat || 0).toFixed(1), +q.y.toFixed(1), +q.dizzy.toFixed(1), +q.chill.toFixed(1), q.ground, +Math.hypot(q.vx, q.vz).toFixed(1)])) + g.sim.towers.map(x => x.id + x.pad.s.toFixed(0)); const w = g.G.level + '.' + g.G.wave + g.G.phase; if (w !== k) { if (g.G.phase === 'wave') t0 = t; if (k.endsWith('wave')) { dur.push(t - t0); log.push(g.G.lives); } k = w; st = t; } if (t - st > 90) { log.push('STUCK ' + k + JSON.stringify(g.sim.g.map(q => [q.kind, q.st, +q.s.toFixed(1)]).slice(0, 4))); break; } }
  g.bot.on = false; if (window.slowLog) log.push(window.slowLog); window.slowLog = null; const G = g.G, s = dur.slice().sort((a, b) => a - b); return `${G.kit} ${G.won ? 'WON' : `L${G.level + 1}.${G.wave + 1}`} lives[${log.join(' ')}] waves ${s[0]?.toFixed(0)}/${s[s.length >> 1]?.toFixed(0)}/${s.at(-1)?.toFixed(0)}s score ${G.score} chain ${G.best} deck ${G.deck.length} gold ${G.gold} towers ${g.sim.towers.map(x => x.id + x.lv).join()}`;
}
// Lists visible buttons that something else covers. Points sampled: centre and near each corner.
export function covered() {
  const out = [], seen = []; for (const b of document.querySelectorAll('button')) {
    let r = b.getBoundingClientRect(); if (!r.width || b.disabled) continue; b.scrollIntoView({ block: 'nearest' }); r = b.getBoundingClientRect(); seen.push(b.id || b.textContent.slice(0, 14)); if (b.closest('#hand')) { const t = document.elementFromPoint(r.x + r.width * 0.4, r.y + r.height * 0.3); if (t?.closest('button') !== b) out.push('card ' + b.textContent.slice(0, 14)); continue; }
    for (const [x, y] of [[0.5, 0.5], [0.12, 0.2], [0.88, 0.2], [0.12, 0.8], [0.88, 0.8]]) { const t = document.elementFromPoint(r.x + r.width * x, r.y + r.height * y); if (!t || t.closest('button') !== b) { out.push(`${b.id || b.textContent.slice(0, 14)} <- ${t ? t.id || t.className || t.tagName : 'offscreen'}`); break; } }
  } return `${g.screen} ${innerWidth}x${innerHeight}: ${seen.length} buttons, covered: ${out.join('; ') || 'none'}`;
}
