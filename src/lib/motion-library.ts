/**
 * Pustaka motion untuk Gading (Spesialis Motion Graphics): repo GitHub yang dipakai saat membuat video, diambil versi terkunci lewat jorgtech_get_skill.
 * Isi tiap entri diperiksa dari README/daftar SKILL.md repo aslinya (Desember 2026). Versi DIKUNCI di skills/registry.json (commit SHA); pembaruan hanya lewat scripts/update-skills.mjs + review manual.
 */

export type MotionRepo = {
  id: string;
  repo: string;
  name: string;
  /** skill-pack = berisi SKILL.md untuk agen; library/tool = pustaka atau alat yang dipakai di kode. */
  type: "skill-pack" | "library" | "tool";
  what: string;
  /** Isi penting (nama skill/gaya/blok) supaya agen tahu apa yang bisa ditarik. */
  inside?: string;
  /** Petunjuk pemakaian. Isi skill selalu diambil versi terkunci lewat jorgtech_get_skill, bukan dari GitHub langsung. */
  pull: string;
  note?: string;
  /** Pola file (relatif ke repo) yang dikunci/disalin oleh scripts/vendor-skills.mjs. Kosong = pustaka/alat (metadata saja). */
  files?: string[];
  /** Nama paket untuk mengunci versi pustaka. */
  pkg?: { npm?: string; pip?: string };
};

/** Petunjuk baku: ambil versi terkunci dari registry skill Jorgtech. */
const getSkill = (id: string) => `Ambil versi terkunci: jorgtech_get_skill("gh-${id}") (tanpa 'bagian' untuk isi utama dan daftar bagian).`;
/** Petunjuk baku untuk pustaka: pasang versi yang dikunci di registry. */
const lib = (id: string, install: string) => `${install} dengan versi terkunci dari jorgtech_get_skill("gh-${id}").`;

