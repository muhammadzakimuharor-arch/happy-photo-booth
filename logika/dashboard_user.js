/**
 * ============================================================================
 * CLASS OOP HALAMAN STUDIO PELANGGAN / USER (logika/dashboard_user.js)
 * ============================================================================
 * Alur Lengkap (Tampilan -> Logika OOP -> Database Supabase):
 *   1. `tampilan/dashboard_user.html` baris 244–246 memuat CDN Supabase, `supabaseClient.js`, dan file ini.
 *   2. Saat HTML selesai dimuat ("DOMContentLoaded"), dibuat object `new UserDashboardLogic()`.
 *   3. `constructor()` membaca sesi login `hpb_session` (dari `public.pengguna`), mengambil koneksi
 *      Supabase (`SupabaseKoneksi.ambilClient()`), mengikat elemen HTML ke `this.*`, dan memanggil `muatSemuaData()`.
 *   4. `muatSemuaData()` mengambil data dari 3 tabel Supabase secara paralel:
 *      - `public.kategori`      -> tombol filter tema (`#container-kategori-user` baris 86)
 *      - `public.bingkai`       -> katalog frame aktif (`#container-bingkai-user` baris 91)
 *      - `public.pesanan_booth` -> riwayat sesi milik pengguna aktif (`#container-pesanan-user` baris 170)
 *   5. Aksi CRUD User pada `public.pesanan_booth`:
 *      - Pilih & Simpan Sesi : klik frame -> isi `#form-pesan` (baris 119) -> INSERT `public.pesanan_booth`
 *      - Lihat Riwayat       : tab `#tab-pesanan` (baris 37) -> render dari `public.pesanan_booth`
 *      - Ubah Sesi           : tombol `.js-btn-ubah-pesanan` (baris 208) -> modal `#form-edit-pesanan` (baris 220) -> UPDATE
 *      - Hapus Sesi          : tombol `.js-btn-hapus-pesanan` (baris 209) -> DELETE `public.pesanan_booth`
 * ============================================================================
 */
