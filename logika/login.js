/**
 * ============================================================================
 * CLASS OOP HALAMAN LOGIN & REGISTER (logika/login.js)
 * ============================================================================
 * File ini berisi 2 Class OOP yang bekerja pada halaman `tampilan/login.html`:
 *   1. `LoginLogic`    -> Mengurus panel kanan (#form-login, baris 86):
 *                         cek `public.admin` (ke dashboard.html) atau `public.pengguna` (ke dashboard_user.html)
 *   2. `RegisterLogic` -> Mengurus animasi geser (#auth-wrapper.is-register, baris 20) &
 *                         panel kiri (#form-register, baris 35) -> INSERT `public.pengguna`
 * ============================================================================
 */

class LoginLogic {
  /**
   * Constructor: otomatis berjalan 1x saat `new LoginLogic()` dipanggil.
   */
  constructor() {
    // Koneksi ke backend Supabase (logika/supabaseClient.js -> https://sznohshckvzbkrydjzju.supabase.co/rest/v1/)
    this.db = SupabaseKoneksi.ambilClient();

    // Binding elemen DOM dari `tampilan/login.html` ke properti object (`this.*`)
    this.formLogin = document.getElementById("form-login");                // Terhubung ke tampilan/login.html baris 86 (<form id="form-login">)
    this.inputUsername = document.getElementById("username");              // Terhubung ke tampilan/login.html baris 90 (<input id="username">)
    this.inputPassword = document.getElementById("password");              // Terhubung ke tampilan/login.html baris 96 (<input id="password">)
    this.pesanError = document.getElementById("pesan-error");              // Terhubung ke tampilan/login.html baris 82 (<div id="pesan-error">)
    this.pesanSukses = document.getElementById("pesan-sukses");            // Terhubung ke tampilan/login.html baris 83 (<div id="pesan-sukses">)
    this.btnLogin = this.formLogin?.querySelector("button[type='submit']"); // Terhubung ke tampilan/login.html baris 100 (<button type="submit">)

    this.pasangEvent();
  }

  /**
   * Menghubungkan event "submit" di `tampilan/login.html` baris 86 & 100 ke method `prosesLogin()`.
   */
  pasangEvent() {
    this.formLogin?.addEventListener("submit", (e) => {
      e.preventDefault(); // Mencegah reload halaman bawaan HTML <form>
      this.prosesLogin(); // Arahkan eksekusi ke method prosesLogin()
    });
  }

