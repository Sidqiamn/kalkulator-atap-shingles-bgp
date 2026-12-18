import { describe, expect, it } from 'vitest';
import { buildRoof } from '../src/roof/geometry.js';
import { ridgeCaps, surfaceMesh } from '../src/three/roofGeometry.js';

const dims = { length: 13, width: 8, pitch: 35, overhang: 0.5, wingWidth: 5.2, wingDepth: 3.2, wingOffset: 2.6 };
const meshArea = ({ positions, indices }) => {
  const p = (i) => positions.slice(i * 3, i * 3 + 3);
  let total = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [p(indices[i]), p(indices[i + 1]), p(indices[i + 2])];
    const u = b.map((v, k) => v - a[k]);
    const w = c.map((v, k) => v - a[k]);
    total += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
  }
  return total;
};

describe('model 3D memakai luas bidang yang sebenarnya', () => {
  it.each(['gable', 'hip', 'shed', 'multi'])('%s', (type) => {
    const roof = buildRoof(type, dims);
    for (const s of roof.surfaces) {
      const mesh = surfaceMesh(s, dims.overhang, 0.02);
      expect(meshArea(mesh)).toBeCloseTo(s.area, 6);
      expect(Math.min(...mesh.uvs.filter((_, i) => i % 2))).toBeCloseTo(0, 9);
    }
    const caps = ridgeCaps(roof);
    expect(caps.positions.length / 3).toBe(caps.uvs.length / 2);
    expect(caps.indices.length > 0).toBe(type !== 'shed');
    expect(caps.positions.every(Number.isFinite)).toBe(true);
  });
});
