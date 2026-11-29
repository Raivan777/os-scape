"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Platform = { x: number; y: number; w: number; h: number };
type Job = { id: string; name: string; burst: number };

export default function Stage6() {
  const router = useRouter();

  // Koordinat game memakai kanvas 1024 x 576 (16:9), disesuaikan dengan stage6bg.jpeg.
  const W = 1024;
  const H = 576;
  const FLOOR = 548;

  // ─── KONSTANTA PEMAIN & SPRITE (Selaras Stage 1 & Stage 3) ───
  const VISUAL_W = 54;
  const VISUAL_H = 82;
  const PLAYER_W = 44;
  const PLAYER_H = 76;
  const MOVE_SPEED = 3.6;
  // Dikalibrasi untuk tinggi pijakan Stage 6 (y=362 berjarak 186 px dari lantai y=548) dengan double jump
  const JUMP_POWER = -10.2;
  const DOUBLE_JUMP_POWER = -10.4;
  const GRAVITY = 0.52;

  // Pijakan disesuaikan dengan struktur platform pada stage6bg.jpeg.
  const platforms: Platform[] = [
    { x: 122, y: 202, w: 250, h: 24 },   // pijakan kiri atas (di bawah layar biru)
    { x: 252, y: 362, w: 122, h: 22 },   // pijakan kecil kiri bawah (lampu kuning)
    { x: 396, y: 274, w: 158, h: 24 },   // pijakan tengah (lokasi konsol/tuas)
    { x: 608, y: 366, w: 94, h: 22 },    // pijakan pilar tengah-kanan
    { x: 744, y: 156, w: 220, h: 24 },   // pijakan kanan atas (area layar/konsol atas)
    { x: 860, y: 366, w: 118, h: 22 },   // pijakan kanan bawah (area ikon jam pasir)
    { x: 0, y: FLOOR, w: W, h: H - FLOOR }, // lantai utama bawah
  ];

  const [playerX, setPlayerX] = useState(55);
  const [playerY, setPlayerY] = useState(FLOOR - PLAYER_H);
  const [isJumping, setIsJumping] = useState(false);
  const [facingLeft, setFacingLeft] = useState(false);
  const [isWalking, setIsWalking] = useState(false);
  const [playerSprite, setPlayerSprite] = useState<string>("/idle.png");

  const playerRef = useRef({
    x: 55,
    y: FLOOR - PLAYER_H,
    vy: 0,
    jumping: false,
    canDoubleJump: false,
  });
  const animRef = useRef<{
    action: "idle" | "walk_r" | "walk_l" | "jump" | "jetpack";
    frame: number;
    lastFrameTime: number;
    facing: "right" | "left";
    isDoubleJumping: boolean;
  }>({
    action: "idle",
    frame: 0,
    lastFrameTime: 0,
    facing: "right",
    isDoubleJumping: false,
  });

  const keys = useRef(new Set<string>());
  const [nearLever, setNearLever] = useState(false);
  const [miniGameOpen, setMiniGameOpen] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [queue, setQueue] = useState<(Job | null)[]>([null, null, null]);
  const [gateOpen, setGateOpen] = useState(false);
  const [portalActive, setPortalActive] = useState(false);
  const [enteringPortal, setEnteringPortal] = useState(false);
  const [missionComplete, setMissionComplete] = useState(false);
  const portalTransitionRef = useRef(false);

  // Preload semua sprite animasi karakter seperti di Stage 1 & 3
  useEffect(() => {
    const sprites = [
      "/idle.png",
      "/jump-1.png",
      "/jetpack-1.png",
      "/jetpack-2.png",
      ...Array.from({ length: 6 }, (_, i) => `/walk-r-${i + 1}.png`),
      ...Array.from({ length: 6 }, (_, i) => `/walk-l-${i + 1}.png`),
    ];
    sprites.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const createJobs = () => {
    const values: number[] = [];
    while (values.length < 3) {
      const value = Math.floor(Math.random() * 14) + 2;
      if (!values.includes(value)) values.push(value);
    }
    setJobs([
      { id: "A", name: "Modul A", burst: values[0] },
      { id: "B", name: "Modul B", burst: values[1] },
      { id: "C", name: "Modul C", burst: values[2] },
    ]);
    setQueue([null, null, null]);
  };

  const openMiniGame = () => {
    createJobs();
    setMiniGameOpen(true);
  };

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "e" && nearLever && !miniGameOpen && !missionComplete) openMiniGame();
      if (key === "escape") setMiniGameOpen(false);
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        event.preventDefault();
      }

      // Lompat & Double Jump (abaikan auto-repeat saat tombol ditahan)
      if ((key === "w" || key === "arrowup" || key === " ") && !event.repeat) {
        if (!miniGameOpen && !missionComplete && !enteringPortal) {
          const p = playerRef.current;
          if (!p.jumping) {
            p.vy = JUMP_POWER;
            p.jumping = true;
            p.canDoubleJump = true;
            animRef.current.isDoubleJumping = false;
          } else if (p.canDoubleJump) {
            p.vy = DOUBLE_JUMP_POWER;
            p.canDoubleJump = false;
            animRef.current.isDoubleJumping = true;
          }
        }
      }

      if (key === "a" || key === "arrowleft") {
        setFacingLeft(true);
        setIsWalking(true);
        animRef.current.facing = "left";
      } else if (key === "d" || key === "arrowright") {
        setFacingLeft(false);
        setIsWalking(true);
        animRef.current.facing = "right";
      }

      keys.current.add(key);
    };
    const up = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      keys.current.delete(key);

      const stillLeft = keys.current.has("a") || keys.current.has("arrowleft");
      const stillRight = keys.current.has("d") || keys.current.has("arrowright");

      if (stillLeft) {
        setFacingLeft(true);
        setIsWalking(true);
        animRef.current.facing = "left";
      } else if (stillRight) {
        setFacingLeft(false);
        setIsWalking(true);
        animRef.current.facing = "right";
      } else if (key === "a" || key === "arrowleft" || key === "d" || key === "arrowright") {
        setIsWalking(false);
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [nearLever, miniGameOpen, missionComplete, enteringPortal]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (!miniGameOpen && !missionComplete && !enteringPortal) {
        const p = playerRef.current;
        const input = keys.current;
        let moveX = 0;
        if (input.has("a") || input.has("arrowleft")) {
          moveX -= MOVE_SPEED;
          setFacingLeft(true);
          animRef.current.facing = "left";
        }
        if (input.has("d") || input.has("arrowright")) {
          moveX += MOVE_SPEED;
          setFacingLeft(false);
          animRef.current.facing = "right";
        }
        setIsWalking(moveX !== 0);

        let nextX = Math.max(0, Math.min(W - PLAYER_W, p.x + moveX));

        // Gerbang akses sisi kanan terbuka setelah puzzle SJF selesai.
        const barrier = { x: 748, y: 310, w: 10, h: 238 };
        if (!gateOpen && p.y + PLAYER_H > barrier.y && p.y < barrier.y + barrier.h) {
          if (moveX > 0 && p.x + PLAYER_W <= barrier.x + 4 && nextX + PLAYER_W > barrier.x) {
            nextX = barrier.x - PLAYER_W;
          } else if (moveX < 0 && p.x >= barrier.x + barrier.w - 4 && nextX < barrier.x + barrier.w) {
            nextX = barrier.x + barrier.w;
          }
        }
        p.x = nextX;

        const prevY = p.y;
        const oldBottom = p.y + PLAYER_H;
        p.vy += GRAVITY;
        p.y += p.vy;

        // Batas atap layar
        if (p.y <= 8) {
          p.y = 8;
          if (p.vy < 0) p.vy = 1.0;
        }

        // Logika kejedot pada bagian bawah platform saat melompat ke atas
        if (p.vy < 0) {
          for (const plat of platforms) {
            if (plat.y >= FLOOR) continue;
            const platBottom = plat.y + plat.h;
            const isUnderPlat = p.x + PLAYER_W > plat.x + 4 && p.x < plat.x + plat.w - 4;
            if (isUnderPlat && p.y <= platBottom && prevY >= platBottom - 10) {
              p.y = platBottom;
              p.vy = 1.0;
            }
          }
        }

        // Landing collision: hanya mendarat saat bergerak turun melewati top platform.
        for (const plat of platforms) {
          const bottom = p.y + PLAYER_H;
          const horizontal = p.x + PLAYER_W > plat.x && p.x < plat.x + plat.w;
          if (horizontal && p.vy >= 0 && oldBottom <= plat.y + 12 && bottom >= plat.y) {
            p.y = plat.y - PLAYER_H;
            p.vy = 0;
            p.jumping = false;
            p.canDoubleJump = false;
            animRef.current.isDoubleJumping = false;
          }
        }

        // Titik konsol/tuas pada pijakan tengah (x: 475, y: 274).
        const leverCenter = { x: 475, y: 250 };
        const playerCenter = { x: p.x + PLAYER_W / 2, y: p.y + PLAYER_H / 2 };
        const dist = Math.hypot(playerCenter.x - leverCenter.x, playerCenter.y - leverCenter.y);
        setNearLever(dist < 75);

        // Portal berada di area pintu/panel kanan bawah setelah puzzle diselesaikan.
        if (portalActive && p.x > 915 && p.y >= 380 && !portalTransitionRef.current) {
          portalTransitionRef.current = true;
          setEnteringPortal(true);
          window.setTimeout(() => {
            setMissionComplete(true);
          }, 350);
        }

        // Update animasi sprite karakter (sama persis dengan Stage 1 & Stage 3)
        const ar = animRef.current;
        const nowAnim = performance.now();
        const isAirborne = p.jumping || Math.abs(p.vy) > 0.05;
        const isFacingLeft = ar.facing === "left";
        const walking = moveX !== 0;

        let nextSprite = "/idle.png";
        if (isAirborne) {
          const isDoubleJump = ar.isDoubleJumping || (!p.canDoubleJump && p.jumping);
          if (isDoubleJump) {
            if (ar.action !== "jetpack") {
              ar.action = "jetpack";
              ar.frame = 1;
              ar.lastFrameTime = nowAnim;
            } else if (nowAnim - ar.lastFrameTime >= 100) {
              ar.frame = ar.frame === 1 ? 2 : 1;
              ar.lastFrameTime = nowAnim;
            }
            nextSprite = `/jetpack-${ar.frame}.png`;
          } else {
            ar.action = "jump";
            ar.frame = 1;
            nextSprite = "/jump-1.png";
          }
        } else if (walking && !isFacingLeft) {
          if (ar.action !== "walk_r") {
            ar.action = "walk_r";
            ar.frame = 1;
            ar.lastFrameTime = nowAnim;
          } else if (nowAnim - ar.lastFrameTime >= 120) {
            ar.frame = (ar.frame % 6) + 1;
            ar.lastFrameTime = nowAnim;
          }
          nextSprite = `/walk-r-${ar.frame}.png`;
        } else if (walking && isFacingLeft) {
          if (ar.action !== "walk_l") {
            ar.action = "walk_l";
            ar.frame = 1;
            ar.lastFrameTime = nowAnim;
          } else if (nowAnim - ar.lastFrameTime >= 120) {
            ar.frame = (ar.frame % 6) + 1;
            ar.lastFrameTime = nowAnim;
          }
          nextSprite = `/walk-l-${ar.frame}.png`;
        } else {
          ar.action = "idle";
          ar.frame = 0;
          nextSprite = "/idle.png";
        }

        setPlayerSprite(nextSprite);
        setPlayerX(p.x);
        setPlayerY(p.y);
        setIsJumping(p.jumping);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [miniGameOpen, missionComplete, enteringPortal, gateOpen, portalActive, router]);

  const handleDrop = (index: number, job: Job) => {
    setQueue((previous) => {
      const next = [...previous];
      next.forEach((item, i) => {
        if (item?.id === job.id) next[i] = null;
      });
      next[index] = job;
      return next;
    });
  };

  const verifyQueue = () => {
    if (queue.some((job) => job === null)) {
      alert("Isi seluruh slot antrean terlebih dahulu.");
      return;
    }
    const ordered = queue as Job[];
    if (ordered[0].burst <= ordered[1].burst && ordered[1].burst <= ordered[2].burst) {
      setGateOpen(true);
      setPortalActive(true);
      setMiniGameOpen(false);
      alert("✅ Reaktor aktif! Urutan SJF benar. Akses kanan terbuka dan portal aktif.");
    } else {
      alert("❌ Urutan belum tepat. Susun modul dari burst time terkecil ke terbesar.");
      setQueue([null, null, null]);
    }
  };

  if (missionComplete) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#060411] p-4 text-white">
        <div className="max-w-md w-full rounded-2xl border border-cyan-500/40 bg-black/85 p-8 text-center shadow-[0_0_60px_rgba(34,211,238,0.3)] backdrop-blur-md">
          <span className="text-6xl block mb-4 animate-bounce">🚀</span>
          <h1 className="text-2xl font-bold font-mono text-cyan-300 mb-2">MISI SELESAI!</h1>
          <p className="text-sm text-gray-300 mb-6">
            Anda berhasil meretas modul inti OMNI dan mencapai ruang pelarian kapal alien!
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

  return (
    <main className="min-h-screen bg-[#030712] text-white flex flex-col items-center justify-center p-3">
      <header className="mb-3 flex w-[1024px] items-center justify-between rounded-xl border border-cyan-400/30 bg-slate-950/80 px-5 py-2 text-xs">
        <strong className="text-amber-300 tracking-widest">OS-SCAPE // STAGE 6</strong>
        <span>A / D: Jalan • W / Spasi: Lompat • E: Interaksi</span>
        <span className={gateOpen ? "text-emerald-300" : "text-amber-300"}>
          AKSES KANAN: {gateOpen ? "TERBUKA" : "TERKUNCI (SJF)"}
        </span>
      </header>

      <section
        className="relative overflow-hidden border-2 border-cyan-400/30 shadow-[0_0_45px_#000]"
        style={{
          width: W,
          height: H,
          backgroundImage: "url('/stage6bg.jpeg')",
          backgroundSize: "100% 100%",
        }}
      >
        {/* Hitbox platform transparan mengikuti visual stage6bg.jpeg */}
        {platforms.map((plat, index) => (
          <div
            key={index}
            className="absolute pointer-events-none"
            style={{ left: plat.x, top: plat.y, width: plat.w, height: plat.h }}
          />
        ))}

        {/* Konsol interaksi mini-game SJF pada pijakan tengah */}
        <button
          type="button"
          onClick={openMiniGame}
          className="absolute z-20 flex h-10 w-14 items-center justify-center rounded-md border border-amber-300/80 bg-amber-400/15 text-[10px] font-bold text-amber-200 hover:bg-amber-400/25"
          style={{ left: 448, top: 234 }}
          aria-label="Aktifkan konsol SJF"
        >
          SJF
          {nearLever && (
            <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-amber-300 px-2 py-0.5 text-[10px] font-black text-black">
              [E] Konsol
            </span>
          )}
        </button>

        {/* Indikator gerbang akses sisi kanan sebelum puzzle SJF selesai */}
        {!gateOpen && (
          <div
            className="absolute z-10 pointer-events-none border-l-2 border-dashed border-cyan-300/70 bg-cyan-400/10"
            style={{ left: 748, top: 310, width: 10, height: 238 }}
          />
        )}

        {/* Karakter astronot memakai sprite & animasi lengkap selaras Stage 1 & Stage 3 */}
        <div
          className="absolute z-30 pointer-events-none transition-opacity duration-300"
          style={{
            left: `${playerX}px`,
            top: `${playerY}px`,
            width: `${PLAYER_W}px`,
            height: `${PLAYER_H}px`,
            opacity: enteringPortal ? 0 : 1,
          }}
        >
          {/* Kontainer visual VISUAL_W x VISUAL_H terpusat pada hitbox */}
          <div
            className="absolute"
            style={{
              left: `${(PLAYER_W - VISUAL_W) / 2}px`,
              bottom: "0px",
              width: `${VISUAL_W}px`,
              height: `${VISUAL_H}px`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={playerSprite}
              alt="Player"
              draggable={false}
              className="absolute select-none pointer-events-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]"
              style={{
                width: `${VISUAL_H}px`,
                height: `${VISUAL_H}px`,
                bottom: 0,
                left: "50%",
                objectFit: "contain",
                objectPosition: "center bottom",
                transform: ((isJumping || !isWalking) && facingLeft)
                  ? "translateX(-50%) scaleX(-1)"
                  : "translateX(-50%)",
                transformOrigin: "center bottom",
              }}
            />
          </div>
        </div>

        {/* Portal status di sisi kanan bawah */}
        <div
          className={`absolute right-6 top-[435px] z-20 rounded-full border-2 px-3 py-2 text-xs font-black ${
            portalActive
              ? "border-emerald-300 bg-emerald-500/40 text-emerald-100 shadow-[0_0_25px_#34d399]"
              : "border-purple-300/50 bg-purple-900/40 text-purple-200"
          }`}
        >
          {portalActive ? "PORTAL AKTIF →" : "PORTAL TERKUNCI"}
        </div>
      </section>

      {miniGameOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border-2 border-cyan-400 bg-slate-950 p-6 shadow-[0_0_45px_#0891b2]">
            <div className="flex items-start justify-between border-b border-cyan-400/30 pb-4">
              <div>
                <h2 className="text-lg font-black tracking-wider text-cyan-300">KONSOL REAKTOR // SJF</h2>
                <p className="mt-1 text-xs text-slate-300">
                  Tarik modul ke slot antrean dengan burst time terkecil hingga terbesar.
                </p>
              </div>
              <button
                onClick={() => setMiniGameOpen(false)}
                className="rounded border border-slate-600 px-3 py-1 text-xs"
              >
                Tutup ✕
              </button>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-amber-300">
                Modul proses tersedia
              </p>
              <div className="grid grid-cols-3 gap-3">
                {jobs.map((job) => {
                  const placed = queue.some((slot) => slot?.id === job.id);
                  return (
                    <div
                      key={job.id}
                      draggable={!placed}
                      onDragStart={(event) => event.dataTransfer.setData("text/plain", job.id)}
                      className={`rounded-xl border p-3 ${
                        placed
                          ? "opacity-40 border-slate-700"
                          : "cursor-grab border-cyan-400/60 bg-cyan-950/50"
                      }`}
                    >
                      <div className="font-black text-cyan-200">{job.name}</div>
                      <div className="mt-2 text-xs text-slate-300">
                        Burst time: <b className="text-amber-300">{job.burst} ms</b>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-emerald-300">
                Antrean eksekusi (SJF)
              </p>
              <div className="grid grid-cols-3 gap-3">
                {queue.map((job, index) => (
                  <div
                    key={index}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      const id = event.dataTransfer.getData("text/plain");
                      const selected = jobs.find((item) => item.id === id);
                      if (selected) handleDrop(index, selected);
                    }}
                    className="min-h-24 rounded-xl border-2 border-dashed border-emerald-400/50 bg-emerald-950/30 p-3 text-center"
                  >
                    <div className="text-[10px] text-emerald-300">SLOT {index + 1}</div>
                    {job ? (
                      <button
                        onClick={() =>
                          setQueue((old) => old.map((item, i) => (i === index ? null : item)))
                        }
                        className="mt-2 w-full rounded bg-emerald-500/20 p-2 text-xs"
                      >
                        {job.name}
                        <br />
                        <b>{job.burst} ms</b>
                        <br />
                        <span className="text-[10px]">Klik untuk keluarkan</span>
                      </button>
                    ) : (
                      <div className="mt-4 text-xs text-slate-500">Drop modul di sini</div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setQueue([null, null, null])}
                className="rounded-lg border border-slate-600 px-4 py-2 text-xs"
              >
                Reset
              </button>
              <button
                onClick={verifyQueue}
                className="rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2 text-xs font-black"
              >
                Aktifkan Reaktor
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}