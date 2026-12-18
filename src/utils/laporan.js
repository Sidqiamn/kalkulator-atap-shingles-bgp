// PDF ringkasan estimasi, untuk peramban yang tidak bisa mencetak. Dimuat hanya saat dibutuhkan karena pustakanya besar.
// Angka dan kalimatnya diambil dari kalkulator (lib/summary.js), jadi tidak ada hitungan ulang di sini.
import { jsPDF } from 'jspdf';
import bold from '../assets/fonts/PlusJakartaSans-Bold.ttf?inline';
import regular from '../assets/fonts/PlusJakartaSans-Regular.ttf?inline';
import { WORDMARK } from '../components/layout/wordmark.js';
import { SITE } from '../data/site.js';
import { TEMPLATES } from '../kalkulator/lib/constants.js';
import { f2, formatDate, fx, inputNum, m2 } from '../kalkulator/lib/format.js';
import { buildSummary } from '../kalkulator/lib/summary.js';

const NAVY = '#180f5e';
const GOLD = '#f9d52b';
const INK = '#1c2943';
const GRAY = '#64748b';
const LINE = '#dde3ee';
const PAGE = { w: 210, h: 297, m: 16 };
const NOTE =
  'Estimasi awal, bukan BOQ final. Belum termasuk starter, nok, jurai, underlayment, flashing, dek, fastener, dan item sistem atap lainnya. Sisa teoritis adalah kelebihan akibat pembulatan, bukan stok utuh yang pasti bisa dipakai.';

/** Huruf di luar Latin tidak ada di huruf tertanam, jadi diganti atau dilewati. */
const clean = (text) =>
  String(text)
    .replace(/≈/g, 'sekitar')
    .replace(/[^ -~ -ÿ–—‘’“”•…]/g, '')
    .trim();

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Tulisan logo digambar ke kanvas dulu karena bentuk hurufnya bukan huruf biasa. */
function logoImage() {
  const [x, y, w, h] = WORDMARK.viewBox.split(' ').map(Number);
  const scale = 1.6;
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * scale), height: Math.ceil(h * scale) });
  const g = canvas.getContext('2d');
  g.scale(scale, scale);
  g.translate(-x, -y);
  g.fillStyle = '#ffffff';
  g.fill(new Path2D(WORDMARK.prefix));
  g.fill(new Path2D(WORDMARK.letters));
  g.fillStyle = GOLD;
  g.fill(new Path2D(WORDMARK.accents));
  return { data: canvas.toDataURL('image/png'), ratio: w / h };
}

export function namaLaporan({ state, sum }) {
  const project = clean(state.project)
    .replace(/[^\p{L}\p{N} ._-]/gu, '')
    .trim();
  return `Estimasi atap ${project ? `${project} ` : ''}${sum.bundles} bundle.pdf`;
}

