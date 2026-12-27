// The map: road spline, colliders, tower pads, islands and scenery.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { shared } from './gfx.js';
import { build, bevel, mesh, mat, cottage, burrow } from './models.js';
import { biomeOf, Props } from './biomes.js';
import { clamp, lerp, TAU, rng, smooth } from './util.js';

export const PAD_R = 1.2, FEET = 0.54;
export let HALF = 1.95, PAD_OFF = 4.15; // set per road
export const MAPS = [
  { name: 'S-bend', pts: [[-14, -6], [-6.5, -7], [1, -6.5], [5.6, -2.8], [1, 0.4], [-5, 1.8], [-7.6, 5.2], [-3, 8.2], [4, 7.4], [13, 6]] },
  { name: 'Arch', pts: [[-14.5, 6], [-9, 6.4], [-6.4, 1], [-5, -5], [0, -8], [5, -5], [6.4, 1], [9, 6.4], [14.5, 6]] },
  { name: 'Zigzag', pts: [[-14.5, -6], [-8.6, -6.2], [-5, -1.4], [-6.6, 4.6], [-1.4, 7.8], [3, 3], [4.2, -3.6], [9, -6.6], [14.5, -3.4]] },
  { name: 'Short cut', pts: [[-15, -2], [-10, -7.2], [-3, -6.6], [0, 0], [3, 6.6], [10, 7.2], [15, 2]] },
  { name: 'Switchback', pts: [[-14, -5.6], [-8.6, -6.9], [-1.6, -6.7], [5, -6.4], [8.8, -3.1], [5, -0.1], [-1.6, 0.1], [-7.2, 1], [-9.4, 4.2], [-5.6, 7.4], [1, 7.1], [7.4, 6.8], [14, 5.8]] },
  { name: 'Wave', pts: [[-15, 2.6], [-11.6, -3.4], [-7.4, -6.4], [-3.6, -0.4], [0, 6.2], [3.6, 0.4], [7.4, -6.4], [11.6, -3.4], [15, 2.6]] },
  { name: 'Staircase', pts: [[-15, -7], [-9.4, -7], [-6.6, -3.4], [-4, 0], [1, 0.6], [3.6, 3.8], [6.4, 7], [14.5, 7]] },
  { name: 'Crescent', pts: [[-13.6, 8], [-12, 0], [-7.2, -6.2], [0, -8], [7.2, -6.2], [12, 0], [13.6, 8]] },
];
// Networks. n: junctions [x, z, heading], e: [from, to, points between, heading at the end]. Points are [x, z, lift]; lift makes a bridge.
// Gnomes enter at junctions without an incoming road and leave at those without an outgoing one. home: centre of the house, for roads that arrive from several sides.
// k: gnome count multiplier, as several roads are harder to hold. from: first campaign level.
const R1 = [1, 0];
export const NETS = {
  island: { name: 'Island', k: 0.88, from: 2, n: { a: [-15, 0], f: [-9.5, 0, R1], m: [9.5, 0, R1], h: [15, 0] }, e: [['a', 'f', []], ['f', 'm', [[-5.5, -4.4], [0, -6.4], [5.5, -4.6]]], ['f', 'm', [[-5.6, 4.4], [-1, 6.6], [5, 5]]], ['m', 'h', []]] },
  meeting: { name: 'Two burrows', k: 0.96, from: 4, n: { a: [-15.5, -7.5], b: [-15.5, 7.5], m: [0.5, 0, R1], h: [16, 7] }, e: [['a', 'm', [[-9, -7.6], [-4.6, -6], [-2.4, -2.2]]], ['b', 'm', [[-9, 7.6], [-4.6, 6], [-2.4, 2.2]]], ['m', 'h', [[4.6, -2.6], [7.4, -6.4], [11.4, -4.6], [10.6, 1], [11.6, 5.8]]]] },
  loop: { name: 'Loop', k: 1.2, from: 7, tall: true, n: { a: [-15.5, 6.4], h: [15.5, 6] }, e: [['a', 'h', [[-8, 5.8], [0, 1.4], [5.4, -4], [0, -8.8, 1.7], [-5.6, -4, 3.3], [0, 1.4, 4.3], [5, 4.8, 2.6], [10, 6.2, 0.4]]]] },
  doors: { name: 'Two doors', k: 0.94, from: 9, home: [12.4, 0], n: { a: [-15.5, 0], f: [-10, 0, R1], u: [12.4, -4.1, [0, 1]], d: [12.4, 4.1, [0, -1]] }, e: [['a', 'f', []], ['f', 'u', [[-6.4, -4.4], [-0.5, -5], [5, -8.4], [10.6, -8.2]]], ['f', 'd', [[-6.4, 4.4], [-0.5, 8], [5, 5.6], [10.4, 8]]]] },
  detour: { name: 'Detour', k: 0.88, from: 13, n: { a: [-15.5, -6.6], f: [-9.6, -6.8, R1], m: [1.6, 7.6, R1], h: [15.5, 6] }, e: [['a', 'f', []], ['f', 'm', [[-2, -7.6], [5.4, -7.2], [9.6, -3.4], [5.6, 0], [0, 0.2], [-2.6, 4]]], ['f', 'm', [[-7.8, -3.6], [-9, 1.6], [-7.6, 6.2], [-3.4, 7.8]]], ['m', 'h', [[8, 6.6]]]] },
  flyover: { name: 'Flyover', k: 0.86, from: 16, tall: true, home: [13, 0], n: { a: [-15.5, -6.8], b: [-15.5, 6.8], u: [13, -4.1, [0, 1]], d: [13, 4.1, [0, -1]] }, e: [['a', 'd', [[-9, -7.2, 1.2], [-3.6, -4.6, 3.4], [0, 0, 4.3], [3.6, 4.6, 3.2], [8, 7.8, 1]]], ['b', 'u', [[-9, 7.2], [-3.6, 4.6], [0, 0], [3.6, -4.6], [8, -7.8]]]] },
  siege: { name: 'Siege', k: 1.15, from: 19, n: { a: [-15.5, -8], h: [-4.1, 0, R1] }, e: [['a', 'h', [[-8, -8.6], [0, -9.2], [8.6, -8], [13, -2.4], [12.4, 4], [7, 8.6], [0, 9.4], [-8, 8.4], [-11.6, 3.6]]]] },
  braid: { name: 'Braid', k: 0.85, from: 22, n: { a: [-17, 0], f: [-12, 0, R1], x: [0, 0, R1], m: [12, 0, R1], h: [17, 0] }, e: [['a', 'f', []], ['f', 'x', [[-9.4, -4.4], [-6, -6.8], [-2.6, -4.4]]], ['f', 'x', [[-9.4, 4.4], [-6, 6.8], [-2.6, 4.4]]], ['x', 'm', [[2.6, -4.4], [6, -6.8], [9.4, -4.4]]], ['x', 'm', [[2.6, 4.4], [6, 6.8], [9.4, 4.4]]], ['m', 'h', []]] },
  rivers: { name: 'Three burrows', k: 0.88, from: 27, n: { a: [-15.5, -8.4], b: [-15.5, 0.6], c: [-10.5, 9], i: [-4.6, -4.6, R1], m: [4.4, 1.4, [0.9, 0.44]], h: [16, -5.6] }, e: [['a', 'i', [[-10, -8.2]]], ['b', 'i', [[-11, 0.2], [-8, -3]]], ['i', 'm', [[0, -4], [2, -0.8]]], ['c', 'm', [[-4.6, 8.6], [-0.6, 5], [1.8, 1.6]]], ['m', 'h', [[7.6, 5.4], [11.8, 5], [12, 0], [12.4, -4.6]]]] },
  ladder: { name: 'Crosslink', k: 0.74, from: 32, home: [14, 0], n: { a: [-16, -6.8], b: [-16, 6.8], t: [-8.4, -6.8, R1], w: [6.4, 6.8, R1], u: [14, -4.1, [0, 1]], d: [14, 4.1, [0, -1]] }, e: [['a', 't', []], ['t', 'u', [[-2, -8], [5, -7.6], [11.4, -8]]], ['t', 'w', [[-4.8, -3.6], [0, 0], [3, 4.2]]], ['b', 'w', [[-9, 7.6], [-1, 8.2]]], ['w', 'd', [[11.4, 7.8]]]] },
  trident: { name: 'Trident', k: 0.8, from: 40, n: { a: [-16.5, 0], f: [-11.4, 0, R1], m: [11.4, 0, R1], h: [16.5, 0] }, e: [['a', 'f', []], ['f', 'm', [[-7.6, -6], [-2, -8.8], [4, -8.4], [8.4, -4.8]]], ['f', 'm', [[-4, 0.7], [0, 0], [4, -0.7]]], ['f', 'm', [[-8.4, 4.8], [-4, 8.4], [2, 8.8], [7.6, 6]]], ['m', 'h', []]] },
};
export function roadShape(seed) { const r = rng(seed ^ 0x51ed), flip = r() < 0.5 ? -1 : 1, m = MAPS[Math.floor(r() * MAPS.length)]; return { r, flip, name: m.name, pts: m.pts.map(([x, z]) => [x, z * flip]) }; }

