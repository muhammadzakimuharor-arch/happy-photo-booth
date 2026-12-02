-- =====================================================================
-- SKEMA DATABASE SUPABASE (PostgreSQL) — HAPPY PHOTO BOOTH (LENGKAP)
-- =====================================================================
-- Berisi 5 tabel relasional:
--   1. public.admin         (Akun Admin -> masuk ke dashboard.html)
--   2. public.pengguna      (Akun User/Pelanggan -> masuk ke dashboard_user.html)
--   3. public.kategori      (Tema kategori bingkai)
--   4. public.bingkai       (Koleksi bingkai PNG, FK -> kategori.id)
--   5. public.pesanan_booth (Sesi/pilihan bingkai user, FK -> pengguna.id & bingkai.id)
--
-- Catatan: Jika tabel admin, kategori, bingkai sudah pernah dibuat sebelumnya,
-- cukup jalankan file `supabase_update_user.sql` saja.
-- =====================================================================

grant usage on schema public to anon, authenticated;

-- =====================================================================
-- 1. TABEL ADMIN
--    Alur: tampilan/login.html -> logika/login.js (LoginLogic) -> public.admin
-- =====================================================================
create table if not exists public.admin (
  id bigint generated always as identity primary key,
  username text not null unique,
  nama_lengkap text not null default 'Administrator',
  -- Catatan Keamanan: hanya untuk demo tugas kuliah. Untuk produksi gunakan Supabase Auth.
  password text not null,
  created_at timestamptz not null default now()
);

alter table public.admin enable row level security;

grant select, insert on table public.admin to anon, authenticated;
grant usage, select on sequence public.admin_id_seq to anon, authenticated;

drop policy if exists "Admin dapat dibaca untuk login" on public.admin;
create policy "Admin dapat dibaca untuk login"
  on public.admin
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin dapat mendaftar akun baru" on public.admin;
create policy "Admin dapat mendaftar akun baru"
  on public.admin
  for insert
  to anon, authenticated
  with check (
    char_length(trim(username)) >= 3
    and char_length(password) >= 6
  );

insert into public.admin (username, nama_lengkap, password)
values ('admin', 'Admin Happy Booth', 'admin123')
on conflict (username) do nothing;


-- =====================================================================
-- 2. TABEL PENGGUNA (USER / PELANGGAN)
--    Alur: tampilan/login.html -> logika/login.js (LoginLogic & RegisterLogic) -> public.pengguna
-- =====================================================================
create table if not exists public.pengguna (
  id bigint generated always as identity primary key,
  username text not null unique,
  nama_lengkap text not null default 'Pelanggan',
  password text not null,
  created_at timestamptz not null default now()
);

alter table public.pengguna enable row level security;

grant select, insert on table public.pengguna to anon, authenticated;
grant usage, select on sequence public.pengguna_id_seq to anon, authenticated;

drop policy if exists "Pengguna dapat dibaca untuk login" on public.pengguna;
create policy "Pengguna dapat dibaca untuk login"
  on public.pengguna
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Pengguna dapat mendaftar akun baru" on public.pengguna;
create policy "Pengguna dapat mendaftar akun baru"
  on public.pengguna
  for insert
  to anon, authenticated
  with check (
    char_length(trim(username)) >= 3
    and char_length(password) >= 6
  );

-- Akun user demo awal (username: user, password: user123)
insert into public.pengguna (username, nama_lengkap, password)
values ('user', 'Pelanggan Studio', 'user123')
on conflict (username) do nothing;


-- =====================================================================
-- 3. TABEL KATEGORI
--    Alur: tampilan/kategori.html -> logika/kategori.js -> public.kategori
--          (juga dibaca oleh dashboard.js dan dashboard_user.js)
-- =====================================================================
create table if not exists public.kategori (
  id bigint generated always as identity primary key,
  nama text not null unique,
  ikon text not null default '🏷️',
  deskripsi text not null default '',
  created_at timestamptz not null default now()
);

alter table public.kategori enable row level security;

grant select, insert, update, delete on table public.kategori to anon, authenticated;
grant usage, select on sequence public.kategori_id_seq to anon, authenticated;

drop policy if exists "Kategori dapat dibaca" on public.kategori;
create policy "Kategori dapat dibaca"
  on public.kategori for select to anon, authenticated using (true);

drop policy if exists "Kategori dapat ditambah" on public.kategori;
create policy "Kategori dapat ditambah"
  on public.kategori for insert to anon, authenticated with check (true);

drop policy if exists "Kategori dapat diubah" on public.kategori;
create policy "Kategori dapat diubah"
  on public.kategori for update to anon, authenticated using (true) with check (true);

drop policy if exists "Kategori dapat dihapus" on public.kategori;
create policy "Kategori dapat dihapus"
  on public.kategori for delete to anon, authenticated using (true);

