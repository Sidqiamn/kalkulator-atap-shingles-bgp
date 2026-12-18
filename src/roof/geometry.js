// Geometri atap. Semua ukuran dalam meter, sudut dalam derajat.
//
// Setiap bidang disimpan sebagai poligon pada DENAH (proyeksi datar). Luas miringnya dihitung satu kali saja
// di surfaceFrom(): luas datar dibagi cos(kemiringan). Model 3D memakai poligon yang sama, jadi gambar dan
// angka tidak mungkin berbeda.
//
// Sumbu: x = sepanjang bangunan, z = lebar bangunan (z positif = depan), y = tinggi dari puncak dinding.

const rad = (deg) => (deg * Math.PI) / 180;

/** Faktor kemiringan: 1 m² pada denah = berapa m² di permukaan atap. */
export const slopeFactor = (pitchDeg) => 1 / Math.cos(rad(pitchDeg));

/** Jarak datar dari dinding ke bubungan; dasar hubungan tinggi atap dan kemiringan. */
export function runOf(type, { length, width }) {
  if (type === 'shed') return width;
  if (type === 'hip') return Math.min(length, width) / 2;
  return width / 2;
}

export const heightFromPitch = (type, dims) => runOf(type, dims) * Math.tan(rad(dims.pitch));

/** Luas poligon pada denah (rumus tali sepatu). */
export function polygonArea(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, z1] = points[i];
    const [x2, z2] = points[(i + 1) % points.length];
    sum += x1 * z2 - x2 * z1;
  }
  return Math.abs(sum) / 2;
}

// up = arah naik pada denah; wall = satu titik di garis dinding sisi itu (di sana y = 0)
function surfaceFrom({ id, name, polygon, up, wall }, pitch) {
  const planArea = polygonArea(polygon);
  const tan = Math.tan(rad(pitch));
  const heightAt = ([x, z]) => ((x - wall[0]) * up[0] + (z - wall[1]) * up[1]) * tan;
  return { id, name, polygon, up, pitch, planArea, area: planArea * slopeFactor(pitch), vertices: polygon.map((p) => [p[0], heightAt(p), p[1]]) };
}

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const builders = {
  gable({ length, width, pitch, overhang }) {
    const a = length / 2 + overhang;
    const b = width / 2 + overhang;
    return {
      surfaces: [
        surfaceFrom(
          {
            id: 'front',
            name: 'Sisi depan',
            polygon: [
              [-a, b],
              [a, b],
              [a, 0],
              [-a, 0],
            ],
            up: [0, -1],
            wall: [0, width / 2],
          },
          pitch,
        ),
        surfaceFrom(
          {
            id: 'back',
            name: 'Sisi belakang',
            polygon: [
              [a, -b],
              [-a, -b],
              [-a, 0],
              [a, 0],
            ],
            up: [0, 1],
            wall: [0, -width / 2],
          },
          pitch,
        ),
      ],
    };
  },

  hip({ length, width, pitch, overhang }) {
    const a = length / 2 + overhang;
    const b = width / 2 + overhang;
    const rx = Math.max(a - b, 0); // setengah panjang bubungan, searah x bila bangunan lebih panjang
    const rz = Math.max(b - a, 0);
    const named = [
      {
        id: 'front',
        name: 'Sisi depan',
        polygon: [
          [-a, b],
          [a, b],
          [rx, rz],
          [-rx, rz],
        ],
        up: [0, -1],
        wall: [0, width / 2],
      },
      {
        id: 'back',
        name: 'Sisi belakang',
        polygon: [
          [a, -b],
          [-a, -b],
          [-rx, -rz],
          [rx, -rz],
        ],
        up: [0, 1],
        wall: [0, -width / 2],
      },
      {
        id: 'left',
        name: 'Sisi kiri',
        polygon: [
          [-a, -b],
          [-a, b],
          [-rx, rz],
          [-rx, -rz],
        ],
        up: [1, 0],
        wall: [-length / 2, 0],
      },
      {
        id: 'right',
        name: 'Sisi kanan',
        polygon: [
          [a, b],
          [a, -b],
          [rx, -rz],
          [rx, rz],
        ],
        up: [-1, 0],
        wall: [length / 2, 0],
      },
    ];
    return { surfaces: named.map((s) => surfaceFrom({ ...s, polygon: dedupe(s.polygon) }, pitch)) };
  },

  shed({ length, width, pitch, overhang }) {
    const a = length / 2 + overhang;
    const b = width / 2 + overhang;
    return {
      surfaces: [
        surfaceFrom(
          {
            id: 'main',
            name: 'Bidang atap',
            polygon: [
              [-a, b],
              [a, b],
              [a, -b],
              [-a, -b],
            ],
            up: [0, -1],
            wall: [0, width / 2],
          },
          pitch,
        ),
      ],
    };
  },

  // Pelana utama dengan sayap pelana di depan (denah L atau T). Kemiringan kedua bagian sama.
  multi({ length, width, pitch, overhang, wingWidth, wingDepth, wingOffset = 0 }) {
    const a = length / 2 + overhang;
    const b = width / 2 + overhang;
    const h = wingWidth / 2 + overhang; // setengah lebar atap sayap
    const x = wingOffset;
    const end = width / 2 + wingDepth + overhang;
    const peak = width / 2 - wingWidth / 2; // titik bubungan sayap bertemu atap utama
    return {
      surfaces: [
        surfaceFrom(
          {
            id: 'front',
            name: 'Atap utama depan',
            polygon: dedupe([
              [-a, b],
              [x - h, b],
              [x, peak],
              [x + h, b],
              [a, b],
              [a, 0],
              [-a, 0],
            ]),
            up: [0, -1],
            wall: [0, width / 2],
          },
          pitch,
        ),
        surfaceFrom(
          {
            id: 'back',
            name: 'Atap utama belakang',
            polygon: [
              [a, -b],
              [-a, -b],
              [-a, 0],
              [a, 0],
            ],
            up: [0, 1],
            wall: [0, -width / 2],
          },
          pitch,
        ),
        surfaceFrom(
          {
            id: 'wing-left',
            name: 'Sayap kiri',
            polygon: [
              [x, peak],
              [x - h, b],
              [x - h, end],
              [x, end],
            ],
            up: [1, 0],
            wall: [x - wingWidth / 2, 0],
          },
          pitch,
        ),
        surfaceFrom(
          {
            id: 'wing-right',
            name: 'Sayap kanan',
            polygon: [
              [x, end],
              [x + h, end],
              [x + h, b],
              [x, peak],
            ],
            up: [-1, 0],
            wall: [x + wingWidth / 2, 0],
          },
          pitch,
        ),
      ],
    };
  },
};

