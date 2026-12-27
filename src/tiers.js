// Tower looks per level. Level 1 is the plain model, 2 is steel and mahogany, 3 is gold, dark lacquer and glow.
// Every tower also gets its own extra parts. Parts that share a material are merged, so level 3 costs few draw calls.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { build, mesh, mat, group, cyl, ball, bevel } from './models.js';
import { TAU } from './util.js';

// Glow colour per tower.
export const ACCENT = { glove: 0xff3a1a, fan: 0x4ae8ff, frost: 0x2ab8ff, pump: 0x9a2aff, spinner: 0x1affb0, cannon: 0xff6a0a, magnet: 0xff1a7a, sign: 0xffc01a, wheel: 0x6aff2a, wrecker: 0xff7a2a, hose: 0x1a8cff, torch: 0xff6a1a, hammer: 0xffc23a, hive: 0xffb81a, tesla: 0x4a8cff, harpoon: 0x1affc0, catapult: 0xff5a1a, metro: 0xff3ac8 };
const glows = new Map(), glow = (c, k) => { const q = c + '|' + k; if (!glows.has(q)) glows.set(q, new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.25), roughness: 0.5, emissive: c, emissiveIntensity: k })); return glows.get(q); };
// These reach a fixed distance across the road, so they get more parts instead of more size.
const FIXED = new Set(['glove', 'wrecker', 'spinner', 'hammer']);
export const sizeOf = (id, lv) => (FIXED.has(id) ? 1 : [1, 1.1, 1.22][lv - 1]);

const SWAP = [null, null,
  { 0xb0713c: [0x8c3a1e, 0.35, 0.1], 0x7d4a26: [0x54240f, 0.4, 0.1], 0x39424a: [0xb4c0ca, 0.22, 0.95], 0x8f8a80: [0x56616c, 0.6], 0x5f6b72: [0x46525c, 0.5, 0.3], 0x6f7d86: [0x46525c, 0.5, 0.3], 0x2f363c: [0x566470, 0.22, 0.95], 0x2b3137: [0x77858f, 0.2, 0.95], 0xe02b30: [0xc9151f, 0.18] },
  { 0xb0713c: [0x2d2350, 0.22, 0.35], 0x7d4a26: [0x1b1533, 0.25, 0.35], 0x39424a: [0xffc23a, 0.2, 1], 0xe0a63a: [0xffc23a, 0.2, 1], 0xc8703a: [0xffc23a, 0.2, 1], 0x8f8a80: [0x24243c, 0.25, 0.4], 0x5f6b72: [0x24243c, 0.25, 0.4], 0x6f7d86: [0x24243c, 0.25, 0.4], 0x2a2a2e: [0x1c1430, 0.15, 0.6], 0x2f363c: [0x1b1830, 0.15, 0.9], 0x2b3137: [0x1b1830, 0.12, 0.95], 0x2c3339: [0x1b1830, 0.15, 0.9], 0xd22b2f: [0xb00f2c, 0.18, 0.25], 0xe02b30: [0xb00f2c, 0.12, 0.3], 0xf7ead0: [0xfff6e0, 0.3], 0x1c7f86: [0x0f5a78, 0.2, 0.4], 0xe6d2a4: [0xfff0c0, 0.5] }];

const H = Math.PI / 2, UP = new THREE.Vector3(0, 1, 0), tor = (r, t, n = 30) => new THREE.TorusGeometry(r, t, 8, n), oct = r => new THREE.OctahedronGeometry(r), cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
const around = (n, f, o = 0) => Array.from({ length: n }, (_, i) => { const a = o + i / n * TAU; return f(Math.cos(a), Math.sin(a), a, i); }).flat();
// Spikes standing out of a ball.
const spikes = (n, r, len, w, m, y = 0, z = 0) => Array.from({ length: n }, (_, i) => { const v = 1 - 2 * (i + 0.5) / n, s = Math.sqrt(1 - v * v), a = i * 2.39996, d = new THREE.Vector3(Math.cos(a) * s, v, Math.sin(a) * s), e = mesh(cone(w, len, 8), m, d.x * (r + len * 0.42), y + d.y * (r + len * 0.42), z + d.z * (r + len * 0.42)); e.quaternion.setFromUnitVectors(UP, d); return e; });