export const MOTION_REPOS: MotionRepo[] = [
  {
    id: "claude-animation-skills",
    repo: "artemnovitckii/claude-animation-skills",
    name: "Claude Animation Skills (11 gaya reels)",
    type: "skill-pack",
    what: "Sebelas skill animasi reels tanpa footage: penjelas kartun 3D 'what if', stick figure, garis minimal, rute peta 3D, exploded view, grafik garis, low-poly PS1, voxel ala Minecraft, luar angkasa vektor datar, dan line art.",
    inside: "/zach-d-films, /zach-3d-films, /stick-figure, /minimalistic-graphics, /map-route, /breakdown, /graph, /low-poly, /minecraft, /kurzgesagt, /dan-koe (folder skills/<nama>/SKILL.md)",
    pull: getSkill("claude-animation-skills"),
    note: "Lisensi belum dinyatakan jelas (NOASSERTION): cek dulu sebelum dipakai komersial.",
    files: ["skills/*/SKILL.md", "README.md"],
  },
  {
    id: "claude-animated-shorts",
    repo: "mromidev/claude-animated-shorts",
    name: "Claude Animated Shorts",
    type: "skill-pack",
    what: "Short cerita animasi vertikal 55-70 detik: karakter 2D di dunia 3D berwarna, garis tinta, lens blur, kamera melayang, musik & SFX, dirender dengan three.js + Remotion.",
    inside: "SKILL.md (pipeline lengkap), templates/ (dunia, karakter, audio, skrip QA), references/STYLE_BIBLE.md + laporan & frame referensi",
    pull: getSkill("claude-animated-shorts"),
    note: "Cerita, karakter, dan suara harus milik sendiri; referensi hanya untuk gaya.",
    files: ["SKILL.md", "README.md", "references/STYLE_BIBLE.md", "references/reports/*.md"],
  },
  {
    id: "mg-styles-15",
    repo: "Vincentwei1021/mg-styles-15",
    name: "15 Motion Design Styles",
    type: "skill-pack",
    what: "Lima belas gaya motion design, masing-masing film 10 detik lengkap dengan catatan gaya, prompt penuh, dan source. Gambar dari SVG/Canvas/WebGL/three.js, suara dari kode; render lewat window.renderAt(t) + headless Chrome + ffmpeg.",
    inside: "prompts/: 01-flat-vector, 02-line-art, 03-isometric, 04-3d-render, 05-cel-boil, 06-collage, 07-liquid, 08-morph, 09-bauhaus, 10-synthwave, 12-aurora-glass, 18-hanazi, 19-paperclip, 20-pixel, 22-hud; plus harness/, lib/, rubric.md, template.md",
    pull: getSkill("mg-styles-15"),
    files: ["README.md", "prompts/*.md", "rubric.md", "template.md"],
  },
  {
    id: "rossark-motion",
    repo: "rossark0/rossark-motion-skill",
    name: "Rossark Motion (SVG jadi hidup)",
    type: "skill-pack",
    what: "Menghidupkan gambar SVG jadi animasi 60 fps yang terasa hidup: wajah hidup (kedip, lirik, senyum), akting seluruh tubuh, adegan, follow-through, idle yang tak pernah berhenti; mesin untuk React Native dan SwiftUI.",
    inside: "SKILL.md, MOTION.md (catatan proyek), templates/react-native/motion.ts & liveFace.tsx, templates/swiftui/, tools/sheet.sh, track_edges.py, sample_colors.py",
    pull: getSkill("rossark-motion"),
    files: ["SKILL.md", "MOTION.md", "README.md"],
  },
  {
    id: "sakuga-vfx",
    repo: "finktheartist/sakuga-vfx",
    name: "Sakuga VFX (UI bergaya anime)",
    type: "skill-pack",
    what: "Dua belas kontrol UI (tombol, toggle, slider, checkbox, progress, toast, tooltip, dll.) yang bereaksi seperti anime: squash & overshoot pegas, ledakan impak, asap, kristal, onomatope; satu file per elemen tanpa dependensi.",
    inside: "skills/sakuga-vfx/SKILL.md, folder per elemen (button/, toggle/, slider/, ...)",
    pull: getSkill("sakuga-vfx"),
    files: ["skills/sakuga-vfx/**/*.md", "README.md"],
  },
  {
    id: "anidoodle",
    repo: "alexgreensh/anidoodle",
    name: "anidoodle (32 gaya gambar dari kode)",
    type: "skill-pack",
    what: "Ilustrasi, timelapse menggambar, loop, film penjelas, video peluncuran, dan seni web interaktif dalam 32 gaya (pensil, cat air, kapur, krayon, risograph, pixel art, sumi-e, woodcut, dll.), musik juga ditulis dalam kode; hasil identik di setiap render.",
    inside: "skills/anidoodle/SKILL.md (juga plugins/anidoodle/skills/anidoodle/SKILL.md)",
    pull: getSkill("anidoodle"),
    files: ["skills/anidoodle/**/*.md"],
  },
  {
    id: "hyperframes",
    repo: "heygen-com/hyperframes",
    name: "HyperFrames (HTML jadi MP4)",
    type: "skill-pack",
    what: "Framework open-source HeyGen untuk mengubah HTML/CSS/JS, media, dan animasi yang bisa di-seek menjadi MP4 deterministik; edit footage sendiri atau buat/remake video lewat agen.",
    inside: ".claude/skills/: captions-overlay, changelog-video, cut-the-curve, motion-doctrine, oversized-cursor, seam-craft; registry/blocks/ (judul, carousel, orbit card, kamera, dll.)",
    pull: getSkill("hyperframes"),
    files: [".claude/skills/*/SKILL.md", ".claude/skills/*/references/*.md"],
  },
  {
    id: "remotion-skills",
    repo: "remotion-dev/skills",
    name: "Remotion Agent Skills",
    type: "skill-pack",
    what: "Skill resmi Remotion untuk agen: praktik terbaik, membuat proyek, caption, elemen, interaktivitas, peta, multimedia, render, video SaaS, studio, dan upgrade.",
    inside: "remotion-best-practices (induk), remotion-create, remotion-captions, remotion-elements, remotion-maps, remotion-multimedia, remotion-render, remotion-saas, remotion-markup, remotion-studio, remotion-license, ...",
    pull: getSkill("remotion-skills"),
    files: ["skills/*/SKILL.md", "README.md"],
  },
  {
    id: "remotion",
    repo: "remotion-dev/remotion",
    name: "Remotion",
    type: "library",
    what: "Membuat video secara programatik dengan React: komposisi, sekuens, audio, render MP4 lokal atau di cloud.",
    pull: lib("remotion", "npm i remotion @remotion/cli"),
    note: "Perusahaan di atas ukuran tertentu perlu lisensi berbayar Remotion: cek skill remotion-license sebelum pemakaian komersial.",
    pkg: { npm: "remotion" },
  },
  {
    id: "motion-canvas",
    repo: "motion-canvas/motion-canvas",
    name: "Motion Canvas",
    type: "library",
    what: "Animasi vektor berbasis kode TypeScript dengan editor waktu nyata; kuat untuk penjelas, diagram, kode, dan animasi yang disinkronkan ke voice-over.",
    pull: lib("motion-canvas", "npm i @motion-canvas/core @motion-canvas/2d"),
    pkg: { npm: "@motion-canvas/core" },
  },
  {
    id: "gsap",
    repo: "greensock/GSAP",
    name: "GSAP",
    type: "library",
    what: "Mesin animasi JavaScript berkinerja tinggi (timeline, easing, ScrollTrigger, SplitText, MorphSVG, dll.), gratis termasuk semua plugin; pengendali waktu di banyak skill di atas.",
    pull: lib("gsap", "npm i gsap"),
    pkg: { npm: "gsap" },
  },
  {
    id: "theatre",
    repo: "theatre-js/theatre",
    name: "Theatre.js",
    type: "library",
    what: "Editor motion design untuk web: keyframe dan sekuens visual untuk objek DOM/three.js, cocok untuk koreografi presisi yang bisa diedit tangan.",
    pull: lib("theatre", "npm i @theatre/core @theatre/studio"),
    pkg: { npm: "@theatre/core" },
  },
  {
    id: "lottie-web",
    repo: "airbnb/lottie-web",
    name: "Lottie Web",
    type: "library",
    what: "Memutar animasi After Effects (JSON Lottie) di web, Android, iOS, dan React Native; untuk animasi UI/ikon/onboarding yang ringan.",
    pull: lib("lottie-web", "npm i lottie-web"),
    pkg: { npm: "lottie-web" },
  },
  {
    id: "manim",
    repo: "ManimCommunity/manim",
    name: "Manim",
    type: "library",
    what: "Framework Python untuk animasi matematika dan sains yang presisi (rumus, grafik fungsi, geometri, transformasi).",
    pull: lib("manim", "pip install manim"),
    pkg: { pip: "manim" },
  },
  {
    id: "threejs",
    repo: "mrdoob/three.js",
    name: "three.js",
    type: "library",
    what: "Pustaka 3D JavaScript: dunia 3D, kamera, cahaya, material, dan shader; mesin 3D untuk short animasi, peta, exploded view, dan judul 3D.",
    pull: lib("threejs", "npm i three"),
    pkg: { npm: "three" },
  },
  {
    id: "blender-mcp",
    repo: "ahujasid/mcp-for-blender",
    name: "MCP for Blender",
    type: "tool",
    what: "Mengendalikan Blender dengan AI lewat MCP: modeling, pembuatan adegan, material, dan render 3D berkualitas tinggi.",
    pull: lib("blender-mcp", "Pasang paket PyPI mcp-for-blender (hanya dari repo resmi ahujasid/mcp-for-blender)"),
    note: "Plugin komunitas, bukan dari Blender Foundation; lisensi GPL-3.0.",
    pkg: { pip: "mcp-for-blender" },
  },
  {
    id: "impeccable",
    repo: "pbakaus/impeccable",
    name: "Impeccable",
    type: "skill-pack",
    what: "Kosakata desain untuk agen: polish, bolder, quieter, critique, audit, dan pendeteksi 'AI slop'; dipakai untuk memoles tipografi, warna, dan tata letak setiap frame/halaman sebelum dirender.",
    inside: ".claude/skills/impeccable/SKILL.md",
    pull: getSkill("impeccable"),
    files: [".claude/skills/impeccable/**/*.md"],
  },
];

