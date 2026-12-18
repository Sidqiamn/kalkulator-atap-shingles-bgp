import { canPrint, printPage, saveFile } from '../utils/host.js';

/**
 * Cetak / PDF. Yang tercetak hanya kalkulatornya (lihat styles/print.css), dengan tata letak cetak aslinya.
 * Beberapa peramban di dalam aplikasi ponsel tidak bisa mencetak; di sana ringkasannya langsung diunduh sebagai PDF.
 */
export async function cetakEstimasi(estimasi) {
  if (canPrint()) {
    printPage();
    return;
  }
  const { buatLaporan, namaLaporan } = await import('../utils/laporan.js');
  await saveFile(await buatLaporan(estimasi), namaLaporan(estimasi));
}
