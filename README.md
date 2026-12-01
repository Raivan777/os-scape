# OS-Scape: The Core Simulation Game

Aplikasi web simulasi dan visualisasi Sistem Operasi berbasis game interaktif yang memvisualisasikan cara kerja mekanisme inti sistem operasi langkah demi langkah dalam bentuk petualangan melarikan diri dari kapal alien OMNI.

Final Project Mata Kuliah Sistem Operasi — Kategori B (Aplikasi Simulasi Fungsi Sistem Operasi)
Program Studi Informatika, Fakultas Teknik, Universitas Siliwangi (2026)
Dosen Pengampu: Muhammad Sidik Asyaky, S.T., M.T.
Disusun oleh: Kelompok 7

---

## 1. Deskripsi

### Latar Belakang
Konsep inti sistem operasi seperti penjadwalan CPU, alokasi memori, paging, deadlock, struktur direktori, dan sistem berkas berjalan di balik layar pada level kernel sehingga sering terasa abstrak jika hanya dipelajari lewat teks atau perhitungan statis. OS-Scape menggabungkan gameplay platformer 2D dengan simulasi interaktif agar pengguna dapat melihat proses kerja algoritma secara visual, mengubah input sendiri, dan membandingkan metrik kinerjanya langsung di browser.

### Visi dan Tujuan
- Menyediakan media belajar Sistem Operasi berbasis web yang ringan, interaktif, dan mudah diakses tanpa instalasi tambahan.
- Memvisualisasikan cara kerja algoritma dan mekanisme sistem operasi langkah demi langkah.
- Memberikan fitur eksperimen mandiri di mana pengguna dapat mengganti data masukan (*burst time*, ukuran memori, ukuran *page*, matriks *resource*, nama berkas, dsb.) dan langsung mengamati perubahannya.
- Memperlihatkan perbandingan metrik kinerja antar-algoritma serta menguji pemahaman pengguna lewat kuis dan mini-game di setiap stage.

### Sasaran Pengguna
Mahasiswa Informatika / Ilmu Komputer yang sedang menempuh mata kuliah Sistem Operasi, pemula yang belajar arsitektur dan manajemen sumber daya komputer secara mandiri, serta dosen atau asisten sebagai media peraga di kelas.

### Alur Cerita Singkat
Permainan dibuka dengan cutscene **Prolog** (4 adegan) tentang seorang mahasiswa yang diculik pesawat alien sepulang kuliah dan bersembunyi di kapal induk OMNI. Untuk kabur, pemain mengendalikan karakter astronot melewati **6 Stage** modul inti sistem operasi, lalu menutup petualangan lewat cutscene **Epilog** (4 adegan) dan layar kredit Kelompok 7, ditemani audio latar adaptif (`prolog.mp3` dan `bgm.mp3`) serta tombol kontrol mute/unmute global.

### Fitur Utama
- Cutscene pembuka (**Prolog**) dan penutup (**Epilog**) layar penuh dengan efek ketik (*typewriter*) dan kontrol lewati cerita (`ESC`).
- Visualisasi langkah demi langkah pada setiap algoritma/mekanisme dalam panel overlay interaktif.
- Input eksperimen yang dapat diubah pengguna secara langsung di dalam browser.
- Perbandingan metrik kinerja antar-algoritma pada setiap modul.
- Kuis dan mini-game bertema kapal alien di setiap stage.

### Cakupan Stage

| Stage | Modul | Algoritma / Mekanisme | Metrik / Fokus Pembanding | Mini-game / Tantangan |
|---|---|---|---|---|
| 1 | Penjadwalan CPU | FCFS, SJF, Round Robin | *Waiting time*, *turnaround time*, Gantt chart | Alien Reactor Power Distributor |
| 2 | Alokasi Memori Kontigu | First-Fit, Best-Fit, Worst-Fit | Sisa fragmentasi eksternal, proses gagal, utilisasi memori | Cargo Bay Partitioning |
| 3 | Paging Memori (Non-Kontigu) | Pemetaan *page* ke *frame*, *Page Table*, translasi alamat MMU, komparasi ukuran *page* (2 KB, 4 KB, 8 KB) | Fragmentasi internal, ukuran *Page Table*, efisiensi RAM | Page Frame Mapper + Lab Paging |
| 4 | Deadlock dan Sinkronisasi | *Banker's Safety Check*, *Banker's Resource-Request*, *Deadlock Detection*, *Dining Philosophers* (mutex & semaphore) | *Safe sequence*, status aman/tidak aman, siklus ketergantungan | Alien Life-Support Banker |
| 5 | Struktur Direktori | Single-Level, Two-Level (MFD & UFD), Tree-Structured | Jumlah langkah pencarian, kedalaman direktori, *name collision* | Directory Architect + Search Lab |
| 6 | File System (Operasi Berkas & Alokasi Blok) | *Create & Write*, *Read & Reposition (Seek)*, *Delete & Truncate*, *File Table*, dan *Free Bitmap* (`B = 64 byte`, 8 blok) | Perubahan `size`, `cursor`, daftar blok terpakai, sisa blok bebas | Data Fragment Rebuilder (+ mekanik `BOX`, laser, duri, & *jetpack*) |

