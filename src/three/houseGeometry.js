// Badan rumah untuk bagian Rancang: dinding, bukaan, lisplang, dan plafon mengikuti ukuran atapnya.
// Hanya angka dan daftar segitiga, tanpa three.js. Sumbu sama dengan roof/geometry.js, tanah di y = 0.
import { slopeFactor } from '../roof/geometry.js';
import { surfaceMesh } from './roofGeometry.js';

export const WALL_HEIGHT = 3;
export const ROOF_LIFT = 0.13; // tebal rangka dan penutup atap di atas garis dinding

const bucket = () => ({ positions: [], normals: [], uvs: [], groups: [], indices: [] });

const CORNERS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

function face(out, points, normal, group = 0) {
  const base = out.positions.length / 3;
  for (const [i, p] of points.entries()) {
    out.uvs.push(...(CORNERS[i] ?? CORNERS[3])); // dipakai kaca jendela
    out.positions.push(...p);
    out.normals.push(...normal);
    out.groups.push(group);
  }
  // kipas segitiga; urutannya disesuaikan supaya menghadap ke arah normal
  const [a, b, c] = points;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const flip = n[0] * normal[0] + n[1] * normal[1] + n[2] * normal[2] < 0;
  for (let i = 1; i < points.length - 1; i++) out.indices.push(base, base + (flip ? i + 1 : i), base + (flip ? i : i + 1));
}

/** Balok yang menempel di dinding. at = posisi di sepanjang dinding, out = menonjol keluar (meter). */
function block(bucketOut, wall, at, width, y0, y1, out0, out1) {
  const { a, dir, n } = wall;
  const p = (s, y, o) => [a[0] + dir[0] * s + n[0] * o, y, a[1] + dir[1] * s + n[1] * o];
  const [s0, s1] = [at - width / 2, at + width / 2];
  face(bucketOut, [p(s0, y0, out1), p(s1, y0, out1), p(s1, y1, out1), p(s0, y1, out1)], [n[0], 0, n[1]]);
  face(bucketOut, [p(s0, y0, out0), p(s0, y0, out1), p(s0, y1, out1), p(s0, y1, out0)], [-dir[0], 0, -dir[1]]);
  face(bucketOut, [p(s1, y0, out0), p(s1, y0, out1), p(s1, y1, out1), p(s1, y1, out0)], [dir[0], 0, dir[1]]);
  face(bucketOut, [p(s0, y1, out0), p(s1, y1, out0), p(s1, y1, out1), p(s0, y1, out1)], [0, 1, 0]);
  if (y0 > 0.05) face(bucketOut, [p(s0, y0, out0), p(s1, y0, out0), p(s1, y0, out1), p(s0, y0, out1)], [0, -1, 0]);
}

/** Daftar dinding: dari a ke b dilihat dari luar (kiri ke kanan), dengan bentuk tepi atasnya. group dipakai untuk sorotan. */
function wallsOf(type, dims) {
  const l = dims.length / 2;
  const w = dims.width / 2;
  const tan = Math.tan((dims.pitch * Math.PI) / 180);
  const flat = [
    [0, 0],
    [1, 0],
  ];
  const side =
    type === 'gable' || type === 'multi'
      ? [
          [0, 0],
          [0.5, w * tan],
          [1, 0],
        ]
      : null;
  const shedTop = dims.width * tan;
  const walls = [
    { id: 'front', a: [-l, w], b: [l, w], n: [0, 1], top: flat, group: 0 },
    {
      id: 'back',
      a: [l, -w],
      b: [-l, -w],
      n: [0, -1],
      top:
        type === 'shed'
          ? [
              [0, shedTop],
              [1, shedTop],
            ]
          : flat,
      group: 0,
    },
    {
      id: 'right',
      a: [l, w],
      b: [l, -w],
      n: [1, 0],
      top:
        side ??
        (type === 'shed'
          ? [
              [0, 0],
              [1, shedTop],
            ]
          : flat),
      group: 1,
    },
    {
      id: 'left',
      a: [-l, -w],
      b: [-l, w],
      n: [-1, 0],
      top:
        side ??
        (type === 'shed'
          ? [
              [0, shedTop],
              [1, 0],
            ]
          : flat),
      group: 1,
    },
  ];
  if (type === 'multi') {
    const h = dims.wingWidth / 2;
    const x = dims.wingOffset ?? 0;
    const end = w + dims.wingDepth;
    walls.push(
      {
        id: 'wing-front',
        a: [x - h, end],
        b: [x + h, end],
        n: [0, 1],
        top: [
          [0, 0],
          [0.5, h * tan],
          [1, 0],
        ],
        group: 2,
      },
      { id: 'wing-left', a: [x - h, w], b: [x - h, end], n: [-1, 0], top: flat, group: 3 },
      { id: 'wing-right', a: [x + h, end], b: [x + h, w], n: [1, 0], top: flat, group: 3 },
    );
  }
  return walls.map((wall) => {
    const length = Math.hypot(wall.b[0] - wall.a[0], wall.b[1] - wall.a[1]);
    return { ...wall, length, dir: [(wall.b[0] - wall.a[0]) / length, (wall.b[1] - wall.a[1]) / length] };
  });
}

