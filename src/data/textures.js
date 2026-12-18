// Dibuat bersama tekstur di public/textures. Nilai gain: teksturnya disimpan lebih terang supaya warnanya halus,
// lalu dikalikan lagi dengan angka ini saat dipakai. Ubin: ukuran dalam meter,
// tabs = jumlah bilah per baris, courses = jumlah baris (dipakai shader untuk memasang atap baris demi baris).
export const ROOF_TILE = {
  'single-layer': {
    width: 2.0,
    height: 2.375,
    tabs: 6,
    courses: 16,
  },
  'fish-scale': {
    width: 2.0,
    height: 2.375,
    tabs: 10,
    courses: 16,
  },
  mosaic: {
    width: 2.0,
    height: 2.0,
    tabs: 6,
    courses: 14,
  },
  laminated: {
    width: 2.125,
    height: 1.75,
    tabs: 12,
    courses: 12,
  },
};

export const ROOF_GAIN = {
  'fish-scale-china-red': 0.5989,
  'fish-scale-cloud-gray': 0.6895,
  'fish-scale-cool-gray': 0.3824,
  'laminated-charcoal-black': 0.1099,
  'laminated-china-red': 0.8537,
  'laminated-cloud-gray': 0.6187,
  'mosaic-charcoal-black': 0.3084,
  'mosaic-china-red': 0.5181,
  'mosaic-cloud-gray': 0.5186,
  'single-layer-dry-bushes-brown': 0.5133,
  'single-layer-ocean-blue': 0.7536,
};

export const SHEET_GAIN = {
  'fish-scale-china-red': 0.6639,
  'fish-scale-cloud-gray': 0.768,
  'fish-scale-cool-gray': 0.45,
  'laminated-charcoal-black': 0.132,
  'laminated-china-red': 0.8,
  'laminated-cloud-gray': 0.7131,
  'mosaic-charcoal-black': 0.3427,
  'mosaic-china-red': 0.572,
  'mosaic-cloud-gray': 0.62,
  'single-layer-dry-bushes-brown': 0.5625,
  'single-layer-ocean-blue': 0.8279,
};
