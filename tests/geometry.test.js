import { describe, expect, it } from 'vitest';
import { buildRoof, heightFromPitch, polygonArea, slopeFactor } from '../src/roof/geometry.js';
import { ROOF_TYPES } from '../src/data/roofTypes.js';

const dims = { length: 12, width: 8, pitch: 30, overhang: 0.6, wingWidth: 5, wingDepth: 3, wingOffset: 2.2 };

// luas sebenarnya di ruang 3D, dihitung dengan cara lain (perkalian silang) sebagai pembanding
function area3D(vertices) {
  const sum = [0, 0, 0];
  for (let i = 1; i < vertices.length - 1; i++) {
    const a = vertices[i].map((v, k) => v - vertices[0][k]);
    const b = vertices[i + 1].map((v, k) => v - vertices[0][k]);
    sum[0] += a[1] * b[2] - a[2] * b[1];
    sum[1] += a[2] * b[0] - a[0] * b[2];
    sum[2] += a[0] * b[1] - a[1] * b[0];
  }
  return Math.hypot(...sum) / 2;
}

describe('luas atap', () => {
  it('pelana: dua sisi (panjang + 2 overstek) x sisi miring', () => {
    const roof = buildRoof('gable', dims);
    const slope = (4 + 0.6) / Math.cos(Math.PI / 6);
    expect(roof.surfaces).toHaveLength(2);
    expect(roof.area).toBeCloseTo(2 * 13.2 * slope, 9);
    expect(roof.area).toBeCloseTo(140.2266, 3);
  });

  it('limas: luas denah dibagi cos kemiringan, trapesium di sisi panjang dan segitiga di sisi pendek', () => {
    const roof = buildRoof('hip', dims);
    const byId = Object.fromEntries(roof.surfaces.map((s) => [s.id, s]));
    expect(roof.area).toBeCloseTo((13.2 * 9.2) / Math.cos(Math.PI / 6), 9);
    expect(byId.front.polygon).toHaveLength(4);
    expect(byId.left.polygon).toHaveLength(3);
    expect(byId.left.planArea).toBeCloseTo((9.2 * 4.6) / 2, 9);
    expect(byId.front.planArea).toBeCloseTo(((13.2 + 4) / 2) * 4.6, 9);
  });

  it('limas bujur sangkar menjadi piramida, dan arah panjang boleh tertukar', () => {
    const square = buildRoof('hip', { ...dims, length: 8, width: 8 });
    expect(square.surfaces.every((s) => s.polygon.length === 3)).toBe(true);
    expect(square.ridgeLength).toBe(0);
    expect(buildRoof('hip', { ...dims, length: 8, width: 12 }).area).toBeCloseTo(buildRoof('hip', dims).area, 9);
  });

  it('sandar: satu bidang', () => {
    expect(buildRoof('shed', dims).area).toBeCloseTo((13.2 * 9.2) / Math.cos(Math.PI / 6), 9);
  });

  it('multi-bidang: jumlah empat bidang sama dengan luas gabungan denah dibagi cos', () => {
    const roof = buildRoof('multi', dims);
    const union = 13.2 * 9.2 + (5 + 1.2) * 3; // sayap menambah lebar atapnya x panjang yang menonjol
    expect(roof.surfaces).toHaveLength(4);
    expect(roof.planArea).toBeCloseTo(union, 9);
    expect(roof.area).toBeCloseTo(union / Math.cos(Math.PI / 6), 9);
    expect(roof.valleyLength).toBeGreaterThan(0);
  });

  it.each(ROOF_TYPES.map((t) => t.id))('%s: koreksi kemiringan cocok dengan luas poligon 3D-nya (tidak dihitung dua kali)', (type) => {
    for (const pitch of [5, 14, 30, 45, 60, 85]) {
      for (const s of buildRoof(type, { ...dims, pitch }).surfaces) {
        expect(s.area).toBeCloseTo(area3D(s.vertices), 6);
        expect(s.area / s.planArea).toBeCloseTo(slopeFactor(pitch), 9);
      }
    }
  });

  it.each(ROOF_TYPES.map((t) => t.id))('%s: setiap bidang rata dan sisi yang bertemu setinggi sama', (type) => {
    const roof = buildRoof(type, dims);
    for (const s of roof.surfaces) expect(polygonArea(s.polygon)).toBeGreaterThan(0);
    const points = roof.surfaces.flatMap((s) => s.vertices);
    for (const p of points) for (const q of points) if (Math.hypot(p[0] - q[0], p[2] - q[2]) < 1e-6) expect(p[1]).toBeCloseTo(q[1], 9);
  });
});

describe('bubungan, jurai, lembah', () => {
  it('pelana hanya punya bubungan sepanjang atap', () => {
    const roof = buildRoof('gable', dims);
    expect(roof.ridgeLength).toBeCloseTo(13.2, 9);
    expect(roof.hipLength + roof.valleyLength).toBe(0);
  });
  it('limas punya empat jurai', () => {
    const roof = buildRoof('hip', dims);
    expect(roof.edges.filter((e) => e.kind === 'hip')).toHaveLength(4);
    expect(roof.ridgeLength).toBeCloseTo(4, 9);
    expect(roof.hipLength).toBeCloseTo(4 * Math.hypot(4.6, 4.6, 4.6 * Math.tan(Math.PI / 6)), 9);
  });
  it('multi-bidang punya dua lembah', () => {
    const kinds = buildRoof('multi', dims).edges.map((e) => e.kind);
    expect(kinds.filter((k) => k === 'valley')).toHaveLength(2);
    expect(kinds.filter((k) => k === 'ridge')).toHaveLength(2);
  });
});

describe('tinggi dan kemiringan', () => {
  it('pelana lebar 8 m, 45 derajat = tinggi 4 m', () => {
    expect(heightFromPitch('gable', { ...dims, pitch: 45 })).toBeCloseTo(4, 9);
  });
});
