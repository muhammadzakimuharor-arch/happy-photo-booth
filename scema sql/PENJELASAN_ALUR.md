# Panduan Alur Program, OOP, CSS Kontainer & Database Supabase — Happy Photo Booth

Dokumen ini merangkum **arsitektur terpisah (CSS, HTML, JS, SQL)** dan **peta baris lengkap** (**Styling `gaya/*.css` ↔ Struktur `tampilan/*.html` ↔ Logika `logika/*.js` ↔ Database `supabase_schema.sql`**) untuk proyek Pemrograman Berorientasi Objek.

---

## 1. Struktur Folder Proyek (CSS, HTML, JS Terpisah)

```text
happy photo booth/
├── gaya/                      <-- Khusus Styling (CSS)
│   ├── tema.css               <-- Palet warna ColorHunt (:root) & komponen bersama Admin (288 baris)
│   ├── login.css              <-- Gaya animasi sliding Login <-> Register (267 baris)
│   ├── dashboard.css          <-- Gaya halaman Dashboard Admin (143 baris)
│   ├── kategori.css           <-- Gaya halaman Kelola Kategori (90 baris)
│   └── dashboard_user.css     <-- Gaya halaman Studio Pelanggan / User (714 baris)
├── tampilan/                  <-- Khusus Struktur Halaman (HTML + komentar referensi CSS & JS)
│   ├── login.html             <-- Pintu masuk Admin & User (142 baris)
│   ├── dashboard.html         <-- Dashboard Admin Bingkai (171 baris)
│   ├── kategori.html          <-- Kelola Kategori Admin (167 baris)
│   └── dashboard_user.html    <-- Studio Pelanggan / User (248 baris)
├── logika/                    <-- Khusus Logika OOP (JavaScript Class)
│   ├── supabaseClient.js      <-- Singleton koneksi Supabase (`SupabaseKoneksi`, 44 baris)
│   ├── login.js               <-- `LoginLogic` & `RegisterLogic` (369 baris)
│   ├── dashboard.js           <-- `DashboardLogic` CRUD Bingkai Admin (370 baris)
│   ├── kategori.js            <-- `KategoriLogic` CRUD Kategori Admin (282 baris)
│   └── dashboard_user.js      <-- `UserDashboardLogic` Katalog + CRUD Sesi User (611 baris)
├── scema sql/                 <-- Skema SQL & Dokumentasi Alur
│   ├── PENJELASAN_ALUR.md     <-- Dokumentasi pemetaan CSS <-> HTML <-> JS <-> DB
│   ├── supabase_schema.sql    <-- Skema SQL lengkap 5 tabel PostgreSQL (251 baris)
│   └── supabase_update_user.sql <-- Skema SQL tambahan tabel `pengguna` & `pesanan_booth`
└── .env                       <-- Catatan konfigurasi URL & key (diabaikan git)
```

---

## 2. Peta 5 Tabel Database (`supabase_schema.sql`)

| Tabel | Baris SQL | Kolom Utama | Dipakai Oleh |
| :--- | :--- | :--- | :--- |
| **`public.admin`** | Baris 21–54 | `id`, `username` (unique), `nama_lengkap`, `password`, `created_at` | `LoginLogic` (login Admin → `dashboard.html`) & cek duplikat di `RegisterLogic` |
| **`public.pengguna`** | Baris 61–94 | `id`, `username` (unique), `nama_lengkap`, `password`, `created_at` | `LoginLogic` (login User → `dashboard_user.html`) & `RegisterLogic` (`INSERT` akun pelanggan) |
| **`public.kategori`** | Baris 102–137 | `id`, `nama` (unique), `ikon`, `deskripsi`, `created_at` | `KategoriLogic` (CRUD), `DashboardLogic` (filter & dropdown), `UserDashboardLogic` (filter tema) |
| **`public.bingkai`** | Baris 145–209 | `id`, `nama`, `kategori_id` (**FK** → `kategori.id`), `layout`, `harga`, `gambar`, `aktif`, `created_at` | `DashboardLogic` (CRUD), `KategoriLogic` (hitung jumlah), `UserDashboardLogic` (katalog aktif) |
| **`public.pesanan_booth`** | Baris 216–251 | `id`, `pengguna_id` (**FK** → `pengguna.id`), `bingkai_id` (**FK** → `bingkai.id`), `nama_sesi`, `jumlah_cetak`, `total_harga`, `catatan`, `status`, `created_at` | `UserDashboardLogic` (`SELECT`, `INSERT`, `UPDATE`, `DELETE` sesi foto user) |