// Extra parts. m: the model, L: level, S: trim (steel or gold), G: glow, turn(f, ...parts): a moving group.
const EXTRA = {
  glove(m, L, S, G) {
    m.hand.add(mesh(tor(0.3, 0.06), S, 0, 0, -0.2)); for (let i = 0; i < 4; i++) m.hand.add(mesh(ball(0.1, 12), S, -0.27 + i * 0.18, 0.16, 0.72));
    for (const s of [-1, 1]) m.group.add(mesh(cyl(0.09, 0.09, 1.0, 12), S, s * 0.42, 1.35, -0.55), mesh(cyl(0.14, 0.09, 0.2, 12), S, s * 0.42, 1.92, -0.55));
    if (L < 3) return; m.hand.add(...[-0.3, -0.1, 0.1, 0.3].map(x => mesh(cone(0.09, 0.34, 8), S, x, 0.1, 0.92, { rx: H })), mesh(tor(0.34, 0.045), G, 0, 0, -0.06));
    const r = mat(0xb00f2c, 0.12, 0.3); for (const s of [-1, 1]) m.group.add(mesh(ball(0.3, 18), r, s * 0.86, 0.75, 0.28, { s: [0.9, 0.9, 1.1] }), mesh(cyl(0.18, 0.2, 0.3, 14), S, s * 0.86, 0.75, 0, { rx: H }), mesh(tor(0.2, 0.04), G, s * 0.86, 0.75, 0.05), mesh(ball(0.08, 10), G, s * 0.42, 2.02, -0.55));
    m.group.add(mesh(cyl(0.42, 0.36, 0.2, 20), S, 0, 1.24, 0.05), ...around(6, (x, z) => mesh(cone(0.09, 0.34, 6), S, x * 0.38, 1.48, 0.05 + z * 0.38)), ...around(6, (x, z) => mesh(oct(0.07), G, x * 0.38, 1.7, 0.05 + z * 0.38)));
  },
  fan(m, L, S, G, turn) {
    m.group.add(mesh(tor(1.0, 0.07, 40), S, 0, 1.55, 0.06), ...around(6, (x, y, a) => mesh(cyl(0.035, 0.035, 0.24, 6), S, x * 0.9, 1.55 + y * 0.9, 0.06, { rz: a + H })), mesh(cone(0.36, 0.7, 18), S, 0, 1.55, -0.72, { rx: -H })); if (L < 3) return;
    m.group.add(mesh(tor(1.1, 0.035, 44), G, 0, 1.55, 0.1)); for (const s of [-1, 1]) m.group.add(mesh(cyl(0.27, 0.21, 0.95, 20), 0x2d2350, s * 1.3, 1.55, -0.1, { rx: H }), mesh(tor(0.27, 0.05), S, s * 1.3, 1.55, 0.38), mesh(cyl(0.2, 0.2, 0.05, 18), G, s * 1.3, 1.55, 0.36, { rx: H }), mesh(bevel(0.14, 0.7, 0.4, 0.04), S, s * 1.3, 1.9, -0.35, { rx: -0.5 }));
    m.spin.add(...around(5, (x, y) => mesh(ball(0.07, 8), G, x * 0.68, y * 0.68, 0.05), H)); turn((o, t) => { o.rotation.z = -t * 1.6; }, ...around(3, (x, y, a) => mesh(oct(0.13), G, x * 1.45, y * 1.45, 0, { s: [0.7, 1.5, 0.7], rz: a }))).position.y = 1.55;
  },
  frost(m, L, S, G, turn) {
    const ice = mat(0xb8f0ff, 0.06, 0.1, 0.3); m.crystal.add(...around(6, (x, z, a) => mesh(oct(0.24), ice, x * 0.72, 0.75, z * 0.72, { s: [0.7, 2.6, 0.7], rz: -x * 0.35, rx: z * 0.35 }), 0.5)); m.group.add(mesh(tor(0.88, 0.07), S, 0, 0.32, 0, { rx: H })); if (L < 3) return;
    m.crystal.add(mesh(oct(0.55), ice, 0, 1.9, 0, { s: [0.75, 2.4, 0.75] }), mesh(oct(0.3), G, 0, 1.5, 0, { s: [0.8, 2.6, 0.8] }), ...around(5, (x, z) => mesh(oct(0.2), ice, x * 0.42, 1.65, z * 0.42, { s: [0.6, 2.8, 0.6], rz: -x * 0.6, rx: z * 0.6 })));
    turn((o, t) => { o.rotation.set(0.28, -t * 0.7, 0); }, mesh(tor(1.12, 0.03, 50), G, 0, 0, 0, { rx: H }), ...around(8, (x, z) => mesh(oct(0.13), ice, x * 1.12, 0, z * 1.12, { s: [0.7, 2, 0.7] }))).position.y = 1.9;
  },
  pump(m, L, S, G, turn) {
    const v = mat(0x1c1430, 0.15, 0.6); for (const s of [-1, 1]) m.group.add(mesh(cyl(0.27, 0.3, 0.8, 16), v, s * 0.85, 0.4, -0.35), mesh(tor(0.28, 0.045), S, s * 0.85, 0.65, -0.35, { rx: H }), mesh(cyl(0.07, 0.07, 0.6, 10), S, s * 0.6, 0.78, -0.22, { rz: s * 1.1 })); if (L < 3) return;
    m.group.add(mesh(new THREE.SphereGeometry(0.56, 26, 12, 0, TAU, 0, H), G, 0, 1.0, 0, { s: [1, 1.05, 1] }), mesh(tor(0.6, 0.08), S, 0, 1.02, 0, { rx: H }), ...around(4, (x, z, a) => mesh(tor(0.6, 0.035, 20), S, 0, 1.02, 0, { ry: a / 2 })), mesh(cyl(0.14, 0.18, 1.5, 14), v, 0, 1.4, -0.72), mesh(tor(0.16, 0.05), S, 0, 2.15, -0.72, { rx: H }), mesh(ball(0.13, 12), G, 0, 2.17, -0.72), mesh(tor(0.2, 0.05), S, 0, 1.3, 0.98)); for (const s of [-1, 1]) m.group.add(mesh(ball(0.2, 14), G, s * 0.85, 0.85, -0.35));
    turn((o, t) => { o.children.forEach((c, i) => { const k = (t * 0.5 + i / 3) % 1; c.position.set(Math.sin(t * 2 + i * 2) * 0.25, 1.5 + k * 1.1, 0); c.scale.setScalar(1 - k * 0.8); }); }, group(mesh(ball(0.16, 12), G)), group(mesh(ball(0.13, 12), G)), group(mesh(ball(0.11, 12), G)));
  },
  spinner(m, L, S, G) {
    m.arm.add(...[1, 2, 3, 4, 5].map(i => mesh(tor(0.26, 0.05, 20), S, 0, 0, i * 1.03)), ...spikes(8, 0.26, 0.2, 0.07, S, 0, 6.2), mesh(cyl(0.44, 0.5, 0.3, 20), S, 0, -0.05, 0)); m.group.add(mesh(tor(0.74, 0.07), S, 0, 0.36, 0, { rx: H })); if (L < 3) return;
    for (let i = 0; i < 5; i++) m.arm.add(mesh(cone(0.16, 0.42, 4), S, 0, 0.4, 0.95 + i * 1.03, { s: [0.35, 1, 1.3] }), mesh(tor(0.285, 0.028, 20), G, 0, 0, 1.55 + i * 1.03)); m.arm.add(mesh(oct(0.32), G, 0, 0.52, 0, { s: [0.8, 1.5, 0.8] }), mesh(cyl(0.12, 0.12, 1.2, 12), S, 0, 0, -0.7, { rx: H }), mesh(ball(0.34, 18), 0x1b1533, 0, 0, -1.3), mesh(tor(0.35, 0.05), G, 0, 0, -1.3)); m.group.add(...around(4, (x, z, a) => mesh(bevel(0.18, 0.5, 0.34, 0.04), S, x * 0.72, 0.28, z * 0.72, { ry: -a }), 0.78));
  },
  cannon(m, L, S, G) {
    const dark = L > 2 ? mat(0x1b1830, 0.15, 0.9) : mat(0x566470, 0.22, 0.95); for (const s of [-1, 1]) m.gun.add(mesh(cyl(0.12, 0.15, 1.15, 16), dark, s * 0.37, 0.05, 0.38, { rx: H }), mesh(tor(0.13, 0.04), S, s * 0.37, 0.05, 0.94), mesh(cyl(0.09, 0.09, 0.04, 12), mat(0x080808, 1), s * 0.37, 0.05, 0.95, { rx: H })); m.gun.add(mesh(tor(0.33, 0.05), S, 0, 0, 0.55)); m.turret.add(mesh(bevel(1.15, 0.6, 0.1, 0.04), S, 0, -0.18, 0.5, { rx: -0.2 })); if (L < 3) return;
    m.gun.add(mesh(cyl(0.46, 0.27, 0.42, 24), S, 0, 0, 1.32, { rx: H }), mesh(cyl(0.34, 0.34, 0.04, 22), G, 0, 0, 1.52, { rx: H }), mesh(tor(0.37, 0.035), G, 0, 0, 0.32), mesh(tor(0.32, 0.035), G, 0, 0, 0.78), mesh(bevel(0.07, 0.5, 0.75, 0.03), S, 0, 0.5, -0.05, { rx: -0.35 })); for (const s of [-1, 1]) m.gun.add(mesh(cone(0.09, 0.6, 8), S, s * 0.3, 0.38, -0.35, { rx: -0.9, rz: -s * 0.5 }), mesh(cyl(0.1, 0.1, 0.05, 12), G, s * 0.37, 0.05, 0.97, { rx: H })); for (const s of [-1, 1]) m.turret.add(mesh(tor(0.36, 0.06), S, s * 0.62, -0.22, -0.05, { ry: H }));
  },
  magnet(m, L, S, G, turn) {
    const cu = mat(L > 2 ? 0xffc23a : 0xc8703a, 0.25, 0.95); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.head.add(mesh(tor(0.25, 0.05, 20), cu, s * 0.55, 0, -0.02 + i * 0.1)); m.head.add(mesh(bevel(0.5, 0.3, 0.4, 0.06), S, 0, 0, -0.62)); if (L < 3) return;
    for (const s of [-1, 1]) m.head.add(mesh(cyl(0.24, 0.24, 0.07, 20), G, s * 0.55, 0, 0.66, { rx: H }), mesh(cone(0.13, 0.7, 8), S, s * 0.62, 0.3, -0.45, { rx: -0.8, rz: -s * 0.5 })); m.head.add(mesh(ball(0.22, 16), G, 0, 0.12, -0.62), mesh(tor(0.82, 0.05, 30), S, 0, 0, -0.1, { rx: H }));
    for (let k = 0; k < 2; k++) turn((o, t) => { o.rotation.set(t * (1.3 + k * 0.5), t * 0.9 * (k ? -1 : 1), 0); }, mesh(tor(0.3 + k * 0.14, 0.025, 34), G), ...around(3, (x, y) => mesh(oct(0.07), S, x * (0.3 + k * 0.14), y * (0.3 + k * 0.14), 0))).position.set(0, 1.42, 0.95);
  },
  sign(m, L, S, G, turn) {
    m.group.add(mesh(cone(0.5, 0.32, 4), S, 0, 2.38, 0, { ry: Math.PI / 4 }), mesh(cyl(0.03, 0.03, 0.7, 6), S, -0.35, 2.1, 0.1, { rz: H }), mesh(bevel(0.2, 0.28, 0.2, 0.04), S, -0.66, 1.88, 0.1), mesh(bevel(0.14, 0.2, 0.22, 0.03), mat(0xffd27a, 1, 0, 2.4), -0.66, 1.88, 0.1)); for (const y of [0.35, 1.22, 1.68]) m.group.add(mesh(tor(0.12, 0.04, 18), S, 0, y, 0, { rx: H })); if (L < 3) return;
    const s = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + H, r = i % 2 ? 0.17 : 0.4; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); })); turn((o, t) => { o.rotation.y = t * 1.4; o.position.y = 3.0 + Math.sin(t * 2) * 0.08; }, mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), G, 0, 0, -0.06));
    const c = [0x1c7f86, 0xb00f2c, 0x4a5fc8, 0x1c7f86]; turn((o, t) => { o.rotation.y = -t * 0.8; }, ...around(4, (x, z, a, i) => { const y = Math.sin(a * 2) * 0.12, o = { ry: -a + H, rz: 0.12 }; return [mesh(bevel(0.46, 0.66, 0.05, 0.02), S, x * 1.15, y, z * 1.15, o), mesh(bevel(0.38, 0.58, 0.08, 0.02), c[i], x * 1.15, y, z * 1.15, o), mesh(oct(0.09), G, x * 1.19, y, z * 1.19)]; })).position.y = 1.4;
  },
  wheel(m, L, S, G, turn) {
    m.group.add(mesh(tor(0.68, 0.05), S, 0, 0.75, 0, { rx: H }), ...around(8, (x, z) => mesh(cyl(0.025, 0.025, 0.26, 6), S, x * 0.68, 0.63, z * 0.68)), mesh(cyl(0.7, 0.6, 0.08, 20), 0x54240f, 0, 0.52, 0), mesh(tor(0.52, 0.05), S, 0, 1.7, 0, { rx: H })); m.spin.add(...around(4, (x, y, a) => mesh(bevel(0.05, 0.95, 0.06, 0.02), S, x * 0.75 + y * 0.35, y * 0.75 - x * 0.35, 0, { rz: a - H }), H), mesh(tor(0.2, 0.05), S, 0, 0, 0.05)); if (L < 3) return;
    m.spin.add(...around(4, (x, y, a) => [mesh(bevel(0.22, 1.05, 0.04, 0.02), S, x * 0.72, y * 0.72, -0.08, { rz: a - H }), mesh(ball(0.08, 10), G, x * 1.28, y * 1.28, -0.08)], Math.PI / 4), ...around(4, (x, y) => mesh(oct(0.12), G, x * 1.36, y * 1.36, 0), H), mesh(tor(0.95, 0.03, 44), G));
    m.group.add(mesh(ball(0.26, 20), G, 0, 2.55, 0), ...around(4, (x, z) => mesh(cone(0.06, 0.55, 6), S, x * 0.28, 2.34, z * 0.28, { rz: -x * 0.4, rx: z * 0.4 }))); for (let k = 0; k < 2; k++) turn((o, t) => { o.rotation.set(t * (k ? 1.1 : -0.8), t * 1.3, k * 1.2); }, mesh(tor(0.42 + k * 0.12, 0.028, 36), S)).position.y = 2.55;
  },
  wrecker(m, L, S, G) {
    m.arm.add(...spikes(L > 2 ? 22 : 12, 0.86, L > 2 ? 0.5 : 0.26, L > 2 ? 0.16 : 0.14, S, -6), mesh(cyl(0.09, 0.09, 5, 10), S, 0, -2.6, 0)); m.group.add(mesh(bevel(1.5, 0.12, 1.5, 0.04), S, 0, 0.5, -0.3), mesh(bevel(0.7, 0.8, 0.6, 0.06), 0xf7ead0, 0, 1.0, 0.1), mesh(bevel(0.56, 0.36, 0.64, 0.04), mat(0xffd27a, 0.6, 0, 1.6), 0, 1.1, 0.1)); for (const z of [0.6, 2, 3.4]) m.group.add(mesh(ball(0.1, 10), mat(0xffd27a, 1, 0, 3), 0, 6.82, z)); if (L < 3) return;
    m.arm.add(mesh(tor(0.9, 0.07, 40), G, 0, -6, 0, { rx: H }), mesh(tor(0.9, 0.07, 40), G, 0, -6, 0, { ry: 0.8 }), ...[1, 2, 3, 4].map(i => mesh(tor(0.16, 0.05, 18), S, 0, -i * 1.05, 0, { rx: H })));
    m.group.add(mesh(cone(0.4, 1.0, 4), S, 0, 7.55, -0.5, { ry: Math.PI / 4 }), mesh(oct(0.26), G, 0, 8.25, -0.5, { s: [0.8, 1.5, 0.8] }), mesh(bevel(0.58, 0.07, 5.4, 0.03), S, 0, 7.13, 1.7), mesh(bevel(0.05, 0.09, 5.2, 0.02), G, 0.28, 7.02, 1.7), mesh(bevel(0.05, 0.09, 5.2, 0.02), G, -0.28, 7.02, 1.7)); for (const s of [-1, 1]) m.group.add(mesh(bevel(0.07, 6.4, 0.07, 0.02), G, s * 0.44, 3.4, -0.5));
  },
  hose(m, L, S, G, turn) {
    for (const s of L > 2 ? [-1, 1] : [1]) m.head.add(mesh(cyl(0.1, 0.12, 0.6, 14), S, s * 0.3, 0.2, 0.42, { rx: H }), mesh(cyl(0.06, 0.1, 0.3, 14), S, s * 0.3, 0.2, 0.84, { rx: H })); m.head.add(mesh(tor(0.2, 0.04), S, 0, 0.2, 0.44), mesh(bevel(0.9, 0.08, 0.3, 0.03), S, 0, 0.02, 0.3)); m.group.add(mesh(tor(0.38, 0.05), S, 0, 1.15, -0.1, { rx: H }), mesh(tor(0.41, 0.05), S, 0, 0.42, -0.1, { rx: H })); if (L < 3) return;
    m.group.add(mesh(new THREE.CapsuleGeometry(0.34, 0.8, 6, 20), mat(0x2a9fe8, 0.05, 0.1, 1.1), 0, 1.35, -0.72), ...[0.85, 1.35, 1.85].map(y => mesh(tor(0.36, 0.045), S, 0, y, -0.72, { rx: H })), mesh(cone(0.16, 0.4, 8), S, 0, 2.28, -0.72)); m.head.add(mesh(tor(0.16, 0.035), G, 0, 0.2, 1.02), mesh(cyl(0.09, 0.09, 0.04, 12), G, 0, 0.2, 1.0, { rx: H })); for (const s of [-1, 1]) m.head.add(mesh(cyl(0.05, 0.05, 0.04, 12), G, s * 0.3, 0.2, 0.99, { rx: H }), mesh(bevel(0.05, 0.42, 0.5, 0.02), S, s * 0.48, 0.4, 0.05, { rz: -s * 0.6, rx: -0.4 }));
    turn((o, t) => { o.rotation.y = t * 1.2; }, ...around(3, (x, z, a) => mesh(ball(0.12, 12), mat(0x2a9fe8, 0.05, 0.1, 1.1), x * 0.72, Math.sin(a) * 0.2, z * 0.72))).position.set(0, 1.75, -0.72);
  },
  torch(m, L, S, G) {
    const dark = L > 2 ? mat(0xb00f2c, 0.18, 0.25) : mat(0x566470, 0.22, 0.95); for (const s of [-1, 1]) m.head.add(mesh(cyl(0.08, 0.08, 0.75, 12), S, s * 0.26, 0.22, 0.6, { rx: H }), mesh(cyl(0.15, 0.08, 0.2, 14), S, s * 0.26, 0.22, 1.02, { rx: H }), mesh(ball(0.075, 10), G, s * 0.26, 0.22, 1.1), mesh(cyl(0.07, 0.07, 0.5, 10), S, s * 0.55, 0.62, -0.6)); if (L < 3) return;
    // Dragon head around the nozzle.
    m.head.add(mesh(bevel(0.66, 0.3, 0.95, 0.1), dark, 0, 0.52, 0.85, { rx: 0.12 }), mesh(bevel(0.56, 0.16, 0.8, 0.06), dark, 0, -0.12, 0.8, { rx: 0.28 }), mesh(ball(0.22, 16), G, 0, 0.22, 1.05), mesh(bevel(0.5, 0.36, 0.5, 0.1), dark, 0, 0.62, 0.35)); for (const s of [-1, 1]) m.head.add(mesh(ball(0.1, 12), G, s * 0.28, 0.7, 0.95), mesh(cone(0.12, 0.8, 8), S, s * 0.27, 0.98, 0.1, { rx: -1.0, rz: -s * 0.25 }), mesh(cone(0.07, 0.4, 8), S, s * 0.4, 0.6, 0.25, { rx: -1.3, rz: -s * 0.8 }), mesh(ball(0.06, 8), S, s * 0.14, 0.62, 1.33), ...[0, 1, 2].map(i => mesh(cone(0.045, 0.16, 6), 0xfff6e0, s * 0.26, 0.32, 0.8 + i * 0.2, { rx: Math.PI })), mesh(ball(0.1, 10), G, s * 0.55, 0.9, -0.6));
    m.head.add(...[0, 1, 2, 3].map(i => mesh(cone(0.11, 0.34, 4), S, 0, 0.62 - i * 0.02, -0.1 - i * 0.24, { s: [0.4, 1, 1], rx: -0.4 })));
  },
  hammer(m, L, S, G) {
    m.arm.add(...[0.8, 2.0, 2.8].map(y => mesh(bevel(0.36, 0.14, 0.36, 0.03), S, 0, y, 0)), mesh(cyl(0.74, 0.74, 0.12, 24), S, 0, 3.95, 0.05, { rx: H }), ...around(8, (x, y) => mesh(ball(0.075, 8), S, x * 0.58, 3.95 + y * 0.58, 0.84))); m.group.add(mesh(bevel(1.62, 0.1, 1.52, 0.04), S, 0, 0.42, 0)); for (const s of [-1, 1]) m.group.add(mesh(cyl(0.24, 0.24, 0.14, 18), S, s * 0.68, 0.75, 0, { rz: H })); if (L < 3) return;
    m.arm.add(...[-0.35, 0.4].map(z => mesh(tor(0.71, 0.05, 36), G, 0, 3.95, z)), mesh(cyl(0.36, 0.36, 0.04, 22), G, 0, 3.95, 0.87, { rx: H }), mesh(bevel(0.07, 2.6, 0.29, 0.02), G, 0, 1.75, 0), ...around(8, (x, y, a) => { const e = mesh(cone(0.12, 0.34, 6), S, x * 0.84, 3.95 + y * 0.84, 0.05); e.quaternion.setFromUnitVectors(UP, new THREE.Vector3(x, y, 0)); return e; }));
    for (const s of [-1, 1]) m.arm.add(mesh(cyl(0.2, 0.28, 0.45, 16), S, s * 0.3, 3.95, -0.9, { rx: H }), mesh(cyl(0.2, 0.2, 0.05, 16), G, s * 0.3, 3.95, -1.12, { rx: H }), mesh(ball(0.12, 12), G, s * 0.78, 0, 0));
  },
  hive(m, L, S, G, turn) {
    const honey = mat(L > 2 ? 0xffc23a : 0xe8b23c, 0.4, L > 2 ? 0.5 : 0); const pot = (x, z, k) => [0.36, 0.42, 0.36, 0.2].map((r, i) => mesh(tor(r * k, 0.14 * k, 22), honey, x, 1.05 + i * 0.19 * k, z, { rx: H })).concat(mesh(cyl(0.34 * k, 0.38 * k, 0.6 * k, 16), honey, x, 1.05 + 0.3 * k, z), mesh(cyl(0.1 * k, 0.1 * k, 0.1, 12), mat(0x1a1008, 1), x, 1.05 + 0.15 * k, z + 0.5 * k, { rx: H }));
    m.group.add(...pot(0.68, -0.35, 0.72), mesh(bevel(1.7, 0.1, 1.3, 0.04), S, 0, 0.84, 0), mesh(cone(0.6, 0.4, 20), 0x8c3a1e, 0, 2.42, 0)); if (L < 3) return;
    m.group.add(...pot(-0.68, -0.35, 0.72), mesh(cyl(0.24, 0.2, 0.14, 18), S, 0, 2.68, 0), ...around(5, (x, z) => mesh(cone(0.065, 0.28, 6), S, x * 0.21, 2.86, z * 0.21)), mesh(ball(0.14, 12), G, 0, 2.8, 0), mesh(cyl(0.16, 0.16, 0.13, 16), G, 0, 1.3, 0.63, { rx: H }), ...[[-0.5, 0.3], [-0.2, 0.42], [0.25, 0.34], [0.55, 0.45]].map(([x, h]) => mesh(new THREE.CapsuleGeometry(0.06, h, 4, 10), G, x, 0.78 - h / 2, 0.64)));
    const bee = k => [mesh(ball(0.15 * k, 12), mat(0xffd21f, 0.3, 0, 0.5), 0, 0, 0, { s: [1, 0.85, 1.4] }), mesh(ball(0.153 * k, 12), mat(0x1a1410, 0.6), 0, 0, 0, { s: [1.02, 0.87, 0.4] }), mesh(ball(0.13 * k, 8), mat(0xffffff, 0.2, 0, 0.5), 0, 0.14 * k, 0, { s: [1.7, 0.15, 0.7] })];
    for (let i = 0; i < 4; i++) turn((o, t) => { const a = t * (1.5 + i * 0.25) + i * 1.6, r = 1.15 + (i % 2) * 0.25; o.position.set(Math.cos(a) * r, 1.7 + Math.sin(t * 2.3 + i * 2) * 0.45, Math.sin(a) * r); o.rotation.y = -a; }, ...bee(i ? 1 : 1.5));
  },
  tesla(m, L, S, G, turn) {
    const st = L > 2 ? S : mat(0xdde3e6, 0.22, 0.95); m.top.add(mesh(tor(0.36, 0.13), st, 0, 0.4, 0, { rx: H }), mesh(cyl(0.09, 0.12, 0.5, 12), S, 0, 0.3, 0), mesh(ball(0.2, 14), G, 0, 0.6, 0)); m.group.add(mesh(tor(0.76, 0.06), S, 0, 0.4, 0, { rx: H })); if (L < 3) return;
    m.top.add(mesh(tor(0.22, 0.09), S, 0, 0.78, 0, { rx: H }), mesh(cone(0.09, 0.7, 10), S, 0, 1.15, 0), mesh(ball(0.15, 12), G, 0, 1.52, 0), mesh(tor(0.76, 0.03, 40), G, 0, 0, 0, { rx: H }));
    m.group.add(...around(4, (x, z) => [mesh(cyl(0.07, 0.1, 1.1, 10), 0x1b1830, x * 0.95, 0.55, z * 0.95), ...[0, 1, 2, 3].map(i => mesh(tor(0.12, 0.035, 16), S, x * 0.95, 0.35 + i * 0.17, z * 0.95, { rx: H })), mesh(ball(0.16, 14), G, x * 0.95, 1.2, z * 0.95)], Math.PI / 4)); for (let k = 0; k < 2; k++) turn((o, t) => { o.rotation.set(t * (1.6 - k * 0.5), k * 1.5, t * (k ? -1.9 : 1.2)); }, mesh(tor(0.95 + k * 0.12, 0.025, 48), G), mesh(oct(0.1), S, 0.95 + k * 0.12, 0, 0)).position.y = 2.6;
  },
  harpoon(m, L, S, G) {
    for (const s of [-1, 1]) m.turret.add(mesh(cyl(0.05, 0.08, 1.0, 8), S, s * 0.48, 0.06, 0.18, { rz: s * 1.2, rx: 0.5 }), mesh(bevel(0.06, 0.34, 1.3, 0.03), S, s * 0.2, 0, 0.05)); m.spear.add(...[0, 1, 2, 3].map(i => mesh(cone(0.06, 0.3, 6), S, Math.cos(i * H) * 0.13, 0.2 + Math.sin(i * H) * 0.13, 1.35, { rx: -H }))); if (L < 3) return;
    for (const s of [-1, 1]) m.turret.add(mesh(cyl(0.045, 0.045, 1.6, 8), S, s * 0.3, 0.2, 0.45, { rx: H }), mesh(cone(0.12, 0.4, 4), G, s * 0.3, 0.2, 1.42, { rx: H }), mesh(cone(0.11, 0.6, 6), S, s * 1.0, 0.24, 0.72, { rz: -s * 0.9, rx: 0.3 }), mesh(ball(0.09, 10), G, s * 1.0, 0.16, 0.66), mesh(bevel(0.08, 0.75, 0.62, 0.04), 0x2d2350, s * 0.62, 0.05, -0.15, { rz: -s * 0.2 }), mesh(tor(0.18, 0.04), G, s * 0.68, 0.05, -0.15, { ry: H })); m.spear.add(mesh(cone(0.2, 0.55, 4), G, 0, 0.2, 1.68, { rx: H }), mesh(tor(0.1, 0.035, 14), S, 0, 0.2, 0.9)); m.turret.add(mesh(cone(0.16, 0.6, 4), S, 0, 0.4, -0.72, { s: [0.4, 1, 1.4], rx: -0.4 }), mesh(tor(0.31, 0.04), G, 0, -0.05, -0.62, { ry: H }));
  },
  catapult(m, L, S, G) {
    m.arm.add(...[0.1, 0.55, 1.0].map(y => mesh(bevel(0.28, 0.12, 0.26, 0.03), S, 0, y, 0)), mesh(tor(0.42, 0.05), S, 0, 1.62, 0.24)); for (const s of [-1, 1]) m.group.add(mesh(bevel(0.08, 0.5, 1.5, 0.03), S, s * 0.66, 0.62, 0), mesh(tor(0.34, 0.05), S, s * 0.76, 0.33, 0.7, { ry: H }), mesh(tor(0.34, 0.05), S, s * 0.76, 0.33, -0.7, { ry: H })); if (L < 3) return;
    m.arm.add(mesh(ball(0.36, 18), G, 0, 1.62, 0.32), ...spikes(12, 0.32, 0.22, 0.07, S, 1.62, 0.32), mesh(tor(0.5, 0.035), G, 0, 1.62, 0.18), mesh(bevel(0.06, 1.5, 0.2, 0.02), G, 0, 0.6, 0.02)); m.group.add(mesh(bevel(1.5, 0.34, 0.14, 0.05), 0x2d2350, 0, 0.55, 1.08), ...[-0.55, -0.18, 0.18, 0.55].map(x => mesh(cone(0.1, 0.5, 8), S, x, 0.55, 1.38, { rx: H }))); for (const s of [-1, 1]) m.group.add(mesh(cyl(0.035, 0.035, 1.5, 8), S, s * 0.66, 1.6, -0.85), mesh(oct(0.12), G, s * 0.66, 2.42, -0.85), mesh(bevel(0.42, 0.62, 0.03, 0.01), 0xb00f2c, s * 0.9, 2.0, -0.85), mesh(oct(0.12), S, s * 0.9, 2.0, -0.83), mesh(cone(0.1, 0.3, 8), S, s * 0.98, 0.33, 0.7, { rz: -s * H }), mesh(cone(0.1, 0.3, 8), S, s * 0.98, 0.33, -0.7, { rz: -s * H }));
  },
  metro(m, L, S, G, turn) {
    m.group.add(...around(4, (x, z) => mesh(cyl(0.06, 0.06, 2.1, 8), S, x * 0.62, 1.2, z * 0.62, { rz: x * 0.31, rx: -z * 0.31 }), Math.PI / 4), ...[0, 1, 2, 3, 4].map(i => mesh(bevel(0.3 - (i % 2) * 0.12, 0.04, 0.05, 0.01), S, 0, 0.62 + i * 0.24, 0.66 - i * 0.052))); m.arm.add(mesh(ball(0.11, 12), S, 0, 1.92, 0), mesh(bevel(0.4, 0.07, 0.17, 0.02), S, 0, 1.4, 0)); if (L < 3) return;
    m.arm.add(mesh(oct(0.24), G, 0, 1.4, 0.06, { s: [1, 1.1, 0.7] }), mesh(ball(0.14, 12), G, 0, 2.02, 0)); m.group.add(mesh(oct(0.24), G, 0, 2.72, 0, { s: [0.8, 1.5, 0.8] }), mesh(tor(0.2, 0.05), S, 0, 2.44, 0, { rx: H }));
    const gear = (r, n) => [mesh(tor(r, 0.07, 40), S), mesh(tor(r * 0.86, 0.025, 40), G), ...around(n, (x, y, a) => mesh(bevel(0.2, 0.16, 0.12, 0.03), S, x * (r + 0.1), y * (r + 0.1), 0, { rz: a })), ...around(4, (x, y, a) => mesh(cyl(0.03, 0.03, r, 6), S, x * r / 2, y * r / 2, 0, { rz: a + H }))];
    turn((o, t) => { o.rotation.z = Math.floor(t * 2) * 0.262 + Math.min(1, (t * 2 % 1) * 5) * 0.262; }, ...gear(1.05, 12)).position.set(0, 1.7, -0.85); turn((o, t) => { o.rotation.z = -(Math.floor(t * 2) + Math.min(1, (t * 2 % 1) * 5)) * 0.524; }, ...gear(0.45, 6)).position.set(0.95, 2.75, -0.8);
  },
};

