class KategoriLogic {
  constructor() {
    this.daftarKategori = this.muatDataKategori();
    this.daftarBingkai = JSON.parse(localStorage.getItem("hpb_bingkai")) || [];
    this.kataKunci = "";

    this.containerKategori = document.getElementById("container-list-kategori");
    this.templateCard = document.getElementById("template-card-kategori");
    this.modal = document.getElementById("modal-kategori");
    this.formKategori = document.getElementById("form-kategori");

    this.pasangEvent();
    this.renderKategori();
  }

  muatDataKategori() {
    const detailTersimpan = JSON.parse(localStorage.getItem("hpb_kategori_detail"));
    if (detailTersimpan && detailTersimpan.length > 0) {
      return detailTersimpan;
    }

    const listNama = JSON.parse(localStorage.getItem("hpb_kategori")) || [
      "Cute Pastel",
      "Anime & Comic",
      "Vintage Film",
      "Minimalist"
    ];

    const ikonDefault = {
      "Cute Pastel": "🌸",
      "Anime & Comic": "🦸",
      "Vintage Film": "🎞️",
      "Minimalist": "🤍"
    };

    return listNama.map((nama, idx) => ({
      id: Date.now() + idx,
      nama: nama,
      ikon: ikonDefault[nama] || "🏷️",
      deskripsi: `Koleksi template bingkai PNG tema ${nama} untuk Happy Photo Booth.`
    }));
  }

  pasangEvent() {
    document.getElementById("btn-logout")?.addEventListener("click", () => {
      localStorage.removeItem("admin_login");
      window.location.href = "login.html";
    });

    document.getElementById("input-cari-kategori")?.addEventListener("input", (e) => {
      this.kataKunci = e.target.value.toLowerCase();
      this.renderKategori();
    });

    document.getElementById("btn-tambah-kategori")?.addEventListener("click", () => {
      this.bukaModalTambah();
    });

    document.getElementById("btn-batal-kategori")?.addEventListener("click", () => {
      this.tutupModal();
    });

    this.formKategori?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.simpanKategori();
    });
  }

  renderKategori() {
    if (!this.containerKategori || !this.templateCard) return;
    this.containerKategori.innerHTML = "";

    const hasilFilter = this.daftarKategori.filter((kat) =>
      kat.nama.toLowerCase().includes(this.kataKunci) ||
      kat.deskripsi.toLowerCase().includes(this.kataKunci)
    );

    hasilFilter.forEach((kat) => {
      const card = this.templateCard.content.cloneNode(true);
      const jumlahBingkai = this.daftarBingkai.filter((b) => b.kategori === kat.nama).length;

      card.querySelector(".js-ikon").textContent = kat.ikon || "🏷️";
      card.querySelector(".js-jumlah-bingkai").textContent = `${jumlahBingkai} Bingkai`;
      card.querySelector(".js-nama").textContent = kat.nama;
      card.querySelector(".js-deskripsi").textContent = kat.deskripsi || "Tidak ada deskripsi.";

      card.querySelector(".js-btn-edit").addEventListener("click", () => this.bukaModalEdit(kat));
      card.querySelector(".js-btn-hapus").addEventListener("click", () => this.hapusKategori(kat.id, kat.nama));

      this.containerKategori.appendChild(card);
    });

    this.updateStatistik();
  }

  bukaModalTambah() {
    document.getElementById("modal-judul").textContent = "Tambah Kategori Baru";
    document.getElementById("edit-id-kategori").value = "";
    this.formKategori.reset();
    this.modal.style.display = "flex";
  }

  bukaModalEdit(kat) {
    document.getElementById("modal-judul").textContent = "Edit Kategori";
    document.getElementById("edit-id-kategori").value = kat.id;
    document.getElementById("input-nama-kategori").value = kat.nama;
    document.getElementById("input-ikon-kategori").value = kat.ikon || "🏷️";
    document.getElementById("input-deskripsi-kategori").value = kat.deskripsi || "";
    this.modal.style.display = "flex";
  }

  tutupModal() {
    this.modal.style.display = "none";
  }

  simpanKategori() {
    const idEdit = document.getElementById("edit-id-kategori").value;
    const namaBaru = document.getElementById("input-nama-kategori").value.trim();
    const ikonBaru = document.getElementById("input-ikon-kategori").value;
    const deskripsiBaru = document.getElementById("input-deskripsi-kategori").value.trim();

    if (!namaBaru) return;

    const sudahAda = this.daftarKategori.some(
      (k) => k.nama.toLowerCase() === namaBaru.toLowerCase() && String(k.id) !== String(idEdit)
    );
    if (sudahAda) {
      alert("Nama kategori tersebut sudah ada! Gunakan nama lain.");
      return;
    }

    if (idEdit) {
      const index = this.daftarKategori.findIndex((k) => String(k.id) === String(idEdit));
      if (index !== -1) {
        const namaLama = this.daftarKategori[index].nama;
        this.daftarKategori[index] = {
          id: Number(idEdit),
          nama: namaBaru,
          ikon: ikonBaru,
          deskripsi: deskripsiBaru
        };

        if (namaLama !== namaBaru) {
          this.daftarBingkai = this.daftarBingkai.map((b) =>
            b.kategori === namaLama ? { ...b, kategori: namaBaru } : b
          );
          localStorage.setItem("hpb_bingkai", JSON.stringify(this.daftarBingkai));
        }
      }
    } else {
      this.daftarKategori.push({
        id: Date.now(),
        nama: namaBaru,
        ikon: ikonBaru,
        deskripsi: deskripsiBaru || `Koleksi bingkai tema ${namaBaru}.`
      });
    }

    this.simpanKeStorage();
    this.renderKategori();
    this.tutupModal();
  }

  hapusKategori(id, nama) {
    const jumlahTerpakai = this.daftarBingkai.filter((b) => b.kategori === nama).length;
    const pesanKonfirmasi = jumlahTerpakai > 0
      ? `Kategori "${nama}" sedang dipakai oleh ${jumlahTerpakai} bingkai. Yakin tetap ingin menghapusnya?`
      : `Yakin mau menghapus kategori "${nama}"?`;

    if (!confirm(pesanKonfirmasi)) return;

    this.daftarKategori = this.daftarKategori.filter((k) => String(k.id) !== String(id));
    this.simpanKeStorage();
    this.renderKategori();
  }

  simpanKeStorage() {
    localStorage.setItem("hpb_kategori_detail", JSON.stringify(this.daftarKategori));
    const listNamaSaja = this.daftarKategori.map((k) => k.nama);
    localStorage.setItem("hpb_kategori", JSON.stringify(listNamaSaja));
  }

  updateStatistik() {
    const elKat = document.getElementById("stat-total-kategori");
    const elBingkai = document.getElementById("stat-total-bingkai");

    if (elKat) elKat.textContent = this.daftarKategori.length;
    if (elBingkai) elBingkai.textContent = this.daftarBingkai.length;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new KategoriLogic();
});