/** @param estimasi { state, product, results, sum } dari kalkulator */
export async function buatLaporan({ state, product, results, sum }) {
  const { planes } = state;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  for (const [style, font] of [
    ['normal', regular],
    ['bold', bold],
  ]) {
    doc.addFileToVFS(`${style}.ttf`, font.slice(font.indexOf(',') + 1));
    doc.addFont(`${style}.ttf`, 'Jakarta', style);
  }
  const { w, h, m } = PAGE;
  const right = w - m;
  const title = clean(state.project) || 'Estimasi atap shingles';
  doc.setProperties({ title, author: SITE.brand });

  const text = (value, x, y, { size = 10, bold: heavy = false, ink = INK, align = 'left', width } = {}) => {
    doc
      .setFont('Jakarta', heavy ? 'bold' : 'normal')
      .setFontSize(size)
      .setTextColor(...channels(ink));
    const lines = width ? doc.splitTextToSize(clean(value), width) : clean(value);
    doc.text(lines, x, y, { align, lineHeightFactor: 1.35 });
    return Array.isArray(lines) ? lines.length : 1;
  };
  const rule = (y) =>
    doc
      .setDrawColor(...channels(LINE))
      .setLineWidth(0.2)
      .line(m, y, right, y);
  const head = () => {
    doc.setFillColor(...channels(NAVY)).rect(0, 0, w, 24, 'F');
    doc.setFillColor(...channels(GOLD)).rect(0, 24, w, 1.4, 'F');
    const logo = logoImage();
    doc.addImage(logo.data, 'PNG', m, 7.4, 9.6 * logo.ratio, 9.6);
    text(formatDate(state.date), right, 14.2, { ink: '#ffffff', align: 'right' });
  };
  const foot = () => {
    doc.setFillColor(...channels(NAVY)).rect(0, h - 10.6, w, 10.6, 'F');
    text(`Konsultasi gratis: WhatsApp ${SITE.whatsappLabel}`, m, h - 4.2, { size: 9, ink: '#ffffff' });
    text('gnetindonesia.com', right, h - 4.2, { size: 9, ink: '#ffffff', align: 'right' });
  };

  head();
  let y = 39;
  y += text(title, m, y, { size: 17, bold: true, ink: NAVY, width: w - m * 2 }) * 7.6;
  const shape = state.tpl === 'custom' ? 'Kustom' : TEMPLATES[state.tpl].label;
  text(`${product.name}, ${f2(product.coverage)} m²/bundle. Bentuk atap: ${shape}, ${planes.length} bidang.`, m, y - 1.5, { ink: GRAY });

  y += 12;
  text('Jumlah bundle yang dibeli', m, y, { size: 9.6, ink: GRAY });
  text(sum.bundles, m, y + 15.5, { size: 40, bold: true, ink: NAVY });
  const wide = doc.getTextWidth(String(sum.bundles));
  text('bundle', m + wide + 2.6, y + 15.5, { size: 14, ink: NAVY });

  // hasil, di kanan jumlah bundle
  const x0 = m + 84;
  let ry = y;
  for (const [label, value, strong] of [
    ['Luas permukaan aktual', m2(sum.area)],
    [`Waste (rata-rata ${fx(sum.avgWaste)}%)`, `+${m2(sum.extra)}`],
    ['Luas perhitungan order', m2(sum.order), true],
    [`Cakupan ${sum.bundles} × ${f2(product.coverage)} m²`, m2(sum.covered)],
    ['Sisa cakupan teoritis', m2(sum.remainder)],
  ]) {
    text(label, x0, ry, { size: 9.6, ink: GRAY });
    text(value, right, ry, { size: 9.6, bold: true, ink: strong ? NAVY : INK, align: 'right' });
    ry += 2.4;
    doc
      .setDrawColor(...channels(LINE))
      .setLineWidth(0.2)
      .line(x0, ry, right, ry);
    ry += 4.6;
  }

  // rincian tiap bidang; keterangan ukurannya diambil dari ringkasan kalkulator
  y = ry + 7;
  text('Rincian bidang', m, y, { size: 12, bold: true, ink: NAVY });
  y += 3;
  rule(y);
  const lines = buildSummary({ state, product, planes, results, sum }).split('\n');
  const first = lines.indexOf('Rincian bidang:') + 1;
  planes.forEach((p, i) => {
    const name = p.name || `Bidang ${i + 1}`;
    const r = results[i];
    const line = lines[first + i];
    const detail = line.slice(`${i + 1}. ${name} — `.length, line.lastIndexOf(' → '));
    if (y > h - 48) {
      foot();
      doc.addPage();
      head();
      y = 36;
    }
    text(`${i + 1}. ${name}`, m, y + 5.6, { bold: true });
    text(m2(r.order), right, y + 5.6, { bold: true, ink: NAVY, align: 'right' });
    const used = text(detail.charAt(0).toUpperCase() + detail.slice(1), m, y + 10.6, { size: 9, ink: GRAY, width: 122 });
    text(`${m2(r.area)} + waste ${inputNum(r.waste)}%`, right, y + 10.6, { size: 9, ink: GRAY, align: 'right' });
    y += 9.6 + used * 4.3;
    rule(y);
  });

  text(NOTE, m, Math.min(y + 8, h - 30), { size: 8.8, ink: GRAY, width: w - m * 2 });
  foot();
  return doc.output('blob');
}