// Adds triplanar grain, bumps, moss and ice to a standard material.
export function detail(m, { scale = 0.35, bump = 0.5, moss = 0, mossC = [0.2, 0.31, 0.055], ice = false, amount = 0.45 } = {}) {
  m.customProgramCacheKey = () => [scale, bump, moss, mossC, ice, amount].join();
  const ice_ = ice; m.onBeforeCompile = s => {
    s.uniforms.tNoise = shared.tNoise; s.uniforms.uIce = shared.ice; s.uniforms.time = shared.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wp=vec4(transformed,1.); vec3 wn=objectNormal;
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp; wn=mat3(instanceMatrix)*wn;
        #endif
        vWP=(modelMatrix*wp).xyz; vWN=normalize(mat3(modelMatrix)*wn); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler3D; varying vec3 vWP; varying vec3 vWN; uniform sampler3D tNoise; uniform vec4 uIce[16]; uniform float time; float gH, gIce, gTar, gWet, gHot;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec4 n=texture(tNoise,vWP*${scale.toFixed(3)}), n2=texture(tNoise,vWP*${(scale * 0.31).toFixed(3)}+.3);
          gH=n.a*.55+n.g*.7; diffuseColor.rgb*=1.+(${amount.toFixed(2)})*((n.a-.5)*1.1+(n2.b-.5)*.9+(n.g-.45)*.7);
          float mo=${moss.toFixed(2)}*smoothstep(.50,.68,n2.b+n.a*.16)*smoothstep(.35,.8,vWN.y);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${mossC.map(v => v.toFixed(3)).join()})*(.65+.8*n.a),mo);
          gIce=0.; gTar=0.; gWet=0.; gHot=0.; ${ice ? 'for(int i=0;i<16;i++){ vec4 k=uIce[i]; if(k.z>0.){ float ty=floor(k.w*.5); float q=min((k.w-ty*2.)*1.01,1.)*smoothstep(k.z+(n2.b-.5)*2.2,k.z-.5+(n2.b-.5)*2.2,length(vWP.xz-k.xy)); if(ty<.5) gIce=max(gIce,q); else if(ty<1.5) gTar=max(gTar,q); else if(ty<2.5) gWet=max(gWet,q); else gHot=max(gHot,q); } }' : ''}
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.30,.46,.56)+vec3(.01,.05,.08),gWet*.9); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.035,.03),gHot*.9);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.015,.020)+.03*n.a,gTar*.95);
          float cr=smoothstep(.045,.0,abs(n2.r-.52)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.80,.93),vec3(.95),cr*.8+n.a*.15),gIce*.92); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(mix(roughnessFactor,.06,gIce),.18,gTar),.04,gWet);')
      .replace('#include <emissivemap_fragment>', ice_ ? '#include <emissivemap_fragment>\n{ float e=texture(tNoise,vWP*.5+vec3(0.,time*.05,0.)).g; totalEmissiveRadiance+=vec3(3.4,.75,.10)*gHot*smoothstep(.42,.66,e)*(1.+.3*sin(time*5.+e*20.)); }' : '#include <emissivemap_fragment>')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition); float hx=dFdx(gH), hy=dFdy(gH); vec3 r1=cross(dy,normal), r2=cross(normal,dx); float det=dot(dx,r1);
          vec3 gr=sign(det)*(hx*r1+hy*r2); normal=normalize(abs(det)*normal-gr*${(bump * 0.12).toFixed(4)}*(1.-max(gIce*.8,gWet*.9))); }`);
  };
  return m;
}

// Triangles that sway in the wind. B: positions, C: colours.
let grassMat;
export function grassMesh(B, C) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const n = new Float32Array(B.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  if (!grassMat) { grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }); grassMat.onBeforeCompile = q => { q.uniforms.time = shared.time; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;').replace('#include <begin_vertex>', 'vec3 transformed=position; if(gl_VertexID%3==2){ transformed.x+=sin(time*2.1+position.x*.7+position.z*.5)*.07; transformed.z+=cos(time*1.7+position.x*.4)*.05; }'); }; }
  const e = new THREE.Mesh(g, grassMat); e.receiveShadow = true; return e;
}

// One road, sampled at even distances. s: distance along it, lat: distance sideways.
class Path {
  constructor(len, at) {
    this.len = len; this.N = Math.round(len / 0.25); this.step = len / this.N; this.pos = []; this.tan = []; this.right = [];
    for (let i = 0; i <= this.N; i++) { const [p, t] = at(i / this.N); t.y = 0; t.normalize(); this.pos.push(p); this.tan.push(t); this.right.push(new THREE.Vector3(-t.z, 0, t.x)); }
  }
  static line(pts) {
    const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + pts[i].distanceTo(pts[i - 1])); const len = d.at(-1); let j = 1;
    const get = (s, v) => { while (j > 1 && d[j - 1] > s) j--; while (j < pts.length - 1 && d[j] < s) j++; return v.copy(pts[j - 1]).lerp(pts[j], clamp((s - d[j - 1]) / (d[j] - d[j - 1] || 1))); };
    return new Path(len, u => { const s = u * len, a = get(Math.max(s - 0.2, 0), new THREE.Vector3()), b = get(Math.min(s + 0.2, len), new THREE.Vector3()); return [get(s, new THREE.Vector3()), b.sub(a)]; });
  }
  at(s, lat = 0) {
    const f = clamp(s / this.step, 0, this.N - 0.001), i = Math.floor(f), t = f - i, a = this.pos[i], b = this.pos[i + 1], rt = this.right[i], tn = this.tan[i];
    return { x: lerp(a.x, b.x, t) + rt.x * lat, y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) + rt.z * lat, t: tn, r: rt };
  }
  // Closest position. With a hint only nearby samples are checked. y separates a bridge from the road below it.
  near(x, z, hint = -1, y = null) {
    let best = 1e9, bi = 0;
    const scan = (a, b, st) => { for (let i = Math.max(0, a); i <= Math.min(this.N, b); i += st) { const p = this.pos[i], d = (p.x - x) ** 2 + (p.z - z) ** 2 + (y === null ? 0 : (p.y - y) ** 2 * 2); if (d < best) { best = d; bi = i; } } };
    if (hint >= 0) { const c = Math.round(hint / this.step); scan(c - 8, c + 8, 1); }
    if (hint < 0 || best > 12) { best = 1e9; scan(0, this.N, 5); const c = bi; scan(c - 5, c + 5, 1); }
    const p = this.pos[bi], rt = this.right[bi], tn = this.tan[bi], dx = x - p.x, dz = z - p.z;
    return { s: bi * this.step + dx * tn.x + dz * tn.z, lat: dx * rt.x + dz * rt.z, y: p.y, d: Math.hypot(dx, dz), q: best, i: bi, p: 0, r: rt, t: tn };
  }
}
// Road networks have one height for each place, so roads that share a stretch are level with each other.
const land = (x, z) => 0.2 + 1.9 * clamp((x + 15) / 30) + 0.2 * Math.sin(x * 0.42 + 1) * Math.cos(z * 0.3);
// Rounds off sharp bends. The ends stay where they are.
function soften(p, passes = 4, W = 15) {
  for (; passes; passes--) { const S = [new THREE.Vector3()]; for (const v of p) S.push(S.at(-1).clone().add(v)); p = p.map((v, i) => { const w = Math.min(W, i, p.length - 1 - i); return S[i + w + 1].clone().sub(S[i - w]).divideScalar(2 * w + 1); }); } return p;
}
function network(net, flip) {
  const V = ([x, z, y = 0]) => new THREE.Vector3(x, y, z * flip), J = net.n, dir = h => new THREE.Vector3(h[0], 0, h[1] * flip).normalize();
  const edges = net.e.map(([a, b, mid]) => {
    const p = [V(J[a].slice(0, 2)), ...mid.map(V), V(J[b].slice(0, 2))]; if (J[a][2]) p.splice(1, 0, p[0].clone().addScaledVector(dir(J[a][2]), 2)); if (J[b][2]) p.splice(-1, 0, p.at(-1).clone().addScaledVector(dir(J[b][2]), -2));
    const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'); c.arcLengthDivisions = 400; const q = soften(c.getSpacedPoints(Math.ceil(c.getLength() / 0.1))), lift = q.map(v => v.y); q.forEach(v => { v.y += land(v.x, v.z * flip); });
    const e = Path.line(q); e.raw = q; e.a = a; e.b = b; e.lift = e.pos.map((_, i) => lift[Math.round(i / e.N * (lift.length - 1))]); return e;
  });
  const into = new Set(edges.map(e => e.b)), out = new Set(edges.map(e => e.a)), routes = []; for (const e of edges) { e.first = !into.has(e.a); e.last = !out.has(e.b); }
  const walk = (list, node) => { if (!out.has(node)) return routes.push(list); edges.forEach((e, i) => { if (e.a === node) walk([...list, i], e.b); }); }; for (const a of Object.keys(J)) if (!into.has(a)) walk([], a);
  return { edges, routes: routes.map(l => { const R = l.length > 1 ? Path.line(l.flatMap((i, k) => (k ? edges[i].raw.slice(1) : edges[i].raw))) : edges[l[0]]; let s = 0; R.parts = l.map(e => ({ e, s0: s, s1: s += edges[e].len })); return R; }) };
}
// Drawing of a road for menus: lines, burrows and the house.
export function sketch(seed, map) {
  const shape = roadShape(seed), net = NETS[map], line = p => p.map(v => [v.x, v.z]); if (!net) { const c = new THREE.CatmullRomCurve3(shape.pts.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoints(50); return { lines: [line(c)], from: [shape.pts[0]], home: shape.pts.at(-1) }; }
  const { edges } = network(net, shape.flip), e = edges.find(q => q.last), p = e.pos.at(-1), t = e.tan.at(-1); return { lines: edges.map(q => line(q.pos.filter((_, i) => i % 4 === 0 || i === q.N))), over: edges.flatMap(q => { const o = [], l = q.lift; let a = null; q.pos.forEach((v, i) => { if (l[i] > 2.6) (a ??= (o.push([]), o.at(-1))).push([v.x, v.z]); else a = null; }); return o; }), from: edges.filter(q => q.first).map(q => [q.pos[0].x, q.pos[0].z]), home: net.home ? [net.home[0], net.home[1] * shape.flip] : [p.x + t.x * 2, p.z + t.z * 2] };
}

export class World {
  constructor(seed, phys, R, opt = {}) {
    this.seed = seed;
    const shape = roadShape(seed), r = this.r = shape.r; HALF = opt.half || 1.95; PAD_OFF = HALF + 2.2; this.maxPads = opt.pads || (NETS[opt.map] ? 10 : 8);
    this.b = biomeOf(opt.biome); this.group = new THREE.Group(); this.fxGroup = new THREE.Group();
    const net = NETS[opt.map]; this.net = net; this.tall = !!net?.tall; if (net) Object.assign(this, network(net, shape.flip)); else {
      const pts = shape.pts, curve = new THREE.CatmullRomCurve3(pts.map(([x, z], i) => new THREE.Vector3(x, 0.2 + 1.9 * (i / (pts.length - 1)) + Math.sin(i * 1.3) * 0.22, z)), false, 'centripetal'); curve.arcLengthDivisions = 800;
      const e = new Path(curve.getLength(), u => [curve.getPointAt(u), curve.getTangentAt(u)]); e.first = e.last = true; e.parts = [{ e: 0, s0: 0, s1: e.len }]; this.edges = [e]; this.routes = [e];
    }
    const { len, N, step, pos, tan, right } = this.routes[0]; Object.assign(this, { len, N, step, pos, tan, right }); this.short = this.routes.reduce((a, r, i) => (r.len < this.routes[a].len ? i : a), 0);
    // Share of the routes that use each road.
    this.use = this.edges.map((_, i) => this.routes.filter(r => r.parts.some(q => q.e === i)).length / this.routes.length);
    this.#colliders(phys, R); this.#mats(); this.#road(); this.#spots(); if (net) this.#netPads(phys, R); else this.#pads(phys, R); this.#home(); this.#grass(); this.#backdrop();
  }
  // Point on route p at distance s, offset sideways.
  at(s, lat = 0, p = 0) { return this.routes[p].at(s, lat); }
  // Closest road position. Stays on route p unless the point is off that road and on another.
  near(x, z, hint = -1, p = 0, y = null) {
    if (!this.tall) y = null; let a = this.routes[p].near(x, z, hint, y); a.p = p; if (this.routes.length < 2 || a.d < HALF + 0.05) return a;
    this.routes.forEach((r, i) => { if (i === p) return; const b = r.near(x, z, -1, y); if (b.q < a.q - 0.1) { a = b; a.p = i; } }); return a;
  }
  // Road below a falling gnome, which it will land on.
  under(x, z, y) { return (this.tall || this.routes.length > 1) && this.edges.some(e => { for (let i = 0; i <= e.N; i += 3) { const p = e.pos[i]; if (p.y < y + 0.3 && (p.x - x) ** 2 + (p.z - z) ** 2 < (HALF + 0.1) ** 2) return true; } return false; }); }
  // The same place on another route, or NaN.
  place(p, s) { const q = this.routes[p].parts.find(o => s <= o.s1) || this.routes[p].parts.at(-1); return { e: q.e, d: s - q.s0 }; }
  on(p, o) { const q = this.routes[p].parts.find(k => k.e === o.e); return q ? q.s0 + o.d : NaN; }
  // Routes that also go through a gnome's position and are the same up to there.
  options(p, s) { const l = this.routes[p].parts, n = Math.max(l.findIndex(o => s <= o.s1), 0); return this.routes.map((_, i) => i).filter(i => l.slice(0, n + 1).every((o, k) => this.routes[i].parts[k]?.e === o.e)); }
  #colliders(phys, R) {
    const st = 5;
    for (const e of this.edges) for (let i = 0; i < e.N; i += st) {
      const v = [], deep = e.lift?.[i] > 0.6 ? 0.5 : 1; for (const k of [i, Math.min(i + st, e.N)]) { const p = e.pos[k], q = e.right[k]; for (const s of [-HALF, HALF]) for (const y of [0, -deep]) v.push(p.x + q.x * s, p.y + y, p.z + q.z * s); }
      phys.createCollider(R.ColliderDesc.convexHull(new Float32Array(v)).setFriction(0.45).setRestitution(0));
    }
  }
  #mats() {
    const { stone = [1, 1, 1], rock = [1, 1, 1], moss: [mossC, k] = [[0.2, 0.31, 0.055], 0.62], turf } = this.b;
    this.stone = detail(new THREE.MeshStandardMaterial({ color: new THREE.Color(...stone), vertexColors: true, roughness: 0.86 }), { scale: 0.21, bump: 1, moss: k, mossC, ice: true });
    this.rock = detail(new THREE.MeshStandardMaterial({ color: new THREE.Color(...rock), vertexColors: true, roughness: 0.95 }), { scale: 0.13, bump: 2.4, amount: 0.8, moss: k * 0.8, mossC });
    this.turf = detail(new THREE.MeshStandardMaterial({ color: turf, roughness: 1 }), { scale: 0.18, bump: 1.4, amount: 0.7 });
    build.stone = this.boulderMat = build.stone || detail(new THREE.MeshStandardMaterial({ color: 0xa79c8c, roughness: 0.9 }), { scale: 0.2, bump: 2 });
  }
  #road() {
    const r = this.r, geos = [], M = new THREE.Matrix4(), c = new THREE.Color();
    const tint = (g, col) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
    // Is this point inside a road drawn earlier, at the same height?
    const taken = (k, p, m) => this.edges.some((o, j) => { if (j >= k) return false; const n = o.near(p.x, p.z, -1, this.tall ? p.y : null); return n.s > 0.1 && n.s < o.len - 0.1 && n.d < HALF - m && Math.abs(n.y - p.y) < 1.5; }); this.taken = taken;
    this.edges.forEach((E, k) => { for (let s = 0.4; s < E.len - 0.2; s += 0.92) {
      const cuts = [-HALF]; const n = r() < 0.45 ? 2 : 3; for (let i = 1; i < n; i++) cuts.push(-HALF + (i / n + (r() - 0.5) * 0.17) * HALF * 2); cuts.push(HALF);
      for (let i = 0; i < n; i++) {
        const w = cuts[i + 1] - cuts[i], lat = (cuts[i] + cuts[i + 1]) / 2, p = E.at(s, lat); if (k && taken(k, p, 0.25)) continue; const g = bevel(w - 0.05, 0.42, 0.87, 0.07);
        M.makeRotationY(Math.atan2(p.t.x, p.t.z) + (r() - 0.5) * 0.035); M.setPosition(p.x, p.y - 0.225 + (r() - 0.5) * 0.045, p.z); g.applyMatrix4(M);
        const v = 0.86 + r() * 0.22; c.setRGB(0.88 * v, 0.72 * v, 0.52 * v); if (r() < 0.12) c.setRGB(0.80 * v, 0.54 * v, 0.38 * v); geos.push(tint(g, c));
      }
    } });
    const road = new THREE.Mesh(mergeGeometries(geos), this.stone); road.castShadow = road.receiveShadow = true; this.group.add(road);
    // Rocky keel under the road.
    const V = [], I = [], C = [], A = 9; let row = 0, at0 = 0;
    for (const E of this.edges) { at0 = V.length / 3; row = 0; for (let i = 0; i <= E.N; i += 2) {
      const p = E.pos[i], q = E.right[i], s = i * E.step, end = Math.min(E.first ? smooth(-0.5, 2, s) : 1, E.last ? smooth(E.len + 0.5, E.len - 2, s) : 1), thin = E.lift ? 1 - 0.78 * smooth(0.2, 1.6, E.lift[i]) : 1;
      const deep = thin * (1.5 + 1.3 * Math.sin(s * 0.31 + 1) ** 2 + 0.9 * Math.sin(s * 0.83) ** 2) * (0.3 + 0.7 * end);
      for (let k = 0; k <= A; k++) { const a = Math.PI * (k / A), n = 0.86 + 0.24 * Math.sin(s * 1.9 + k * 2.3) * Math.sin(k * 5.1 + s * 0.7), x = -Math.cos(a) * (HALF - 0.04) * (k === 0 || k === A ? 1 : n), y = -0.2 - Math.sin(a) ** 0.8 * deep * n; V.push(p.x + q.x * x, p.y + y, p.z + q.z * x); const d = 0.66 - 0.3 * Math.sin(a); C.push(d, d * 0.80, d * 0.66); }
      if (row) for (let k = 0; k < A; k++) { const b = at0 + row * (A + 1) + k, o = b - A - 1; I.push(o, o + 1, b, o + 1, b + 1, b); } row++;
    } }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals();
    this.rock.side = THREE.DoubleSide; const keel = new THREE.Mesh(g, this.rock); keel.receiveShadow = keel.castShadow = true; this.group.add(keel);
  }
  // Turf disc with a ragged rock cone below.
  island(R, depth, seedN = 0) {
    const g = new THREE.Group(), n = 26, rows = 6, V = [], C = [], I = [], w = (a, k) => 1 + 0.09 * Math.sin(a * 3 + seedN) + 0.06 * Math.sin(a * 7 + seedN * 2 + k);
    for (let k = 0; k <= rows; k++) for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, t = k / rows, rr = R * w(a, k * 0.8) * (1 - t ** 1.5) * (1 - 0.12 * Math.sin(k * 2.1 + i * 1.7)) + 0.02; V.push(Math.cos(a) * rr, -0.1 - t * depth * (0.85 + 0.25 * Math.sin(a * 5 + seedN)), Math.sin(a) * rr); const d = 0.68 - t * 0.28; C.push(d, d * 0.78, d * 0.62); }
    for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const a = k * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo = geo.toNonIndexed(); geo.computeVertexNormals();
    const rock = new THREE.Mesh(geo, this.rock), top = new THREE.CylinderGeometry(R, R * 0.97, 0.24, n, 1), p = top.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.hypot(p.getX(i), p.getZ(i)) > 0.01 ? w(a, 0) * 1.03 : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    const turf = new THREE.Mesh(top, this.turf); turf.position.y = -0.12; for (const m of [rock, turf]) { m.castShadow = m.receiveShadow = true; g.add(m); }
    return g;
  }
  // Burrows and the house, needed before pads are placed.
  #spots() {
    const F = this.edges.filter(e => e.first), L = this.edges.filter(e => e.last), h = this.net?.home, e = L[0].at(L[0].len), fz = roadShape(this.seed).flip; this.ends = L.map(q => q.at(q.len));
    this.home = h ? new THREE.Vector3(h[0], e.y - 0.05, h[1] * fz) : new THREE.Vector3(e.x + e.t.x * 4.1, e.y - 0.05, e.z + e.t.z * 4.1); this.burrows = F.map(q => { const s = q.at(0); return { x: s.x - s.t.x * 2.6, y: s.y - 0.06, z: s.z - s.t.z * 2.6, t: s.t }; });
  }
  #pad(phys, R, x, y, z, more) {
    const r = this.r, g = this.island(PAD_R, 2.2 + r(), r() * 9); g.position.set(x, y + 0.02, z); this.group.add(g);
    // Slippery cone so gnomes slide off instead of standing on a pad.
    phys.createCollider(R.ColliderDesc.cone(0.55, PAD_R).setTranslation(x, y + 0.35, z).setFriction(0).setFrictionCombineRule(R.CoefficientCombineRule.Min));
    const p = { x, y, z, tower: null, i: this.pads.length, ...more }; this.pads.push(p);
    // Directions a tower can face when placed: every stretch of road within reach. The first is the default.
    const near = [], far = 2 * Math.PI; for (const e of this.edges) { const d = e.pos.map(q => Math.hypot(q.x - x, q.z - z)); d.forEach((v, i) => { if (v < PAD_OFF + 0.9 && Math.abs(e.pos[i].y - y) < 2.4 && v <= (d[i - 1] ?? 99) && v < (d[i + 1] ?? 99)) near.push([v, Math.atan2(e.pos[i].x - x, e.pos[i].z - z)]); }); }
    p.faces = [p.yaw]; for (const [, a] of near.sort((a, b) => a[0] - b[0])) if (p.faces.every(b => Math.abs((a - b + 3 * Math.PI + far) % far - Math.PI) > 0.6)) p.faces.push(a); return p;
  }
  // Pads of a network: each next pad goes where it adds most road that is not yet covered, so places between roads come first.
  #netPads(phys, R) {
    const reach = (p, x, y, z) => (p.x - x) ** 2 + (p.z - z) ** 2 < 40 && Math.abs(p.y - y) < 2.2;
    this.pads = []; const pts = [], spots = []; this.edges.forEach((e, k) => { for (let i = 4; i <= e.N; i += 4) if (!k || !this.taken(k, e.pos[i], 0.6)) pts.push({ p: e.pos[i], w: 0.35 + this.use[k], e: k }); });
    const clear = (x, z) => this.edges.every(e => e.near(x, z).d > PAD_OFF - 0.35) && Math.hypot(x - this.home.x, z - this.home.z) > 6.1 && this.burrows.every(b => Math.hypot(x - b.x, z - b.z) > 5);
    this.edges.forEach((e, k) => { for (let s = 0.5; s < e.len; s += 0.5) for (const sd of [1, -1]) { const p = e.at(s, PAD_OFF * sd); if (clear(p.x, p.z)) spots.push({ x: p.x, y: p.y, z: p.z, e: k, road: e.at(s) }); } });
    while (this.pads.length < this.maxPads && spots.length) {
      let b = null, v = -1; for (const o of spots) { let q = 0; for (const t of pts) if (reach(t.p, o.x, o.y, o.z)) q += t.w; if (q > v) { v = q; b = o; } }
      const n = this.near(b.x, b.z), f = new THREE.Vector3(b.road.x - b.x, 0, b.road.z - b.z).normalize(); this.#pad(phys, R, b.x, b.y, b.z, { s: n.s, p: n.p, fwd: f, road: b.road, yaw: Math.atan2(f.x, f.z), traffic: this.routes.filter(q => { const c = q.near(b.x, b.z, -1, this.tall ? b.y : null); return c.d < PAD_OFF + 0.9 && Math.abs(c.y - b.y) < 2.2; }).length / this.routes.length });
      for (const t of pts) if (reach(t.p, b.x, b.y, b.z)) t.w *= 0.42; for (let i = spots.length; i--;) if (Math.hypot(spots[i].x - b.x, spots[i].z - b.z) < 3.1) spots.splice(i, 1);
    }
  }
  #pads(phys, R) {
    this.pads = []; const r = this.r; let side = r() < 0.5 ? 1 : -1; const every = this.maxPads < 5 ? 9 : this.maxPads < 8 ? 6 : 4.6;
    for (let s = 6; s < this.len - 5; s += 0.5) {
      const last = this.pads[this.pads.length - 1]; if (last && s - last.s < every) continue;
      for (const sd of [side, -side]) {
        const c = this.at(s), p = this.at(s, PAD_OFF * sd);
        if (this.near(p.x, p.z).d < PAD_OFF - 0.35 || this.pads.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 3.1)) continue;
        const fwd = new THREE.Vector3(-p.r.x * sd, 0, -p.r.z * sd); this.#pad(phys, R, p.x, c.y, p.z, { s, p: 0, side: sd, fwd, road: c, yaw: Math.atan2(fwd.x, fwd.z) });
        side = -sd; break;
      }
      if (this.pads.length >= this.maxPads) break;
    }
  }
  #home() {
    const e = this.ends[0], h = this.island(4.6, 6, 2), back = this.ends.slice(1).map(q => Math.atan2(-q.t.z, -q.t.x)), open = (a, w) => back.every(b => Math.abs(Math.sin((a - b) / 2)) > w); h.position.copy(this.home);
    const c = cottage(); c.rotation.y = Math.atan2(-e.t.x, -e.t.z); c.position.set(e.t.x * 0.9, 0, e.t.z * 0.9); c.scale.setScalar(1.15); h.add(c); this.house = c;
    const P = new Props(this.r); for (let i = 0; i < 6; i++) { const a = Math.atan2(e.t.z, e.t.x) + (i - 2.5) * 0.62; if (open(a, 0.34)) P.add(this.b.props[i % this.b.props.length], Math.cos(a) * 3.5, 0, Math.sin(a) * 3.5); } h.add(...P.bake());
    const fence = mat(0xfff6e4, 0.7); for (let i = 0; i < 17; i++) { const a = Math.atan2(e.t.z, e.t.x) + 0.52 + (i / 16) * (TAU - 1.04) - Math.PI + 0.0, b = a + Math.PI; if (Math.abs(Math.sin((b - Math.atan2(-e.t.z, -e.t.x)) / 2)) < 0.28 || !open(b, 0.28)) continue; const q = mesh(bevel(0.13, 0.6, 0.08, 0.03), fence, Math.cos(b) * 4.25, 0.3, Math.sin(b) * 4.25); q.rotation.y = -b; h.add(q); }
    this.group.add(h);
    for (const s of this.burrows) { const b = this.island(3.5, 5, 5); b.position.set(s.x, s.y, s.z); const w = burrow(this.b.id === 'meadow' ? undefined : new THREE.Color(this.b.turf).multiplyScalar(0.82).getHex()); w.rotation.y = Math.atan2(s.t.x, s.t.z); w.position.set(s.t.x * 1.3, 0, s.t.z * 1.3); b.add(w); this.group.add(b); }
    this.chimney = new THREE.Vector3(0.75, 3.8, -0.45);
  }
  #grass() {
    const [g0, g1, gS, gL, gH] = this.b.grass, F = this.b.flowers, few = this.b.thin || 1, r = this.r, B = [], C = [], col = new THREE.Color(), blades = (x, y, z, h) => {
      const a = r() * TAU, w = 0.05 + r() * 0.03, l = (r() - 0.5) * 0.25, m = (r() - 0.5) * 0.25; h *= gH; col.setHSL(g0 + r() * g1, gS, gL + r() * 0.14);
      if (r() < 0.05) col.setHex(F[Math.floor(r() * F.length)]).multiplyScalar(0.85);
      B.push(x - Math.cos(a) * w, y, z - Math.sin(a) * w, x + Math.cos(a) * w, y, z + Math.sin(a) * w, x + l, y + h, z + m); C.push(col.r * 0.5, col.g * 0.5, col.b * 0.5, col.r * 0.5, col.g * 0.5, col.b * 0.5, col.r * 1.35, col.g * 1.35, col.b * 1.35);
    };
    const disc = (cx, cy, cz, R, n, hole) => { for (let i = 0; i < n * few; i++) { const a = r() * TAU, q = Math.sqrt(lerp(hole * hole, 1, r())) * R; blades(cx + Math.cos(a) * q, cy - 0.02, cz + Math.sin(a) * q, 0.14 + r() * 0.2); } };
    for (const p of this.pads) disc(p.x, p.y + 0.02, p.z, PAD_R * 0.98, 200, 0.55);
    disc(this.home.x, this.home.y, this.home.z, 4.5, 1700, 0.42);
    for (const s of this.burrows) disc(s.x, s.y, s.z, 3.4, 600, 0.6);
    const all = this.edges.reduce((a, e) => a + e.len, 0); this.edges.forEach((E, k) => { for (let i = 0; i < 1500 * few * (this.net ? E.len / Math.max(all * 0.6, 50) : 1); i++) { const d = r() * E.len, q = Math.sin(d * 0.7) * Math.sin(d * 0.23 + 2); if (q < 0) continue; const p = E.at(d, (r() < 0.5 ? -1 : 1) * (HALF - 0.02 - r() * r() * 0.28)); if (this.net && this.edges.some((o, j) => j !== k && o.near(p.x, p.z, -1, this.tall ? p.y : null).d < HALF - 0.3)) continue; blades(p.x, p.y - 0.06, p.z, 0.12 + r() * 0.16); } });
    this.group.add(grassMesh(B, C));
  }
  #backdrop() {
    const r = this.r; this.floaters = [];
    for (const [x, y, z, s] of [[-31, -7, -22, 3.4], [30, -5, -25, 4.4], [-4, -9, -33, 5], [38, -9, 6, 3.4], [-37, -8, 9, 4], [14, -10, 27, 2.6], [-20, -10, 25, 2.8], [55, -4, -52, 7], [-52, -3, -56, 8], [4, -2, -80, 10]]) {
      const g = this.island(s, s * 1.7, r() * 9); g.position.set(x, y, z);
      const P = new Props(r); for (let i = 0; i < 3 + s * 0.8; i++) { const a = r() * TAU, d = Math.sqrt(r()) * s * 0.72; P.add(this.b.props[i % this.b.props.length], Math.cos(a) * d, 0, Math.sin(a) * d); } g.add(...P.bake(false));
      g.traverse(o => { o.castShadow = false; }); this.group.add(g); this.floaters.push({ g, y, p: r() * TAU });
    }
  }
  update(time) { for (const f of this.floaters) { f.g.position.y = f.y + Math.sin(time * 0.35 + f.p) * 0.45; f.g.rotation.y = Math.sin(time * 0.1 + f.p) * 0.12; } }
  dispose() { this.group.traverse(o => { if (o.geometry && !o.userData.keep) o.geometry.dispose(); }); this.group.removeFromParent(); }
}
