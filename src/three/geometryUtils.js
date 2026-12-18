import * as THREE from 'three';
import { ridgeCaps, surfaceMesh } from './roofGeometry.js';

/** Dari { positions, normals, indices, ... } biasa ke BufferGeometry. */
export function toGeometry({ positions, normals, uvs, indices, groups }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  if (uvs) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (groups) g.setAttribute('aGroup', new THREE.Float32BufferAttribute(groups, 1));
  g.setIndex(indices);
  return g;
}

/**
 * Semua bidang atap menjadi satu geometri. uv = meter di permukaan miring; aSide = 0..1 sepanjang lisplang
 * (urutan memasang); aGroup = nomor bidang untuk sorotan. rise = panjang miring terpanjang.
 */
export function roofSurfaceGeometry(roof, { lift = 0, y = 0 } = {}) {
  const all = { positions: [], normals: [], uvs: [], indices: [], groups: [] };
  const sides = [];
  let rise = 0;
  roof.surfaces.forEach((surface, index) => {
    const mesh = surfaceMesh(surface, 0, lift);
    const base = all.positions.length / 3;
    const u = mesh.uvs.filter((_, i) => i % 2 === 0);
    const [min, max] = [Math.min(...u), Math.max(...u)];
    for (let i = 0; i < mesh.positions.length; i += 3) all.positions.push(mesh.positions[i], mesh.positions[i + 1] + y, mesh.positions[i + 2]);
    all.normals.push(...mesh.normals);
    all.uvs.push(...mesh.uvs);
    for (const value of u) {
      sides.push((value - min) / (max - min || 1));
      all.groups.push(index);
    }
    all.indices.push(...mesh.indices.map((i) => i + base));
    rise = Math.max(rise, ...mesh.uvs.filter((_, i) => i % 2 === 1));
  });
  const geometry = toGeometry(all);
  geometry.setAttribute('aSide', new THREE.Float32BufferAttribute(sides, 1));
  return { geometry, rise };
}

export function ridgeCapGeometry(roof, { y = 0, ...options } = {}) {
  const caps = ridgeCaps(roof, options);
  if (!caps.positions.length) return null;
  for (let i = 1; i < caps.positions.length; i += 3) caps.positions[i] += y;
  return toGeometry(caps);
}