insert into public.kategori (nama, ikon, deskripsi)
values
  ('Cute Pastel', '🌸', 'Koleksi template bingkai PNG tema Cute Pastel untuk Happy Photo Booth.'),
  ('Anime & Comic', '🦸', 'Koleksi template bingkai PNG tema Anime & Comic untuk Happy Photo Booth.'),
  ('Vintage Film', '🎞️', 'Koleksi template bingkai PNG tema Vintage Film untuk Happy Photo Booth.'),
  ('Minimalist', '🤍', 'Koleksi template bingkai PNG tema Minimalist untuk Happy Photo Booth.')
on conflict (nama) do nothing;


-- =====================================================================
-- 4. TABEL BINGKAI
--    Alur: tampilan/dashboard.html -> logika/dashboard.js -> public.bingkai
--          (juga dibaca oleh logika/kategori.js dan logika/dashboard_user.js)
-- =====================================================================
create table if not exists public.bingkai (
  id bigint generated always as identity primary key,
  nama text not null,
  kategori_id bigint references public.kategori(id) on delete set null,
  layout text not null default 'Strip 3 Foto',
  harga numeric(12, 0) not null default 0 check (harga >= 0),
  gambar text not null default '',
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists bingkai_kategori_id_idx on public.bingkai (kategori_id);

alter table public.bingkai enable row level security;

grant select, insert, update, delete on table public.bingkai to anon, authenticated;
grant usage, select on sequence public.bingkai_id_seq to anon, authenticated;

drop policy if exists "Bingkai dapat dibaca" on public.bingkai;
create policy "Bingkai dapat dibaca"
  on public.bingkai for select to anon, authenticated using (true);

drop policy if exists "Bingkai dapat ditambah" on public.bingkai;
create policy "Bingkai dapat ditambah"
  on public.bingkai for insert to anon, authenticated with check (true);

drop policy if exists "Bingkai dapat diubah" on public.bingkai;
create policy "Bingkai dapat diubah"
  on public.bingkai for update to anon, authenticated using (true) with check (true);

drop policy if exists "Bingkai dapat dihapus" on public.bingkai;
create policy "Bingkai dapat dihapus"
  on public.bingkai for delete to anon, authenticated using (true);

do $$
begin
  if not exists (select 1 from public.bingkai) then
    insert into public.bingkai (nama, kategori_id, layout, harga, gambar, aktif)
    values
      (
        'Spider-Man Comic Strip',
        (select id from public.kategori where nama = 'Anime & Comic' limit 1),
        'Strip 3 Foto',
        15000,
        '',
        true
      ),
      (
        'Toy Story Pastel Edition',
        (select id from public.kategori where nama = 'Cute Pastel' limit 1),
        'Strip 3 Foto',
        15000,
        '',
        true
      ),
      (
        'Demon Slayer Pink Nezuko',
        (select id from public.kategori where nama = 'Anime & Comic' limit 1),
        'Strip 3 Foto',
        20000,
        '',
        true
      );
  end if;
end $$;


-- =====================================================================
-- 5. TABEL PESANAN BOOTH (RIWAYAT PILIHAN BINGKAI USER)
--    Alur: tampilan/dashboard_user.html -> logika/dashboard_user.js -> public.pesanan_booth
-- =====================================================================
create table if not exists public.pesanan_booth (
  id bigint generated always as identity primary key,
  pengguna_id bigint not null references public.pengguna(id) on delete cascade,
  bingkai_id bigint references public.bingkai(id) on delete set null,
  nama_sesi text not null,
  jumlah_cetak integer not null default 1 check (jumlah_cetak >= 1 and jumlah_cetak <= 20),
  total_harga numeric(12, 0) not null default 0 check (total_harga >= 0),
  catatan text not null default '',
  status text not null default 'Tersimpan' check (status in ('Tersimpan', 'Diproses', 'Selesai')),
  created_at timestamptz not null default now()
);

-- Best practice Postgres: index kedua kolom Foreign Key agar query riwayat & JOIN cepat
create index if not exists pesanan_booth_pengguna_id_idx on public.pesanan_booth (pengguna_id);
create index if not exists pesanan_booth_bingkai_id_idx on public.pesanan_booth (bingkai_id);

alter table public.pesanan_booth enable row level security;

grant select, insert, update, delete on table public.pesanan_booth to anon, authenticated;
grant usage, select on sequence public.pesanan_booth_id_seq to anon, authenticated;

drop policy if exists "Pesanan booth dapat dibaca" on public.pesanan_booth;
create policy "Pesanan booth dapat dibaca"
  on public.pesanan_booth for select to anon, authenticated using (true);

drop policy if exists "Pesanan booth dapat ditambah" on public.pesanan_booth;
create policy "Pesanan booth dapat ditambah"
  on public.pesanan_booth for insert to anon, authenticated with check (true);

drop policy if exists "Pesanan booth dapat diubah" on public.pesanan_booth;
create policy "Pesanan booth dapat diubah"
  on public.pesanan_booth for update to anon, authenticated using (true) with check (true);

drop policy if exists "Pesanan booth dapat dihapus" on public.pesanan_booth;
create policy "Pesanan booth dapat dihapus"
  on public.pesanan_booth for delete to anon, authenticated using (true);
