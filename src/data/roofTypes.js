// Bentuk atap di bagian Rancang. Geometrinya ada di roof/geometry.js dengan kunci yang sama.
export const ROOF_TYPES = [
  { id: 'gable', name: 'Pelana' },
  { id: 'hip', name: 'Limas' },
  { id: 'shed', name: 'Sandar' },
  { id: 'multi', name: 'Multi-bidang' },
];

export const roofTypeById = (id) => ROOF_TYPES.find((t) => t.id === id) ?? ROOF_TYPES[0];

/** Ukuran rumah contoh di bagian Rancang, dalam meter dan derajat. */
export const DEFAULT_DIMS = { length: 12, width: 8, pitch: 30, overhang: 0.6, wingWidth: 5, wingDepth: 3, wingOffset: 2.2 };
