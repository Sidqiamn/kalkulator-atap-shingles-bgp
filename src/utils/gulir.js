/**
 * Satu pengamat guliran untuk seluruh situs. Bagian yang menggambar 3D berhenti sejenak selama halaman bergerak,
 * dan pekerjaan berat (lihat antrean.js) menunggu sampai halaman diam.
 */
const JEDA = 160; // milidetik tanpa guliran sebelum halaman dianggap diam
const pendengar = new Set();
let terakhir = -Infinity;
let bergerak = false;
let timer;

const kabari = (nilai) => {
  if (bergerak === nilai) return;
  bergerak = nilai;
  pendengar.forEach((fn) => fn());
};
const periksa = () => {
  const sisa = JEDA - (performance.now() - terakhir);
  if (sisa > 0) timer = setTimeout(periksa, sisa);
  else {
    timer = undefined;
    kabari(false);
  }
};
const catat = () => {
  terakhir = performance.now();
  kabari(true);
  timer ??= setTimeout(periksa, JEDA);
};
if (typeof window !== 'undefined') {
  // capture: halaman di dalam bingkai lain bisa saja menggulir elemen, bukan jendela
  for (const nama of ['scroll', 'wheel', 'touchmove']) window.addEventListener(nama, catat, { passive: true, capture: true });
}

const langganan = (fn) => {
  pendengar.add(fn);
  return () => pendengar.delete(fn);
};

export const gulir = { bergerak: () => bergerak, langganan };
