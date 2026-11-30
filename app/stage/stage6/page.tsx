"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Surface = {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
  thickness?: number;
};

export default function Stage6() {
  const W = 1024;
  const H = 576;

  const router = useRouter();

  const PLAYER_W = 52;
  const PLAYER_H = 56;

  const SPEED = 3.8;
  const JUMP = -9.4;
  const DOUBLE_JUMP = -10.4; // [BARU] dorongan jet untuk jangkauan pijakan tinggi Stage 6
  const GRAVITY = 0.52;
  const MAX_FALL_SPEED = 14;

  // ==========================================
  // 1. PERMUKAAN PIJAKAN
  // ==========================================

  const platforms: Surface[] = [
    // Pijakan kiri atas
    { x1: 58, x2: 166, y1: 108, y2: 108, thickness: 18 },

    // Pijakan kiri atas panjang
    { x1: 126, x2: 375, y1: 203, y2: 203, thickness: 24 },

    // Pijakan kiri tengah
    { x1: 58, x2: 116, y1: 313, y2: 313, thickness: 18 },

    // Pijakan kecil atas tengah
    { x1: 452, x2: 552, y1: 153, y2: 153, thickness: 18 },

    // Pijakan kecil kiri bawah
    { x1: 258, x2: 386, y1: 346, y2: 346, thickness: 20 },

    // Pijakan tengah konsol SJF
    { x1: 406, x2: 559, y1: 269, y2: 269, thickness: 22 },

    // Pijakan pilar tengah kanan
    { x1: 632, x2: 719, y1: 361, y2: 361, thickness: 20 },

    // Pijakan kanan atas
    { x1: 779, x2: 978, y1: 149, y2: 149, thickness: 22 },

    // Pipa kanan tengah - bagian datar atas (sesuai gambar)
    { x1: 766, x2: 820, y1: 312, y2: 312, thickness: 24 },

    // Pipa kanan tengah - bagian diagonal turun (sesuai gambar)
    { x1: 841, x2: 892, y1: 312, y2: 362, thickness: 24 },

    // Pijakan kanan tengah horizontal (di bawah balok hologram)
    { x1: 917, x2: 985, y1: 369, y2: 369, thickness: 25 },
  ];

  // ==========================================
  // 2. PROFIL LANTAI DASAR
  // ==========================================

  // Lantai dibuat terpisah dari pijakan melayang.
  // Koordinat mengikuti kontur lantai pada gambar.

  const floorPoints = [
    // Lantai dasar kiri (area lift kiri)
    { x: 0, y: 535 },
    { x: 146, y: 535 },

    // Naik ke balok/undakan kiri (termasuk blok berduri)
    { x: 166, y: 503 },
    { x: 372, y: 503 },

    // Turun kembali ke lantai dasar
    { x: 400, y: 535 },
    { x: 485, y: 535 },

    // Tanjakan ke lantai tengah
    { x: 520, y: 516 },
    { x: 689, y: 516 },

    // Undakan kanan tengah
    { x: 713, y: 503 },
    { x: 840, y: 503 },

    // Tanjakan ke puncak gundukan kanan
    { x: 872, y: 479 },
    { x: 888, y: 479 },

    // Turun ke lantai lift/portal kanan
    { x: 906, y: 533 },
    { x: 1024, y: 533 },
  ];

  // Menghitung tinggi permukaan lantai berdasarkan posisi X.
  const getFloorY = (x: number): number => {
    const clampedX = Math.max(0, Math.min(W, x));

    for (let i = 0; i < floorPoints.length - 1; i++) {
      const a = floorPoints[i];
      const b = floorPoints[i + 1];

      if (clampedX >= a.x && clampedX <= b.x) {
        const ratio = (clampedX - a.x) / (b.x - a.x);

        return a.y + (b.y - a.y) * ratio;
      }
    }

    return 500;
  };

  // Posisi awal berdasarkan permukaan lantai.
  const SPAWN = {
    x: 64,
    y: getFloorY(64 + PLAYER_W / 2) - PLAYER_H,
  };

  // ==========================================
  // TAHAP 1: KONFIGURASI TITIK & STATE STAGE 6
  // ==========================================

  // Koordinat titik interaksi/portal sesuai tata letak peta Stage 6
  const STAGE6_ZONES = {
    // REVISI: slot dipindah ke panah biru, tengah pijakan lantai (x 400-485)
    pinkSlot: { x: 442, y: 520, radius: 52 }, // Panah biru: slot kotak & laser modul 1-3
    mod1: { x: 905, y: 149, radius: 54 }, // Panah hijau: Modul 1 (Create & Write)
    mod2: { x: 952, y: 369, radius: 54 }, // Panah merah: Modul 2 (Read & Reposition)
    mod3: { x: 952, y: 533, radius: 54 }, // Panah putih: Modul 3 (Delete & Truncate)
    minigame: { x: 255, y: 203, radius: 58 }, // Panah ungu: Mini-game Data Fragment Rebuilder
    key: { x: 88, y: 265, radius: 52 }, // Ruang dibatasi laser putih kiri atas: Kunci pembuka portal keluar
    exitPortal: { x: 108, y: 108, radius: 72 }, // Panah hijau kiri atas: Portal keluar (radius diperbesar)
  };

  // ==========================================
  // TAHAP 2: KOTAK PEMICU & VISUALISASI LASER
  // ==========================================

  const BOX_SIZE = 34;

  // BOX mulai di panah merah, tepat di tengah pijakan (x 258-386, y 346)
  const BOX_SPAWN = {
    x: 322 - BOX_SIZE / 2,
    y: 346 - BOX_SIZE,
  };

  // REVISI: posisi laser mengikuti garis hijau pada gambar
  const LASER_LINES = [
    { id: "laser-m1", group: "modules" as const, x: 786, y: 0, w: 12, h: 140 },
    { id: "laser-m2", group: "modules" as const, x: 788, y: 176, w: 12, h: 129 },
    { id: "laser-m3", group: "modules" as const, x: 744, y: 340, w: 12, h: 160 },
    { id: "laser-key", group: "key" as const, x: 58, y: 218, w: 68, h: 12 },
  ];

  // ==========================================
  // [DURI] RINTANGAN DURI BIRU (ATAS & BAWAH STAGE)
  // ==========================================

  // Ubah ke true untuk melihat kotak hitbox duri saat menyesuaikan posisi.
  const SHOW_SPIKE_HITBOX = false;

  // Setiap duri adalah kotak: x, y = pojok kiri atas; w, h = ukuran.
  // Koordinat dihitung dari gambar latar 1376x768 diskalakan ke 1024x576 (x0,744).
  const SPIKE_ZONES = [
    // Duri biru ATAS (5 duri di bawah balok langit-langit tengah)
    { id: "spike-top", x: 378, y: 42, w: 114, h: 19 },

    // Duri biru BAWAH (6 duri di atas blok lantai kiri bawah)
    { id: "spike-bottom", x: 240, y: 482, w: 126, h: 20 },
  ];

  // ==========================================
  // TAHAP 3: DATA MATERI & KUIS MODUL 1
  // ==========================================

  const MOD1_QUIZ = [
    {
      question:
        "1. Berkas omni.dat belum terdaftar di File Table. Setelah Create File berhasil, bagaimana kondisi entri berkas tersebut?",
      options: [
        "size = 64, cursor = 0, blocks = [0] (langsung dialokasikan 1 blok)",
        "size = 0, cursor = 64, blocks = [] (cursor di akhir blok)",
        "size = 0, cursor = 0, blocks = [] (kosong, belum ada blok)",
      ],
      correctIndex: 2,
      explanation:
        "Create File hanya mendaftarkan entri baru di File Table dengan size = 0, cursor = 0, dan blocks = []. Blok baru dialokasikan nanti saat Write File dijalankan.",
    },
    {
      question:
        "2. Pada Write File, apa arti end_pos dan apa yang terjadi jika blok kosong di free bitmap kurang dari needed_blocks?",
      options: [
        "end_pos = cursor + data_len adalah posisi akhir tulis; jika blok kurang, alokasi dibatalkan (rollback) dan mengembalikan error ruang habis",
        "end_pos = data_len adalah ukuran blok; jika blok kurang, blok berkas lain ditimpa",
        "end_pos = cursor - data_len adalah posisi awal tulis; jika blok kurang, ukuran blok diperbesar otomatis",
      ],
      correctIndex: 0,
      explanation:
        "end_pos = cursor + data_len menunjukkan posisi akhir data yang akan ditulis. Bila free bitmap tidak punya cukup blok kosong, alokasi parsial dibatalkan (rollback) dan sistem mengembalikan error kehabisan ruang.",
    },
    {
      question:
        "3. Dengan B = 64 byte dan 8 blok kosong, berkas omni.dat baru (cursor = 0) ditulis sebanyak 200 byte. Berapa needed_blocks dan berapa blok yang masih bebas setelahnya?",
      options: [
        "needed_blocks = 3, sisa blok bebas = 5",
        "needed_blocks = 4, sisa blok bebas = 4",
        "needed_blocks = 4, sisa blok bebas = 3",
      ],
      correctIndex: 1,
      explanation:
        "end_pos = 0 + 200 = 200. needed_blocks = ceil(200 / 64) = ceil(3,125) = 4. Sisa blok bebas = 8 - 4 = 4.",
    },
  ];

  // ==========================================
  // TAHAP 4: DATA MATERI & KUIS MODUL 2 & 3
  // ==========================================

  const MOD2_QUIZ = [
    {
      question:
        "1. Pada Read File, apa yang terjadi jika length yang diminta lebih besar daripada sisa data dari posisi cursor sampai akhir berkas?",
      options: [
        "Sistem tetap membaca tepat length byte dan sisanya diisi nol",
        "Hanya size - cursor byte yang terbaca (dibatasi akhir berkas), lalu cursor maju sejumlah byte yang terbaca",
        "Operasi selalu ditolak dan cursor dikembalikan ke 0",
      ],
      correctIndex: 1,
      explanation:
        "Jumlah byte yang terbaca dibatasi oleh akhir berkas: bytes_read = min(length, size - cursor). Setelah itu cursor maju sebanyak bytes_read, bukan sebanyak length yang diminta.",
    },
    {
      question:
        "2. Berkas omni.dat berukuran size = 200 byte. Pernyataan mana tentang Reposition File (seek) yang benar?",
      options: [
        "seek ke posisi 250 valid karena berkas otomatis diperpanjang menjadi 250 byte",
        "seek ke posisi -10 valid dan cursor otomatis menjadi 0",
        "seek ke posisi 100 valid (0 <= 100 <= 200): hanya cursor yang berubah, size dan isi data tetap",
      ],
      correctIndex: 2,
      explanation:
        "Seek hanya valid jika 0 <= new_pos <= size. Posisi 250 (melebihi size) dan -10 (negatif) ditolak. Seek ke 100 hanya memindahkan cursor tanpa mengubah size, isi data, maupun alokasi blok.",
    },
    {
      question:
        "3. Berkas omni.dat berukuran size = 200 byte, B = 64. Dilakukan seek(100) lalu Read File sebanyak 50 byte. Pada blok dan offset mana pembacaan dimulai, dan berapa cursor setelah membaca?",
      options: [
        "Blok indeks 1 (blok ke-2), offset 36, cursor akhir = 150",
        "Blok indeks 1 (blok ke-2), offset 36, cursor akhir = 100",
        "Blok indeks 2 (blok ke-3), offset 4, cursor akhir = 150",
      ],
      correctIndex: 0,
      explanation:
        "seek(100) valid karena 0 <= 100 <= 200, jadi cursor = 100. Blok = 100 // 64 = 1 (blok ke-2) dan offset = 100 % 64 = 36. bytes_read = min(50, 200 - 100) = 50, sehingga cursor akhir = 100 + 50 = 150.",
    },
  ];

  const MOD3_QUIZ = [
    {
      question:
        "1. Pada Truncate File dengan new_size lebih kecil dari size, apa yang dilakukan sistem berkas?",
      options: [
        "Seluruh blok dibebaskan lalu entri berkas dihapus dari File Table",
        "Isi berkas dipindahkan ke blok baru sebesar new_size, sedangkan blok lama tetap dimiliki berkas",
        "Blok di luar batas new_size dilepas ke free bitmap, daftar blocks dipangkas, dan cursor disesuaikan agar tidak melebihi new_size",
      ],
      correctIndex: 2,
      explanation:
        "Truncate hanya memotong berkas ke ukuran baru. Blok yang berada di luar batas new_size dikembalikan ke free bitmap, daftar blocks dipangkas, dan cursor disesuaikan (cursor_baru = min(cursor, new_size)). Berkas tetap ada di File Table. Menghapus entri berkas adalah tugas Delete File.",
    },
    {
      question:
        "2. Setelah Delete File untuk omni.dat berhasil dijalankan, bagaimana kondisinya?",
      options: [
        "Seluruh blok milik berkas dibebaskan ke free bitmap, size = 0, cursor = 0, blocks dikosongkan, dan entri dihapus dari File Table",
        "Entri dihapus dari File Table, tetapi blok-blok miliknya tetap ditandai terpakai di free bitmap",
        "Isi blok ditimpa dengan nol, tetapi entri tetap ada di File Table dengan size lama",
      ],
      correctIndex: 0,
      explanation:
        "Delete File membebaskan semua blok milik berkas ke free bitmap, mengosongkan blocks, mengatur size = 0 dan cursor = 0, lalu menghapus entri dari File Table. Jika blok tidak dibebaskan, ruang penyimpanan akan bocor (tidak bisa dipakai lagi).",
    },
    {
      question:
        "3. Berkas omni.dat berukuran size = 200 byte, cursor = 200, memakai 4 blok (B = 64, sisa blok bebas = 4). Dilakukan Truncate ke new_size = 128. Bagaimana kondisinya setelahnya?",
      options: [
        "Tersisa 3 blok, 1 blok dilepas, sisa blok bebas = 5, cursor = 128",
        "Tersisa 2 blok, 2 blok dilepas, sisa blok bebas = 6, cursor = 128",
        "Tersisa 2 blok, 2 blok dilepas, sisa blok bebas = 6, cursor tetap 200",
      ],
      correctIndex: 1,
      explanation:
        "blok_lama = ceil(200 / 64) = 4. blok_baru = ceil(128 / 64) = 2. blok_dilepas = 4 - 2 = 2, sehingga sisa blok bebas = 4 + 2 = 6. Cursor disesuaikan: cursor_baru = min(200, 128) = 128, karena cursor tidak boleh melebihi new_size.",
    },
  ];

  // ==========================================
  // TAHAP 5: DATA MINI-GAME PEMULIHAN omni.dat
  // ==========================================

  // Urutan di array sengaja diacak; urutan benar ditentukan oleh `seq`.
  const MG_OPS = [
    { id: "seek", seq: 3, text: "Seek ke posisi 30" },
    { id: "delete", seq: 6, text: "Delete File" },
    { id: "write", seq: 2, text: "Write File (90 byte)" },
    { id: "truncate", seq: 5, text: "Truncate ke 64 byte" },
    { id: "create", seq: 1, text: "Create File" },
    { id: "read", seq: 4, text: "Read File (40 byte)" },
  ];

  // Penjelasan singkat bila operasi pada posisi ke-N salah
  const MG_ORDER_HINTS = [
    "Create harus pertama: berkas belum terdaftar di File Table, sehingga Write/Seek/Read sebelum Create akan ditolak.",
    "Setelah Create, berkas harus diisi dulu (Write) agar ada data untuk di-seek, dibaca, atau dipotong.",
    "Seek ke posisi 30 hanya valid jika 0 <= new_pos <= size. Sebelum Write, size masih 0 sehingga seek ditolak. Lakukan Seek setelah Write dan sebelum Read.",
    "Read dilakukan setelah Seek, supaya pembacaan dimulai dari cursor yang sudah dipindahkan.",
    "Truncate memotong berkas yang masih ada dan dilakukan sebelum Delete.",
    "Delete adalah langkah terakhir: setelah entri dihapus dari File Table, tidak ada operasi lain yang bisa dilakukan pada berkas.",
  ];

  const MG_INITIAL = {
    size: 0,
    cursor: 0,
    used: [] as number[],
    exists: false,
  };

  const MG_STEPS = [
    {
      title: "Langkah 1 — Create File",
      prompt:
        "Berkas omni.dat belum terdaftar. Setelah Create File berhasil, berapa blok yang sudah dialokasikan?",
      options: ["1 blok", "0 blok", "2 blok"],
      correctIndex: 1,
      explanation:
        "Create hanya mendaftarkan entri baru di File Table: size = 0, cursor = 0, blocks = []. Blok baru dialokasikan saat Write.",
      after: { size: 0, cursor: 0, used: [] as number[], exists: true },
    },
    {
      title: "Langkah 2 — Write File (90 byte)",
      prompt:
        "Write 90 byte dari cursor = 0 (B = 64). Berapa needed_blocks?",
      options: ["1 blok", "3 blok", "2 blok"],
      correctIndex: 2,
      explanation:
        "end_pos = 0 + 90 = 90. needed_blocks = ceil(90 / 64) = ceil(1,41) = 2. Hasil: size = 90, cursor = 90, sisa blok bebas = 8 - 2 = 6.",
      after: { size: 90, cursor: 90, used: [0, 1], exists: true },
    },
    {
      title: "Langkah 3 — Seek ke posisi 30",
      prompt:
        "Berkas size = 90, cursor = 90. Dilakukan seek(30). Berapa cursor setelahnya?",
      options: ["90 (tidak berubah)", "30", "0"],
      correctIndex: 1,
      explanation:
        "Seek valid karena 0 <= 30 <= 90, sehingga cursor = 30. Hanya cursor yang berubah; size, isi data, dan alokasi blok tetap.",
      after: { size: 90, cursor: 30, used: [0, 1], exists: true },
    },
    {
      title: "Langkah 4 — Read File (40 byte)",
      prompt:
        "Read 40 byte dari cursor = 30. Berapa cursor setelah membaca?",
      options: ["40", "90", "70"],
      correctIndex: 2,
      explanation:
        "bytes_read = min(40, 90 - 30) = 40. Pembacaan dimulai di blok 30 // 64 = 0 dengan offset 30 % 64 = 30. Cursor maju sebanyak bytes_read: 30 + 40 = 70.",
      after: { size: 90, cursor: 70, used: [0, 1], exists: true },
    },
    {
      title: "Langkah 5 — Truncate ke 64 byte",
      prompt:
        "Truncate omni.dat (size = 90, cursor = 70) ke new_size = 64. Berapa sisa blok bebas setelahnya?",
      options: ["7 blok", "6 blok", "8 blok"],
      correctIndex: 0,
      explanation:
        "blok_lama = ceil(90 / 64) = 2, blok_baru = ceil(64 / 64) = 1, blok_dilepas = 2 - 1 = 1, sehingga sisa blok bebas = 6 + 1 = 7. Cursor disesuaikan: min(70, 64) = 64.",
      after: { size: 64, cursor: 64, used: [0], exists: true },
    },
    {
      title: "Langkah 6 — Delete File",
      prompt:
        "Delete File omni.dat dijalankan. Bagaimana kondisi akhirnya?",
      options: [
        "7 blok bebas; entri tetap ada di File Table",
        "8 blok bebas; entri dihapus dari File Table",
        "8 blok bebas; entri tetap ada dengan size = 64",
      ],
      correctIndex: 1,
      explanation:
        "Delete membebaskan semua blok milik berkas (1 blok tersisa kembali ke free bitmap, total bebas = 8), mengatur size = 0 dan cursor = 0, lalu menghapus entri dari File Table.",
      after: { size: 0, cursor: 0, used: [] as number[], exists: false },
    },
  ];

  const [mod1Step, setMod1Step] = useState<"materi" | "kuis">("materi");
  const [mod1Answers, setMod1Answers] = useState<(number | null)[]>([
    null,
    null,
    null,
  ]);
  const [mod1Feedback, setMod1Feedback] = useState<string>("");
  const [mod1PassedNotice, setMod1PassedNotice] = useState<boolean>(false);

  // State alur kuis Modul 1 (satu soal per layar, ulang hanya soal salah)
  const [mod1Queue, setMod1Queue] = useState<number[]>([0, 1, 2]);
  const [mod1QPos, setMod1QPos] = useState<number>(0);
  const [mod1Checked, setMod1Checked] = useState<boolean>(false);

  const [mod2Step, setMod2Step] = useState<"materi" | "kuis">("materi");
  const [mod2Answers, setMod2Answers] = useState<(number | null)[]>([
    null,
    null,
    null,
  ]);
  const [mod2Feedback, setMod2Feedback] = useState<string>("");
  const [mod2PassedNotice, setMod2PassedNotice] = useState<boolean>(false);

  // State alur kuis Modul 2 (satu soal per layar, ulang hanya soal salah)
  const [mod2Queue, setMod2Queue] = useState<number[]>([0, 1, 2]);
  const [mod2QPos, setMod2QPos] = useState<number>(0);
  const [mod2Checked, setMod2Checked] = useState<boolean>(false);

  const [mod3Step, setMod3Step] = useState<"materi" | "kuis">("materi");
  const [mod3Answers, setMod3Answers] = useState<(number | null)[]>([
    null,
    null,
    null,
  ]);
  const [mod3Feedback, setMod3Feedback] = useState<string>("");
  const [mod3PassedNotice, setMod3PassedNotice] = useState<boolean>(false);

  // State alur kuis Modul 3 (satu soal per layar, ulang hanya soal salah)
  const [mod3Queue, setMod3Queue] = useState<number[]>([0, 1, 2]);
  const [mod3QPos, setMod3QPos] = useState<number>(0);
  const [mod3Checked, setMod3Checked] = useState<boolean>(false);

  const [selectedFragments, setSelectedFragments] = useState<string[]>([]);
  const [minigameFeedback, setMinigameFeedback] = useState<string>("");
  const [minigamePassedNotice, setMinigamePassedNotice] =
    useState<boolean>(false);

  // State mini-game gabungan: fase urutan operasi lalu fase pilih nilai
  const [mgPhase, setMgPhase] = useState<"order" | "values">("order");
  const [mgStepIdx, setMgStepIdx] = useState<number>(0);
  const [mgChosen, setMgChosen] = useState<number | null>(null);
  const [mgChecked, setMgChecked] = useState<boolean>(false);

  const [laserModulesOpen, setLaserModulesOpen] = useState(false);
  const [mod1Done, setMod1Done] = useState(false);
  const [mod2Done, setMod2Done] = useState(false);
  const [mod3Done, setMod3Done] = useState(false);
  const [minigameDone, setMinigameDone] = useState(false);
  const [laserKeyOpen, setLaserKeyOpen] = useState(false);
  const [hasKey, setHasKey] = useState(false);

  // State animasi saat kunci diperoleh
  const [keyFlash, setKeyFlash] = useState(false);
  const [keyToast, setKeyToast] = useState(false);

  const [boxPos, setBoxPos] = useState({
    x: BOX_SPAWN.x,
    y: BOX_SPAWN.y,
    placed: false,
  });
  const boxRef = useRef(boxPos);
  boxRef.current = boxPos;
  const boxVyRef = useRef(0); // REVISI: kecepatan jatuh BOX

  const [statusMessage, setStatusMessage] = useState<string>(
    "Geser BOX ke SLOT (panah pink) atau tekan E di dekat BOX untuk menonaktifkan laser Modul 1–3."
  );
  const [activePanel, setActivePanel] = useState<string | null>(null);
  const [nearMod1Prompt, setNearMod1Prompt] = useState<string | null>(null);
  const [nearMod2Prompt, setNearMod2Prompt] = useState<string | null>(null);
  const [nearMod3Prompt, setNearMod3Prompt] = useState<string | null>(null);
  const [nearMinigamePrompt, setNearMinigamePrompt] = useState<string | null>(
    null
  );

  const stage6Ref = useRef({
    laserModulesOpen: false,
    mod1Done: false,
    mod2Done: false,
    mod3Done: false,
    minigameDone: false,
    laserKeyOpen: false,
    hasKey: false,
    panelOpen: false,
  });

  stage6Ref.current = {
    laserModulesOpen,
    mod1Done,
    mod2Done,
    mod3Done,
    minigameDone,
    laserKeyOpen,
    hasKey,
    panelOpen: activePanel !== null,
  };

  // ==========================================
  // 3. STATE KARAKTER DAN PERMAINAN
  // ==========================================

  const [player, setPlayer] = useState({
    x: SPAWN.x,
    y: SPAWN.y,
    vy: 0,
    jumping: false,
    canDoubleJump: false, // [BARU]
    doubleJumping: false, // [BARU]
    facingRight: true,
  });

  const playerRef = useRef(player);
  const keys = useRef(new Set<string>());
  const interactPressedRef = useRef(false);
  const jumpPressedRef = useRef(false); // [BARU]
  const [walking, setWalking] = useState(false); // [BARU]
  const [walkFrame, setWalkFrame] = useState(1); // [BARU]
  const walkTimerRef = useRef(0); // [BARU]

  const gateOpen = laserModulesOpen;

  const [enteringPortal, setEnteringPortal] = useState(false);
  const [missionComplete, setMissionComplete] = useState(false);
  const [spikeRespawnNotice, setSpikeRespawnNotice] = useState(false);

  const portalTransitionRef = useRef(false);

  playerRef.current = player;

  const isNearZone = (
    px: number,
    py: number,
    zone: { x: number; y: number; radius: number }
  ): boolean => {
    const centerX = px + PLAYER_W / 2;
    const centerY = py + PLAYER_H / 2;
    const dx = centerX - zone.x;
    const dy = centerY - zone.y;
    return Math.hypot(dx, dy) <= zone.radius;
  };

  const mod1CurrentIdx = mod1Queue[mod1QPos];
  const mod1CurrentQ = MOD1_QUIZ[mod1CurrentIdx];

  // Mulai/ulang kuis Modul 1 dari awal (3 soal)
  const startMod1Quiz = () => {
    setMod1Answers([null, null, null]);
    setMod1Queue([0, 1, 2]);
    setMod1QPos(0);
    setMod1Checked(false);
    setMod1Feedback("");
    setMod1PassedNotice(false);
    setMod1Step("kuis");
  };

  // Periksa jawaban soal yang sedang tampil
  const handleCheckMod1Answer = () => {
    if (mod1Answers[mod1CurrentIdx] === null) {
      setMod1Feedback("Pilih salah satu jawaban terlebih dahulu.");
      return;
    }
    setMod1Feedback("");
    setMod1Checked(true);
  };

  // Lanjut ke soal berikutnya / evaluasi akhir ronde
  const handleNextMod1Question = () => {
    if (mod1QPos < mod1Queue.length - 1) {
      setMod1QPos(mod1QPos + 1);
      setMod1Checked(false);
      setMod1Feedback("");
      return;
    }

    const wrongOnes = mod1Queue.filter(
      (qIdx) => mod1Answers[qIdx] !== MOD1_QUIZ[qIdx].correctIndex
    );

    if (wrongOnes.length === 0) {
      setMod1Done(true);
      setMod1PassedNotice(true);
      setMod1Feedback("");
      setStatusMessage(
        "Modul 1 selesai! Lanjut ke Modul 2 (M2 — panah merah) lalu tekan E untuk mengerjakan Read & Reposition File."
      );
    } else {
      const nextAnswers = [...mod1Answers];
      wrongOnes.forEach((qIdx) => {
        nextAnswers[qIdx] = null;
      });
      setMod1Answers(nextAnswers);
      setMod1Queue(wrongOnes);
      setMod1QPos(0);
      setMod1Checked(false);
      setMod1Feedback(
        `Masih ada ${wrongOnes.length} soal yang salah. Ulangi hanya soal tersebut — kuis lulus jika ketiga soal sudah benar (3/3).`
      );
    }
  };

  const mod2CurrentIdx = mod2Queue[mod2QPos];
  const mod2CurrentQ = MOD2_QUIZ[mod2CurrentIdx];

  // Mulai/ulang kuis Modul 2 dari awal (3 soal)
  const startMod2Quiz = () => {
    setMod2Answers([null, null, null]);
    setMod2Queue([0, 1, 2]);
    setMod2QPos(0);
    setMod2Checked(false);
    setMod2Feedback("");
    setMod2PassedNotice(false);
    setMod2Step("kuis");
  };

  // Periksa jawaban soal yang sedang tampil
  const handleCheckMod2Answer = () => {
    if (mod2Answers[mod2CurrentIdx] === null) {
      setMod2Feedback("Pilih salah satu jawaban terlebih dahulu.");
      return;
    }
    setMod2Feedback("");
    setMod2Checked(true);
  };

  // Lanjut ke soal berikutnya / evaluasi akhir ronde
  const handleNextMod2Question = () => {
    if (mod2QPos < mod2Queue.length - 1) {
      setMod2QPos(mod2QPos + 1);
      setMod2Checked(false);
      setMod2Feedback("");
      return;
    }

    const wrongOnes = mod2Queue.filter(
      (qIdx) => mod2Answers[qIdx] !== MOD2_QUIZ[qIdx].correctIndex
    );

    if (wrongOnes.length === 0) {
      setMod2Done(true);
      setMod2PassedNotice(true);
      setMod2Feedback("");
      setStatusMessage(
        "Modul 2 selesai! Lanjut ke Modul 3 (M3 — panah putih) lalu tekan E untuk mengerjakan Delete & Truncate File."
      );
    } else {
      const nextAnswers = [...mod2Answers];
      wrongOnes.forEach((qIdx) => {
        nextAnswers[qIdx] = null;
      });
      setMod2Answers(nextAnswers);
      setMod2Queue(wrongOnes);
      setMod2QPos(0);
      setMod2Checked(false);
      setMod2Feedback(
        `Masih ada ${wrongOnes.length} soal yang salah. Ulangi hanya soal tersebut — kuis lulus jika ketiga soal sudah benar (3/3).`
      );
    }
  };

  const mod3CurrentIdx = mod3Queue[mod3QPos];
  const mod3CurrentQ = MOD3_QUIZ[mod3CurrentIdx];

  // Mulai/ulang kuis Modul 3 dari awal (3 soal)
  const startMod3Quiz = () => {
    setMod3Answers([null, null, null]);
    setMod3Queue([0, 1, 2]);
    setMod3QPos(0);
    setMod3Checked(false);
    setMod3Feedback("");
    setMod3PassedNotice(false);
    setMod3Step("kuis");
  };

  // Periksa jawaban soal yang sedang tampil
  const handleCheckMod3Answer = () => {
    if (mod3Answers[mod3CurrentIdx] === null) {
      setMod3Feedback("Pilih salah satu jawaban terlebih dahulu.");
      return;
    }
    setMod3Feedback("");
    setMod3Checked(true);
  };

  // Lanjut ke soal berikutnya / evaluasi akhir ronde
  const handleNextMod3Question = () => {
    if (mod3QPos < mod3Queue.length - 1) {
      setMod3QPos(mod3QPos + 1);
      setMod3Checked(false);
      setMod3Feedback("");
      return;
    }

    const wrongOnes = mod3Queue.filter(
      (qIdx) => mod3Answers[qIdx] !== MOD3_QUIZ[qIdx].correctIndex
    );

    if (wrongOnes.length === 0) {
      setMod3Done(true);
      setMod3PassedNotice(true);
      setMod3Feedback("");
      setStatusMessage(
        "Modul 3 selesai! Menuju Mini-game (MG — panah ungu) lalu tekan E untuk memainkan Data Fragment Rebuilder."
      );
    } else {
      const nextAnswers = [...mod3Answers];
      wrongOnes.forEach((qIdx) => {
        nextAnswers[qIdx] = null;
      });
      setMod3Answers(nextAnswers);
      setMod3Queue(wrongOnes);
      setMod3QPos(0);
      setMod3Checked(false);
      setMod3Feedback(
        `Masih ada ${wrongOnes.length} soal yang salah. Ulangi hanya soal tersebut — kuis lulus jika ketiga soal sudah benar (3/3).`
      );
    }
  };

  // Pilih/batalkan operasi pada fase urutan
  const handleToggleFragment = (fragId: string) => {
    if (minigameDone || mgPhase !== "order") return;
    setMinigameFeedback("");
    setSelectedFragments((prev) => {
      if (prev.includes(fragId)) {
        return prev.filter((id) => id !== fragId);
      }
      if (prev.length >= MG_OPS.length) {
        return prev;
      }
      return [...prev, fragId];
    });
  };

  // Verifikasi urutan operasi (fase 1)
  const handleVerifyMinigame = () => {
    if (selectedFragments.length !== MG_OPS.length) {
      setMinigameFeedback(
        `Susun seluruh ${MG_OPS.length} operasi secara berurutan terlebih dahulu.`
      );
      return;
    }

    const expectedOrder = [...MG_OPS]
      .sort((a, b) => a.seq - b.seq)
      .map((op) => op.id);
    const wrongAt = selectedFragments.findIndex(
      (id, idx) => id !== expectedOrder[idx]
    );

    if (wrongAt === -1) {
      setMgPhase("values");
      setMgStepIdx(0);
      setMgChosen(null);
      setMgChecked(false);
      setMinigameFeedback("");
    } else {
      setSelectedFragments([]);
      setMinigameFeedback(
        `Urutan ditolak pada posisi ke-${wrongAt + 1}. ${MG_ORDER_HINTS[wrongAt]} Susunan direset, coba lagi.`
      );
    }
  };

  // Periksa nilai yang dipilih (fase 2)
  const handleCheckMgValue = () => {
    if (mgChosen === null) {
      setMinigameFeedback("Pilih salah satu nilai terlebih dahulu.");
      return;
    }
    setMinigameFeedback("");
    setMgChecked(true);
  };

  // Lanjut ke langkah berikutnya, atau ulangi langkah bila salah
  const handleNextMgStep = () => {
    const step = MG_STEPS[mgStepIdx];

    if (mgChosen !== step.correctIndex) {
      setMgChosen(null);
      setMgChecked(false);
      setMinigameFeedback("");
      return;
    }

    if (mgStepIdx < MG_STEPS.length - 1) {
      setMgStepIdx(mgStepIdx + 1);
      setMgChosen(null);
      setMgChecked(false);
      setMinigameFeedback("");
      return;
    }

    setMgStepIdx(MG_STEPS.length);
    setMgChosen(null);
    setMgChecked(false);
    setMinigameDone(true);
    setLaserKeyOpen(true);
    setMinigamePassedNotice(true);
    setMinigameFeedback(
      "Berkas omni.dat berhasil dipulihkan! Laser ruang kunci kini NONAKTIF."
    );
    setStatusMessage(
      "Mini-game selesai & laser kunci nonaktif! Ambil Kunci (🔑) di kiri atas lalu menuju EXIT."
    );
  };

  // Ulangi mini-game dari fase urutan
  const handleResetMinigame = () => {
    setSelectedFragments([]);
    setMgPhase("order");
    setMgStepIdx(0);
    setMgChosen(null);
    setMgChecked(false);
    setMinigameFeedback("");
  };

  // Nilai turunan untuk tampilan visual blok
  const mgView =
    mgStepIdx === 0
      ? MG_INITIAL
      : MG_STEPS[Math.min(mgStepIdx, MG_STEPS.length) - 1].after;
  const mgStep = MG_STEPS[Math.min(mgStepIdx, MG_STEPS.length - 1)];

  // ==========================================
  // 5. KONTROL KEYBOARD
  // ==========================================

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      if (
        [" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)
      ) {
        event.preventDefault();
      }

      if (key === "e" && !keys.current.has("e")) {
        interactPressedRef.current = true;
      }

      // [BARU] catat penekanan lompat sekali-tekan (abaikan key repeat)
      if (
        (key === "w" || key === "arrowup" || key === " ") &&
        !event.repeat
      ) {
        jumpPressedRef.current = true;
      }

      keys.current.add(key);
    };

    const up = (event: KeyboardEvent) => {
      keys.current.delete(event.key.toLowerCase());
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  // ==========================================
  // 6. FUNGSI COLLISION PIJAKAN
  // ==========================================

  const getPlatformY = (surface: Surface, x: number): number => {
    const sampleX = Math.max(surface.x1, Math.min(surface.x2, x));

    const ratio = (sampleX - surface.x1) / Math.max(1, surface.x2 - surface.x1);

    return surface.y1 + (surface.y2 - surface.y1) * ratio;
  };

  // ==========================================
  // 7. SISTEM PERGERAKAN KARAKTER
  // ==========================================

  useEffect(() => {
    let raf = 0;

    const loop = () => {
      if (!missionComplete) {
        const p = { ...playerRef.current };
        const b = { ...boxRef.current };
        const input = keys.current;
        const st = stage6Ref.current;

        let dx = 0;

        if (!st.panelOpen) {
          // Gerakan kiri
          if (input.has("a") || input.has("arrowleft")) {
            dx -= SPEED;
            p.facingRight = false;
          }

          // Gerakan kanan
          if (input.has("d") || input.has("arrowright")) {
            dx += SPEED;
            p.facingRight = true;
          }

          // [BARU] Lompat ke-2 (jetpack): tekan lompat lagi saat di udara
          if (jumpPressedRef.current && p.jumping && p.canDoubleJump) {
            p.vy = DOUBLE_JUMP;
            p.canDoubleJump = false;
            p.doubleJumping = true;
          }

          // Lompat ke-1
          if (
            (input.has("w") || input.has("arrowup") || input.has(" ")) &&
            !p.jumping
          ) {
            p.vy = JUMP;
            p.jumping = true;
            p.canDoubleJump = true; // [BARU]
            p.doubleJumping = false; // [BARU]
          }
        }

        // [BARU] Input lompat sekali-tekan selalu dikonsumsi tiap frame
        jumpPressedRef.current = false;

        // [BARU] Animasi berlari: ganti frame tiap 120ms saat bergerak
        setWalking(dx !== 0);
        if (dx !== 0) {
          const nowAnim = performance.now();
          if (nowAnim - walkTimerRef.current >= 120) {
            walkTimerRef.current = nowAnim;
            setWalkFrame((f) => (f % 6) + 1);
          }
        } else {
          setWalkFrame(1);
        }

        // Batas horizontal kanvas
        p.x = Math.max(28, Math.min(W - 24 - PLAYER_W, p.x + dx));

        // ==================================
        // DINDING KANAN PIJAKAN KIRI TENGAH
        // ==================================

        const leftLedgeWall = {
          x: 116,
          y: 240,
          w: 32,
          h: 112,
        };

        const hitLedgeWallX =
          p.x + PLAYER_W > leftLedgeWall.x &&
          p.x < leftLedgeWall.x + leftLedgeWall.w;

        const hitLedgeWallY =
          p.y + PLAYER_H - 2 > leftLedgeWall.y &&
          p.y + 2 < leftLedgeWall.y + leftLedgeWall.h;

        if (hitLedgeWallX && hitLedgeWallY) {
          const playerMidX = p.x + PLAYER_W / 2;
          const wallMidX = leftLedgeWall.x + leftLedgeWall.w / 2;

          if (playerMidX < wallMidX) {
            p.x = leftLedgeWall.x - PLAYER_W;
          } else {
            p.x = leftLedgeWall.x + leftLedgeWall.w;
          }
        }

        // ==================================
        // COLLISION DINDING LASER AKTIF
        // ==================================

        for (const laser of LASER_LINES) {
          const isOpen =
            laser.group === "modules" ? st.laserModulesOpen : st.laserKeyOpen;
          if (isOpen) continue;

          // Laser horizontal diperlakukan sebagai lantai, bukan dinding samping
          if (laser.w > laser.h) continue;

          const hitLaserX =
            p.x + PLAYER_W > laser.x && p.x < laser.x + laser.w;
          const hitLaserY =
            p.y + PLAYER_H - 2 > laser.y && p.y + 2 < laser.y + laser.h;

          if (hitLaserX && hitLaserY) {
            const playerMidX = p.x + PLAYER_W / 2;
            const laserMidX = laser.x + laser.w / 2;

            if (playerMidX < laserMidX) {
              p.x = laser.x - PLAYER_W;
            } else {
              p.x = laser.x + laser.w;
            }
          }
        }

        // ==================================
        // GRAVITASI
        // ==================================

        const oldTop = p.y;
        const oldBottom = p.y + PLAYER_H;

        p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY);

        p.y += p.vy;

        // Batas atas layar
        if (p.y < 0) {
          p.y = 0;

          if (p.vy < 0) {
            p.vy = 0;
          }
        }

        // ==================================
        // COLLISION PIJAKAN DAN LANTAI
        // ==================================

        // Laser horizontal yang masih aktif menjadi permukaan pijakan
        const laserSurfaces: Surface[] = LASER_LINES.filter(
          (l) =>
            l.w > l.h &&
            !(l.group === "modules" ? st.laserModulesOpen : st.laserKeyOpen)
        ).map((l) => ({
          x1: l.x,
          x2: l.x + l.w,
          y1: l.y,
          y2: l.y,
          thickness: l.h,
        }));
        const allSurfaces: Surface[] = [...platforms, ...laserSurfaces];

        let landed = false;
        let landingY: number | null = null;

        const newTop = p.y;
        const newBottom = p.y + PLAYER_H;

        // Area kaki karakter, bukan hanya titik tengah.
        const footLeft = p.x + 5;
        const footRight = p.x + PLAYER_W - 5;
        const footCenter = p.x + PLAYER_W / 2;

        // Collision sisi bawah pijakan saat karakter meloncat ke atas
        if (p.vy < 0) {
          let ceilingY: number | null = null;

          for (const surface of allSurfaces) {
            const overlapsX = footRight > surface.x1 && footLeft < surface.x2;

            if (!overlapsX) continue;

            const surfaceTop = getPlatformY(surface, footCenter);
            const surfaceBottom = surfaceTop + (surface.thickness ?? 18);

            const hitFromBelow =
              oldTop >= surfaceBottom - 4 && newTop <= surfaceBottom;

            if (hitFromBelow) {
              if (ceilingY === null || surfaceBottom > ceilingY) {
                ceilingY = surfaceBottom;
              }
            }
          }

          if (ceilingY !== null) {
            p.y = ceilingY;
            p.vy = 0;
          }
        }

        if (p.vy >= 0) {
          // ------------------------------
          // A. Collision pijakan melayang
          // ------------------------------

          for (const surface of allSurfaces) {
            const overlapsX = footRight > surface.x1 && footLeft < surface.x2;

            if (!overlapsX) continue;

            const surfaceY = getPlatformY(surface, footCenter);

            const crossedFromAbove =
              oldBottom <= surfaceY + Math.max(16, p.vy + 10) &&
              newBottom >= surfaceY - 2;

            const walkingAlongSurface =
              !p.jumping &&
              Math.abs(oldBottom - surfaceY) <= 18 &&
              Math.abs(newBottom - surfaceY) <= 24;

            if (crossedFromAbove || walkingAlongSurface) {
              if (landingY === null || surfaceY < landingY) {
                landingY = surfaceY;
              }
            }
          }

          // ------------------------------
          // B. Collision lantai dasar
          // ------------------------------

          const floorY = getFloorY(footCenter);

          const crossedFloor =
            oldBottom <= floorY + Math.max(16, p.vy + 10) &&
            newBottom >= floorY - 2;

          const walkingAlongFloor =
            !p.jumping &&
            Math.abs(oldBottom - floorY) <= 18 &&
            Math.abs(newBottom - floorY) <= 24;

          if (
            (crossedFloor || walkingAlongFloor) &&
            (landingY === null || floorY < landingY)
          ) {
            landingY = floorY;
          }

          // ------------------------------
          // C. Posisi ketika mendarat
          // ------------------------------

          if (landingY !== null) {
            p.y = landingY - PLAYER_H;
            p.vy = 0;
            p.jumping = false;
            p.canDoubleJump = false; // [BARU]
            p.doubleJumping = false; // [BARU]
            landed = true;
          }
        }

        if (!landed && p.vy > 0) {
          p.jumping = true;
        }

        // ==================================
        // PENGAMAN KARAKTER
        // ==================================

        // Jika karakter keluar dari layar karena
        // kegagalan collision, kembalikan ke spawn.

        if (p.y > H + PLAYER_H) {
          p.x = SPAWN.x;
          p.y = SPAWN.y;
          p.vy = 0;
          p.jumping = false;
          p.canDoubleJump = false; // [BARU]
          p.doubleJumping = false; // [BARU]

          p.facingRight = true;
        }

        // ==================================
        // [DURI] RINTANGAN DURI BIRU
        // ==================================

        // Hitbox pemain dibuat sedikit lebih kecil agar tidak terlalu "kejam".
        const hurtLeft = p.x + 10;
        const hurtRight = p.x + PLAYER_W - 10;
        const hurtTop = p.y + 8;
        const hurtBottom = p.y + PLAYER_H - 4;

        const hitSpike = SPIKE_ZONES.some(
          (s) =>
            hurtRight > s.x &&
            hurtLeft < s.x + s.w &&
            hurtBottom > s.y &&
            hurtTop < s.y + s.h
        );

        if (hitSpike) {
          // Hanya posisi/gerak pemain yang direset.
          // Progres (modul, mini-game, kunci, laser, BOX) tidak disentuh.
          p.x = SPAWN.x;
          p.y = SPAWN.y;
          p.vy = 0;
          p.jumping = false;
          p.canDoubleJump = false;
          p.doubleJumping = false;
          p.facingRight = true;

          setSpikeRespawnNotice(true);
          setStatusMessage(
            "Terkena duri! Kembali ke titik awal — progres Anda tetap tersimpan."
          );
        }

        // ==================================
        // TAHAP 2: GESER KOTAK KE PANAH PINK
        // ==================================

        const nearBox =
          Math.hypot(
            p.x + PLAYER_W / 2 - (b.x + BOX_SIZE / 2),
            p.y + PLAYER_H / 2 - (b.y + BOX_SIZE / 2)
          ) <= 64;

        // REVISI: dorong BOX hanya secara horizontal
        if (!b.placed && nearBox && dx !== 0) {
          b.x = Math.max(28, Math.min(W - 24 - BOX_SIZE, b.x + dx));
        }

        // REVISI: gravitasi + collision pijakan untuk BOX
        if (!b.placed) {
          const boxOldBottom = b.y + BOX_SIZE;
          boxVyRef.current = Math.min(
            MAX_FALL_SPEED,
            boxVyRef.current + GRAVITY
          );
          const boxNewBottom = boxOldBottom + boxVyRef.current;
          const boxCenterX = b.x + BOX_SIZE / 2;

          let boxSupportY: number | null = null;

          for (const surface of platforms) {
            if (boxCenterX < surface.x1 || boxCenterX > surface.x2) continue;

            const sy = getPlatformY(surface, boxCenterX);

            if (boxOldBottom <= sy + 6 && boxNewBottom >= sy) {
              if (boxSupportY === null || sy < boxSupportY) {
                boxSupportY = sy;
              }
            }
          }

          const boxFloorY = getFloorY(boxCenterX);

          if (boxOldBottom <= boxFloorY + 10 && boxNewBottom >= boxFloorY) {
            if (boxSupportY === null || boxFloorY < boxSupportY) {
              boxSupportY = boxFloorY;
            }
          }

          let boxOnFloor = false;

          if (boxSupportY !== null) {
            b.y = boxSupportY - BOX_SIZE;
            boxVyRef.current = 0;
            boxOnFloor = Math.abs(boxSupportY - boxFloorY) <= 4;
          } else {
            b.y = boxNewBottom - BOX_SIZE;
          }

          // BOX masuk SLOT hanya jika sudah menapak di lantai (bukan saat melayang)
          const reachedSlot =
            boxOnFloor &&
            Math.abs(b.x + BOX_SIZE / 2 - STAGE6_ZONES.pinkSlot.x) <= 28;

          if (reachedSlot) {
            b.x = STAGE6_ZONES.pinkSlot.x - BOX_SIZE / 2;
            b.y = getFloorY(b.x + BOX_SIZE / 2) - BOX_SIZE;
            b.placed = true;
            boxVyRef.current = 0;
            setLaserModulesOpen(true);
            setStatusMessage(
              "Kotak terpasang di SLOT! Seluruh pembatas laser Modul 1–3 kini NONAKTIF."
            );
          }

          boxRef.current = b;
          setBoxPos(b);
        }

        // Petunjuk tombol interaksi saat berada di dekat Modul 1 (M1)
        if (!st.panelOpen && isNearZone(p.x, p.y, STAGE6_ZONES.mod1)) {
          setNearMod1Prompt(
            st.laserModulesOpen
              ? "Tekan [E] untuk mulai Modul 1: Create & Write File"
              : "Tekan [E] — Laser M1–M3 aktif (tempatkan BOX ke SLOT dulu)"
          );
        } else {
          setNearMod1Prompt(null);
        }

        // Petunjuk tombol interaksi saat berada di dekat Modul 2 (M2)
        if (!st.panelOpen && isNearZone(p.x, p.y, STAGE6_ZONES.mod2)) {
          setNearMod2Prompt(
            st.mod1Done
              ? "Tekan [E] untuk mulai Modul 2: Read & Reposition File"
              : "Tekan [E] — Selesaikan Modul 1 (M1) terlebih dahulu"
          );
        } else {
          setNearMod2Prompt(null);
        }

        // Petunjuk tombol interaksi saat berada di dekat Modul 3 (M3)
        if (!st.panelOpen && isNearZone(p.x, p.y, STAGE6_ZONES.mod3)) {
          setNearMod3Prompt(
            st.mod2Done
              ? "Tekan [E] untuk mulai Modul 3: Delete & Truncate File"
              : "Tekan [E] — Selesaikan Modul 2 (M2) terlebih dahulu"
          );
        } else {
          setNearMod3Prompt(null);
        }

        // Petunjuk tombol interaksi saat berada di dekat Mini-game (MG)
        if (!st.panelOpen && isNearZone(p.x, p.y, STAGE6_ZONES.minigame)) {
          setNearMinigamePrompt(
            st.mod1Done && st.mod2Done && st.mod3Done
              ? "Tekan [E] untuk mulai Mini-game: Data Fragment Rebuilder"
              : "Tekan [E] — Selesaikan Modul 1, 2, dan 3 terlebih dahulu"
          );
        } else {
          setNearMinigamePrompt(null);
        }

        // ==================================
        // INTERAKSI TOMBOL E (TAHAP 1, 2, 3, 4 & 5)
        // ==================================

        if (interactPressedRef.current) {
          interactPressedRef.current = false;

          if (!b.placed && nearBox) {
            const snappedX = STAGE6_ZONES.pinkSlot.x - BOX_SIZE / 2;
            const snappedY = getFloorY(snappedX + BOX_SIZE / 2) - BOX_SIZE;
            const updatedBox = { x: snappedX, y: snappedY, placed: true };
            boxRef.current = updatedBox;
            setBoxPos(updatedBox);
            setLaserModulesOpen(true);
            setStatusMessage(
              "Kotak terpasang di SLOT! Seluruh pembatas laser Modul 1–3 kini NONAKTIF."
            );
          } else if (isNearZone(p.x, p.y, STAGE6_ZONES.pinkSlot)) {
            setActivePanel("pinkSlot");
          } else if (isNearZone(p.x, p.y, STAGE6_ZONES.mod1)) {
            if (!st.laserModulesOpen) {
              setStatusMessage(
                "Laser jalur Modul 1–3 masih aktif. Tempatkan kotak di panah pink terlebih dahulu."
              );
            } else {
              setMod1Step("materi");
              setMod1Feedback("");
              setMod1PassedNotice(false);
              setActivePanel("mod1");
            }
          } else if (isNearZone(p.x, p.y, STAGE6_ZONES.mod2)) {
            if (!st.mod1Done) {
              setStatusMessage(
                "Modul 2 terkunci: selesaikan Modul 1 terlebih dahulu."
              );
            } else {
              setMod2Step("materi");
              setMod2Feedback("");
              setMod2PassedNotice(false);
              setActivePanel("mod2");
            }
          } else if (isNearZone(p.x, p.y, STAGE6_ZONES.mod3)) {
            if (!st.mod2Done) {
              setStatusMessage(
                "Modul 3 terkunci: selesaikan Modul 2 terlebih dahulu."
              );
            } else {
              setMod3Step("materi");
              setMod3Feedback("");
              setMod3PassedNotice(false);
              setActivePanel("mod3");
            }
          } else if (isNearZone(p.x, p.y, STAGE6_ZONES.minigame)) {
            if (!(st.mod1Done && st.mod2Done && st.mod3Done)) {
              setStatusMessage(
                "Mini-game terkunci: selesaikan Modul 1, Modul 2, dan Modul 3 terlebih dahulu."
              );
            } else {
              if (!st.minigameDone) {
                setSelectedFragments([]);
              }
              setMinigameFeedback("");
              setMinigamePassedNotice(false);
              setActivePanel("minigame");
            }
          } else if (isNearZone(p.x, p.y, STAGE6_ZONES.key)) {
            if (!st.minigameDone || !st.laserKeyOpen) {
              setStatusMessage(
                "Ruang kunci masih dibatasi laser: selesaikan mini-game terlebih dahulu."
              );
            } else if (!st.hasKey) {
              stage6Ref.current.hasKey = true; // langsung, tanpa menunggu render
              setHasKey(true);
              setKeyFlash(true);
              setKeyToast(true);
              window.setTimeout(() => setKeyFlash(false), 1000);
              window.setTimeout(() => setKeyToast(false), 3200);
              setStatusMessage(
                "Kunci berhasil diambil! Menuju portal keluar di kiri atas."
              );
            }
          }
        }

        // ==================================
        // PORTAL KELUAR (KIRI ATAS - PANAH HIJAU)
        // ==================================

        if (
          isNearZone(p.x, p.y, STAGE6_ZONES.exitPortal) &&
          !portalTransitionRef.current
        ) {
          if (st.hasKey) {
            portalTransitionRef.current = true;

            setEnteringPortal(true);

            window.setTimeout(() => {
              setMissionComplete(true);
            }, 900);
          } else {
            setStatusMessage(
              "Portal keluar terkunci: ambil kunci di ruang ber-laser terlebih dahulu."
            );
          }
        }

        playerRef.current = p;
        setPlayer(p);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(raf);
  }, [missionComplete]);

  // ==========================================
  // 8. REDIRECT OTOMATIS KE CERITA EPILOG
  // ==========================================

  useEffect(() => {
    if (!missionComplete) return;
    const t = window.setTimeout(() => {
      router.push("/story/epilogue");
    }, 2500);
    return () => window.clearTimeout(t);
  }, [missionComplete, router]);

  useEffect(() => {
    if (!spikeRespawnNotice) return;
    const t = window.setTimeout(() => {
      setSpikeRespawnNotice(false);
    }, 1800);
    return () => window.clearTimeout(t);
  }, [spikeRespawnNotice]);

  // ==========================================
  // 10. TAMPILAN MISI SELESAI
  // ==========================================

  if (missionComplete) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#060411] p-4 text-white">
        <div className="max-w-md w-full rounded-2xl border border-cyan-500/40 bg-black/85 p-8 text-center shadow-[0_0_60px_rgba(34,211,238,0.3)] backdrop-blur-md">
          <span className="text-6xl block mb-4 animate-bounce">🚀</span>

          <h1 className="text-2xl font-bold font-mono text-cyan-300 mb-2">
            MISI SELESAI!
          </h1>

          <p className="text-sm text-gray-300 mb-6">
            Anda berhasil meretas modul inti OMNI dan mencapai ruang pelarian kapal alien!
          </p>

          <p className="text-xs text-cyan-300/80 mb-4 animate-pulse">
            Mengalihkan ke cerita epilog...
          </p>

          <div className="flex flex-col gap-3">
            <Link
              href="/story/epilogue"
              className="rounded-xl border border-cyan-400 bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 font-mono text-sm font-bold text-black uppercase tracking-wider shadow-[0_0_20px_rgba(34,211,238,0.4)] hover:brightness-110 transition"
            >
              🎬 Tonton Cerita Epilog (Tamat) ➔
            </Link>

            <Link
              href="/stage/stage5"
              className="rounded-xl border border-cyan-400/40 bg-cyan-950/60 px-5 py-2.5 font-mono text-xs font-bold text-cyan-300 hover:bg-cyan-900/60 transition"
            >
              ← Kembali ke Stage 5
            </Link>

            <Link
              href="/"
              className="rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 font-mono text-xs font-bold text-gray-300 hover:bg-white/20 transition"
            >
              Kembali ke Menu Utama
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // ==========================================
  // 11. TAMPILAN UTAMA STAGE 6
  // ==========================================

  // [BARU] Pilihan sprite karakter: semua kondisi memakai satu <img> berukuran sama
  const isRunSprite = walking && !player.jumping && !player.doubleJumping;
  const playerSpriteSrc = player.doubleJumping
    ? `/jetpack-${(Math.floor(Date.now() / 100) % 2) + 1}.png`
    : player.jumping
    ? "/jump-1.png"
    : walking
    ? player.facingRight
      ? `/walk-r-${walkFrame}.png`
      : `/walk-l-${walkFrame}.png`
    : "/idle.png";

  return (
    <main className="min-h-screen bg-[#030712] text-white flex flex-col items-center justify-center p-3">
      {/* Header */}
      <header className="mb-3 flex w-[1024px] items-center justify-between rounded-xl border border-cyan-400/30 bg-slate-950/80 px-5 py-2 text-xs">
        <strong className="text-amber-300 tracking-widest">
          OS-SCAPE // STAGE 6
        </strong>

        <span>A / D: Jalan • W / Spasi: Lompat • E: Interaksi</span>

        <span className={gateOpen ? "text-emerald-300" : "text-amber-300"}>
          LASER MODUL 1–3: {gateOpen ? "NONAKTIF" : "AKTIF"} • KUNCI:{" "}
          {hasKey ? "DIMILIKI" : "BELUM"}
        </span>
      </header>

      {/* Area permainan */}
      <section
        className="relative overflow-hidden border-2 border-cyan-400/30 bg-slate-900 shadow-[0_0_45px_#000]"
        style={{
          width: W,
          height: H,
          backgroundImage: "url('/stage6bg.jpeg')",
          backgroundSize: "100% 100%",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        {/* Slot target kotak panah pink */}
        <div
          style={{
            left: STAGE6_ZONES.pinkSlot.x - BOX_SIZE / 2,
            top: getFloorY(STAGE6_ZONES.pinkSlot.x) - BOX_SIZE,
            width: BOX_SIZE,
            height: BOX_SIZE,
          }}
          className="pointer-events-none absolute rounded border border-dashed border-pink-400/90 bg-pink-500/15 flex items-center justify-center text-[9px] font-mono text-pink-200"
        >
          SLOT
        </div>

        {/* Kotak pemicu laser modul 1-3 */}
        <div
          style={{
            left: boxPos.x,
            top: boxPos.y,
            width: BOX_SIZE,
            height: BOX_SIZE,
          }}
          className={`pointer-events-none absolute rounded border-2 flex items-center justify-center text-[10px] font-mono font-bold ${
            boxPos.placed
              ? "border-emerald-300 bg-emerald-500/35 text-emerald-100"
              : "border-pink-400 bg-pink-500/35 text-pink-100"
          }`}
        >
          BOX
        </div>

        {/* Pembatas laser futuristik dengan warna khusus setiap modul */}
        {LASER_LINES.map((laser) => {
          const isOpen =
            laser.group === "modules" ? laserModulesOpen : laserKeyOpen;
          if (isOpen) return null;

          const laserColor =
            laser.id === "laser-m1"
              ? "#39ff88"
              : laser.id === "laser-m2"
              ? "#ff334f"
              : laser.id === "laser-m3"
              ? "#f8fafc"
              : "#38bdf8";

          const laserGlow =
            laser.id === "laser-m1"
              ? "rgba(57,255,136,0.95)"
              : laser.id === "laser-m2"
              ? "rgba(255,51,79,0.95)"
              : laser.id === "laser-m3"
              ? "rgba(248,250,252,0.95)"
              : "rgba(56,189,248,0.95)";

          return (
            <div
              key={laser.id}
              style={{
                left: laser.x - (laser.w > laser.h ? 0 : 3),
                top: laser.y - (laser.w > laser.h ? 3 : 0),
                width: laser.w + (laser.w > laser.h ? 0 : 6),
                height: laser.h + (laser.w > laser.h ? 6 : 0),
                background: laserColor,
                boxShadow: `0 0 5px ${laserGlow}, 0 0 12px ${laserGlow}, 0 0 24px ${laserGlow}`,
                opacity: 0.9,
              }}
              className="pointer-events-none absolute rounded-full"
            >
              <div
                style={{
                  position: "absolute",
                  inset: laser.w > laser.h ? "4px 0" : "0 4px",
                  borderRadius: "9999px",
                  background:
                    laser.w > laser.h
                      ? `linear-gradient(90deg, transparent, ${laserColor}, #ffffff, ${laserColor}, transparent)`
                      : `linear-gradient(180deg, transparent, ${laserColor}, #ffffff, ${laserColor}, transparent)`,
                  boxShadow: `0 0 8px #ffffff, 0 0 16px ${laserGlow}`,
                }}
              />
            </div>
          );
        })}

        {/* [DURI] Hitbox duri (debug) */}
        {SHOW_SPIKE_HITBOX &&
          SPIKE_ZONES.map((s) => (
            <div
              key={s.id}
              style={{ left: s.x, top: s.y, width: s.w, height: s.h }}
              className="pointer-events-none absolute border border-red-400 bg-red-500/30"
            />
          ))}

        {/* Marker titik M1, M2, M3, MG, Kunci, Portal */}
        <div
          style={{ left: STAGE6_ZONES.mod1.x - 12, top: STAGE6_ZONES.mod1.y - 28 }}
          className="pointer-events-none absolute h-6 w-6 rounded-full border border-emerald-300 bg-emerald-500/30 flex items-center justify-center text-[9px] font-mono font-bold text-emerald-100"
        >
          M1
        </div>
        {nearMod1Prompt && (
          <div
            style={{
              left: Math.min(
                W - 290,
                Math.max(24, STAGE6_ZONES.mod1.x - 125)
              ),
              top: Math.max(12, STAGE6_ZONES.mod1.y - 62),
            }}
            className="pointer-events-none absolute z-10 rounded-md border border-emerald-300/80 bg-slate-950/95 px-2.5 py-1 font-mono text-[10px] text-emerald-200 shadow"
          >
            {nearMod1Prompt}
          </div>
        )}
        <div
          style={{ left: STAGE6_ZONES.mod2.x - 12, top: STAGE6_ZONES.mod2.y - 28 }}
          className="pointer-events-none absolute h-6 w-6 rounded-full border border-rose-300 bg-rose-500/30 flex items-center justify-center text-[9px] font-mono font-bold text-rose-100"
        >
          M2
        </div>
        {nearMod2Prompt && (
          <div
            style={{
              left: Math.min(
                W - 295,
                Math.max(24, STAGE6_ZONES.mod2.x - 140)
              ),
              top: Math.max(12, STAGE6_ZONES.mod2.y - 62),
            }}
            className="pointer-events-none absolute z-10 rounded-md border border-rose-300/80 bg-slate-950/95 px-2.5 py-1 font-mono text-[10px] text-rose-200 shadow"
          >
            {nearMod2Prompt}
          </div>
        )}
        <div
          style={{ left: STAGE6_ZONES.mod3.x - 12, top: STAGE6_ZONES.mod3.y - 28 }}
          className="pointer-events-none absolute h-6 w-6 rounded-full border border-white bg-white/25 flex items-center justify-center text-[9px] font-mono font-bold text-white"
        >
          M3
        </div>
        {nearMod3Prompt && (
          <div
            style={{
              left: Math.min(
                W - 295,
                Math.max(24, STAGE6_ZONES.mod3.x - 140)
              ),
              top: Math.max(12, STAGE6_ZONES.mod3.y - 62),
            }}
            className="pointer-events-none absolute z-10 rounded-md border border-white/80 bg-slate-950/95 px-2.5 py-1 font-mono text-[10px] text-slate-100 shadow"
          >
            {nearMod3Prompt}
          </div>
        )}
        <div
          style={{
            left: STAGE6_ZONES.minigame.x - 14,
            top: STAGE6_ZONES.minigame.y - 30,
          }}
          className="pointer-events-none absolute h-7 w-7 rounded-full border border-purple-300 bg-purple-500/30 flex items-center justify-center text-[9px] font-mono font-bold text-purple-100"
        >
          MG
        </div>
        {nearMinigamePrompt && (
          <div
            style={{
              left: Math.min(
                W - 310,
                Math.max(24, STAGE6_ZONES.minigame.x - 110)
              ),
              top: Math.max(12, STAGE6_ZONES.minigame.y - 64),
            }}
            className="pointer-events-none absolute z-10 rounded-md border border-purple-300/80 bg-slate-950/95 px-2.5 py-1 font-mono text-[10px] text-purple-200 shadow"
          >
            {nearMinigamePrompt}
          </div>
        )}
        {!hasKey && (
          <div
            style={{ left: STAGE6_ZONES.key.x - 12, top: STAGE6_ZONES.key.y - 12 }}
            className="pointer-events-none absolute h-6 w-6 rounded-full border border-amber-300 bg-amber-400/35 flex items-center justify-center text-[9px] font-mono font-bold text-amber-100 animate-pulse"
          >
            🔑
          </div>
        )}
        <div
          style={{
            left: STAGE6_ZONES.exitPortal.x - 16,
            top: STAGE6_ZONES.exitPortal.y - 32,
          }}
          className={`pointer-events-none absolute h-7 w-8 rounded-full border flex items-center justify-center text-[9px] font-mono font-bold ${
            hasKey
              ? "border-emerald-200 bg-emerald-400/60 text-white animate-pulse shadow-[0_0_18px_rgba(52,211,153,0.9)]"
              : "border-emerald-300 bg-emerald-400/30 text-emerald-100"
          }`}
        >
          EXIT
        </div>

        {/* Karakter (dibungkus z-[5] agar selalu di bawah panel z-20) */}
        <div className="pointer-events-none absolute inset-0 z-[5]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={playerSpriteSrc}
            alt="Player"
            draggable={false}
            className="absolute select-none"
            style={{
              left: player.x + PLAYER_W / 2 - 34,
              top: player.y + PLAYER_H - 68,
              width: 68,
              height: 68,
              objectFit: "contain",
              objectPosition: "center bottom",
              filter: "none",
              boxShadow: "none",
              opacity: enteringPortal ? 0 : 1,
              transition: "opacity 0.6s",
              transform:
                !isRunSprite && !player.facingRight ? "scaleX(-1)" : "none",
            }}
          />
        </div>

        {/* Animasi saat kunci didapat */}
        {keyFlash && (
          <div
            style={{
              left: player.x + PLAYER_W / 2 - 20,
              top: player.y - 44,
            }}
            className="pointer-events-none absolute z-[6] flex h-10 w-10 items-center justify-center"
          >
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300/60" />
            <span className="relative animate-bounce text-3xl drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]">
              🔑
            </span>
          </div>
        )}

        {/* Ikon kunci kecil di atas kepala setelah dimiliki */}
        {hasKey && !keyFlash && (
          <div
            style={{
              left: player.x + PLAYER_W / 2 - 9,
              top: player.y - 20,
            }}
            className="pointer-events-none absolute z-[6] text-lg drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]"
          >
            🔑
          </div>
        )}

        {/* Banner kunci didapat */}
        {keyToast && (
          <div className="pointer-events-none absolute left-1/2 top-6 z-30 -translate-x-1/2 rounded-xl border border-amber-300/80 bg-slate-950/95 px-5 py-2 text-center font-mono shadow-[0_0_30px_rgba(251,191,36,0.5)]">
            <div className="text-sm font-bold text-amber-300">
              🔑 KUNCI DIPEROLEH!
            </div>
            <div className="text-[11px] text-slate-300">
              Menuju portal EXIT di kiri atas
            </div>
          </div>
        )}

        {/* Panel Modul 1 (Tahap 3: Materi & Kuis Create dan Write File) */}
        {activePanel === "mod1" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 p-4">
            <div className="flex max-h-[520px] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-emerald-400/50 bg-slate-950">
              {/* ===== HEADER (tetap di atas) ===== */}
              <div className="flex shrink-0 items-center justify-between border-b border-emerald-400/25 px-5 py-3">
                <span className="font-mono text-sm font-bold uppercase text-emerald-300">
                  MODUL 1 — CREATE DAN WRITE FILE {mod1Done ? "(SELESAI)" : ""}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMod1Step("materi")}
                    className={`rounded px-2.5 py-1 font-mono text-xs ${
                      mod1Step === "materi"
                        ? "bg-emerald-500 text-black font-bold"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Materi
                  </button>
                  <button
                    type="button"
                    onClick={startMod1Quiz}
                    className={`rounded px-2.5 py-1 font-mono text-xs ${
                      mod1Step === "kuis"
                        ? "bg-emerald-500 text-black font-bold"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Kuis (Wajib 3/3)
                  </button>
                </div>
              </div>

              {/* ===== ISI (area scroll) ===== */}
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-base">
                {mod1PassedNotice && (
                  <div className="space-y-1 rounded-lg border border-emerald-400/60 bg-emerald-950/60 p-3 text-emerald-200">
                    <div className="font-mono text-sm font-bold text-emerald-300">
                      ✔ KUIS MODUL 1 BERHASIL DISELESAIKAN!
                    </div>
                    <p className="font-serif text-sm leading-relaxed text-emerald-100/90">
                      Akses Modul 2 kini terbuka. Tutup panel ini lalu menuju
                      titik <strong>M2 (panah merah)</strong> dan tekan{" "}
                      <strong>E</strong> untuk mengerjakan Modul 2 (Read &amp;
                      Reposition File).
                    </p>
                  </div>
                )}

                {mod1Step === "materi" ? (
                  <div className="space-y-4 font-serif leading-relaxed text-slate-200">
                    {/* Setting dunia */}
                    <div className="rounded-lg border border-cyan-400/40 bg-cyan-950/30 px-4 py-2.5 font-mono text-xs text-cyan-200">
                      SETTING SISTEM BERKAS: B = 64 byte per blok • Total 8 blok
                      • Berkas: <strong>omni.dat</strong>
                    </div>

                    {/* 1. Pengertian */}
                    <section className="space-y-2 rounded-lg border border-white/10 bg-slate-900/60 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 font-mono text-xs font-bold text-black">
                          1
                        </span>
                        <h3 className="text-lg font-bold text-emerald-300">
                          Pengertian
                        </h3>
                      </div>
                      <p className="text-slate-300">
                        <strong className="text-slate-100">Create File</strong>{" "}
                        mendaftarkan berkas baru ke sistem berkas.{" "}
                        <strong className="text-slate-100">Write File</strong>{" "}
                        menulis data ke berkas mulai dari posisi cursor, dengan
                        mengalokasikan blok penyimpanan sesuai kebutuhan.
                      </p>
                    </section>

                    {/* 2. Istilah Penting */}
                    <section className="space-y-2 rounded-lg border border-white/10 bg-slate-900/60 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 font-mono text-xs font-bold text-black">
                          2
                        </span>
                        <h3 className="text-lg font-bold text-emerald-300">
                          Istilah Penting
                        </h3>
                      </div>
                      <dl className="space-y-2">
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            File Table
                          </dt>
                          <dd className="text-slate-300">
                            Daftar entri semua berkas (nama, size, cursor,
                            blocks).
                          </dd>
                        </div>
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            size
                          </dt>
                          <dd className="text-slate-300">
                            Ukuran berkas dalam byte.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            cursor
                          </dt>
                          <dd className="text-slate-300">
                            Posisi baca/tulis saat ini.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            blocks
                          </dt>
                          <dd className="text-slate-300">
                            Daftar nomor blok milik berkas.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            Free bitmap
                          </dt>
                          <dd className="text-slate-300">
                            Penanda blok mana yang masih kosong.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            B
                          </dt>
                          <dd className="text-slate-300">
                            Ukuran satu blok (64 byte).
                          </dd>
                        </div>
                      </dl>
                    </section>

                    {/* 3. Cara Kerja */}
                    <section className="space-y-3 rounded-lg border border-white/10 bg-slate-900/60 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 font-mono text-xs font-bold text-black">
                          3
                        </span>
                        <h3 className="text-lg font-bold text-emerald-300">
                          Cara Kerja
                        </h3>
                      </div>

                      <div className="space-y-1">
                        <p className="font-bold text-slate-100">Create File</p>
                        <ol className="list-decimal space-y-1.5 pl-6 text-slate-300">
                          <li>
                            Periksa apakah nama berkas sudah ada di File Table.
                          </li>
                          <li>
                            Jika belum ada, buat entri baru dengan:
                            <ul className="mt-1 list-disc space-y-0.5 pl-5">
                              <li>
                                <code className="font-mono text-cyan-300">
                                  size = 0
                                </code>
                              </li>
                              <li>
                                <code className="font-mono text-cyan-300">
                                  cursor = 0
                                </code>
                              </li>
                              <li>
                                <code className="font-mono text-cyan-300">
                                  blocks = []
                                </code>
                              </li>
                            </ul>
                          </li>
                        </ol>
                      </div>

                      <div className="space-y-1">
                        <p className="font-bold text-slate-100">Write File</p>
                        <ol className="list-decimal space-y-1.5 pl-6 text-slate-300">
                          <li>
                            Hitung posisi akhir tulis (
                            <code className="font-mono text-cyan-300">
                              end_pos
                            </code>
                            ).
                          </li>
                          <li>
                            Hitung jumlah blok yang dibutuhkan (
                            <code className="font-mono text-cyan-300">
                              needed_blocks
                            </code>
                            ).
                          </li>
                          <li>
                            Cek free bitmap:
                            <ul className="mt-1 list-disc space-y-0.5 pl-5">
                              <li>
                                Jika blok kosong kurang, batalkan alokasi (
                                <em>rollback</em>) dan kembalikan error ruang
                                habis.
                              </li>
                              <li>
                                Jika cukup, lanjut ke langkah berikutnya.
                              </li>
                            </ul>
                          </li>
                          <li>
                            Salin data per blok (
                            <code className="font-mono text-cyan-300">
                              pos // B
                            </code>
                            ) dan offset (
                            <code className="font-mono text-cyan-300">
                              pos % B
                            </code>
                            ).
                          </li>
                          <li>
                            Perbarui{" "}
                            <code className="font-mono text-cyan-300">size</code>{" "}
                            dan{" "}
                            <code className="font-mono text-cyan-300">
                              cursor
                            </code>
                            .
                          </li>
                        </ol>
                      </div>
                    </section>

                    {/* 4. Rumus */}
                    <section className="space-y-2 rounded-lg border border-amber-400/50 bg-amber-950/30 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 font-mono text-xs font-bold text-black">
                          4
                        </span>
                        <h3 className="text-lg font-bold text-amber-300">
                          Rumus
                        </h3>
                      </div>
                      <div className="space-y-1.5 rounded-md border border-amber-400/30 bg-black/40 px-4 py-3 font-mono text-sm text-cyan-200">
                        <p>end_pos = cursor + data_len</p>
                        <p>needed_blocks = ceil(end_pos / B)</p>
                      </div>
                    </section>

                    {/* 5. Contoh Kasus */}
                    <section className="space-y-3 rounded-lg border border-emerald-400/40 bg-emerald-950/30 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 font-mono text-xs font-bold text-black">
                          5
                        </span>
                        <h3 className="text-lg font-bold text-emerald-300">
                          Contoh Kasus
                        </h3>
                      </div>

                      <div className="space-y-2">
                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Diketahui
                          </span>
                          <p className="text-slate-300">
                            Berkas{" "}
                            <code className="font-mono text-cyan-300">
                              omni.dat
                            </code>{" "}
                            dibuat, lalu ditulis <strong>130 byte</strong> dari{" "}
                            <code className="font-mono text-cyan-300">
                              cursor = 0
                            </code>
                            . Sistem punya 8 blok kosong.
                          </p>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Create
                          </span>
                          <p className="text-slate-300">
                            <code className="font-mono text-cyan-300">
                              size = 0
                            </code>
                            ,{" "}
                            <code className="font-mono text-cyan-300">
                              cursor = 0
                            </code>
                            .
                          </p>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Hitung
                          </span>
                          <div className="space-y-1 font-mono text-sm text-cyan-300">
                            <p>end_pos = 0 + 130 = 130</p>
                            <p>needed_blocks = ceil(130 / 64) = ceil(2,03) = 3</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Alokasi
                          </span>
                          <p className="text-slate-300">
                            Blok kosong 8 ≥ 3, jadi alokasi berhasil. Byte 0–63
                            masuk blok ke-1, byte 64–127 blok ke-2, byte 128–129
                            blok ke-3.
                          </p>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-emerald-600 px-2 py-1 text-center font-mono text-xs font-bold text-black">
                            Hasil
                          </span>
                          <p className="text-slate-300">
                            <code className="font-mono text-cyan-300">
                              size = 130
                            </code>
                            ,{" "}
                            <code className="font-mono text-cyan-300">
                              cursor = 130
                            </code>
                            , sisa blok bebas = 8 − 3 = 5.
                          </p>
                        </div>
                      </div>
                    </section>
                  </div>
                ) : mod1PassedNotice ? (
                  <p className="font-serif text-base leading-relaxed text-slate-300">
                    Kuis Modul 1 sudah lulus (3/3). Anda dapat menutup panel ini
                    atau mengulang kuis untuk latihan.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {/* Badge & progres */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full border border-emerald-400/60 bg-emerald-950/60 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
                          Soal {mod1QPos + 1} dari {mod1Queue.length}
                          {mod1Queue.length < MOD1_QUIZ.length
                            ? " • ulangan soal salah"
                            : ""}
                        </span>
                        <span className="font-mono text-xs text-slate-400">
                          B = 64 • 8 blok • omni.dat
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded bg-slate-800">
                        <div
                          className="h-full bg-emerald-400 transition-all"
                          style={{
                            width: `${
                              ((mod1QPos + (mod1Checked ? 1 : 0)) /
                                mod1Queue.length) *
                              100
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Pertanyaan + opsi */}
                    <div className="space-y-3 rounded-lg border border-white/10 bg-slate-900/80 p-4">
                      <p className="font-serif text-lg font-semibold leading-snug text-slate-100">
                        {mod1CurrentQ.question}
                      </p>
                      <div className="space-y-2.5">
                        {mod1CurrentQ.options.map((opt, optIdx) => {
                          const selected = mod1Answers[mod1CurrentIdx] === optIdx;
                          const isCorrectOpt =
                            optIdx === mod1CurrentQ.correctIndex;

                          let optClass =
                            "border-white/10 bg-slate-950/70 hover:border-emerald-400/50";
                          let badgeClass = "bg-slate-800 text-slate-300";
                          if (mod1Checked && isCorrectOpt) {
                            optClass = "border-emerald-400 bg-emerald-950/60";
                            badgeClass = "bg-emerald-500 text-black";
                          } else if (mod1Checked && selected && !isCorrectOpt) {
                            optClass = "border-rose-400 bg-rose-950/50";
                            badgeClass = "bg-rose-500 text-black";
                          } else if (selected) {
                            optClass =
                              "border-emerald-400/80 bg-emerald-950/30 ring-1 ring-emerald-400/50";
                            badgeClass = "bg-emerald-500 text-black";
                          }

                          return (
                            <label
                              key={opt}
                              className={`flex items-start gap-3 rounded-lg border px-3.5 py-3 ${optClass} ${
                                mod1Checked ? "cursor-default" : "cursor-pointer"
                              }`}
                            >
                              <input
                                type="radio"
                                name={`mod1-q-${mod1CurrentIdx}`}
                                checked={selected}
                                disabled={mod1Checked}
                                onChange={() => {
                                  const copy = [...mod1Answers];
                                  copy[mod1CurrentIdx] = optIdx;
                                  setMod1Answers(copy);
                                  setMod1Feedback("");
                                }}
                                className="sr-only"
                              />
                              <span
                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${badgeClass}`}
                              >
                                {String.fromCharCode(65 + optIdx)}
                              </span>
                              <span className="font-serif text-base leading-relaxed text-slate-200">
                                {opt}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Pembahasan */}
                    {mod1Checked && (
                      <div
                        className={`space-y-2 rounded-lg border p-4 ${
                          mod1Answers[mod1CurrentIdx] ===
                          mod1CurrentQ.correctIndex
                            ? "border-emerald-400/60 bg-emerald-950/50"
                            : "border-rose-400/60 bg-rose-950/40"
                        }`}
                      >
                        <div
                          className={`font-mono text-sm font-bold ${
                            mod1Answers[mod1CurrentIdx] ===
                            mod1CurrentQ.correctIndex
                              ? "text-emerald-300"
                              : "text-rose-300"
                          }`}
                        >
                          {mod1Answers[mod1CurrentIdx] ===
                          mod1CurrentQ.correctIndex
                            ? "✔ Jawaban benar"
                            : "✘ Jawaban belum tepat"}
                        </div>

                        {mod1Answers[mod1CurrentIdx] !==
                          mod1CurrentQ.correctIndex && (
                          <p className="font-serif text-sm leading-relaxed text-slate-200">
                            <strong className="font-mono text-xs uppercase text-emerald-300">
                              Jawaban benar:
                            </strong>{" "}
                            {String.fromCharCode(65 + mod1CurrentQ.correctIndex)}
                            . {mod1CurrentQ.options[mod1CurrentQ.correctIndex]}
                          </p>
                        )}

                        <div className="border-t border-white/10 pt-2">
                          <div className="mb-1 font-mono text-xs font-bold uppercase text-slate-400">
                            Pembahasan
                          </div>
                          <p className="font-serif text-base leading-relaxed text-slate-200">
                            {mod1CurrentQ.explanation}
                          </p>
                        </div>
                      </div>
                    )}

                    {mod1Feedback && (
                      <p className="rounded-lg border border-amber-400/40 bg-amber-950/40 px-3 py-2 font-serif text-sm leading-relaxed text-amber-200">
                        {mod1Feedback}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* ===== FOOTER NAVIGASI (tetap di bawah) ===== */}
              <div className="flex shrink-0 items-center justify-between border-t border-emerald-400/25 bg-slate-950 px-5 py-3">
                <button
                  type="button"
                  onClick={() => setActivePanel(null)}
                  className="rounded-lg border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-sm text-slate-200 hover:bg-white/20"
                >
                  Tutup
                </button>

                {mod1Step === "materi" ? (
                  <button
                    type="button"
                    onClick={startMod1Quiz}
                    className="rounded-lg border border-emerald-400 bg-emerald-500 px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                  >
                    Lanjut ke Kuis Modul 1 ➔
                  </button>
                ) : mod1PassedNotice ? (
                  <button
                    type="button"
                    onClick={startMod1Quiz}
                    className="rounded-lg border border-emerald-400/50 bg-slate-800 px-4 py-1.5 font-mono text-sm text-emerald-200 hover:bg-slate-700"
                  >
                    Ulangi Kuis
                  </button>
                ) : !mod1Checked ? (
                  <button
                    type="button"
                    onClick={handleCheckMod1Answer}
                    className="rounded-lg border border-emerald-400 bg-emerald-500 px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                  >
                    Periksa Jawaban
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextMod1Question}
                    className="rounded-lg border border-emerald-400 bg-emerald-500 px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                  >
                    {mod1QPos < mod1Queue.length - 1
                      ? "Soal Berikutnya ➔"
                      : "Selesai & Lihat Hasil ➔"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Panel Modul 2 (Tahap 4: Materi & Kuis Read dan Reposition File) */}
        {activePanel === "mod2" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 p-4">
            <div className="flex max-h-[520px] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-rose-400/50 bg-slate-950">
              {/* ===== HEADER (tetap di atas) ===== */}
              <div className="flex shrink-0 items-center justify-between border-b border-rose-400/25 px-5 py-3">
                <span className="font-mono text-sm font-bold uppercase text-rose-300">
                  MODUL 2 — READ DAN REPOSITION FILE {mod2Done ? "(SELESAI)" : ""}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMod2Step("materi")}
                    className={`rounded px-2.5 py-1 font-mono text-xs ${
                      mod2Step === "materi"
                        ? "bg-rose-500 text-black font-bold"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Materi
                  </button>
                  <button
                    type="button"
                    onClick={startMod2Quiz}
                    className={`rounded px-2.5 py-1 font-mono text-xs ${
                      mod2Step === "kuis"
                        ? "bg-rose-500 text-black font-bold"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Kuis (Wajib 3/3)
                  </button>
                </div>
              </div>

              {/* ===== ISI (area scroll) ===== */}
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-base">
                {mod2PassedNotice && (
                  <div className="space-y-1 rounded-lg border border-rose-400/60 bg-rose-950/60 p-3 text-rose-200">
                    <div className="font-mono text-sm font-bold text-rose-300">
                      ✔ KUIS MODUL 2 BERHASIL DISELESAIKAN!
                    </div>
                    <p className="font-serif text-sm leading-relaxed text-rose-100/90">
                      Akses Modul 3 kini terbuka. Tutup panel ini lalu menuju
                      titik <strong>M3 (panah putih)</strong> dan tekan{" "}
                      <strong>E</strong> untuk mengerjakan Modul 3 (Delete &amp;
                      Truncate File).
                    </p>
                  </div>
                )}

                {mod2Step === "materi" ? (
                  <div className="space-y-4 font-serif leading-relaxed text-slate-200">
                    {/* Setting dunia */}
                    <div className="rounded-lg border border-cyan-400/40 bg-cyan-950/30 px-4 py-2.5 font-mono text-xs text-cyan-200">
                      SETTING SISTEM BERKAS: B = 64 byte per blok • Total 8 blok
                      • Berkas: <strong>omni.dat</strong>
                    </div>

                    {/* 1. Pengertian */}
                    <section className="space-y-2 rounded-lg border border-white/10 bg-slate-900/60 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 font-mono text-xs font-bold text-black">
                          1
                        </span>
                        <h3 className="text-lg font-bold text-rose-300">
                          Pengertian
                        </h3>
                      </div>
                      <p className="text-slate-300">
                        <strong className="text-slate-100">Read File</strong>{" "}
                        membaca sejumlah byte data dari berkas mulai dari posisi
                        cursor.{" "}
                        <strong className="text-slate-100">
                          Reposition File (seek)
                        </strong>{" "}
                        memindahkan posisi cursor ke posisi baru tanpa mengubah
                        isi data, ukuran berkas, maupun alokasi blok.
                      </p>
                    </section>

                    {/* 2. Istilah Penting */}
                    <section className="space-y-2 rounded-lg border border-white/10 bg-slate-900/60 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 font-mono text-xs font-bold text-black">
                          2
                        </span>
                        <h3 className="text-lg font-bold text-rose-300">
                          Istilah Penting
                        </h3>
                      </div>
                      <dl className="space-y-2">
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            cursor
                          </dt>
                          <dd className="text-slate-300">
                            Posisi baca/tulis saat ini.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            size
                          </dt>
                          <dd className="text-slate-300">
                            Ukuran berkas dalam byte (batas akhir data / EOF).
                          </dd>
                        </div>
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            length
                          </dt>
                          <dd className="text-slate-300">
                            Jumlah byte yang diminta untuk dibaca.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            new_pos
                          </dt>
                          <dd className="text-slate-300">
                            Posisi tujuan pada operasi seek.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            bytes_read
                          </dt>
                          <dd className="text-slate-300">
                            Jumlah byte yang benar-benar terbaca.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[110px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            Offset
                          </dt>
                          <dd className="text-slate-300">
                            Posisi byte di dalam satu blok.
                          </dd>
                        </div>
                      </dl>
                    </section>

                    {/* 3. Cara Kerja */}
                    <section className="space-y-3 rounded-lg border border-white/10 bg-slate-900/60 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 font-mono text-xs font-bold text-black">
                          3
                        </span>
                        <h3 className="text-lg font-bold text-rose-300">
                          Cara Kerja
                        </h3>
                      </div>

                      <div className="space-y-1">
                        <p className="font-bold text-slate-100">Read File</p>
                        <ol className="list-decimal space-y-1.5 pl-6 text-slate-300">
                          <li>
                            Hitung byte yang bisa dibaca (
                            <code className="font-mono text-cyan-300">
                              bytes_read
                            </code>
                            ), dibatasi hingga akhir berkas.
                          </li>
                          <li>
                            Petakan posisi byte ke nomor blok (
                            <code className="font-mono text-cyan-300">
                              pos // B
                            </code>
                            ) dan offset (
                            <code className="font-mono text-cyan-300">
                              pos % B
                            </code>
                            ).
                          </li>
                          <li>
                            Salin data dari blok-blok tersebut sebanyak{" "}
                            <code className="font-mono text-cyan-300">
                              bytes_read
                            </code>
                            .
                          </li>
                          <li>
                            Majukan{" "}
                            <code className="font-mono text-cyan-300">
                              cursor
                            </code>{" "}
                            sebanyak{" "}
                            <code className="font-mono text-cyan-300">
                              bytes_read
                            </code>
                            .
                          </li>
                        </ol>
                      </div>

                      <div className="space-y-1">
                        <p className="font-bold text-slate-100">
                          Reposition File (Seek)
                        </p>
                        <ol className="list-decimal space-y-1.5 pl-6 text-slate-300">
                          <li>
                            Periksa apakah{" "}
                            <code className="font-mono text-cyan-300">
                              new_pos
                            </code>{" "}
                            berada dalam batas valid berkas.
                          </li>
                          <li>
                            Tentukan hasilnya:
                            <ul className="mt-1 list-disc space-y-0.5 pl-5">
                              <li>
                                Jika tidak valid (negatif atau melebihi{" "}
                                <code className="font-mono text-cyan-300">
                                  size
                                </code>
                                ), tolak operasi dan kembalikan error.
                              </li>
                              <li>
                                Jika valid, set{" "}
                                <code className="font-mono text-cyan-300">
                                  cursor = new_pos
                                </code>
                                . Isi data dan alokasi blok tidak berubah.
                              </li>
                            </ul>
                          </li>
                        </ol>
                      </div>
                    </section>

                    {/* 4. Rumus */}
                    <section className="space-y-2 rounded-lg border border-amber-400/50 bg-amber-950/30 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 font-mono text-xs font-bold text-black">
                          4
                        </span>
                        <h3 className="text-lg font-bold text-amber-300">
                          Rumus
                        </h3>
                      </div>
                      <div className="space-y-1.5 rounded-md border border-amber-400/30 bg-black/40 px-4 py-3 font-mono text-sm text-cyan-200">
                        <p>syarat seek: 0 &lt;= new_pos &lt;= size</p>
                        <p>bytes_read = min(length, size - cursor)</p>
                        <p>nomor blok = pos // B</p>
                        <p>offset = pos % B</p>
                      </div>
                    </section>

                    {/* 5. Contoh Kasus */}
                    <section className="space-y-3 rounded-lg border border-rose-400/40 bg-rose-950/30 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 font-mono text-xs font-bold text-black">
                          5
                        </span>
                        <h3 className="text-lg font-bold text-rose-300">
                          Contoh Kasus
                        </h3>
                      </div>

                      <div className="space-y-2">
                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Diketahui
                          </span>
                          <p className="text-slate-300">
                            Berkas{" "}
                            <code className="font-mono text-cyan-300">
                              omni.dat
                            </code>{" "}
                            sudah ditulis 130 byte (
                            <code className="font-mono text-cyan-300">
                              size = 130
                            </code>
                            ,{" "}
                            <code className="font-mono text-cyan-300">
                              cursor = 130
                            </code>
                            ). Lalu dilakukan <strong>seek(0)</strong>,
                            kemudian <strong>Read 64 byte</strong>.
                          </p>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Seek
                          </span>
                          <p className="text-slate-300">
                            <code className="font-mono text-cyan-300">
                              new_pos = 0
                            </code>
                            , valid karena 0 ≤ 0 ≤ 130, maka{" "}
                            <code className="font-mono text-cyan-300">
                              cursor = 0
                            </code>
                            .
                          </p>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Hitung
                          </span>
                          <div className="space-y-1 font-mono text-sm text-cyan-300">
                            <p>bytes_read = min(64, 130 − 0) = 64</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Posisi
                          </span>
                          <p className="text-slate-300">
                            Posisi awal baca: blok ={" "}
                            <code className="font-mono text-cyan-300">
                              0 // 64 = 0
                            </code>{" "}
                            (blok ke-1), offset ={" "}
                            <code className="font-mono text-cyan-300">
                              0 % 64 = 0
                            </code>
                            .
                          </p>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-rose-600 px-2 py-1 text-center font-mono text-xs font-bold text-black">
                            Hasil
                          </span>
                          <p className="text-slate-300">
                            Byte 0–63 terbaca dari blok ke-1, lalu{" "}
                            <code className="font-mono text-cyan-300">
                              cursor = 0 + 64 = 64
                            </code>
                            .
                          </p>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Lanjutan
                          </span>
                          <div className="space-y-1.5 text-slate-300">
                            <p>
                              Jika kemudian Read 80 byte lagi:{" "}
                              <code className="font-mono text-cyan-300">
                                bytes_read = min(80, 130 − 64) = 66
                              </code>
                              , sehingga{" "}
                              <code className="font-mono text-cyan-300">
                                cursor = 130
                              </code>{" "}
                              (akhir berkas).
                            </p>
                            <p>
                              Jika seek(−5) diminta: ditolak karena negatif,
                              cursor tetap.
                            </p>
                          </div>
                        </div>
                      </div>
                    </section>
                  </div>
                ) : mod2PassedNotice ? (
                  <p className="font-serif text-base leading-relaxed text-slate-300">
                    Kuis Modul 2 sudah lulus (3/3). Anda dapat menutup panel ini
                    atau mengulang kuis untuk latihan.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {/* Badge & progres */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full border border-rose-400/60 bg-rose-950/60 px-3 py-1 font-mono text-xs font-bold text-rose-300">
                          Soal {mod2QPos + 1} dari {mod2Queue.length}
                          {mod2Queue.length < MOD2_QUIZ.length
                            ? " • ulangan soal salah"
                            : ""}
                        </span>
                        <span className="font-mono text-xs text-slate-400">
                          B = 64 • 8 blok • omni.dat
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded bg-slate-800">
                        <div
                          className="h-full bg-rose-400 transition-all"
                          style={{
                            width: `${
                              ((mod2QPos + (mod2Checked ? 1 : 0)) /
                                mod2Queue.length) *
                              100
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Pertanyaan + opsi */}
                    <div className="space-y-3 rounded-lg border border-white/10 bg-slate-900/80 p-4">
                      <p className="font-serif text-lg font-semibold leading-snug text-slate-100">
                        {mod2CurrentQ.question}
                      </p>
                      <div className="space-y-2.5">
                        {mod2CurrentQ.options.map((opt, optIdx) => {
                          const selected = mod2Answers[mod2CurrentIdx] === optIdx;
                          const isCorrectOpt =
                            optIdx === mod2CurrentQ.correctIndex;

                          let optClass =
                            "border-white/10 bg-slate-950/70 hover:border-rose-400/50";
                          let badgeClass = "bg-slate-800 text-slate-300";
                          if (mod2Checked && isCorrectOpt) {
                            optClass = "border-emerald-400 bg-emerald-950/60";
                            badgeClass = "bg-emerald-500 text-black";
                          } else if (mod2Checked && selected && !isCorrectOpt) {
                            optClass = "border-red-500 bg-red-950/50";
                            badgeClass = "bg-red-500 text-black";
                          } else if (selected) {
                            optClass =
                              "border-rose-400/80 bg-rose-950/30 ring-1 ring-rose-400/50";
                            badgeClass = "bg-rose-500 text-black";
                          }

                          return (
                            <label
                              key={opt}
                              className={`flex items-start gap-3 rounded-lg border px-3.5 py-3 ${optClass} ${
                                mod2Checked ? "cursor-default" : "cursor-pointer"
                              }`}
                            >
                              <input
                                type="radio"
                                name={`mod2-q-${mod2CurrentIdx}`}
                                checked={selected}
                                disabled={mod2Checked}
                                onChange={() => {
                                  const copy = [...mod2Answers];
                                  copy[mod2CurrentIdx] = optIdx;
                                  setMod2Answers(copy);
                                  setMod2Feedback("");
                                }}
                                className="sr-only"
                              />
                              <span
                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${badgeClass}`}
                              >
                                {String.fromCharCode(65 + optIdx)}
                              </span>
                              <span className="font-serif text-base leading-relaxed text-slate-200">
                                {opt}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Pembahasan */}
                    {mod2Checked && (
                      <div
                        className={`space-y-2 rounded-lg border p-4 ${
                          mod2Answers[mod2CurrentIdx] ===
                          mod2CurrentQ.correctIndex
                            ? "border-emerald-400/60 bg-emerald-950/50"
                            : "border-red-500/60 bg-red-950/40"
                        }`}
                      >
                        <div
                          className={`font-mono text-sm font-bold ${
                            mod2Answers[mod2CurrentIdx] ===
                            mod2CurrentQ.correctIndex
                              ? "text-emerald-300"
                              : "text-red-300"
                          }`}
                        >
                          {mod2Answers[mod2CurrentIdx] ===
                          mod2CurrentQ.correctIndex
                            ? "✔ Jawaban benar"
                            : "✘ Jawaban belum tepat"}
                        </div>

                        {mod2Answers[mod2CurrentIdx] !==
                          mod2CurrentQ.correctIndex && (
                          <p className="font-serif text-sm leading-relaxed text-slate-200">
                            <strong className="font-mono text-xs uppercase text-emerald-300">
                              Jawaban benar:
                            </strong>{" "}
                            {String.fromCharCode(65 + mod2CurrentQ.correctIndex)}
                            . {mod2CurrentQ.options[mod2CurrentQ.correctIndex]}
                          </p>
                        )}

                        <div className="border-t border-white/10 pt-2">
                          <div className="mb-1 font-mono text-xs font-bold uppercase text-slate-400">
                            Pembahasan
                          </div>
                          <p className="font-serif text-base leading-relaxed text-slate-200">
                            {mod2CurrentQ.explanation}
                          </p>
                        </div>
                      </div>
                    )}

                    {mod2Feedback && (
                      <p className="rounded-lg border border-amber-400/40 bg-amber-950/40 px-3 py-2 font-serif text-sm leading-relaxed text-amber-200">
                        {mod2Feedback}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* ===== FOOTER NAVIGASI (tetap di bawah) ===== */}
              <div className="flex shrink-0 items-center justify-between border-t border-rose-400/25 bg-slate-950 px-5 py-3">
                <button
                  type="button"
                  onClick={() => setActivePanel(null)}
                  className="rounded-lg border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-sm text-slate-200 hover:bg-white/20"
                >
                  Tutup
                </button>

                {mod2Step === "materi" ? (
                  <button
                    type="button"
                    onClick={startMod2Quiz}
                    className="rounded-lg border border-rose-400 bg-rose-500 px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                  >
                    Lanjut ke Kuis Modul 2 ➔
                  </button>
                ) : mod2PassedNotice ? (
                  <button
                    type="button"
                    onClick={startMod2Quiz}
                    className="rounded-lg border border-rose-400/50 bg-slate-800 px-4 py-1.5 font-mono text-sm text-rose-200 hover:bg-slate-700"
                  >
                    Ulangi Kuis
                  </button>
                ) : !mod2Checked ? (
                  <button
                    type="button"
                    onClick={handleCheckMod2Answer}
                    className="rounded-lg border border-rose-400 bg-rose-500 px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                  >
                    Periksa Jawaban
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextMod2Question}
                    className="rounded-lg border border-rose-400 bg-rose-500 px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                  >
                    {mod2QPos < mod2Queue.length - 1
                      ? "Soal Berikutnya ➔"
                      : "Selesai & Lihat Hasil ➔"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Panel Modul 3 (Tahap 4: Materi & Kuis Delete dan Truncate File) */}
        {activePanel === "mod3" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 p-4">
            <div className="flex max-h-[520px] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200/50 bg-slate-950">
              {/* ===== HEADER (tetap di atas) ===== */}
              <div className="flex shrink-0 items-center justify-between border-b border-white/20 px-5 py-3">
                <span className="font-mono text-sm font-bold uppercase text-white">
                  MODUL 3 — DELETE DAN TRUNCATE FILE {mod3Done ? "(SELESAI)" : ""}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMod3Step("materi")}
                    className={`rounded px-2.5 py-1 font-mono text-xs ${
                      mod3Step === "materi"
                        ? "bg-white text-black font-bold"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Materi
                  </button>
                  <button
                    type="button"
                    onClick={startMod3Quiz}
                    className={`rounded px-2.5 py-1 font-mono text-xs ${
                      mod3Step === "kuis"
                        ? "bg-white text-black font-bold"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Kuis (Wajib 3/3)
                  </button>
                </div>
              </div>

              {/* ===== ISI (area scroll) ===== */}
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-base">
                {mod3PassedNotice && (
                  <div className="space-y-1 rounded-lg border border-white/50 bg-slate-900 p-3 text-slate-100">
                    <div className="font-mono text-sm font-bold text-white">
                      ✔ KUIS MODUL 3 BERHASIL DISELESAIKAN!
                    </div>
                    <p className="font-serif text-sm leading-relaxed text-slate-300">
                      Seluruh modul teori selesai. Tutup panel ini lalu menuju
                      titik <strong>MG (panah ungu)</strong> dan tekan{" "}
                      <strong>E</strong> untuk memainkan Mini-game{" "}
                      <em>Data Fragment Rebuilder</em>.
                    </p>
                  </div>
                )}

                {mod3Step === "materi" ? (
                  <div className="space-y-4 font-serif leading-relaxed text-slate-200">
                    {/* Setting dunia */}
                    <div className="rounded-lg border border-cyan-400/40 bg-cyan-950/30 px-4 py-2.5 font-mono text-xs text-cyan-200">
                      SETTING SISTEM BERKAS: B = 64 byte per blok • Total 8 blok
                      • Berkas: <strong>omni.dat</strong>
                    </div>

                    {/* 1. Pengertian */}
                    <section className="space-y-2 rounded-lg border border-white/10 bg-slate-900/60 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white font-mono text-xs font-bold text-black">
                          1
                        </span>
                        <h3 className="text-lg font-bold text-white">
                          Pengertian
                        </h3>
                      </div>
                      <p className="text-slate-300">
                        <strong className="text-slate-100">Truncate File</strong>{" "}
                        memotong berkas ke ukuran baru yang lebih kecil dan
                        melepas blok yang tidak lagi dibutuhkan, sementara
                        berkas tetap ada.{" "}
                        <strong className="text-slate-100">Delete File</strong>{" "}
                        menghapus berkas seluruhnya beserta semua blok
                        miliknya.
                      </p>
                    </section>

                    {/* 2. Istilah Penting */}
                    <section className="space-y-2 rounded-lg border border-white/10 bg-slate-900/60 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white font-mono text-xs font-bold text-black">
                          2
                        </span>
                        <h3 className="text-lg font-bold text-white">
                          Istilah Penting
                        </h3>
                      </div>
                      <dl className="space-y-2">
                        <div className="grid grid-cols-[120px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            new_size
                          </dt>
                          <dd className="text-slate-300">
                            Ukuran berkas yang diinginkan setelah dipotong.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[120px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            blok_lama
                          </dt>
                          <dd className="text-slate-300">
                            Jumlah blok yang dipakai sebelum truncate.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[120px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            blok_baru
                          </dt>
                          <dd className="text-slate-300">
                            Jumlah blok yang tersisa setelah truncate.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[120px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            blok_dilepas
                          </dt>
                          <dd className="text-slate-300">
                            Jumlah blok yang dikembalikan ke free bitmap.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[120px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            Free bitmap
                          </dt>
                          <dd className="text-slate-300">
                            Penanda blok mana yang masih kosong.
                          </dd>
                        </div>
                        <div className="grid grid-cols-[120px_1fr] gap-3">
                          <dt className="font-mono text-sm font-bold text-cyan-300">
                            File Table
                          </dt>
                          <dd className="text-slate-300">
                            Daftar entri semua berkas.
                          </dd>
                        </div>
                      </dl>
                    </section>

                    {/* 3. Cara Kerja */}
                    <section className="space-y-3 rounded-lg border border-white/10 bg-slate-900/60 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white font-mono text-xs font-bold text-black">
                          3
                        </span>
                        <h3 className="text-lg font-bold text-white">
                          Cara Kerja
                        </h3>
                      </div>

                      <div className="space-y-1">
                        <p className="font-bold text-slate-100">Truncate File</p>
                        <ol className="list-decimal space-y-1.5 pl-6 text-slate-300">
                          <li>
                            Periksa{" "}
                            <code className="font-mono text-cyan-300">
                              new_size
                            </code>
                            :
                            <ul className="mt-1 list-disc space-y-0.5 pl-5">
                              <li>
                                Jika{" "}
                                <code className="font-mono text-cyan-300">
                                  new_size &lt; size
                                </code>
                                , berkas perlu dipotong.
                              </li>
                            </ul>
                          </li>
                          <li>
                            Hitung{" "}
                            <code className="font-mono text-cyan-300">
                              blok_baru
                            </code>{" "}
                            dan{" "}
                            <code className="font-mono text-cyan-300">
                              blok_dilepas
                            </code>
                            .
                          </li>
                          <li>
                            Lepaskan blok berlebih ke free bitmap dan pangkas
                            daftar{" "}
                            <code className="font-mono text-cyan-300">
                              blocks
                            </code>
                            .
                          </li>
                          <li>
                            Perbarui{" "}
                            <code className="font-mono text-cyan-300">
                              size = new_size
                            </code>{" "}
                            dan sesuaikan{" "}
                            <code className="font-mono text-cyan-300">
                              cursor
                            </code>{" "}
                            agar tidak melebihi{" "}
                            <code className="font-mono text-cyan-300">
                              new_size
                            </code>
                            .
                          </li>
                        </ol>
                      </div>

                      <div className="space-y-1">
                        <p className="font-bold text-slate-100">Delete File</p>
                        <ol className="list-decimal space-y-1.5 pl-6 text-slate-300">
                          <li>
                            Cari entri berkas di File Table:
                            <ul className="mt-1 list-disc space-y-0.5 pl-5">
                              <li>Jika tidak ada, kembalikan error.</li>
                              <li>Jika ada, lanjut ke langkah berikutnya.</li>
                            </ul>
                          </li>
                          <li>Bebaskan seluruh blok miliknya ke free bitmap.</li>
                          <li>
                            Kosongkan{" "}
                            <code className="font-mono text-cyan-300">
                              blocks
                            </code>
                            , atur{" "}
                            <code className="font-mono text-cyan-300">
                              size = 0
                            </code>{" "}
                            dan{" "}
                            <code className="font-mono text-cyan-300">
                              cursor = 0
                            </code>
                            .
                          </li>
                          <li>Hapus entri berkas dari File Table.</li>
                        </ol>
                      </div>
                    </section>

                    {/* 4. Rumus */}
                    <section className="space-y-2 rounded-lg border border-amber-400/50 bg-amber-950/30 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 font-mono text-xs font-bold text-black">
                          4
                        </span>
                        <h3 className="text-lg font-bold text-amber-300">
                          Rumus
                        </h3>
                      </div>
                      <div className="space-y-1.5 rounded-md border border-amber-400/30 bg-black/40 px-4 py-3 font-mono text-sm text-cyan-200">
                        <p>blok_lama = ceil(size / B)</p>
                        <p>blok_baru = ceil(new_size / B)</p>
                        <p>blok_dilepas = blok_lama - blok_baru</p>
                        <p>cursor_baru = min(cursor, new_size)</p>
                      </div>
                    </section>

                    {/* 5. Contoh Kasus */}
                    <section className="space-y-3 rounded-lg border border-white/30 bg-slate-900/70 p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white font-mono text-xs font-bold text-black">
                          5
                        </span>
                        <h3 className="text-lg font-bold text-white">
                          Contoh Kasus
                        </h3>
                      </div>

                      <div className="space-y-2">
                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Diketahui
                          </span>
                          <p className="text-slate-300">
                            Berkas{" "}
                            <code className="font-mono text-cyan-300">
                              omni.dat
                            </code>{" "}
                            sudah ditulis 130 byte (
                            <code className="font-mono text-cyan-300">
                              size = 130
                            </code>
                            ,{" "}
                            <code className="font-mono text-cyan-300">
                              cursor = 130
                            </code>
                            ), memakai 3 blok, sisa blok bebas = 5. Lalu
                            dilakukan <strong>Truncate ke 64 byte</strong>,
                            kemudian <strong>Delete File</strong>.
                          </p>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Hitung
                          </span>
                          <div className="space-y-1 font-mono text-sm text-cyan-300">
                            <p>blok_lama = ceil(130 / 64) = 3</p>
                            <p>blok_baru = ceil(64 / 64) = 1</p>
                            <p>blok_dilepas = 3 − 1 = 2</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Truncate
                          </span>
                          <p className="text-slate-300">
                            2 blok dilepas, sehingga sisa blok bebas = 5 + 2 = 7.
                          </p>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-slate-800 px-2 py-1 text-center font-mono text-xs font-bold text-slate-200">
                            Cursor
                          </span>
                          <p className="text-slate-300">
                            <code className="font-mono text-cyan-300">
                              cursor_baru = min(130, 64) = 64
                            </code>
                            , dan{" "}
                            <code className="font-mono text-cyan-300">
                              size = 64
                            </code>
                            .
                          </p>
                        </div>

                        <div className="grid grid-cols-[92px_1fr] items-start gap-3">
                          <span className="rounded bg-white px-2 py-1 text-center font-mono text-xs font-bold text-black">
                            Delete
                          </span>
                          <p className="text-slate-300">
                            1 blok tersisa dibebaskan (bebas = 7 + 1 = 8),{" "}
                            <code className="font-mono text-cyan-300">
                              size = 0
                            </code>
                            ,{" "}
                            <code className="font-mono text-cyan-300">
                              cursor = 0
                            </code>
                            , dan entri{" "}
                            <code className="font-mono text-cyan-300">
                              omni.dat
                            </code>{" "}
                            dihapus dari File Table.
                          </p>
                        </div>
                      </div>
                    </section>
                  </div>
                ) : mod3PassedNotice ? (
                  <p className="font-serif text-base leading-relaxed text-slate-300">
                    Kuis Modul 3 sudah lulus (3/3). Anda dapat menutup panel ini
                    atau mengulang kuis untuk latihan.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {/* Badge & progres */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full border border-white/60 bg-slate-900 px-3 py-1 font-mono text-xs font-bold text-white">
                          Soal {mod3QPos + 1} dari {mod3Queue.length}
                          {mod3Queue.length < MOD3_QUIZ.length
                            ? " • ulangan soal salah"
                            : ""}
                        </span>
                        <span className="font-mono text-xs text-slate-400">
                          B = 64 • 8 blok • omni.dat
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded bg-slate-800">
                        <div
                          className="h-full bg-white transition-all"
                          style={{
                            width: `${
                              ((mod3QPos + (mod3Checked ? 1 : 0)) /
                                mod3Queue.length) *
                              100
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Pertanyaan + opsi */}
                    <div className="space-y-3 rounded-lg border border-white/10 bg-slate-900/80 p-4">
                      <p className="font-serif text-lg font-semibold leading-snug text-slate-100">
                        {mod3CurrentQ.question}
                      </p>
                      <div className="space-y-2.5">
                        {mod3CurrentQ.options.map((opt, optIdx) => {
                          const selected = mod3Answers[mod3CurrentIdx] === optIdx;
                          const isCorrectOpt =
                            optIdx === mod3CurrentQ.correctIndex;

                          let optClass =
                            "border-white/10 bg-slate-950/70 hover:border-white/50";
                          let badgeClass = "bg-slate-800 text-slate-300";
                          if (mod3Checked && isCorrectOpt) {
                            optClass = "border-emerald-400 bg-emerald-950/60";
                            badgeClass = "bg-emerald-500 text-black";
                          } else if (mod3Checked && selected && !isCorrectOpt) {
                            optClass = "border-rose-400 bg-rose-950/50";
                            badgeClass = "bg-rose-500 text-black";
                          } else if (selected) {
                            optClass =
                              "border-white/80 bg-slate-900 ring-1 ring-white/40";
                            badgeClass = "bg-white text-black";
                          }

                          return (
                            <label
                              key={opt}
                              className={`flex items-start gap-3 rounded-lg border px-3.5 py-3 ${optClass} ${
                                mod3Checked ? "cursor-default" : "cursor-pointer"
                              }`}
                            >
                              <input
                                type="radio"
                                name={`mod3-q-${mod3CurrentIdx}`}
                                checked={selected}
                                disabled={mod3Checked}
                                onChange={() => {
                                  const copy = [...mod3Answers];
                                  copy[mod3CurrentIdx] = optIdx;
                                  setMod3Answers(copy);
                                  setMod3Feedback("");
                                }}
                                className="sr-only"
                              />
                              <span
                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${badgeClass}`}
                              >
                                {String.fromCharCode(65 + optIdx)}
                              </span>
                              <span className="font-serif text-base leading-relaxed text-slate-200">
                                {opt}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Pembahasan */}
                    {mod3Checked && (
                      <div
                        className={`space-y-2 rounded-lg border p-4 ${
                          mod3Answers[mod3CurrentIdx] ===
                          mod3CurrentQ.correctIndex
                            ? "border-emerald-400/60 bg-emerald-950/50"
                            : "border-rose-400/60 bg-rose-950/40"
                        }`}
                      >
                        <div
                          className={`font-mono text-sm font-bold ${
                            mod3Answers[mod3CurrentIdx] ===
                            mod3CurrentQ.correctIndex
                              ? "text-emerald-300"
                              : "text-rose-300"
                          }`}
                        >
                          {mod3Answers[mod3CurrentIdx] ===
                          mod3CurrentQ.correctIndex
                            ? "✔ Jawaban benar"
                            : "✘ Jawaban belum tepat"}
                        </div>

                        {mod3Answers[mod3CurrentIdx] !==
                          mod3CurrentQ.correctIndex && (
                          <p className="font-serif text-sm leading-relaxed text-slate-200">
                            <strong className="font-mono text-xs uppercase text-emerald-300">
                              Jawaban benar:
                            </strong>{" "}
                            {String.fromCharCode(65 + mod3CurrentQ.correctIndex)}
                            . {mod3CurrentQ.options[mod3CurrentQ.correctIndex]}
                          </p>
                        )}

                        <div className="border-t border-white/10 pt-2">
                          <div className="mb-1 font-mono text-xs font-bold uppercase text-slate-400">
                            Pembahasan
                          </div>
                          <p className="font-serif text-base leading-relaxed text-slate-200">
                            {mod3CurrentQ.explanation}
                          </p>
                        </div>
                      </div>
                    )}

                    {mod3Feedback && (
                      <p className="rounded-lg border border-amber-400/40 bg-amber-950/40 px-3 py-2 font-serif text-sm leading-relaxed text-amber-200">
                        {mod3Feedback}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* ===== FOOTER NAVIGASI (tetap di bawah) ===== */}
              <div className="flex shrink-0 items-center justify-between border-t border-white/20 bg-slate-950 px-5 py-3">
                <button
                  type="button"
                  onClick={() => setActivePanel(null)}
                  className="rounded-lg border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-sm text-slate-200 hover:bg-white/20"
                >
                  Tutup
                </button>

                {mod3Step === "materi" ? (
                  <button
                    type="button"
                    onClick={startMod3Quiz}
                    className="rounded-lg border border-white bg-white px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                  >
                    Lanjut ke Kuis Modul 3 ➔
                  </button>
                ) : mod3PassedNotice ? (
                  <button
                    type="button"
                    onClick={startMod3Quiz}
                    className="rounded-lg border border-white/40 bg-slate-800 px-4 py-1.5 font-mono text-sm text-slate-100 hover:bg-slate-700"
                  >
                    Ulangi Kuis
                  </button>
                ) : !mod3Checked ? (
                  <button
                    type="button"
                    onClick={handleCheckMod3Answer}
                    className="rounded-lg border border-white bg-white px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                  >
                    Periksa Jawaban
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextMod3Question}
                    className="rounded-lg border border-white bg-white px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                  >
                    {mod3QPos < mod3Queue.length - 1
                      ? "Soal Berikutnya ➔"
                      : "Selesai & Lihat Hasil ➔"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Panel Mini-game (Tahap 5: Pemulihan omni.dat) */}
        {activePanel === "minigame" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 p-4">
            <div className="flex max-h-[520px] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-purple-400/50 bg-slate-950">
              {/* ===== HEADER (tetap di atas) ===== */}
              <div className="flex shrink-0 items-center justify-between border-b border-purple-400/25 px-5 py-3">
                <span className="font-mono text-sm font-bold uppercase text-purple-300">
                  MINI-GAME — PEMULIHAN omni.dat {minigameDone ? "(SELESAI)" : ""}
                </span>
                <span className="rounded-full border border-purple-400/60 bg-purple-950/60 px-3 py-1 font-mono text-xs font-bold text-purple-300">
                  {minigameDone
                    ? "Selesai"
                    : mgPhase === "order"
                    ? "Fase 1: Urutan"
                    : "Fase 2: Nilai"}
                </span>
              </div>

              {/* ===== ISI (area scroll) ===== */}
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-base">
                {minigamePassedNotice && (
                  <div className="space-y-1 rounded-lg border border-purple-400/60 bg-purple-950/60 p-3 text-purple-100">
                    <div className="font-mono text-sm font-bold text-purple-200">
                      ✔ MINI-GAME BERHASIL DISELESAIKAN!
                    </div>
                    <p className="font-serif text-sm leading-relaxed text-purple-100/90">
                      Pembatas laser di ruang kunci kiri atas telah nonaktif.
                      Tutup panel ini, ambil <strong>Kunci (🔑)</strong> di
                      balik laser kiri atas, lalu menuju <strong>EXIT</strong>.
                    </p>
                  </div>
                )}

                {/* Setting dunia */}
                <div className="rounded-lg border border-cyan-400/40 bg-cyan-950/30 px-4 py-2.5 font-mono text-xs text-cyan-200">
                  SETTING SISTEM BERKAS: B = 64 byte per blok • Total 8 blok •
                  Berkas: <strong>omni.dat</strong>
                </div>

                {/* ===== VISUAL BLOK & STATE BERKAS (area status) ===== */}
                <section className="space-y-3 rounded-lg border border-white/10 bg-slate-900/60 p-4">
                  <div className="font-mono text-xs font-bold uppercase text-slate-400">
                    Status Memori
                  </div>

                  <div className="grid grid-cols-8 gap-2">
                    {Array.from({ length: 8 }).map((_, i) => {
                      const used = mgView.used.includes(i);
                      const cursorBlock =
                        mgView.exists && mgView.size > 0
                          ? Math.floor(
                              Math.min(mgView.cursor, mgView.size - 1) / 64
                            )
                          : -1;
                      const hasCursor = used && cursorBlock === i;

                      return (
                        <div
                          key={`blk-${i}`}
                          className="flex flex-col items-center gap-1"
                        >
                          <div
                            className={`flex w-full flex-col items-center rounded-md border py-2 font-mono ${
                              used
                                ? "border-purple-300 bg-purple-500/40 text-purple-100"
                                : "border-white/15 bg-slate-950 text-slate-500"
                            }`}
                          >
                            <span className="text-sm font-bold">{i}</span>
                            <span className="text-[10px]">
                              {used ? "terpakai" : "bebas"}
                            </span>
                          </div>
                          <span
                            className={`h-3 font-mono text-[10px] ${
                              hasCursor ? "text-amber-300" : "text-transparent"
                            }`}
                          >
                            ▲ cursor
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2 font-mono text-xs sm:grid-cols-4">
                    <div className="rounded border border-white/10 bg-slate-950 px-2.5 py-1.5 text-center text-cyan-200">
                      <div className="text-[10px] uppercase text-slate-500">
                        omni.dat
                      </div>
                      {mgView.exists ? "terdaftar" : "belum terdaftar"}
                    </div>
                    <div className="rounded border border-white/10 bg-slate-950 px-2.5 py-1.5 text-center text-cyan-200">
                      <div className="text-[10px] uppercase text-slate-500">
                        size
                      </div>
                      {mgView.size}
                    </div>
                    <div className="rounded border border-white/10 bg-slate-950 px-2.5 py-1.5 text-center text-cyan-200">
                      <div className="text-[10px] uppercase text-slate-500">
                        cursor
                      </div>
                      {mgView.cursor}
                    </div>
                    <div className="rounded border border-white/10 bg-slate-950 px-2.5 py-1.5 text-center text-cyan-200">
                      <div className="text-[10px] uppercase text-slate-500">
                        blok bebas
                      </div>
                      {8 - mgView.used.length}
                    </div>
                  </div>
                </section>

                {/* ===== FASE 1: URUTKAN OPERASI ===== */}
                {!minigameDone && mgPhase === "order" && (
                  <div className="space-y-4">
                    <section className="space-y-3 rounded-lg border border-white/10 bg-slate-900/80 p-4">
                      <p className="font-serif text-lg font-semibold leading-snug text-slate-100">
                        Pulihkan{" "}
                        <code className="font-mono text-base text-cyan-300">
                          omni.dat
                        </code>
                        . Klik operasi sesuai urutan eksekusi yang benar (dari
                        pertama sampai terakhir).
                      </p>

                      <div className="grid grid-cols-2 gap-2.5">
                        {MG_OPS.map((op) => {
                          const pickedIndex = selectedFragments.indexOf(op.id);
                          const isPicked = pickedIndex !== -1;

                          return (
                            <button
                              key={op.id}
                              type="button"
                              onClick={() => handleToggleFragment(op.id)}
                              className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-3 text-left font-mono text-sm transition ${
                                isPicked
                                  ? "border-purple-300 bg-purple-500/30 text-purple-100 ring-1 ring-purple-400/50"
                                  : "border-white/15 bg-slate-950/70 text-slate-200 hover:border-purple-400/50"
                              }`}
                            >
                              <span>{op.text}</span>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                                  isPicked
                                    ? "bg-purple-500 text-black"
                                    : "bg-slate-800 text-slate-300"
                                }`}
                              >
                                {isPicked ? `#${pickedIndex + 1}` : "Pilih"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    <section className="space-y-2.5 rounded-lg border border-white/10 bg-slate-900/60 p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold uppercase text-cyan-300">
                          Urutan Terpilih ({selectedFragments.length}/
                          {MG_OPS.length})
                        </span>
                        {selectedFragments.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedFragments([]);
                              setMinigameFeedback("");
                            }}
                            className="font-mono text-xs text-amber-300 hover:underline"
                          >
                            Reset Susunan
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {MG_OPS.map((_, slotIdx) => {
                          const opObj = MG_OPS.find(
                            (item) => item.id === selectedFragments[slotIdx]
                          );
                          return (
                            <div
                              key={`slot-${slotIdx}`}
                              className={`flex items-center gap-2 rounded-lg border px-3 py-2 font-mono text-sm ${
                                opObj
                                  ? "border-purple-400/50 bg-slate-950"
                                  : "border-dashed border-white/20 bg-slate-950/60"
                              }`}
                            >
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-slate-300">
                                {slotIdx + 1}
                              </span>
                              <span
                                className={
                                  opObj ? "text-cyan-200" : "text-slate-500"
                                }
                              >
                                {opObj ? opObj.text : "Kosong"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  </div>
                )}

                {/* ===== FASE 2: PILIH NILAI PER LANGKAH ===== */}
                {!minigameDone && mgPhase === "values" && (
                  <div className="space-y-4">
                    {/* Badge & progres */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full border border-purple-400/60 bg-purple-950/60 px-3 py-1 font-mono text-xs font-bold text-purple-300">
                          Langkah {mgStepIdx + 1} dari {MG_STEPS.length}
                        </span>
                        <span className="font-mono text-xs text-slate-400">
                          {mgStep.title}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded bg-slate-800">
                        <div
                          className="h-full bg-purple-400 transition-all"
                          style={{
                            width: `${
                              ((mgStepIdx +
                                (mgChecked && mgChosen === mgStep.correctIndex
                                  ? 1
                                  : 0)) /
                                MG_STEPS.length) *
                              100
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Pertanyaan + opsi */}
                    <div className="space-y-3 rounded-lg border border-white/10 bg-slate-900/80 p-4">
                      <p className="font-serif text-lg font-semibold leading-snug text-slate-100">
                        {mgStep.prompt}
                      </p>
                      <div className="space-y-2.5">
                        {mgStep.options.map((opt, optIdx) => {
                          const selected = mgChosen === optIdx;
                          const isCorrectOpt = optIdx === mgStep.correctIndex;

                          let optClass =
                            "border-white/10 bg-slate-950/70 hover:border-purple-400/50";
                          let badgeClass = "bg-slate-800 text-slate-300";
                          if (mgChecked && isCorrectOpt) {
                            optClass = "border-emerald-400 bg-emerald-950/60";
                            badgeClass = "bg-emerald-500 text-black";
                          } else if (mgChecked && selected && !isCorrectOpt) {
                            optClass = "border-rose-400 bg-rose-950/50";
                            badgeClass = "bg-rose-500 text-black";
                          } else if (selected) {
                            optClass =
                              "border-purple-400/80 bg-purple-950/30 ring-1 ring-purple-400/50";
                            badgeClass = "bg-purple-500 text-black";
                          }

                          return (
                            <label
                              key={opt}
                              className={`flex items-start gap-3 rounded-lg border px-3.5 py-3 ${optClass} ${
                                mgChecked ? "cursor-default" : "cursor-pointer"
                              }`}
                            >
                              <input
                                type="radio"
                                name={`mg-step-${mgStepIdx}`}
                                checked={selected}
                                disabled={mgChecked}
                                onChange={() => {
                                  setMgChosen(optIdx);
                                  setMinigameFeedback("");
                                }}
                                className="sr-only"
                              />
                              <span
                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${badgeClass}`}
                              >
                                {String.fromCharCode(65 + optIdx)}
                              </span>
                              <span className="font-serif text-base leading-relaxed text-slate-200">
                                {opt}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Pembahasan (seragam dengan kuis modul) */}
                    {mgChecked && (
                      <div
                        className={`space-y-2 rounded-lg border p-4 ${
                          mgChosen === mgStep.correctIndex
                            ? "border-emerald-400/60 bg-emerald-950/50"
                            : "border-rose-400/60 bg-rose-950/40"
                        }`}
                      >
                        <div
                          className={`font-mono text-sm font-bold ${
                            mgChosen === mgStep.correctIndex
                              ? "text-emerald-300"
                              : "text-rose-300"
                          }`}
                        >
                          {mgChosen === mgStep.correctIndex
                            ? "✔ Nilai benar"
                            : "✘ Nilai belum tepat — pelajari pembahasan lalu coba lagi"}
                        </div>

                        {mgChosen !== mgStep.correctIndex && (
                          <p className="font-serif text-sm leading-relaxed text-slate-200">
                            <strong className="font-mono text-xs uppercase text-emerald-300">
                              Jawaban benar:
                            </strong>{" "}
                            {String.fromCharCode(65 + mgStep.correctIndex)}.{" "}
                            {mgStep.options[mgStep.correctIndex]}
                          </p>
                        )}

                        <div className="border-t border-white/10 pt-2">
                          <div className="mb-1 font-mono text-xs font-bold uppercase text-slate-400">
                            Pembahasan
                          </div>
                          <p className="font-serif text-base leading-relaxed text-slate-200">
                            {mgStep.explanation}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {minigameFeedback && !minigamePassedNotice && (
                  <p className="rounded-lg border border-amber-400/40 bg-amber-950/40 px-3 py-2 font-serif text-sm leading-relaxed text-amber-200">
                    {minigameFeedback}
                  </p>
                )}
              </div>

              {/* ===== FOOTER NAVIGASI (tetap di bawah) ===== */}
              <div className="flex shrink-0 items-center justify-between border-t border-purple-400/25 bg-slate-950 px-5 py-3">
                <button
                  type="button"
                  onClick={() => setActivePanel(null)}
                  className="rounded-lg border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-sm text-slate-200 hover:bg-white/20"
                >
                  Tutup
                </button>

                {!minigameDone && mgPhase === "order" && (
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleResetMinigame}
                      className="rounded-lg border border-white/20 bg-slate-800 px-4 py-1.5 font-mono text-sm text-slate-200 hover:bg-slate-700"
                    >
                      Ulangi
                    </button>
                    <button
                      type="button"
                      onClick={handleVerifyMinigame}
                      className="rounded-lg border border-purple-400 bg-purple-500 px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                    >
                      Verifikasi Urutan
                    </button>
                  </div>
                )}

                {!minigameDone && mgPhase === "values" && (
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleResetMinigame}
                      className="rounded-lg border border-white/20 bg-slate-800 px-4 py-1.5 font-mono text-sm text-slate-200 hover:bg-slate-700"
                    >
                      Ulangi dari Awal
                    </button>
                    {!mgChecked ? (
                      <button
                        type="button"
                        onClick={handleCheckMgValue}
                        className="rounded-lg border border-purple-400 bg-purple-500 px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                      >
                        Periksa Nilai
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleNextMgStep}
                        className="rounded-lg border border-purple-400 bg-purple-500 px-4 py-1.5 font-mono text-sm font-bold text-black hover:brightness-110"
                      >
                        {mgChosen !== mgStep.correctIndex
                          ? "Coba Lagi"
                          : mgStepIdx < MG_STEPS.length - 1
                          ? "Langkah Berikutnya ➔"
                          : "Selesaikan Pemulihan ➔"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Panel dasar interaksi lainnya */}
        {activePanel &&
          activePanel !== "mod1" &&
          activePanel !== "mod2" &&
          activePanel !== "mod3" &&
          activePanel !== "minigame" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-4">
              <div className="max-w-md w-full rounded-xl border border-cyan-400/40 bg-slate-950 p-5 text-xs space-y-3">
                <div className="font-mono font-bold text-cyan-300 uppercase">
                  Panel Interaksi — {activePanel}
                </div>
                <p className="text-slate-300">{statusMessage}</p>
                <button
                  type="button"
                  onClick={() => setActivePanel(null)}
                  className="rounded-lg border border-cyan-400/50 bg-cyan-950 px-4 py-1.5 font-mono text-cyan-200 hover:bg-cyan-900"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

        {/* Notifikasi di tengah layar saat pemain respawn terkena duri biru */}
        {spikeRespawnNotice && (
          <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-slate-950/35">
            <div className="mx-5 w-full max-w-md rounded-2xl border border-cyan-300/80 bg-slate-950/95 px-7 py-6 text-center shadow-[0_0_25px_rgba(34,211,238,0.55),0_0_60px_rgba(59,130,246,0.3)] backdrop-blur-md animate-in fade-in zoom-in duration-200">
              <div className="mb-2 text-4xl">⚠️</div>
              <h2 className="mb-2 font-mono text-lg font-black tracking-wider text-cyan-200">
                ANDA TERKENA DURI BIRU!
              </h2>
              <p className="text-sm text-slate-200">
                Kamu kembali ke titik awal. Kedepannya harap hati-hati yaa...
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Bar status progres */}
      <div className="mt-2 flex w-[1024px] items-center justify-between rounded-lg border border-white/10 bg-slate-950/70 px-4 py-1.5 text-[11px] text-slate-300">
        <span>{statusMessage}</span>
        <span className="font-mono text-cyan-300">
          M1:{mod1Done ? "✔" : "—"} | M2:{mod2Done ? "✔" : "—"} | M3:
          {mod3Done ? "✔" : "—"} | MG:{minigameDone ? "✔" : "—"}
        </span>
      </div>
    </main>
  );
}