/**
 * ============================================================================
 * CLASS OOP HALAMAN KELOLA KATEGORI (logika/kategori.js)
 * ============================================================================
 * Alur Lengkap (Tampilan -> Logika OOP -> Database Supabase):
 *   1. `tampilan/kategori.html` baris 163–165 memuat CDN Supabase, `supabaseClient.js`, dan file ini.
 *   2. Saat HTML selesai dimuat ("DOMContentLoaded"), dibuat object `new KategoriLogic()`.
 *   3. `constructor()` mengambil koneksi Supabase (`SupabaseKoneksi.ambilClient()`),
 *      mengikat elemen HTML di `tampilan/kategori.html` ke `this.*`, memasang event,
 *      dan memanggil `muatDataDariSupabase()`.
 *   4. `muatDataDariSupabase()` membaca:
 *      - `public.kategori` -> mengisi card ke `#container-list-kategori` (kategori.html baris 88)
 *      - `public.bingkai`  -> menghitung jumlah bingkai di tiap kategori (`.js-jumlah-bingkai` baris 99)
 *   5. Aksi CRUD:
 *      - Tambah Kategori : klik #btn-tambah-kategori (baris 62) -> submit #form-kategori (baris 123) -> INSERT `public.kategori`
 *      - Edit Kategori   : klik .js-btn-edit (baris 110) -> submit #form-kategori (baris 123) -> UPDATE `public.kategori`
 *      - Hapus Kategori  : klik .js-btn-hapus (baris 111) -> DELETE `public.kategori`
 * ============================================================================
 */
class KategoriLogic {
  /**
   * Constructor: menginisialisasi koneksi Supabase, state data, dan referensi DOM.
   */
  constructor() {
    // Ambil koneksi client Supabase dari logika/supabaseClient.js
    this.db = SupabaseKoneksi.ambilClient();

    // State data yang diambil dari Supabase
    this.daftarKategori = []; // Sumber: tabel `public.kategori`
    this.daftarBingkai = [];  // Sumber: tabel `public.bingkai`
    this.kataKunci = "";

    // Binding elemen DOM dari `tampilan/kategori.html` ke properti object (`this.*`)
    this.containerKategori = document.getElementById("container-list-kategori"); // Terhubung ke tampilan/kategori.html baris 88
    this.templateCard = document.getElementById("template-card-kategori");       // Terhubung ke tampilan/kategori.html baris 92
    this.modal = document.getElementById("modal-kategori");                      // Terhubung ke tampilan/kategori.html baris 117
    this.formKategori = document.getElementById("form-kategori");                // Terhubung ke tampilan/kategori.html baris 123

    this.pasangEvent();
    this.muatDataDariSupabase();
  }

