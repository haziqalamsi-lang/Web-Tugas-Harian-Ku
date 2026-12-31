# Tugas Harianku (v3.0.0)

Aplikasi web offline berbahasa Indonesia untuk membantu anak membangun kebiasaan baik setiap hari (pagi, siang, dan malam) dengan sistem persetujuan orang tua, XP, level, koin, dan pelacakan perkembangan.

Dibangun menggunakan **HTML, CSS, dan JavaScript murni** tanpa framework, server, API eksternal, maupun CDN. Dapat langsung dijalankan secara offline hanya dengan mengklik dua kali file `index.html`.

## Fitur Utama

### Halaman Anak
- **Profil & Karakter Bertumbuh:** Menampilkan nama anak, level (naik setiap 100 XP dengan sisa XP terbawa), bar progres XP, jumlah koin, dan karakter SVG yang berkembang seiring kenaikan level.
- **Daftar Tugas Harian (Pagi, Siang, Malam):** Tombol *Sudah selesai* mengubah status tugas menjadi *Menunggu persetujuan*.
- **Streak & Lencana:** Streak harian aktif jika minimal **1 tugas** pada hari itu disetujui oleh orang tua (ikon streak menyala dari abu-abu dengan animasi). Tersedia lencana untuk streak 3, 7, dan 30 hari.
- **Toko Hadiah:** Anak dapat menukar koin yang terkumpul dengan hadiah yang diatur orang tua (koin tidak dapat bernilai minus).
- **Bagikan Kartu Pencapaian:** Pratinjau kartu berisi karakter anak, level, streak, XP, dan kalimat penyemangat yang dapat diunduh sebagai gambar **PNG** secara offline, disalin sebagai teks, atau dibagikan langsung.

### Menu Orang Tua (Dilindungi PIN 6 Angka)
- **PIN Dibuat Saat Pertama Kali Dibuka:** Menu persetujuan, analisis, kelola tugas, dan pengaturan sensitif terkunci dengan PIN 6 angka.
- **Persetujuan Tugas & Hadiah:** Menyetujui atau mengembalikan tugas anak (XP dan koin hanya masuk setelah disetujui, dan hanya sekali). Tugas hari sebelumnya yang belum sempat diperiksa tetap dapat disetujui keesokan harinya.
- **Analisis Perkembangan Anak:**
  - 4 kartu ringkasan (Total XP, Tugas Disetujui, Konsistensi, Streak Terbaik).
  - **Grafik Garis 2 Versi:** Tampilan *Persentase (%)* dan *Jumlah tugas selesai*, dengan rentang 7, 14, dan 30 hari.
  - **Rincian Tugas per Hari:** Menekan titik pada grafik garis atau baris tanggal pada tabel akan menampilkan daftar tugas yang sudah dan belum dikerjakan pada hari tersebut.
- **Kelola Tugas & Hadiah:** Tambah, ubah, atau hapus tugas; atur kelompok waktu, hari berlaku, nilai XP (10–20), koin (5–10), dan daftar hadiah.

### Waktu WIB, Preferensi & Cadangan Data
- **Zona Waktu Asia/Jakarta (WIB):** Jam dan hitung mundur reset harian pukul **00.00 WIB** berjalan otomatis (termasuk saat halaman sedang terbuka atau baru dibuka kembali beberapa hari kemudian), dilengkapi proteksi jika tanggal perangkat dimundurkan.
- **Preferensi Tampilan:** Tersedia **Mode Gelap (Dark Mode)**, tombol pengatur suara perayaan naik level, dan **3 pilihan tipe huruf** (*Sans bersih*, *Humanist hangat*, *Editorial klasik*).
- **Cadangan & Reset Data:** Penyimpanan lokal menggunakan `localStorage` (dibungkus `try/catch`), mendukung ekspor/impor file **JSON** (cadangan penuh maupun progres anak saja), reset khusus progres anak, dan atur ulang semua data.

## Struktur Repositori

```text
.
├── .gitignore
├── LICENSE
├── README.MD
├── app.js        # Logika aplikasi dengan pendekatan SOLID (Contracts, Impl, Client, Composition Root)
├── index.html    # Struktur antarmuka
└── style.css     # Desain responsif, tema terang/gelap, animasi, dan scrollbar
