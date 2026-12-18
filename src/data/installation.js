// Rekomendasi kemiringan dan cara pasang. Sumber: E-Catalog GNET Atap Shingles 2026, halaman 3.
export const PITCH_RANGE = { min: 5, max: 85 };

export const PITCH_ZONES = [
  {
    id: 'low',
    from: 5,
    to: 14,
    name: 'Membran bakar',
    nailsPerSheet: null, // jumlah paku tidak disebutkan untuk zona ini
    summary: 'Air mengalir lebih lambat, jadi lapisan kedap air dan daya rekatnya perlu perhatian lebih.',
    detail: 'Pilihan membran dan metode pemasangan mengikuti kondisi substrat dan sistem instalasi.',
  },
  {
    id: 'mid',
    from: 14,
    to: 60,
    name: 'Membran berperekat dan sistem paku',
    nailsPerSheet: 5,
    summary: 'Pengikatan mekanis menjadi bagian penting dari sistem.',
    detail: 'Anjurannya 5 paku per lembar shingles.',
  },
  {
    id: 'steep',
    from: 60,
    to: 85,
    name: 'Membran berperekat dan sistem paku dengan pengikat lebih banyak',
    nailsPerSheet: 7,
    summary: 'Gaya tarik ke bawah dan potensi terangkat angin lebih besar pada bidang yang curam.',
    detail: 'Anjurannya 7 paku per lembar shingles.',
  },
];

/** Zona untuk satu kemiringan; tepat di batas (14° dan 60°) memakai zona yang lebih curam. */
export function zoneFor(pitch) {
  if (!(pitch >= PITCH_RANGE.min && pitch <= PITCH_RANGE.max)) return null;
  return PITCH_ZONES.find((z) => pitch >= z.from && pitch < z.to) ?? PITCH_ZONES.at(-1);
}
