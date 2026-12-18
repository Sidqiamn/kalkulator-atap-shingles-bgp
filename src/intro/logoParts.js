// Logo dipecah menjadi bagian yang bergerak sendiri-sendiri. Semua bentuknya diambil dari wordmark.js, jadi begitu
// animasinya selesai yang terlihat persis logo aslinya.
import { WORDMARK } from '../components/layout/wordmark.js';

const subpaths = (d) => d.match(/M[^M]+/g);
const letters = subpaths(WORDMARK.letters);
const [ridge, dot] = subpaths(WORDMARK.accents);
const points = (d) =>
  d
    .match(/-?[\d.]+/g)
    .map(Number)
    .reduce((list, v, i) => (i % 2 ? (list.at(-1).push(v), list) : [...list, [v]]), []);

export const VIEW = (() => {
  const [x, y, w, h] = WORDMARK.viewBox.split(' ').map(Number);
  return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
})();

/** Dua kaki huruf A. */
export const LEGS = letters.slice(0, 2).join('');
/** "tap Shingles" tanpa huruf A. */
export const NAME = letters.slice(2).join('');
/** "GNET" di kiri huruf A. */
export const PREFIX = WORDMARK.prefix;
export const RIDGE = ridge;
export const DOT = dot;
export const LOGO = { prefix: WORDMARK.prefix, letters: WORDMARK.letters, accents: WORDMARK.accents };

const [apex, right, left] = points(ridge);
/** Segitiga bubungan: puncak, sudut kanan, sudut kiri. Sama sisi, jadi semua garis di animasi ini bersudut 60°. */
export const ROOF = { apex, left, right, width: right[0] - left[0], height: left[1] - apex[1], cx: apex[0] };
export const DOT_CENTRE = (() => {
  const p = points(dot);
  return [p.reduce((t, q) => t + q[0], 0) / p.length, p.reduce((t, q) => t + q[1], 0) / p.length];
})();

/**
 * Bubungan sebagai susunan lembar kecil, dari talang (baris 0) ke puncak, kiri ke kanan.
 * hinge = titik engsel tempat lembarnya dibuka.
 */
export const TILES = (() => {
  const n = 5;
  const a = ROOF.width / n;
  const h = ROOF.height / n;
  const tiles = [];
  for (let row = 0; row < n; row++) {
    const x0 = left[0] + (row * a) / 2;
    const below = left[1] - row * h;
    const above = below - h;
    for (let k = 0; k < (n - row) * 2 - 1; k++) {
      const x = x0 + (k * a) / 2;
      const up = k % 2 === 0;
      tiles.push({
        row,
        order: k,
        up,
        points: up
          ? [
              [x, below],
              [x + a, below],
              [x + a / 2, above],
            ]
          : [
              [x, above],
              [x + a, above],
              [x + a / 2, below],
            ],
        hinge: [x + a / 2, below],
      });
    }
  }
  return tiles;
})();

export const toPoints = (list) => list.map((p) => p.map((v) => +v.toFixed(3)).join(',')).join(' ');