  /**
   * Memproses login ke database Supabase dengan membedakan role Admin vs User:
   *   1. Cek ke tabel `public.admin`    -> jika cocok, arahkan ke `dashboard.html`
   *   2. Cek ke tabel `public.pengguna` -> jika cocok, arahkan ke `dashboard_user.html`
   */
  async prosesLogin() {
    // Ambil nilai ketikan user dari tampilan/login.html baris 90 & 96
    const user = this.inputUsername.value.trim();
    const pass = this.inputPassword.value.trim();

    this.sembunyikanPesan();

    if (!user || !pass) {
      this.tampilkanError("Username dan password wajib diisi!");
      return;
    }

    // Ubah tombol login (tampilan/login.html baris 100) jadi mode loading
    const teksAsli = this.btnLogin ? this.btnLogin.textContent : "";
    if (this.btnLogin) {
      this.btnLogin.disabled = true;
      this.btnLogin.textContent = "Memeriksa akun...";
    }

    try {
      // Langkah 1: Cek apakah akun terdaftar di tabel `public.admin`
      const { data: adminData, error: adminError } = await this.db
        .from("admin")
        .select("id, username, nama_lengkap") // DB: ambil kolom `public.admin.id`, `username`, `nama_lengkap`
        .eq("username", user)                 // Cocokkan ke kolom `public.admin.username`
        .eq("password", pass)                 // Cocokkan ke kolom `public.admin.password`
        .maybeSingle();

      if (adminError) {
        console.error("Supabase admin login error:", adminError);
        this.tampilkanError(
          `Gagal terhubung ke tabel admin Supabase (${adminError.message}). Pastikan skema SQL sudah dijalankan.`
        );
        return;
      }

      if (adminData) {
        // Role ADMIN -> simpan sesi & masuk ke halaman Admin (tampilan/dashboard.html)
        localStorage.setItem("admin_login", adminData.username); // Dari kolom `public.admin.username`
        localStorage.setItem(
          "hpb_session",
          JSON.stringify({
            id: adminData.id,                     // Dari kolom `public.admin.id`
            username: adminData.username,         // Dari kolom `public.admin.username`
            nama_lengkap: adminData.nama_lengkap, // Dari kolom `public.admin.nama_lengkap`
            role: "admin"
          })
        );
        window.location.href = "dashboard.html";
        return;
      }

      // Langkah 2: Jika bukan admin, cek apakah akun terdaftar di tabel `public.pengguna`
      const { data: userData, error: userError } = await this.db
        .from("pengguna")
        .select("id, username, nama_lengkap") // DB: ambil kolom `public.pengguna.id`, `username`, `nama_lengkap`
        .eq("username", user)                 // Cocokkan ke kolom `public.pengguna.username`
        .eq("password", pass)                 // Cocokkan ke kolom `public.pengguna.password`
        .maybeSingle();

      if (userError) {
        console.error("Supabase user login error:", userError);
        this.tampilkanError(
          `Gagal terhubung ke tabel pengguna (${userError.message}). Pastikan supabase_update_user.sql sudah dijalankan.`
        );
        return;
      }

      if (userData) {
        // Role USER -> simpan sesi & masuk ke halaman User (tampilan/dashboard_user.html)
        localStorage.removeItem("admin_login");
        localStorage.setItem(
          "hpb_session",
          JSON.stringify({
            id: userData.id,                     // Dari kolom `public.pengguna.id` (dipakai ke `pesanan_booth.pengguna_id`)
            username: userData.username,         // Dari kolom `public.pengguna.username`
            nama_lengkap: userData.nama_lengkap, // Dari kolom `public.pengguna.nama_lengkap`
            role: "user"
          })
        );
        window.location.href = "dashboard_user.html";
        return;
      }

      this.tampilkanError(
        "Username atau password salah! (Admin: admin / admin123 · Pelanggan: user / user123)"
      );
    } catch (err) {
      console.error("Kesalahan jaringan saat login:", err);
      this.tampilkanError("Terjadi gangguan koneksi ke server Supabase.");
    } finally {
      if (this.btnLogin) {
        this.btnLogin.disabled = false;
        this.btnLogin.textContent = teksAsli;
      }
    }
  }

  /**
   * Menampilkan pesan error di `tampilan/login.html` baris 82 (#pesan-error).
   */
  tampilkanError(teks) {
    if (this.pesanSukses) this.pesanSukses.style.display = "none";
    this.pesanError.textContent = teks;
    this.pesanError.style.display = "block";
  }

  /**
   * Menyembunyikan pesan error & pesan sukses di `tampilan/login.html` baris 82–83.
   */
  sembunyikanPesan() {
    this.pesanError.textContent = "";
    this.pesanError.style.display = "none";
    if (this.pesanSukses) {
      this.pesanSukses.textContent = "";
      this.pesanSukses.style.display = "none";
    }
  }
}

/**
 * ============================================================================
 * CLASS OOP REGISTER AKUN PELANGGAN / USER MODE SLIDING (RegisterLogic)
 * ============================================================================
 * Alur Animasi Pindah Posisi & Simpan ke Database:
 *   1. User klik "Daftar (Register)" (#btn-buka-register, login.html baris 105)
 *   2. `bukaRegister()` menambah class `.is-register` ke `#auth-wrapper` (baris 20):
 *      - Banner overlay (baris 115) bergeser halus dari kiri ke kanan
 *      - Form Login di kanan menghilang, Form Register di kiri (baris 27) muncul
 *   3. Jika user klik "← Masuk (Login)" (#btn-kembali-login, baris 67):
 *      - `kembaliKeLogin()` menghapus `.is-register` -> banner geser kembali ke kiri
 *   4. Saat submit #form-register (baris 35) -> `prosesRegister()`:
 *      - Cek duplikat username di `public.admin` & `public.pengguna` (SELECT)
 *      - Simpan akun pelanggan baru ke `public.pengguna` (INSERT)
 *      - Geser kembali ke panel Login, isi #username otomatis, tampilkan #pesan-sukses
 * ============================================================================
 */
