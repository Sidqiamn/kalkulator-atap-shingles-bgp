import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { ukuranLentur } from './tools/ukuran-lentur.js';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  css: { postcss: { plugins: [ukuranLentur()] } },
  base: './', // jalan di akar domain maupun di subfolder
  // "npm run dev": berkas yang baru dipakai belakangan disiapkan sejak server menyala, jadi kunjungan pertama tidak tersendat
  server: {
    warmup: {
      clientFiles: ['./src/main.jsx', './src/kalkulator/Kalkulator.jsx', './src/components/hero/HeroCanvas.jsx', './src/three/RoofScene.jsx', './src/map/PetaApp.jsx'],
    },
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 1000 },
  test: { include: ['tests/**/*.test.js'] },
});
