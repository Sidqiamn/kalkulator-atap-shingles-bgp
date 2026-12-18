// Dari hasil buildRoof() ke segitiga siap gambar. Tanpa three.js supaya bisa dipakai juga oleh skrip lain dan diuji.
// Koordinat tekstur (uv) ditulis dalam METER di permukaan miring: u sejajar lisplang, v naik dari lisplang.

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Normal ke luar, arah sepanjang lisplang, dan arah naik satu bidang. */
export function surfaceFrame(surface) {
  const t = (surface.pitch * Math.PI) / 180;
  const [ux, uz] = surface.up;
  return {
    normal: [-ux * Math.sin(t), Math.cos(t), -uz * Math.sin(t)],
    along: [-uz, 0, ux],
    rise: [ux * Math.cos(t), Math.sin(t), uz * Math.cos(t)],
  };
}

// pemotongan telinga: bidang depan atap multi-bidang berbentuk cekung
function triangulate(points) {
  const index = points.map((_, i) => i);
  const area = points.reduce((s, p, i) => {
    const q = points[(i + 1) % points.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0);
  if (area < 0) index.reverse();
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const triangles = [];
  let guard = 0;
  while (index.length > 2 && guard++ < 200) {
    for (let i = 0; i < index.length; i++) {
      const [a, b, c] = [index[(i + index.length - 1) % index.length], index[i], index[(i + 1) % index.length]];
      if (turn(points[a], points[b], points[c]) <= 1e-12) continue;
      const inside = index.some(
        (k) =>
          k !== a && k !== b && k !== c && turn(points[a], points[b], points[k]) >= 0 && turn(points[b], points[c], points[k]) >= 0 && turn(points[c], points[a], points[k]) >= 0,
      );
      if (inside) continue;
      triangles.push(a, b, c);
      index.splice(i, 1);
      break;
    }
  }
  return triangles;
}

/**
 * Permukaan shingles.
 * @param lift jarak permukaan dari badan atap (meter)
 */
export function surfaceMesh(surface, overhang, lift = 0) {
  const { normal, along, rise } = surfaceFrame(surface);
  const eave = Math.min(...surface.vertices.map((v) => dot(v, rise)));
  const uv = surface.vertices.map((v) => [dot(v, along), dot(v, rise) - eave]);
  const positions = surface.vertices.map((v) => add(v, normal, lift));
  let triangles = triangulate(uv);
  // arah putar dilihat dari luar harus berlawanan jarum jam
  const [a, b, c] = triangles.slice(0, 3).map((i) => positions[i]);
  if (dot(cross(sub(b, a), sub(c, a)), normal) < 0) triangles = triangles.reverse();
  return { id: surface.id, positions: positions.flat(), normals: positions.flatMap(() => normal), uvs: uv.flat(), indices: triangles };
}

/** Penutup bubungan dan jurai: potongan terlipat yang saling menumpuk, seperti dipasang di lapangan. */
export function ridgeCaps(roof, { half = 0.14, exposure = 0.145, lift = 0.012, thickness = 0.007 } = {}) {
  const out = { positions: [], normals: [], uvs: [], indices: [] };
  const byId = Object.fromEntries(roof.surfaces.map((s) => [s.id, s]));
  const quad = (p, n, uv) => {
    const base = out.positions.length / 3;
    const face = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    const order = dot(face, n) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (let i = 0; i < 4; i++) {
      out.positions.push(...p[i]);
      out.normals.push(...n);
      out.uvs.push(...uv[i]);
    }
    out.indices.push(...order.map((k) => base + k));
  };
  roof.edges.forEach((edge, e) => {
    if (edge.kind === 'valley') return;
    const [low, high] = edge.from[1] <= edge.to[1] ? [edge.from, edge.to] : [edge.to, edge.from];
    const dir = norm(sub(high, low));
    const count = Math.max(1, Math.round(edge.length / exposure));
    const step = edge.length / count;
    const sides = edge.surfaces.map((id) => {
      const { normal } = surfaceFrame(byId[id]);
      let down = norm(cross(normal, dir));
      // menjauhi garis puncak, yaitu turun
      if (down[1] > 0) down = down.map((v) => -v);
      return { normal, down };
    });
    const ridgeUp = norm(add(sides[0].normal, sides[1].normal));
    for (let i = 0; i < count; i++) {
      const start = add(low, dir, i * step);
      const long = Math.min(step * 1.9, edge.length - i * step);
      const end = add(start, dir, long);
      const shift = (i * 0.37 + e * 0.21) % 1;
      for (const { normal, down } of sides) {
        const top = (p, raise) => add(p, ridgeUp, lift + raise);
        const edgePoint = (p, raise) => add(add(p, down, half), normal, lift * 0.55 + raise);
        const a = top(start, thickness); // ujung depan sedikit terangkat di atas potongan sebelumnya
        const b = edgePoint(start, thickness);
        const c = edgePoint(end, 0);
        const d = top(end, 0);
        const soft = norm(add(normal, ridgeUp, 0.35));
        const base = out.positions.length / 3;
        quad([a, b, c, d], normal, [
          [shift, 0],
          [shift + half, 0],
          [shift + half, long],
          [shift, long],
        ]);
        // puncak dibuat agak membulat lewat normalnya
        for (const k of [0, 3]) out.normals.splice((base + k) * 3, 3, ...soft);
        // tebal di ujung depan dan sisi bawah
        quad(
          [a, b, add(b, normal, -thickness * 1.4), add(a, ridgeUp, -thickness * 1.4)],
          dir.map((v) => -v),
          [
            [0, 0],
            [half, 0],
            [half, 0.01],
            [0, 0.01],
          ],
        );
        quad([b, c, add(c, normal, -thickness), add(b, normal, -thickness * 1.4)], down, [
          [0, 0],
          [long, 0],
          [long, 0.01],
          [0, 0.01],
        ]);
      }
    }
  });
  return out;
}
