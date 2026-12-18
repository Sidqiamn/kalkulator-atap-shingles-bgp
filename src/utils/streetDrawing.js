// Gambar garis deretan rumah untuk kaki halaman. Setiap rumah memakai salah satu bentuk atap yang ada di kalkulator.
// Mengembalikan daftar jalur SVG; garis tanah berada di y = 0 dan ke atas bernilai negatif.

const n = (v) => Number(v.toFixed(1));
const line = (...points) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`;
const box = (x, y, w, h) => `M${n(x)} ${n(y)}h${n(w)}v${n(-h)}h${n(-w)}z`;

/** Baris shingles berselang di dalam trapesium atap. left(y) dan right(y) memberi tepinya. */
function courses(y0, y1, left, right, row = 13, tab = 22) {
  const out = [];
  let k = 0;
  for (let y = y0 - row; y > y1 + 3; y -= row, k++) {
    out.push(line([left(y), y], [right(y), y]));
    const below = y + row;
    for (let x = Math.ceil(left(below) / tab) * tab + (k % 2 ? tab / 2 : 0); x < right(below) - 4; x += tab)
      if (x > left(below) + 5 && x > left(y) + 3 && x < right(y) - 3) out.push(line([x, y], [x, below]));
  }
  return out;
}

function windows(x, w, count, y = -34, size = [34, 38]) {
  const gap = w / count;
  return Array.from({ length: count }, (_, i) => {
    const cx = x + gap * (i + 0.5);
    const [ww, hh] = size;
    return box(cx - ww / 2, y, ww, hh) + line([cx, y], [cx, y - hh]);
  });
}

const door = (x) => `${box(x, 0, 30, 66)}${line([x + 24, -30], [x + 24, -38])}`;

const houses = {
  /** Pelana dilihat dari sisi panjang: atapnya jajar genjang penuh baris shingles. */
  gable(x, w) {
    const [e, r] = [-96, -178];
    return [
      box(x + 14, 0, w - 28, 96),
      line([x, e], [x + w, e], [x + w - 12, r], [x + 12, r], [x, e]),
      ...courses(
        e,
        r,
        (y) => x + ((y - e) / (r - e)) * 12,
        (y) => x + w - ((y - e) / (r - e)) * 12,
      ),
      door(x + w * 0.42),
      ...windows(x + 20, w * 0.36, 1),
      ...windows(x + w * 0.56, w * 0.4, 2),
    ];
  },
  /** Pelana dari muka, dengan dinding segitiga. */
  front(x, w) {
    const mid = x + w / 2;
    const [e, r] = [-92, -190];
    return [
      line([x + 12, 0], [x + 12, e - 8]),
      line([x + w - 12, 0], [x + w - 12, e - 8]),
      line([x, e + 4], [mid, r], [x + w, e + 4]),
      line([x + 5, e + 15], [mid, r + 13], [x + w - 5, e + 15]),
      box(mid - w * 0.28, -14, w * 0.56, 66),
      line([mid, -14], [mid, -80]),
      line([mid - w * 0.14, -14], [mid - w * 0.14, -80]),
      line([mid + w * 0.14, -14], [mid + w * 0.14, -80]),
      line([mid - 20, -112], [mid - 20, -136], [mid, -154], [mid + 20, -136], [mid + 20, -112], [mid - 20, -112]),
    ];
  },
  hip(x, w) {
    const [e, r] = [-94, -166];
    const run = 74;
    return [
      box(x + 14, 0, w - 28, 94),
      line([x, e], [x + w, e], [x + w - run, r], [x + run, r], [x, e]),
      ...courses(
        e,
        r,
        (y) => x + ((y - e) / (r - e)) * run,
        (y) => x + w - ((y - e) / (r - e)) * run,
      ),
      door(x + w * 0.2),
      ...windows(x + w * 0.34, w * 0.6, 3),
    ];
  },
  shed(x, w) {
    return [
      line([x + 10, 0], [x + 10, -86]),
      line([x + w - 14, 0], [x + w - 14, -140]),
      line([x - 4, -80], [x + w, -146], [x + w, -156], [x - 4, -90], [x - 4, -80]),
      box(x + 28, -12, w * 0.42, 58),
      line([x + 28 + w * 0.14, -12], [x + 28 + w * 0.14, -70]),
      line([x + 28 + w * 0.28, -12], [x + 28 + w * 0.28, -70]),
      door(x + w * 0.66),
    ];
  },
};

const tree = (x, h, r) => {
  const lobes = 9;
  let d = '';
  for (let i = 0; i <= lobes; i++) {
    const a = (i / lobes) * Math.PI * 2 - Math.PI / 2;
    const p = [x + Math.cos(a) * r, -h + Math.sin(a) * r * 0.86];
    d += i ? `A${n(r * 0.36)} ${n(r * 0.36)} 0 0 1 ${n(p[0])} ${n(p[1])}` : `M${n(p[0])} ${n(p[1])}`;
  }
  return [
    d,
    line([x - 2, 0], [x - 2, -h + r * 0.4]),
    line([x + 3, 0], [x + 3, -h + r * 0.4]),
    line([x, -h + r * 0.62], [x + r * 0.4, -h + r * 0.1]),
    line([x, -h + r * 0.7], [x - r * 0.36, -h + r * 0.2]),
  ];
};

const palm = (x, h) => [
  `M${x - 4} 0Q${x - 2} ${n(-h * 0.5)} ${x + 5} ${-h}`,
  `M${x + 4} 0Q${x + 4} ${n(-h * 0.5)} ${x + 9} ${-h}`,
  ...[-160, -128, -96, -62, -30, 4].map((a, i) => {
    const t = (a * Math.PI) / 180;
    const [ex, ey] = [x + 7 + Math.cos(t) * 50, -h + Math.sin(t) * 30 + 26];
    return `M${x + 7} ${-h}Q${n(x + 7 + Math.cos(t) * 34)} ${n(-h + Math.sin(t) * 46 - (i % 2 ? 2 : 6))} ${n(ex)} ${n(ey)}`;
  }),
];

/** @returns { width, height, paths } */
export function streetDrawing() {
  const paths = [
    ...tree(40, 112, 46),
    ...houses.gable(96, 330),
    ...palm(462, 206),
    ...houses.front(500, 210),
    ...tree(756, 96, 38),
    ...houses.hip(800, 350),
    ...tree(1196, 128, 50),
    ...houses.shed(1256, 226),
    ...palm(1520, 188),
    ...houses.front(1556, 190),
    ...houses.gable(1772, 300),
    ...tree(2118, 118, 46),
    line([0, 0], [2180, 0]),
  ];
  return { width: 2180, height: 240, paths };
}
