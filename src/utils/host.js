// Alamat berkas, unduhan, dan cetak. Bila situs ditanam di tempat yang membatasi hal itu, halaman induk boleh
// menyediakan penggantinya lewat window.atapHost = { files: { 'peta/data/cabang_lokasi_koordinat.xlsx': alamat }, saveFile(blob, name), print: null }.
const custom = () => window.atapHost ?? {};

/** Alamat berkas di folder public. */
export const fileUrl = (path) => custom().files?.[path] ?? `${import.meta.env.BASE_URL}${path}`;

export async function saveFile(blob, name) {
  if (custom().saveFile) return custom().saveFile(blob, name);
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return undefined;
}

/** false bila peramban atau tempat situs ini ditanam tidak bisa mencetak. */
export const canPrint = () => typeof ('print' in custom() ? custom().print : window.print) === 'function';

export function printPage() {
  (custom().print ?? window.print).call(window);
}
