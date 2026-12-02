/**
 * ============================================================================
 * CLASS OOP HALAMAN DASHBOARD BINGKAI (logika/dashboard.js)
 * ============================================================================
 * Alur Lengkap (Tampilan -> Logika OOP -> Database Supabase):
 *   1. `tampilan/dashboard.html` baris 167–169 memuat CDN Supabase, `supabaseClient.js`, dan file ini.
 *   2. Saat HTML selesai dimuat ("DOMContentLoaded"), dibuat object `new DashboardLogic()`.
 *   3. `constructor()` mengambil koneksi Supabase (`SupabaseKoneksi.ambilClient()`),
 *      mengikat elemen HTML di `tampilan/dashboard.html` ke `this.*`, memasang event,
 *      lalu memanggil `muatSemuaData()`.
 *   4. `muatSemuaData()` mengambil data dari 2 tabel Supabase secara paralel:
 *      - `public.kategori` -> mengisi filter pill (`#container-kategori` baris 97) & dropdown (`#input-kategori` baris 141)
 *      - `public.bingkai` (JOIN `public.kategori`) -> merender card ke `#container-bingkai` (baris 101)
 *   5. Aksi CRUD:
 *      - Tambah Bingkai : klik #btn-tambah-bingkai (baris 61) -> submit #form-bingkai (baris 135) -> INSERT `public.bingkai`
 *      - Edit Bingkai   : klik .js-btn-edit (baris 123) -> submit #form-bingkai (baris 135) -> UPDATE `public.bingkai`
 *      - Hapus Bingkai  : klik .js-btn-hapus (baris 124) -> DELETE `public.bingkai`
 * ============================================================================
 */
class DashboardLogic {
  /**
   * Constructor: menginisialisasi koneksi Supabase, state awal, dan referensi DOM.
   */
  constructor() {
    // Ambil koneksi client Supabase dari logika/supabaseClient.js
    this.db = SupabaseKoneksi.ambilClient();

    // State data yang diisi dari tabel Supabase
    this.daftarKategori = []; // Sumber: tabel `public.kategori`
    this.daftarBingkai = [];  // Sumber: tabel `public.bingkai`
    this.kategoriAktif = "semua"; // Menyimpan "semua" atau `kategori.id` yang sedang dipilih
    this.kataKunci = "";
    this.gambarSementara = "";

    // Mengikat elemen HTML di `tampilan/dashboard.html` ke properti object (`this.*`)
    this.containerBingkai = document.getElementById("container-bingkai");   // Terhubung ke tampilan/dashboard.html baris 101
    this.containerKategori = document.getElementById("container-kategori"); // Terhubung ke tampilan/dashboard.html baris 97
    this.templateCard = document.getElementById("template-card-bingkai");   // Terhubung ke tampilan/dashboard.html baris 105
    this.modal = document.getElementById("modal-bingkai");                  // Terhubung ke tampilan/dashboard.html baris 130
    this.formBingkai = document.getElementById("form-bingkai");             // Terhubung ke tampilan/dashboard.html baris 135
    this.previewUpload = document.getElementById("preview-upload");         // Terhubung ke tampilan/dashboard.html baris 154

    // Jalankan setup event & ambil data awal dari database Supabase
    this.pasangEvent();
    this.muatSemuaData();
  }