class RegisterLogic {
  constructor() {
    this.db = SupabaseKoneksi.ambilClient();

    // Wadah utama untuk animasi geser kiri <-> kanan
    this.authWrapper = document.getElementById("auth-wrapper");             // Terhubung ke tampilan/login.html baris 20 (<div id="auth-wrapper">)

    // Tombol pindah mode Login <-> Register
    this.btnBuka = document.getElementById("btn-buka-register");            // Terhubung ke tampilan/login.html baris 105 (<button id="btn-buka-register">)
    this.btnKembali = document.getElementById("btn-kembali-login");         // Terhubung ke tampilan/login.html baris 67 (<button id="btn-kembali-login">)

    // Binding elemen DOM panel Register dari `tampilan/login.html`
    this.pesanReg = document.getElementById("reg-pesan");                   // Terhubung ke tampilan/login.html baris 32 (<div id="reg-pesan">)
    this.formRegister = document.getElementById("form-register");           // Terhubung ke tampilan/login.html baris 35 (<form id="form-register">)
    this.inputNama = document.getElementById("reg-nama");                   // Terhubung ke tampilan/login.html baris 40 (<input id="reg-nama">)
    this.inputUsername = document.getElementById("reg-username");           // Terhubung ke tampilan/login.html baris 46 (<input id="reg-username">)
    this.inputPassword = document.getElementById("reg-password");           // Terhubung ke tampilan/login.html baris 52 (<input id="reg-password">)
    this.inputKonfirmasi = document.getElementById("reg-konfirmasi");       // Terhubung ke tampilan/login.html baris 58 (<input id="reg-konfirmasi">)
    this.btnSubmit = document.getElementById("btn-submit-register");        // Terhubung ke tampilan/login.html baris 62 (<button id="btn-submit-register">)

    // Elemen di form login untuk umpan balik otomatis setelah berhasil daftar
    this.inputLoginUsername = document.getElementById("username");          // Terhubung ke tampilan/login.html baris 90 (<input id="username">)
    this.pesanSuksesLogin = document.getElementById("pesan-sukses");        // Terhubung ke tampilan/login.html baris 83 (<div id="pesan-sukses">)
    this.pesanErrorLogin = document.getElementById("pesan-error");          // Terhubung ke tampilan/login.html baris 82 (<div id="pesan-error">)

    this.pasangEvent();
  }

