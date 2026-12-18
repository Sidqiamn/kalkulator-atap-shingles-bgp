import * as THREE from 'three';

// Warna atap shingles untuk semua panggung 3D.
//
// Dua produk (A = lama, B = baru) hidup berdampingan selama pergantian: lembaran baru "dipasang" baris demi baris
// dari lisplang ke bubungan, dengan bentuk bilahnya sendiri. Koordinatnya meter di permukaan miring.

export const ROOF_PARS = /* glsl */ `
uniform sampler2D uMapA, uMapB, uNormalA, uNormalB, uIdA, uIdB;
uniform vec4 uTileA, uTileB;   // 1/lebar, 1/tinggi, bilah per baris, jumlah baris
uniform float uGainA, uGainB;
uniform float uBareA;          // 1 = di bawahnya masih membran, belum ada shingles
uniform float uWipe;           // 0..1 kemajuan pemasangan
uniform float uRise;           // panjang miring terpanjang (meter)

float roofHash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

// satu bilah: x = angka acaknya, y = nomor baris dihitung dari lisplang
vec2 roofTab(sampler2D ids, vec4 tile, vec2 m) {
  vec2 uv = m * tile.xy;
  vec2 t = floor(texture2D(ids, uv).rg * 255. + .5);
  vec2 cell = floor(uv) + vec2(floor(t.g / 60.) - 1., -floor(mod(t.g, 60.) / 20.));
  return vec2(roofHash(vec3(mod(cell, 89.) + 3., t.r + 1.)), cell.y * tile.w + tile.w - 1. - floor(t.r / tile.z));
}

// m = posisi di permukaan (meter), side = 0..1 dari kiri ke kanan
vec3 roofAlbedo(vec2 m, float side, out vec3 bump) {
  vec2 a = roofTab(uIdA, uTileA, m);
  vec2 b = roofTab(uIdB, uTileB, m);
  float rows = uRise * uTileB.y * uTileB.w;
  float front = uWipe * (rows + 4.2);
  float order = b.y + side * 2.2 + b.x * .9;
  float laid = uWipe >= 1. ? 1. : step(order, front - 1.);

  vec3 old = texture2D(uMapA, m * uTileA.xy).rgb * uGainA;
  float seam = smoothstep(.012, .0, abs(fract(m.y + .04) - .5) ) * .012;
  old = mix(old, vec3(.017, .019, .026) + seam, uBareA);
  vec3 now = texture2D(uMapB, m * uTileB.xy).rgb * uGainB;

  // tiap lembar punya nada warna sedikit berbeda; dihilangkan dari jauh supaya tidak berkedip
  vec2 px = fwidth(m);
  float near = 1. - smoothstep(.03, .12, max(px.x, px.y));
  float tone = mix(a.x * (1. - uBareA) + .5 * uBareA, b.x, laid) - .5;
  vec3 c = mix(old, now, laid) * (1. + tone * .2 * near);
  c.rb *= vec2(1. + tone * .03 * near, 1. - tone * .03 * near);

  bump = mix(mix(texture2D(uNormalA, m * uTileA.xy).xyz * 2. - 1., vec3(0., 0., 1.), uBareA), texture2D(uNormalB, m * uTileB.xy).xyz * 2. - 1., laid);
  return c;
}
`;

export const createRoofUniforms = () => ({
  uMapA: { value: null },
  uMapB: { value: null },
  uNormalA: { value: null },
  uNormalB: { value: null },
  uIdA: { value: null },
  uIdB: { value: null },
  uPlainA: { value: null },
  uPlainB: { value: null },
  uTileA: { value: new THREE.Vector4(1, 1, 1, 1) },
  uTileB: { value: new THREE.Vector4(1, 1, 1, 1) },
  uGainA: { value: 1 },
  uGainB: { value: 1 },
  uPlainGainA: { value: 1 },
  uPlainGainB: { value: 1 },
  uBareA: { value: 1 },
  uWipe: { value: 0 },
  uRise: { value: 5 },
});

const put = (u, side, set) => {
  u[`uMap${side}`].value = set.map;
  u[`uNormal${side}`].value = set.normal;
  u[`uId${side}`].value = set.id;
  u[`uPlain${side}`].value = set.plain;
  u[`uTile${side}`].value = set.tile;
  u[`uGain${side}`].value = set.gain;
  u[`uPlainGain${side}`].value = set.plainGain;
};

/** Siapkan pergantian: yang sedang tampil menjadi lapisan lama, `set` menjadi lapisan baru. bare = mulai dari atap kosong. */
export function stageRoofSet(u, set, { bare = false } = {}) {
  const first = !u.uMapB.value;
  if (first || bare) put(u, 'A', set);
  else for (const key of ['uMap', 'uNormal', 'uId', 'uPlain', 'uTile', 'uGain', 'uPlainGain']) u[`${key}A`].value = u[`${key}B`].value;
  put(u, 'B', set);
  u.uBareA.value = first || bare ? 1 : 0;
  u.uWipe.value = 0;
}
