const cache = new Map();
/** Angka gaya Indonesia: 1.234,5 */
export function formatNumber(value, digits = 2) {
  if (!cache.has(digits)) cache.set(digits, new Intl.NumberFormat('id-ID', { maximumFractionDigits: digits }));
  return cache.get(digits).format(value);
}
/** Spasi tak terputus: angka dan satuannya tidak pernah terpisah baris. */
export const formatArea = (m2, digits = 2) => `${formatNumber(m2, digits)}\u00a0m²`;

/** Terima "12,5" atau "12.5"; kembalikan NaN bila bukan angka. */
export function parseNumber(text) {
  const s = String(text ?? '')
    .trim()
    .replace(',', '.');
  return /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) : NaN;
}