// The base under it: a trimmed ring at level 2, a dais with crystal posts at level 3.
function base(m, L, S, G) {
  if (L === 2) return m.group.add(mesh(cyl(1.08, 1.16, 0.24, 28), 0x56616c, 0, -0.03, 0), mesh(tor(1.08, 0.055, 36), S, 0, 0.09, 0, { rx: H }));
  m.group.add(mesh(cyl(1.2, 1.32, 0.34, 8), mat(0x24243c, 0.25, 0.4), 0, -0.06, 0), mesh(tor(1.2, 0.06, 8), S, 0, 0.11, 0, { rx: H, rz: 0 }), mesh(tor(1.02, 0.035, 44), G, 0, 0.13, 0, { rx: H }), ...around(4, (x, z) => [mesh(cyl(0.07, 0.11, 0.42, 8), S, x * 1.14, 0.28, z * 1.14), mesh(oct(0.13), G, x * 1.14, 0.62, z * 1.14, { s: [0.8, 1.5, 0.8] })], Math.PI / 4));
}

const MOVING = ['spin', 'hand', 'spring', 'arm', 'gun', 'turret', 'head', 'top', 'spear', 'handle', 'crystal'], baked = new Map();
// Merges all parts that share a material and move together.
function bake(key, m, extra) {
  const nodes = [m.group, ...MOVING.map(k => m[k]).filter(Boolean), ...extra].filter(n => !n.isMesh), stay = new Set([...nodes, ...MOVING.map(k => m[k]).filter(Boolean)]); let done = baked.get(key);
  m.group.updateMatrixWorld(true); const lists = nodes.map(n => { const out = [], walk = o => { for (const c of o.children) { if (stay.has(c)) continue; if (c.isMesh) out.push(c); walk(c); } }; walk(n); return out; });
  if (!done) baked.set(key, done = nodes.map((n, i) => {
    const inv = n.matrixWorld.clone().invert(), by = new Map(); for (const c of lists[i]) { let g = c.geometry.clone().applyMatrix4(inv.clone().multiply(c.matrixWorld)); if (g.index) g = g.toNonIndexed(); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(g); }
    return [...by].map(([k, gs]) => [mergeGeometries(gs), k]);
  }));
  // Groups between the nodes stay, because moving groups may hang inside them.
  nodes.forEach((n, i) => { for (const c of lists[i]) { c.removeFromParent(); c.geometry.dispose(); } for (const [g, k] of done[i]) n.add(mesh(g, k)); });
}

export function tower(id, lv = 1) {
  const m = build[id](), acts = [], extra = []; if (lv > 1) {
    const S = lv > 2 ? mat(0xffc23a, 0.2, 1) : mat(0xc3ced7, 0.2, 0.95), G = glow(ACCENT[id], lv > 2 ? 1.5 : 1.1), swap = SWAP[lv];
    m.group.traverse(o => { const s = o.isMesh && !o.material.emissiveIntensity && swap[o.material.color.getHex()]; if (s) o.material = mat(...s); });
    EXTRA[id](m, lv, S, G, (f, ...parts) => { const o = group(...parts); m.group.add(o); acts.push([o, f]); extra.push(o, ...parts.filter(p => !p.isMesh)); return o; }); base(m, lv, S, G);
  }
  bake(id + lv, m, extra); m.tick = t => { for (const [o, f] of acts) f(o, t); }; m.tick(0); return m;
}
