// =====================================================================
//  PENGATURAN KALKULATOR — cukup ubah angka di file ini
// =====================================================================

/**
 * Rekomendasi waste (%) per bentuk bidang.
 * Angka ini muncul sebagai "Rekomendasi: X%" dan otomatis mengisi
 * input waste setiap bidang. Sales tetap bisa mengubahnya per bidang.
 * Boleh desimal, contoh: 12.5
 */
export const WASTE_REKOMENDASI = {
  rect: 1, // Persegi panjang
  trap: 2, // Trapesium
  tri: 2, // Segitiga
  luasAktual: 10, // Mode "Luas Aktual" (bentuk bidang tidak dipilih)
};

/**
 * Tipe produk dan cakupan efektif per bundle (m²).
 * Sumber: E-Catalog GNET Atap Shingles 2026 — konfirmasi sebelum penawaran final.
 */
export const PRODUCTS = [
  { id: 'mosaic', name: 'Mosaic', coverage: 2.59 },
  { id: 'fish', name: 'Fish Scale', coverage: 2.64 },
  { id: 'laminated', name: 'Laminated', coverage: 2.43 },
  { id: 'single', name: 'Single Layer', coverage: 2.65 },
];
export const DEFAULT_PRODUCT = 'fish';

/** Batas sudut kemiringan yang diterima (°) */
export const SUDUT_MIN = 1;
export const SUDUT_MAX = 75;
/** Di bawah sudut ini muncul peringatan atap landai (°) */
export const SUDUT_LANDAI = 15;

/**
 * Tombol yang muncul setelah "Hitung kebutuhan" diklik. Diisi sama dengan situs Cat Terbaix (toko GNET); ganti bila
 * Atap Shingles punya toko sendiri. Tautan yang kosong tetap tampil, tetapi hanya memberi pesan "belum tersedia".
 *  whatsapp: nomor (mis. '6281234567890') -> chat terbuka dengan pesan berisi hasil hitung; boleh juga tautan lengkap.
 *  maps    : dipakai "Find Us!" hanya bila halaman tidak punya peta cabang (#lokasi).
 */
export const TAUTAN = {
  tokopedia: 'https://www.tokopedia.com/gnetindonesia',
  shopee: 'https://s.shopee.co.id/qlj0xFPZh',
  whatsapp: '6281313777570',
  maps: '',
};