---

## 3. Halaman Login & Register (`tampilan/login.html` ↔ `gaya/login.css` ↔ `logika/login.js`)

**Pemanggil CSS:** `tampilan/login.html` **baris 10–11** memuat `../gaya/tema.css` dan `../gaya/login.css`.

### A. Peta Kontainer HTML ↔ CSS (`tampilan/login.html` ↔ `gaya/login.css` & `gaya/tema.css`)

| Kontainer / Elemen di `tampilan/login.html` | Selector CSS yang Mengatur | File & Baris CSS |
| :--- | :--- | :--- |
| Palet warna global (`--cream`, `--pink`, `--mauve`, `--brown-warm`, `--brown-dark`) | `:root` | `gaya/tema.css` **baris 6–30** |
| **Baris 14**: `<body class="auth-page">` | `body.auth-page` | `gaya/login.css` **baris 5–16** |
| **Baris 20**: `<div id="auth-wrapper" class="login-wrapper">` | `.login-wrapper` & `.login-wrapper.is-register` | `gaya/login.css` **baris 21–32** & **63–75** |
| **Baris 27**: `<div class="form-panel register-panel">` (panel form kiri) | `.form-panel` & `.register-panel` | `gaya/login.css` **baris 34–44** & **54–61** |
| **Baris 37–59, 87–97**: `.form-group` & `<input>` | `.form-group`, `.register-panel .form-group`, `.form-group input` | `gaya/login.css` **baris 150–172** |
| **Baris 62 & 100**: `<button class="btn-login">` | `.btn-login` | `gaya/login.css` **baris 174–189** |
| **Baris 65–68 & 103–106**: `.register-prompt` & `.btn-register-small` | `.register-prompt` & `.btn-register-small` | `gaya/login.css` **baris 191–218** |
| **Baris 77**: `<div class="form-panel login-panel">` (panel form kanan) | `.form-panel` & `.login-panel` | `gaya/login.css` **baris 34–44** & **46–52** |
| **Baris 32, 82, 83**: `#reg-pesan`, `#pesan-error`, `#pesan-sukses` | `.error-msg` & `.success-msg` | `gaya/login.css` **baris 220–242** |
| **Baris 115–133**: `<div class="banner-overlay">` + konten banner | `.banner-overlay`, `.banner-content`, `.banner-for-login`, `.banner-for-register`, `.badge-ai` | `gaya/login.css` **baris 78–145** |
| Tampilan layar sempit / HP (`<= 720px`) | `@media (max-width: 720px)` | `gaya/login.css` **baris 244–267** |

### B. Peta Logika `LoginLogic` (`logika/login.js` baris 13–165)