  /**
   * Memasang event klik tombol pindah panel (Register <-> Login) & submit form register.
   */
  pasangEvent() {
    // Klik "Daftar (Register)" di login.html baris 105 -> geser ke panel Register
    this.btnBuka?.addEventListener("click", () => {
      this.bukaRegister();
    });

    // Klik "← Masuk (Login)" di login.html baris 67 -> geser kembali ke panel Login
    this.btnKembali?.addEventListener("click", () => {
      this.kembaliKeLogin();
    });

    // Submit form register (login.html baris 35 & 62) -> jalankan prosesRegister()
    this.formRegister?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.prosesRegister();
    });
  }

  /**
   * Menggeser tampilan ke mode Register (`#auth-wrapper.is-register`, login.html baris 20).
   */
  bukaRegister() {
    this.formRegister?.reset();
    this.sembunyikanPesan();
    this.authWrapper?.classList.add("is-register");
    setTimeout(() => this.inputNama?.focus(), 350);
  }

  /**
   * Menggeser tampilan kembali ke mode Login (menghapus `.is-register` pada `#auth-wrapper`, login.html baris 20).
   */
  kembaliKeLogin() {
    this.authWrapper?.classList.remove("is-register");
    this.sembunyikanPesan();
  }

  /**
   * Validasi input pendaftaran lalu simpan akun pelanggan baru ke tabel Supabase `public.pengguna`.
   */
  async prosesRegister() {
    // Ambil nilai dari input panel register di tampilan/login.html baris 40, 46, 52, 58
    const namaLengkap = this.inputNama.value.trim();
    const username = this.inputUsername.value.trim();
    const password = this.inputPassword.value;
    const konfirmasi = this.inputKonfirmasi.value;

    this.sembunyikanPesan();

    if (!namaLengkap || !username || !password) {
      this.tampilkanPesan("Semua kolom wajib diisi!");
      return;
    }
    if (username.length < 3 || /\s/.test(username)) {
      this.tampilkanPesan("Username minimal 3 karakter dan tidak boleh mengandung spasi.");
      return;
    }
    if (password.length < 6) {
      this.tampilkanPesan("Password minimal 6 karakter.");
      return;
    }
    if (password !== konfirmasi) {
      this.tampilkanPesan("Password dan konfirmasi password tidak sama!");
      return;
    }

    const teksAsli = this.btnSubmit ? this.btnSubmit.textContent : "";
    if (this.btnSubmit) {
      this.btnSubmit.disabled = true;
      this.btnSubmit.textContent = "Mendaftarkan...";
    }

    try {
      // Langkah 1: Pastikan username belum terpakai di tabel `public.admin` maupun `public.pengguna`
      const [cekAdmin, cekUser] = await Promise.all([
        this.db.from("admin").select("id").eq("username", username).maybeSingle(),    // Cek kolom `public.admin.username`
        this.db.from("pengguna").select("id").eq("username", username).maybeSingle()  // Cek kolom `public.pengguna.username`
      ]);

      if (cekAdmin.error) {
        this.tampilkanPesan(`Gagal cek username (${cekAdmin.error.message}).`);
        return;
      }
      if (cekUser.error) {
        this.tampilkanPesan(
          `Gagal cek tabel pengguna (${cekUser.error.message}). Pastikan supabase_update_user.sql sudah dijalankan.`
        );
        return;
      }

      if (cekAdmin.data || cekUser.data) {
        this.tampilkanPesan(`Username "${username}" sudah dipakai. Gunakan username lain!`);
        return;
      }

      // Langkah 2: Simpan akun pelanggan baru ke tabel Supabase `public.pengguna`
      const { error: insertError } = await this.db
        .from("pengguna")
        .insert([
          {
            nama_lengkap: namaLengkap, // DB: kolom `public.pengguna.nama_lengkap`
            username: username,        // DB: kolom `public.pengguna.username`
            password: password         // DB: kolom `public.pengguna.password`
          }
        ]);

      if (insertError) {
        this.tampilkanPesan(
          `Gagal mendaftar ke tabel pengguna (${insertError.message}). Pastikan supabase_update_user.sql sudah dijalankan.`
        );
        return;
      }

      // Berhasil daftar -> geser kembali ke panel Login, isi #username (baris 90), dan tampilkan pesan sukses (baris 83)
      this.kembaliKeLogin();
      if (this.inputLoginUsername) this.inputLoginUsername.value = username;
      if (this.pesanErrorLogin) this.pesanErrorLogin.style.display = "none";
      if (this.pesanSuksesLogin) {
        this.pesanSuksesLogin.textContent = `Akun pelanggan "${username}" berhasil dibuat! Silakan masuk dengan password kamu.`;
        this.pesanSuksesLogin.style.display = "block";
      }
    } catch (err) {
      console.error("Kesalahan jaringan saat register:", err);
      this.tampilkanPesan("Terjadi gangguan koneksi ke server Supabase.");
    } finally {
      if (this.btnSubmit) {
        this.btnSubmit.disabled = false;
        this.btnSubmit.textContent = teksAsli;
      }
    }
  }

  /**
   * Menampilkan pesan error di panel register (#reg-pesan, tampilan/login.html baris 32).
   */
  tampilkanPesan(teks) {
    if (!this.pesanReg) return;
    this.pesanReg.textContent = teks;
    this.pesanReg.style.display = "block";
  }

  /**
   * Menyembunyikan pesan error di panel register (#reg-pesan, tampilan/login.html baris 32).
   */
  sembunyikanPesan() {
    if (!this.pesanReg) return;
    this.pesanReg.textContent = "";
    this.pesanReg.style.display = "none";
  }
}

// Entry point: jalankan kedua class saat seluruh HTML `tampilan/login.html` (baris 140) selesai dimuat
document.addEventListener("DOMContentLoaded", () => {
  new LoginLogic();
  new RegisterLogic();
});
