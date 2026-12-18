// Tulisan dan tautan umum situs.
export const SITE = {
  brand: 'GNET Atap Shingles',
  whatsapp: '6281313777570', // "Konsultasi Gratis" di e-catalog halaman 6
  whatsappLabel: '0813-1377-7570',
  productSite: 'https://gnetindonesia.com',
};

export const NAV = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'keunggulan', label: 'Keunggulan' },
  { id: 'produk', label: 'Produk' },
  { id: 'kalkulator', label: 'Kalkulator' },
  { id: 'data-teknis', label: 'Data teknis' },
  { id: 'panduan', label: 'Panduan' },
  { id: 'lokasi', label: 'Lokasi' },
  { id: 'faq', label: 'FAQ' },
];

export const whatsappLink = (text) => `https://wa.me/${SITE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

/** Rumah di halaman pembuka; ukurannya sama dengan model Blender di folder hero. */
export const HERO_HOUSE = {
  type: 'multi',
  dims: { length: 13, width: 8, pitch: 35, overhang: 0.5, wingWidth: 5.2, wingDepth: 3.2, wingOffset: 2.6 },
  wallHeight: 3,
};
