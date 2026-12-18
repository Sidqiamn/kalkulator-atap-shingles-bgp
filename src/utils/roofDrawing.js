// Gambar rumah miring (isometris) dari geometri yang sama dengan kalkulator. Dipakai untuk ikon bentuk atap,
// tampilan tanpa WebGL, daftar hitungan tersimpan, dan laporan PDF.
import { surfaceFrame } from '../three/roofGeometry.js';

const RAD = Math.PI / 180;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(Math.min(255, Math.max(0, v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// garis-garis baris shingles: potongan garis mendatar di dalam poligon bidang
function courseLines(surface, gap) {
  const { along, rise } = surfaceFrame(surface);
  const pts = surface.vertices.map((v) => ({ u: dot(v, along), v: dot(v, rise), p: v }));
  const low = Math.min(...pts.map((p) => p.v));
  const high = Math.max(...pts.map((p) => p.v));
  const lines = [];
  for (let level = low + gap; level < high - gap * 0.3; level += gap) {
    const hits = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      if ((a.v - level) * (b.v - level) >= 0) return;
      const t = (level - a.v) / (b.v - a.v);
      hits.push({ u: a.u + (b.u - a.u) * t, p: a.p.map((c, k) => c + (b.p[k] - c) * t) });
    });
    hits.sort((m, n) => m.u - n.u);
    for (let i = 0; i + 1 < hits.length; i += 2) lines.push([hits[i].p, hits[i + 1].p]);
  }
  return lines;
}

/**
 * @returns { shapes: [{ points, fill, stroke, id }], lines: [[a, b]], box: [x, y, w, h] } dalam satuan meter
 */
export function drawHouse(roof, { color = '#4b587d', yaw = -34, tilt = 20, wallHeight = 3, rows = 9, wall = '#ffffff' } = {}) {
  const { type, dims, surfaces } = roof;
  const [sy, cy, st, ct] = [Math.sin(yaw * RAD), Math.cos(yaw * RAD), Math.sin(tilt * RAD), Math.cos(tilt * RAD)];
  const view = [sy * ct, st, cy * ct];
  const light = [-0.62, 0.62, 0.48];
  const project = ([x, y, z]) => [x * cy - z * sy, -(y * ct - (x * sy + z * cy) * st)];
  const depth = (points) => points.reduce((t, p) => t + dot(p, view), 0) / points.length;
  const lift = (p) => [p[0], p[1] + wallHeight, p[2]];
  const l = dims.length / 2;
  const w = dims.width / 2;
  const tan = Math.tan(dims.pitch * RAD);
  const gable = type === 'gable' || type === 'multi';
  const shedTop = dims.width * tan;

  const walls = [
    {
      n: [0, 0, 1],
      p: [
        [-l, 0, w],
        [l, 0, w],
        [l, wallHeight, w],
        [-l, wallHeight, w],
      ],
    },
    { n: [-1, 0, 0], p: [[-l, 0, -w], [-l, 0, w], [-l, wallHeight, w], ...(gable ? [[-l, wallHeight + w * tan, 0]] : []), [-l, wallHeight + (type === 'shed' ? shedTop : 0), -w]] },
    { n: [1, 0, 0], p: [[l, 0, w], [l, 0, -w], [l, wallHeight + (type === 'shed' ? shedTop : 0), -w], ...(gable ? [[l, wallHeight + w * tan, 0]] : []), [l, wallHeight, w]] },
  ];
  const wing = [];
  if (type === 'multi') {
    const h = dims.wingWidth / 2;
    const x = dims.wingOffset;
    const e = w + dims.wingDepth;
    wing.push(
      {
        n: [0, 0, 1],
        p: [
          [x - h, 0, e],
          [x + h, 0, e],
          [x + h, wallHeight, e],
          [x, wallHeight + h * tan, e],
          [x - h, wallHeight, e],
        ],
      },
      {
        n: [-1, 0, 0],
        p: [
          [x - h, 0, w],
          [x - h, 0, e],
          [x - h, wallHeight, e],
          [x - h, wallHeight, w],
        ],
      },
      {
        n: [1, 0, 0],
        p: [
          [x + h, 0, e],
          [x + h, 0, w],
          [x + h, wallHeight, w],
          [x + h, wallHeight, e],
        ],
      },
    );
  }

  const shapes = [];
  const lines = [];
  const pushWalls = (list) =>
    list
      .filter((s) => dot(s.n, view) > 0.01)
      .forEach((s) => shapes.push({ kind: 'wall', points: s.p.map(project), fill: shade(wall, 0.74 + 0.26 * Math.max(0, dot(s.n, light))) }));
  const pushRoof = (list) =>
    list
      .map((s) => ({ s, f: surfaceFrame(s), d: depth(s.vertices) }))
      .sort((a, b) => a.d - b.d)
      .forEach(({ s, f }) => {
        if (dot(f.normal, view) < 0.07) return;
        const k = 0.72 + 0.62 * Math.max(0, dot(f.normal, light));
        shapes.push({
          kind: 'roof',
          id: s.id,
          points: s.vertices.map(lift).map(project),
          fill: shade(color, k),
          lines: courseLines(s, s.area ? Math.max(0.28, roof.height / Math.sin(s.pitch * RAD) / rows) : 0.4).map((seg) => seg.map(lift).map(project)),
          ink: shade(color, k * 0.62),
        });
      });

  // bangunan utama dulu, lalu sayapnya yang berada di depan
  pushWalls(walls);
  pushRoof(surfaces.filter((s) => !s.id.startsWith('wing')));
  pushWalls(wing);
  pushRoof(surfaces.filter((s) => s.id.startsWith('wing')));

  const all = shapes.flatMap((s) => s.points);
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const pad = 0.35;
  const box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + pad * 2, Math.max(...ys) - Math.min(...ys) + pad * 2];
  return { shapes, lines, box };
}
