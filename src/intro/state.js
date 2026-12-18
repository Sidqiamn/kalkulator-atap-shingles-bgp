import { create } from 'zustand';

/** index.html sudah memutuskan sebelum halaman digambar: kelas "intro" berarti animasi pembuka perlu diputar. */
const perlu = () => document.documentElement.classList.contains('intro');

/**
 * Keadaan animasi pembuka, dibaca bagian lain halaman.
 * fase: 'putar' halaman masih tertutup, 'buka' penutupnya mulai terangkat, 'selesai' animasi sudah dilepas. Pustaka 3D
 * dan kalkulator baru dimuat setelah 'selesai', supaya tidak ada yang mengganggu gerakannya.
 */
export const useIntro = create(() => ({ fase: perlu() ? 'putar' : 'selesai' }));