### Teknologi
- **Framework:** Next.js 14 (App Router) & React 18
- **Bahasa:** TypeScript 5
- **Styling:** Tailwind CSS 4
- **Hosting / Deployment:** Vercel

---

## 2. Cara Instalasi

### Prasyarat
- [Node.js](https://nodejs.org/) versi 18 atau lebih baru (sudah termasuk npm)
- [Git](https://git-scm.com/)
- Browser modern (Chrome, Edge, atau Firefox) pada perangkat laptop atau desktop

### Langkah Instalasi
1. Clone repositori:
   ```bash
   git clone https://github.com/Raivan777/os-scape.git
   cd os-scape
   ```
2. Instal dependensi:
   ```bash
   npm install
   ```
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000` di browser.

### Build Produksi & Pemeriksaan (opsional)
```bash
npx tsc --noEmit
npm run build
npm run start
```

### Jika Terjadi Masalah
- Pastikan versi Node.js sesuai (`node -v`).
- Jika port 3000 sudah dipakai, jalankan `npm run dev -- -p 3001` lalu buka `http://localhost:3001`.
- Jika dependensi bermasalah, hapus folder `node_modules` dan jalankan `npm install` lagi.

---

## 3. Cara Penggunaan

### Alur Umum & Kontrol
1. Buka halaman utama (`/`) untuk melihat **Scene 1 Prolog** lalu klik **Mulai Game** (atau tekan **Lewati Cerita / ESC** untuk langsung menuju Stage 1).
2. Gerakkan karakter astronot dengan papan ketik: `A` / `D` (atau panah kiri/kanan) untuk berjalan, `W` / `Spasi` (atau panah atas) untuk melompat (di beberapa stage termasuk *double-jump* *jetpack*), dan `E` untuk berinteraksi dengan terminal/objek.
3. Baca materi ringkas pada terminal data log di tiap stage, lalu buka panel simulator/laboratorium untuk mengubah parameter masukan dan membandingkan metrik antar-algoritma.
4. Selesaikan kuis serta mini-game di tiap stage untuk membuka laser/portal menuju stage selanjutnya.
5. Setelah menyelesaikan Stage 6 dan masuk ke portal akhir, ikuti **Epilog** hingga layar kredit **Kelompok 7**.

### Panduan Per Stage

- **Stage 1 - Penjadwalan CPU (`app/stage/stage1/page.tsx`):** Atur daftar proses, *burst time*, dan *time quantum* Round Robin, lalu jalankan simulasi FCFS, SJF, dan RR sambil mengamati Gantt chart serta perbandingan rata-rata *waiting time* dan *turnaround time*. Selesaikan mini-game **Alien Reactor Power Distributor** (3 level) untuk membuka portal.
- **Stage 2 - Alokasi Memori Kontigu (`app/stage/stage2/page.tsx`):** Ubah ukuran *hole* memori dan ukuran proses di `MemorySimulatorPanel`, lalu jalankan simulasi langkah demi langkah First-Fit, Best-Fit, dan Worst-Fit untuk melihat sisa fragmentasi eksternal, proses gagal, dan persentase utilisasi memori. Selesaikan mini-game **Cargo Bay Partitioning**.
- **Stage 3 - Paging Memori (`app/stage/stage3/page.tsx`):** Gunakan **Lab Paging** (`PagingLabPanel`) dengan tiga tab interaktif: alokasi proses ke frame RAM fisik dan pembaruan *Page Table*, kalkulator translasi alamat logis ke alamat fisik oleh MMU (`page`, `offset`, `frame`, alamat fisik), serta komparasi ukuran *page* (2 KB, 4 KB, 8 KB) terhadap fragmentasi internal dan ukuran *Page Table*. Selesaikan mini-game **Page Frame Mapper**.
- **Stage 4 - Deadlock dan Sinkronisasi (`app/stage/stage4/page.tsx`):** Uji matriks `Available`, `Max`, dan `Allocation` menggunakan *Banker's Safety Check*, *Banker's Resource-Request*, dan *Deadlock Detection*, serta amati simulasi *Dining Philosophers* dengan solusi asimetris dan *semaphore*. Selesaikan mini-game **Alien Life-Support Banker** dan kuis deadlock.
- **Stage 5 - Struktur Direktori (`app/stage/stage5/page.tsx`):** Bandingkan struktur Single-Level, Two-Level (MFD & UFD), dan Tree-Structured lewat animasi pencarian di **Search Lab** untuk melihat perbedaan jumlah langkah pencarian, kedalaman direktori, dan kasus *name collision*. Selesaikan mini-game **Directory Architect**.
- **Stage 6 - File System (`app/stage/stage6/page.tsx`):** Dorong kotak (`BOX`) ke slot pemicu untuk menonaktifkan laser jalur modul, hindari rintangan duri biru dengan bantuan *double-jump* *jetpack*, lalu selesaikan tiga modul materi & kuis berurutan (*Create & Write File*, *Read & Reposition File*, *Delete & Truncate File*). Setelah itu, selesaikan 6 langkah simulasi `omni.dat` pada mini-game **Data Fragment Rebuilder** untuk melihat pembaruan *File Table* dan *Free Bitmap* (`B = 64 byte`, 8 blok), ambil kunci pembuka portal, dan masuk ke Epilog.

### Ringkasan Struktur Kode
- `app/` — Berisi halaman utama (`app/page.tsx`), layout & pemutar audio global (`app/layout.tsx`), alur cerita (`app/story/prologue/page.tsx`, `app/story/epilogue/page.tsx`), serta halaman gameplay dan logika stage (`app/stage/stage1` hingga `app/stage/stage6`). Logika Stage 1 (CPU) dan Stage 6 (*File System* & *Data Fragment Rebuilder*) dikelola langsung pada halaman stage masing-masing.
- `components/` — Berisi komponen UI yang dipakai ulang, pemutar cerita (`StoryCutscene.tsx`), kontrol musik latar (`GlobalBGMPlayer.tsx`), karakter pemain (`PlayerCharacter.tsx`), terminal materi, panel simulator (`MemorySimulatorPanel.tsx`, `PagingLabPanel.tsx`, `DirectorySearchLab.tsx`), serta modal kuis dan mini-game.
- `utils/` — Berisi fungsi perhitungan murni TypeScript: `memoryLogic.ts` (Stage 2), `pagingLogic.ts` (Stage 3), `deadlockAlgorithms.ts` (Stage 4), `directoryLogic.ts` (Stage 5), serta modul utilitas terpisah `diskAlgorithms.ts` (penjadwalan disk, tidak dipanggil pada rute Stage 6).
- `public/` — Berisi gambar latar tiap level (`stage1bg.jpg`–`stage6bg.jpeg`), sprite animasi astronot, 8 ilustrasi cerita di `public/story/` (`prolog-1.png`–`epilog-4.png`), serta audio latar (`prolog.mp3` dan `bgm.mp3`).

---

## 4. Anggota Kelompok 7

| No | Nama | NPM | Peran | Rincian Tugas dan Kontribusi |
|----|------|-----|-------|------------------------------|
| 1 | Diana Ardelia | 257006111064 | Pengembang Antarmuka dan Logika Deadlock | Membuat algoritma dan tampilan simulasi Stage 4 (*Banker's Safety Check*, *Resource-Request*, *Deadlock Detection*, skenario *Dining Philosophers*) serta mini-game *Life-Support Banker*. |
| 2 | Gemmy Dwirismariyan Hagi | 257006111074 | Integrasi Sistem, Penguji (QA), dan Dokumentasi | Mengembangkan Stage 6 (*File System*: tiga modul operasi berkas, mekanik *box*–laser–*jetpack*, dan mini-game *Data Fragment Rebuilder*), membantu pengujian alur game secara keseluruhan, serta menyusun laporan proyek. |
| 3 | Rama Morista Pratama | 257006111088 | Ketua Kelompok, Pengembang Inti Modul Paging | Mengatur pembagian kerja kelompok, membuat Stage 3 (simulasi *Paging*, kalkulator translasi MMU, perbandingan 3 ukuran *page*, dan Lab Paging kustom), membuat sistem cutscene Prolog/Epilog, serta mengatur deployment ke Vercel. |
| 4 | Fibrilla Putri Aulia Rahman | 257006111096 | Pengembang Inti Struktur Direktori | Membuat logika dan antarmuka Stage 5 (*Single-Level*, *Two-Level*, *Tree-Structured*, dan *Search Lab*) serta mini-game *Directory Architect*. |
| 5 | Lalita Bela | 257006111101 | Pengembang Inti Alokasi Memori | Membuat logika dan tampilan Stage 2 (*First-Fit*, *Best-Fit*, *Worst-Fit*, perhitungan fragmentasi eksternal) serta mini-game *Cargo Bay Partitioning*. |
| 6 | Rafi NurRaivan | 257006111103 | Manajer Proyek, Pengembang Inti | Membuat Stage 1 (*FCFS*, *SJF*, *Round Robin*, Gantt chart, dan mini-game reaktor), mengelola repositori utama GitHub, serta menggabungkan alur navigasi antar-stage. |

---

## 5. Tautan

- Repositori Kode Sumber (GitHub): https://github.com/Raivan777/os-scape
- Aplikasi Web Live (Vercel): https://os-scape.vercel.app
- Video Demo Aplikasi: https://youtu.be/-bhNOLdkC8A?si=wIRf139YURylEn1V
- Laporan Proyek (PDF): https://drive.google.com/drive/folders/1DGy1NF34vdb3R6NifXdi6ZFYpUbfsFLc