class UserDashboardLogic {
  /**
   * Constructor: cek sesi user, inisialisasi Supabase, dan ikat elemen DOM `tampilan/dashboard_user.html`.
   */
  constructor() {
    this.db = SupabaseKoneksi.ambilClient();
    this.pengguna = this.ambilSesiPengguna();

    // State katalog & pesanan
    this.daftarKategori = [];      // Sumber: tabel `public.kategori`
    this.daftarBingkai = [];       // Sumber: tabel `public.bingkai`
    this.daftarPesanan = [];       // Sumber: tabel `public.pesanan_booth`
    this.kategoriAktif = "semua";
    this.layoutAktif = "semua";
    this.kataKunci = "";
    this.bingkaiTerpilih = null;

    // Binding elemen header & tab (tampilan/dashboard_user.html baris 36–45)
    this.tabKatalog = document.getElementById("tab-katalog");                    // dashboard_user.html baris 36
    this.tabPesanan = document.getElementById("tab-pesanan");                    // dashboard_user.html baris 37
    this.badgePesanan = document.getElementById("badge-jumlah-pesanan");         // dashboard_user.html baris 38
    this.userBadge = document.getElementById("user-badge-nama");                 // dashboard_user.html baris 44
    this.btnLogout = document.getElementById("btn-logout");                      // dashboard_user.html baris 45

    // Binding View Katalog & Filter (tampilan/dashboard_user.html baris 57–176)
    this.viewKatalog = document.getElementById("view-katalog");                  // dashboard_user.html baris 57
    this.viewPesanan = document.getElementById("view-pesanan");                  // dashboard_user.html baris 159
    this.containerKategori = document.getElementById("container-kategori-user"); // dashboard_user.html baris 86
    this.containerBingkai = document.getElementById("container-bingkai-user");   // dashboard_user.html baris 91
    this.templateCard = document.getElementById("template-card-user");           // dashboard_user.html baris 176

    // Binding Panel Studio Pratinjau & Form Pesan (tampilan/dashboard_user.html baris 99–150)
    this.previewBox = document.getElementById("preview-box");                    // dashboard_user.html baris 99
    this.previewFotoBg = document.getElementById("preview-foto-bg");             // dashboard_user.html baris 100
    this.previewBingkaiFg = document.getElementById("preview-bingkai-fg");       // dashboard_user.html baris 101
    this.previewWireframe = document.getElementById("preview-wireframe");        // dashboard_user.html baris 102
    this.inputFotoUji = document.getElementById("input-foto-uji");               // dashboard_user.html baris 108
    this.btnResetFoto = document.getElementById("btn-reset-foto");               // dashboard_user.html baris 109
    this.terpilihNama = document.getElementById("terpilih-nama");                // dashboard_user.html baris 114
    this.terpilihInfo = document.getElementById("terpilih-info");                // dashboard_user.html baris 115
    this.formPesan = document.getElementById("form-pesan");                      // dashboard_user.html baris 119
    this.inputNamaSesi = document.getElementById("input-nama-sesi");             // dashboard_user.html baris 123
    this.inputJumlahCetak = document.getElementById("input-jumlah-cetak");       // dashboard_user.html baris 131
    this.totalEstimasi = document.getElementById("total-estimasi");              // dashboard_user.html baris 136
    this.inputCatatan = document.getElementById("input-catatan");                // dashboard_user.html baris 143
    this.btnSimpanPesanan = document.getElementById("btn-simpan-pesanan");       // dashboard_user.html baris 147

    // Binding View Pesanan & Modal Edit (tampilan/dashboard_user.html baris 170–220)
    this.containerPesanan = document.getElementById("container-pesanan-user");   // dashboard_user.html baris 170
    this.templatePesanan = document.getElementById("template-card-pesanan");     // dashboard_user.html baris 193
    this.modalEdit = document.getElementById("modal-edit-pesanan");              // dashboard_user.html baris 215
    this.formEditPesanan = document.getElementById("form-edit-pesanan");         // dashboard_user.html baris 220

    this.tampilkanIdentitasUser();
    this.pasangEvent();
    this.muatSemuaData();
  }

  /**
   * Membaca sesi aktif dari `localStorage` key `"hpb_session"`.
   * Hanya mengembalikan akun jika rolenya `"user"`.
   */
  ambilSesiPengguna() {
    try {
      const raw = localStorage.getItem("hpb_session");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.role === "user" ? parsed : null;
    } catch {
      return null;
    }
  }

  /**
   * Menampilkan nama akun di header (`#user-badge-nama`, dashboard_user.html baris 44).
   */
  tampilkanIdentitasUser() {
    if (!this.userBadge) return;
    if (this.pengguna) {
      this.userBadge.textContent = this.pengguna.nama_lengkap || this.pengguna.username;
      if (this.btnLogout) this.btnLogout.textContent = "Keluar";
    } else {
      this.userBadge.textContent = "Mode Preview Tamu";
      if (this.btnLogout) this.btnLogout.textContent = "Masuk Akun";
    }
  }