| Baris di `logika/login.js` | Penjelasan Syntax / Logika | Terhubung ke `tampilan/login.html` | Arah Database (`public.admin` / `public.pengguna`) |
| :--- | :--- | :--- | :--- |
| **Baris 19** | `this.db = SupabaseKoneksi.ambilClient();` | **Baris 138–139** (`<script>` CDN & `supabaseClient.js`) | Endpoint `https://sznohshckvzbkrydjzju.supabase.co/rest/v1/` |
| **Baris 22–27** | Binding `#form-login`, `#username`, `#password`, `#pesan-error`, `#pesan-sukses`, tombol submit | **Baris 86, 90, 96, 82, 83, 100** | Kolom `username` & `password` |
| **Baris 35–40** | `pasangEvent()` menahan reload (`e.preventDefault()`) & memanggil `prosesLogin()` | **Baris 86 & 100** (form disubmit / tombol diklik) | — |
| **Baris 49–50** | `.value.trim()` mengambil ketikan Username & Password | **Baris 90 & 96** | — |
| **Baris 68–97** | Cek `admin`; jika cocok, simpan `hpb_session` (`role: "admin"`) → `dashboard.html` | Redirect ke `tampilan/dashboard.html` | **SELECT** `public.admin` where `username` & `password` |
| **Baris 100–129** | Jika bukan admin, cek `pengguna`; jika cocok, simpan `hpb_session` (`role: "user"`) → `dashboard_user.html` | Redirect ke `tampilan/dashboard_user.html` | **SELECT** `public.pengguna` where `username` & `password` |
| **Baris 131 / 148–152** | `tampilkanError(teks)` menampilkan pesan kesalahan | **Baris 82** (`<div id="pesan-error">`) | — |

### C. Peta Logika `RegisterLogic` (`logika/login.js` baris 184–363)

| Baris di `logika/login.js` | Penjelasan Syntax / Logika | Terhubung ke `tampilan/login.html` | Arah Database (`public.pengguna`) |
| :--- | :--- | :--- | :--- |
| **Baris 189–193** | Mengikat `#auth-wrapper`, `#btn-buka-register`, `#btn-kembali-login` | **Baris 20, 105, 67** | — |
| **Baris 196–202** | Mengikat `#reg-pesan`, `#form-register`, `#reg-nama`, `#reg-username`, `#reg-password`, `#reg-konfirmasi`, `#btn-submit-register` | **Baris 32, 35, 40, 46, 52, 58, 62** | Kolom `nama_lengkap`, `username`, `password` |
| **Baris 217–249** | `bukaRegister()` tambah `.is-register` (banner geser kiri → kanan); `kembaliKeLogin()` hapus `.is-register` | **Baris 105, 67, 20, 115** (`.banner-overlay`) | — |
| **Baris 256–278** | Validasi input nama, username (>=3 char, tanpa spasi), password (>=6 char), konfirmasi | **Baris 40, 46, 52, 58**; error di **Baris 32** | — |
| **Baris 288–307** | Cek duplikat `username` di `admin` dan `pengguna` secara paralel | — | **SELECT** `public.admin` & `public.pengguna` |
| **Baris 310–318** | Simpan akun pelanggan baru | — | **INSERT** ke tabel `public.pengguna` |
| **Baris 328–334** | Geser balik ke panel Login, isi `#username`, tampilkan pesan sukses | **Baris 20, 90, 83** | — |
| **Baris 366–369** | `DOMContentLoaded` menjalankan `new LoginLogic()` & `new RegisterLogic()` | **Baris 140** (`<script src="../logika/login.js">`) | — |

---

## 4. Halaman Dashboard Admin (`tampilan/dashboard.html` ↔ `gaya/tema.css` & `gaya/dashboard.css` ↔ `logika/dashboard.js`)

**Pemanggil CSS:** `tampilan/dashboard.html` **baris 12–13** memuat `../gaya/tema.css` dan `../gaya/dashboard.css`.

### A. Peta Kontainer HTML ↔ CSS (`tampilan/dashboard.html`)

