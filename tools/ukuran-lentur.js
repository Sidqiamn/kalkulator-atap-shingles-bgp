/**
 * Semua ukuran piksel di CSS (termasuk kelas seperti w-[340px], gaya peta, dan kalkulator) diubah menjadi rem saat build,
 * jadi seluruh situs ikut satu skala: ukuran huruf <html> di styles/index.css. Sumbernya sendiri tetap ditulis dalam piksel.
 * Garis tipis (2px ke bawah) dan angka penanda seperti 9999px dibiarkan.
 */
export function ukuranLentur() {
  const px = /(?<![\w.#+-])(-?)(\d*\.?\d+)px\b/g;
  return {
    postcssPlugin: 'ukuran-lentur',
    Declaration(decl) {
      if (!decl.value.includes('px') || decl.value.includes('url(')) return;
      const value = decl.value.replace(px, (all, sign, text) => {
        const n = Number(text);
        return n <= 2 || n >= 2000 ? all : `${sign}${Number((n / 16).toFixed(5))}rem`;
      });
      if (value !== decl.value) decl.value = value;
    },
  };
}
ukuranLentur.postcss = true;