  /**
   * Menghubungkan seluruh interaksi tombol/input di `tampilan/kategori.html` ke method class ini.
   */
  pasangEvent() {
    // Logout -> terhubung ke tampilan/kategori.html baris 37 (#btn-logout)
    document.getElementById("btn-logout")?.addEventListener("click", () => {
      localStorage.removeItem("admin_login");
      localStorage.removeItem("hpb_session");
      window.location.href = "login.html";
    });

    // Pencarian kategori -> terhubung ke tampilan/kategori.html baris 60 (#input-cari-kategori)
    document.getElementById("input-cari-kategori")?.addEventListener("input", (e) => {
      this.kataKunci = e.target.value.toLowerCase();
      this.renderKategori();
    });

    // Tombol + Tambah Kategori -> terhubung ke tampilan/kategori.html baris 62 (#btn-tambah-kategori)
    document.getElementById("btn-tambah-kategori")?.addEventListener("click", () => {
      this.bukaModalTambah();
    });

    // Tombol Batal -> terhubung ke tampilan/kategori.html baris 154 (#btn-batal-kategori)
    document.getElementById("btn-batal-kategori")?.addEventListener("click", () => {
      this.tutupModal();
    });

    // Submit form -> terhubung ke tampilan/kategori.html baris 123 (#form-kategori) & baris 156 (submit)
    this.formKategori?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.simpanKategori();
    });
  }

  /**
   * Mengambil data kategori (`public.kategori`) dan relasi bingkai (`public.bingkai`)
   * dari Supabase secara paralel.
   */
  async muatDataDariSupabase() {
    if (this.containerKategori) {
      this.containerKategori.innerHTML =
        `<p style="color:#92745B; font-size:14px;">Memuat kategori dari Supabase...</p>`;
    }

    try {
      const [resKategori, resBingkai] = await Promise.all([
        this.db
          .from("kategori")
          .select("id, nama, ikon, deskripsi") // DB: ambil kolom `public.kategori.id`, `nama`, `ikon`, `deskripsi`
          .order("id", { ascending: true }),
        this.db
          .from("bingkai")
          .select("id, kategori_id") // DB: ambil `public.bingkai.id` & FK `bingkai.kategori_id` untuk hitung jumlah
      ]);

      if (resKategori.error) throw resKategori.error;
      if (resBingkai.error) throw resBingkai.error;

      this.daftarKategori = resKategori.data || []; // Baris tabel `public.kategori`
      this.daftarBingkai = resBingkai.data || [];   // Baris tabel `public.bingkai` (id, kategori_id)

      this.renderKategori();
    } catch (err) {
      console.error("Gagal memuat kategori dari Supabase:", err);
      if (this.containerKategori) {
        this.containerKategori.innerHTML =
          `<div class="card" style="grid-column:1/-1; color:#B4435C;">
            Gagal mengambil data kategori dari Supabase: <strong>${err.message}</strong>.<br/>
            Pastikan file <code>supabase_schema.sql</code> sudah dijalankan di SQL Editor Supabase.
          </div>`;
      }
    }
  }

  /**
   * Menyaring kategori sesuai kata kunci, meng-clone `tampilan/kategori.html` baris 92–114
   * (#template-card-kategori), lalu menampilkan ke baris 88 (#container-list-kategori).
   */
  renderKategori() {
    if (!this.containerKategori || !this.templateCard) return;
    this.containerKategori.innerHTML = "";

    const hasilFilter = this.daftarKategori.filter(
      (kat) =>
        kat.nama.toLowerCase().includes(this.kataKunci) ||           // Filter ke kolom `public.kategori.nama`
        (kat.deskripsi || "").toLowerCase().includes(this.kataKunci) // Filter ke kolom `public.kategori.deskripsi`
    );

    if (hasilFilter.length === 0) {
      this.containerKategori.innerHTML =
        `<p style="color:#92745B; font-size:14px;">Belum ada kategori yang cocok.</p>`;
      this.updateStatistik();
      return;
    }

    hasilFilter.forEach((kat) => {
      // Kloning cetakan HTML dari tampilan/kategori.html baris 92 (#template-card-kategori)
      const card = this.templateCard.content.cloneNode(true);

      // Cocokkan FK `public.bingkai.kategori_id` == PK `public.kategori.id`
      const jumlahBingkai = this.daftarBingkai.filter((b) => b.kategori_id === kat.id).length;

      card.querySelector(".js-ikon").textContent = kat.ikon || "🏷️";                              // HTML baris 97 | DB: `public.kategori.ikon`
      card.querySelector(".js-jumlah-bingkai").textContent = `${jumlahBingkai} Bingkai`;         // HTML baris 99 | DB: COUNT relasi `bingkai.kategori_id`
      card.querySelector(".js-nama").textContent = kat.nama;                                     // HTML baris 103 | DB: `public.kategori.nama`
      card.querySelector(".js-deskripsi").textContent = kat.deskripsi || "Tidak ada deskripsi."; // HTML baris 104 | DB: `public.kategori.deskripsi`

      // Pasang tombol Edit (HTML baris 110) & Hapus (HTML baris 111, kirim PK `public.kategori.id`)
      card.querySelector(".js-btn-edit").addEventListener("click", () => this.bukaModalEdit(kat));
      card.querySelector(".js-btn-hapus").addEventListener("click", () => this.hapusKategori(kat.id, kat.nama));

      this.containerKategori.appendChild(card); // Tempelkan ke kategori.html baris 88 (#container-list-kategori)
    });

    this.updateStatistik();
  }

  /**
   * Membuka modal (`tampilan/kategori.html` baris 117) dalam mode TAMBAH BARU.
   */
  bukaModalTambah() {
    document.getElementById("modal-judul").textContent = "Tambah Kategori Baru"; // kategori.html baris 119
    document.getElementById("edit-id-kategori").value = "";                      // kategori.html baris 125 (kosong = INSERT)
    this.formKategori.reset();                                                   // kategori.html baris 123
    this.modal.style.display = "flex";                                           // kategori.html baris 117
  }

  /**
   * Membuka modal (`tampilan/kategori.html` baris 117) dalam mode EDIT dengan data kategori lama.
   */
  bukaModalEdit(kat) {
    document.getElementById("modal-judul").textContent = "Edit Kategori";            // HTML baris 119
    document.getElementById("edit-id-kategori").value = kat.id;                      // HTML baris 125 | DB: `public.kategori.id` (PK)
    document.getElementById("input-nama-kategori").value = kat.nama;                 // HTML baris 130 | DB: `public.kategori.nama`
    document.getElementById("input-ikon-kategori").value = kat.ikon || "🏷️";         // HTML baris 136 | DB: `public.kategori.ikon`
    document.getElementById("input-deskripsi-kategori").value = kat.deskripsi || ""; // HTML baris 149 | DB: `public.kategori.deskripsi`
    this.modal.style.display = "flex";                                               // kategori.html baris 117
  }

  /**
   * Menutup modal form kategori (`tampilan/kategori.html` baris 117).
   */
  tutupModal() {
    this.modal.style.display = "none";
  }

  /**
   * Menyimpan kategori dari `#form-kategori` (`tampilan/kategori.html` baris 123–158) ke Supabase `public.kategori`.
   */
  async simpanKategori() {
    const idEdit = document.getElementById("edit-id-kategori").value;                       // kategori.html baris 125
    const namaBaru = document.getElementById("input-nama-kategori").value.trim();           // kategori.html baris 130
    const ikonBaru = document.getElementById("input-ikon-kategori").value;                  // kategori.html baris 136
    const deskripsiBaru = document.getElementById("input-deskripsi-kategori").value.trim(); // kategori.html baris 149

    if (!namaBaru) return;

    // Validasi anti-duplikat terhadap `public.kategori.nama` (abaikan item dgn `id` yg sedang diedit)
    const sudahAda = this.daftarKategori.some(
      (k) => k.nama.toLowerCase() === namaBaru.toLowerCase() && String(k.id) !== String(idEdit)
    );
    if (sudahAda) {
      alert("Nama kategori tersebut sudah ada! Gunakan nama lain.");
      return;
    }

    const payload = {
      nama: namaBaru,                                            // DB: kolom `public.kategori.nama`
      ikon: ikonBaru,                                            // DB: kolom `public.kategori.ikon`
      deskripsi: deskripsiBaru || `Koleksi bingkai tema ${namaBaru}.` // DB: kolom `public.kategori.deskripsi`
    };

    try {
      if (idEdit) {
        // UPDATE public.kategori SET nama = ..., ikon = ..., deskripsi = ... WHERE id = Number(idEdit)
        const { error } = await this.db
          .from("kategori")
          .update(payload)
          .eq("id", Number(idEdit)); // Cocokkan Primary Key `public.kategori.id`
        if (error) throw error;
      } else {
        // INSERT INTO public.kategori (nama, ikon, deskripsi) VALUES (...)
        const { error } = await this.db
          .from("kategori")
          .insert([payload]);
        if (error) throw error;
      }

      await this.muatDataDariSupabase();
      this.tutupModal();
    } catch (err) {
      console.error("Gagal menyimpan kategori:", err);
      alert(`Gagal menyimpan kategori ke Supabase: ${err.message}`);
    }
  }

  /**
   * Menghapus kategori dari tabel `public.kategori` saat klik `.js-btn-hapus` (`kategori.html` baris 111).
   * Karena FK `bingkai.kategori_id` diset `ON DELETE SET NULL`, bingkai terkait tetap aman.
   */
  async hapusKategori(id, nama) {
    const jumlahTerpakai = this.daftarBingkai.filter((b) => b.kategori_id === id).length; // Cek `bingkai.kategori_id` == `kategori.id`
    const pesanKonfirmasi =
      jumlahTerpakai > 0
        ? `Kategori "${nama}" sedang dipakai oleh ${jumlahTerpakai} bingkai. Yakin tetap ingin menghapusnya?`
        : `Yakin mau menghapus kategori "${nama}"?`;

    if (!confirm(pesanKonfirmasi)) return;

    try {
      // DELETE FROM public.kategori WHERE id = id
      const { error } = await this.db
        .from("kategori")
        .delete()
        .eq("id", id); // Cocokkan Primary Key `public.kategori.id`
      if (error) throw error;

      await this.muatDataDariSupabase();
    } catch (err) {
      console.error("Gagal menghapus kategori:", err);
      alert(`Gagal menghapus kategori: ${err.message}`);
    }
  }

  /**
   * Memperbarui angka statistik di `tampilan/kategori.html` baris 72 dan 81.
   */
  updateStatistik() {
    const elKat = document.getElementById("stat-total-kategori");   // Terhubung ke tampilan/kategori.html baris 72
    const elBingkai = document.getElementById("stat-total-bingkai"); // Terhubung ke tampilan/kategori.html baris 81

    if (elKat) elKat.textContent = this.daftarKategori.length;
    if (elBingkai) elBingkai.textContent = this.daftarBingkai.length;
  }
}

// Jalankan class saat halaman `tampilan/kategori.html` (baris 165) selesai dimuat browser
document.addEventListener("DOMContentLoaded", () => {
  new KategoriLogic();
});