  /**
   * Menghubungkan seluruh interaksi tombol/input di `tampilan/dashboard_user.html` ke method class.
   */
  pasangEvent() {
    // Keluar / Login -> dashboard_user.html baris 45 (#btn-logout)
    this.btnLogout?.addEventListener("click", () => {
      localStorage.removeItem("hpb_session");
      localStorage.removeItem("admin_login");
      window.location.href = "login.html";
    });

    // Tab Katalog & Pesanan -> dashboard_user.html baris 36, 37, dan 166
    this.tabKatalog?.addEventListener("click", () => this.gantiTab("katalog"));
    this.tabPesanan?.addEventListener("click", () => this.gantiTab("pesanan"));
    document.getElementById("btn-ke-katalog")?.addEventListener("click", () => this.gantiTab("katalog"));

    // Cari nama bingkai -> dashboard_user.html baris 72 (#input-cari-user)
    document.getElementById("input-cari-user")?.addEventListener("input", (e) => {
      this.kataKunci = e.target.value.toLowerCase();
      this.renderBingkai();
    });

    // Filter layout -> dashboard_user.html baris 76 (#filter-layout)
    document.getElementById("filter-layout")?.addEventListener("change", (e) => {
      this.layoutAktif = e.target.value;
      this.renderBingkai();
    });

    // Hitung ulang estimasi harga saat jumlah cetak berubah -> dashboard_user.html baris 131
    this.inputJumlahCetak?.addEventListener("input", () => this.hitungEstimasi());

    // Uji preview foto di belakang frame -> dashboard_user.html baris 108 (#input-foto-uji)
    this.inputFotoUji?.addEventListener("change", (e) => {
      this.muatFotoUji(e.target.files[0]);
    });

    // Hapus foto uji -> dashboard_user.html baris 109 (#btn-reset-foto)
    this.btnResetFoto?.addEventListener("click", () => this.resetFotoUji());

    // Submit form simpan sesi -> dashboard_user.html baris 119 (#form-pesan)
    this.formPesan?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.simpanPesanan();
    });

    // Tutup & submit modal edit pesanan -> dashboard_user.html baris 236 & 220
    document.getElementById("btn-batal-edit-pesanan")?.addEventListener("click", () => {
      if (this.modalEdit) this.modalEdit.style.display = "none";
    });

    this.modalEdit?.addEventListener("click", (e) => {
      if (e.target === this.modalEdit) this.modalEdit.style.display = "none";
    });

    this.formEditPesanan?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.simpanEditPesanan();
    });
  }

  /**
   * Mengambil data katalog (`public.kategori`, `public.bingkai`) dan riwayat sesi
   * user (`public.pesanan_booth`) dari Supabase secara paralel.
   */
  async muatSemuaData() {
    if (this.containerBingkai) {
      this.containerBingkai.innerHTML =
        `<div class="empty-state">Memuat katalog bingkai dari studio...</div>`;
    }

    try {
      const permintaan = [
        this.db.from("kategori").select("id, nama, ikon").order("id", { ascending: true }), // DB: kolom `public.kategori.id`, `nama`, `ikon`
        this.db
          .from("bingkai")
          .select("id, nama, layout, harga, gambar, aktif, kategori_id, kategori ( id, nama )") // DB: `public.bingkai.*` + JOIN `public.kategori`
          .eq("aktif", true) // DB: hanya ambil bingkai dgn kolom `public.bingkai.aktif = true`
          .order("id", { ascending: false })
      ];

      // Jika sudah login sebagai user, muat juga daftar pesanan milik user tersebut
      if (this.pengguna?.id) {
        permintaan.push(
          this.db
            .from("pesanan_booth")
            .select("id, pengguna_id, bingkai_id, nama_sesi, jumlah_cetak, total_harga, catatan, status, created_at, bingkai ( id, nama, layout, harga )") // DB: `public.pesanan_booth.*` + JOIN `public.bingkai`
            .eq("pengguna_id", this.pengguna.id) // DB: filter FK `pesanan_booth.pengguna_id` == `pengguna.id`
            .order("id", { ascending: false })
        );
      }

      const [resKategori, resBingkai, resPesanan] = await Promise.all(permintaan);

      if (resKategori.error) throw resKategori.error;
      if (resBingkai.error) throw resBingkai.error;
      if (resPesanan && resPesanan.error) throw resPesanan.error;

      this.daftarKategori = resKategori.data || [];               // Isi array baris tabel `public.kategori`
      this.daftarBingkai = resBingkai.data || [];                 // Isi array baris tabel `public.bingkai`
      this.daftarPesanan = resPesanan ? resPesanan.data || [] : []; // Isi array baris tabel `public.pesanan_booth`

      // Pilih otomatis bingkai pertama agar panel pratinjau kanan langsung hidup
      if (!this.bingkaiTerpilih && this.daftarBingkai.length > 0) {
        this.bingkaiTerpilih = this.daftarBingkai[0];
      } else if (this.bingkaiTerpilih) {
        this.bingkaiTerpilih =
          this.daftarBingkai.find((b) => b.id === this.bingkaiTerpilih.id) ||
          this.daftarBingkai[0] ||
          null;
      }

      this.renderKategori();
      this.renderBingkai();
      this.renderPanelTerpilih();
      this.renderPesanan();
    } catch (err) {
      console.error("Gagal memuat data dashboard user:", err);
      if (this.containerBingkai) {
        this.containerBingkai.innerHTML =
          `<div class="empty-state" style="color:#9E2A43;">
            Gagal mengambil data dari Supabase: <strong>${err.message}</strong>.<br/>
            Pastikan <code>supabase_update_user.sql</code> sudah dijalankan di SQL Editor Supabase.
          </div>`;
      }
    }
  }

  /**
   * Membuat ilustrasi wireframe photo strip/grid saat bingkai belum memiliki file PNG.
   */
  buatWireframeLayout(layout) {
    const wrap = document.createElement("div");
    const isGrid = layout === "Grid 4 Foto";
    wrap.className = `strip-mockup ${isGrid ? "is-grid" : ""}`;

    const jumlahSlot = layout === "Strip 2 Foto" ? 2 : isGrid ? 4 : 3;
    for (let i = 0; i < jumlahSlot; i++) {
      const slot = document.createElement("div");
      slot.className = "strip-slot";
      wrap.appendChild(slot);
    }

    const cap = document.createElement("div");
    cap.className = "strip-caption";
    cap.textContent = layout || "Strip 3 Foto";
    wrap.appendChild(cap);
    return wrap;
  }

  /**
   * Merender tombol filter kategori ke `tampilan/dashboard_user.html` baris 86 (#container-kategori-user).
   */
  renderKategori() {
    if (!this.containerKategori) return;
    this.containerKategori.innerHTML = "";

    const opsi = [{ id: "semua", nama: "Semua Tema" }, ...this.daftarKategori]; // Gabungkan opsi JS "semua" + baris `public.kategori`
    opsi.forEach((kat) => {
      const btn = document.createElement("button");
      const aktif = String(this.kategoriAktif) === String(kat.id); // Bandingkan filter aktif dgn `public.kategori.id`
      btn.type = "button";
      btn.className = `cat-pill ${aktif ? "active" : ""}`;
      btn.textContent = kat.nama; // Dari kolom `public.kategori.nama`
      btn.addEventListener("click", () => {
        this.kategoriAktif = kat.id; // Simpan `public.kategori.id` untuk mencocokkan `bingkai.kategori_id`
        this.renderKategori();
        this.renderBingkai();
      });
      this.containerKategori.appendChild(btn);
    });
  }

  /**
   * Merender card katalog bingkai ke `tampilan/dashboard_user.html` baris 91 (#container-bingkai-user).
   */
  renderBingkai() {
    if (!this.containerBingkai || !this.templateCard) return;
    this.containerBingkai.innerHTML = "";

    const hasil = this.daftarBingkai.filter((item) => {
      const cocokKat =
        this.kategoriAktif === "semua" ||
        String(item.kategori_id) === String(this.kategoriAktif); // Cocokkan FK `bingkai.kategori_id` == `kategori.id`
      const cocokLayout =
        this.layoutAktif === "semua" || item.layout === this.layoutAktif; // Cocokkan ke kolom `public.bingkai.layout`
      const cocokCari = item.nama.toLowerCase().includes(this.kataKunci); // Cocokkan ke kolom `public.bingkai.nama`
      return cocokKat && cocokLayout && cocokCari;
    });

    if (hasil.length === 0) {
      this.containerBingkai.innerHTML =
        `<div class="empty-state">Tidak ada bingkai yang cocok dengan filter pencarianmu.</div>`;
      return;
    }

    hasil.forEach((item) => {
      // Kloning cetakan dari tampilan/dashboard_user.html baris 176 (#template-card-user)
      const clone = this.templateCard.content.cloneNode(true);
      const cardEl = clone.querySelector(".frame-card");
      const terpilih = this.bingkaiTerpilih && this.bingkaiTerpilih.id === item.id; // Cocokkan PK `public.bingkai.id`
      if (terpilih) cardEl.classList.add("selected");

      clone.querySelector(".js-kategori").textContent = item.kategori?.nama || "Umum";                // HTML baris 179 | DB: JOIN `public.kategori.nama`
      clone.querySelector(".js-nama").textContent = item.nama;                                        // HTML baris 183 | DB: `public.bingkai.nama`
      clone.querySelector(".js-layout").textContent = item.layout;                                    // HTML baris 185 | DB: `public.bingkai.layout`
      clone.querySelector(".js-harga").textContent = `Rp ${Number(item.harga).toLocaleString("id-ID")}`; // HTML baris 186 | DB: `public.bingkai.harga`

      const img = clone.querySelector(".js-gambar");         // HTML baris 180
      const wireframe = clone.querySelector(".js-wireframe"); // HTML baris 181
      wireframe.innerHTML = "";

      if (item.gambar) {                                     // DB: kolom `public.bingkai.gambar`
        img.src = item.gambar;
        img.style.display = "block";
        wireframe.style.display = "none";
      } else {
        img.style.display = "none";
        wireframe.style.display = "flex";
        wireframe.appendChild(this.buatWireframeLayout(item.layout));
      }

      const btnPilih = clone.querySelector(".js-btn-pilih"); // dashboard_user.html baris 188
      btnPilih.textContent = terpilih ? "Dipilih ✓" : "Pilih Bingkai";

      // Klik kartu atau tombol -> pilih bingkai untuk ditampilkan di panel kanan
      cardEl.addEventListener("click", () => this.pilihBingkai(item));

      this.containerBingkai.appendChild(clone); // Tempelkan ke dashboard_user.html baris 91
    });
  }

  /**
   * Menetapkan bingkai yang dipilih dan menyegarkan tampilan kartu & panel kanan.
   */
  pilihBingkai(item) {
    this.bingkaiTerpilih = item;
    this.renderBingkai();
    this.renderPanelTerpilih();
  }

  /**
   * Memperbarui panel kanan (`tampilan/dashboard_user.html` baris 94–151) dengan bingkai terpilih.
   */
  renderPanelTerpilih() {
    if (!this.bingkaiTerpilih) {
      if (this.terpilihNama) this.terpilihNama.textContent = "Belum ada bingkai tersedia";
      if (this.terpilihInfo) this.terpilihInfo.textContent = "Tunggu admin menambahkan koleksi bingkai.";
      if (this.btnSimpanPesanan) this.btnSimpanPesanan.disabled = true;
      this.hitungEstimasi();
      return;
    }

    const item = this.bingkaiTerpilih;
    if (this.previewWireframe) this.previewWireframe.innerHTML = "";

    if (item.gambar) {
      this.previewBingkaiFg.src = item.gambar;
      this.previewBingkaiFg.style.display = "block";
      this.previewWireframe.style.display = "none";
    } else {
      this.previewBingkaiFg.style.display = "none";
      this.previewWireframe.style.display = "flex";
      this.previewWireframe.appendChild(this.buatWireframeLayout(item.layout));
    }

    const namaKat = item.kategori?.nama || "Umum";
    this.terpilihNama.textContent = item.nama;
    this.terpilihInfo.textContent = `${namaKat} · ${item.layout} · Rp ${Number(item.harga).toLocaleString("id-ID")}/cetak`;

    if (this.btnSimpanPesanan) this.btnSimpanPesanan.disabled = false;
    this.hitungEstimasi();
  }

  /**
   * Menghitung subtotal `harga * jumlah_cetak` secara real-time (#total-estimasi baris 136).
   */
  hitungEstimasi() {
    if (!this.totalEstimasi) return;
    if (!this.bingkaiTerpilih) {
      this.totalEstimasi.textContent = "Rp 0";
      return;
    }
    const jumlah = Math.max(1, Math.min(20, Number(this.inputJumlahCetak?.value || 1)));
    const total = Number(this.bingkaiTerpilih.harga) * jumlah;
    this.totalEstimasi.textContent = `Rp ${total.toLocaleString("id-ID")}`;
  }

  /**
   * Menampilkan foto uji dari perangkat user di belakang frame pratinjau (hanya lokal di browser).
   */
  muatFotoUji(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      this.previewFotoBg.src = e.target.result;
      this.previewFotoBg.style.display = "block";
      this.previewBox?.classList.add("has-test-photo");
      if (this.btnResetFoto) this.btnResetFoto.style.display = "inline-block";
    };
    reader.readAsDataURL(file);
  }

  /**
   * Menghapus foto uji dari kotak pratinjau (#preview-foto-bg baris 100).
   */
  resetFotoUji() {
    if (this.previewFotoBg) {
      this.previewFotoBg.src = "";
      this.previewFotoBg.style.display = "none";
    }
    this.previewBox?.classList.remove("has-test-photo");
    if (this.inputFotoUji) this.inputFotoUji.value = "";
    if (this.btnResetFoto) this.btnResetFoto.style.display = "none";
  }

  /**
   * Menyimpan pilihan sesi foto pelanggan ke tabel Supabase `public.pesanan_booth` (INSERT).
   */
  async simpanPesanan() {
    if (!this.bingkaiTerpilih) return;

    // Jika dibuka tanpa login akun pelanggan, arahkan ke login.html
    if (!this.pengguna?.id) {
      if (confirm("Kamu sedang dalam mode preview tamu. Masuk dengan akun pelanggan dulu untuk menyimpan sesi?")) {
        window.location.href = "login.html";
      }
      return;
    }

    const namaSesi = this.inputNamaSesi.value.trim();                                           // dashboard_user.html baris 123
    const jumlahCetak = Math.max(1, Math.min(20, Number(this.inputJumlahCetak.value || 1)));    // dashboard_user.html baris 131
    const catatan = this.inputCatatan.value.trim();                                             // dashboard_user.html baris 143
    const totalHarga = Number(this.bingkaiTerpilih.harga) * jumlahCetak;

    if (!namaSesi) return;

    const teksAsli = this.btnSimpanPesanan.textContent;
    this.btnSimpanPesanan.disabled = true;
    this.btnSimpanPesanan.textContent = "Menyimpan...";

    try {
      // INSERT INTO public.pesanan_booth (pengguna_id, bingkai_id, nama_sesi, jumlah_cetak, total_harga, catatan, status)
      const { error } = await this.db.from("pesanan_booth").insert([
        {
          pengguna_id: this.pengguna.id,     // DB: kolom `public.pesanan_booth.pengguna_id` (FK -> `public.pengguna.id`)
          bingkai_id: this.bingkaiTerpilih.id, // DB: kolom `public.pesanan_booth.bingkai_id` (FK -> `public.bingkai.id`)
          nama_sesi: namaSesi,               // DB: kolom `public.pesanan_booth.nama_sesi`
          jumlah_cetak: jumlahCetak,         // DB: kolom `public.pesanan_booth.jumlah_cetak`
          total_harga: totalHarga,           // DB: kolom `public.pesanan_booth.total_harga`
          catatan: catatan,                  // DB: kolom `public.pesanan_booth.catatan`
          status: "Tersimpan"                // DB: kolom `public.pesanan_booth.status`
        }
      ]);

      if (error) throw error;

      this.formPesan.reset();
      if (this.inputJumlahCetak) this.inputJumlahCetak.value = "1";
      this.hitungEstimasi();

      await this.muatSemuaData();
      this.gantiTab("pesanan");
    } catch (err) {
      console.error("Gagal menyimpan pesanan:", err);
      alert(`Gagal menyimpan pilihan sesi ke Supabase: ${err.message}`);
    } finally {
      this.btnSimpanPesanan.disabled = false;
      this.btnSimpanPesanan.textContent = teksAsli;
    }
  }

  /**
   * Merender daftar riwayat sesi milik pengguna ke `tampilan/dashboard_user.html` baris 170 (#container-pesanan-user).
   */
  renderPesanan() {
    if (this.badgePesanan) this.badgePesanan.textContent = this.daftarPesanan.length;
    if (!this.containerPesanan || !this.templatePesanan) return;

    this.containerPesanan.innerHTML = "";

    if (!this.pengguna?.id) {
      this.containerPesanan.innerHTML =
        `<div class="empty-state">Silakan masuk dengan akun pelanggan (<a href="login.html" style="color:var(--brown-dark); font-weight:700;">Login</a>) untuk melihat dan mengelola riwayat sesi fotomu.</div>`;
      return;
    }

    if (this.daftarPesanan.length === 0) {
      this.containerPesanan.innerHTML =
        `<div class="empty-state">Belum ada sesi foto yang disimpan. Pilih bingkai di tab Katalog untuk mulai!</div>`;
      return;
    }

    this.daftarPesanan.forEach((p) => {
      // Kloning cetakan dari tampilan/dashboard_user.html baris 193 (#template-card-pesanan)
      const clone = this.templatePesanan.content.cloneNode(true);
      const infoBingkai = p.bingkai
        ? `${p.bingkai.nama} · ${p.bingkai.layout}`
        : "Bingkai tidak lagi tersedia";

      clone.querySelector(".js-sesi-nama").textContent = p.nama_sesi;               // HTML baris 197 | DB: `public.pesanan_booth.nama_sesi`
      clone.querySelector(".js-sesi-bingkai").textContent = infoBingkai;             // HTML baris 198 | DB: JOIN `public.bingkai.nama` & `layout`
      clone.querySelector(".js-sesi-status").textContent = p.status || "Tersimpan";  // HTML baris 200 | DB: `public.pesanan_booth.status`
      clone.querySelector(".js-sesi-jumlah").textContent = `Jumlah cetak: ${p.jumlah_cetak} lembar`; // HTML baris 203 | DB: `pesanan_booth.jumlah_cetak`
      clone.querySelector(".js-sesi-total").textContent = `Total: Rp ${Number(p.total_harga).toLocaleString("id-ID")}`; // HTML baris 204 | DB: `pesanan_booth.total_harga`
      clone.querySelector(".js-sesi-catatan").textContent = p.catatan ? `Catatan: ${p.catatan}` : "Tanpa catatan tambahan"; // HTML baris 205 | DB: `pesanan_booth.catatan`

      // Tombol Ubah (HTML baris 208) & Hapus (HTML baris 209, kirim PK `public.pesanan_booth.id`)
      clone.querySelector(".js-btn-ubah-pesanan").addEventListener("click", () => this.bukaModalEditPesanan(p));
      clone.querySelector(".js-btn-hapus-pesanan").addEventListener("click", () => this.hapusPesanan(p.id, p.nama_sesi));

      this.containerPesanan.appendChild(clone); // Tempelkan ke dashboard_user.html baris 170
    });
  }

  /**
   * Membuka modal ubah pesanan (`tampilan/dashboard_user.html` baris 215) dengan data lama.
   */
  bukaModalEditPesanan(pesanan) {
    document.getElementById("edit-pesanan-id").value = pesanan.id; // HTML baris 221 | DB: `public.pesanan_booth.id` (PK)
    const hargaSatuan = pesanan.bingkai?.harga ?? Math.round(Number(pesanan.total_harga) / Math.max(1, pesanan.jumlah_cetak)); // DB: `public.bingkai.harga`
    document.getElementById("edit-pesanan-harga-satuan").value = hargaSatuan; // HTML baris 222
    document.getElementById("edit-pesanan-sub").textContent = pesanan.bingkai?.nama || "Detail sesi foto"; // HTML baris 218 | DB: JOIN `bingkai.nama`
    document.getElementById("edit-nama-sesi").value = pesanan.nama_sesi;       // HTML baris 225 | DB: `public.pesanan_booth.nama_sesi`
    document.getElementById("edit-jumlah-cetak").value = pesanan.jumlah_cetak; // HTML baris 229 | DB: `public.pesanan_booth.jumlah_cetak`
    document.getElementById("edit-catatan").value = pesanan.catatan || "";     // HTML baris 233 | DB: `public.pesanan_booth.catatan`

    if (this.modalEdit) this.modalEdit.style.display = "flex";
  }

  /**
   * Mengirim perubahan pesanan ke Supabase `public.pesanan_booth` (UPDATE).
   */
  async simpanEditPesanan() {
    const id = Number(document.getElementById("edit-pesanan-id").value);                           // dashboard_user.html baris 221
    const hargaSatuan = Number(document.getElementById("edit-pesanan-harga-satuan").value || 0);   // dashboard_user.html baris 222
    const namaSesi = document.getElementById("edit-nama-sesi").value.trim();                       // dashboard_user.html baris 225
    const jumlahCetak = Math.max(1, Math.min(20, Number(document.getElementById("edit-jumlah-cetak").value || 1))); // baris 229
    const catatan = document.getElementById("edit-catatan").value.trim();                          // dashboard_user.html baris 233

    if (!id || !namaSesi) return;

    try {
      // UPDATE public.pesanan_booth SET ... WHERE id = id AND pengguna_id = this.pengguna.id
      const { error } = await this.db
        .from("pesanan_booth")
        .update({
          nama_sesi: namaSesi,                  // DB: kolom `public.pesanan_booth.nama_sesi`
          jumlah_cetak: jumlahCetak,            // DB: kolom `public.pesanan_booth.jumlah_cetak`
          total_harga: hargaSatuan * jumlahCetak, // DB: kolom `public.pesanan_booth.total_harga`
          catatan: catatan                      // DB: kolom `public.pesanan_booth.catatan`
        })
        .eq("id", id)                           // Cocokkan Primary Key `public.pesanan_booth.id`
        .eq("pengguna_id", this.pengguna.id);   // Cocokkan FK `public.pesanan_booth.pengguna_id` (milik user aktif)

      if (error) throw error;

      if (this.modalEdit) this.modalEdit.style.display = "none";
      await this.muatSemuaData();
    } catch (err) {
      console.error("Gagal memperbarui pesanan:", err);
      alert(`Gagal memperbarui pesanan: ${err.message}`);
    }
  }

  /**
   * Menghapus pesanan dari Supabase `public.pesanan_booth` (DELETE).
   */
  async hapusPesanan(id, namaSesi) {
    if (!confirm(`Hapus sesi "${namaSesi}" dari riwayatmu?`)) return;

    try {
      // DELETE FROM public.pesanan_booth WHERE id = id AND pengguna_id = this.pengguna.id
      const { error } = await this.db
        .from("pesanan_booth")
        .delete()
        .eq("id", id)                         // Cocokkan Primary Key `public.pesanan_booth.id`
        .eq("pengguna_id", this.pengguna.id); // Cocokkan FK `public.pesanan_booth.pengguna_id`

      if (error) throw error;

      await this.muatSemuaData();
    } catch (err) {
      console.error("Gagal menghapus pesanan:", err);
      alert(`Gagal menghapus pesanan: ${err.message}`);
    }
  }

  /**
   * Mengganti tampilan aktif antara tab Katalog (`#view-katalog` baris 57)
   * dan tab Pesanan Saya (`#view-pesanan` baris 159).
   */
  gantiTab(tab) {
    const modePesanan = tab === "pesanan";
    if (this.viewKatalog) this.viewKatalog.style.display = modePesanan ? "none" : "block";
    if (this.viewPesanan) this.viewPesanan.style.display = modePesanan ? "block" : "none";
    this.tabKatalog?.classList.toggle("active", !modePesanan);
    this.tabPesanan?.classList.toggle("active", modePesanan);
  }
}

// Entry point: jalankan class saat halaman `tampilan/dashboard_user.html` (baris 246) selesai dimuat
document.addEventListener("DOMContentLoaded", () => {
  new UserDashboardLogic();
});