| Kontainer / Elemen di `tampilan/dashboard.html` | Selector CSS yang Mengatur | File & Baris CSS |
| :--- | :--- | :--- |
| **Baris 16**: `<body class="admin-page">` | `body.admin-page` | `gaya/tema.css` **baris 42–50** |
| **Baris 19–38**: `<aside class="sidebar">` + `.brand` + `.nav-menu` | `.sidebar`, `.sidebar .brand`, `.brand-logo`, `.brand-text`, `.nav-menu`, `.nav-item` | `gaya/tema.css` **baris 140–218** |
| **Baris 45**: `<main class="main-content">` | `.main-content` | `gaya/tema.css` **baris 221–227** |
| **Baris 47–63**: `<header class="topbar">` + badge & tombol aksi | `.topbar`, `.topbar-title`, `.topbar-actions`, `.badge-ai`, `.btn-soft`, `.btn-primary` | `gaya/tema.css` **baris 70–127** & **229–254** |
| **Baris 57 & 139–153**: `#input-cari` & seluruh input modal | `.search-input` | `gaya/dashboard.css` **baris 17–31** |
| **Baris 66–93**: `<section class="grid-stats">` + `.stat-card` + `.stat-icon` | `.grid-stats`, `.card`, `.stat-card`, `.stat-label`, `.stat-value` / `.stat-icon` | `gaya/tema.css` **baris 53–67, 257–283** & `gaya/dashboard.css` **baris 5–15** |
| **Baris 96–98**: `.section-header` & `#container-kategori.filter-pills` | `.section-header`, `.filter-pills`, `.pill-btn` | `gaya/dashboard.css` **baris 33–65** |
| **Baris 101 & 105–127**: `#container-bingkai.grid-frames` & template `.frame-card` | `.grid-frames`, `.frame-card`, `.frame-preview`, `.frame-title`, `.frame-meta`, `.frame-price`, `.frame-actions` | `gaya/dashboard.css` **baris 67–124** & `gaya/tema.css` **baris 53, 80, 128** |
| **Baris 130–164**: `#modal-bingkai.modal-overlay` & `.modal-card-admin` | `.modal-overlay` & `.modal-card-admin` | `gaya/dashboard.css` **baris 127–143** & `gaya/tema.css` **baris 53** |

### B. Peta Logika `DashboardLogic` (`logika/dashboard.js`)

| Baris di `logika/dashboard.js` | Penjelasan Syntax / Logika | Terhubung ke `tampilan/dashboard.html` | Arah Database (`public.kategori` & `public.bingkai`) |
| :--- | :--- | :--- | :--- |
| **Baris 36–41** | Binding container, template card, modal, form, dan preview upload | **Baris 101, 97, 105, 130, 135, 154** | — |
| **Baris 53–57** | Event Logout → hapus `admin_login` & `hpb_session` → `login.html` | **Baris 37** (`#btn-logout`) | — |
| **Baris 60–84** | Event cari, buka modal tambah, batal modal, baca file PNG, submit form | **Baris 57, 61, 158, 153, 135, 160** | — |
| **Baris 92–129** | `muatSemuaData()` ambil kategori & bingkai + JOIN kategori dengan `Promise.all` | Mengisi **Baris 97, 101, 141** | **SELECT** `public.kategori` & `public.bingkai` JOIN `kategori` |
| **Baris 135–172** | `renderKategori()` membuat filter pill & mengisi `<select>` kategori | **Baris 97** (`#container-kategori`) & **Baris 141** (`#input-kategori`) | Sumber `public.kategori` (`id`, `nama`) |
| **Baris 179–226** | `renderBingkai()` clone `<template>` dan pasang tombol Edit & Hapus | **Baris 105–127** ditempel ke **Baris 101** | Data `public.bingkai` |
| **Baris 231–282** | `bukaModalTambah()`, `bukaModalEdit(item)`, `tutupModal()`, `bacaFilePNG()` | **Baris 130, 132, 135, 137, 139, 141, 143, 149, 153, 154** | `FileReader` → `bingkai.gambar` |
| **Baris 289–330** | `simpanBingkai()` cek `#edit-id`: ada → **UPDATE**, kosong → **INSERT** | **Baris 135, 137, 139, 141, 143, 149** | **UPDATE** / **INSERT** tabel `public.bingkai` |
| **Baris 335–351** | `hapusBingkai(id, nama)` konfirmasi lalu hapus | **Baris 124** (`.js-btn-hapus`) | **DELETE** `public.bingkai` |
| **Baris 356–364** | `updateStatistik()` memperbarui 3 kartu angka statistik | **Baris 71, 80, 89** | Jumlah `public.kategori` & `public.bingkai` |
| **Baris 368–370** | `DOMContentLoaded` menjalankan `new DashboardLogic()` | **Baris 167–169** | — |