/** Tipe konten → repo utama dan pendukung (id dari MOTION_REPOS). */
export const MOTION_ROUTES: { content: string; primary: string[]; support: string[]; tip: string }[] = [
  { content: "Penjelas 'apa jadinya kalau…' / edukasi kartun 3D", primary: ["claude-animation-skills"], support: ["threejs", "gsap"], tip: "Pakai /zach-d-films; untuk gaya lebih sederhana /stick-figure." },
  { content: "Short cerita animasi vertikal (55-70 dtk, karakter 2D di dunia 3D)", primary: ["claude-animated-shorts"], support: ["remotion", "threejs"], tip: "Ikuti pipeline SKILL.md: fakta → naskah → suara → shot plan → still → render → QA frame." },
  { content: "Data, angka, pertumbuhan, grafik", primary: ["claude-animation-skills", "motion-canvas"], support: ["manim", "hyperframes", "gsap"], tip: "/graph untuk satu angka besar; Manim bila butuh presisi matematis." },
  { content: "Rumus, sains, matematika", primary: ["manim"], support: ["motion-canvas", "claude-animation-skills"], tip: "/kurzgesagt untuk tema luar angkasa bergaya vektor datar." },
  { content: "Peta, rute, lokasi, perjalanan", primary: ["claude-animation-skills", "remotion-skills"], support: ["threejs"], tip: "/map-route atau skill remotion-maps." },
  { content: "Produk: exploded view, fitur, teardown", primary: ["claude-animation-skills", "blender-mcp"], support: ["threejs"], tip: "/breakdown untuk cepat; Blender bila butuh render realistis." },
  { content: "Kutipan, motivasi, konten minimalis", primary: ["claude-animation-skills"], support: ["anidoodle", "gsap"], tip: "/minimalistic-graphics atau /dan-koe." },
  { content: "Gaya visual tertentu (flat vector, line art, isometrik, cel/line boil, kolase, liquid, morph, bauhaus, synthwave, aurora glass, pixel, HUD, dll.)", primary: ["mg-styles-15"], support: ["gsap", "threejs"], tip: "Ambil prompts/<gaya>.md sebagai bible gaya, nilai dengan rubric.md." },
  { content: "Retro: low-poly PS1, voxel/blok", primary: ["claude-animation-skills"], support: ["threejs"], tip: "/low-poly atau /minecraft." },
  { content: "Ilustrasi tangan, doodle, timelapse menggambar, gaya artistik", primary: ["anidoodle"], support: ["mg-styles-15"], tip: "Pilih salah satu dari 32 gaya anidoodle sesuai brand." },
  { content: "Karakter/maskot yang hidup (wajah, akting, idle), animasi aplikasi", primary: ["rossark-motion"], support: ["lottie-web", "gsap"], tip: "Satu jam (clock) untuk seluruh adegan, pivot asli, follow-through." },
  { content: "Demo produk/UI, micro-interaction, efek anime", primary: ["sakuga-vfx", "hyperframes"], support: ["gsap", "impeccable"], tip: "Skill oversized-cursor dan captions-overlay HyperFrames untuk demo layar." },
  { content: "Video promo/SaaS, peluncuran, changelog, edit footage + caption", primary: ["hyperframes", "remotion-skills"], support: ["remotion", "impeccable"], tip: "HyperFrames (changelog-video, captions-overlay) atau remotion-saas + remotion-captions." },
  { content: "Template video berulang/massal (banyak varian)", primary: ["remotion", "remotion-skills"], support: ["hyperframes"], tip: "Satu komposisi berparameter, render banyak varian." },
  { content: "Animasi web/landing page interaktif", primary: ["gsap", "theatre"], support: ["lottie-web", "threejs", "impeccable"], tip: "Theatre.js bila koreografi perlu diedit visual." },
  { content: "Judul/adegan 3D sinematik", primary: ["threejs", "blender-mcp"], support: ["hyperframes", "theatre"], tip: "Blok judul 3D di registry HyperFrames bisa jadi titik awal." },
];

export const motionRepo = (id: string) => MOTION_REPOS.find((r) => r.id === id);
