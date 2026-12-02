/**
 * Class khusus menangani logika halaman Login
 * Alur: Form Submit di login.html -> prosesLogin() -> Pindah ke dashboard.html
 */
class LoginLogic {
  constructor() {
    this.formLogin = document.getElementById("form-login");
    this.inputUsername = document.getElementById("username");
    this.inputPassword = document.getElementById("password");
    this.pesanError = document.getElementById("pesan-error");

    // Hubungkan tombol/form ke method
    this.pasangEvent();
  }

  pasangEvent() {
    this.formLogin.addEventListener("submit", (e) => {
      e.preventDefault(); // Mencegah reload halaman
      this.prosesLogin();
    });
  }

  prosesLogin() {
    const user = this.inputUsername.value.trim();
    const pass = this.inputPassword.value.trim();

    // Sementara cek akun lokal (nanti tinggal ganti query ke Supabase di sini)
    if (user === "admin" && pass === "admin123") {
      localStorage.setItem("admin_login", user);
      window.location.href = "dashboard.html";
    } else {
      this.tampilkanError("Username atau password salah! (Coba: admin / admin123)");
    }
  }

  tampilkanError(teks) {
    this.pesanError.textContent = teks;
    this.pesanError.style.display = "block";
  }
}

// Jalankan class saat halaman selesai dimuat
document.addEventListener("DOMContentLoaded", () => {
  new LoginLogic();
});