# 🌟 Tugas Harianku (v3.1.0)

> **Aplikasi pencatat kebiasaan baik dan tugas harian anak berbasis web offline dengan arsitektur Modular SOLID (HTML, CSS, JS terpisah), Menu Orang Tua ber-PIN 6 angka, serta analisis perkembangan anak.**

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![Version](https://img.shields.io/badge/Version-3.1.0-blue.svg)]()
[![Platform](https://img.shields.io/badge/Platform-Web%20Offline%20%7C%20HTML%2BCSS%2BJS-zinc.svg)]()

---

## 🌐 Demo Langsung
Kunjungi aplikasi tanpa instalasi: **[https://haziqalamsi-lang.github.io/Tugas-Harianku/](https://haziqalamsi-lang.github.io/Tugas-Harianku/)** *(sesuaikan dengan nama repositori GitHub Anda setelah mengaktifkan GitHub Pages)*

---

## 🌟 Fitur Utama

- **🌅 Pengelompokan Tugas Pagi, Siang & Malam:** Anak mengerjakan daftar tugas harian dan menekan *Sudah selesai* untuk masuk ke status *Menunggu persetujuan*.
- **🧬 Karakter SVG Bertumbuh & Sistem Level:** Setiap 100 XP naik 1 level (sisa XP terbawa), disertai karakter SVG yang berevolusi sesuai level anak tanpa hukuman pengurangan XP.
- **🔥 Streak Minimal 1 Tugas & Lencana:** Ikon streak menyala dengan animasi saat minimal 1 tugas hari itu disetujui orang tua, dilengkapi lencana pencapaian streak 3, 7, dan 30 hari.
- **🎁 Toko Hadiah & Persetujuan Orang Tua:** Anak dapat menukarkan koin yang terkumpul dengan hadiah pilihan orang tua (dilindungi agar saldo koin tidak pernah minus).
- **🪪 Bagikan Kartu Pencapaian (PNG Offline):** Anak dapat meninjau kartu berisi avatar level, streak, XP, dan kata-kata semangat, lalu mengunduhnya sebagai gambar PNG yang selalu sinkron dengan karakter SVG di layar, menyalin teks, atau membagikannya.
- **🔒 Kunci PIN 6 Angka Menu Orang Tua:** PIN dibuat saat aplikasi pertama kali dibuka untuk melindungi menu persetujuan (termasuk tugas hari sebelumnya yang belum diperiksa), pengelolaan tugas, dan analisis. Format `parentPin` tetap kompatibel dengan PIN dan file backup JSON lama.
- **📈 Grafik Garis 2 Versi & Tabel Interaktif:** Grafik garis (*Persentase %* dan *Jumlah tugas selesai*) serta tabel riwayat 7/14/30 hari yang menampilkan daftar tugas sudah dan belum dikerjakan saat ditekan.
- **🕒 Presisi Waktu WIB & Anti-Rollback:** Menggunakan zona waktu **Asia/Jakarta (WIB)** dengan reset otomatis pukul **00.00 WIB** dan proteksi hadiah jika tanggal perangkat dimundurkan.
- **🎨 Mode Gelap, 3 Tipe Font, Aksesibilitas & Audio 0 KB:** Tersedia *Dark Mode*, 3 pilihan gaya huruf offline (*Sans bersih*, *Humanist hangat*, *Editorial klasik*), dukungan `prefers-reduced-motion`, serta nada naik level berbasis *Web Audio API* dengan tombol senyap.
- **💾 Kedaulatan Data (Backup/Restore JSON & Reset):** Mendukung ekspor/impor file JSON (cadangan penuh maupun progres anak saja) dengan sanitasi ketat, reset khusus progres anak, dan atur ulang semua data tanpa server.

---

## ⚡ Optimasi & Pembaruan Terbaru (v3.1.0)

- **Rendering Halaman Lebih Efisien:** Menggunakan `renderActivePage()` di dalam `renderAll()` sehingga hanya halaman yang sedang aktif yang dirender ulang (bukan semua halaman sekaligus termasuk grafik SVG dan tabel analisis).
- **Single Source of Truth Karakter SVG → Canvas:** `buildCharacterSVG()` dipindahkan ke utilitas bersama dan duplikasi `drawCharacterOnCanvas()` dihapus (-55 baris kode), sehingga kartu PNG selalu identik dengan tampilan karakter di antarmuka (termasuk bintang pada ikat kepala di level ≥ 5).
- **Reuse `AudioContext`:** `createWebAudioSoundService()` menggunakan ulang satu instance `AudioContext` (*lazy init* + `resume()` saat *suspended*) untuk mencegah penumpukan resource audio.
- **Penyimpanan Timestamp Anti-Rollback Lebih Akurat:** `maxTimestampMs` disimpan otomatis ke `localStorage` setiap 1 menit saat tab aktif, serta pada event `beforeunload` dan `visibilitychange` (selama jam perangkat tidak mundur).
- **Sanitasi `taskTemplates` Saat Impor JSON:** Memvalidasi `id`, `title`, `period` (`pagi`/`siang`/`malam`), serta memfilter angka unik hari berlaku `0–6` (otomatis ke semua hari jika kosong).
- **Dukungan `prefers-reduced-motion`:** Penyesuaian otomatis animasi dan transisi di `style.css` bagi pengguna yang sensitif terhadap gerakan.

---

## 🛠️ Tech Stack & Arsitektur

Aplikasi ini dibangun 100% offline dengan arsitektur modular (**SOLID — Dependency Inversion Principle**):

- **Struktur Kode Terpisah:**
  - `index.html` — Struktur semantik antarmuka bersih tanpa framework maupun CDN
  - `style.css` — Skala jarak konsisten 4px, custom scrollbar ramping (6px), Mode Gelap, 3 preset font offline, animasi transisi menu halus, dan dukungan `prefers-reduced-motion`
  - `app.js` — Dipisah menjadi lapisan *Contracts*, *Implementations* (`Clock`, `Storage`, `Sound`, `Domain`, `Analytics`, `Backup`, `ShareCard`), *UI Client*, dan *Composition Root* (terverifikasi sintaks via `node --check`)
- **Visualisasi & Kartu Gambar:** Grafik garis SVG murni & ekspor kartu PNG langsung dari SVG bersama via HTML5 Canvas 2D (bebas library eksternal)
- **Ikon:** 100% SVG Line Icons seragam (`stroke-width="1.5"`, bebas emoji pada antarmuka)
- **Audio Engine:** Web Audio API (sintesis nada 0 KB dengan instance tunggal `AudioContext`)
- **Penyimpanan:** Web Storage API (`localStorage` dibungkus `try/catch`), ekspor/impor JSON mandiri dengan validasi dan sanitasi data

---

## 🚀 Cara Menjalankan Secara Lokal

Tidak membutuhkan Node.js, server backend, internet, atau dependensi apa pun:

1. Clone repositori ini:
   ```bash
   git clone https://github.com/haziqalamsi-lang/Tugas-Harianku.git
