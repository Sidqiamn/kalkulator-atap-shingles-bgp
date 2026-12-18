# Atap Shingles

Situs interaktif untuk GNET Atap Shingles: animasi pembuka, rumah dengan atap yang bisa diganti, etalase lembaran, rancang bentuk atap, kalkulator kebutuhan, data teknis, panduan kemiringan, dan peta cabang.

## Menjalankan

Butuh Node.js 20.19 atau 22.12 ke atas.

```bash
npm install
npm start        # versi jadi: seperti yang dilihat pengunjung, paling cepat
npm run dev      # versi pengembangan: berubah langsung saat kode disimpan, tetapi jalannya lebih berat
npm test         # 47 uji hitungan
npm run build    # hasilnya di folder dist
```

Untuk menilai kelancaran, pakai `npm start`. Pastikan zoom peramban 100% (Ctrl + 0).

Hasil build bisa diunggah ke hosting mana pun, di akar domain maupun subfolder. Untuk Vercel, `vercel.json` sudah disiapkan: cukup push ke repo.

## Susunan folder

| Folder | Isi |
| --- | --- |
| `src/kalkulator` | Kalkulator Anda. Rumusnya (`lib/calc.js`) sama persis dengan proyek gnet-kalkulator-atap |
| `src/map` | Peta cabang Anda; tampilan dan cara kerjanya tidak diubah |
| `src/intro` | Animasi pembuka |
| `src/data` | Data dan tulisan situs: produk, kemiringan, keunggulan, FAQ, menu |
| `src/components` | Tampilan, satu folder per bagian halaman |
| `src/three`, `src/roof` | Panggung 3D dan geometri atapnya |
| `src/store` | Pilihan motif, warna, dan bentuk untuk model 3D |
| `src/styles` | Warna, huruf, skala, dan gaya cetak |
| `public` | Gambar hasil render, tekstur, dan data peta |
| `tests` | Uji rumus kalkulator, titipan pilihan, dan geometri |

## Yang paling sering diubah

**Luas per bundle dan waste.** `src/kalkulator/config.js`, sama seperti sebelumnya. Etalase, data teknis, dan FAQ membaca luas per bundle dari berkas yang sama.

**Skala tampilan.** `--skala` di `src/styles/index.css`. Nilainya 85% untuk komputer; ponsel dan tablet tetap 100%. Semua ukuran piksel di CSS diubah menjadi rem saat build (`tools/ukuran-lentur.js`), jadi seluruh situs mengikuti satu angka itu. Jarak isi ke tepi layar ada di `--tepi`, tepat di bawahnya.

**Ukuran, berat, warna, dan deskripsi produk.** `src/data/products.js`.

**Nomor WhatsApp dan menu.** `src/data/site.js`.

**Cabang di peta.** Ganti `public/peta/data/cabang_lokasi_koordinat.xlsx`. Kolomnya tetap: nama cabang, area, latitude, longitude.

## Kalkulator

`Kalkulator.jsx` adalah `App.jsx` Anda dengan empat penyesuaian yang ditandai `SITUS`:

1. Motif, bentuk, dan sudut dari bagian lain halaman bisa diterima, dan selalu bisa dibatalkan (`titipan.js`).
2. Asisten dan bar ringkas di ponsel hanya tampil selama kalkulator ada di layar.
3. Cetak / PDF hanya mencetak kalkulator. Di peramban yang tidak bisa mencetak, ringkasannya diunduh sebagai PDF (`cetak.js`, `src/utils/laporan.js`).
4. Hasil tidak dihitung otomatis. Tombol **Hitung kebutuhan** menghitung, lalu muncul Tokopedia, Shopee, WhatsApp (berisi pesan pesanan dari hasil hitung), dan **Find Us!** yang menggulir ke peta cabang (`components/ActionFan.jsx`). Bila isian berubah sesudahnya, hasil ditandai "Perlu dihitung ulang". Kartu jumlah bundle miring mengikuti kursor dan tepinya bercahaya (`lib/useTilt.js`). Alamat toko: `TAUTAN` di `config.js`.

`kalkulator.css` memuat warna dan animasi dari `tailwind.config.js` aslinya.

## Animasi pembuka

Lima detik, diputar setiap kali website dibuka. `index.html` memutuskannya sebelum halaman digambar, jadi tidak ada kilatan halaman kosong.

- `?intro=off` di alamat melewatinya, berguna saat mengerjakan bagian lain.
- Pengunjung bisa melewatinya dengan tombol Lewati, papan ketik, atau dengan menggulir.
- Geraknya ada di `src/intro/timeline.js`, dibagi per adegan dengan waktunya masing-masing. Latar atapnya digambar WebGL (`roofLight.js`); tanpa WebGL dipakai latar polos dengan gerak yang sama.
- Bentuk logo diambil dari `src/components/layout/wordmark.js`, jadi tidak pernah berbeda dengan logo di navigasi.
- Dengan pengaturan "kurangi gerakan", logo hanya muncul dan menghilang.

## Kinerja

- Selama animasi pembuka tidak ada pekerjaan lain yang berjalan.
- Lembaran di bagian Keunggulan dan Produk adalah gambar hasil render Blender (`public/gambar`). Yang bergerak hanya letaknya, jadi menggulir tidak menggambar ulang apa pun.
- Rumah di halaman pembuka, Rancang atap, dan peta memakai WebGL. Ketiganya disiapkan satu per satu di waktu luang lewat `src/utils/antrean.js`, tidak pernah saat halaman sedang digulir. Sampai siap, yang terlihat adalah foto dari adegan yang sama.
- Selama digulir, angin di halaman pembuka dan gerakan air di peta berhenti sejenak (`src/utils/gulir.js`).
- Tanpa WebGL setiap panggung punya gambar pengganti. Untuk mencobanya, tambahkan `?webgl=off`.

Huruf: Plus Jakarta Sans dan Poppins (lisensi OFL).
