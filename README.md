# Vaulta

Aplikasi tabungan pribadi per kantong. Tambahkan kantong sesuai kebutuhan, atur target dan foto, catat setoran, dan lihat estimasi tanggal tercapai yang dihitung dari riwayat setoran nyata.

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
  App.jsx                     Orkestrasi state, modal, toast, pengingat, error boundary
  hooks/useVault.js           Ringkasan kantong, estimasi, persistensi
  lib/pockets.js              Kantong bawaan, data contoh, pengaturan awal
  lib/storage.js              Baca, validasi, dan simpan localStorage
  lib/backup.js               Ekspor, impor, dan validasi berkas cadangan
  lib/reminders.js            Jadwal pengingat mingguan dan bulanan
  lib/image.js                Kompresi foto kantong menjadi WebP 320px
  lib/format.js               Mata uang, tanggal, persentase
  components/Dashboard.jsx    Ringkasan total, kartu kantong, riwayat, pengaturan
  components/PocketCard.jsx   Kartu kantong dengan cincin progres
  components/PocketModal.jsx  Tambah/ubah kantong: nama, target, foto, pengingat
  components/ProgressRing.jsx Cincin SVG beranimasi
  components/TransactionModal.jsx  Formulir setoran, focus trap, Escape
  components/CountUp.jsx      Hitung naik saldo total
  components/Toast.jsx        Notifikasi, termasuk aksi Urungkan dan Catat setoran
  components/ErrorBoundary.jsx     Layar gagal muat
public/sw.js                 Service worker shell dan aset untuk mode offline
```

## Fitur

- Kantong bebas: tambah, ubah, dan hapus kantong kosong. Minimal satu kantong tersisa.
- Target, catatan, dan foto per kantong. Foto dipotong persegi dan dikompres menjadi WebP 320px sebelum disimpan.
- Pengingat menabung mingguan atau bulanan per kantong, lengkap dengan hari, tanggal, dan jam.
- Pilihan mata uang: IDR, USD, SGD, EUR, JPY, MYR. Pilihan hanya mengubah format, bukan konversi nilai.
- Cadangan JSON mencakup kantong, setoran, foto, dan pengaturan.

## Perilaku data

- Kunjungan pertama dimulai kosong. Data contoh hanya dimuat lewat tombol "Muat data contoh".
- Entri contoh ditandai `sample: true`. "Hapus data contoh" membuang entri contoh saja, setoran asli tetap utuh.
- Setoran bisa dihapus satu per satu dari riwayat. Penghapusan langsung bisa dibatalkan lewat "Urungkan" pada notifikasi selama 8 detik.
- "Ekspor data" mengunduh berkas `vaulta-YYYY-MM-DD.json` versi 2. "Impor data" menggabungkan kantong dan setoran berdasarkan id, melewati duplikat, serta memakai mata uang dari cadangan.
- Cadangan versi lama yang hanya berisi setoran tetap terbaca; kantong bawaan dipulihkan saat dibutuhkan.
- Berkas impor divalidasi: harus JSON yang dikenali, maksimal 2 MB dan 5.000 entri. Berkas rusak menampilkan pesan galat dan tidak mengubah data.
- Estimasi memakai laju setoran rata-rata sejak setoran pertama. Butuh minimal 14 hari data; sebelum itu labelnya "Butuh 14 hari data" atau "Belum bisa dihitung", bukan angka karangan.
- Pengingat dievaluasi setiap 30 detik selama aplikasi terbuka. Jika jadwal lewat dan belum diumumkan pada periode itu, pengingat muncul sebagai notifikasi browser (bila izin diberikan) dan toast dengan aksi "Catat setoran".
- Setelah shell dan aset termuat sekali, service worker melayani aplikasi saat offline. Data tetap tersimpan di perangkat.
- Data tersimpan yang rusak tidak ditimpa diam-diam. Aplikasi menampilkan layar galat dengan pilihan muat ulang atau hapus data rusak.

## Keputusan desain

- Neumorphism diminta secara eksplisit, jadi bayangan menjadi identitas permukaan. Untuk menjaga batas kontrol tetap terbaca, setiap kontrol interaktif diberi garis 1px `#64748B`, dan aksi utama memakai bidang aksen solid `#4F46E5` dengan teks putih.
- Palet: permukaan `#E2E8F0`, tinta `#1E293B`, aksen indigo `#4F46E5`, plus merah `#B91C1C` khusus galat. Rasio teks tinta 11,87:1, teks sekunder 6,15:1, aksen 5,10:1, putih di atas aksen 6,29:1.
- Tipografi: Sora untuk angka dan judul karena bentuk geometrisnya tegas, Manrope untuk teks isi karena lebih tenang di ukuran kecil. Keduanya di-host sendiri, tanpa permintaan ke pihak ketiga.
- Dial: ENERGY 2, RHYTHM 2, MOTION 2. Titik fokus tiap layar adalah saldo total.
- Tombol "Tambah kantong" berada di header bagian Kantong, bukan FAB kedua, agar satu titik aksi utama tetap jelas.
- FAB diletakkan di kiri bawah karena badge "Powered by Netlify" menempati sudut kanan bawah dan akan menutupi tombol utama. Sheet modal juga menyisakan ruang bawah agar tombol simpan tetap bisa ditekan saat badge aktif.
- Pengingat dijelaskan jujur di formulir: berjalan saat Vaulta terbuka, bukan alarm sistem yang tetap berbunyi setelah aplikasi ditutup.

## Batasan yang diketahui

- Satu perangkat, satu pengguna. Tidak ada sinkronisasi otomatis antar perangkat; pindah perangkat dilakukan manual lewat ekspor dan impor.
- Pengingat tidak berjalan saat aplikasi tertutup. Browser web tidak menyediakan penjadwal alarm latar belakang seperti aplikasi Android.
- Pilihan mata uang tidak mengonversi nilai. Mengubah mata uang hanya mengubah simbol dan pemisah angka.
- Setoran bisa dihapus, tetapi belum bisa diedit. Kesalahan nominal diperbaiki dengan hapus lalu catat ulang.
- Estimasi bersifat linear dari rata-rata setoran, bukan prediksi.
- Foto disimpan sebagai data URL terkompresi, bukan berkas asli.

## Verifikasi

Suite Playwright + axe di `/data/data/com.termux/files/usr/tmp/opencode/te-test/vaulta-test.js` menjalankan 134 pemeriksaan: hitung naik dari nol, skala hover 1.05 dan tekan 0.95, buka/tutup modal, Escape, focus trap, pemulihan fokus, validasi, pemisah ribuan, hapus setoran dan Urungkan, tambah/ubah/hapus kantong, foto kantong, pengingat mingguan dan bulanan, pengingat tidak berulang, pilihan mata uang dan persistensinya, cadangan v2, impor dan duplikat, migrasi cadangan v1, berkas impor rusak, perlindungan kantong terakhir, persistensi setelah muat ulang, data contoh, data tercampur, data rusak, mode offline lewat service worker, axe WCAG 2 A/AA tanpa pelanggaran, serta lebar 320/375/768/1024/1440 tanpa overflow horizontal dan target sentuh minimal 44px. Suite dijalankan dua kali secara lokal, 134/134 lulus, lalu dijalankan kembali terhadap URL produksi setelah deploy.
