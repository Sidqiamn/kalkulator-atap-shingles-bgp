// Data produk untuk etalase, rancang atap, dan data teknis. Ukuran, berat, ketahanan angin, dan warnanya dari
// E-Catalog GNET Atap Shingles 2026 halaman 2 sampai 4.
//
// Luas per bundle TIDAK ditulis di sini: angkanya dibaca dari config.js milik kalkulator, jadi seluruh situs selalu
// menampilkan angka yang sama dengan yang dihitung.
//
// Menambah produk: salin satu entri, ganti isinya, lalu taruh gambarnya di public/gambar (lembar-<produk>-<warna>.webp)
// dan teksturnya di public/textures (folder roof, plain, dan contoh).
import { PRODUCTS as PRODUK_KALKULATOR } from '../kalkulator/config.js';

const luasPerBundel = (id) => PRODUK_KALKULATOR.find((p) => p.id === id)?.coverage ?? null;

export const STOCK_NOTE = 'Ketersediaan tipe sesuai dengan stok titik distribusi GIAS Group.';

export const PRODUCTS = [
  {
    id: 'mosaic',
    kalkulator: 'mosaic', // id yang sama di kalkulator/config.js
    name: 'Mosaic Asphalt Shingles',
    shortName: 'Mosaic',
    description: 'Lembar berpotongan segi enam. Barisnya saling mengunci menjadi pola sarang lebah, dengan pita gelap di setiap lekukan.',
    specs: { thickness: 2.6, length: 100, width: 32.5, weightPerBundle: 22, coveragePerBundle: luasPerBundel('mosaic'), windResistance: 97, sheetsPerBundle: 21 },
    drawing: {
      visible: 29,
      labels: [
        ['Lebar segi enam', 24.5],
        ['Sisi datar', 9],
        ['Bagian atas', 3.5],
      ],
    },
    colors: [
      { id: 'cloud-gray', name: 'Cloud Gray', swatch: '#6f7177' },
      { id: 'charcoal-black', name: 'Charcoal Black', swatch: '#303135' },
      { id: 'china-red', name: 'China Red', swatch: '#6a2a2f' },
    ],
  },
  {
    id: 'fish-scale',
    kalkulator: 'fish',
    name: 'Fish Scale Asphalt Shingles',
    shortName: 'Fish Scale',
    description: 'Ujung lembarnya melengkung. Setelah disusun, atap tampak seperti sisik ikan dengan garis sambungan yang tegas.',
    specs: { thickness: 2.6, length: 100, width: 33, weightPerBundle: 28, coveragePerBundle: luasPerBundel('fish'), windResistance: 97, sheetsPerBundle: 21 },
    drawing: {
      visible: 19.5,
      labels: [
        ['Lebar sisik', 19],
        ['Bagian atas', 13.5],
      ],
    },
    colors: [
      { id: 'cool-gray', name: 'Cool Gray', swatch: '#3b3f4b' },
      { id: 'cloud-gray', name: 'Cloud Gray', swatch: '#75777d' },
      { id: 'china-red', name: 'China Red', swatch: '#5e262d' },
    ],
  },
  {
    id: 'single-layer',
    kalkulator: 'single',
    name: 'Single Layer Asphalt Shingles',
    shortName: 'Single Layer',
    description: 'Satu lembar dengan dua celah yang membaginya menjadi tiga bilah lurus. Hasilnya barisan rapi seperti susunan bata.',
    specs: { thickness: 2.6, length: 100, width: 33.4, weightPerBundle: 28, coveragePerBundle: luasPerBundel('single'), windResistance: 97, sheetsPerBundle: 21 },
    drawing: {
      visible: 13,
      labels: [
        ['Lebar bilah', 32.5],
        ['Bagian atas', 20.4],
      ],
    },
    colors: [
      { id: 'ocean-blue', name: 'Ocean Blue', swatch: '#4b587d' },
      { id: 'dry-bushes-brown', name: 'Dry Bushes Brown', swatch: '#4a2f24' },
    ],
  },
  {
    id: 'laminated',
    kalkulator: 'laminated',
    name: 'Laminated Asphalt Shingles',
    shortName: 'Laminated',
    description: 'Dua lapis yang direkatkan dengan bilah berukuran tidak seragam. Atap terlihat lebih tebal dan bertekstur.',
    specs: { thickness: 5.2, length: 100, width: 34.3, weightPerBundle: 28, coveragePerBundle: luasPerBundel('laminated'), windResistance: 120, sheetsPerBundle: 16 },
    drawing: { visible: 14.3, labels: [['Bagian atas', 20]] },
    colors: [
      { id: 'china-red', name: 'China Red', swatch: '#7c3c34' },
      { id: 'cloud-gray', name: 'Cloud Gray', swatch: '#6f7177' },
      { id: 'charcoal-black', name: 'Charcoal Black', swatch: '#202022' },
    ],
  },
];

export const productById = (id) => PRODUCTS.find((p) => p.id === id) ?? PRODUCTS[0];
export const colorById = (product, id) => product.colors.find((c) => c.id === id) ?? product.colors[0];

/** Baris tabel spesifikasi; dipakai etalase dan tabel data teknis supaya tulisannya selalu sama. */
export const SPEC_ROWS = [
  { key: 'thickness', label: 'Ketebalan', unit: 'mm', digits: 1 },
  { key: 'length', label: 'Panjang lembar', unit: 'cm', digits: 1 },
  { key: 'width', label: 'Lebar lembar', unit: 'cm', digits: 1 },
  { key: 'coveragePerBundle', label: 'Luas area per bundle', unit: 'm²', digits: 2 },
  { key: 'sheetsPerBundle', label: 'Isi per bundle', unit: 'lembar', digits: 0 },
  { key: 'weightPerBundle', label: 'Berat per bundle', unit: 'kg', digits: 0 },
  { key: 'windResistance', label: 'Ketahanan angin', unit: 'km/jam', digits: 0, prefix: 'sampai ' },
];

/** Keterangan bahan yang sama untuk semua tipe. */
export const MATERIAL_ROWS = [
  ['Bahan', 'Aspal, batu granul, dan fiberglass'],
  ['Permukaan', 'Pasir berwarna dengan perlakuan keramik'],
  ['Lapisan kedap air', 'Bitumen termodifikasi di kedua sisi serat kaca'],
];