  /**
   * Menghubungkan seluruh interaksi tombol/input di `tampilan/dashboard.html` ke method class ini.
   */
  pasangEvent() {
    // Tombol Logout -> terhubung ke tampilan/dashboard.html baris 37 (#btn-logout)
    document.getElementById("btn-logout")?.addEventListener("click", () => {
      localStorage.removeItem("admin_login");
      localStorage.removeItem("hpb_session");
      window.location.href = "login.html";
    });

    // Kolom Cari -> terhubung ke tampilan/dashboard.html baris 57 (#input-cari)
    document.getElementById("input-cari")?.addEventListener("input", (e) => {
      this.kataKunci = e.target.value.toLowerCase();
      this.renderBingkai();
    });

    // Tombol + Tambah Bingkai -> terhubung ke tampilan/dashboard.html baris 61 (#btn-tambah-bingkai)
    document.getElementById("btn-tambah-bingkai")?.addEventListener("click", () => {
      this.bukaModalTambah();
    });

    // Tombol Batal modal -> terhubung ke tampilan/dashboard.html baris 158 (#btn-batal-modal)
    document.getElementById("btn-batal-modal")?.addEventListener("click", () => {
      this.tutupModal();
    });

    // Input Upload File PNG -> terhubung ke tampilan/dashboard.html baris 153 (#input-file-png)
    document.getElementById("input-file-png")?.addEventListener("change", (e) => {
      this.bacaFilePNG(e.target.files[0]);
    });

    // Form Tambah/Edit -> terhubung ke tampilan/dashboard.html baris 135 (#form-bingkai) & baris 160 (submit)
    this.formBingkai?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.simpanBingkai();
    });
  }

  /**
   * Mengambil data terbaru dari Supabase:
   * 1. Tabel `public.kategori` (kolom: id, nama, ikon)
   * 2. Tabel `public.bingkai` + relasi Foreign Key `kategori ( id, nama, ikon )`
   */
  async muatSemuaData() {
    if (this.containerBingkai) {
      this.containerBingkai.innerHTML =
        `<p style="color:#92745B; font-size:14px;">Memuat data bingkai dari Supabase...</p>`;
    }

    try {
      // Jalankan 2 query SELECT secara bersamaan dengan Promise.all
      const [resKategori, resBingkai] = await Promise.all([
        this.db
          .from("kategori")
          .select("id, nama, ikon") // DB: ambil kolom `public.kategori.id`, `nama`, `ikon`
          .order("id", { ascending: true }),
        this.db
          .from("bingkai")
          .select("id, nama, layout, harga, gambar, aktif, kategori_id, kategori ( id, nama, ikon )") // DB: kolom `public.bingkai.*` + JOIN `public.kategori`
          .order("id", { ascending: false })
      ]);

      if (resKategori.error) throw resKategori.error;
      if (resBingkai.error) throw resBingkai.error;

      this.daftarKategori = resKategori.data || []; // Isi array object baris tabel `public.kategori` ({ id, nama, ikon })
      this.daftarBingkai = resBingkai.data || [];   // Isi array object baris tabel `public.bingkai` + relasi `kategori`

      this.renderKategori();
      this.renderBingkai();
    } catch (err) {
      console.error("Gagal memuat data dari Supabase:", err);
      if (this.containerBingkai) {
        this.containerBingkai.innerHTML =
          `<div class="card" style="grid-column:1/-1; color:#B4435C;">
            Gagal mengambil data dari Supabase: <strong>${err.message}</strong>.<br/>
            Pastikan file <code>supabase_schema.sql</code> sudah dijalankan di SQL Editor Supabase.
          </div>`;
      }
    }
  }

  /**
   * Merender tombol filter kategori ke `tampilan/dashboard.html` baris 97 (#container-kategori)
   * dan mengisi dropdown modal di `tampilan/dashboard.html` baris 141 (#input-kategori) dari `public.kategori`.
   */
  renderKategori() {
    if (!this.containerKategori) return;
    this.containerKategori.innerHTML = "";

    // Gabungkan opsi "Semua" (buatan JS) dengan daftar baris dari tabel Supabase `public.kategori`
    const semuaOpsi = [
      { id: "semua", nama: "Semua" }, // Opsi khusus JS untuk menampilkan semua bingkai (bukan baris DB)
      ...this.daftarKategori          // Setiap item punya { id, nama, ikon } dari tabel `public.kategori`
    ];

    semuaOpsi.forEach((kat) => {
      const btn = document.createElement("button");
      const sedangAktif = String(this.kategoriAktif) === String(kat.id); // Bandingkan filter aktif dgn `public.kategori.id`
      btn.className = `pill-btn ${sedangAktif ? "active" : ""}`;
      btn.textContent = kat.nama; // Teks tombol dari kolom `public.kategori.nama` (misal: "Cute Pastel")
      btn.addEventListener("click", () => {
        this.kategoriAktif = kat.id; // Simpan kolom `public.kategori.id` (angka 1, 2, 3...) untuk filter `bingkai.kategori_id`
        this.renderKategori();
        this.renderBingkai();
      });
      this.containerKategori.appendChild(btn); // Masuk ke tampilan/dashboard.html baris 97
    });

    // Isi pilihan <select id="input-kategori"> di tampilan/dashboard.html baris 141
    // value option memakai `kategori.id` agar sesuai kolom Foreign Key `bingkai.kategori_id`
    const selectKategori = document.getElementById("input-kategori");
    if (selectKategori) {
      selectKategori.innerHTML = "";
      this.daftarKategori.forEach((kat) => {
        const opt = document.createElement("option");
        opt.value = kat.id;        // Nilai option = kolom `public.kategori.id` -> disimpan ke FK `public.bingkai.kategori_id`
        opt.textContent = kat.nama; // Teks option = kolom `public.kategori.nama`
        selectKategori.appendChild(opt);
      });
    }

    this.updateStatistik();
  }

  /**
   * Menyaring `this.daftarBingkai` sesuai kategori aktif & kata kunci,
   * lalu meng-clone `tampilan/dashboard.html` baris 105–127 (#template-card-bingkai)
   * dan menampilkannya ke baris 101 (#container-bingkai).
   */
  renderBingkai() {
    if (!this.containerBingkai || !this.templateCard) return;
    this.containerBingkai.innerHTML = "";

    const hasil = this.daftarBingkai.filter((item) => {
      const cocokKategori =
        this.kategoriAktif === "semua" ||
        String(item.kategori_id) === String(this.kategoriAktif); // Cocokkan FK `public.bingkai.kategori_id` dengan `public.kategori.id`
      const cocokCari = item.nama.toLowerCase().includes(this.kataKunci); // Filter ke kolom `public.bingkai.nama`
      return cocokKategori && cocokCari;
    });

    if (hasil.length === 0) {
      this.containerBingkai.innerHTML =
        `<p style="color:#92745B; font-size:14px;">Belum ada bingkai yang cocok.</p>`;
      this.updateStatistik();
      return;
    }

    hasil.forEach((item) => {
      // Kloning cetakan card dari tampilan/dashboard.html baris 105 (#template-card-bingkai)
      const card = this.templateCard.content.cloneNode(true);

      card.querySelector(".js-kategori").textContent = item.kategori?.nama || "Tanpa Kategori";       // HTML baris 109 | DB: JOIN `public.kategori.nama`
      card.querySelector(".js-nama").textContent = item.nama;                                         // HTML baris 115 | DB: `public.bingkai.nama`
      card.querySelector(".js-layout").textContent = item.layout;                                     // HTML baris 118 | DB: `public.bingkai.layout`
      card.querySelector(".js-harga").textContent = `Rp ${Number(item.harga).toLocaleString("id-ID")}`; // HTML baris 119 | DB: `public.bingkai.harga`

      const img = card.querySelector(".js-gambar");             // HTML baris 111
      const placeholder = card.querySelector(".js-placeholder"); // HTML baris 112
      if (item.gambar) {                                         // DB: kolom `public.bingkai.gambar` (Base64 PNG)
        img.src = item.gambar;
        img.style.display = "block";
        if (placeholder) placeholder.style.display = "none";
      } else {
        img.style.display = "none";
        if (placeholder) placeholder.style.display = "block";
      }

      // Hubungkan tombol Edit (HTML baris 123) & Hapus (HTML baris 124, kirim PK `public.bingkai.id`)
      card.querySelector(".js-btn-edit").addEventListener("click", () => this.bukaModalEdit(item));
      card.querySelector(".js-btn-hapus").addEventListener("click", () => this.hapusBingkai(item.id, item.nama));

      this.containerBingkai.appendChild(card); // Tempelkan ke dashboard.html baris 101 (#container-bingkai)
    });

    this.updateStatistik();
  }

  /**
   * Membuka modal (`tampilan/dashboard.html` baris 130) dalam mode TAMBAH BARU.
   */
  bukaModalTambah() {
    document.getElementById("modal-judul").textContent = "Tambah Bingkai Baru"; // dashboard.html baris 132
    document.getElementById("edit-id").value = "";                              // dashboard.html baris 137 (kosong = INSERT)
    this.formBingkai.reset();                                                   // dashboard.html baris 135
    this.gambarSementara = "";
    this.previewUpload.style.display = "none";                                  // dashboard.html baris 154
    this.modal.style.display = "flex";                                          // dashboard.html baris 130
  }

  /**
   * Membuka modal (`tampilan/dashboard.html` baris 130) dalam mode EDIT dengan mengisi input lama.
   */
  bukaModalEdit(item) {
    document.getElementById("modal-judul").textContent = "Edit Bingkai";        // HTML baris 132
    document.getElementById("edit-id").value = item.id;                         // HTML baris 137 | DB: `public.bingkai.id` (PK)
    document.getElementById("input-nama").value = item.nama;                    // HTML baris 139 | DB: `public.bingkai.nama`
    document.getElementById("input-kategori").value = item.kategori_id ? String(item.kategori_id) : ""; // HTML baris 141 | DB: `public.bingkai.kategori_id` (FK)
    document.getElementById("input-layout").value = item.layout;                // HTML baris 143 | DB: `public.bingkai.layout`
    document.getElementById("input-harga").value = item.harga;                  // HTML baris 149 | DB: `public.bingkai.harga`

    this.gambarSementara = item.gambar || ""; // DB: kolom `public.bingkai.gambar`
    if (this.gambarSementara) {
      this.previewUpload.src = this.gambarSementara;                            // dashboard.html baris 154
      this.previewUpload.style.display = "block";
    } else {
      this.previewUpload.style.display = "none";
    }

    this.modal.style.display = "flex";                                          // dashboard.html baris 130
  }

  /**
   * Menutup modal form bingkai (`tampilan/dashboard.html` baris 130).
   */
  tutupModal() {
    this.modal.style.display = "none";
  }

  /**
   * Membaca file PNG dari `#input-file-png` (`tampilan/dashboard.html` baris 153) menggunakan `FileReader`,
   * tampilkan di `#preview-upload` (baris 154), dan simpan string Base64 untuk kolom `bingkai.gambar`.
   */
  bacaFilePNG(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      this.gambarSementara = e.target.result;
      this.previewUpload.src = this.gambarSementara; // dashboard.html baris 154
      this.previewUpload.style.display = "block";
    };
    reader.readAsDataURL(file);
  }

  /**
   * Menyimpan bingkai dari `#form-bingkai` (`tampilan/dashboard.html` baris 135–162) ke Supabase `public.bingkai`.
   * - Jika #edit-id (baris 137) terisi -> kirim query UPDATE ke baris dengan `id` tersebut.
   * - Jika #edit-id (baris 137) kosong -> kirim query INSERT baris baru.
   */
  async simpanBingkai() {
    const idEdit = document.getElementById("edit-id").value;                    // dashboard.html baris 137
    const nama = document.getElementById("input-nama").value.trim();            // dashboard.html baris 139
    const kategoriVal = document.getElementById("input-kategori").value;        // dashboard.html baris 141
    const layout = document.getElementById("input-layout").value;               // dashboard.html baris 143
    const harga = Number(document.getElementById("input-harga").value);         // dashboard.html baris 149

    if (!nama) return;

    // Objek payload harus sesuai nama kolom di tabel Supabase `public.bingkai`
    const payload = {
      nama: nama,                                            // DB: kolom `public.bingkai.nama`
      kategori_id: kategoriVal ? Number(kategoriVal) : null, // DB: kolom `public.bingkai.kategori_id` (FK -> `public.kategori.id`)
      layout: layout,                                        // DB: kolom `public.bingkai.layout`
      harga: harga,                                          // DB: kolom `public.bingkai.harga`
      gambar: this.gambarSementara                           // DB: kolom `public.bingkai.gambar`
    };

    try {
      if (idEdit) {
        // UPDATE public.bingkai SET ... WHERE id = Number(idEdit)
        const { error } = await this.db
          .from("bingkai")
          .update(payload)
          .eq("id", Number(idEdit)); // Cocokkan ke Primary Key `public.bingkai.id`
        if (error) throw error;
      } else {
        // INSERT INTO public.bingkai (...) VALUES (...)
        const { error } = await this.db
          .from("bingkai")
          .insert([payload]);
        if (error) throw error;
      }

      // Muat ulang data dari Supabase agar UI langsung sinkron dengan database
      await this.muatSemuaData();
      this.tutupModal();
    } catch (err) {
      console.error("Gagal menyimpan bingkai:", err);
      alert(`Gagal menyimpan bingkai ke Supabase: ${err.message}`);
    }
  }

  /**
   * Menghapus bingkai dari tabel Supabase `public.bingkai` saat klik `.js-btn-hapus` (`dashboard.html` baris 124).
   */
  async hapusBingkai(id, nama) {
    if (!confirm(`Yakin mau hapus bingkai "${nama}"?`)) return;

    try {
      // DELETE FROM public.bingkai WHERE id = id
      const { error } = await this.db
        .from("bingkai")
        .delete()
        .eq("id", id); // Cocokkan ke Primary Key `public.bingkai.id`
      if (error) throw error;

      await this.muatSemuaData();
    } catch (err) {
      console.error("Gagal menghapus bingkai:", err);
      alert(`Gagal menghapus bingkai: ${err.message}`);
    }
  }

  /**
   * Memperbarui angka statistik di `tampilan/dashboard.html` baris 71, 80, dan 89.
   */
  updateStatistik() {
    const elKat = document.getElementById("stat-kategori");    // Terhubung ke tampilan/dashboard.html baris 71
    const elBingkai = document.getElementById("stat-bingkai"); // Terhubung ke tampilan/dashboard.html baris 80
    const elAktif = document.getElementById("stat-aktif");     // Terhubung ke tampilan/dashboard.html baris 89

    if (elKat) elKat.textContent = this.daftarKategori.length;                                     // Jumlah baris `public.kategori`
    if (elBingkai) elBingkai.textContent = this.daftarBingkai.length;                              // Jumlah baris `public.bingkai`
    if (elAktif) elAktif.textContent = this.daftarBingkai.filter((b) => b.aktif !== false).length; // Hitung baris dgn kolom `public.bingkai.aktif = true`
  }
}

// Jalankan class saat halaman `tampilan/dashboard.html` (baris 169) selesai dimuat browser
document.addEventListener("DOMContentLoaded", () => {
  new DashboardLogic();
});