function openings(wall, dims, type, out) {
  const { length } = wall;
  const window = (at, width, y0 = 0.95, y1 = 2.35) => {
    block(out.trim, wall, at, width + 0.16, y0 - 0.08, y1 + 0.08, 0, 0.05);
    block(out.glass, wall, at, width, y0, y1, 0.05, 0.06);
    const panes = Math.max(1, Math.round(width / 0.95));
    for (let i = 1; i < panes; i++) block(out.trim, wall, at - width / 2 + (width * i) / panes, 0.06, y0, y1, 0.05, 0.085);
  };
  if (length < 2.2) return;
  if (wall.id === 'wing-front') {
    window(length / 2, Math.min(length - 1.1, 4.2), 0.24, 2.5);
    return;
  }
  // bagian dinding depan yang tertutup sayap dilewati
  const blocked =
    wall.id === 'front' && type === 'multi' ? [dims.wingOffset - dims.wingWidth / 2 - 0.5 + length / 2, dims.wingOffset + dims.wingWidth / 2 + 0.5 + length / 2] : null;
  const count = Math.max(1, Math.min(14, Math.round((length - 0.8) / 2.9)));
  const pitch = length / count;
  const width = Math.min(wall.group === 1 ? 1.5 : 1.8, pitch - 0.9);
  if (width < 0.5) return;
  const door = wall.id === 'front' && count > 1 ? Math.max(0, Math.round(count * 0.3) - (count > 3 ? 0 : 1)) : -1;
  for (let i = 0; i < count; i++) {
    const at = pitch * (i + 0.5);
    if (blocked && at + width / 2 > blocked[0] && at - width / 2 < blocked[1]) continue;
    if (i === door) {
      block(out.trim, wall, at, 1.2, 0, 2.43, 0, 0.05);
      block(out.wood, wall, at, 1.02, 0.02, 2.34, 0.05, 0.075);
      block(out.trim, wall, at + 0.36, 0.05, 0.8, 1.45, 0.075, 0.12);
    } else window(at, width);
  }
}

/** Semua bagian rumah kecuali penutup atap. */
export function buildHouse(roof, wallHeight = WALL_HEIGHT) {
  const { type, dims, surfaces, edges } = roof;
  const out = { walls: bucket(), trim: bucket(), glass: bucket(), wood: bucket(), eaves: bucket(), base: bucket() };

  for (const wall of wallsOf(type, dims)) {
    const at = (t, y) => [wall.a[0] + wall.dir[0] * t * wall.length, y, wall.a[1] + wall.dir[1] * t * wall.length];
    face(out.walls, [at(0, 0), at(1, 0), ...wall.top.toReversed().map(([t, h]) => at(t, wallHeight + h))], [wall.n[0], 0, wall.n[1]], wall.group);
    if (wallHeight >= 2.6) openings(wall, dims, type, out);
    block(out.base, wall, wall.length / 2, wall.length + 0.12, 0, 0.18, 0, 0.06);
  }

  // lisplang di semua tepi bebas, plafon di bawah atap
  const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6;
  const shared = (p, q) => edges.some((e) => (same(e.from, p) && same(e.to, q)) || (same(e.from, q) && same(e.to, p)));
  const thick = 0.17 * Math.min(slopeFactor(dims.pitch), 2.2);
  const top = wallHeight + ROOF_LIFT;
  for (const s of surfaces) {
    const n = s.vertices.length;
    const centre = [0, 2].map((k) => s.vertices.reduce((t, v) => t + v[k], 0) / n);
    s.vertices.forEach((p, i) => {
      const q = s.vertices[(i + 1) % n];
      if (shared(p, q)) return;
      const d = [q[2] - p[2], -(q[0] - p[0])];
      const size = Math.hypot(...d) || 1;
      const away = (p[0] + q[0] - 2 * centre[0]) * d[0] + (p[2] + q[2] - 2 * centre[1]) * d[1] > 0 ? 1 : -1;
      face(
        out.eaves,
        [
          [p[0], p[1] + top - 0.006, p[2]],
          [q[0], q[1] + top - 0.006, q[2]],
          [q[0], q[1] + top - thick, q[2]],
          [p[0], p[1] + top - thick, p[2]],
        ],
        [(away * d[0]) / size, 0, (away * d[1]) / size],
      );
    });
    const under = surfaceMesh(s, 0, 0);
    const base = out.eaves.positions.length / 3;
    for (let i = 0; i < under.positions.length; i += 3) {
      out.eaves.positions.push(under.positions[i], under.positions[i + 1] + top - thick + 0.004, under.positions[i + 2]);
      out.eaves.normals.push(-under.normals[i], -under.normals[i + 1], -under.normals[i + 2]);
      out.eaves.groups.push(0);
      out.eaves.uvs.push(0, 0);
    }
    for (let i = 0; i < under.indices.length; i += 3) out.eaves.indices.push(base + under.indices[i], base + under.indices[i + 2], base + under.indices[i + 1]);
  }
  return out;
}

/** Kotak pembatas untuk mengatur kamera dan lampu. */
export function sceneBounds(roof, wallHeight = WALL_HEIGHT) {
  const points = roof.surfaces.flatMap((s) => s.vertices);
  const range = (k) => [Math.min(...points.map((p) => p[k])), Math.max(...points.map((p) => p[k]))];
  const [x, , z] = [range(0), 0, range(2)];
  const height = wallHeight + roof.height + ROOF_LIFT;
  const size = [x[1] - x[0], height, z[1] - z[0]];
  // half: setengah diagonal denah dan setengah tinggi, dipakai mengatur jarak kamera
  return { size, height, half: [Math.hypot(size[0], size[2]) / 2, height / 2], center: [(x[0] + x[1]) / 2, height * 0.46, (z[0] + z[1]) / 2], radius: Math.hypot(...size) / 2 };
}
