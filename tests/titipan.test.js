// Pilihan dari bagian lain halaman masuk ke kalkulator tanpa menghapus ukuran yang sudah diisi.
import { describe, expect, it } from 'vitest';
import { makePlane } from '../src/kalkulator/lib/calc.js';
import { terimaTitipan } from '../src/kalkulator/titipan.js';

const baru = (extra) => ({ project: '', date: '2026-12-16', product: 'fish', tpl: 'satu', planes: [makePlane()], ...extra });

describe('titipan dari bagian lain halaman', () => {
  it('motif saja: bidangnya tidak disentuh', () => {
    const state = baru();
    const hasil = terimaTitipan(state, { productId: 'single-layer' });
    expect(hasil.state.product).toBe('single');
    expect(hasil.state.planes).toBe(state.planes);
    expect(hasil.diganti).toBeUndefined();
  });
  it('tidak ada yang berubah: tidak ada pesan', () => {
    expect(terimaTitipan(baru(), { productId: 'fish-scale' })).toBeNull();
  });
  it.each([
    ['gable', 'pelana', ['rect', 'rect']],
    ['hip', 'limasan', ['trap', 'trap', 'tri', 'tri']],
    ['shed', 'satu', ['rect']],
    ['multi', 'custom', ['rect', 'rect', 'rect', 'rect']],
  ])('bentuk %s menjadi %s dengan sudutnya', (roofType, tpl, shapes) => {
    const { state } = terimaTitipan(baru(), { productId: 'mosaic', roofType, pitch: 32.5 });
    expect(state.tpl).toBe(tpl);
    expect(state.planes.map((p) => p.shape)).toEqual(shapes);
    expect(state.planes.every((p) => p.angle === '32,5' && p.angleMode === 'known')).toBe(true);
  });
  it('bentuk yang sama tidak menghapus ukuran', () => {
    const state = baru({ tpl: 'pelana', planes: [makePlane({ a: '10', t: '4' }), makePlane({ a: '10', t: '4' })] });
    const hasil = terimaTitipan(state, { roofType: 'gable', pitch: 40 });
    expect(hasil.state.planes.map((p) => [p.a, p.t, p.angle])).toEqual([
      ['10', '4', '40'],
      ['10', '4', '40'],
    ]);
  });
  it('bentuk lain mengganti bidang, dan susunan lamanya bisa dikembalikan', () => {
    const state = baru({ planes: [makePlane({ a: '10', t: '4' })] });
    const hasil = terimaTitipan(state, { roofType: 'hip' });
    expect(hasil.state.planes).toHaveLength(4);
    expect(hasil.diganti).toEqual({ tpl: 'satu', planes: state.planes });
  });
  it('sudut hanya untuk bidang yang diukur dari denah, dan di luar batas diabaikan', () => {
    const state = baru({ tpl: 'custom', planes: [makePlane({ mode: 'slope', a: '5', t: '3' }), makePlane({ a: '5', t: '3' })] });
    expect(terimaTitipan(state, { pitch: 25 }).state.planes.map((p) => p.angle)).toEqual(['', '25']);
    expect(terimaTitipan(state, { pitch: 80 })).toBeNull();
  });
});
