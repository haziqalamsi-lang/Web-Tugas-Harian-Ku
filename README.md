# 🌟 Tugas Harianku (v3.0.0)

> **Aplikasi pencatat kebiasaan baik dan tugas harian anak berbasis web offline dengan arsitektur Modular SOLID (HTML, CSS, JS terpisah), Menu Orang Tua ber-PIN 6 angka, serta analisis perkembangan anak.**

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![Version](https://img.shields.io/badge/Version-3.0.0-blue.svg)]()
[![Platform](https://img.shields.io/badge/Platform-Web%20Offline%20%7C%20HTML%2BCSS%2BJS-zinc.svg)]()

---

## 🌐 Demo Langsung
Kunjungi aplikasi tanpa instalasi: **[https://haziqalamsi-lang.github.io/Tugas-Harianku/](https://haziqalamsi-lang.github.io/Web-Tugas-Harian-Ku-V3.0.0/)** *(sesuaikan dengan nama repositori GitHub Anda setelah mengaktifkan GitHub Pages)*

---

## 🌟 Fitur Utama

- **🌅 Pengelompokan Tugas Pagi, Siang & Malam:** Anak mengerjakan daftar tugas harian dan menekan *Sudah selesai* untuk masuk ke status *Menunggu persetujuan*.
- **🧬 Karakter SVG Bertumbuh & Sistem Level:** Setiap 100 XP naik 1 level (sisa XP terbawa), disertai karakter SVG yang berevolusi sesuai level anak tanpa hukuman pengurangan XP.
- **🔥 Streak Minimal 1 Tugas & Lencana:** Ikon streak menyala dengan animasi saat minimal 1 tugas hari itu disetujui orang tua, dilengkapi lencana pencapaian streak 3, 7, dan 30 hari.
- **🎁 Toko Hadiah & Persetujuan Orang Tua:** Anak dapat menukarkan koin yang terkumpul dengan hadiah pilihan orang tua (dilindungi agar saldo koin tidak pernah minus).
- **🪪 Bagikan Kartu Pencapaian (PNG Offline):** Anak dapat meninjau kartu berisi avatar level, streak, XP, dan kata-kata semangat, lalu mengunduhnya sebagai gambar PNG, menyalin teks, atau membagikannya.
- **🔒 Kunci PIN 6 Angka Menu Orang Tua:** PIN dibuat saat aplikasi pertama kali dibuka untuk melindungi menu persetujuan (termasuk tugas hari sebelumnya yang belum diperiksa), pengelolaan tugas, dan analisis.
- **📈 Grafik Garis 2 Versi & Tabel Interaktif:** Grafik garis (*Persentase %* dan *Jumlah tugas selesai*) serta tabel riwayat 7/14/30 hari yang menampilkan daftar tugas sudah dan belum dikerjakan saat ditekan.
- **🕒 Presisi Waktu WIB & Anti-Rollback:** Menggunakan zona waktu **Asia/Jakarta (WIB)** dengan reset otomatis pukul **00.00 WIB** dan proteksi hadiah jika tanggal perangkat dimundurkan.
- **🎨 Mode Gelap, 3 Tipe Font & Audio 0 KB:** Tersedia *Dark Mode*, 3 pilihan gaya huruf offline (*Sans bersih*, *Humanist hangat*, *Editorial klasik*), serta nada naik level berbasis *Web Audio API* dengan tombol senyap.
- **💾 Kedaulatan Data (Backup/Restore JSON & Reset):** Mendukung ekspor/impor file JSON (cadangan penuh maupun progres anak saja), reset khusus progres anak, dan atur ulang semua data tanpa server.

---

## 🛠️ Tech Stack & Arsitektur

Aplikasi ini dibangun 100% offline dengan arsitektur modular (**SOLID — Dependency Inversion Principle**):

- **Struktur Kode Terpisah:**
  - `index.html` — Struktur semantik antarmuka bersih tanpa framework maupun CDN
  - `style.css` — Skala jarak konsisten 4px, custom scrollbar ramping (6px), Mode Gelap, 3 preset font offline, dan animasi transisi menu halus
  - `app.js` — Dipisah menjadi lapisan *Contracts*, *Implementations* (`Clock`, `Storage`, `Sound`, `Domain`, `Analytics`, `Backup`, `ShareCard`), *UI Client*, dan *Composition Root*
- **Visualisasi & Kartu Gambar:** Grafik garis SVG murni & ekspor kartu PNG via HTML5 Canvas 2D (bebas library eksternal)
- **Ikon:** 100% SVG Line Icons seragam (`stroke-width="1.5"`, bebas emoji pada antarmuka)
- **Audio Engine:** Web Audio API (sintesis nada 0 KB tanpa file audio eksternal)
- **Penyimpanan:** Web Storage API (`localStorage` dibungkus `try/catch`), ekspor/impor JSON mandiri

---

## 🚀 Cara Menjalankan Secara Lokal

Tidak membutuhkan Node.js, server backend, internet, atau dependensi apa pun:

1. Clone repositori ini:
   ```bash
   git clone https://haziqalamsi-lang.github.io/Web-Tugas-Harian-Ku-V3.0.0/
