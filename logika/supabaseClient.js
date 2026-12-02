/**
 * ============================================================================
 * FILE KONEKSI DATABASE SUPABASE (OOP Singleton Helper)
 * ============================================================================
 * Alur Koneksi:
 *   1. File HTML (login.html / dashboard.html / kategori.html) memuat CDN
 *      @supabase/supabase-js@2 terlebih dahulu, sehingga muncul objek global `window.supabase`.
 *   2. File ini (logika/supabaseClient.js) dijalankan berikutnya untuk membuat
 *      1 koneksi terpusat ke proyek Supabase (agar tidak ditulis ulang di tiap file).
 *   3. Class logika (LoginLogic, DashboardLogic, KategoriLogic) memanggil
 *      `SupabaseKoneksi.ambilClient()` di dalam `constructor()` masing-masing.
 *
 * Catatan Keamanan:
 *   - Di frontend (browser), HANYA gunakan `SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`).
 *   - JANGAN PERNAH menaruh `sb_secret_...` atau password database di file JS/HTML!
 * ============================================================================
 */
class SupabaseKoneksi {
  // Properti static: milik Class langsung (tidak perlu `new SupabaseKoneksi()` berkali-kali)
  static URL_PROYEK = "https://sznohshckvzbkrydjzju.supabase.co";
  static KUNCI_PUBLISHABLE = "sb_publishable_FO3CrL6cZ-I92JCAy9GV7Q_b_vgL-dr";
  static instanceClient = null;

  /**
   * Mengembalikan objek client Supabase yang sama (pola OOP Singleton).
   * Mengarah ke REST API: https://sznohshckvzbkrydjzju.supabase.co/rest/v1/
   */
  static ambilClient() {
    if (!this.instanceClient) {
      if (!window.supabase || typeof window.supabase.createClient !== "function") {
        throw new Error(
          "Library @supabase/supabase-js belum dimuat. Pastikan tag <script> CDN ada di HTML sebelum supabaseClient.js."
        );
      }

      // Membuat koneksi ke backend Supabase
      this.instanceClient = window.supabase.createClient(
        this.URL_PROYEK,
        this.KUNCI_PUBLISHABLE
      );
    }
    return this.instanceClient;
  }
}
