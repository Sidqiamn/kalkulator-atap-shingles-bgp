// Rumus kalkulator dibandingkan dengan hitungan tersendiri, tanpa memakai kode yang diuji.
import { describe, expect, it } from 'vitest';
import { PRODUCTS, WASTE_REKOMENDASI } from '../src/kalkulator/config.js';
import { evalPlane, makePlane, recFor, summarize } from '../src/kalkulator/lib/calc.js';
import { TEMPLATES } from '../src/kalkulator/lib/constants.js';
import { num } from '../src/kalkulator/lib/format.js';
import { buildSummary } from '../src/kalkulator/lib/summary.js';
import { PRODUCTS as PRODUK_SITUS } from '../src/data/products.js';

const cos = (deg) => Math.cos((deg * Math.PI) / 180);
const plane = (p) => evalPlane(makePlane(p));

describe('luas satu bidang', () => {
  it.each([
    ['persegi panjang dari denah', { shape: 'rect', a: '10', t: '4', angle: '30' }, (10 * 4) / cos(30)],
    ['trapesium dari denah', { shape: 'trap', a: '14', b: '6', t: '4', angle: '35' }, (((14 + 6) / 2) * 4) / cos(35)],
    ['segitiga dari denah', { shape: 'tri', a: '8', t: '4', angle: '45' }, (8 * 4) / 2 / cos(45)],
    ['persegi panjang di atas atap', { mode: 'slope', shape: 'rect', a: '10', t: '4,62' }, 46.2],
    ['trapesium di atas atap', { mode: 'slope', shape: 'trap', a: '14', b: '6', t: '4.5' }, 45],
    ['luas aktual', { mode: 'area', area: '85,5' }, 85.5],
  ])('%s', (_, input, area) => {
    const r = plane(input);
    expect(r.status).toBe('ok');
    expect(r.area).toBeCloseTo(area, 9);
  });
  it('sudut dari alas dan tinggi: kemiringan dikoreksi tepat satu kali', () => {
    const r = plane({ angleMode: 'unknown', a: '10', t: '4', run: '4', rise: '3' }); // segitiga 3-4-5
    expect(r.derived.slope).toBeCloseTo(5, 12);
    expect(r.area).toBeCloseTo((10 * 4 * 5) / 4, 9);
  });
});

describe('waste', () => {
  it('mengikuti rekomendasi bentuk bidang selama belum diubah', () => {
    expect(recFor(makePlane({ shape: 'rect' }))).toBe(WASTE_REKOMENDASI.rect);
    expect(recFor(makePlane({ shape: 'trap' }))).toBe(WASTE_REKOMENDASI.trap);
    expect(recFor(makePlane({ mode: 'area' }))).toBe(WASTE_REKOMENDASI.luasAktual);
    expect(num(makePlane({ shape: 'tri' }).waste)).toBe(WASTE_REKOMENDASI.tri);
  });
  it('luas order = luas x (1 + waste)', () => {
    const r = plane({ mode: 'slope', a: '10', t: '10', waste: '12,5', wasteManual: true });
    expect(r.order).toBeCloseTo(112.5, 9);
    expect(r.extra).toBeCloseTo(12.5, 9);
  });
});

describe('jumlah bundle', () => {
  it.each(PRODUCTS)('$name: limasan 14 x 8 m, 30 derajat', ({ coverage }) => {
    const sizes = [
      { a: '14', b: '6', t: '4' },
      { a: '14', b: '6', t: '4' },
      { a: '8', t: '4' },
      { a: '8', t: '4' },
    ];
    const sum = summarize(
      TEMPLATES.limasan.planes.map(([name, shape], i) => plane({ name, shape, angle: '30', ...sizes[i] })),
      coverage,
    );
    const area = (14 * 8) / cos(30);
    const order = ((2 * 40) / cos(30)) * (1 + WASTE_REKOMENDASI.trap / 100) + ((2 * 16) / cos(30)) * (1 + WASTE_REKOMENDASI.tri / 100);
    expect(sum.area).toBeCloseTo(area, 9);
    expect(sum.order).toBeCloseTo(order, 9);
    expect(sum.bundles).toBe(Math.ceil(order / coverage));
    expect(sum.covered - sum.order).toBeCloseTo(sum.remainder, 9);
    expect(sum.remainder).toBeLessThan(coverage);
  });
  it('kelipatan pas tidak bertambah satu', () => {
    const pas = [plane({ mode: 'area', area: '26,4', waste: '0', wasteManual: true })];
    expect(summarize(pas, 2.64).bundles).toBe(10);
  });
  it('belum ada hasil selama ada bidang yang kosong atau salah', () => {
    expect(summarize([plane({ a: '10' })], 2.64)).toMatchObject({ complete: false, pending: 1 });
    expect(summarize([plane({ a: '-1', t: '4', angle: '30' })], 2.64)).toMatchObject({ complete: false, errorCount: 1 });
    expect(plane({ a: '10', t: '4', angle: '80' }).errors.angle).toMatch(/1–75/);
  });
});

describe('ringkasan dan data situs', () => {
  it('ringkasan memuat jumlah bundle dan setiap bidang', () => {
    const planes = [makePlane({ name: 'Sisi depan', mode: 'slope', a: '10', t: '5' })];
    const results = planes.map(evalPlane);
    const product = PRODUCTS.find((p) => p.id === 'fish');
    const sum = summarize(results, product.coverage);
    const text = buildSummary({ state: { project: 'Villa', date: '2026-12-16', tpl: 'satu' }, product, planes, results, sum });
    expect(text).toContain(`JUMLAH BUNDLE YANG DIBELI: ${Math.ceil(50.5 / 2.64)} bundle`);
    expect(text).toContain('1. Sisi depan');
  });
  it('luas per bundle di seluruh situs sama dengan yang dihitung kalkulator', () => {
    expect(PRODUK_SITUS).toHaveLength(PRODUCTS.length);
    for (const p of PRODUK_SITUS) expect(p.specs.coveragePerBundle).toBe(PRODUCTS.find((k) => k.id === p.kalkulator).coverage);
  });
});
