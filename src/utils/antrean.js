import { useIntro } from '../intro/state.js';
import { gulir } from './gulir.js';

/**
 * Antrean pekerjaan berat: menyiapkan kanvas 3D, menyusun shader, mengirim tekstur ke kartu grafis.
 * Dikerjakan satu per satu, setelah animasi pembuka selesai dan selagi halaman diam, jadi tidak memotong guliran.
 */
const daftar = [];
let berjalan = false;

const senggang = () => new Promise((lanjut) => (window.requestIdleCallback ? window.requestIdleCallback(lanjut, { timeout: 400 }) : setTimeout(lanjut, 30)));
const sampai = (syarat, langganan) =>
  new Promise((lanjut) => {
    if (syarat()) {
      lanjut();
      return;
    }
    const lepas = langganan(() => {
      if (!syarat()) return;
      lepas();
      lanjut();
    });
  });
const tampak = (fn) => {
  document.addEventListener('visibilitychange', fn);
  return () => document.removeEventListener('visibilitychange', fn);
};

/** Selesai saat halaman terlihat, tidak sedang digulir, dan peramban punya waktu luang. Panggil di antara dua langkah berat. */
export async function tenang() {
  do {
    await sampai(() => !document.hidden, tampak);
    await sampai(() => !gulir.bergerak(), gulir.langganan);
    await senggang();
  } while (gulir.bergerak() || document.hidden);
}

async function kerjakan() {
  if (berjalan) return;
  berjalan = true;
  await sampai(() => useIntro.getState().fase === 'selesai', useIntro.subscribe);
  await new Promise((lanjut) => setTimeout(lanjut, 900)); // teks halaman pembuka masih bergerak masuk
  while (daftar.length) {
    await tenang();
    daftar.sort((a, b) => a.urutan - b.urutan);
    const tugas = daftar.shift();
    if (!tugas) break;
    // satu tugas yang macet tidak boleh menahan yang lain
    await Promise.race([Promise.resolve(tugas.kerja()).catch(() => {}), new Promise((lanjut) => setTimeout(lanjut, 12000))]);
  }
  berjalan = false;
}

/**
 * Masukkan pekerjaan ke antrean.
 * @param kerja fungsi, boleh async; tugas berikutnya menunggu sampai selesai
 * @param urutan angka kecil didahulukan
 * @returns { batal, dahulukan }
 */
export function antre(kerja, urutan = 5) {
  const tugas = { kerja, urutan };
  daftar.push(tugas);
  kerjakan();
  return {
    batal: () => {
      const i = daftar.indexOf(tugas);
      if (i >= 0) daftar.splice(i, 1);
    },
    dahulukan: () => {
      tugas.urutan = 0;
    },
  };
}