---

## 5. Halaman Kelola Kategori (`tampilan/kategori.html` ↔ `gaya/tema.css` & `gaya/kategori.css` ↔ `logika/kategori.js`)

**Pemanggil CSS:** `tampilan/kategori.html` **baris 12–13** memuat `../gaya/tema.css` dan `../gaya/kategori.css`.

### A. Peta Kontainer HTML ↔ CSS (`tampilan/kategori.html`)

| Kontainer / Elemen di `tampilan/kategori.html` | Selector CSS yang Mengatur | File & Baris CSS |
| :--- | :--- | :--- |
| **Baris 16, 19–40, 47**: `<body class="admin-page">`, `.sidebar`, `.main-content` | `body.admin-page`, `.sidebar`, `.nav-menu`, `.main-content` | `gaya/tema.css` **baris 42–50, 140–227** |
| **Baris 50–64**: `<header class="topbar">` | `.topbar`, `.topbar-title`, `.topbar-actions`, `.badge-ai`, `.btn-primary` | `gaya/tema.css` **baris 70–116, 229–254** |
| **Baris 60 & 130–149**: `#input-cari-kategori` & field modal | `.input-field` | `gaya/kategori.css` **baris 5–19** |
| **Baris 67–85**: `<section class="grid-stats">` + `.category-icon` | `.grid-stats`, `.card`, `.stat-card` / `.category-icon` | `gaya/tema.css` **baris 53–67, 257–283** & `gaya/kategori.css` **baris 41–51** |
| **Baris 88 & 92–114**: `#container-list-kategori.grid-categories` & `.category-card` | `.grid-categories`, `.category-card`, `.category-header`, `.category-icon`, `.category-title`, `.category-desc`, `.category-actions` | `gaya/kategori.css` **baris 21–71** & `gaya/tema.css` **baris 53, 80, 128** |
| **Baris 117–160**: `#modal-kategori.modal-overlay` & `.modal-card-admin` | `.modal-overlay` & `.modal-card-admin` | `gaya/kategori.css` **baris 74–90** & `gaya/tema.css` **baris 53** |

### B. Peta Logika `KategoriLogic` (`logika/kategori.js`)

| Baris di `logika/kategori.js` | Penjelasan Syntax / Logika | Terhubung ke `tampilan/kategori.html` | Arah Database (`public.kategori` & `public.bingkai`) |
| :--- | :--- | :--- | :--- |
| **Baris 34–37** | Binding container, template card, modal, dan form | **Baris 88, 92, 117, 123** | — |
| **Baris 48–52** | Event Logout → hapus `admin_login` & `hpb_session` → `login.html` | **Baris 37** (`#btn-logout`) | — |
| **Baris 55–74** | Event cari, buka modal tambah, batal modal, submit form | **Baris 60, 62, 154, 123, 156** | — |
| **Baris 81–115** | `muatDataDariSupabase()` ambil kategori & `bingkai.kategori_id` | Mengisi **Baris 88, 72, 81** | **SELECT** `public.kategori` & `public.bingkai` |
| **Baris 121–158** | `renderKategori()` clone `<template>`, hitung jumlah bingkai, pasang tombol Edit & Hapus | **Baris 92–114** ditempel ke **Baris 88** | Data `public.kategori` + relasi `bingkai.kategori_id` |
| **Baris 163–187** | `bukaModalTambah()`, `bukaModalEdit(kat)`, `tutupModal()` | **Baris 117, 119, 125, 130, 136, 149** | — |
| **Baris 192–237** | `simpanKategori()` cek duplikat lalu **UPDATE** / **INSERT** | **Baris 125, 130, 136, 149** | **UPDATE** / **INSERT** tabel `public.kategori` |
| **Baris 243–265** | `hapusKategori(id, nama)` cek pemakaian bingkai lalu hapus | **Baris 111** (`.js-btn-hapus`) | **DELETE** `public.kategori` |
| **Baris 270–276** | `updateStatistik()` perbarui angka total | **Baris 72 & 81** | Jumlah `public.kategori` & `public.bingkai` |
| **Baris 280–282** | `DOMContentLoaded` menjalankan `new KategoriLogic()` | **Baris 163–165** | — |