function dedupe(points) {
  return points.filter((p, i) => {
    const q = points[(i + 1) % points.length];
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-9;
  });
}

/** Bubungan, jurai, dan lembah: sisi yang dipakai bersama dua bidang. */
function sharedEdges(surfaces) {
  const same = (p, q) => distance(p, q) < 1e-6;
  const edges = [];
  surfaces.forEach((s, i) => {
    s.vertices.forEach((p, k) => {
      const q = s.vertices[(k + 1) % s.vertices.length];
      for (const t of surfaces.slice(i + 1)) {
        const shared = t.vertices.some((u, m) => {
          const v = t.vertices[(m + 1) % t.vertices.length];
          return (same(p, u) && same(q, v)) || (same(p, v) && same(q, u));
        });
        if (!shared) continue;
        const level = Math.abs(p[1] - q[1]) < 1e-6;
        // lembah: kedua bidang naik menjauhi garis pertemuannya
        const mid = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2];
        const centre = centroid(s.polygon);
        const away = (centre[0] - mid[0]) * s.up[0] + (centre[1] - mid[1]) * s.up[1] > 0;
        edges.push({ kind: away ? 'valley' : level ? 'ridge' : 'hip', from: p, to: q, length: distance(p, q), surfaces: [s.id, t.id] });
      }
    });
  });
  return edges;
}

function centroid(points) {
  const n = points.length;
  return [points.reduce((t, p) => t + p[0], 0) / n, points.reduce((t, p) => t + p[1], 0) / n];
}

/**
 * Bangun atap lengkap.
 * @param {'gable'|'hip'|'shed'|'multi'} type
 * @param dims { length, width, pitch, overhang, wingWidth?, wingDepth?, wingOffset? }
 */
export function buildRoof(type, dims) {
  if (!builders[type]) throw new Error(`Bentuk atap tidak dikenal: ${type}`);
  const { surfaces } = builders[type](dims);
  const edges = sharedEdges(surfaces);
  const total = (key) => surfaces.reduce((t, s) => t + s[key], 0);
  const sum = (kind) => edges.filter((e) => e.kind === kind).reduce((t, e) => t + e.length, 0);
  return {
    type,
    dims,
    surfaces,
    edges,
    planArea: total('planArea'),
    area: total('area'),
    height: heightFromPitch(type, dims),
    ridgeLength: sum('ridge'),
    hipLength: sum('hip'),
    valleyLength: sum('valley'),
  };
}
