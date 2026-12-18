// Menerima pilihan dari bagian lain halaman (etalase, rancang atap, panduan kemiringan) tanpa mengubah alur kalkulator.
// Ukuran yang sudah diisi tidak dihapus kecuali bentuk atapnya memang berganti, dan semuanya bisa dibatalkan.
import { productById } from '../data/products.js';
import { PRODUCTS, SUDUT_MAX, SUDUT_MIN } from './config';
import { TEMPLATES } from './lib/constants';
import { carryFrom, hasData, makePlane } from './lib/calc';
import { inputNum } from './lib/format';

/** Bentuk di bagian Rancang -> susunan bidang di kalkulator. Multi-bidang tidak punya tombol sendiri, jadi menjadi susunan kustom. */
const SUSUNAN = {
  gable: { tpl: 'pelana', label: 'Pelana', planes: TEMPLATES.pelana.planes },
  hip: { tpl: 'limasan', label: 'Limasan', planes: TEMPLATES.limasan.planes },
  shed: { tpl: 'satu', label: '1 Bidang', planes: TEMPLATES.satu.planes },
  multi: {
    tpl: 'custom',
    label: '4 bidang',
    planes: [
      ['Atap utama, sisi depan', 'rect'],
      ['Atap utama, sisi belakang', 'rect'],
      ['Sayap, sisi kiri', 'rect'],
      ['Sayap, sisi kanan', 'rect'],
    ],
  },
};

const sama = (planes, susunan) => planes.length === susunan.planes.length && planes.every((p, i) => p.name === susunan.planes[i][0]);

/**
 * @param state   keadaan kalkulator sekarang
 * @param titipan { productId?, roofType?, pitch? } memakai istilah situs
 * @returns null bila tidak ada yang berubah, atau { state, pesan, diganti }; diganti = susunan lama yang sudah berisi ukuran
 */
export function terimaTitipan(state, { productId, roofType, pitch }) {
  const isi = [];
  let next = state;
  let diganti;

  const product = productId && PRODUCTS.find((p) => p.id === productById(productId).kalkulator);
  if (product && product.id !== state.product) {
    next = { ...next, product: product.id };
    isi.push(product.name);
  }

  const susunan = SUSUNAN[roofType];
  const berganti = susunan && !(susunan.tpl === state.tpl && (susunan.tpl !== 'custom' || sama(state.planes, susunan)));
  if (berganti) {
    const bawaan = carryFrom(state.planes.find((p) => p.mode !== 'area'));
    next = { ...next, tpl: susunan.tpl, planes: susunan.planes.map(([name, shape]) => makePlane({ ...bawaan, name, shape })) };
    isi.push(susunan.label);
    diganti = state.planes.some(hasData) ? { tpl: state.tpl, planes: state.planes } : null;
  }

  if (pitch >= SUDUT_MIN && pitch <= SUDUT_MAX) {
    const angle = inputNum(pitch);
    // sudut hanya berlaku untuk bidang yang diukur dari denah; cara ukur lain memang tidak memerlukannya
    const perlu = (p) => p.mode === 'projection' && (p.angleMode !== 'known' || p.angle !== angle);
    if (next.planes.some(perlu)) {
      next = { ...next, planes: next.planes.map((p) => (perlu(p) ? { ...p, angleMode: 'known', angle } : p)) };
      isi.push(`sudut ${angle}°`);
    }
  }

  return isi.length ? { state: next, pesan: `Dipakai di kalkulator: ${isi.join(', ')}`, diganti } : null;
}