---

## 6. Halaman Studio Pelanggan / User (`tampilan/dashboard_user.html` ↔ `gaya/dashboard_user.css` ↔ `logika/dashboard_user.js`)

**Pemanggil CSS:** `tampilan/dashboard_user.html` **baris 12–13** memuat `../gaya/tema.css` dan `../gaya/dashboard_user.css`.

### A. Peta Kontainer HTML ↔ CSS (`tampilan/dashboard_user.html` ↔ `gaya/dashboard_user.css`)

| Kontainer / Elemen di `tampilan/dashboard_user.html` | Selector CSS yang Mengatur | File & Baris CSS |
| :--- | :--- | :--- |
| **Baris 16**: `<body class="user-page">` | `body.user-page` | `gaya/dashboard_user.css` **baris 5–12** |
| **Baris 23–48**: `<header class="studio-header">` + `.header-inner`, `.brand`, `.nav-tabs`, `.user-actions` | `.studio-header`, `.header-inner`, `.studio-header .brand`, `.brand-mark`, `.nav-tabs`, `.tab-btn`, `.tab-count`, `.user-actions`, `.user-chip`, `.btn-outline` | `gaya/dashboard_user.css` **baris 17–155** |
| **Baris 51**: `<main class="container">` | `.container` | `gaya/dashboard_user.css` **baris 160–164** |
| **Baris 59–83 & 160–167**: `.hero-bar` + `.toolbar` + `.search-box` + `.field-select` | `.hero-bar`, `.hero-title`, `.hero-sub`, `.toolbar`, `.search-box`, `.field-input`, `.field-select` | `gaya/dashboard_user.css` **baris 166–236** |
| **Baris 86**: `<div id="container-kategori-user" class="category-strip">` | `.category-strip` & `.cat-pill` | `gaya/dashboard_user.css` **baris 238–268** |
| **Baris 89**: `<div class="catalog-layout">` (workspace 2 kolom) | `.catalog-layout` & `@media (max-width: 960px)` | `gaya/dashboard_user.css` **baris 271–276** & **705–709** |
| **Baris 91 & 176–190**: `#container-bingkai-user.frames-grid` & template `.frame-card` | `.frames-grid`, `.frame-card`, `.selected`, `.frame-stage`, `.frame-cat-tag`, `.wireframe-wrap`, `.strip-mockup`, `.frame-title`, `.frame-meta`, `.frame-price`, `.btn-select-frame` | `gaya/dashboard_user.css` **baris 278–447** |
| **Baris 94–151**: `<aside class="studio-panel">` (panel kanan pratinjau & form sesi) | `.studio-panel`, `.panel-kicker`, `.panel-heading`, `.preview-box`, `.preview-photo-bg`, `.preview-frame-fg`, `.selected-summary`, `.booking-form`, `.row-2`, `.total-box`, `body.user-page .btn-primary`, `.upload-test-row`, `.btn-reset-foto` | `gaya/dashboard_user.css` **baris 452–601** |
| **Baris 170 & 193–212**: `#container-pesanan-user.orders-grid` & template `.order-card` | `.orders-grid`, `.order-card`, `.order-top`, `.status-badge`, `.order-meta`, `.order-actions`, `body.user-page .btn-danger-soft`, `.empty-state` | `gaya/dashboard_user.css` **baris 606–669** & **694–703** |
| **Baris 215–241**: `#modal-edit-pesanan.modal-overlay` & `.modal-card` | `.modal-overlay` & `.modal-card` | `gaya/dashboard_user.css` **baris 672–692** |

