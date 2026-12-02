class DashboardLogic {
  constructor() {
    this.daftarKategori = JSON.parse(localStorage.getItem("hpb_kategori")) || [
      "Cute Pastel",
      "Anime & Comic",
      "Vintage Film",
      "Minimalist"
    ];

    this.daftarBingkai = JSON.parse(localStorage.getItem("hpb_bingkai")) || [
      { id: 1, nama: "Spider-Man Comic Strip", kategori: "Anime & Comic", layout: "Strip 3 Foto", harga: 15000, gambar: "" },
      { id: 2, nama: "Toy Story Pastel Edition", kategori: "Cute Pastel", layout: "Strip 3 Foto", harga: 15000, gambar: "" },
      { id: 3, nama: "Demon Slayer Pink Nezuko", kategori: "Anime & Comic", layout: "Strip 3 Foto", harga: 20000, gambar: "" }
    ];

    this.kategoriAktif = "semua";
    this.kataKunci = "";
    this.gambarSementara = "";

    this.containerBingkai = document.getElementById("container-bingkai");
    this.containerKategori = document.getElementById("container-kategori");
    this.templateCard = document.getElementById("template-card-bingkai");
    this.modal = document.getElementById("modal-bingkai");
    this.formBingkai = document.getElementById("form-bingkai");
    this.previewUpload = document.getElementById("preview-upload");

    this.pasangEvent();
    this.renderKategori();
    this.renderBingkai();
  }

  pasangEvent() {
    document.getElementById("btn-logout")?.addEventListener("click", () => {
      localStorage.removeItem("admin_login");
      window.location.href = "login.html";
    });

    document.getElementById("input-cari")?.addEventListener("input", (e) => {
      this.kataKunci = e.target.value.toLowerCase();
      this.renderBingkai();
    });

    document.getElementById("btn-tambah-bingkai")?.addEventListener("click", () => {
      this.bukaModalTambah();
    });

    document.getElementById("btn-batal-modal")?.addEventListener("click", () => {
      this.tutupModal();
    });

    document.getElementById("input-file-png")?.addEventListener("change", (e) => {
      this.bacaFilePNG(e.target.files[0]);
    });

    this.formBingkai?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.simpanBingkai();
    });
  }

  renderKategori() {
    if (!this.containerKategori) return;
    this.containerKategori.innerHTML = "";
    const semuaOpsi = ["semua", ...this.daftarKategori];

    semuaOpsi.forEach((kat) => {
      const btn = document.createElement("button");
      btn.className = `pill-btn ${this.kategoriAktif === kat ? "active" : ""}`;
      btn.textContent = kat === "semua" ? "Semua" : kat;
      btn.addEventListener("click", () => {
        this.kategoriAktif = kat;
        this.renderKategori();
        this.renderBingkai();
      });
      this.containerKategori.appendChild(btn);
    });

    const selectKategori = document.getElementById("input-kategori");
    if (selectKategori) {
      selectKategori.innerHTML = "";
      this.daftarKategori.forEach((kat) => {
        const opt = document.createElement("option");
        opt.value = kat;
        opt.textContent = kat;
        selectKategori.appendChild(opt);
      });
    }

    this.updateStatistik();
  }

  renderBingkai() {
    if (!this.containerBingkai || !this.templateCard) return;
    this.containerBingkai.innerHTML = "";

    const hasil = this.daftarBingkai.filter((item) => {
      const cocokKategori = this.kategoriAktif === "semua" || item.kategori === this.kategoriAktif;
      const cocokCari = item.nama.toLowerCase().includes(this.kataKunci);
      return cocokKategori && cocokCari;
    });

    hasil.forEach((item) => {
      const card = this.templateCard.content.cloneNode(true);

      card.querySelector(".js-kategori").textContent = item.kategori;
      card.querySelector(".js-nama").textContent = item.nama;
      card.querySelector(".js-layout").textContent = item.layout;
      card.querySelector(".js-harga").textContent = `Rp ${Number(item.harga).toLocaleString("id-ID")}`;

      const img = card.querySelector(".js-gambar");
      const placeholder = card.querySelector(".js-placeholder");
      if (item.gambar) {
        img.src = item.gambar;
        img.style.display = "block";
        if (placeholder) placeholder.style.display = "none";
      } else {
        img.style.display = "none";
        if (placeholder) placeholder.style.display = "block";
      }

      card.querySelector(".js-btn-edit").addEventListener("click", () => this.bukaModalEdit(item));
      card.querySelector(".js-btn-hapus").addEventListener("click", () => this.hapusBingkai(item.id));

      this.containerBingkai.appendChild(card);
    });

    this.updateStatistik();
  }

  bukaModalTambah() {
    document.getElementById("modal-judul").textContent = "Tambah Bingkai Baru";
    document.getElementById("edit-id").value = "";
    this.formBingkai.reset();
    this.gambarSementara = "";
    this.previewUpload.style.display = "none";
    this.modal.style.display = "flex";
  }

  bukaModalEdit(item) {
    document.getElementById("modal-judul").textContent = "Edit Bingkai";
    document.getElementById("edit-id").value = item.id;
    document.getElementById("input-nama").value = item.nama;
    document.getElementById("input-kategori").value = item.kategori;
    document.getElementById("input-layout").value = item.layout;
    document.getElementById("input-harga").value = item.harga;

    this.gambarSementara = item.gambar || "";
    if (this.gambarSementara) {
      this.previewUpload.src = this.gambarSementara;
      this.previewUpload.style.display = "block";
    } else {
      this.previewUpload.style.display = "none";
    }

    this.modal.style.display = "flex";
  }

  tutupModal() {
    this.modal.style.display = "none";
  }

  bacaFilePNG(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      this.gambarSementara = e.target.result;
      this.previewUpload.src = this.gambarSementara;
      this.previewUpload.style.display = "block";
    };
    reader.readAsDataURL(file);
  }

  simpanBingkai() {
    const idEdit = document.getElementById("edit-id").value;
    const dataBaru = {
      id: idEdit ? Number(idEdit) : Date.now(),
      nama: document.getElementById("input-nama").value.trim(),
      kategori: document.getElementById("input-kategori").value,
      layout: document.getElementById("input-layout").value,
      harga: Number(document.getElementById("input-harga").value),
      gambar: this.gambarSementara
    };

    if (idEdit) {
      const index = this.daftarBingkai.findIndex((b) => b.id === Number(idEdit));
      if (index !== -1) this.daftarBingkai[index] = dataBaru;
    } else {
      this.daftarBingkai.unshift(dataBaru);
    }

    this.simpanKeStorage();
    this.renderBingkai();
    this.tutupModal();
  }

  hapusBingkai(id) {
    if (!confirm("Yakin mau hapus bingkai ini?")) return;
    this.daftarBingkai = this.daftarBingkai.filter((b) => b.id !== id);
    this.simpanKeStorage();
    this.renderBingkai();
  }

  updateStatistik() {
    const elKat = document.getElementById("stat-kategori");
    const elBingkai = document.getElementById("stat-bingkai");
    const elAktif = document.getElementById("stat-aktif");

    if (elKat) elKat.textContent = this.daftarKategori.length;
    if (elBingkai) elBingkai.textContent = this.daftarBingkai.length;
    if (elAktif) elAktif.textContent = this.daftarBingkai.length;
  }

  simpanKeStorage() {
    localStorage.setItem("hpb_kategori", JSON.stringify(this.daftarKategori));
    localStorage.setItem("hpb_bingkai", JSON.stringify(this.daftarBingkai));
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new DashboardLogic();
});