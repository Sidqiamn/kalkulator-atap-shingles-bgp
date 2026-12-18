import { create } from 'zustand';
import { PRODUCTS, colorById, productById } from '../data/products.js';
import { DEFAULT_DIMS } from '../data/roofTypes.js';

const FIRST = PRODUCTS.find((p) => p.id === 'single-layer') ?? PRODUCTS[0];

/** Motif dan warna saat website dibuka, sama dengan yang ada di gambar pembuka. */
export const FIRST_LOOK = { productId: FIRST.id, colorId: FIRST.colors[0].id };

/** Pilihan pengguna untuk model 3D, dipakai bersama oleh halaman pembuka, etalase, dan bagian Rancang. */
export const useRoofStore = create((set, get) => ({
  ...FIRST_LOOK,
  roofType: 'gable',
  dims: DEFAULT_DIMS,
  picked: false, // true setelah pengguna memilih motif dan belum menitipkannya ke kalkulator

  setProduct: (productId, colorId) =>
    set((s) => {
      const product = productById(productId);
      // pertahankan warna yang sama bila produk baru juga memilikinya
      return { productId: product.id, colorId: colorById(product, colorId ?? s.colorId).id, picked: true };
    }),
  setColor: (colorId) => set({ colorId }),
  setRoofType: (roofType) => set({ roofType }),
  setPitch: (pitch) => set((s) => ({ dims: { ...s.dims, pitch } })),

  /**
   * Titipan untuk kalkulator: { productId?, roofType?, pitch? }. Kalkulator punya keadaannya sendiri dan mengambil
   * titipan ini satu kali (src/kalkulator/titipan.js), jadi isian di sana tidak berubah tanpa tombol ditekan.
   */
  titipan: null,
  titipkan: (parts) => set({ titipan: parts, picked: false }),
  /** Untuk tombol "Mulai hitung": motif yang baru dipilih pengguna ikut dititipkan, kalau ada. */
  titipkanPilihan: () => get().picked && get().titipkan({ productId: get().productId }),
}));
