import { ROOF_TILE } from '../data/textures.js';

// Contoh motif dan warna untuk tombol pilihan. Gambarnya sudah berwarna akhir, jadi tidak perlu filter CSS.
const url = (file) => `url("${import.meta.env.BASE_URL}textures/contoh/${file}.webp")`;
const rem = (px) => `${px / 16}rem`; // ikut skala situs (lihat styles/index.css)

/** Atap terpasang sebagai latar CSS. scale = berapa piksel untuk satu meter pada skala 100%. */
export function roofBackground(productId, colorId, scale = 150) {
  const { width, height } = ROOF_TILE[productId];
  return { backgroundImage: url(`${productId}-${colorId}`), backgroundSize: `${rem(width * scale)} ${rem(height * scale)}`, backgroundPosition: '50% 100%' };
}

/** Butiran polos satu warna, untuk contoh warna. */
export const grainBackground = (productId, colorId, size = 120) => ({ backgroundImage: url(`${productId}-${colorId}-butir`), backgroundSize: `${rem(size)} auto` });