### B. Peta Logika `UserDashboardLogic` (`logika/dashboard_user.js`)

| Baris di `logika/dashboard_user.js` | Penjelasan Syntax / Logika | Terhubung ke `tampilan/dashboard_user.html` | Arah Database (`kategori`, `bingkai`, `pesanan_booth`) |
| :--- | :--- | :--- | :--- |
| **Baris 26–27 & 83–106** | Ambil client Supabase, baca sesi `hpb_session` (`role: "user"`), tampilkan nama di header | **Baris 44** (`#user-badge-nama`) & **45** (`#btn-logout`) | Data akun dari `public.pengguna` saat login |
| **Baris 39–72** | Binding tab, filter, katalog grid, panel pratinjau kanan, form pesan, dan modal edit pesanan | **Baris 36–220** | — |
| **Baris 113–165** | `pasangEvent()` hubungkan logout, ganti tab, cari, filter layout, jumlah cetak, foto uji, submit pesan, & edit pesanan | **Baris 45, 36, 37, 166, 72, 76, 131, 108, 109, 119, 236, 220** | — |
| **Baris 172–233** | `muatSemuaData()` ambil `kategori`, `bingkai` aktif, & `pesanan_booth` milik `pengguna.id` | Mengisi **Baris 86, 91, 99, 170, 38** | **SELECT** `public.kategori`, `public.bingkai`, `public.pesanan_booth` |
| **Baris 238–255** | `buatWireframeLayout()` gambar ilustrasi mini strip/grid saat bingkai belum ada file PNG | **Baris 102** (`#preview-wireframe`) & **Baris 181** (`.js-wireframe`) | — |
| **Baris 260–346** | `renderKategori()`, `renderBingkai()`, `pilihBingkai()` filter tema/layout/pencarian & pilih bingkai aktif | **Baris 86, 91, 176–190** | Sumber `public.kategori` & `public.bingkai` |
| **Baris 351–421** | `renderPanelTerpilih()`, `hitungEstimasi()`, `muatFotoUji()`, `resetFotoUji()` | **Baris 99–115, 136, 147** | Harga dari `bingkai.harga` |
| **Baris 426–477** | `simpanPesanan()` kirim sesi baru ke database lalu pindah ke tab Pesanan Saya | **Baris 119–150** (`#form-pesan`) | **INSERT** ke `public.pesanan_booth` |
| **Baris 482–520** | `renderPesanan()` tampilkan daftar riwayat pesanan & perbarui badge jumlah | **Baris 170** (`#container-pesanan-user`), **193–212**, **38** | **SELECT** `public.pesanan_booth` JOIN `bingkai` |
| **Baris 525–570** | `bukaModalEditPesanan()` & `simpanEditPesanan()` ubah nama sesi, jumlah cetak, & catatan | **Baris 215–241** (`#modal-edit-pesanan`) | **UPDATE** `public.pesanan_booth` where `id` & `pengguna_id` |
| **Baris 575–593** | `hapusPesanan(id, namaSesi)` konfirmasi lalu hapus | **Baris 209** (`.js-btn-hapus-pesanan`) | **DELETE** `public.pesanan_booth` where `id` & `pengguna_id` |
| **Baris 599–605** | `gantiTab(tab)` beralih antara Katalog Bingkai ↔ Pesanan Saya | **Baris 57** (`#view-katalog`) & **159** (`#view-pesanan`) | — |
| **Baris 609–611** | `DOMContentLoaded` menjalankan `new UserDashboardLogic()` | **Baris 244–246** | — |
