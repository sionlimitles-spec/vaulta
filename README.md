# Vaulta

Aplikasi tabungan pribadi dengan tiga kantong tetap: Dana Darurat, Liburan, dan Gadget. Setiap kantong punya target nominal, cincin progres, dan estimasi bulan tercapai yang dihitung dari riwayat setoran nyata.

Semua data disimpan di `localStorage` perangkat. Tidak ada akun, tidak ada server, tidak ada pelacakan.

- Aplikasi langsung: https://vaulta-tabungan.netlify.app
- Kode sumber: https://github.com/sionlimitles-spec/vaulta

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # hasil produksi di dist/
npm run preview  # pratinjau hasil build di http://127.0.0.1:4173
```

## Struktur

```
src/
  App.jsx                     Orkestrasi state, modal, toast, error boundary
  hooks/useVault.js           Ringkasan kantong, estimasi, persistensi
  lib/pockets.js              Definisi tiga kantong dan data contoh
  lib/storage.js              Baca, validasi, dan simpan localStorage
  lib/backup.js               Ekspor, impor, dan validasi berkas cadangan
  lib/format.js               Rupiah, tanggal, persentase
  components/Dashboard.jsx    Ringkasan total, kartu kantong, riwayat
  components/PocketCard.jsx   Kartu kantong dengan cincin progres
  components/ProgressRing.jsx Cincin SVG beranimasi
  components/TransactionModal.jsx  Formulir setoran, focus trap, Escape
  components/CountUp.jsx      Hitung naik saldo total
  components/Toast.jsx        Notifikasi, termasuk aksi Urungkan
  components/ErrorBoundary.jsx     Layar gagal muat
```

## Perilaku data

- Kunjungan pertama dimulai kosong. Data contoh hanya dimuat lewat tombol "Muat data contoh".
- Entri contoh ditandai `sample: true`. "Hapus data contoh" membuang entri contoh saja, setoran asli tetap utuh.
- Setoran bisa dihapus satu per satu dari riwayat. Penghapusan langsung bisa dibatalkan lewat "Urungkan" pada notifikasi selama 8 detik.
- "Ekspor data" mengunduh berkas `vaulta-YYYY-MM-DD.json`. "Impor data" menggabungkan berkas itu ke data lokal dan melewati entri dengan id yang sudah ada, jadi impor berulang tidak menggandakan setoran.
- Berkas impor divalidasi: harus JSON dengan daftar setoran yang dikenali, maksimal 2 MB dan 5.000 entri. Berkas rusak menampilkan pesan galat dan tidak mengubah data.
- Estimasi memakai laju setoran rata-rata sejak setoran pertama. Butuh minimal 14 hari data; sebelum itu labelnya "Butuh 14 hari data" atau "Belum bisa dihitung", bukan angka karangan.
- Data tersimpan yang rusak tidak ditimpa diam-diam. Aplikasi menampilkan layar galat dengan pilihan muat ulang atau hapus data rusak.

## Keputusan desain

- Neumorphism diminta secara eksplisit, jadi bayangan menjadi identitas permukaan. Untuk menjaga batas kontrol tetap terbaca, setiap kontrol interaktif diberi garis 1px `#64748B`, dan aksi utama memakai bidang aksen solid `#4F46E5` dengan teks putih.
- Palet: permukaan `#E2E8F0`, tinta `#1E293B`, aksen indigo `#4F46E5`, plus merah `#B91C1C` khusus galat. Rasio teks tinta 11,87:1, teks sekunder 6,15:1, aksen 5,10:1, putih di atas aksen 6,29:1.
- Tipografi: Sora untuk angka dan judul karena bentuk geometrisnya tegas, Manrope untuk teks isi karena lebih tenang di ukuran kecil. Keduanya di-host sendiri, tanpa permintaan ke pihak ketiga.
- Dial: ENERGY 2, RHYTHM 2, MOTION 2. Titik fokus tiap layar adalah saldo total.
- FAB diletakkan di kiri bawah karena badge "Powered by Netlify" menempati sudut kanan bawah dan akan menutupi tombol utama. Sheet modal juga menyisakan ruang bawah agar tombol simpan tetap bisa ditekan saat badge aktif.

## Batasan yang diketahui

- Satu perangkat, satu pengguna. Tidak ada sinkronisasi otomatis antar perangkat; pindah perangkat dilakukan manual lewat ekspor dan impor.
- Setoran bisa dihapus, tetapi belum bisa diedit. Kesalahan nominal diperbaiki dengan hapus lalu catat ulang.
- Estimasi bersifat linear dari rata-rata setoran, bukan prediksi.
- Target kantong masih tetap di kode, belum bisa diubah dari antarmuka.

## Verifikasi

Suite Playwright + axe di `/data/data/com.termux/files/usr/tmp/opencode/te-test/vaulta-test.js` menjalankan 91 pemeriksaan: hitung naik dari nol, skala hover 1.05 dan tekan 0.95, buka/tutup modal, Escape, focus trap, pemulihan fokus, validasi, pemisah ribuan, hapus setoran dan Urungkan, ekspor JSON, impor dan duplikat, berkas impor rusak, persistensi setelah muat ulang, data contoh, data tercampur, data rusak, `prefers-reduced-motion`, axe WCAG 2 A/AA tanpa pelanggaran, serta lebar 320/375/768/1024/1440 tanpa overflow horizontal dan target sentuh minimal 44px. Suite yang sama dijalankan terhadap build lokal dan URL produksi, keduanya 91/91 lulus.
