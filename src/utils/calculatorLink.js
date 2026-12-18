import { useRoofStore } from '../store/useRoofStore.js';
import { scrollToSection } from './scrollTo.js';

/** Tombol "Mulai hitung": membawa motif yang baru dipilih pengguna, lalu menggulir ke kalkulator. */
export const calculatorLink = {
  href: '#kalkulator',
  onClick: (event) => {
    event.preventDefault();
    useRoofStore.getState().titipkanPilihan();
    scrollToSection('kalkulator');
  },
};
