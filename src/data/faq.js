import { WASTE_REKOMENDASI } from '../kalkulator/config.js';
import { slopeFactor } from '../roof/geometry.js';
import { formatArea, formatNumber } from '../utils/units.js';
import { PITCH_RANGE, PITCH_ZONES } from './installation.js';
import { PRODUCTS, STOCK_NOTE } from './products.js';

const listFormat = new Intl.ListFormat('id-ID', { type: 'conjunction' });
const { rect, trap, tri, luasAktual } = WASTE_REKOMENDASI;

// Angka diambil dari data yang sama dengan kalkulator, jadi jawabannya ikut berubah bila datanya diperbarui.
export const FAQ = [
  {
    q: 'Berapa luas yang ditutup satu bundle?',
    a: `${listFormat.format(PRODUCTS.map((p) => `${p.shortName} ${formatArea(p.specs.coveragePerBundle)}`))}. Kalkulator memakai angka yang sama. Pastikan lagi ke cabang sebelum memesan.`,
  },
  {
    q: 'Kenapa luas atap lebih besar daripada luas bangunan?',
    a: `Atap itu miring dan biasanya menjorok melewati dinding. Pada kemiringan 30°, setiap 1 m² di denah menjadi ${formatNumber(slopeFactor(30), 3)} m² di permukaan atap. Kalau ukurannya diambil dari denah, kalkulator mengoreksi kemiringan ini otomatis.`,
  },
  {
    q: 'Apa itu waste?',
    a: `Tambahan untuk potongan yang terbuang di tepi dan sudut. Kalkulator mengisi rekomendasinya menurut bentuk bidang: persegi panjang ${formatNumber(rect)}%, trapesium ${formatNumber(trap)}%, segitiga ${formatNumber(tri)}%, dan ${formatNumber(luasAktual)}% bila Anda mengisi luas aktual. Angkanya bisa diubah di setiap bidang.`,
  },
  {
    q: 'Kemiringan berapa yang bisa dipasangi shingles?',
    a: `${PITCH_RANGE.min}° sampai ${PITCH_RANGE.max}°, dengan cara pasang yang berbeda. Di bawah ${PITCH_ZONES[0].to}° memakai membran bakar, sedangkan yang lebih curam memakai membran berperekat dan paku.`,
  },
  {
    q: 'Berapa paku untuk satu lembar?',
    a: `${PITCH_ZONES[1].nailsPerSheet} paku pada kemiringan ${PITCH_ZONES[1].from}° sampai ${PITCH_ZONES[1].to}°, dan ${PITCH_ZONES[2].nailsPerSheet} paku di atas ${PITCH_ZONES[2].from}°.`,
  },
  {
    q: 'Apakah kalkulator menampilkan harga?',
    a: 'Belum. Kalkulator menghitung luas dan jumlah bundle. Untuk harga, hubungi cabang terdekat atau tanyakan lewat WhatsApp.',
  },
  {
    q: 'Seberapa tepat hasilnya?',
    a: 'Hasilnya estimasi awal yang mengikuti ukuran yang Anda isi. Starter, nok, jurai, underlayment, flashing, dek, dan fastener belum termasuk. Ukur ulang di lapangan sebelum memesan.',
  },
  {
    q: 'Di mana saya bisa membelinya?',
    a: `Cari cabang terdekat di peta pada bagian Lokasi. ${STOCK_NOTE}`,
  },
];
